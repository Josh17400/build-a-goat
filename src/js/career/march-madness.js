// ---------- college March Madness ("The Big Dance") ----------
const MM_ROUNDS=['Round of 64','Round of 32','Sweet 16','Elite 8','Final Four','National Championship'];
const MM_SHORT=['R64','R32','S16','E8','F4','Title'];
const MM_EXTRA={
  blue:['Duke Hill University','Kansas Valley','Villanova Prep State','Kentucky Blue','UCLA Pacific','Northwood Chapel'],
  power:['Ohio Valley State','Texas Metro','Michigan Bay','Florida Coast','Arizona Mesa','Indiana Crossroads','Illinois Prairie','Oregon Cascade','Georgia Piedmont','Tennessee Ridge','Maryland Harbor','Wisconsin Lakes'],
  mid:['Gonzaga Creek','Wichita Plains','Butler Metro','Davidson Pines','Loyola Harbor','Murray Valley','Drake Central','Belmont Heights','Creighton West','San Diego Bay','Dayton Flyers State','Vermont Green']
};
function mmSeed(wins,o){
  const s=wins*2+(S.tier==='blue'?8:S.tier==='power'?3:-5)+(o-65)*.25;
  if(s>=72)return 1;if(s>=68)return 2;if(s>=64)return 3;if(s>=60)return 4;
  if(s>=56)return 5;if(s>=52)return 6;if(s>=48)return 7;if(s>=45)return 8;
  if(s>=42)return 9;if(s>=39)return 10;if(s>=36)return 11;if(s>=33)return 12;
  if(s>=30)return 13;if(s>=27)return 14;if(s>=24)return 15;return 16;
}
function mmOppSeed(mySeed,rd){
  if(rd===0)return 17-mySeed;
  if(rd===1){
    const pod=[[1,16,8,9],[4,13,5,12],[3,14,6,11],[2,15,7,10]].find(p=>p.includes(mySeed))||[1,16,8,9];
    const half=pod.indexOf(mySeed)<2?pod.slice(2):pod.slice(0,2);
    return R()<.62?half[0]:half[1];
  }
  if(rd===2)return R()<.72?pick([1,2,3,4,5]):pick([6,7,8,9,10,11]);
  if(rd===3)return R()<.78?pick([1,2,3,4]):pick([5,6,7,8,9]);
  if(rd===4)return R()<.82?pick([1,2,3]):pick([4,5,6,7,8]);
  return R()<.85?pick([1,2]):pick([3,4,5,6]);
}
function mmPickOpp(seed,used){
  const tier=seed<=4?'blue':seed<=10?'power':'mid';
  const pool=[...(SCHOOLS[tier]||[]),...(MM_EXTRA[tier]||[])].filter(n=>n!==S.school&&!used.includes(n));
  const fallback=[...SCHOOLS.blue,...SCHOOLS.power,...SCHOOLS.mid,...MM_EXTRA.blue,...MM_EXTRA.power,...MM_EXTRA.mid].filter(n=>n!==S.school&&!used.includes(n));
  const name=pick(pool.length?pool:fallback);
  const str=clamp(86-seed*1.9+gauss()*2.2,52,88);
  const wins=clamp(Math.round(33-seed*0.7+gauss()*2),18,34);
  return{name,seed,tier,str,wins,losses:35-wins};
}
function mmStart(ctx){
  const seed=mmSeed(ctx.wins,ctx.o);
  const region=pick(['East','West','South','Midwest']);
  const oppSeed=mmOppSeed(seed,0);
  const opp=mmPickOpp(oppSeed,[]);
  S.mm={
    seed,region,round:0,done:false,champ:false,lostRound:-1,
    used:[opp.name],opp,games:[],
    totals:{gp:0,pts:0,reb:0,ast:0,stl:0,blk:0},
    ctx
  };
  // Bulk headless sims resolve immediately so autosim stays synchronous
  if(typeof SAVE_OFF!=='undefined'&&SAVE_OFF){mmSkipAll();mmFinalize();}
}
function mmPlayOne(){
  const m=S.mm;if(!m||m.done)return false;
  const ctx=m.ctx,opp=m.opp,rd=m.round;
  const o=ctx.o,hm=ctx.hurt?.65:1;
  // Win probability blends team strength, player OVR, seed matchup, clutch gene, and tournament pressure
  const seedEdge=(opp.seed-m.seed)*.018;
  const strEdge=(S.teamStr-opp.str)*.012;
  const cl=(S.traits&&S.traits.clutch)||3;
  const q=clamp(.50+seedEdge+strEdge+(o-68)*.012+(ctx.wins-24)*.014+(cl-3+(S.clutchExtra||0))*.028+(bsm()?.03:0)-rd*.022-(ctx.hurt?.08:0),.08,.94);
  const won=R()<q;
  const close=R()<.34;
  const ot=close&&R()<.24;
  const margin=ot?ri(1,5):close?ri(1,6):ri(7,19);
  const baseScore=Math.round(clamp(70+(S.teamStr-65)*.22+(o-65)*.14+gauss()*6,54,92));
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
  if(!won){
    m.done=true;m.champ=false;m.lostRound=rd;
  }else if(rd>=5){
    m.done=true;m.champ=true;
  }else{
    m.round=rd+1;
    const ns=mmOppSeed(m.seed,m.round);
    const no=mmPickOpp(ns,m.used);
    m.used.push(no.name);
    m.opp=no;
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
    bdg:ctx.bch,
    st:{ppg:ctx.ppg*hm,rpg:ctx.rpg*hm,apg:ctx.apg*hm,spg:ctx.spg*hm,bpg:ctx.bpg*hm},
    title:`${YR[ctx.y]} at ${S.school} · age ${S.age}`,
    line:`${f1(ctx.ppg*hm)} PPG · ${f1(ctx.rpg*hm)} RPG · ${f1(ctx.apg*hm)} APG · ${f1(ctx.spg*hm)} SPG · ${f1(ctx.bpg*hm)} BPG · ${ctx.wins}-${ctx.losses} · #${m.seed} seed · ${mmTxt}${hurtTxt}`,
    ev,acc,proj:projRange(),
    mm:{seed:m.seed,region:m.region,champ:m.champ,lostRound:m.lostRound,wins:winsInDance,mop,avgPpg,avgRpg,avgApg,games:m.games}
  });
  const maxY=S.redshirt?5:4;if(S.col.length>=maxY)S.mustDeclare=true;
  S.mm=null;
  return true;
}
