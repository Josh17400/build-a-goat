// ---------- the settings page ----------
function testFlightSandboxCard(){
  if(typeof Plat==='undefined'||typeof Plat.testBuild!=='function'||!Plat.testBuild())return'';
  return`<div class="card"><div class="sh">🧪 <span class="grow">TestFlight Sandbox</span><b>Test Builds Only</b></div>
  <div class="sub">Instant sandbox tools for testing Ranked Starting 5, 3D card flips, upgrades, salvage &amp; Prestige Wardrobe. Automatically removed from App Store builds.</div>
  <button class="opt" onclick="seedTestFlightSave()"><div class="grow"><div class="t">🏀 Load 5 HOF Starters + 2 Bench + 2,500 PP</div><small>Loads 7 HOF cards (with a full Starting 5), 2,500 PP, 500 Gems, 150 GTP &amp; 3 GOAT Tokens to test Ranked, 3D flips, upgrades &amp; salvage.</small></div></button>
  <button class="opt" onclick="seedTestFlightCosmetics()"><div class="grow"><div class="t">👑 Unlock All 30 Prestige Cosmetics</div><small>Preview &amp; equip every Frame, Avatar Gear &amp; Title in Prestige Wardrobe.</small></div></button>
  <button class="ghost sm" style="margin-top:10px;width:100%;color:#ff6b6b;border-color:rgba(255,107,107,.45)" onclick="clearTestFlightSeed()">🧹 Clear Sandbox Ranked &amp; Cosmetics</button></div>`;
}
function settingsCard(){const u=UI(),ach=Object.keys(achHave()).length,hof=hallList().length;
  return`${diffCard()}<div class="card"><div class="sh">🏅 <span class="grow">Your progress</span></div>
  <div class="sub">Saved on this device: <b>${gtpBank()} GTP</b> · <b>${ach}</b> achievements · <b>${hof}</b> career${hof===1?'':'s'} in your Hall of Builds.</div>
  ${u.resetDone?'<div class="ev good" style="margin-top:10px">Progress reset. Fresh start.</div>':''}
  ${!resetOn()?'':u.confirmReset?`<div class="ev bad" style="margin-top:10px">This erases your GTP, gems (including bought gems), equipment, perks, achievements, Badge Book, Hall of Builds${hasRun()?', daily results and your saved run':' and daily results'}. It can’t be undone.</div>
    <div class="two" style="margin-top:8px;gap:10px"><button class="danger" onclick="resetProgress()">Yes, erase everything</button><button class="ghost" onclick="UI().confirmReset=false;render()">Cancel</button></div>`
  :`<button class="ghost" style="margin-top:10px;width:100%;color:#ff6b6b;border-color:rgba(255,107,107,.45)" onclick="UI().confirmReset=true;UI().resetDone=false;render()">Reset all progress</button>`}</div>${testFlightSandboxCard()}`;}
// Reset all progress is a testing tool: the App Store build (build_www.py --release stamps BAG_ADS="live") leaves it out
const resetOn=()=>globalThis.BAG_ADS!=='live';
function resetProgress(){if(!resetOn())return;for(const k of[...SAVE_KEYS,...Object.values(SV)])Store.remove(k);R=Math.random;S=newPlayer();S.ui={tab:'setup',open:null,spend:false,menu:'settings',resetDone:true};render();scrollTo(0,0);}
