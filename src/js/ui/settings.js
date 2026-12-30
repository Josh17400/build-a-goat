// ---------- the settings page ----------
function testFlightSandboxCard(){
  let on=false;try{on=typeof Plat!=='undefined'&&typeof Plat.testBuild==='function'&&Plat.testBuild();}catch{}
  if(!on)return'';
  const prog=typeof rankedProgress==='function'?rankedProgress():{qualifyingRetirements:0,unlocked:false};
  const cnt=Math.min(5,prog.qualifyingRetirements||0);
  return`<div class="card"><div class="sh">${icon('flask')} <span class="grow">TestFlight Sandbox</span><b>Test Builds Only</b></div>
  <div class="sub">Instant sandbox tools for testing GOAT Ranked Starting 5, 3D card flips, Collector Lightbox, upgrades, salvage &amp; Prestige Wardrobe. Automatically removed from App Store builds.</div>
  <button class="opt" onclick="seedTestFlightSave()"><div class="grow"><div class="t">${icon('vault','ici')} Load 7 GOAT Cards + 2 Legacy HOF + 2,500 PP</div><small>Loads 5 GOAT starters, 2 GOAT bench, 2 Legacy HOF collectibles, 2,500 PP, 500 Gems, 150 GTP &amp; 3 GOAT Tokens.</small></div></button>
  <button class="opt" onclick="seedTestFlightCosmetics()"><div class="grow"><div class="t">${icon('crown','ici')} Unlock All 30 Prestige Cosmetics</div><small>Preview &amp; equip every Frame, Avatar Gear &amp; Title in Prestige Wardrobe.</small></div></button>
  <div class="sh" style="margin:12px 0 6px">${icon('lock')} <span class="grow">Ranked Unlock State (${cnt}/5 · ${prog.unlocked?'Unlocked':'Locked'})</span></div>
  <div class="seg sm">
    <button class="${cnt===0&&!prog.unlocked?'on':''}" onclick="typeof tfSetGoatProgress==='function'?tfSetGoatProgress(0):typeof seedTestFlightGoatProgress==='function'&&seedTestFlightGoatProgress(0)">0/5 Locked</button>
    <button class="${cnt===4&&!prog.unlocked?'on':''}" onclick="typeof tfSetGoatProgress==='function'?tfSetGoatProgress(4):typeof seedTestFlightGoatProgress==='function'&&seedTestFlightGoatProgress(4)">4/5 Almost</button>
    <button class="${prog.unlocked?'on':''}" onclick="typeof tfSetGoatProgress==='function'?tfSetGoatProgress(5):typeof seedTestFlightGoatProgress==='function'&&seedTestFlightGoatProgress(5)">5/5 Unlocked</button>
  </div>
  <button class="ghost sm" style="margin-top:10px;width:100%;color:#ff6b6b;border-color:rgba(255,107,107,.45)" onclick="clearTestFlightSeed()">${icon('refresh','ici')} Clear Sandbox Ranked &amp; Cosmetics</button></div>`;
}
function notifToggleSetting(enable){
  try{
    if(typeof Plat==='undefined'||!Plat.notif)return;
    if(enable){
      const p=typeof Plat.notif.enable==='function'?Plat.notif.enable():null;
      if(p&&typeof p.then==='function')p.then(()=>render());
      else render();
    }else{
      if(typeof Plat.notif.disable==='function')Plat.notif.disable();
      render();
    }
  }catch{render();}
}
function notifSettingsCard(){
  let show=false,pref='ask';
  try{
    if(typeof Plat!=='undefined'&&Plat.notif){
      const avail=typeof Plat.notif.available==='function'&&Plat.notif.available();
      const dev=typeof Plat.dev==='function'&&Plat.dev();
      show=!!(avail||dev);
      if(show&&typeof Plat.notif.pref==='function')pref=Plat.notif.pref()||'ask';
    }
  }catch{show=false;}
  if(!show)return'';
  const isOn=pref==='on';
  const bell=typeof bellIconSVG==='function'?bellIconSVG():icon('calendar');
  return`<div class="card"><div class="sh">${bell} <span class="grow">Daily Streak Reminders</span><b class="${isOn?'good':'muted'}">${isOn?'On':'Off'}</b></div>
  <div class="sub">Get a gentle daily nudge when your 7-Day Streak chest and Ranked Match Tickets reset. Zero spam — at most once per day.</div>
  <div class="seg sm" style="margin-top:8px">
    <button type="button" class="${isOn?'on':''}" onclick="notifToggleSetting(true)">On</button>
    <button type="button" class="${!isOn?'on':''}" onclick="notifToggleSetting(false)">Off</button>
  </div></div>`;
}
function settingsCard(){const u=UI(),ach=Object.keys(achHave()).length,hof=hallList().length;
  return`${diffCard()}${notifSettingsCard()}<div class="card"><div class="sh">${icon('medal')} <span class="grow">Your progress</span></div>
  <div class="sub">Saved on this device: <b>${gtpBank()} GTP</b> · <b>${ach}</b> achievements · <b>${hof}</b> career${hof===1?'':'s'} in your Hall of Builds.</div>
  ${u.resetDone?'<div class="ev good" style="margin-top:10px">Progress reset. Fresh start.</div>':''}
  ${!resetOn()?'':u.confirmReset?`<div class="ev bad" style="margin-top:10px">This erases your GTP, gems (including bought gems), equipment, perks, achievements, Badge Book, Hall of Builds${hasRun()?', daily results and your saved run':' and daily results'}. It can’t be undone.</div>
    <div class="two" style="margin-top:8px;gap:10px"><button class="danger" onclick="resetProgress()">Yes, erase everything</button><button class="ghost" onclick="UI().confirmReset=false;render()">Cancel</button></div>`
  :`<button class="ghost" style="margin-top:10px;width:100%;color:#ff6b6b;border-color:rgba(255,107,107,.45)" onclick="UI().confirmReset=true;UI().resetDone=false;render()">Reset all progress</button>`}</div>${testFlightSandboxCard()}`;}
// Reset all progress is a testing tool: the App Store build (build_www.py --release stamps BAG_ADS="live") leaves it out
const resetOn=()=>globalThis.BAG_ADS!=='live';
function resetProgress(){if(!resetOn())return;for(const k of[...SAVE_KEYS,...Object.values(SV)])Store.remove(k);R=Math.random;S=newPlayer();S.ui={tab:'setup',open:null,spend:false,menu:'settings',resetDone:true};render();scrollTo(0,0);}
