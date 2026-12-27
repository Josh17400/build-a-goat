// ---------- Ranked Starting 5 Engine v2: Canonical Possession Event Builder ----------
// Separate seeded RNG streams (s5:2:stats|, s5:2:clock|, s5:2:visual|) ensure stat attribution,
// clock timestamps, and SimCast visual metadata never perturb game outcomes.
function rankedEvWeightedPick(players,weightFn,excludeIdx,rng){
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

function pickShotVisual(ev,attacker,visRng){
  if(ev.t==='to')return{shotZone:'perimeter',shotType:'turnover'};
  if(ev.t==='ft')return{shotZone:'ft',shotType:'free_throw'};
  if(ev.is3){
    const zones=['corner_3_l','corner_3_r','wing_3_l','wing_3_r','top_3'];
    return{shotZone:zones[Math.floor(visRng()*zones.length)],shotType:'three'};
  }
  if(ev.orb)return{shotZone:'rim',shotType:'putback'};
  const sk=attacker.sk;
  const wRim=Math.max(10,sk.layup+sk.dunk);
  const wPost=Math.max(8,sk.post+sk.hook+sk.fade-40);
  const wMid=Math.max(10,sk.mid*1.4);
  const r=visRng()*(wRim+wPost+wMid);
  if(r<wRim){
    const dunkProb=clamp((sk.dunk-55)/60,0.08,0.65);
    return{shotZone:'rim',shotType:visRng()<dunkProb?'dunk':'layup'};
  }
  if(r<wRim+wPost){
    return{shotZone:'post',shotType:sk.hook>=sk.fade?'hook':'post_fade'};
  }
  const midZones=['mid_l','mid_r','elbow'];
  return{shotZone:midZones[Math.floor(visRng()*midZones.length)],shotType:'pullup_mid'};
}

function describeRankedEvent(e,teamA,teamB){
  const teams=[teamA,teamB];
  const atk=teams[e.offense],def=teams[1-e.offense];
  const shooter=atk.players[e.shooter]?.name||'Player';
  const assister=e.assister>=0?atk.players[e.assister]?.name:null;
  const stealer=e.stealer>=0?def.players[e.stealer]?.name:null;
  const blocker=e.blocker>=0?def.players[e.blocker]?.name:null;
  const rebTeam=e.reboundTeam>=0?teams[e.reboundTeam]:null;
  const rebounder=e.rebounder>=0&&rebTeam?rebTeam.players[e.rebounder]?.name:null;
  const sc=`(${e.scoreA}-${e.scoreB})`;

  if(e.kind==='to'){
    return stealer?`${stealer} strips ${shooter} for the steal!`:`${shooter} turns it over.`;
  }
  if(e.kind==='ft'){
    if(e.ftMade===2)return`${shooter} knocks down both free throws ${sc}`;
    if(e.ftMade===1)return`${shooter} splits the pair at the line ${sc}${rebounder?` · ${rebounder} boards`:''}`;
    return`${shooter} misses both free throws${rebounder?` · ${rebounder} clears the glass`:''}`;
  }
  if(e.made){
    const verb=e.shotType==='three'?'buries a three'
      :e.shotType==='dunk'?'throws down a thunderous dunk'
      :e.shotType==='putback'?'tips in the putback'
      :e.shotType==='hook'?'drops in a soft hook shot'
      :e.shotType==='post_fade'?'drains the turnaround fadeaway'
      :e.shotType==='pullup_mid'?'sticks the mid-range pull-up'
      :'finishes at the rim';
    return assister?`${assister} finds ${shooter}, who ${verb} ${sc}`:`${shooter} ${verb} ${sc}`;
  }
  if(blocker){
    return`${blocker} swats ${shooter} at the rim!${rebounder?` · ${rebounder} ${e.isOreb?'grabs the OREB':'secures it'}`:''}`;
  }
  const missVerb=e.shotType==='three'?'misses from deep':'can\'t get the look to fall';
  return`${shooter} ${missVerb}${rebounder?` · ${rebounder} ${e.isOreb?'crashes for the offensive board':'pulls down the rebound'}`:''}`;
}

function buildGameEvents(matchId,gameNum,rawGame,squadA,squadB){
  const mid=String(matchId||'match');
  const gNum=gameNum||(rawGame&&rawGame.game)||1;
  const teamA=squadA&&squadA.players?squadA:rateRankedSquad(squadA);
  const teamB=squadB&&squadB.players?squadB:rateRankedSquad(squadB);
  const teams=[teamA,teamB];
  const rawEvents=Array.isArray(rawGame&&rawGame.events)?rawGame.events:[];

  const statsRng=makeRng(seedFrom(`s5:2:stats|${mid}|${gNum}`));
  const clockRng=makeRng(seedFrom(`s5:2:clock|${mid}|${gNum}`));
  const visRng=makeRng(seedFrom(`s5:2:visual|${mid}|${gNum}`));

  // Group indices by period to allocate exact zero-drift decisecond clocks
  const byPeriod=new Map();
  for(let i=0;i<rawEvents.length;i++){
    const q=rawEvents[i].q||1;
    if(!byPeriod.has(q))byPeriod.set(q,[]);
    byPeriod.get(q).push(i);
  }
  const clockByIdx=new Array(rawEvents.length);
  for(const[q,idxs]of byPeriod.entries()){
    const descriptors=idxs.map(idx=>{
      const ev=rawEvents[idx];
      // Free throws freeze clock once foul is whistled after brief action, OR if marked deadball
      return{isOrb:!!ev.orb,freeze:!!ev.freeze};
    });
    const slots=allocatePeriodClocks(descriptors,q,clockRng);
    for(let j=0;j<idxs.length;j++){
      clockByIdx[idxs[j]]=slots[j];
    }
  }

  const out=new Array(rawEvents.length);
  for(let i=0;i<rawEvents.length;i++){
    const ev=rawEvents[i];
    const atk=ev.atk,def=1-atk;
    const T=teams[atk],O=teams[def];
    const clk=clockByIdx[i]||{clockStart:0,clockEnd:0,duration:0};
    const vis=pickShotVisual(ev,T.players[ev.p],visRng);

    let assister=-1,rebounder=-1,reboundTeam=-1,isOreb=false,blocker=-1,stealer=-1;
    let made=false,points=0,ftMade=0,ftAtt=0;

    if(ev.t==='to'){
      if(statsRng()<0.65){
        stealer=rankedEvWeightedPick(O.players,p=>p.sk.stl*p.sk.stl,-1,statsRng);
      }
    }else if(ev.t==='ft'){
      ftMade=ev.made||0;
      ftAtt=ev.att||2;
      made=ftMade>0;
      points=ftMade;
      if(ev.lastMiss){
        rebounder=rankedEvWeightedPick(O.players,p=>p.sk.dreb*p.sk.dreb,-1,statsRng);
        reboundTeam=def;
      }
    }else if(ev.t==='fg'){
      made=!!ev.made;
      points=made?(ev.pts||(ev.is3?3:2)):0;
      if(made){
        const pAst=clamp(0.52+0.004*(T.P-60),0.35,0.82);
        if(statsRng()<pAst){
          assister=rankedEvWeightedPick(T.players,p=>p.P*p.P,ev.p,statsRng);
        }
      }else{
        if(!ev.is3){
          const pBlk=clamp(0.08+0.003*(O.R-60),0.04,0.23);
          if(statsRng()<pBlk){
            blocker=rankedEvWeightedPick(O.players,p=>p.sk.blk*p.sk.blk,-1,statsRng);
          }
        }
        if(ev.gotOrb){
          rebounder=rankedEvWeightedPick(T.players,p=>p.sk.oreb*p.sk.oreb,-1,statsRng);
          reboundTeam=atk;
          isOreb=true;
        }else{
          rebounder=rankedEvWeightedPick(O.players,p=>p.sk.dreb*p.sk.dreb,-1,statsRng);
          reboundTeam=def;
          isOreb=false;
        }
      }
    }

    const animationSeed=(visRng()*0x100000000)>>>0;
    const clutch=!!ev.cl||(ev.q>=4&&clk.clockEnd<=1200&&Math.abs(ev.sA-ev.sB)<=8);

    const record={
      id:i,
      period:ev.q,
      clockStart:clk.clockStart,
      clockEnd:clk.clockEnd,
      clockText:formatClockDs(clk.clockEnd),
      kind:ev.t,
      offense:atk,
      shooter:ev.p,
      defender:ev.p,
      assister,
      rebounder,
      reboundTeam,
      isOreb,
      blocker,
      stealer,
      shotZone:vis.shotZone,
      shotType:vis.shotType,
      is3:!!ev.is3,
      orb:!!ev.orb,
      ftMade,
      ftAtt,
      made,
      points,
      scoreA:ev.sA,
      scoreB:ev.sB,
      clutch,
      animationSeed,
      text:''
    };
    record.text=describeRankedEvent(record,teamA,teamB);
    out[i]=record;
  }
  return out;
}
