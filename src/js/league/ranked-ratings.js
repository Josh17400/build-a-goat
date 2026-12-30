// ---------- Ranked Starting 5 Engine v2: player ratings, 25-skill composites, style synergy & 120-perm Auto-Fit ----------
// Pure math only: explicit card inputs, never reads or mutates global S or R.
const RANKED_ENGINE_V=2;
const RANKED_MAX_OVR=104;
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
  const base=Math.min(99,pk&&pk.attrs&&pk.attrs[k]!=null?pk.attrs[k]:START_A);
  const boost=cardCoreBoost(card,k);
  return Math.min(boost>0?RANKED_MAX_OVR:99,base+boost);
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
  const cap=cardCoreBoost(card,k)>0?RANKED_MAX_OVR:99;
  return clamp(v,1,cap);
}

function cardParallelOvrGain(card){
  const p=clamp((card&&card.parallel)|0,0,PARALLEL_TOP3.length-1);
  if(p<=0)return 0;
  const pk=cardPeak(card)||{};
  const arch=pk.archId&&ARCHS[pk.archId]?ARCHS[pk.archId]:null;
  if(arch&&Array.isArray(arch.core)&&arch.core.length&&pk.attrs){
    let gainSum=0,wSum=0;
    for(let i=0;i<arch.core.length;i++){
      const[k,w]=arch.core[i];
      const base=Math.min(99,pk.attrs[k]!=null?pk.attrs[k]:START_A);
      const boost=i<3?PARALLEL_TOP3[p]:PARALLEL_NEXT4[p];
      const actual=Math.min(RANKED_MAX_OVR,base+boost)-base;
      const wt=Number.isFinite(w)&&w>0?w:1;
      gainSum+=actual*wt;
      wSum+=wt;
    }
    if(wSum>0)return Math.round(gainSum/wSum);
  }
  return Math.round((PARALLEL_TOP3[p]*3+PARALLEL_NEXT4[p]*4)/7);
}

function cardBaseOvr(card,sk){
  const pk=cardPeak(card)||{};
  if(pk.ovrDisplay!=null&&Number.isFinite(+pk.ovrDisplay))return clamp(Math.round(+pk.ovrDisplay),35,99);
  if(pk.ovrRaw!=null&&Number.isFinite(+pk.ovrRaw)&&typeof dsp==='function')return clamp(Math.round(dsp(+pk.ovrRaw)),35,99);
  if(sk){
    const vals=SUBKEYS.map(k=>sk[k]).sort((a,b)=>b-a);
    return clamp(Math.round(vals.slice(0,10).reduce((a,b)=>a+b,0)/10),35,99);
  }
  return 80;
}

function cardDisplayedOvr(card,sk){
  return clamp(cardBaseOvr(card,sk)+cardParallelOvrGain(card),35,RANKED_MAX_OVR);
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
  const S_=clamp(.65*sk.three+.20*sk.offb+.15*sk.mid+bBon(['rain','cash']),1,RANKED_MAX_OVR);
  const P_=clamp(.48*sk.pass+.32*sk.handle+.20*sk.iq+bBon(['table','yoyo']),1,RANKED_MAX_OVR);
  const R_=clamp(.50*sk.intD+.30*sk.blk+.20*sk.vert+bBon(['nofly','swat']),1,RANKED_MAX_OVR);
  const D_=clamp(.42*sk.perD+.28*sk.lat+.15*sk.speed+.15*sk.stl+bBon(['velcro','pirate']),1,RANKED_MAX_OVR);
  const B_=clamp(.42*sk.dreb+.32*sk.oreb+.16*sk.str+.10*sk.vert+bBon(['vacuum','mgoat']),1,RANKED_MAX_OVR);
  const F_=clamp(.45*bestFin+.35*secFin+.20*sk.str+bBon(['air','hook','contort','surgeon']),1,RANKED_MAX_OVR);
  const Q_=clamp(.40*sk.cons+.30*sk.iq+.30*sk.ft+2*(clutchTr-3)+bBon(['metro','money']),1,RANKED_MAX_OVR);

  // Engine v2 direct 25-skill composites
  const rim=(sk.close+sk.layup+sk.dunk+sk.vert)/4;
  const low=(sk.post+sk.hook+sk.fade+sk.str)/4;
  const two=.40*rim+.35*low+.25*sk.mid;
  const safe=(sk.handle+sk.pass+sk.iq)/3;
  const press=(sk.stl+sk.lat+sk.perD)/3;
  const ovrDisplay=cardDisplayedOvr(card,sk);
  const archId=pk.archId||'twoway';
  const styleCls=typeof classifyPlayerStyle==='function'
    ?classifyPlayerStyle({sk,archId})
    :{style:'hybrid',styleName:'Balanced Hybrid',bestStyle:'hybrid',bestAffinity:0,avgAffinity:0,affinities:{}};

  return{
    id:(card&&card.id)||pk.id||'',
    name:(card&&card.name)||pk.name||'Player',
    height:pk.height!=null?pk.height:78,
    frame:pk.frame||'Balanced',
    pos:pk.pos||'SF',
    archId,
    archName:pk.archName||(ARCHS[archId]?ARCHS[archId].n:'Two-Way Wing'),
    parallel:clamp((card&&card.parallel)|0,0,9),
    ovrDisplay,
    S:S_,P:P_,R:R_,D:D_,B:B_,F:F_,Q:Q_,
    rim,low,two,safe,press,
    style:styleCls.style,
    styleName:styleCls.styleName,
    bestStyle:styleCls.bestStyle,
    bestAffinity:styleCls.bestAffinity,
    affinities:styleCls.affinities,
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

function rateRankedSquad(cards5,opts){
  if(!Array.isArray(cards5)||cards5.length!==5)throw new Error('rateRankedSquad requires 5 cards');
  opts=opts||{};
  const chemDefault=typeof CHEM_START==='number'?CHEM_START:50;
  const rawChem=opts.chemistry!=null?opts.chemistry:opts.chem;
  const chemistry=clamp(Math.round(rawChem!=null?+rawChem:chemDefault),0,100);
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
  const O=players.reduce((s,p)=>s+p.ovrDisplay,0)/5;
  const speed=players.reduce((s,p)=>s+p.sk.speed,0)/5;
  const oreb=players.reduce((s,p)=>s+p.sk.oreb,0)/5;
  const dreb=players.reduce((s,p)=>s+p.sk.dreb,0)/5;

  const teamStyle=typeof classifyTeamStyle==='function'
    ?classifyTeamStyle(players)
    :{style:'hybrid',name:'Balanced Hybrid',short:'Hybrid',matchCount:0,majorityBonus:0,misfitCount:0,misfits:[],styleFit:0};

  const holes=[S_,P_,D_,R_,B_].reduce((s,x)=>s+Math.max(0,O-19-x),0);
  const chemPower=typeof chemistryBonus==='function'?chemistryBonus(chemistry):+(0.006*(chemistry-chemDefault)).toFixed(4);
  const power=+(teamStyle.styleFit-.85*X-.20*Math.min(30,holes)+chemPower).toFixed(4);

  const holeCut=Math.max(60,O-19);
  const feedback=[];
  if(P_<holeCut)feedback.push('Nobody consistently creates open shots.');
  if(S_<holeCut)feedback.push('The defense can pack the paint.');
  if(R_<holeCut)feedback.push('Opponents are getting easy finishes.');
  if(D_<holeCut)feedback.push('Quick guards will hunt mismatches.');
  if(B_<holeCut)feedback.push("You're giving up second chances.");
  if(X>5)feedback.push('Several players are outside their natural roles.');
  for(const mf of teamStyle.misfits||[])feedback.push(mf.text);

  return{
    engineV:RANKED_ENGINE_V,
    S:S_,P:P_,R:R_,D:D_,B:B_,Q:Q_,
    X,O,speed,oreb,dreb,
    holes:+holes.toFixed(3),
    power,
    C:power,
    chemistry,
    chemPower,
    style:teamStyle.style,
    styleInfo:teamStyle,
    misfits:teamStyle.misfits||[],
    players,
    feedback
  };
}

// Exhaustive 5! = 120 permutation optimizer minimizing total slot mismatch (breaking exact ties by higher role rating, then stable slot order)
function autoFitSquad(cards5,opts){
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
  return{order:bestOrder,cards,totalLoss:bestLoss,avgLoss:bestLoss/5,rated:rateRankedSquad(cards,opts)};
}
