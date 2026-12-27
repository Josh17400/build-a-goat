// ---------- Ranked Starting 5 Unlock Eligibility (5 Retired GOAT-Difficulty Builds) ----------
// Pure rules over Store (`bag_rank_progress`). Never touches page or audio.
const RANK_PROGRESS_KEY='bag_rank_progress';
const RANKED_UNLOCK_NEED=5;

function rankedProgress(){
  const raw=Store.obj(RANK_PROGRESS_KEY);
  const ids=Array.isArray(raw.retirementIds)?raw.retirementIds.filter(x=>typeof x==='string'&&x.length>0):[];
  const uniq=[...new Set(ids)];
  const count=Math.max(0,parseInt(raw.qualifyingRetirements,10)||0,uniq.length);
  const unlocked=!!raw.unlocked||count>=RANKED_UNLOCK_NEED;
  return{
    v:2,
    qualifyingRetirements:count,
    retirementIds:uniq,
    unlocked,
    celebrated:!!raw.celebrated
  };
}

function recordGoatRetirement(runUid){
  const cur=rankedProgress();
  const uid=runUid?String(runUid):'';
  if(!uid)return{added:false,justUnlocked:false,progress:cur};
  if(cur.retirementIds.includes(uid))return{added:false,justUnlocked:false,progress:cur};
  const nextIds=[...cur.retirementIds,uid].slice(-100);
  const nextCount=cur.qualifyingRetirements+1;
  const wasUnlocked=cur.unlocked;
  const next={
    v:2,
    qualifyingRetirements:nextCount,
    retirementIds:nextIds,
    unlocked:wasUnlocked||nextCount>=RANKED_UNLOCK_NEED,
    celebrated:cur.celebrated
  };
  Store.setJson(RANK_PROGRESS_KEY,next);
  return{added:true,justUnlocked:!wasUnlocked&&next.unlocked,progress:next};
}

function isRankedUnlocked(){
  return rankedProgress().unlocked;
}

function markRankedCelebrated(){
  const cur=rankedProgress();
  if(cur.celebrated)return cur;
  const next={...cur,celebrated:true};
  Store.setJson(RANK_PROGRESS_KEY,next);
  return next;
}

function isCardRankedEligible(card){
  return!!(card&&card.diff==='goat'&&!card.legacyHof);
}

function eligibleGoatCards(){
  return typeof rankCardList==='function'?rankCardList().filter(isCardRankedEligible):[];
}

function legacyHofCards(){
  return typeof rankCardList==='function'?rankCardList().filter(c=>c&&!isCardRankedEligible(c)):[];
}
