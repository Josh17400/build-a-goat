// ---------- 7-Day Daily Sign-In Streak (UTC calendar with 1-day automatic grace every 28 days) ----------
const STREAK_KEY='bag_streak';
const STREAK_GRACE_DAYS=28;
const DAILY_REWARDS=[
  {day:1,gems:1,gtp:1,lbl:'Opening Tip'},
  {day:2,gems:1,gtp:2,lbl:'First Quarter'},
  {day:3,gems:2,gtp:1,lbl:'Heat Check'},
  {day:4,gems:2,gtp:2,lbl:'Halftime'},
  {day:5,gems:2,gtp:3,lbl:'Crunch Time'},
  {day:6,gems:3,gtp:3,lbl:'Game Six'},
  {day:7,gems:10,gtp:0,token:1,lbl:'Day 7 Jackpot'}
];

function streakInfo(day){
  const d=String(day||todayKey()).slice(0,10);
  const st=Store.obj(STREAK_KEY);
  const lastDay=st.lastDay||null;
  const prevCycle=clamp(parseInt(st.cycleDay,10)||0,0,7);
  const prevStreak=Math.max(0,parseInt(st.streak,10)||0);
  const totalDays=Math.max(0,parseInt(st.totalDays,10)||0);
  const bestStreak=Math.max(0,parseInt(st.bestStreak,10)||0);
  const graceUsedAt=st.graceUsedAt||null;
  const graceElapsed=graceUsedAt?utcDayDiff(graceUsedAt,d):STREAK_GRACE_DAYS;
  const graceReady=!graceUsedAt||graceElapsed>=STREAK_GRACE_DAYS;
  const graceDaysLeft=graceUsedAt?Math.max(0,STREAK_GRACE_DAYS-Math.max(0,graceElapsed)):0;
  let claimedToday=false,cycleDay=1,streak=0,wouldUseGrace=false,wouldReset=false;
  if(!lastDay){
    cycleDay=1;streak=0;
  }else{
    const gap=utcDayDiff(lastDay,d);
    if(gap<=0){
      claimedToday=true;
      cycleDay=prevCycle||1;
      streak=prevStreak||1;
    }else if(gap===1){
      cycleDay=(prevCycle%7)+1;
      streak=prevStreak;
    }else if(gap===2&&graceReady){
      cycleDay=(prevCycle%7)+1;
      streak=prevStreak;
      wouldUseGrace=true;
    }else{
      cycleDay=1;
      streak=0;
      wouldReset=true;
    }
  }
  const reward=DAILY_REWARDS[cycleDay-1];
  const doubledToday=claimedToday&&st.doubledDay===d;
  const canDouble=claimedToday&&!doubledToday&&((reward.gems||0)>0||(reward.gtp||0)>0);
  return{
    day:d,
    claimedToday,
    doubledToday,
    cycleDay,
    reward,
    streak,
    totalDays,
    bestStreak,
    graceReady,
    graceDaysLeft,
    graceUsedAt,
    wouldUseGrace,
    wouldReset,
    canClaim:!claimedToday,
    canDouble
  };
}

const canClaimDaily=(day)=>streakInfo(day).canClaim;
const canDoubleDaily=(day)=>streakInfo(day).canDouble;

function claimDailyChest(day){
  const info=streakInfo(day);
  if(!info.canClaim)return{ok:false,already:true,info};
  const st=Store.obj(STREAK_KEY);
  const cd=info.cycleDay;
  const rew=DAILY_REWARDS[cd-1];
  const nextStreak=(info.wouldReset?0:(parseInt(st.streak,10)||0))+1;
  const next={
    lastDay:info.day,
    cycleDay:cd,
    streak:nextStreak,
    totalDays:(parseInt(st.totalDays,10)||0)+1,
    bestStreak:Math.max(parseInt(st.bestStreak,10)||0,nextStreak),
    graceUsedAt:info.wouldUseGrace?info.day:(st.graceUsedAt||null),
    doubledDay:null
  };
  Store.setJson(STREAK_KEY,next);
  if(rew.gems)addGems(rew.gems);
  if(rew.gtp)setGtp(gtpBank()+rew.gtp);
  let tokRes=null;
  if(rew.token)tokRes=grantToken('daily',info.day,info.day);
  return{
    ok:true,
    day:info.day,
    cycleDay:cd,
    reward:rew,
    gems:rew.gems||0,
    gtp:rew.gtp||0,
    tokens:tokRes?tokRes.tokens:0,
    overflowGems:tokRes?tokRes.overflowGems:0,
    usedGrace:info.wouldUseGrace,
    info:streakInfo(info.day)
  };
}

function applyDoubleDaily(day){
  const info=streakInfo(day);
  if(!info.canDouble)return{ok:false,info};
  const st=Store.obj(STREAK_KEY);
  st.doubledDay=info.day;
  Store.setJson(STREAK_KEY,st);
  const rew=info.reward;
  // Doubles ONLY today's gems & GTP — never doubles the Day 7 GOAT Token
  if(rew.gems)addGems(rew.gems);
  if(rew.gtp)setGtp(gtpBank()+rew.gtp);
  return{
    ok:true,
    day:info.day,
    cycleDay:info.cycleDay,
    gems:rew.gems||0,
    gtp:rew.gtp||0,
    tokens:0,
    info:streakInfo(info.day)
  };
}
