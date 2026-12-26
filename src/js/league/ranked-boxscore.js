// ---------- Ranked Starting 5: separate-stream box-score attribution, highlights & Series MVP ----------
// Uses s5:1:stats|matchId|gameNumber so stat attribution never perturbs game outcomes.

function rankedWeightedPick(players,weightFn,excludeIdx,rng){
  let tot=0;
  const ws=[];
  for(let i=0;i<players.length;i++){
    const w=i===excludeIdx?0:Math.max(1,weightFn(players[i]));
    ws.push(w);tot+=w;
  }
  let r=rng()*tot;
  for(let i=0;i<ws.length;i++){
    if(ws[i]<=0)continue;
    r-=ws[i];
    if(r<=0)return i;
  }
  return excludeIdx===0?1:0;
}

function blankRankedBoxRow(p,slotIdx){
  return{
    id:p.id,name:p.name,slot:RANKED_SLOTS[slotIdx],archName:p.archName,
    pts:0,reb:0,oreb:0,dreb:0,ast:0,stl:0,blk:0,tov:0,
    fgm:0,fga:0,tpm:0,tpa:0,ftm:0,fta:0,clPts:0,gwShots:0
  };
}

function buildRankedGameBox(matchId,gm,teamA,teamB){
  const rng=makeRng(seedFrom(`s5:1:stats|${matchId}|${gm.game}`));
  const teams=[teamA,teamB];
  const box=[
    teamA.players.map((p,i)=>blankRankedBoxRow(p,i)),
    teamB.players.map((p,i)=>blankRankedBoxRow(p,i))
  ];
  // Highlight tracking
  let curRunTeam=-1,curRunPts=0,bestRun={team:-1,pts:0,q:1};
  let maxDeficit=[0,0];
  let lastLeadChange=null,clutchBlock=null,goAhead=null;
  let prevLeader=-1;

  for(let ei=0;ei<gm.events.length;ei++){
    const ev=gm.events[ei];
    const atk=ev.atk,def=1-atk;
    const T=teams[atk],O=teams[def];
    const row=box[atk][ev.p];
    const prevSA=ev.sA-(ev.t==='fg'&&ev.made&&atk===0?ev.pts:ev.t==='ft'&&atk===0?ev.made:0);
    const prevSB=ev.sB-(ev.t==='fg'&&ev.made&&atk===1?ev.pts:ev.t==='ft'&&atk===1?ev.made:0);

    if(ev.t==='to'){
      row.tov++;
      if(rng()<.65){
        const si=rankedWeightedPick(O.players,p=>p.sk.stl*p.sk.stl,-1,rng);
        box[def][si].stl++;
      }
    }else if(ev.t==='ft'){
      row.fta+=ev.att;row.ftm+=ev.made;row.pts+=ev.made;
      if(ev.cl&&ev.made>0)row.clPts+=ev.made;
      if(ev.lastMiss){
        const ri_=rankedWeightedPick(O.players,p=>p.sk.dreb*p.sk.dreb,-1,rng);
        box[def][ri_].reb++;box[def][ri_].dreb++;
      }
      if(ev.made>0){
        if(curRunTeam===atk)curRunPts+=ev.made;else{curRunTeam=atk;curRunPts=ev.made;}
        if(curRunPts>bestRun.pts)bestRun={team:atk,pts:curRunPts,q:ev.q};
      }
    }else if(ev.t==='fg'){
      row.fga++;if(ev.is3)row.tpa++;
      if(ev.made){
        row.fgm++;if(ev.is3)row.tpm++;row.pts+=ev.pts;
        if(ev.cl)row.clPts+=ev.pts;
        let assister=null;
        const pAst=clamp(.52+.004*(T.P-60),.35,.82);
        if(rng()<pAst){
          const ai=rankedWeightedPick(T.players,p=>p.P*p.P,ev.p,rng);
          box[atk][ai].ast++;
          assister=T.players[ai].name;
        }
        if(curRunTeam===atk)curRunPts+=ev.pts;else{curRunTeam=atk;curRunPts=ev.pts;}
        if(curRunPts>bestRun.pts)bestRun={team:atk,pts:curRunPts,q:ev.q};
        const beforeDiff=atk===0?prevSA-prevSB:prevSB-prevSA;
        const afterDiff=atk===0?ev.sA-ev.sB:ev.sB-ev.sA;
        if(beforeDiff<=0&&afterDiff>0){
          const qLbl=ev.q<=4?'Q'+ev.q:'OT'+(ev.q-4);
          const shotDesc=ev.is3?'buries a three':ev.orb?'tips in the putback':'finishes at the rim';
          const text=assister?`${qLbl}: ${assister} finds ${row.name}, who ${shotDesc} (${ev.sA}-${ev.sB})`:`${qLbl}: ${row.name} ${shotDesc} to take the lead (${ev.sA}-${ev.sB})`;
          goAhead={team:atk,p:ev.p,q:ev.q,cl:ev.cl,text};
          if(ev.cl)lastLeadChange=goAhead;
        }
      }else{
        let blocker=null;
        if(!ev.is3){
          const pBlk=clamp(.08+.003*(O.R-60),.04,.23);
          if(rng()<pBlk){
            const bi=rankedWeightedPick(O.players,p=>p.sk.blk*p.sk.blk,-1,rng);
            box[def][bi].blk++;
            blocker=O.players[bi].name;
            if(ev.cl&&!clutchBlock){
              const qLbl=ev.q<=4?'Q'+ev.q:'OT'+(ev.q-4);
              clutchBlock=`${qLbl}: ${blocker} rejects ${row.name} at the rim in crunch time!`;
            }
          }
        }
        if(ev.gotOrb){
          const oi=rankedWeightedPick(T.players,p=>p.sk.oreb*p.sk.oreb,-1,rng);
          box[atk][oi].reb++;box[atk][oi].oreb++;
        }else{
          const di=rankedWeightedPick(O.players,p=>p.sk.dreb*p.sk.dreb,-1,rng);
          box[def][di].reb++;box[def][di].dreb++;
        }
      }
    }
    const diffA=ev.sA-ev.sB;
    if(diffA<0&&-diffA>maxDeficit[0])maxDeficit[0]=-diffA;
    if(diffA>0&&diffA>maxDeficit[1])maxDeficit[1]=diffA;
    if(diffA!==0)prevLeader=diffA>0?0:1;
  }

  // Credit game-winning go-ahead shot to winning team's final lead-taking scorer
  if(goAhead&&goAhead.team===gm.winner){
    box[goAhead.team][goAhead.p].gwShots++;
  }

  // Build up to 6 dramatic highlights
  const highlights=[];
  if(lastLeadChange&&lastLeadChange.team===gm.winner)highlights.push(lastLeadChange.text);
  else if(goAhead&&goAhead.team===gm.winner)highlights.push(goAhead.text);
  if(clutchBlock)highlights.push(clutchBlock);
  if(bestRun.pts>=8){
    const qLbl=bestRun.q<=4?'Q'+bestRun.q:'OT'+(bestRun.q-4);
    highlights.push(`${qLbl}: ${bestRun.team===0?'Your Five':'Opponent'} erupt on a ${bestRun.pts}-0 run`);
  }
  if(maxDeficit[gm.winner]>=10){
    highlights.push(`${gm.winner===0?'Your Five':'Opponent'} rally back from a ${maxDeficit[gm.winner]}-point deficit`);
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
    game:gm.game,
    aIsHome:gm.aIsHome,
    scoreA:gm.scoreA,
    scoreB:gm.scoreB,
    winner:gm.winner,
    ot:gm.ot,
    qA:gm.qA.slice(),
    qB:gm.qB.slice(),
    boxA:box[0],
    boxB:box[1],
    highlights:highlights.slice(0,6)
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
    v:1,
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
