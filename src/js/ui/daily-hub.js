// ---------- daily streak strip (Setup) & full Daily Rewards hub (Menu) ----------
function dailyState(){
  const info=typeof streakInfo==='function'?streakInfo():{};
  const canClaim=info.canClaim!=null?!!info.canClaim:(typeof canClaimDaily==='function'?canClaimDaily():false);
  const canDbl=info.canDouble!=null?!!info.canDouble:(typeof canDoubleDaily==='function'?canDoubleDaily():false);
  const cycleDay=clamp(info.cycleDay||1,1,7);
  const nextDay=cycleDay;
  const claimedDay=canClaim?0:cycleDay;
  const doneThru=canClaim?(cycleDay-1):cycleDay;
  const streak=info.streak||0;
  const best=info.bestStreak||streak;
  const total=info.totalDays||0;
  const graceReady=info.graceReady!=null?!!info.graceReady:true;
  const graceDays=info.graceDaysLeft||0;
  const wouldUseGrace=!!info.wouldUseGrace;
  return{info,canClaim,canDbl,cycleDay,nextDay,claimedDay,doneThru,streak,best,total,graceReady,graceDays,wouldUseGrace};
}
function dailyRwShort(r){
  const p=[];
  if(r.gems)p.push(`${r.gems}${icon('gem','ici')}`);
  if(r.gtp)p.push(`${r.gtp}${icon('gtp','ici')}`);
  if(r.token)p.push(icon('token','ici'));
  return p.join(' ');
}
function dailyRwText(r){
  const p=[];
  if(r.gems)p.push(`+${r.gems} gem${r.gems===1?'':'s'}`);
  if(r.gtp)p.push(`+${r.gtp} GTP`);
  if(r.token)p.push('+1 GOAT Token');
  return p.join(' · ');
}
function dailyStripHTML(){
  if(typeof DAILY_REWARDS==='undefined'||typeof streakInfo!=='function')return'';
  const d=dailyState(),u=UI(),tok=typeof tokens==='function'?tokens():0,maxT=typeof TOKEN_MAX!=='undefined'?TOKEN_MAX:5;
  const rw=DAILY_REWARDS[d.nextDay-1]||DAILY_REWARDS[0];
  const dblReady=d.canDbl&&typeof bonusAvailable==='function'&&bonusAvailable('daily_double');
  const days=DAILY_REWARDS.map((r,idx)=>{
    const day=idx+1,done=day<=d.doneThru,cur=d.canClaim&&day===d.nextDay,todayDone=!d.canClaim&&day===d.claimedDay,jp=day===7;
    const cls=['dday',done?'done':'',cur?'cur':'',todayDone?'today':'',jp?'jp':''].filter(Boolean).join(' ');
    return`<div class="${cls}" aria-label="Day ${day}: ${r.lbl} (${dailyRwText(r)})"><small>D${day}</small><b>${done?icon('check','ici'):jp?icon('token','ici'):`${r.gems}${icon('gem','ici')}`}</b></div>`;
  }).join('');
  let cta='';
  if(d.canClaim)cta=`<button class="wide sm" style="margin-top:8px" onclick="claimDaily()">${icon('gift','ici')}Claim Day ${d.nextDay} Chest · ${dailyRwText(rw)}</button>`;
  else if(dblReady)cta=`<button class="wide sm" style="margin-top:8px" onclick="openBonusSheet('daily_double')">${icon('sparkle','ici')}Double Today’s Chest (${bonusViaLabel('daily_double')})</button>`;
  else cta=`<div class="row" style="margin-top:8px;justify-content:space-between;flex-wrap:nowrap"><span class="sub good" style="margin:0;font-weight:700">${icon('check','ici')} Claimed today</span><button class="ghost sm" onclick="openMenu('daily')">View Daily Hub ▶</button></div>`;
  return`<div class="card dstrip"><div class="sh" style="margin-bottom:8px">${icon('gift')} <span class="grow">Daily Streak${d.streak?` · ${d.streak} day${d.streak===1?'':'s'}`:''}</span><button class="ghost sm dtokbtn" onclick="openMenu('daily')" aria-label="Open Daily Rewards">${icon('token','ici')} ${tok}/${maxT}</button></div>
    <div class="ddays">${days}</div>
    ${u.dailyMsg?`<div class="ev good" style="margin-top:8px">${esc(u.dailyMsg)}</div>`:''}
    ${cta}</div>`;
}
function dailyHubHTML(){
  if(typeof DAILY_REWARDS==='undefined'||typeof streakInfo!=='function')return'<div class="card"><div class="sub">Daily rewards are loading…</div></div>';
  const d=dailyState(),u=UI();
  const ti=typeof tokenInfo==='function'?tokenInfo():{};
  const tok=typeof tokens==='function'?tokens():(ti.balance||0);
  const maxT=ti.cap??(typeof TOKEN_MAX!=='undefined'?TOKEN_MAX:5);
  const weekEarned=ti.rollingEarned??0;
  const weekCap=ti.rollingCap??2;
  const rw=d.info.reward||DAILY_REWARDS[d.nextDay-1]||DAILY_REWARDS[0];
  const dblReady=d.canDbl&&typeof bonusAvailable==='function'&&bonusAvailable('daily_double');
  const adsOn=typeof Plat!=='undefined'&&Plat.adsOn(),adLeft=typeof adRemainingToday==='function'?adRemainingToday():4;
  const cells=DAILY_REWARDS.map((r,idx)=>{
    const day=idx+1,done=day<=d.doneThru,cur=d.canClaim&&day===d.nextDay,todayDone=!d.canClaim&&day===d.claimedDay,jp=day===7;
    const cls=['dcell',done?'done':'',cur?'cur':'',todayDone?'today':'',jp?'d7':''].filter(Boolean).join(' ');
    const st=todayDone?'Claimed today':done?'Claimed':cur?'Ready now':'Upcoming';
    return`<div class="${cls}"><div class="dcell-top"><span>Day ${day}</span><small>${st}</small></div><div class="dcell-lbl">${r.lbl}</div><div class="dcell-rw">${dailyRwText(r)}</div></div>`;
  }).join('');
  let cta='';
  if(d.canClaim)cta=`<button class="wide" style="margin-top:12px" onclick="claimDaily()">${icon('gift','ici')}Claim Day ${d.nextDay} Chest · ${dailyRwText(rw)}</button>`;
  else if(dblReady)cta=`<button class="wide" style="margin-top:12px" onclick="openBonusSheet('daily_double')">${icon('sparkle','ici')}Double Today’s Chest (${bonusViaLabel('daily_double')})</button>`;
  else cta=`<div class="ev good" style="margin-top:10px;justify-content:center">${icon('check','ici')} Today’s chest is claimed. Come back tomorrow (UTC) for Day ${d.claimedDay>=7?1:d.claimedDay+1}.</div>`;
  const pipsHTML=Array.from({length:maxT},(_,i)=>`<span class="tokslot${i<tok?' on':''}">${i<tok?icon('token','ici'):'·'}</span>`).join('');
  const ball3d=typeof HomeArt!=='undefined'&&typeof HomeArt.dailyStreakBallSVG==='function'
    ?`<div class="dhub-3d">${HomeArt.dailyStreakBallSVG(d.doneThru,d.nextDay,d.canClaim,d.streak)}</div>`:'';
  return`<div class="card dhub-hero">
    <div class="sh">${icon('gift')} <span class="grow">7-Day Sign-In Streak</span><b class="gold">Day ${d.canClaim?d.nextDay:d.claimedDay||1}/7</b></div>
    ${ball3d}
    <div class="stat3"><div class="stat"><b>${d.streak}</b>STREAK</div><div class="stat"><b>${d.best}</b>BEST</div><div class="stat"><b>${d.total}</b>TOTAL DAYS</div></div>
    <div class="dgrace ${d.graceReady?'on':''}"><span>${icon('shield','ici')} <b>28-Day Grace Shield:</b> ${d.graceReady?'Ready — miss 1 day and your streak stays alive.':'Recharging'+(d.graceDays?` (${d.graceDays}d left)`:'')+'.'}</span></div>
    <div class="dgrid">${cells}</div>
    ${u.dailyMsg?`<div class="ev good" style="margin-top:10px">${esc(u.dailyMsg)}</div>`:''}
    ${cta}
  </div>
  <div class="card">
    <div class="sh">${icon('token')} <span class="grow">GOAT Token Wallet</span><b class="gold">${tok} / ${maxT}</b></div>
    <div class="sub">Rare ad-free substitutes for any voluntary bonus. Tokens can’t be bought — earn them through loyalty and skill.</div>
    <div class="tokbar">${pipsHTML}</div>
    <div class="note">Earned in last 7 days: <b>${weekEarned}/${weekCap}</b>. Any Token earned while full or at weekly cap automatically converts to <b>+10 gems</b>.</div>
    <div class="sh" style="margin-top:14px">${icon('starFill')} <span class="grow">How to earn &amp; spend Tokens</span></div>
    <div class="ev">${icon('gift','ici')} <span><b>Earn:</b> Complete a 7-day Daily Streak cycle (Day 7 Jackpot) or upcoming weekly skill milestones.</span></div>
    <div class="ev">${icon('sparkle','ici c-gold')}<span><b>Spend:</b> Double Career Rewards, Double Daily Chest, +1 Bonus Era Spin, Injury Rehab Clinic, Secret Workout (+8 pts), or Transfer Portal Refresh.</span></div>
    ${adsOn?`<div class="note">Voluntary bonus ads remaining today: <b>${adLeft}/4</b> (Career Recap doubling is always uncapped).</div>`:''}
  </div>`;
}
