// ---------- HOF peak trading-card snapshot (foundation for Ranked Starting 5) ----------
const RANK_CARDS_KEY='bag_rank_cards';
const RANK_CARDS_MAX=60;

function capturePeakCandidate(yr,age,gp,o){
  if(!S||!S.attrs)return null;
  const games=gp!=null?gp:(S.cur&&S.cur.gp!=null?S.cur.gp:82);
  const seasonYr=yr!=null?yr:(S.nba?S.nba.length+1:1);
  const seasonAge=age!=null?age:S.age;
  const ga=S.diff==='goat'&&S.gearApplied&&typeof S.gearApplied==='object'&&Object.keys(S.gearApplied).length?S.gearApplied:null;
  const attrs={};
  for(const k of SUBKEYS)attrs[k]=ga?Math.max(MIN_A,S.attrs[k]-(ga[k]||0)):S.attrs[k];
  let rawO,ar;
  if(ga){
    const origAttrs=S.attrs;
    S.attrs=attrs;
    try{rawO=ovr();ar=roleArch();}
    finally{S.attrs=origAttrs;}
  }else{
    rawO=o!=null?o:ovr();
    ar=roleArch();
  }
  const bdg={};
  for(const k in S.bdg||{})if(S.bdg[k]>0)bdg[k]=S.bdg[k];
  const traits={};
  for(const [k] of TRAITS)traits[k]=(S.traits&&S.traits[k]!=null)?S.traits[k]:3;
  const out={
    year:seasonYr,
    age:seasonAge,
    gp:games,
    team:S.team||'',
    height:S.height,
    frame:S.frame,
    pos:S.pos||listedPos(ar.id),
    archId:ar.id,
    archName:S.idLock||ar.name,
    ovrRaw:rawO,
    ovrDisplay:dsp(rawO),
    attrs,
    bdg,
    traits
  };
  if(ga)out.gearStripped=true;
  return out;
}

function isBetterPeak(cand,cur){
  if(!cand||!(cand.gp>0))return false;
  if(!cur||!(cur.gp>0))return true;
  if(cand.ovrRaw!==cur.ovrRaw)return cand.ovrRaw>cur.ovrRaw;
  if(cand.gp!==cur.gp)return cand.gp>cur.gp;
  return cand.year<cur.year;
}

function commitPeakCandidate(cand){
  const c=cand||(S&&S.cur&&S.cur.peakCand)||null;
  if(!isBetterPeak(c,S&&S.rankPeak))return false;
  S.rankPeak=c;
  return true;
}

function buildHofCardSnapshot(c,sc,tier){
  if(!S||(S.diff!=='hof'&&S.diff!=='goat')||S.daily||S.weekly)return null;
  const isGoat=S.diff==='goat';
  const car=c||career();
  const score=sc!=null?sc:goatScore(car);
  const t=tier||tierOf(score,car)[0];
  const pk=S.rankPeak&&S.rankPeak.gp>0?S.rankPeak:(car.gp>0?capturePeakCandidate(S.nba.length||1,S.age,S.nba.length?S.nba[S.nba.length-1].gp:car.gp,ovr()):null);
  if(!pk)return null;
  const clean=!Object.values(S.perks||{}).some(Boolean)&&!Object.values(S.gearApplied||gear()).some(Boolean);
  const attrs={};
  for(const k of SUBKEYS)attrs[k]=pk.attrs[k];
  const bdg={};
  for(const k in pk.bdg||{})if(pk.bdg[k]>0)bdg[k]=pk.bdg[k];
  const traits={};
  for(const [k] of TRAITS)traits[k]=(pk.traits&&pk.traits[k]!=null)?pk.traits[k]:3;
  const look={};
  if(S.look)for(const k in S.look)if(S.look[k]||k==='num'||k==='skin'||k==='hair'||k==='jer')look[k]=S.look[k];
  const cnt={};
  for(const k in car.cnt||{})if(car.cnt[k]>0)cnt[k]=car.cnt[k];
  const ts=Date.now();
  const snap={
    v:1,
    id:(isGoat?'goat_':'hof_')+ts.toString(36)+'_'+(S.seed||0).toString(36),
    date:ts,
    diff:S.diff,
    name:S.name||'Prospect',
    retired:S.retired||'Retires',
    pick:S.pick||61,
    eraStart:S.eraStart||S.era,
    clean,
    parallel:0,
    rankedWins:0,
    peak:{
      year:pk.year,
      age:pk.age,
      gp:pk.gp,
      team:pk.team,
      height:pk.height,
      frame:pk.frame,
      pos:pk.pos,
      archId:pk.archId,
      archName:pk.archName,
      ovrRaw:+Number(pk.ovrRaw).toFixed(3),
      ovrDisplay:pk.ovrDisplay,
      attrs,
      bdg,
      traits,
      storyBadges:(S.badges||[]).slice()
    },
    legacy:{
      score,
      tier:t,
      seasons:car.seasons||0,
      gp:car.gp||0,
      pts:Math.round(car.pts||0),
      reb:Math.round(car.reb||0),
      ast:Math.round(car.ast||0),
      cnt
    },
    look
  };
  if(pk.gearStripped){snap.gearStripped=true;snap.peak.gearStripped=true;}
  if(isGoat){snap.legacyHof=false;snap.runUid=typeof runUidOf==='function'?runUidOf(S):null;}
  return snap;
}

const rankCardList=()=>Store.list(RANK_CARDS_KEY);

function saveHofCard(card){
  const snap=card===undefined?buildHofCardSnapshot():card;
  if(!snap)return null;
  const list=rankCardList().filter(x=>!snap.id||x.id!==snap.id);
  list.unshift(snap);
  if(list.length<=RANK_CARDS_MAX){Store.setJson(RANK_CARDS_KEY,list);return snap;}
  // Never evict active Starting 5 cards or newer GOAT cards when enforcing vault capacity
  const activeIds=new Set(typeof rankedSquad==='function'?rankedSquad().ids:[]);
  const kept=[];
  const overflow=[];
  for(const item of list){
    if(kept.length<RANK_CARDS_MAX&&(activeIds.has(item.id)||item===snap))kept.push(item);
    else overflow.push(item);
  }
  for(const item of overflow){if(kept.length<RANK_CARDS_MAX)kept.push(item);}
  Store.setJson(RANK_CARDS_KEY,kept);
  return snap;
}
