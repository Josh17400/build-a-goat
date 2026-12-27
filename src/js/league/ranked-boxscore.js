// ---------- Ranked Starting 5 Engine v2: canonical event-driven box-score attribution, live SimCast prefix & Series MVP ----------
// Reconciles 100% with buildGameEvents() so SimCast live playback and final box scores are identical.

function blankRankedBoxRow(p,slotIdx){
  return{
    id:p.id,name:p.name,slot:RANKED_SLOTS[slotIdx],archName:p.archName,
    pts:0,reb:0,oreb:0,dreb:0,ast:0,stl:0,blk:0,tov:0,
    fgm:0,fga:0,tpm:0,tpa:0,ftm:0,fta:0,clPts:0,gwShots:0
  };
}

function boxFromEvents(events,upToIdx,squadA,squadB){
  const teamA=squadA&&squadA.players?squadA:rateRankedSquad(squadA);
  const teamB=squadB&&squadB.players?squadB:rateRankedSquad(squadB);
  const list=Array.isArray(events)?events:[];
  const box=[
    teamA.players.map((p,i)=>blankRankedBoxRow(p,i)),
    teamB.players.map((p,i)=>blankRankedBoxRow(p,i))
  ];
  const endIdx=upToIdx==null?list.length-1:Math.min(list.length-1,Math.floor(upToIdx));
  const qA=[0,0,0,0],qB=[0,0,0,0];
  let scoreA=0,scoreB=0,period=1,clockEnd=RANKED_REG_PERIOD_DS;

  let curRunTeam=-1,curRunPts=0,bestRun={team:-1,pts:0,q:1};
  let maxDeficit=[0,0];
  let lastLeadChange=null,clutchBlock=null,goAhead=null;

  for(let i=0;i<=endIdx;i++){
    const e=list[i];
    if(!e)continue;
    const q=e.period||1;
    while(qA.length<q){qA.push(0);qB.push(0);}
    const qIdx=q-1;
    const atk=e.offense,def=1-atk;
    const row=box[atk][e.shooter];
    const prevSA=scoreA,prevSB=scoreB;

    if(e.kind==='to'){
      row.tov++;
      if(e.stealer>=0)box[def][e.stealer].stl++;
    }else if(e.kind==='ft'){
      row.fta+=e.ftAtt;
      row.ftm+=e.ftMade;
      row.pts+=e.ftMade;
      if(e.clutch&&e.ftMade>0)row.clPts+=e.ftMade;
      if(e.rebounder>=0&&e.reboundTeam>=0){
        box[e.reboundTeam][e.rebounder].reb++;
        if(e.isOreb)box[e.reboundTeam][e.rebounder].oreb++;
        else box[e.reboundTeam][e.rebounder].dreb++;
      }
      if(e.ftMade>0){
        if(atk===0){scoreA+=e.ftMade;qA[qIdx]+=e.ftMade;}
        else{scoreB+=e.ftMade;qB[qIdx]+=e.ftMade;}
        if(curRunTeam===atk)curRunPts+=e.ftMade;else{curRunTeam=atk;curRunPts=e.ftMade;}
        if(curRunPts>bestRun.pts)bestRun={team:atk,pts:curRunPts,q};
      }
    }else if(e.kind==='fg'){
      row.fga++;
      if(e.is3)row.tpa++;
      if(e.made){
        row.fgm++;
        if(e.is3)row.tpm++;
        row.pts+=e.points;
        if(e.clutch)row.clPts+=e.points;
        if(e.assister>=0)box[atk][e.assister].ast++;
        if(atk===0){scoreA+=e.points;qA[qIdx]+=e.points;}
        else{scoreB+=e.points;qB[qIdx]+=e.points;}
        if(curRunTeam===atk)curRunPts+=e.points;else{curRunTeam=atk;curRunPts=e.points;}
        if(curRunPts>bestRun.pts)bestRun={team:atk,pts:curRunPts,q};

        const beforeDiff=atk===0?prevSA-prevSB:prevSB-prevSA;
        const afterDiff=atk===0?scoreA-scoreB:scoreB-scoreA;
        if(beforeDiff<=0&&afterDiff>0){
          const qLbl=q<=4?'Q'+q:'OT'+(q-4);
          goAhead={team:atk,p:e.shooter,q,cl:e.clutch,text:`${qLbl}: ${e.text}`};
          if(e.clutch)lastLeadChange=goAhead;
        }
      }else{
        if(e.blocker>=0){
          box[def][e.blocker].blk++;
          if(e.clutch&&!clutchBlock){
            const qLbl=q<=4?'Q'+q:'OT'+(q-4);
            const blkName=box[def][e.blocker].name;
            clutchBlock=`${qLbl}: ${blkName} rejects ${row.name} at the rim in crunch time!`;
          }
        }
        if(e.rebounder>=0&&e.reboundTeam>=0){
          box[e.reboundTeam][e.rebounder].reb++;
          if(e.isOreb)box[e.reboundTeam][e.rebounder].oreb++;
          else box[e.reboundTeam][e.rebounder].dreb++;
        }
      }
    }

    const diffA=scoreA-scoreB;
    if(diffA<0&&-diffA>maxDeficit[0])maxDeficit[0]=-diffA;
    if(diffA>0&&diffA>maxDeficit[1])maxDeficit[1]=diffA;
    period=q;
    clockEnd=e.clockEnd;
  }

  const winner=scoreA>scoreB?0:scoreB>scoreA?1:-1;
  if(endIdx===list.length-1&&winner>=0&&goAhead&&goAhead.team===winner){
    box[goAhead.team][goAhead.p].gwShots++;
  }

  const highlights=[];
  if(winner>=0){
    if(lastLeadChange&&lastLeadChange.team===winner)highlights.push(lastLeadChange.text);
    else if(goAhead&&goAhead.team===winner)highlights.push(goAhead.text);
  }
  if(clutchBlock)highlights.push(clutchBlock);
  if(bestRun.pts>=8){
    const qLbl=bestRun.q<=4?'Q'+bestRun.q:'OT'+(bestRun.q-4);
    highlights.push(`${qLbl}: ${bestRun.team===0?'Your Five':'Opponent'} erupt on a ${bestRun.pts}-0 run`);
  }
  if(winner>=0&&maxDeficit[winner]>=10){
    highlights.push(`${winner===0?'Your Five':'Opponent'} rally back from a ${maxDeficit[winner]}-point deficit`);
  }
  const allRows=[...box[0],...box[1]].sort((a,b)=>b.pts-a.pts);
  for(const r of allRows){
    if(highlights.length>=6)break;
    const dd=[r.pts>=10,r.reb>=10,r.ast>=10].filter(Boolean).length;
    if(dd>=3)highlights.push(`Triple-double! ${r.name}: ${r.pts} PTS, ${r.reb} REB, ${r.ast} AST`);
    else if(r.pts>=30)highlights.push(`${r.name} erupts for ${r.pts} PTS (${r.fgm}-${r.fga} FG)`);
    else if(dd===2)highlights.push(`Double-double: ${r.name} posts ${r.pts} PTS, ${r.reb>=10?r.reb+' REB':r.ast+' AST'}`);
  }

  return{
    scoreA,
    scoreB,
    winner,
    period,
    clockEnd,
    clockText:typeof formatClockDs==='function'?formatClockDs(clockEnd):'0:00',
    qA,
    qB,
    boxA:box[0],
    boxB:box[1],
    highlights:highlights.slice(0,6),
    eventCount:Math.max(0,endIdx+1)
  };
}

function buildRankedGameBox(matchId,gm,teamA,teamB){
  const mid=String(matchId||'match');
  const tA=teamA&&teamA.players?teamA:rateRankedSquad(teamA);
  const tB=teamB&&teamB.players?teamB:rateRankedSquad(teamB);
  const simEvents=Array.isArray(gm.simEvents)?gm.simEvents:buildGameEvents(mid,gm.game,gm,tA,tB);
  const res=boxFromEvents(simEvents,simEvents.length-1,tA,tB);
  return{
    game:gm.game,
    aIsHome:gm.aIsHome,
    scoreA:gm.scoreA,
    scoreB:gm.scoreB,
    winner:gm.winner,
    ot:gm.ot,
    qA:gm.qA.slice(),
    qB:gm.qB.slice(),
    boxA:res.boxA,
    boxB:res.boxB,
    highlights:res.highlights,
    simEvents
  };
}

function buildRankedSeriesBox(matchId,seriesRaw,squadA,squadB){
  const mid=String(matchId||seriesRaw.matchId||'match');
  const teamA=seriesRaw.teamA||(squadA&&squadA.players?squadA:rateRankedSquad(squadA));
  const teamB=seriesRaw.teamB||(squadB&&squadB.players?squadB:rateRankedSquad(squadB));
  const games=seriesRaw.games.map(gm=>buildRankedGameBox(mid,gm,teamA,teamB));
  const agg=[
    teamA.players.map((p,i)=>blankRankedBoxRow(p,i)),
    teamB.players.map((p,i)=>blankRankedBoxRow(p,i))
  ];
  const statKeys=['pts','reb','oreb','dreb','ast','stl','blk','tov','fgm','fga','tpm','tpa','ftm','fta','clPts','gwShots'];
  for(const g of games){
    for(let i=0;i<5;i++){
      for(const k of statKeys){
        agg[0][i][k]+=g.boxA[i][k];
        agg[1][i][k]+=g.boxB[i][k];
      }
    }
  }
  const gp=games.length||1;
  for(let t=0;t<2;t++){
    for(const r of agg[t]){
      r.gp=gp;
      r.ppg=+(r.pts/gp).toFixed(1);
      r.rpg=+(r.reb/gp).toFixed(1);
      r.apg=+(r.ast/gp).toFixed(1);
      r.spg=+(r.stl/gp).toFixed(1);
      r.bpg=+(r.blk/gp).toFixed(1);
      r.mvpScore=+(r.pts+1.2*r.reb+1.5*r.ast+2*r.stl+2*r.blk-1.4*r.tov-.7*(r.fga-r.fgm)-.4*(r.fta-r.ftm)+1.5*r.clPts+4*r.gwShots).toFixed(2);
    }
  }
  // Series MVP among winning team's 5 starters
  const winRows=agg[seriesRaw.winner];
  let mvpIdx=0;
  for(let i=1;i<winRows.length;i++){
    const a=winRows[i],b=winRows[mvpIdx];
    if(a.mvpScore>b.mvpScore||(a.mvpScore===b.mvpScore&&(a.pts>b.pts||(a.pts===b.pts&&a.ast>b.ast))))mvpIdx=i;
  }
  return{
    v:typeof RANKED_ENGINE_V!=='undefined'?RANKED_ENGINE_V:2,
    matchId:mid,
    winner:seriesRaw.winner,
    winsA:seriesRaw.winsA,
    winsB:seriesRaw.winsB,
    homeA:seriesRaw.homeA,
    games,
    seriesStats:agg,
    mvp:{team:seriesRaw.winner,slotIdx:mvpIdx,...winRows[mvpIdx]}
  };
}
