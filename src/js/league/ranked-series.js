// ---------- Ranked Starting 5: deterministic Best-of-7 possession simulator ----------
// Pure & deterministic: driven solely by makeRng(seedFrom(...)), never touches global S or R.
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

function simRankedPossession(rng,atkIdx,q,isClutch,aIsHome,score,qScores,teams,usages,events){
  const defIdx=1-atkIdx;
  const T=teams[atkIdx],O=teams[defIdx];
  const si=rankedPickShooter(usages[atkIdx],rng());
  const a=T.players[si],b=O.players[si];
  const home=(atkIdx===0?aIsHome:!aIsHome)?1.5:-1.5;
  const fatigue=q>=4?.06*(a.sk.stam-b.sk.stam):0;
  const clutch=isClutch?.25*(T.Q-O.Q):0;
  const E=T.C-O.C+.12*(b.L-a.L)+home+fatigue+clutch;
  const qIdx=q-1;

  // 1. Turnover
  const pTO=clamp(.135+.0009*(O.D-T.P)-.001*E,.07,.24);
  if(rng()<pTO){
    events.push({t:'to',atk:atkIdx,p:si,q,cl:isClutch,sA:score[0],sB:score[1]});
    return;
  }

  // 2. Shooting foul (2 free throws)
  if(rng()<.115){
    const pFT=clamp(.72+.003*(a.sk.ft-60)+.0015*E,.50,.94);
    const ft1=rng()<pFT?1:0,ft2=rng()<pFT?1:0,pts=ft1+ft2;
    score[atkIdx]+=pts;qScores[atkIdx][qIdx]+=pts;
    events.push({t:'ft',atk:atkIdx,p:si,q,cl:isClutch,made:pts,att:2,lastMiss:ft2===0,sA:score[0],sB:score[1]});
    return;
  }

  // 3-5. Shot type, conversion, and up to 3 attempts via offensive rebounds
  for(let att=0;att<3;att++){
    const pThree=clamp(.35+.0045*(a.S-a.F)+.001*(T.S-65),.15,.62);
    const is3=rng()<pThree;
    const pMake=is3
      ?clamp(.34+.0013*(a.S-.65*b.D-.35*O.D)+.0003*(T.P-65)+.0014*E,.22,.48)
      :clamp(.507+.0014*(a.F-.35*b.R-.65*O.R)+.0003*(T.S+T.P-130)+.0018*E,.32,.73);
    if(rng()<pMake){
      const pts=is3?3:2;
      score[atkIdx]+=pts;qScores[atkIdx][qIdx]+=pts;
      events.push({t:'fg',atk:atkIdx,p:si,q,cl:isClutch,is3,made:true,pts,orb:att>0,sA:score[0],sB:score[1]});
      return;
    }
    const pORB=clamp(.24+.0016*(T.B-O.B),.10,.40);
    const gotOrb=att<2&&rng()<pORB;
    events.push({t:'fg',atk:atkIdx,p:si,q,cl:isClutch,is3,made:false,pts:0,gotOrb,sA:score[0],sB:score[1]});
    if(!gotOrb)return;
  }
}

function simRankedGame(matchId,gameNum,teamA,teamB,aIsHome){
  const rng=makeRng(seedFrom(`s5:1|${matchId}|${gameNum}`));
  const teams=[teamA,teamB];
  const usages=[rankedUsageWeights(teamA),rankedUsageWeights(teamB)];
  const score=[0,0];
  const qScores=[[0,0,0,0],[0,0,0,0]];
  const events=[];
  // 4 regulation quarters
  for(let q=1;q<=4;q++){
    const N=22+Math.floor(5*rng());
    for(let pair=0;pair<N;pair++){
      const cl=q===4&&pair>=N-4&&Math.abs(score[0]-score[1])<=5;
      const first=pair%2;
      simRankedPossession(rng,first,q,cl,aIsHome,score,qScores,teams,usages,events);
      simRankedPossession(rng,1-first,q,cl,aIsHome,score,qScores,teams,usages,events);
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
      simRankedPossession(rng,first,q,cl,aIsHome,score,qScores,teams,usages,events);
      simRankedPossession(rng,1-first,q,cl,aIsHome,score,qScores,teams,usages,events);
    }
  }
  // Safety tie-break if somehow still tied after 10 OTs
  if(score[0]===score[1]){
    const w=rng()<.5?0:1;
    score[w]+=2;qScores[w][q-1]+=2;
    events.push({t:'fg',atk:w,p:0,q,cl:true,is3:false,made:true,pts:2,orb:false,sA:score[0],sB:score[1]});
  }
  return{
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
}

function simRankedSeries(matchId,squadA,squadB){
  const mid=String(matchId||'match');
  const teamA=squadA&&squadA.players?squadA:rateRankedSquad(squadA);
  const teamB=squadB&&squadB.players?squadB:rateRankedSquad(squadB);
  const homeA=makeRng(seedFrom(`home|${mid}`))()<.5;
  let winsA=0,winsB=0;
  const games=[];
  for(let g=1;g<=7&&winsA<4&&winsB<4;g++){
    const aIsHome=RANKED_HOME_SEQ[g-1]===0?homeA:!homeA;
    const gm=simRankedGame(mid,g,teamA,teamB,aIsHome);
    if(gm.winner===0)winsA++;else winsB++;
    games.push(gm);
  }
  return{
    v:1,
    matchId:mid,
    homeA,
    winsA,
    winsB,
    winner:winsA===4?0:1,
    games,
    teamA,
    teamB
  };
}
