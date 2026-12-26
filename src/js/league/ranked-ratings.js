// ---------- Ranked Starting 5: pure player ratings, position fit, team chemistry & 120-perm Auto-Fit ----------
// Pure math only: explicit card inputs, never reads or mutates global S or R.
const RANKED_SLOTS=['PG','SG','SF','PF','C'];
const RANKED_SLOT_H=[74,77,79,81,83];

function cardPeak(card){return card&&card.peak?card.peak:card;}

function cardCoreBoost(card,k){
  const pk=cardPeak(card);
  const p=clamp((card&&card.parallel)|0,0,PARALLEL_TOP3.length-1);
  if(p<=0||!pk||!pk.archId||!ARCHS[pk.archId])return 0;
  const core=ARCHS[pk.archId].core;
  for(let i=0;i<core.length;i++){
    if(core[i][0]===k)return i<3?PARALLEL_TOP3[p]:PARALLEL_NEXT4[p];
  }
  return 0;
}

function cardBoostedAttr(card,k){
  const pk=cardPeak(card);
  const base=pk&&pk.attrs&&pk.attrs[k]!=null?pk.attrs[k]:START_A;
  return Math.min(99,base+cardCoreBoost(card,k));
}

// Pure equivalent of esD(k, d) for an explicit retired card snapshot (never touches global S)
function esDPlayer(card,k,refHeight){
  const pk=cardPeak(card);
  const h=pk&&pk.height!=null?pk.height:78;
  const fr=(pk&&FRAMES[pk.frame])||FRAMES.Balanced;
  const d=refHeight!=null?h-refHeight:h-78;
  let v=cardBoostedAttr(card,k)+(fr[k]||0)+d*(HMOD[k]||0)*(d<0&&(k==='blk'||k==='oreb'||k==='dreb')?1.25:1);
  if(k==='dunk'){
    const vert=cardBoostedAttr(card,'vert')+(fr.vert||0)+(h-78)*HMOD.vert;
    v=Math.min(v+(vert-60)*.15,52+(h-70)*3.5+(vert-50)*.8);
  }
  return clamp(v,1,99);
}

function rateRankedPlayer(card){
  const pk=cardPeak(card)||{};
  const sk={};
  for(const k of SUBKEYS)sk[k]=Math.round(esDPlayer(card,k));
  const bdg=pk.bdg||{};
  const bBon=ids=>{let best=0;for(const id of ids){const lv=bdg[id]||0;if(lv>best)best=lv;}return .75*best;};
  const finVals=['close','layup','dunk','post','hook','fade'].map(k=>sk[k]).sort((a,b)=>b-a);
  const bestFin=finVals[0],secFin=finVals[1];
  const clutchTr=pk.traits&&pk.traits.clutch!=null?pk.traits.clutch:3;
  const S_=clamp(.65*sk.three+.20*sk.offb+.15*sk.mid+bBon(['rain','cash']),1,99);
  const P_=clamp(.48*sk.pass+.32*sk.handle+.20*sk.iq+bBon(['table','yoyo']),1,99);
  const R_=clamp(.50*sk.intD+.30*sk.blk+.20*sk.vert+bBon(['nofly','swat']),1,99);
  const D_=clamp(.42*sk.perD+.28*sk.lat+.15*sk.speed+.15*sk.stl+bBon(['velcro','pirate']),1,99);
  const B_=clamp(.42*sk.dreb+.32*sk.oreb+.16*sk.str+.10*sk.vert+bBon(['vacuum','mgoat']),1,99);
  const F_=clamp(.45*bestFin+.35*secFin+.20*sk.str+bBon(['air','hook','contort','surgeon']),1,99);
  const Q_=clamp(.40*sk.cons+.30*sk.iq+.30*sk.ft+2*(clutchTr-3)+bBon(['metro','money']),1,99);
  return{
    id:(card&&card.id)||pk.id||'',
    name:(card&&card.name)||pk.name||'Player',
    height:pk.height!=null?pk.height:78,
    frame:pk.frame||'Balanced',
    pos:pk.pos||'SF',
    archId:pk.archId||'twoway',
    archName:pk.archName||(ARCHS[pk.archId]?ARCHS[pk.archId].n:'Two-Way Wing'),
    parallel:clamp((card&&card.parallel)|0,0,9),
    S:S_,P:P_,R:R_,D:D_,B:B_,F:F_,Q:Q_,
    sk
  };
}

function slotFit(cardOrRating,slotIdx){
  const r=cardOrRating&&cardOrRating.sk?cardOrRating:rateRankedPlayer(cardOrRating);
  const i=clamp(slotIdx|0,0,4);
  const refH=RANKED_SLOT_H[i];
  const roleRating=i===0?.75*r.P+.25*r.D
    :i===1?.60*r.S+.40*r.D
    :i===2?.40*r.D+.30*r.S+.30*r.F
    :i===3?.40*r.B+.35*r.R+.25*r.F
    :.55*r.R+.45*r.B;
  const sizeLoss=1.25*Math.max(0,Math.abs(r.height-refH)-3);
  const roleLoss=.25*Math.max(0,65-roleRating);
  const L=Math.min(22,sizeLoss+roleLoss);
  const fit=Math.round(100-2.5*L);
  return{slot:RANKED_SLOTS[i],slotIdx:i,refH,roleRating,sizeLoss,roleLoss,L,fit};
}

function rankedTopAvg(vals,n,w){
  const s=vals.slice().sort((a,b)=>b-a);
  const top=s.slice(0,n).reduce((a,b)=>a+b,0)/n;
  const all=vals.reduce((a,b)=>a+b,0)/vals.length;
  return w*top+(1-w)*all;
}

function rateRankedSquad(cards5){
  if(!Array.isArray(cards5)||cards5.length!==5)throw new Error('rateRankedSquad requires 5 cards');
  const players=cards5.map((c,i)=>{
    const r=rateRankedPlayer(c);
    const sf=slotFit(r,i);
    return{...r,...sf,card:c};
  });
  const S_=rankedTopAvg(players.map(p=>p.S),3,.70);
  const P_=rankedTopAvg(players.map(p=>p.P),1,.55);
  const R_=rankedTopAvg(players.map(p=>p.R),2,.70);
  const D_=players.reduce((s,p)=>s+p.D,0)/5;
  const B_=rankedTopAvg(players.map(p=>p.B),2,.45);
  const Q_=rankedTopAvg(players.map(p=>p.Q),2,.60);
  const X=players.reduce((s,p)=>s+p.L,0)/5;
  const C=clamp(.06*(Math.min(S_,P_,D_,R_,B_)-62)-.22*X,-10,2);
  const feedback=[];
  if(P_<60)feedback.push('Nobody consistently creates open shots.');
  if(S_<60)feedback.push('The defense can pack the paint.');
  if(R_<60)feedback.push('Opponents are getting easy finishes.');
  if(D_<60)feedback.push('Quick guards will hunt mismatches.');
  if(B_<60)feedback.push("You're giving up second chances.");
  if(X>5)feedback.push('Several players are outside their natural roles.');
  return{S:S_,P:P_,R:R_,D:D_,B:B_,Q:Q_,X,C,players,feedback};
}

// Exhaustive 5! = 120 permutation optimizer minimizing total slot mismatch (breaking exact ties by higher role rating, then stable slot order)
function autoFitSquad(cards5){
  if(!Array.isArray(cards5)||cards5.length!==5)throw new Error('autoFitSquad requires 5 cards');
  const rated=cards5.map(rateRankedPlayer);
  const fits=rated.map(r=>[0,1,2,3,4].map(sl=>slotFit(r,sl)));
  const used=[false,false,false,false,false],cur=[0,0,0,0,0];
  let bestLoss=Infinity,bestRole=-Infinity,bestOrder=[0,1,2,3,4];
  function search(slot,accLoss,accRole){
    if(accLoss>bestLoss+1e-9)return;
    if(slot===5){
      if(accLoss<bestLoss-1e-9||(Math.abs(accLoss-bestLoss)<=1e-9&&accRole>bestRole+1e-9)){
        bestLoss=accLoss;bestRole=accRole;bestOrder=cur.slice();
      }
      return;
    }
    for(let p=0;p<5;p++){
      if(used[p])continue;
      used[p]=true;cur[slot]=p;
      search(slot+1,accLoss+fits[p][slot].L,accRole+fits[p][slot].roleRating);
      used[p]=false;
    }
  }
  search(0,0,0);
  const cards=bestOrder.map(i=>cards5[i]);
  return{order:bestOrder,cards,totalLoss:bestLoss,avgLoss:bestLoss/5,rated:rateRankedSquad(cards)};
}
