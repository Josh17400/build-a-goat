// ---------- Ranked Starting 5 Engine v2: deterministic Best-of-7 possession simulator ----------
// Pure & deterministic: driven solely by makeRng(seedFrom(...)), never touches global S or R.
// Features realistic talent-gap blowouts, all 25 skill sensitivities, 12 Rock-Paper-Scissors matchups,
// tempo-adjusted pace, shuffled 16-value variance decks, and canonical SimCast event emission.
const RANKED_HOME_SEQ=[0,0,1,1,0,1,0];

function rankedUsageWeights(team){
  const w=team.players.map(p=>{
    const u=.55*Math.max(p.S,p.F)+.20*p.P+.25*p.Q;
    return u*u;
  });
  const tot=w.reduce((a,b)=>a+b,0)||1;
  return w.map(x=>x/tot);
}

function rankedPickShooter(probs,u){
  let acc=0;
  for(let i=0;i<probs.length;i++){acc+=probs[i];if(u<=acc)return i;}
  return probs.length-1;
}

// Shuffled 16-value probability deck for controlled equal-team variance (16% independent draws on FGs)
function makeVarianceDeck(rng){
  let cards=[];
  function refill(){
    cards=new Array(16);
    for(let i=0;i<16;i++)cards[i]=(i+rng())/16;
    for(let i=15;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      const tmp=cards[i];cards[i]=cards[j];cards[j]=tmp;
    }
  }
  return{
    draw(isFg){
      if(isFg&&rng()<0.16)return rng();
      if(!cards.length)refill();
      return cards.pop();
    }
  };
}

function makeTeamDecks(rng){
  return{
    to:makeVarianceDeck(rng),
    foul:makeVarianceDeck(rng),
    fg3:makeVarianceDeck(rng),
    fg2:makeVarianceDeck(rng),
    orb:makeVarianceDeck(rng)
  };
}

function simRankedPossession(rng,atkIdx,q,isClutch,aIsHome,score,qScores,teams,usages,decks,delta,events){
  const defIdx=1-atkIdx;
  const T=teams[atkIdx],O=teams[defIdx];
  const D=decks[atkIdx];
  const si=rankedPickShooter(usages[atkIdx],rng());
  const a=T.players[si],b=O.players[si];
  const attackingSign=atkIdx===0?1:-1;
  const home=(atkIdx===0?aIsHome:!aIsHome)?0.65:-0.65;
  const fatigue=q>=4?0.055*(a.sk.stam-b.sk.stam):0;
  const clutch=isClutch?0.12*(T.Q-O.Q):0;
  const E=attackingSign*delta+0.18*(b.L-a.L)+home+fatigue+clutch;
  const qIdx=q-1;

  // 1. Turnover
  const pTO=clamp(0.132+0.00135*(0.17*(O.D-a.safe+b.press-T.P)-E),0.055,0.30);
  if(D.to.draw(false)<pTO){
    events.push({t:'to',atk:atkIdx,p:si,q,cl:isClutch,sA:score[0],sB:score[1]});
    return;
  }

  // 2. Shooting foul (2 free throws)
  const pFoul=clamp(0.11+0.0009*(0.11*(a.rim+a.low-b.R-O.R)+E),0.06,0.21);
  if(D.foul.draw(false)<pFoul){
    const pFT=clamp(0.75+0.0038*(a.sk.ft-68),0.50,0.96);
    const ft1=rng()<pFT?1:0,ft2=rng()<pFT?1:0,pts=ft1+ft2;
    score[atkIdx]+=pts;qScores[atkIdx][qIdx]+=pts;
    events.push({t:'ft',atk:atkIdx,p:si,q,cl:isClutch,made:pts,att:2,lastMiss:ft2===0,sA:score[0],sB:score[1]});
    return;
  }

  // 3-5. Shot type, conversion, and up to 3 attempts via offensive rebounds
  for(let att=0;att<3;att++){
    const pThree=clamp(0.37+0.005*(a.S-a.two),0.14,0.66);
    const is3=rng()<pThree;
    let pMake;
    if(is3){
      const threeQuality=
        0.145*(a.S-0.6*b.D-0.4*O.D)
        +0.13*(T.P-80)
        +0.12*(a.sk.cons-80);
      pMake=clamp(0.361+0.0025*(E+threeQuality),0.16,0.57);
    }else{
      const twoQuality=
        0.22*(a.two-0.45*b.R-0.55*O.R)
        +0.025*(T.S-80)
        +0.02*(a.sk.offb-80)
        +0.21*(a.sk.speed-80)
        -0.075*(b.sk.lat-80)
        +0.13*(a.sk.pass-80)
        +0.075*(a.sk.handle-80)
        +0.065*(a.sk.layup-80)
        +0.11*(a.sk.fade-80)
        +0.06*(a.sk.cons-80)
        +0.057*(a.sk.close+a.sk.dunk+a.sk.str+a.sk.post+a.sk.hook-400)
        -0.057*(b.sk.blk+b.sk.str-160);
      pMake=clamp(0.538+0.0038*(E+twoQuality),0.25,0.83);
    }
    const drawVal=is3?D.fg3.draw(true):D.fg2.draw(true);
    if(drawVal<pMake){
      const pts=is3?3:2;
      score[atkIdx]+=pts;qScores[atkIdx][qIdx]+=pts;
      events.push({t:'fg',atk:atkIdx,p:si,q,cl:isClutch,is3,made:true,pts,orb:att>0,sA:score[0],sB:score[1]});
      return;
    }
    const pORB=clamp(0.238+0.00155*(E+0.18*(T.oreb-O.dreb)+0.14*(T.B-O.B)),0.075,0.46);
    const gotOrb=att<2&&D.orb.draw(false)<pORB;
    events.push({t:'fg',atk:atkIdx,p:si,q,cl:isClutch,is3,made:false,pts:0,orb:att>0,gotOrb,sA:score[0],sB:score[1]});
    if(!gotOrb)return;
  }
}

function calcSeriesDelta(teamA,teamB){
  const gap=teamA.O-teamB.O;
  const talent=0.53*gap+1.8*clamp(gap/5,-1,1);
  const matchupEdge=typeof styleMatchupEdge==='function'?styleMatchupEdge(teamA.style,teamB.style):0;
  return{gap,talent,matchupEdge,delta:talent+teamA.power-teamB.power+matchupEdge};
}

function simRankedGame(matchId,gameNum,teamA,teamB,aIsHome,deltaOverride,skipEvents){
  const rng=makeRng(seedFrom(`s5:2|${matchId}|${gameNum}`));
  const teams=[teamA,teamB];
  const usages=[rankedUsageWeights(teamA),rankedUsageWeights(teamB)];
  const decks=[makeTeamDecks(rng),makeTeamDecks(rng)];
  const delta=deltaOverride!=null?deltaOverride:calcSeriesDelta(teamA,teamB).delta;

  const fastBreakTeamCount=(teamA.style==='showtime'?1:0)+(teamB.style==='showtime'?1:0);
  const twinTowerTeamCount=(teamA.style==='towers'?1:0)+(teamB.style==='towers'?1:0);
  const tempo=Math.round(clamp((teamA.speed+teamB.speed-160)/22+fastBreakTeamCount-0.5*twinTowerTeamCount,-2,2));

  const score=[0,0];
  const qScores=[[0,0,0,0],[0,0,0,0]];
  const events=[];

  // 4 regulation quarters
  for(let q=1;q<=4;q++){
    const N=22+Math.floor(5*rng())+tempo;
    for(let pair=0;pair<N;pair++){
      const cl=q===4&&pair>=N-4&&Math.abs(score[0]-score[1])<=5;
      const first=pair%2;
      simRankedPossession(rng,first,q,cl,aIsHome,score,qScores,teams,usages,decks,delta,events);
      simRankedPossession(rng,1-first,q,cl,aIsHome,score,qScores,teams,usages,decks,delta,events);
    }
  }

  // Overtime periods (10 possessions each until separated)
  let q=4;
  while(score[0]===score[1]&&q<14){
    q++;
    qScores[0].push(0);qScores[1].push(0);
    for(let pair=0;pair<10;pair++){
      const cl=pair>=6&&Math.abs(score[0]-score[1])<=5;
      const first=pair%2;
      simRankedPossession(rng,first,q,cl,aIsHome,score,qScores,teams,usages,decks,delta,events);
      simRankedPossession(rng,1-first,q,cl,aIsHome,score,qScores,teams,usages,decks,delta,events);
    }
  }

  // Safety tie-break if somehow still tied after 10 OTs
  if(score[0]===score[1]){
    const w=rng()<.5?0:1;
    score[w]+=2;qScores[w][q-1]+=2;
    events.push({t:'fg',atk:w,p:0,q,cl:true,is3:false,made:true,pts:2,orb:false,sA:score[0],sB:score[1]});
  }

  const rawGame={
    game:gameNum,
    aIsHome,
    scoreA:score[0],
    scoreB:score[1],
    winner:score[0]>score[1]?0:1,
    ot:q-4,
    qA:qScores[0],
    qB:qScores[1],
    events
  };
  if(!skipEvents&&typeof buildGameEvents==='function'){
    rawGame.simEvents=buildGameEvents(matchId,gameNum,rawGame,teamA,teamB);
  }
  return rawGame;
}

function resolveTeamForSeries(squad,chem){
  const chemDefault=typeof CHEM_START==='number'?CHEM_START:50;
  if(squad&&squad.players){
    if(chem==null||chem===squad.chemistry)return squad;
    const c=clamp(Math.round(+chem),0,100);
    const nextBonus=typeof chemistryBonus==='function'?chemistryBonus(c):+(0.006*(c-chemDefault)).toFixed(4);
    const prevBonus=squad.chemPower||0;
    return{...squad,chemistry:c,chemPower:nextBonus,power:+(squad.power-prevBonus+nextBonus).toFixed(4),C:+(squad.power-prevBonus+nextBonus).toFixed(4)};
  }
  return rateRankedSquad(squad,{chemistry:chem!=null?chem:chemDefault});
}

function simRankedSeries(matchId,squadA,squadB,opts){
  opts=opts||{};
  const mid=String(matchId||'match');
  const teamA=resolveTeamForSeries(squadA,opts.chemA);
  const teamB=resolveTeamForSeries(squadB,opts.chemB);
  const calc=calcSeriesDelta(teamA,teamB);
  const homeA=makeRng(seedFrom(`home|${mid}`))()<.5;
  let winsA=0,winsB=0;
  const games=[];
  for(let g=1;g<=7&&winsA<4&&winsB<4;g++){
    const aIsHome=RANKED_HOME_SEQ[g-1]===0?homeA:!homeA;
    const gm=simRankedGame(mid,g,teamA,teamB,aIsHome,calc.delta,!!opts.skipEvents);
    if(gm.winner===0)winsA++;else winsB++;
    games.push(gm);
  }
  return{
    v:RANKED_ENGINE_V,
    engineV:RANKED_ENGINE_V,
    matchId:mid,
    homeA,
    winsA,
    winsB,
    winner:winsA===4?0:1,
    games,
    teamA,
    teamB,
    delta:calc.delta,
    matchup:typeof matchupSummary==='function'?matchupSummary(teamA.style,teamB.style):null
  };
}
