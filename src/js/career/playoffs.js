// how much each MVP in a row costs a player in the next MVP vote (the vote's own luck is about 1.2 either way). It keeps adding up,
// so even a dominant player rarely wins more than three or four straight: the real league's record is three
const MVP_FATIGUE=2;
const PO_RN=['1st Round','2nd Round','Conf Finals','NBA Finals'];

function poWinChance(oppT,home){
  const c=S.cur,t=S.traits,z=S.L.z,o=c.o,gp=c.gp;
  return clamp(.5+(z[S.team]-z[oppT])*.11+(home?.03:-.03)+(t.clutch-3+(S.clutchExtra||0))*.015+(t.lead-3)*.008+(o>=85&&gp>60?.02:0)+(bsm()?.02:0),.12,.88);
}
function poSimNpcSeries(L,a,b){
  const W=L.lastWins,z=L.z,hi=W[a]>=W[b]?a:b,lo=hi===a?b:a;
  const[w,l]=bo7(clamp(.5+(z[hi]-z[lo])*.11+.03,.2,.85));
  const wa=a===hi?w:l,wb=a===hi?l:w;
  return{a,b,wa,wb,winner:wa===4?a:b,loser:wa===4?b:a,done:true};
}
function poBuildLive(){
  const L=S.L,W=L.lastWins,z=L.z,seeds={};
  for(const cf of['East','West'])seeds[cf]=TEAMS.filter(t=>CONF(t)===cf).sort((a,b)=>W[b]-W[a]||z[b]-z[a]).slice(0,8);
  const myConf=CONF(S.team),mySeed=seeds[myConf].indexOf(S.team)+1;
  if(mySeed<=0)return null;
  const otherConf=myConf==='East'?'West':'East';
  // Pre-sim opposite conference with exact Best-of-7 scores for the visual bracket
  const os=seeds[otherConf];
  const oR0=[[os[0],os[7]],[os[3],os[4]],[os[1],os[6]],[os[2],os[5]]].map(([a,b])=>poSimNpcSeries(L,a,b));
  const oR1=[poSimNpcSeries(L,oR0[0].winner,oR0[1].winner),poSimNpcSeries(L,oR0[2].winner,oR0[3].winner)];
  const oR2=[poSimNpcSeries(L,oR1[0].winner,oR1[1].winner)];
  const otherChamp=oR2[0].winner;
  const otherChampSeed=os.indexOf(otherChamp)+1;
  // Build my conference's 4 first-round pairs
  const ms=seeds[myConf];
  const pairs=[[ms[0],ms[7]],[ms[3],ms[4]],[ms[1],ms[6]],[ms[2],ms[5]]];
  const myPairIdx=pairs.findIndex(p=>p.includes(S.team));
  const myPair=pairs[myPairIdx];
  const opp=myPair[0]===S.team?myPair[1]:myPair[0];
  // Sim the other 3 first-round series in my conference with scores
  const mR0=pairs.map((p,i)=>i===myPairIdx?{a:p[0],b:p[1],wa:0,wb:0,winner:null,done:false,mine:true}:poSimNpcSeries(L,p[0],p[1]));
  const r0Winners=mR0.map((s,i)=>i===myPairIdx?S.team:s.winner);
  const bracket={[otherConf]:{r0:oR0,r1:oR1,r2:oR2},[myConf]:{r0:mR0,r1:[null,null],r2:[null]},finals:null};
  const P={
    seeds,myConf,mySeed,otherConf,otherChamp,otherChampSeed,bracket,
    round:0,rounds:0,mySlot:myPairIdx,confTeams:r0Winners,
    path:[],beatRival:-1,lostRival:-1,done:false,champTeam:null,
    totals:{gp:0,w:0,l:0,pts:0,reb:0,ast:0,stl:0,blk:0},
    series:null
  };
  poSetupSeries(P,opp,ms.indexOf(opp)+1);
  S.poLive=P;
  return P;
}
function poSyncBracket(P){
  const b=P.bracket,sr=P.series;if(!b||!sr)return;
  const setScore=(m)=>{if(!m)return;m.wa=m.a===S.team?sr.w:sr.l;m.wb=m.b===S.team?sr.w:sr.l;m.done=sr.done;if(sr.done)m.winner=sr.won?S.team:sr.opp;};
  if(P.round===0)setScore(b[P.myConf].r0[P.mySlot]);
  else if(P.round===1)setScore(b[P.myConf].r1[P.mySlot]);
  else if(P.round===2)setScore(b[P.myConf].r2[0]);
  else if(P.round===3)setScore(b.finals);
}
function poSetupSeries(P,opp,oppSeed){
  const L=S.L,W=L.lastWins,rival=S.rival&&!S.rival.retired?S.rival:null;
  const vsR=!!(rival&&rival.team!==S.team&&opp===rival.team);
  const home=W[S.team]>=W[opp];
  P.series={opp,oppSeed,home,vsR,q:poWinChance(opp,home),w:0,l:0,done:false,won:false,games:[],tags:[]};
}
function poBoxScore(won,clRec){
  const c=S.cur,sr=S.poLive.series,rd=S.poLive.round,gNum=sr.w+sr.l+1;
  const injured=/🚑/.test(c.inj||'');
  const pace=era().pace||1;
  const close=clRec?true:R()<.32;
  const ot=clRec?(/overtime|OT/i.test(clRec.text)):(close&&R()<.18);
  const margin=clRec?ri(1,4):ot?ri(1,6):close?ri(1,6):ri(7,22);
  const base=Math.round(clamp((104+gauss()*8)*pace,84,136));
  const myScore=won?base+(ot?8:0):Math.max(76,base-margin+(ot?8:0));
  const oppScore=won?Math.max(74,myScore-margin):myScore+margin;
  let pts=0,reb=0,ast=0,stl=0,blk=0;
  if(!injured&&c.mins>0){
    const boost=(won?.07:-.05)+(rd===3?.06:0)+(clRec&&won?.12:0)+(S.traits.clutch-3)*.02;
    pts=Math.max(0,Math.round(c.ppg*(1+boost+gauss()*.22)));
    reb=Math.max(0,Math.round(c.rpg*(1+gauss()*.26)));
    ast=Math.max(0,Math.round(c.apg*(1+gauss()*.28)));
    stl=Math.max(0,Math.round(c.spg*(1+gauss()*.45)));
    blk=Math.max(0,Math.round(c.bpg*(1+gauss()*.45)));
  }
  let note='';
  if(clRec){
    note=clRec.text;
  }else if(injured){
    note=won?`Your teammates pull out Game ${gNum} while you recover on the bench.`:`Short-handed without you, the ${tShort(sr.opp)} take Game ${gNum}.`;
  }else if(won){
    if(pts>=40)note=`Playoff eruption! You drop ${pts} pts to carry the ${tShort(S.team)} in Game ${gNum}!`;
    else if(pts>=10&&reb>=10&&ast>=10)note=`Playoff triple-double (${pts}/${reb}/${ast}) in a huge Game ${gNum} win!`;
    else if(ot)note=`Overtime thriller! ${pts} pts, ${reb} reb, ${ast} ast to steal Game ${gNum}.`;
    else if(pts>=30)note=`Big-time playoff performance: ${pts} pts, ${reb} reb, ${ast} ast.`;
    else note=`${tShort(S.team)} take Game ${gNum} (${myScore}-${oppScore}).`;
  }else{
    if(ot)note=`Tough overtime loss in Game ${gNum} despite your ${pts} pts.`;
    else if(pts>=35)note=`You pour in ${pts} pts, but the ${tShort(sr.opp)} take Game ${gNum}.`;
    else note=`${tShort(sr.opp)} take Game ${gNum} (${oppScore}-${myScore}).`;
  }
  return{g:gNum,won,myScore,oppScore,ot,pts,reb,ast,stl,blk,note,clutch:!!clRec,injured};
}
function poFinishGame(won,clRec){
  const P=S.poLive;if(!P||!P.series||P.series.done)return false;
  const sr=P.series,c=S.cur;
  const row=poBoxScore(won,clRec);
  if(won)sr.w++;else sr.l++;
  if(clRec)sr.tags.push(clRec.won?(clRec.shot?` · 🎯 your game-winner in Game ${row.g}`:` · 🛡️ your stop won Game ${row.g}`):` · 💔 lost Game ${row.g} on the final play`);
  sr.games.push(row);
  if(!row.injured&&c.mins>0){
    P.totals.gp++;if(won)P.totals.w=(P.totals.w||0)+1;else P.totals.l=(P.totals.l||0)+1;
    P.totals.pts+=row.pts;P.totals.reb+=row.reb;P.totals.ast+=row.ast;P.totals.stl+=row.stl;P.totals.blk+=row.blk;
  }
  if(sr.w===4||sr.l===4){
    sr.done=true;sr.won=sr.w===4;
    poSyncBracket(P);
    const rival=S.rival&&!S.rival.retired?S.rival:null;
    P.path.push(`${PO_RN[P.round]}: ${sr.won?'beat':'lost to'} ${sr.vsR&&rival?`${rival.name} and the ${sr.opp}`:`the ${sr.opp}`} ${sr.w}-${sr.l}${sr.tags.join('')}`);
    if(sr.won){
      P.rounds=P.round+1;
      if(sr.vsR)P.beatRival=P.round;
      if(P.round===3){P.done=true;P.champTeam=S.team;}
    }else{
      if(sr.vsR)P.lostRival=P.round;
      P.done=true;
      // Finish simulating the remaining bracket without you to determine the NBA Champion
      const L=S.L,mb=P.bracket&&P.bracket[P.myConf];
      let winner=sr.opp;
      if(P.round===0){
        const t=P.confTeams.slice();t[P.mySlot]=sr.opp;
        const s0=poSimNpcSeries(L,t[0],t[1]),s1=poSimNpcSeries(L,t[2],t[3]);
        const cf=poSimNpcSeries(L,s0.winner,s1.winner);
        const fn=poSimNpcSeries(L,cf.winner,P.otherChamp);
        if(mb){mb.r1=[s0,s1];mb.r2=[cf];P.bracket.finals=fn;}
        winner=fn.winner;
      }else if(P.round===1){
        const t=P.confTeams.slice();t[P.mySlot]=sr.opp;
        const cf=poSimNpcSeries(L,t[0],t[1]);
        const fn=poSimNpcSeries(L,cf.winner,P.otherChamp);
        if(mb){mb.r2=[cf];P.bracket.finals=fn;}
        winner=fn.winner;
      }else if(P.round===2){
        const fn=poSimNpcSeries(L,sr.opp,P.otherChamp);
        if(P.bracket)P.bracket.finals=fn;
        winner=fn.winner;
      }
      P.champTeam=winner;
    }
  }else{poSyncBracket(P);}
  return true;
}
function poPlayOne(skipClutch){
  const P=S.poLive;if(!P||P.done||!P.series||P.series.done)return false;
  const sr=P.series,c=S.cur;
  if(!skipClutch&&((sr.w===3&&sr.l===3)||(P.round===3&&sr.w+sr.l===5))&&(c.mins>=26||c.ppg>=14)&&!/🚑/.test(c.inj||'')&&(P.round===3||R()<.55)){
    const k=(c.clutch||[]).length;
    S.pend=clutchPend({k,rd:P.round,opp:sr.opp,w:sr.w,l:sr.l,q:sr.q,vsR:sr.vsR,live:true});
    return true;
  }
  return poFinishGame(R()<sr.q,null);
}
function poAdvanceRound(){
  const P=S.poLive;if(!P||P.done||!P.series||!P.series.done||!P.series.won)return false;
  const L=S.L,ms=P.seeds[P.myConf],mb=P.bracket&&P.bracket[P.myConf];
  P.round++;
  if(P.round===1){
    // Semifinals: pair [0,1] and [2,3]
    const otherS=P.mySlot<2?poSimNpcSeries(L,P.confTeams[2],P.confTeams[3]):poSimNpcSeries(L,P.confTeams[0],P.confTeams[1]);
    const opp=P.mySlot===0?P.confTeams[1]:P.mySlot===1?P.confTeams[0]:P.mySlot===2?P.confTeams[3]:P.confTeams[2];
    const myS={a:S.team,b:opp,wa:0,wb:0,winner:null,done:false,mine:true};
    const oldSlot=P.mySlot;
    P.mySlot=oldSlot<2?0:1;
    P.confTeams=P.mySlot===0?[S.team,otherS.winner]:[otherS.winner,S.team];
    if(mb)mb.r1=P.mySlot===0?[myS,otherS]:[otherS,myS];
    poSetupSeries(P,opp,ms.indexOf(opp)+1);
  }else if(P.round===2){
    const opp=P.mySlot===0?P.confTeams[1]:P.confTeams[0];
    if(mb)mb.r2=[{a:S.team,b:opp,wa:0,wb:0,winner:null,done:false,mine:true}];
    poSetupSeries(P,opp,ms.indexOf(opp)+1);
  }else if(P.round===3){
    if(P.bracket)P.bracket.finals={a:S.team,b:P.otherChamp,wa:0,wb:0,winner:null,done:false,mine:true};
    poSetupSeries(P,P.otherChamp,P.otherChampSeed);
  }
  return true;
}
function poSimCurSeries(){
  const P=S.poLive;if(!P||P.done||!P.series)return false;
  let g=0;
  while(!P.done&&!P.series.done&&!S.pend&&g++<10)poPlayOne(false);
  return true;
}
function poSkipAll(){
  const P=S.poLive;if(!P)return false;
  let g=0;
  while(!P.done&&g++<40){
    if(P.series&&P.series.done&&P.series.won)poAdvanceRound();
    else poPlayOne(true);
  }
  poFinalize();
  return true;
}
function poFinalize(){
  const P=S.poLive;if(!P)return false;
  if(!P.done)return poSkipAll();
  const c=S.cur,notes=c.notes.slice();
  const rival=S.rival&&!S.rival.retired?S.rival:null;
  if(P.lostRival>=0&&rival)notes.push(`😤 ${rival.name} ends your season`);
  const br={seeds:P.seeds,champ:P.champTeam};
  const poTotals=P.totals&&P.totals.gp?P.totals:null;
  S.poLive=null;
  finalizeSeason(br,P.rounds,P.path,P.beatRival,P.lostRival,notes,poTotals);
  return true;
}

// the playoffs: interactive game-by-game in normal play (with Sim Series & Skip Playoffs),
// or fast-simmed when using Next Decision / Whole Career / bulk autosim
function seasonPlayoffs(fast){
  const c=S.cur,L=S.L;if(!c)return;
  const isFast=!!fast||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF);
  if(!isFast&&!S.poLive&&!(c.clutch&&c.clutch.length)){
    const live=poBuildLive();
    if(live)return; // paused on interactive NABL Playoffs Hub!
  }
  const rival=S.rival&&!S.rival.retired?S.rival:null,sameTeam=rival&&rival.team===S.team,notes=c.notes.slice();
  let rounds=-1,beatRival=-1,lostRival=-1,ci=0;const path=[];
  const fastPo={gp:0,w:0,l:0,pts:0,reb:0,ast:0,stl:0,blk:0},fastInj=/🚑/.test(c.inj||'');
  const mySeries={team:S.team,play:(oppT,rd,home)=>{if(rounds<0)rounds=0;const vsR=rival&&!sameTeam&&oppT===rival.team;
    const q=poWinChance(oppT,home);
    let w=0,l=0;const tags=[];
    while(w<4&&l<4){let gw;if(((w===3&&l===3)||(rd===3&&w+l===5))&&(c.mins>=26||c.ppg>=14)&&!fastInj&&(rd===3||R()<.55)){const k=ci++,pre=c.clutch[k];if(!pre)throw{pause:1,ctx:{k,rd,opp:oppT,w,l,q,vsR}};
        gw=pre.won;tags.push(pre.won?(pre.shot?` · 🎯 your game-winner in Game ${w+l+1}`:` · 🛡️ your stop won Game ${w+l+1}`):` · 💔 lost Game ${w+l+1} on the final play`);}
      else gw=R()<q;
      if(gw)w++;else l++;
      if(!fastInj&&c.mins>0){
        fastPo.gp++;if(gw)fastPo.w++;else fastPo.l++;
        const boost=(gw?.06:-.04)+(rd===3?.05:0)+((S.traits.clutch||3)-3)*.02;
        fastPo.pts+=Math.max(0,Math.round(c.ppg*(1+boost+gauss()*.18)));
        fastPo.reb+=Math.max(0,Math.round(c.rpg*(1+gauss()*.22)));
        fastPo.ast+=Math.max(0,Math.round(c.apg*(1+gauss()*.24)));
        fastPo.stl+=Math.max(0,Math.round(c.spg*(1+gauss()*.4)));
        fastPo.blk+=Math.max(0,Math.round(c.bpg*(1+gauss()*.4)));
      }}
    path.push(`${PO_RN[rd]}: ${w===4?'beat':'lost to'} ${vsR?`${rival.name} and the ${oppT}`:`the ${oppT}`} ${w}-${l}${tags.join('')}`);
    if(w<4){if(vsR){lostRival=rd;notes.push(`😤 ${rival.name} ends your season`);}return false;}if(vsR)beatRival=rd;rounds=rd+1;return true;}};
  if(c.rs0!=null&&R.set)R.set(c.rs0);
  let br;try{br=lgBracket(L,mySeries);}catch(e){if(!e||!e.pause)throw e;S.pend=clutchPend(e.ctx);return;}
  finalizeSeason(br,rounds,path,beatRival,lostRival,notes,fastPo.gp?fastPo:null);
}

function finalizeSeason(br,rounds,path,beatRival,lostRival,notes,poTotals){
  const c=S.cur,t=S.traits,L=S.L,{n,a,prevO,o,gp,mins,ppg,rpg,apg,spg,bpg,fg,tp,ft,tov,wins,inj,rv,h2h}=c,prev=n?S.nba[n-1]:null;
  const rival=S.rival&&!S.rival.retired?S.rival:null,sameTeam=rival&&rival.team===S.team;
  let po='Missed playoffs';
  S.cur=null;S.poLive=null;const champ=br.champ===S.team;if(rounds>=0)po=['Lost 1st Round','Lost 2nd Round','Lost Conf Finals','Lost NBA Finals','🏆 NBA CHAMPION'][rounds];
  for(const p of roster(L,br.champ))p.rings++;
  if(rival&&!sameTeam&&br.champ===rival.team)notes.push(`💍 ${rival.name} and the ${rival.team} win the title`);else if(!champ)notes.push(`🏆 The ${br.champ} win the title`);
  if(beatRival>=0)notes.push(`⚔️ You knocked ${rival.name} out in the ${PO_RN[beatRival]}. Changing of the guard`);
  if(poTotals&&poTotals.gp)notes.push(`🔥 Playoff averages (${poTotals.gp} G): ${f1(poTotals.pts/poTotals.gp)} PPG · ${f1(poTotals.reb/poTotals.gp)} RPG · ${f1(poTotals.ast/poTotals.gp)} APG`);
  const gwN=c.clutch.filter(x=>x.won&&x.shot).length,fN=c.clutch.filter(x=>x.won&&x.shot&&x.fin).length;if(gwN){S.gw=(S.gw||0)+gwN;S.fgw=(S.fgw||0)+fN;S.hype+=4*gwN;}
  // awards: voted against every real player in the league
  const C=active(L).filter(p=>p.gp>0).map(p=>({p,name:p.name,team:p.team,ovr:p.ovr,gp:p.gp,mins:p.mins??28,ppg:p.ppg,rpg:p.rpg,apg:p.apg,spg:p.spg,bpg:p.bpg,tov:p.tov,fg:p.fg,wins:p.wins,star:p.star,d:p.d,dw:(p.aw&&p.aw.DPOY)||0,rook:p.yrs===0}));
  const defPeak=Math.max(eff('def'),(es('intD')+es('blk'))/2,(es('perD')+es('lat')+es('stl'))/3);
  const ME={me:1,name:S.name,team:S.team,ovr:o,gp,mins,ppg,rpg,apg,spg,bpg,tov,fg,tp,wins,star:(t.star-3)*1.5+badgeFx().as,d:clamp(o*.25+defPeak*.75+(['PF','C'].includes(S.pos)?2.5:0)+(t.lock-3)*2+badgeFx().dp,35,99),dw:S.nba.filter(x=>x.aw.includes('DPOY')).length,rook:n===0};C.push(ME);
  for(const c of C){c.pr=prodScore(c);c.mv=c.ovr*.6+c.pr*.5+(c.wins-41)*.25+gauss()*1.2;c.as=c.ovr*.6+c.star+c.pr*.7+c.ppg*.25+(c.wins-41)*.05+gauss()*1.5;c.dp=c.d+(c.spg||0)*2.2+(c.bpg||0)*2+(c.wins-41)*.12-Math.min(4,c.dw||0)*1.6+gauss()*2;c.ry=c.pr*.6+c.ppg*.4+gauss()*1.5;}
  const top=(k,f,g)=>C.filter(g).sort((x,y)=>y[k]-x[k]).slice(0,f),aw=[],give=(c,x)=>{if(c.me)aw.push(x);else c.p.aw[x]=(c.p.aw[x]||0)+1;};
  const an=top('mv',15,c=>c.gp>=65);an.forEach((c,i)=>give(c,i<5?'All-NBA 1st':i<10?'All-NBA 2nd':'All-NBA 3rd'));
  // voter fatigue: every MVP in a row makes the next one harder to win (for you and for the league's stars alike);
  // one season without the trophy wipes the slate clean. All-NBA teams are not affected.
  const run=L.mvpRun||null,held=c=>!!run&&(c.me?!!run.me:!run.me&&c.p.id===run.id),tired=c=>held(c)?run.n*MVP_FATIGUE:0;for(const c of C)c.mvv=c.mv-tired(c);
  const mvp=an.slice().sort((x,y)=>y.mvv-x.mvv)[0];if(mvp){give(mvp,'MVP');if(!mvp.me)mvp.p.mvps++;}
  {const streak=mvp?(held(mvp)?run.n+1:1):0;
    if(run&&mvp&&an[0]!==mvp&&held(an[0])){const h=an[0];notes.push(h.me?`🗳️ Voter fatigue: after ${run.n===1?'last year’s MVP':run.n+' straight MVPs'}, the voters went with ${mvp.name}`:mvp.me?`🗳️ The voters were ready for a new face after ${h.name}’s ${run.n===1?'MVP':run.n+' straight MVPs'}`:`🗳️ Voter fatigue costs ${h.name} another MVP: ${mvp.name} wins it`);}
    else if(mvp&&mvp.me&&streak>=2)notes.push(`🗳️ ${streak} MVPs in a row. The voters are getting restless: the next one is harder to win`);
    L.mvpRun=mvp?{me:mvp.me?1:0,id:mvp.me?null:mvp.p.id,n:streak}:null;}
  const dp=top('dp',1,c=>c.gp>=65&&c.mins>=24)[0];const asg=new Set([...top('as',24,c=>c.gp>=35),...an,...top('pr',6,c=>c.gp>=50),...top('ppg',5,c=>c.gp>=50),...(dp&&dp.ppg>=10?[dp]:[])]);asg.forEach(c=>give(c,'All-Star'));const asRank=ME.gp>=35?1+C.filter(c=>c!==ME&&c.gp>=35&&c.as>ME.as).length:0,dpRank=ME.gp>=65&&ME.mins>=24?1+C.filter(c=>c!==ME&&c.gp>=65&&c.mins>=24&&c.dp>ME.dp).length:0,dpWin=dp&&!dp.me?dp.name:'';
  if(dp)give(dp,'DPOY');const ry=top('ry',1,c=>c.gp>=65&&c.rook)[0];if(ry)give(ry,'ROY');
  const sc=top('ppg',1,c=>c.gp>=65)[0];if(sc)give(sc,'Scoring Title');
  const fm=C.filter(c=>c.team===br.champ&&c.gp>=20&&!(c.me&&/🚑/.test(inj||''))).sort((x,y)=>(y.pr+y.ovr*.25)-(x.pr+x.ovr*.25))[0];
  let mvpRank=null;if(gp>=65)mvpRank=1+C.filter(c=>!c.me&&c.gp>=65&&c.mvv>ME.mvv).length;
  const scRank=ppg>=12?1+C.filter(c=>!c.me&&c.gp>=65&&c.ppg>ppg).length:null;
  if(rival&&mvp&&mvp.p===rival)notes.push(`👑 ${rival.name} wins MVP`);
  L.hist.push({yr:n+1,champ:br.champ,mvp:mvp?.name,roy:ry?.name,dpoy:dp?.name,sc:sc?`${sc.name} (${f1(sc.ppg)})`:'',fmvp:fm?.name});
  if(gp>=65&&mins<26&&ppg>=13&&R()<.5)aw.push('6MOY');
  if(prev&&gp>=65&&o-prevO>=4&&R()<.45)aw.push('MIP');
  if(champ){aw.push('Champion');if(fm&&fm.me)aw.push('Finals MVP');}
  if(fm&&!fm.me)fm.p.aw['Finals MVP']=(fm.p.aw['Finals MVP']||0)+1;
  // the MVP is always 1st Team All-NBA, and every All-NBA player is an All-Star
  if(aw.includes('MVP')){for(const x of['All-NBA 2nd','All-NBA 3rd']){const i=aw.indexOf(x);if(i>=0)aw.splice(i,1);}if(!aw.includes('All-NBA 1st'))aw.push('All-NBA 1st');}
  if(aw.some(x=>x.startsWith('All-NBA'))&&!aw.includes('All-Star'))aw.push('All-Star');
  if(S.comeback&&S.comeback.yr===n&&gp>=65&&ppg>=Math.max(8,S.comeback.ppg*.75)){aw.push('Comeback Player');notes.push('💪 Comeback Player of the Year. You are all the way back');}if(S.comeback&&S.comeback.yr<=n)S.comeback=null;
  const c0=career();
  const fl=R()<.65?flavor({ppg,rpg,apg,bpg,tp,path}):null;if(fl)notes.unshift(fl);
  // your signature game of the season
  let best=null;if(gp>=10){const pts=Math.max(Math.round(ppg+5),Math.round(ppg*(1.45+R()*.7)+gauss()*2)),opp=pick(TEAMS.filter(x=>x!==S.team));
    best={pts,reb:Math.max(0,Math.round(rpg*1.5+R()*4)),ast:Math.max(0,Math.round(apg*1.5+R()*3)),opp,ch:false};
    // a big night from the season's stories is the season high
    const fm=fl&&fl.match(/(?:drop|score) (\d+)/);if(fm&&+fm[1]>best.pts){best.pts=+fm[1];const o2=fl.match(/on the (.+)$/);if(o2)best.opp=o2[1];}
    {const fa=fl&&fl.match(/(\d+)-assist/),fr=fl&&fl.match(/(\d+)-rebound/);if(fa)best.ast=Math.max(best.ast,+fa[1]);if(fr)best.reb=Math.max(best.reb,+fr[1]);}best.ch=best.pts>(S.careerHigh||0);if(best.ch)S.careerHigh=best.pts;
    if(!fm||+fm[1]<pts){if(pts>=60)notes.push(`💯 You drop ${pts} on the ${opp}. A night nobody will forget`);else if(pts>=50)notes.push(`🔥 You score ${pts} against the ${opp}`);}}
  if(S.farewell===n+1){notes.push('👋 Farewell tour: standing ovations in every arena');if(champ){S.lastDance=1;notes.push('🏆 You go out a champion. The Last Dance');}}
  let gs=0;for(const x of aw)gs+=GTP_AW[x]||0;if(mins>=28&&gp>=40)gs+=1;let gtp=earnGtp(gs,`Year ${n+1}`);
  const bpParts=[],bpAdd=(l,v)=>{if(v>0)bpParts.push([l,v]);};let aw0=0;for(const x of aw)aw0+=BANK_AW[x]||0;bpAdd(aw.filter(x=>BANK_AW[x]).map(x=>x==='Champion'?'title':x).join(', '),aw0);
  if(mins>=28&&gp>=40)bpAdd('starter',3);if(rounds>=0)bpAdd('playoffs',1+rounds);
  if(gp>=50)bpAdd(ppg>=20||rpg>=10||apg>=8?'big season':'defensive stats',(ppg>=25?4:ppg>=20?2:0)+(rpg>=10?2:0)+(apg>=8?2:0)+(spg+bpg>=3?2:0));
  if(best)bpAdd('signature game',best.pts>=60?4:best.pts>=50?2:0);
  if(a<=24&&gp>=40)bpAdd('young player development',2);
  if(n===0&&gp>=40)bpAdd('rookie season',3);
  if(Math.round(o)-Math.round(prevO)>=3)bpAdd('breakout year',3);
  if(gp>=80)bpAdd('iron man',2);
  bpAdd('team success',wins>=60?2:wins>=50?1:0);
  if(gp>=50&&ppg>=10&&rpg>=10&&apg>=10)bpAdd('triple-double season',5);
  else if(gp>=50&&ppg>=10&&(rpg>=10||apg>=10))bpAdd('double-double season',2);
  if(gp>=50&&ppg>=10&&tp>=.40)bpAdd('sharpshooting',2);
  if(beatRival>=0)bpAdd('beat your rival',3);else if(h2h&&h2h[0]>h2h[1])bpAdd('won the rivalry games',1);
  const msHit=[5000,10000,15000,20000,25000,30000].filter(m=>c0.pts<m&&c0.pts+ppg*gp>=m);
  if(msHit.length){bpAdd('milestone',5*msHit.length);notes.push(`🏅 Career milestone: ${msHit.map(m=>m.toLocaleString()).join(' and ')} points`);}
  const ageF=nablAgeF(a);
  const bpM=diff().primeAt&&o>=diff().primeAt&&diff().primePts?diff().primePts:(diff().nbaPts??1);
  let bp=Math.round(bpParts.reduce((x,q)=>x+q[1],0)*bpM*ageF);
  // season goals pay out bonus points and GTP
  const gl=S.goals&&S.goals.yr===n+1?S.goals.list:[],gst={ppg,rpg,apg,tp,gp,wins,rounds,champ,aw,mvpRank,rvppg:rival&&!sameTeam?rival.ppg:null,ptsAfter:c0.pts+ppg*gp};
  const gres=gl.map(g=>{const ok=goalOk(g,gst),r=goalReward(g);return{text:g.text,tier:g.tier,ok,pts:ok?r.pts:0,gtp:ok?r.gtp:0};});
  const gP=gres.reduce((x,g)=>x+g.pts,0),gG=gres.reduce((x,g)=>x+g.gtp,0);
  const gPa=gP?Math.round(gP*ageF):0;
  if(gPa)bp+=gPa;if(gG){gtp+=gG;S.gtpRun=(S.gtpRun||0)+gG;(S.gtpLog=S.gtpLog||[]).push([`Goals Year ${n+1}`,gG]);}
  const gTxt=[gPa?`+${gPa} pt${gPa===1?'':'s'}`:'',gG?`+${gG} GTP`:''].filter(Boolean).join(', ');
  if(gres.length)notes.push(`🎯 Season goals: ${gres.filter(g=>g.ok).length} of ${gres.length}${gTxt?` (${gTxt})`:''}`);
  if(bp>0){S.bank+=bp;notes.push(`💰 +${bp} bonus pts to spend (${[...bpParts.map(q=>q[0]),...(gP?['goals']:[])].join(', ')}${ageF<1?`; age ${a}: ${Math.round(ageF*100)}% as you get older`:''})`);}
  S.nba.push({asRank,dpRank,dpWin,bdg:c.bdg||[],gtp,yr:n+1,age:a,team:S.team,bench:S.bench===1,ovrIn:Math.round(dsp(prevO)),gp,mins,ppg,rpg,apg,spg,bpg,fg,tp,ft,tov,wins,po,aw,inj,ovr:Math.round(o),mvpRank,scRank,path,notes,rv,best,goals:gres,h2h,news:c.news,clutch:c.clutch,poStats:poTotals});
  // history: milestones, the all-time lists, the GOAT debate, your rival and your protégé
  const c1=career(),hist=[];
  for(const m of[10000,20000,30000,40000])if(c0.pts<m&&c1.pts>=m)hist.push(`🎉 You pass ${m.toLocaleString()} career points`);
  if(L.leg){const pl=allTime('pts'),rk=pl.findIndex(x=>x.me)+1,pv=S.atPrev,rk0=pv?pv.rk:1+pl.filter(x=>!x.me&&x.pts>c0.pts).length,ab=pv?new Set(pv.ab):null;
    // compare with where you stood last season: other players' totals grow too, so only real passes count
    const ps=pl.slice(rk).filter(x=>ab?ab.has(x.name):x.pts>c0.pts&&x.pts<=c1.pts);S.atPrev={rk,ab:pl.slice(0,rk-1).map(x=>x.name)};
    if(rk<rk0&&rk<=60)hist.push(`📜 You climb to ${ord(rk)} on the all-time scoring list${ps.length?`, passing ${ps.slice(0,2).map(x=>x.name).join(' and ')}${ps.length>2?` and ${ps.length-2} more`:''}`:''}`);
    const sl=allTime('score'),g1=sl.findIndex(x=>x.me)+1,s0=goatScore(c0),g0=S.gPrev||1+sl.filter(x=>!x.me&&x.score>s0).length;S.gPrev=g1;
    for(const th of[1,3,5,10,25,50])if(g1<=th&&g0>th&&!(S.gdSeen||[]).includes(th)){(S.gdSeen=S.gdSeen||[]).push(th);hist.push(th===1?'🐐 You are #1 in the all-time GOAT debate':`🏛️ You crack the all-time top ${th} in the GOAT debate (${ord(g1)})`);break;}
    const std=S.daily?null:goatStd(),s1=goatScore(c1);if(std&&s0<std.score&&s1>=std.score)hist.push(`🐐 You pass the GOAT standard (${std.score} by ${std.name}). Retire as the GOAT and the record is yours`);}
  if(rival){const lead=c1.pts>rival.car.pts;if(S.rvLead!=null&&lead!==S.rvLead)hist.push(lead?`⚔️ You passed ${rival.name} in career points`:`⚔️ ${rival.name} passed you in career points`);S.rvLead=lead;}
  if(h2h||beatRival>=0||lostRival>=0){const H=S.rvH2H=S.rvH2H||{w:0,l:0,pw:0,pl:0};if(h2h){H.w+=h2h[0];H.l+=h2h[1];}if(beatRival>=0)H.pw++;if(lostRival>=0)H.pl++;}
  if(S.rival&&S.rival.retired&&!S.rvDone){S.rvDone=1;const H=S.rvH2H||{w:0,l:0,pw:0,pl:0},old=S.rival;(S.oldRivals=S.oldRivals||[]).push({name:old.name,rings:old.rings||0,mvps:old.mvps||0,pts:old.car?old.car.pts:0});
    hist.push(pick([`🧓 ${old.name} hangs it up. Your rivalry ends ${H.w}-${H.l} in the regular season and ${H.pw}-${H.pl} in playoff series`,`🧓 ${old.name} retires. ${H.w>=H.l?'You got the better of him':'He got the better of you'} head to head (${H.w}-${H.l})`]));
    const nr=active(L).filter(p=>!p.retired&&p.team!==S.team&&p!==old&&p.name.split(' ').slice(-1)[0]!==(S.name||'').split(' ').slice(-1)[0]&&Math.abs((p.age||S.age)-S.age)<=3&&p.ovr>=ovr()-6).sort((x,y)=>y.ovr-x.ovr)[0];
    if(nr&&S.age<=33){nr.rival=true;S.rival=nr;S.rvH2H=null;S.rvLead=null;S.rvDone=0;S.rvTeam=nr.team;S.rvRet=0;hist.push(pick([`⚔️ A new rival rises: ${nr.name} of the ${tShort(nr.team)} says the league belongs to him now`,`⚔️ ${nr.name} (${tShort(nr.team)}) calls you out on a podcast. You have a new rival`,`⚔️ Fans have a new debate: you or ${nr.name} of the ${tShort(nr.team)}?`]));}}
  {const seen=S.clsSeen=S.clsSeen||[],was=S.clsAw=S.clsAw||{},mates=new Set((S.cls||[]).map(c=>c.name));let said=S.clsNewsAt!=null&&S.nba.length-S.clsNewsAt<2?1:0;for(const p of L.P){if(p.dyr!==L.myClassYr||!p.pick||p===S.rival||!mates.has(p.name)||(S.oldRivals||[]).some(r=>r.name===p.name))continue;
    for(const[k,v,txt]of[['MVP',p.aw['MVP']||0,x=>pick([`🎓 Your old classmate ${x} wins MVP. You remember guarding him at 15`,`🎓 ${x}, from your high school class, is the league MVP`])],['Champion',p.rings||0,x=>pick([`🎓 Classmate ${x} wins his first ring`,`🎓 ${x} from your class is a champion now`,(S.nba.some(s=>s.aw.includes('Champion'))?`🎓 ${x}, who you battled in high school, wins a ring too`:`🎓 ${x}, who you battled in high school, has a ring before you`),`🎓 Your old AAU teammate ${x} lifts the trophy`])],['All-Star',p.aw['All-Star']||0,x=>pick([`🎓 Classmate ${x} makes his first All-Star team`,`🎓 ${x}, who you grew up playing against, is an All-Star now`,`🎓 ${x} from your recruiting class gets the All-Star call`,`🎓 The kid you guarded at a summer camp, ${x}, is an All-Star`])]]){const key=p.id+k,pv=was[key]||0;was[key]=v;if(!said&&pv===0&&v>=1&&p.team!==S.team&&!seen.includes(key)){seen.push(key);hist.push(txt(p.name));said=1;S.clsNewsAt=S.nba.length;}}
    if(!said&&p.retired&&!seen.includes(p.id+'ret')&&(p.car&&p.car.pts>8000)){seen.push(p.id+'ret');hist.push(pick([`🎓 ${p.name}, from your high school class, retires after ${Math.round(p.car.pts).toLocaleString()} points`,`🎓 Your old classmate ${p.name} calls it a career`]));said=1;S.clsNewsAt=S.nba.length;}}}
  if(S.mentee){const p=L.P.find(x=>x.id===S.mentee),as=p?p.aw['All-Star']||0:0;if(p&&as>(S.menteeAS||0)){hist.push(`🧑‍🏫 Your protégé ${p.name} made ${as===1?'his first':'another'} All-Star team`);S.menteeAS=as;}}
  S.nba[S.nba.length-1].hist=hist;if(OV()>=(S.pkO||0)){S.pkO=OV();S.pkArch=archName();}
  commitPeakCandidate(c.peakCand||capturePeakCandidate(n+1,a,gp,o));
  // what happens this offseason
  const sea=S.nba.length,oo=ovr();S.queue=[];
  if(S.farewell&&S.farewell<=sea){S.retired='Retires';S.endWhy='The farewell tour is over. Every arena stood for you one last time.';S.pend=null;finish();return;}
  if((sea>=2&&oo<55)||(sea>=2&&oo<61&&R()<(a>=38?.65:.3))||(a>=42&&oo<66&&R()<.5)||a>=48){S.retired=oo<61&&a<31?'Out of the league':'Retires';S.endWhy=oo<61?`No team offered a contract at ${Math.round(dsp(oo))} OVR. The phone stops ringing.`:`At ${a}, Father Time finally catches up. Time to hang them up.`;S.pend=null;finish();return;}
  if(S.comeback&&S.comeback.yr===n+1)S.queue.push(rehabPend());
  if((a>=33&&oo<66&&R()<.5)||(a>=(t.ageless>=4?39:36)&&R()<.3))S.queue.push({ret:1});
  else if(a>=(t.ageless>=4?38:34)&&!S.farewell&&!S.fwAsked&&R()<.5){S.fwAsked=1;S.queue.push(farewellPend());}
  if(S.faAt==null)S.faAt=S.pick<=30?4:S.pick<=60?2:1;if(sea===S.faAt){const nx=sea+(a>=33?1:a>=30?2:a>=27?3:ri(3,5));S.faLen=nx-sea;S.queue.push({fa:1});S.faAt=nx;}if(S.evoPend)S.queue.push({evo:1});if(oo>=64&&a>=23&&S.nba[sea-1].wins<41&&sea!==S.faAt&&(S.faAt||0)>sea&&!S.farewell&&sea-(S.talkAt??-9)>=3&&!S.queue.some(q=>q.fa)&&R()<.45){S.queue.push({talk:1});S.talkAt=sea;}S.queue.push({sum:1});
  if(R()<.35)S.queue.push({lazy:1});
  makeGoals();
  S.pend=nextQ();
}
