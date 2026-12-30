// ---------- Dual-choice bonus placement rules & daily non-recap ad cap ----------
const AD_DAY_KEY='bag_ad_day';
const AD_DAILY_CAP=6;
const SUPPLY_DAY_KEY='bag_supply_day';
const ARC_DBL_DAY_KEY='bag_arc_dbl_day';

function canClaimSupplyDrop(day){
  const d=String(day||todayKey()).slice(0,10);
  return Store.get(SUPPLY_DAY_KEY)!==d;
}

function markSupplyDropClaimed(day){
  const d=String(day||todayKey()).slice(0,10);
  Store.set(SUPPLY_DAY_KEY,d);
  return d;
}

function canDoubleArcade(day){
  const d=String(day||todayKey()).slice(0,10);
  return Store.get(ARC_DBL_DAY_KEY)!==d;
}

function markArcadeDoubled(day){
  const d=String(day||todayKey()).slice(0,10);
  Store.set(ARC_DBL_DAY_KEY,d);
  return d;
}

function adDayState(day){
  const d=String(day||todayKey()).slice(0,10);
  const st=Store.obj(AD_DAY_KEY);
  if(st.date!==d)return{date:d,count:0,by:{}};
  return{
    date:d,
    count:Math.max(0,parseInt(st.count,10)||0),
    by:st.by&&typeof st.by==='object'&&!Array.isArray(st.by)?st.by:{}
  };
}

function adRemainingToday(day){
  return Math.max(0,AD_DAILY_CAP-adDayState(day).count);
}

function canWatchBonusAd(placement,day){
  if(!placement)return false;
  if(placement==='career_double'||placement==='ranked_double_pp')return true;
  return adRemainingToday(day)>0;
}

function recordAdCompletion(placement,day){
  const st=adDayState(day);
  if(placement&&placement!=='career_double'&&placement!=='ranked_double_pp'){
    st.count++;
    st.by[placement]=(st.by[placement]||0)+1;
    Store.setJson(AD_DAY_KEY,st);
  }
  return adRemainingToday(day);
}

function canUseBonus(placement,day){
  if(placement==='daily_double')return canDoubleDaily(day);
  if(placement==='arcade_double')return canDoubleArcade(day)&&typeof arcadeDoublePending==='function'&&!!arcadeDoublePending();
  if(placement==='shop_supply_drop')return canClaimSupplyDrop(day);
  if(!S)return false;
  if(placement==='career_double')return S.stage==='end'&&!S.dbl&&!S.daily&&S.diff!=='rookie'&&(S.gemsRun||0)>0;
  if(placement==='era_spin')return S.stage==='build'&&!S.daily&&(S.spins||0)<=0&&!S.bonusSpinUsed;
  if(placement==='injury_clinic')return S.stage==='nba'&&!S.daily&&!!S.rehabPending&&!S.clinicUsed;
  if(placement==='secret_workout')return S.stage==='nba'&&!S.daily&&!!S.pend&&S.pend.kind==='summer'&&!S.extraDevUsed;
  if(placement==='portal_refresh')return S.stage==='college'&&!S.daily&&Array.isArray(S.portal)&&S.portal.length>0&&!S.extraDevUsed;
  return false;
}
