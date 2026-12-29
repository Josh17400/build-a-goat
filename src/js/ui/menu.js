// ---------- the side menu and its pages ----------
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||typeof S==='undefined'||!S.ui)return;const u=S.ui;if(typeof closeCardLightboxModal==='function'&&typeof document!=='undefined'&&document.querySelector('.clb-ov')){closeCardLightboxModal();return;}if(u.bonusSheet&&typeof closeBonusSheet==='function')closeBonusSheet();else if(u.menu==='open')closeMenu();else if(u.menu)openMenu(null);else if(u.intro!=null)endIntro();else if(u.whatsNew)closeWhatsNew(false);else if(u.prof)closeProfile();});
const MENU=[['daily','gift','Daily Rewards','7-day streak & GOAT Tokens'],['ranked','trophy','All-Time Starting 5','5-man GOAT squad & Ranked Series'],['weekly','target','Weekly Challenge','Rotating rules, leaderboard & trophies'],['arcade','ball','Basketball Arcade','3-Point Shootout & Draft Combine'],['cosmetics','crown','Prestige Wardrobe','30 milestone-only frames, gear & titles'],['settings','sliders','Settings','Difficulty, sound and reset'],['gtp','gtp','GTP Store','Perks for your next player'],['gear','shirt','Equipment','Permanent gear for every player'],['hof','🏛️','Hall of Builds','Your best careers'],['lb','globe','Leaderboards','Global, friends & private leagues'],['ach','trophy','Achievements','What you have unlocked'],['bbook','medal','Badge Book','Every badge you have earned']];
// the Gem Shop item exists only while the store is on (iOS app with RevenueCat, or ?dev=1); see PLATFORM (Plat)
const MENU_GEMS=['gems','gem','Gem Shop','Buy gems and Remove Ads'];
const menuAll=()=>{const m=[...MENU];if(storeOn())m.splice(m.findIndex(x=>x[0]==='gear')+1,0,MENU_GEMS);return m;};
const menuItems=()=>{const M=menuAll(),hm=typeof isHeadlessApp==='function'&&isHeadlessApp()?[]:[['home','home','Home Hub','Return to Home without losing your run']];return S.stage==='build'?[...hm,...M,['how','book','How to play','']]:S.stage==='end'?[...hm,...M.map(m=>m[0]==='gtp'?['gtpnext','gtp','GTP Store','Perks for your next player']:m)]:[...hm,['prof','user','Your profile','Skills, badges, stats and timeline'],...M.filter(m=>m[0]!=='gtp'),['how','book','How to play',''],['quit','home','Main menu',''],['abandon','refresh','Abandon build','']];};
// giving up a run asks once, on its own page; the run is gone after this
const ABANDON=['abandon','refresh','Abandon build',''];
function abandonHTML(){const n=esc(S.name||'this player');
  return`<div class="card"><div class="sh">${icon('alert')} <span class="grow">Give up on ${n}?</span></div><div class="sub">This deletes the run for good. ${n} won't go into your Hall of Builds and earns no GTP or achievements from this career. You go straight back to the creator to build someone new.</div><div class="note">Just want a break? Use <b>Main menu</b> instead: it keeps the run saved.</div></div>`
    +dock(`<div class="two"><button class="ghost" onclick="openMenu(null)">Keep playing</button><button class="danger" onclick="abandonRun()">Abandon build</button></div>`);}
function nextGtp(){if(S.stage==='end'&&canSave())clearRun();R=Math.random;S=newPlayer();UI().menu='gtp';render();scrollTo(0,0);}
function openMenu(k){document.activeElement?.blur?.();if(k==='home'&&typeof goHome==='function'){goHome();return;}if(k!=='arcade'&&typeof stopArcadeGame==='function')stopArcadeGame();if(k!=='ranked'){if(typeof rkStopFastSim==='function')rkStopFastSim();if(typeof scStop==='function')scStop();}const u=UI();if(k==='bbook')clearUndo();if(k==='prof'){u.menu=null;if(typeof APP_ROUTE!=='undefined')APP_ROUTE.mode='career';openProfile('over');return;}if(k==='how'){u.menu=null;u.intro=0;render();scrollTo(0,0);return;}if(k===null){u.menu=null;if(typeof APP_ROUTE!=='undefined'&&typeof isHeadlessApp==='function'&&!isHeadlessApp()){if(APP_ROUTE.returnTo==='career'){APP_ROUTE.mode='career';APP_ROUTE.returnTo=null;}else if(APP_ROUTE.mode!=='career'){APP_ROUTE.mode='home';APP_ROUTE.returnTo=null;}}render();scrollTo(0,0);return;}if(k==='open'){drawerAnim=true;u.wig=1;}else if(typeof APP_ROUTE!=='undefined'&&typeof isHeadlessApp==='function'&&!isHeadlessApp()&&k!=='abandon'){if(APP_ROUTE.mode==='career')APP_ROUTE.returnTo='career';APP_ROUTE.mode=k;}u.menu=k;u.confirmReset=false;if(k!=='settings')u.resetDone=false;if(k!=='open')scrollTo(0,0);if(k==='lb'&&typeof LB!=='undefined')LB.refresh();if(k==='ranked'&&typeof RANKED!=='undefined'&&typeof RANKED.refresh==='function')RANKED.refresh();if(k==='weekly'&&typeof WEEKLY!=='undefined'&&typeof WEEKLY.refresh==='function')WEEKLY.refresh();render();}
const hdr=t=>`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h1>${t}</h1>${menuBtn()}</div>`;
function menuBtn(){return`<button class="ham ${UI().wig?'':'wig'}" aria-label="Menu" onclick="openMenu('open')"><i></i><i></i><i></i></button>`;}
let drawerAnim=false;
function closeMenu(){const d=document.querySelector('.drawer');if(!d||d.classList.contains('out')){UI().menu=null;return render();}d.classList.remove('in');d.classList.add('out');d.style.pointerEvents='none';setTimeout(()=>{if(UI().menu==='open'){UI().menu=null;render();}},230);}
const BALL='<svg class="ball" viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="bg1" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffb05a"/><stop offset="1" stop-color="#d9580a"/></radialGradient></defs><circle cx="20" cy="20" r="18" fill="url(#bg1)"/><g fill="none" stroke="#3a1a05" stroke-width="1.6"><path d="M2 20h36M20 2v36"/><path d="M7 7c6 5 6 21 0 26M33 7c-6 5-6 21 0 26"/></g></svg>';
function drawerHTML(){const hofN=hallList().length,achN=Object.keys(achHave()).length,cls=drawerAnim?'in':'';drawerAnim=false;
  const dReady=typeof canClaimDaily==='function'&&canClaimDaily(),dInfo=typeof streakInfo==='function'?streakInfo():null,tokN=typeof tokens==='function'?tokens():0;
  const ppN=typeof prismPoints==='function'?prismPoints():0,rkCards=typeof rankCardList==='function'?rankCardList().length:0,rkS=typeof rankedSeasonInfo==='function'?rankedSeasonInfo():null;
  const wkCur=typeof currentWeekly==='function'?currentWeekly():null,arcS=typeof arcadeStatus==='function'?arcadeStatus():null;
  const cosGot=typeof cosmeticHave==='function'?Object.keys(cosmeticHave()).filter(k=>typeof COSMETIC_BY_ID!=='undefined'&&COSMETIC_BY_ID[k]).length:0,cosTot=typeof COSMETICS!=='undefined'?COSMETICS.length:30;
  const sub={home:'Career, Ranked Starting 5, Arcade & Settings',daily:dReady?`Day ${dInfo?dInfo.cycleDay:1} chest ready to claim`:`Day ${dInfo?dInfo.cycleDay:1}/7 · ${tokN}/5 GOAT Tokens`,ranked:rkS?`${rkS.division.name} (${rkS.mmr} MMR) · ${rkCards} card${rkCards===1?'':'s'}`:'5-man GOAT squad & Ranked Series',weekly:wkCur?`${wkCur.challenge.name} · 3 scored attempts`:'Rotating rules, leaderboard & trophies',arcade:arcS?`Shootout ${arcS.shootout.left}/3 · Combine ${arcS.combine.left}/3 left`:'3-Point Shootout & Draft Combine',cosmetics:`${cosGot}/${cosTot} milestone cosmetics unlocked`,settings:diff().name.replace(/^\S+\s/,'')+' · difficulty, sound, reset',gtp:(gtpBank()-cartCost())+' GTP available · perks for this player',hof:hofN+(hofN===1?' career':' careers')+' · your best builds',lb:'Global, friends & private leagues',ach:achN+'/'+ACH.length+' unlocked'};
  const ic={home:icon('home'),daily:icon('gift'),ranked:icon('trophy'),weekly:icon('target'),arcade:icon('ball'),cosmetics:icon('crown'),gtpnext:icon('gtp'),bbook:icon('medal'),settings:icon('sliders'),gtp:icon('gtp'),gear:icon('shirt'),gems:icon('gem'),how:icon('book'),hof:'🏛️',lb:icon('globe'),ach:icon('trophy'),quit:icon('home'),abandon:icon('refresh'),prof:icon('user')};sub.abandon='Delete this run and start a new player';sub.prof='Skills, badges, stats and timeline';sub.gear=gems()+' gems · permanent gear';sub.gems=gems()+' gems · buy gems, Remove Ads';sub.how='The basics, any time';sub.gtpnext=gtpBank()+' GTP · starts your next player (leaves this recap)';sub.bbook=bookCount()+'/'+BADGES.length+' badges discovered';sub.quit='Your run is saved. Continue it any time';if(S.stage!=='build')sub.settings='Sound and reset';
  let hasGemStore=false;try{hasGemStore=typeof storeOn==='function'&&storeOn();}catch{}
  const gemDest=hasGemStore?'gems':'gear';
  return`<div class="drawer ${cls}" role="dialog" aria-label="Menu"><div class="bd" onclick="closeMenu()"></div><div class="pn">
  <div class="row" style="flex-wrap:nowrap"><div class="logo">${BALL}<div>BUILD A <span>GOAT</span></div></div><button class="x" aria-label="Close menu" onclick="closeMenu()"><i></i><i></i></button></div>
  <div class="curchips"><button type="button" class="gtpchip" onclick="openMenu('gtp')">${icon('gtp','ici')}${gtpBank()-cartCost()} GTP${cartCost()?` · ${cartCost()} in cart`:''}</button><button type="button" class="gtpchip gemchip" onclick="openMenu('${gemDest}')">${icon('gem','ici')}${gems()} gems</button>${typeof tokens==='function'?`<button type="button" class="gtpchip tokchip" onclick="openMenu('gear')">${icon('token','ici')}${tokN} Token${tokN===1?'':'s'}</button>`:''}${typeof prismPoints==='function'?`<button type="button" class="gtpchip ppchip" onclick="openMenu('gear')">${icon('prism','ici')}${ppN} PP</button>`:''}</div>
  ${menuItems().map(([k,,l])=>`<button class="mi" onclick="${k==='quit'?'quitRun()':k==='gtpnext'?'nextGtp()':`openMenu('${k}')`}"><span class="bub">${ic[k]}</span><span class="grow"><span class="t">${l}${k==='daily'&&dReady?' <span class="pill gold mready">Ready</span>':''}</span><small>${sub[k]}</small></span><span class="chev">›</span></button>`).join('')}
  </div></div>`;}
function storeTabsHTML(cur){
  let hasGem=false;try{hasGem=typeof storeOn==='function'&&storeOn();}catch{}
  const canGtp=S.stage==='build'||cur==='gtp';
  const tabs=[['gear','Equipment & PP']];
  if(hasGem)tabs.push(['gems','Gem Packs']);
  if(canGtp)tabs.push(['gtp','GTP Perks']);
  if(tabs.length<2)return'';
  return`<div class="seg store-tabs" style="margin-bottom:10px">${tabs.map(([id,lbl])=>`<button type="button" class="${cur===id?'on':''}" onclick="openMenu('${id}')">${lbl}</button>`).join('')}</div>`;
}
function menuHTML(){const k=UI().menu,m=k==='abandon'?ABANDON:menuAll().find(x=>x[0]===k),hofN=hallList().length,achN=Object.keys(achHave()).length;
  const title=m?m[2]:'Menu';
  const top=typeof modeTopBar==='function'?modeTopBar(title):`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h1>${title}</h1><button class="ghost sm" onclick="openMenu('open')">◀ Menu</button></div>`;
  if(!m)return top+`<div class="card">${menuAll().map(([k,ic,l,d])=>`<button class="opt" onclick="openMenu('${k}')"><div class="grow"><div class="t">${/^[a-z]+$/.test(ic)?icon(ic):ic} ${l}</div><small>${k==='daily'?(typeof canClaimDaily==='function'&&canClaimDaily()?'Chest ready · ':''):k==='gtp'?gtpBank()+' GTP · ':k==='gear'||k==='gems'?gems()+' gems · ':k==='hof'?hofN+(hofN===1?' career · ':' careers · '):k==='ach'?achN+'/'+ACH.length+' · ':diff().name.replace(/^\S+\s/,'')+' · '}${d}</small></div></button>`).join('')}</div>`;
  if(k==='abandon')return top+abandonHTML();
  let b='';if(k==='daily')b=typeof dailyHubHTML==='function'?dailyHubHTML():'';
  if(k==='ranked')b=typeof rankedHTML==='function'?rankedHTML():'';
  if(k==='weekly')b=typeof weeklyHTML==='function'?weeklyHTML():'';
  if(k==='arcade')b=typeof arcadeHTML==='function'?arcadeHTML():'';
  if(k==='cosmetics')b=typeof cosmeticsHTML==='function'?cosmeticsHTML():'';
  if(k==='settings')b=settingsCard()+soundCard();
  if(k==='gtp')b=storeTabsHTML('gtp')+gtpCard(true)+gemTradeCard();
  if(k==='gear')b=storeTabsHTML('gear')+gearCard()+(typeof rkPrismPressHTML==='function'?rkPrismPressHTML(typeof rkState==='function'?rkState():{}):'');
  if(k==='gems')b=storeTabsHTML('gems')+shopCard()+(typeof prismPressInfo==='function'&&prismPressInfo().unlocked&&typeof rkPrismPressHTML==='function'?rkPrismPressHTML(typeof rkState==='function'?rkState():{}):'');
  if(k==='hof')b=hofHTML(true)||'<div class="card"><div class="sub">No careers yet. Finish a career and it lands here.</div></div>';
  if(k==='lb')b=lbHTML();
  if(k==='ach')b=achHTML([],true);
  if(k==='bbook')b=badgeBookHTML();
  const needBuildDock=k==='gtp'&&S.stage==='build'&&typeof APP_ROUTE!=='undefined'&&APP_ROUTE.returnTo==='career';
  return top+b+(needBuildDock?dock(`<button onclick="openMenu(null)">Back to Creator</button>`):'');}
