// ---------- universal dual-choice bonus sheet (GOAT Token OR Rewarded Ad) ----------
let bonusBusy=false;
function bonusAdsReady(p){try{return typeof Plat!=='undefined'&&Plat.adsOn()&&(typeof canWatchBonusAd==='function'?canWatchBonusAd(p):true);}catch{return false;}}
function bonusTokReady(){return typeof canSpendToken==='function'&&canSpendToken();}
function rankedDoublePPAmount(){
  try{
    const m=typeof RANKED!=='undefined'&&RANKED.state?RANKED.state.activeMatch:null;
    if(!m||m.mode==='exhibition'||m.ppDoubled)return 0;
    const amt=(m.pp&&typeof m.pp.total==='number')?m.pp.total:(typeof m.ppEarned==='number'?m.ppEarned:0);
    return amt>0?amt:0;
  }catch{return 0;}
}
function bonusCanUse(p){if(p==='ranked_ticket')return typeof rankedEnergyInfo==='function'&&rankedEnergyInfo().canGrantBonus;if(p==='ranked_double_pp')return rankedDoublePPAmount()>0;if(p==='arcade_double'){const pend=typeof arcadeDoublePending==='function'&&!!arcadeDoublePending();if(!pend)return false;return typeof canDoubleArcade==='function'?canDoubleArcade():(typeof canUseBonus==='function'?canUseBonus(p):true);}return typeof canUseBonus==='function'?canUseBonus(p):true;}
function bonusAvailable(p){if(!bonusCanUse(p))return false;return bonusTokReady()||bonusAdsReady(p);}
function bonusViaLabel(p){const t=bonusTokReady(),a=bonusAdsReady(p);return t&&a?'Token or Ad':t?'GOAT Token':'Rewarded Ad';}
function openBonusSheet(p){if(bonusBusy)return;if(!bonusCanUse(p))return;UI().bonusSheet=p;render();}
function closeBonusSheet(){if(bonusBusy)return;if(!UI().bonusSheet)return;UI().bonusSheet=null;render();}
function rehabMeta(r){
  if(!r)return{name:'Major injury',games:60,minorName:'Minor setback',minorGames:10,drops:'Speed, Vert & Ceiling hit'};
  const drops=[r.spDrop?`Speed −${r.spDrop}`:'',r.vtDrop?`Vert −${r.vtDrop}`:'',r.clDrop?`Ceiling −${r.clDrop}`:''].filter(Boolean).join(', ');
  return{name:String(r.name||'Major injury').trim(),games:r.games??60,minorName:String(r.minorName||'Minor setback').trim(),minorGames:r.minorGames??10,drops:drops||'Speed, Vert & Ceiling hit'};
}
function bonusMeta(p){
  if(p==='career_double'){
    const g=S.gemsRun||0,t=S.gtpRun||0;
    const rows=[['Gems',`+${g}`,`+${g*2}`]];
    if(t)rows.push(['GTP',`+${t}`,`+${t*2}`]);
    return{title:'Double Career Rewards',sub:'Double the gems and GTP you earned from this career.',rows};
  }
  if(p==='daily_double'){
    const info=typeof streakInfo==='function'?streakInfo():{};
    const rw=info.reward||(typeof DAILY_REWARDS!=='undefined'&&DAILY_REWARDS[clamp(info.cycleDay||1,1,7)-1])||{gems:1,gtp:1,token:0};
    const rows=[];
    if(rw.gems)rows.push(['Gems',`+${rw.gems}`,`+${rw.gems*2}`]);
    if(rw.gtp)rows.push(['GTP',`+${rw.gtp}`,`+${rw.gtp*2}`]);
    if(rw.token)rows.push(['GOAT Token','1','1 (unchanged)']);
    return{title:'Double Today’s Chest',sub:'Double today’s daily streak gems and GTP. Day 7 GOAT Token stays 1.',rows};
  }
  if(p==='era_spin'){
    const cur=typeof era==='function'?era().name.replace(EMO_RE,'').trim():'Current era';
    return{title:'Extra League Era Spin',sub:'Roll a guaranteed different league era for this build (once per player).',rows:[['League Era',cur,'New random era']]};
  }
  if(p==='injury_clinic'){
    const rm=rehabMeta(S.rehabPending);
    return{title:'Injury Rehab Clinic',sub:'Downgrade this major injury to a minor setback and protect your athleticism and ceiling (once per career).',
      rows:[['Injury',`${rm.name} (${rm.games}G)`,`${rm.minorName} (${rm.minorGames}G)`],['Long-Term Impact',rm.drops,'Zero stat or ceiling loss']]};
  }
  if(p==='secret_workout'){
    const b=S.bank||0;
    return{title:'Secret Offseason Workout',sub:'Add +8 spendable development points right now — you still make your summer choice (1×/career shared with Portal Refresh).',
      rows:[['Points Bank',`${b} pts`,`${b+8} pts`]]};
  }
  if(p==='portal_refresh'){
    const n=(S.portal||[]).length;
    return{title:'Refresh Transfer Portal',sub:'Generate a fresh set of transfer offers with at least 2 new programs (1×/career shared with Secret Workout).',
      rows:[['Portal Offers',`${n} current`,`${n||3} refreshed (2+ new)`]]};
  }
  if(p==='ranked_ticket'){
    const info=typeof rankedEnergyInfo==='function'?rankedEnergyInfo():{totalAvailable:0};
    return{title:'Bonus Ranked Match Ticket',sub:'Add +1 rated Starting 5 series ticket today (1×/day, counts toward the 35/week cap).',
      rows:[['Ranked Tickets Today',`${info.totalAvailable}`,`${info.totalAvailable+1}`]]};
  }
  if(p==='ranked_double_pp'){
    const amt=rankedDoublePPAmount();
    return{title:'Double Ranked Prism Points',sub:'Double the Prism Points you earned from this Rated Starting 5 series (works on wins and losses).',
      rows:[['Prism Points',`+${amt} PP`,`+${amt*2} PP`]]};
  }
  if(p==='arcade_double'){
    const r=typeof arcadeDoublePending==='function'?arcadeDoublePending():null;
    const g=r?(r.gems||0):0,t=r?(r.gtp||0):0;
    const rows=[];
    if(g)rows.push(['Gems',`+${g}`,`+${g*2}`]);
    if(t)rows.push(['GTP',`+${t}`,`+${t*2}`]);
    if(!rows.length)rows.push(['Arcade Rewards','1×','2×']);
    return{title:'Double Arcade Rewards',sub:'Double the Gems and GTP earned from this scored Arcade run (1×/day).',rows};
  }
  return null;
}
function runBonusAction(p,method,run){
  if(p==='career_double')return typeof applyCareerDouble==='function'?applyCareerDouble(method,run):false;
  if(p==='daily_double'){doubleDailyBonus();return true;}
  if(p==='era_spin'){bonusEraSpin();return true;}
  if(p==='injury_clinic'){resolveClinic(true);return true;}
  if(p==='secret_workout'){secretWorkout();return true;}
  if(p==='portal_refresh'){portalRefresh();return true;}
  if(p==='ranked_ticket'){
    const r=typeof grantRankedBonusTicket==='function'?grantRankedBonusTicket():{ok:false};
    if(!r||!r.ok)return false;
    if(typeof RANKED!=='undefined'&&RANKED.state)RANKED.state.notice='Granted +1 Bonus Ranked Match Ticket!';
    render();
    return true;
  }
  if(p==='ranked_double_pp'){
    const res=typeof RANKED!=='undefined'&&typeof RANKED.doubleActiveMatchPP==='function'?RANKED.doubleActiveMatchPP():{ok:false};
    return!!(res&&res.ok);
  }
  if(p==='arcade_double')return typeof applyArcadeDouble==='function'?applyArcadeDouble():false;
  return false;
}
async function redeemBonus(method){
  const p=UI().bonusSheet;
  if(!p||bonusBusy||(typeof Plat!=='undefined'&&Plat.busy()))return;
  if(!bonusCanUse(p)){UI().bonusSheet=null;render();return;}
  if(method==='token'){
    if(!bonusTokReady()||!spendToken())return;
    UI().bonusSheet=null;
    const ok=runBonusAction(p,'token',S);
    if(!ok&&typeof setTokens==='function'&&typeof tokens==='function'){setTokens(tokens()+1);render();}
    return;
  }
  if(method==='ad'){
    if(!bonusAdsReady(p))return;
    const run=S;
    bonusBusy=true;render();
    let ok=false;
    try{ok=await Plat.ad();}finally{bonusBusy=false;}
    if(!ok){render();return;}
    if(typeof recordAdCompletion==='function')recordAdCompletion(p);
    if(run===S)UI().bonusSheet=null;
    runBonusAction(p,'ad',run);
  }
}
function bonusSheetHTML(){
  const p=UI().bonusSheet;
  if(!p)return'';
  if(!bonusCanUse(p))return'';
  const m=bonusMeta(p);
  if(!m)return'';
  const tok=typeof tokens==='function'?tokens():0;
  const hasTok=bonusTokReady(),adsOn=typeof Plat!=='undefined'&&Plat.adsOn(),canAd=bonusAdsReady(p);
  const busy=bonusBusy||(typeof Plat!=='undefined'&&Plat.busy());
  const adCapHit=adsOn&&!canAd&&p!=='career_double'&&p!=='ranked_double_pp';
  const adCap=typeof AD_DAILY_CAP==='number'?AD_DAILY_CAP:6;
  return`<div class="bsheet" role="dialog" aria-modal="true" aria-label="${esc(m.title)}">
    <div class="bd" onclick="closeBonusSheet()"></div>
    <div class="bcard">
      <div class="row" style="flex-wrap:nowrap;margin-bottom:4px">
        <div class="sh" style="margin:0;flex:1">${icon('sparkle','c-gold')} <span>Bonus Choice</span></div>
        <button class="ghost sm bx" aria-label="Close" onclick="closeBonusSheet()" ${busy?'disabled':''}>${icon('x')}</button>
      </div>
      <div class="btitle">${m.title}</div>
      <div class="sub">${m.sub}</div>
      <div class="bprev">${m.rows.map(([l,a,b])=>`<div class="bprow"><span>${esc(l)}</span><div class="bpval"><s class="muted">${esc(a)}</s> <b>→</b> <strong class="gold">${esc(b)}</strong></div></div>`).join('')}</div>
      <div class="bacts">
        <button class="wide btok" onclick="redeemBonus('token')" ${!hasTok||busy?'disabled':''}>${icon('goat','ici')}Use 1 GOAT Token · Own ${tok}</button>
        ${canAd?`<button class="wide ghost badbtn" onclick="redeemBonus('ad')" ${busy?'disabled':''}>${busy?'Loading ad…':'▶ Watch a Rewarded Ad'}</button>`:''}
        ${adCapHit?`<div class="note" style="text-align:center;margin:2px 0">Daily voluntary ad limit reached (${adCap}/${adCap} today). Use a GOAT Token or check back tomorrow.</div>`:''}
        ${!hasTok&&!canAd?'<div class="note" style="text-align:center;margin:2px 0">Earn GOAT Tokens from Day 7 Daily Streak chests.</div>':''}
        <button class="ghost wide" onclick="closeBonusSheet()" ${busy?'disabled':''}>No thanks</button>
      </div>
    </div>
  </div>`;
}
