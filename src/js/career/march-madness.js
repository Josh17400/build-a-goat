// ---------- college March Madness ("The Big Dance"): full 64-team bracket ----------
const MM_ROUNDS=['Round of 64','Round of 32','Sweet 16','Elite 8','Final Four','National Championship'];
const MM_SHORT=['R64','R32','S16','E8','F4','Title'];
const MM_REGIONS=['East','West','South','Midwest'];
const MM_SEED_PAIRS=[[1,16],[8,9],[5,12],[4,13],[6,11],[3,14],[7,10],[2,15]];
const MM_EXTRA={
  blue:[
    'Duke Hill University','Kansas Valley','Villanova Prep State','Kentucky Blue','UCLA Pacific','Northwood Chapel',
    'UConn Harbor','Purdue Foundry','Houston Bayou','Gonzaga Creek','Baylor Brazos','Syracuse Ridge',
    'Michigan State Pines','Indiana Crossroads'
  ],
  power:[
    'Ohio Valley State','Texas Metro','Michigan Bay','Florida Coast','Arizona Mesa','Illinois Prairie',
    'Oregon Cascade','Georgia Piedmont','Tennessee Ridge','Maryland Harbor','Wisconsin Lakes','Auburn Plains',
    'Alabama Crimson Tech','Arkansas Ozark','Virginia Cavalier','Clemson Foothills','Marquette Metro','Creighton West',
    'Xavier Crossroads','Iowa Heartland','Oklahoma Red River','Colorado Summit'
  ],
  mid:[
    'Wichita Plains','Butler Metro','Davidson Pines','Loyola Harbor','Murray Valley','Drake Central',
    'Belmont Heights','San Diego Bay','Dayton Flyers State','Vermont Green','VCU River City','Memphis Bluff',
    'Saint Mary’s Coast','Nevada Sierra','Boise Foothills','Yale Elm College','Princeton Ivy','Liberty Ridge',
    'Grand Canyon Mesa','Charleston Harbor','Furman Valley','Oral Roberts Plains','Colgate Hills','Akron Rubber Tech'
  ]
};
function mmSeed(wins,o){
  const s=wins*2+(S.tier==='blue'?8:S.tier==='power'?3:-5)+(o-65)*.25;
  if(s>=72)return 1;if(s>=68)return 2;if(s>=64)return 3;if(s>=60)return 4;
  if(s>=56)return 5;if(s>=52)return 6;if(s>=48)return 7;if(s>=45)return 8;
  if(s>=42)return 9;if(s>=39)return 10;if(s>=36)return 11;if(s>=33)return 12;
  if(s>=30)return 13;if(s>=27)return 14;if(s>=24)return 15;return 16;
}
function mmMakeTeam(seed,used){
  const tier=seed<=4?'blue':seed<=10?'power':'mid';
  const pool=[...(SCHOOLS[tier]||[]),...(MM_EXTRA[tier]||[])].filter(n=>n!==S.school&&!used.has(n));
  const fallback=[...SCHOOLS.blue,...SCHOOLS.power,...SCHOOLS.mid,...MM_EXTRA.blue,...MM_EXTRA.power,...MM_EXTRA.mid].filter(n=>n!==S.school&&!used.has(n));
  const n=pool.length?pick(pool):fallback.length?pick(fallback):`State #${used.size+1}`;
  used.add(n);
  const r=Math.round(clamp(86-seed*1.9+gauss()*2.2,52,88));
  const w=clamp(Math.round(33-seed*0.7+gauss()*2),18,34);
  return{n,s:seed,r,w};
}
function mmSimNpc(a,b){
  const q=clamp(.50+(b.s-a.s)*.024+(a.r-b.r)*.013,.07,.93);
  const aWon=R()<q;
  const close=R()<.34,ot=close&&R()<.2,margin=ot?ri(1,5):close?ri(1,6):ri(7,19);
  const base=Math.round(clamp(70+((a.r+b.r)/2-65)*.2+gauss()*5,55,90));
  const hi=base+(ot?6:0),lo=Math.max(46,hi-margin);
  return{a,b,sa:aWon?hi:lo,sb:aWon?lo:hi,ot,winner:aWon?a:b,done:true};
}
function mmOppFromTeam(t){return{name:t.n,seed:t.s,str:t.r,wins:t.w,losses:35-t.w};}
function mmTeamStr(){return S.weekly&&S.weekly.id==='cinderella'?76:S.teamStr;}
function mmBuildBracket(mySeed,myRegion,ctx){
  const used=new Set([S.school]);
  const regs={};
  let mySlot=0,firstOpp=null;
  for(const rg of MM_REGIONS){
    const bySeed={};
    for(let sd=1;sd<=16;sd++){
      bySeed[sd]=(rg===myRegion&&sd===mySeed)?{n:S.school,s:mySeed,r:Math.round(mmTeamStr()),w:ctx.wins,me:1}:mmMakeTeam(sd,used);
    }
    if(rg===myRegion){
      const r0=MM_SEED_PAIRS.map(([s1,s2],idx)=>{
        const t1=bySeed[s1],t2=bySeed[s2];
        if(t1.me||t2.me){mySlot=idx;firstOpp=t1.me?t2:t1;return{a:t1,b:t2,sa:0,sb:0,winner:null,done:false,mine:true};}
        return mmSimNpc(t1,t2);
      });
      regs[rg]={r0,r1:[null,null,null,null],r2:[null,null],r3:[null],champ:null};
    }else{
      const r0=MM_SEED_PAIRS.map(([s1,s2])=>mmSimNpc(bySeed[s1],bySeed[s2]));
      const r1=[0,2,4,6].map(i=>mmSimNpc(r0[i].winner,r0[i+1].winner));
      const r2=[0,2].map(i=>mmSimNpc(r1[i].winner,r1[i+1].winner));
      const r3=[mmSimNpc(r2[0].winner,r2[1].winner)];
      regs[rg]={r0,r1,r2,r3,champ:r3[0].winner};
    }
  }
  // Final Four pairings: [East vs West], [South vs Midwest]
  const mySfIdx=(myRegion==='East'||myRegion==='West')?0:1;
  const f4=[null,null];
  if(mySfIdx===0)f4[1]=mmSimNpc(regs.South.champ,regs.Midwest.champ);
  else f4[0]=mmSimNpc(regs.East.champ,regs.West.champ);
  return{regs,f4,champ:null,mySlot,mySfIdx,firstOpp};
}
function mmStart(ctx){
  const seed=mmSeed(ctx.wins,ctx.o);
  const region=pick(MM_REGIONS);
  const br=mmBuildBracket(seed,region,ctx);
  const opp=mmOppFromTeam(br.firstOpp);
  S.mm={
    seed,region,round:0,done:false,champ:false,lostRound:-1,
    bracket:{regs:br.regs,f4:br.f4,champ:null},mySlot:br.mySlot,mySfIdx:br.mySfIdx,
    opp,games:[],
    totals:{gp:0,pts:0,reb:0,ast:0,stl:0,blk:0},
    ctx
  };
  // Bulk headless sims resolve immediately so autosim stays synchronous
  if(typeof SAVE_OFF!=='undefined'&&SAVE_OFF){mmSkipAll();mmFinalize();}
}
function mmFinishRestOfBracket(m,myWinner){
  const br=m.bracket,rg=br.regs[m.region],rd=m.round;
  if(rd===0){
    const r0=rg.r0;
    const r1=[0,2,4,6].map(i=>mmSimNpc(r0[i].winner,r0[i+1].winner));
    const r2=[0,2].map(i=>mmSimNpc(r1[i].winner,r1[i+1].winner));
    const r3=[mmSimNpc(r2[0].winner,r2[1].winner)];
    rg.r1=r1;rg.r2=r2;rg.r3=r3;rg.champ=r3[0].winner;
  }else if(rd===1){
    const r1=rg.r1;
    const r2=[0,2].map(i=>mmSimNpc(r1[i].winner,r1[i+1].winner));
    const r3=[mmSimNpc(r2[0].winner,r2[1].winner)];
    rg.r2=r2;rg.r3=r3;rg.champ=r3[0].winner;
  }else if(rd===2){
    const r2=rg.r2;
    const r3=[mmSimNpc(r2[0].winner,r2[1].winner)];
    rg.r3=r3;rg.champ=r3[0].winner;
  }else if(rd===3){
    rg.champ=myWinner;
  }
  if(rd<=3){
    const pairReg=m.region==='East'?'West':m.region==='West'?'East':m.region==='South'?'Midwest':'South';
    const sf=m.region==='East'||m.region==='South'?mmSimNpc(rg.champ,br.regs[pairReg].champ):mmSimNpc(br.regs[pairReg].champ,rg.champ);
    br.f4[m.mySfIdx]=sf;
  }
  if(rd<=4){
    br.champ=mmSimNpc(br.f4[0].winner,br.f4[1].winner);
  }
}
function mmPlayOne(){
  const m=S.mm;if(!m||m.done)return false;
  const ctx=m.ctx,opp=m.opp,rd=m.round;
  const o=ctx.o,hm=ctx.hurt?.65:1;
  // Win probability blends team strength, player OVR, seed matchup, clutch gene, and tournament pressure
  const seedEdge=(opp.seed-m.seed)*.018;
  const tStr=mmTeamStr();
  const strEdge=(tStr-opp.str)*.012;
  const cl=(S.traits&&S.traits.clutch)||3;
  const q=clamp(.50+seedEdge+strEdge+(o-68)*.012+(ctx.wins-24)*.014+(cl-3+(S.clutchExtra||0))*.028+(bsm()?.03:0)-rd*.022-(ctx.hurt?.08:0),.08,.94);
  const won=R()<q;
  const close=R()<.34;
  const ot=close&&R()<.24;
  const margin=ot?ri(1,5):close?ri(1,6):ri(7,19);
  const baseScore=Math.round(clamp(70+(tStr-65)*.22+(o-65)*.14+gauss()*6,54,92));
  const myScore=won?baseScore+(ot?6:0):Math.max(48,baseScore-margin+(ot?6:0));
  const oppScore=won?Math.max(46,myScore-margin):myScore+margin;
  // Single-game player box score
  const hot=(won?.08:-.06)+(rd>=4?.06:0)+(cl-3)*.02;
  const pts=Math.max(2,Math.round(ctx.ppg*hm*(1+hot+gauss()*.22)));
  const reb=Math.max(0,Math.round(ctx.rpg*hm*(1+gauss()*.25)));
  const ast=Math.max(0,Math.round(ctx.apg*hm*(1+gauss()*.28)));
  const stl=Math.max(0,Math.round(ctx.spg*hm*(1+gauss()*.45)));
  const blk=Math.max(0,Math.round(ctx.bpg*hm*(1+gauss()*.45)));
  const upset=won&&m.seed>=opp.seed+3;
  let note='';
  if(won){
    if(rd===5)note=ot?`Overtime classic! You drop ${pts} pts to cut down the nets!`:pts>=28?`Signature title game! You pour in ${pts} pts to win it all!`:`You lead ${S.school} past #${opp.seed} ${opp.name} for the National Championship!`;
    else if(upset)note=`March Madness upset! #${m.seed} ${S.school} shocks #${opp.seed} ${opp.name} behind your ${pts} pts!`;
    else if(ot)note=`Overtime thriller! You finish with ${pts} pts, ${reb} reb, ${ast} ast to survive and advance.`;
    else if(pts>=30)note=`Tourney takeover! You erupt for ${pts} pts as ${S.school} rolls into the ${MM_ROUNDS[rd+1]}.`;
    else if(pts>=20&&reb>=10)note=`Monster double-double (${pts} pts, ${reb} reb) powers ${S.school} forward.`;
    else if(pts>=20&&ast>=8)note=`Floor general clinic: ${pts} pts and ${ast} ast in the win.`;
    else note=`Survive and advance! ${pts} pts, ${reb} reb, ${ast} ast against #${opp.seed} ${opp.name}.`;
  }else{
    if(rd===5)note=ot?`Heartbreak in overtime in the Title Game. You gave everything with ${pts} pts.`:`So close — #${opp.seed} ${opp.name} takes the National Championship.`;
    else if(ot)note=`Buzzer-beater heartbreak in overtime against #${opp.seed} ${opp.name} (${pts} pts).`;
    else if(m.seed<=3&&opp.seed>=10)note=`Shocking upset — #${opp.seed} ${opp.name} ends your season early.`;
    else note=`Season ends in the ${MM_ROUNDS[rd]} against #${opp.seed} ${opp.name} (${pts} pts, ${reb} reb, ${ast} ast).`;
  }
  m.games.push({rd,roundName:MM_ROUNDS[rd],oppName:opp.name,oppSeed:opp.seed,won,myScore,oppScore,ot,pts,reb,ast,stl,blk,note});
  m.totals.gp++;m.totals.pts+=pts;m.totals.reb+=reb;m.totals.ast+=ast;m.totals.stl+=stl;m.totals.blk+=blk;
  // Record result into the full 64-team bracket
  const br=m.bracket,rg=br&&br.regs[m.region];
  const curGm=br?(rd<=3?rg['r'+rd][rd===3?0:m.mySlot]:rd===4?br.f4[m.mySfIdx]:br.champ):null;
  let winTm=null;
  if(curGm){
    const aIsMe=!!curGm.a.me;
    curGm.sa=aIsMe?myScore:oppScore;curGm.sb=aIsMe?oppScore:myScore;curGm.ot=ot;curGm.done=true;
    curGm.winner=won?(aIsMe?curGm.a:curGm.b):(aIsMe?curGm.b:curGm.a);
    winTm=curGm.winner;
  }
  if(!won){
    m.done=true;m.champ=false;m.lostRound=rd;
    if(br)mmFinishRestOfBracket(m,winTm);
  }else if(rd>=5){
    m.done=true;m.champ=true;
  }else{
    m.round=rd+1;
    if(br){
      if(m.round<=3){
        const prevArr=rg['r'+rd],nextSlot=Math.floor(m.mySlot/2),nextArr=[];
        for(let i=0;i<prevArr.length;i+=2){
          const t1=prevArr[i].winner,t2=prevArr[i+1].winner;
          if(Math.floor(i/2)===nextSlot){
            nextArr.push({a:t1,b:t2,sa:0,sb:0,winner:null,done:false,mine:true});
            m.opp=mmOppFromTeam(t1.me?t2:t1);
          }else{
            nextArr.push(mmSimNpc(t1,t2));
          }
        }
        rg['r'+m.round]=nextArr;
        m.mySlot=nextSlot;
      }else if(m.round===4){
        rg.champ=winTm;
        const pairReg=m.region==='East'?'West':m.region==='West'?'East':m.region==='South'?'Midwest':'South';
        const pairChamp=br.regs[pairReg].champ;
        const sf=m.region==='East'||m.region==='South'
          ?{a:winTm,b:pairChamp,sa:0,sb:0,winner:null,done:false,mine:true}
          :{a:pairChamp,b:winTm,sa:0,sb:0,winner:null,done:false,mine:true};
        br.f4[m.mySfIdx]=sf;
        m.opp=mmOppFromTeam(pairChamp);
      }else if(m.round===5){
        const otherChamp=br.f4[1-m.mySfIdx].winner;
        br.champ=m.mySfIdx===0
          ?{a:winTm,b:otherChamp,sa:0,sb:0,winner:null,done:false,mine:true}
          :{a:otherChamp,b:winTm,sa:0,sb:0,winner:null,done:false,mine:true};
        m.opp=mmOppFromTeam(otherChamp);
      }
    }
  }
  return true;
}
function mmSkipAll(){
  const m=S.mm;if(!m)return false;
  let g=0;while(!m.done&&g++<10)mmPlayOne();
  return true;
}
function mmFinalize(){
  const m=S.mm;if(!m)return false;
  if(!m.done)mmSkipAll();
  const ctx=m.ctx,winsInDance=m.games.filter(x=>x.won).length;
  const gp=m.totals.gp||1,avgPpg=m.totals.pts/gp,avgRpg=m.totals.reb/gp,avgApg=m.totals.ast/gp;
  const acc=ctx.acc.slice(),ev=ctx.ev.slice();
  const mmTxt=m.champ?'🏆 NATIONAL CHAMPIONS':`Lost in the ${MM_ROUNDS[m.lostRound]||'Round of 64'}`;
  const tourneyBp=winsInDance*2;
  if(tourneyBp>0){S.bank+=tourneyBp;ev.push([1,`🏀 Big Dance (#${m.seed} seed, ${winsInDance} win${winsInDance===1?'':'s'}): +${tourneyBp} bonus pt${tourneyBp===1?'':'s'}`]);}
  let mop=false;
  if(m.champ){
    if(!ctx.hurt){
      S.hype+=10;
      acc.push('🏆 National Champion');
      if(avgPpg>=17){mop=true;acc.push(`🏅 Tournament MOP (${f1(avgPpg)} PPG)`);S.hype+=3;}
      if(!S.badges.includes('Big Shot Maker')){
        S.badges.push('Big Shot Maker');S.traits.clutch=Math.min(5,S.traits.clutch+2);up('cons',6);up('iq',3);
        acc.push('🎯 You earn the BIG SHOT MAKER badge: +2 Clutch, +6 Consistency, +3 IQ. You thrive under pressure for life.');
      }
    }
  }else if(winsInDance>=4&&!ctx.hurt){S.hype+=5;}
  else if(winsInDance>=3&&!ctx.hurt){S.hype+=3;}
  else if(winsInDance>=2&&!ctx.hurt){S.hype+=1.5;}
  if(m.seed>=10&&winsInDance>=2)acc.push(`✨ Cinderella Run (#${m.seed} seed to ${MM_ROUNDS[Math.min(5,winsInDance)]})`);
  const cg=earnGtp((acc.includes('🏅 National Player of the Year')?3:0)+(acc.includes('🎖️ All-American')?1:0)+(acc.includes('🏆 National Champion')?4:0),'College');
  if(cg>0)acc.push(`🪙 +${cg} GTP`);
  S.hype=Math.max(0,S.hype);
  const hm=ctx.hurt?.6:1,hurtTxt=ctx.hurt?` · ${ri(3,8)} games (injured)`:'';
  S.hurt=0;S.banned=false;
  S.col.push({
    school:S.school,
    bdg:ctx.bch,
    st:{ppg:ctx.ppg*hm,rpg:ctx.rpg*hm,apg:ctx.apg*hm,spg:ctx.spg*hm,bpg:ctx.bpg*hm},
    title:`${YR[ctx.y]} at ${S.school} · age ${S.age}`,
    line:`${f1(ctx.ppg*hm)} PPG · ${f1(ctx.rpg*hm)} RPG · ${f1(ctx.apg*hm)} APG · ${f1(ctx.spg*hm)} SPG · ${f1(ctx.bpg*hm)} BPG · ${ctx.wins}-${ctx.losses} · #${m.seed} seed · ${mmTxt}${hurtTxt}`,
    ev,acc,proj:projRange(),
    mm:{seed:m.seed,region:m.region,champ:m.champ,lostRound:m.lostRound,wins:winsInDance,mop,avgPpg,avgRpg,avgApg,games:m.games}
  });
  const maxY=S.weekly&&S.weekly.id==='one_and_done'?1:S.weekly&&S.weekly.id==='cinderella'?4:S.redshirt?5:4;if(S.col.length>=maxY)S.mustDeclare=true;
  if(!globalThis.__io&&typeof recordMilestoneProgress==='function')recordMilestoneProgress({type:'college_tourney',champ:m.champ,mop,wins:winsInDance,tier:S.tier,weekly:S.weekly});
  S.mm=null;
  return true;
}
