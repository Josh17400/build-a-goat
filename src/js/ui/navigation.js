// ---------- standalone game-mode navigation (lives outside career state S) ----------
const STANDALONE_MODES=['ranked','arcade','weekly','daily','cosmetics','lb','hof','gear','gems','gtp','settings','ach','bbook'];
const APP_ROUTE={mode:'home',returnTo:null};

function isHeadlessApp(){
  return!!(globalThis.__io||globalThis.__witnessApi||(typeof document!=='undefined'&&document.documentElement&&document.documentElement.classList&&document.documentElement.classList.contains('wt')));
}

function initAppRoute(){
  APP_ROUTE.mode=isHeadlessApp()?'career':'home';
  APP_ROUTE.returnTo=null;
}

function appMode(){
  return APP_ROUTE.mode;
}

function stopActiveModeLoops(nextMode){
  if(nextMode!=='arcade'&&typeof stopArcadeGame==='function')stopArcadeGame();
  if(nextMode!=='ranked'&&typeof rkStopFastSim==='function')rkStopFastSim();
}

function goHome(){
  document.activeElement?.blur?.();
  stopActiveModeLoops('home');
  if(typeof closeCardLightboxModal==='function')closeCardLightboxModal();
  const u=UI();
  u.menu=null;
  u.prof=null;
  u.confirmReset=false;
  u.resetDone=false;
  APP_ROUTE.mode='home';
  APP_ROUTE.returnTo=null;
  render();
  scrollTo(0,0);
}

function enterMode(mode,opts){
  opts=opts||{};
  document.activeElement?.blur?.();
  const target=mode||'home';
  stopActiveModeLoops(target);
  if(typeof closeCardLightboxModal==='function')closeCardLightboxModal();
  const u=UI();
  u.confirmReset=false;
  if(target!=='settings')u.resetDone=false;

  if(target==='home'){goHome();return;}

  if(target==='career'){
    APP_ROUTE.mode='career';
    APP_ROUTE.returnTo=null;
    u.menu=null;
    u.prof=null;
    if(opts.continueRun&&typeof hasRun==='function'&&hasRun()){
      if(S.stage==='build'&&typeof loadRun==='function')loadRun();
    }else if(opts.startGoat){
      if(S.stage!=='build'&&typeof leaveRun==='function')leaveRun();
      if(S.daily&&typeof flipDaily==='function')flipDaily();
      if(S.weekly)S.weekly=null;
      if(typeof chooseDiff==='function')chooseDiff('goat');
      S.spins=1;
      UI().tab='setup';
    }else if(opts.startDaily){
      if(S.stage!=='build'&&typeof leaveRun==='function')leaveRun();
      if(S.weekly)S.weekly=null;
      if(!S.daily&&typeof flipDaily==='function')flipDaily();
      UI().tab='setup';
    }else if(opts.newCareer){
      if(S.stage!=='build'&&typeof leaveRun==='function')leaveRun();
      if(S.daily&&typeof flipDaily==='function')flipDaily();
      if(S.weekly)S.weekly=null;
      UI().tab='setup';
    }
    render();
    scrollTo(0,0);
    return;
  }

  // Standalone non-career mode — NEVER clears or mutates an active career save
  APP_ROUTE.mode=target;
  APP_ROUTE.returnTo=opts.returnTo||null;
  u.menu=target;
  u.prof=null;
  if(target==='bbook'&&typeof clearUndo==='function')clearUndo();
  if(target==='ranked'){
    if(typeof isRankedUnlocked==='function'&&isRankedUnlocked()&&typeof markRankedCelebrated==='function')markRankedCelebrated();
    if(typeof RANKED!=='undefined'){
      if(opts.sub&&RANKED.state)RANKED.state.tab=opts.sub;
      if(typeof RANKED.refresh==='function')RANKED.refresh();
    }
  }else if(target==='weekly'&&typeof WEEKLY!=='undefined'){
    if(opts.sub&&WEEKLY.state)WEEKLY.state.tab=opts.sub;
    if(typeof WEEKLY.refresh==='function')WEEKLY.refresh();
  }else if(target==='lb'&&typeof LB!=='undefined'){
    if(opts.sub&&typeof LB.open==='function')LB.open(opts.sub,opts.diff);
    else if(typeof LB.refresh==='function')LB.refresh();
  }
  render();
  scrollTo(0,0);
}

function modeTopBar(title,extraRightHtml){
  const backCareer=APP_ROUTE.returnTo==='career'&&!isHeadlessApp();
  const right=extraRightHtml||(backCareer?`<button class="ghost sm" onclick="enterMode('career')">‹ Career</button>`:'');
  return`<div class="mode-bar">
    <button class="ghost sm mode-back" onclick="goHome()" aria-label="Back to Home">‹ Home</button>
    <h1 class="mode-title">${title}</h1>
    <div class="mode-right">${right}</div>
  </div>`;
}
