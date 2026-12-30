// ================= PLATFORM (Plat) =================
// The one seam between the game and the device. The web build (GitHub Pages) has no ad network and no store, so the banner, the
// "double your rewards" ad and the gem shop are hidden there and the page behaves exactly as before. URL ?dev=1 swaps in simulated
// ads and purchases (a confirm() sheet, plus a placeholder banner strip) so every flow can be played through on the web.
// The iOS app (native/, Capacitor 8) loads native/shell.js before this script; window.Shell is the device side over the plugins
// (@capacitor-community/admob, @revenuecat/purchases-capacitor, preferences, app, splash-screen). Plat never calls a plugin itself.
// Under Witness (globalThis.__witnessApi, html.wt) Plat does nothing. See native/README.md.
//   Plat.boot()                  once at startup: restores the native copy of the progress keys if iOS purged web storage, hands
//                                PLAT_IDS to Shell.configure (ATT, consent, ad preload, RevenueCat), shows the banner unless Remove
//                                Ads is owned, re-reads owned purchases, then lifts the launch splash
//   Plat.ad() -> Promise<bool>   a rewarded video, true only when the reward was earned
//   Plat.buy(sku) -> Promise<bool>   a store purchase; cancel or error reads false. Grants: shopBuy()
//   Plat.restore() -> Promise<[sku]> owned non-consumables (Remove Ads); rejects with a message the shop can show
//   Plat.price(sku, usd)         the store's localized price once products load, else the USD label
//   Plat.banner()                shows or removes the bottom banner (removed for good once Remove Ads is owned)
// Ads: only a release build (native/build_www.py --release, the App Store candidate) uses the live units; every other build uses
// Google's public test units. Bundle id com.buildagoat.game. Store product ids are bag_-prefixed (App Store ids are unique per
// developer account, and Euchre Unleashed / The Fort already sell remove_ads, coins_*, fort_*).
const PLAT_IDS={
  admobApp:'ca-app-pub-8913077727879528~5336072139',     // AdMob app "Build a GOAT" (iOS). Must equal GADApplicationIdentifier in
                                                         //   native/ios/App/App/Info.plist (build_www.py checks)
  rewarded:'ca-app-pub-8913077727879528/5764493725',     // live rewarded unit "double rewards" (release builds only)
  banner:'ca-app-pub-8913077727879528/1045473333',       // live banner unit "bottom banner" (release builds only)
  testRewarded:'ca-app-pub-3940256099942544/1712485313', // Google's public iOS test units: every non-release build
  testBanner:'ca-app-pub-3940256099942544/2435281174',
  rcKey:'appl_XEEhYKNICJGLfrqKZHlYEOtkBeL',              // RevenueCat project "Build a GOAT", public App Store SDK key
  gcPro:'com.buildagoat.game.lb.goat_pro',               // Apple Game Center leaderboard: All-Time GOAT Score (Pro)
  gcHof:'com.buildagoat.game.lb.goat_hof',               // Apple Game Center leaderboard: All-Time GOAT Score (Hall of Fame)
  supabaseUrl:'https://fxqzfvolyitnhlbxnbdg.supabase.co',// Supabase project "build-a-goat" (Unleashed Gaming)
  supabaseAnonKey:'sb_publishable_rhCpzg_0UlAUWacBfrTuGg_hvATUWyt', // Supabase publishable client key
};
// Gem packs: ids are by tier (an App Store product id can never be renamed), so amounts can be retuned without new products.
// Each tier is ~10-14% more gems per dollar than the last; the top pack stays under the 1,700 gems that max every gear item.
const SHOP_PACKS=[{sku:'bag_gems_t1',gems:40,usd:1.99},{sku:'bag_gems_t2',gems:110,usd:4.99},
  {sku:'bag_gems_t3',gems:250,usd:9.99,tag:'Popular'},{sku:'bag_gems_t4',gems:550,usd:19.99},
  {sku:'bag_gems_t5',gems:1500,usd:49.99,tag:'Best value'}];
const SHOP_NOADS={sku:'bag_noads',usd:3.99};
// New Player Special: a one-time (non-consumable) bundle. Its gems and GTP are paid once, for its store transaction, like a gem
// pack; owning it (also after Restore purchases or on a new device) removes the banner. bag_starter marks it owned here.
const SHOP_STARTER={sku:'bag_starter',gems:250,gtp:100,usd:9.99};
const SHOP_SKUS=()=>[...SHOP_PACKS.map(p=>p.sku),SHOP_NOADS.sku,SHOP_STARTER.sku];
const SHOP_OWNED=[SHOP_NOADS.sku,SHOP_STARTER.sku];
const noAds=()=>Store.get('bag_noads')==='1';
const starterOwned=()=>Store.get('bag_starter')==='1';
// what one store transaction pays: gems, GTP, and for the bundle Remove Ads
const payOf=sku=>{const p=SHOP_PACKS.find(x=>x.sku===sku);if(p)return{gems:p.gems,gtp:0};const s=SHOP_STARTER;return sku===s.sku?{gems:s.gems,gtp:s.gtp,starter:true}:null;};
const Plat=(()=>{let busy=false,booted=null,mt=null,lastTxs=null,prodAt=0,prodBusy=false,prodErr='';
  const sh=()=>window.Shell&&window.Shell.native?window.Shell:null;
  const wt=()=>!!globalThis.__witnessApi;
  const dev=()=>!sh()&&!wt()&&typeof location!=='undefined'&&/[?&]dev=1(&|$)/.test(location.search);
  const live=()=>{const s=sh();return!!s&&s.liveAds===true;};
  // the soundtrack pauses under a full-screen ad
  const hush=on=>{try{const m=SND.M;if(!m||!m.el)return;if(on)m.el.pause();else if(SND.P.music&&!document.hidden)m.el.play().catch(()=>{});}catch(e){}};
  const sim=what=>new Promise(r=>setTimeout(()=>r(confirm('[dev] '+what+'\nOK = it worked, Cancel = cancelled')),30));
  // native save mirror: iOS can purge a WKWebView's web storage, so the progress keys (gems, gear, GTP, achievements, Hall of Builds,
  // Remove Ads...) are copied as one JSON blob to Capacitor Preferences (Shell.store). The in-progress run snapshot is not mirrored.
  const NKEY='bag_all',MIRROR=k=>typeof k==='string'&&/^bag_/.test(k)&&!/^bag_(run|build|all)/.test(k);
  function snapshot(){const o={};for(const k of Store.keys())if(MIRROR(k))o[k]=Store.get(k);return JSON.stringify(o);}
  function mirrorNow(){clearTimeout(mt);mt=null;const s=sh();if(!s)return;const j=snapshot();Store.set(NKEY,j);s.store.put(NKEY,j);}
  const mirror=()=>{if(!mt)mt=setTimeout(mirrorNow,400);};
  // every write the game makes goes through Store, which reports it here
  function watchStorage(){Store.onChange(k=>{if(MIRROR(k))mirror();});}
  // #adStrip is the dark backing under the native banner (and the home-indicator strip below it)
  function setBanner(h){const r=document.documentElement;let el=document.getElementById('adStrip');
    if(!el){el=document.createElement('div');el.id='adStrip';el.setAttribute('aria-hidden','true');document.body.appendChild(el);}
    el.textContent=r.classList.contains('adsim')?'Banner ad (dev preview)':'';r.classList.toggle('adb',h>0);r.style.setProperty('--adH',h+'px');}
  const P={busy:()=>busy,native:()=>!!sh(),dev,
    testBuild:()=>globalThis.BAG_ADS!=='live'&&(P.dev()||(P.native()&&!live())),
    adsOn:()=>{const s=sh();return s?s.ads.available():dev();},
    iapOn:()=>{const s=sh();return s?s.iap.available():dev();},
    price(sku,usd){const s=sh(),p=s&&s.iap.price(sku);return p||'$'+usd.toFixed(2);},
    // in the app: the store has loaded this product (so a product not yet set up in App Store Connect is never offered)
    known(sku){const s=sh();return!s||!!s.iap.price(sku);},
    // asks the store for the products again (at launch, and whenever the shop opens with one still missing, at most every 15 s),
    // so a product Apple makes available while the app is open shows up without a relaunch
    loadProducts(){const s=sh();if(!s||!s.iap.available()||prodBusy||Date.now()-prodAt<15000)return;prodBusy=true;prodAt=Date.now();
      s.iap.getProducts(SHOP_SKUS()).then(()=>{prodErr='';},e=>{prodErr=String(e&&e.message||e||'error').slice(0,80);})
        .then(()=>{prodBusy=false;if(['gear','gems'].includes(UI().menu))render();});},
    // TestFlight builds only (never the App Store build): what the store has answered, to diagnose a missing product on a phone
    storeNote(){const s=sh();if(!s||live())return'';const n=SHOP_SKUS().filter(k=>s.iap.price(k)).length;
      return`Test build · store: ${prodBusy?'checking… · ':''}${n} of ${SHOP_SKUS().length} products loaded${SHOP_SKUS().filter(k=>!s.iap.price(k)).map(k=>' · missing '+k).join('')}${prodErr?' · '+prodErr:''}`;},
    banner(){const s=sh();if(s){if(noAds())s.ads.removeBanner();else s.ads.showBanner();return;}
      if(dev()){document.documentElement.classList.toggle('adsim',!noAds());setBanner(noAds()?0:50);}},
    boot(){if(booted)return booted;const s=sh();if(wt())return booted=Promise.resolve();if(!s){P.banner();return booted=Promise.resolve();}
      watchStorage();s.app.onState(on=>{if(!on){mirrorNow();P.notif.refreshSchedule();}else if(booted)syncPurchases();});
      return booted=s.store.hydrate(NKEY).then(j=>{if(!j)return;let o=null;try{o=JSON.parse(j);}catch(e){}if(!o)return;
          for(const k in o)if(MIRROR(k))Store.set(k,o[k]);S=newPlayer();bootSave();render();})
        .catch(()=>{}).then(()=>{
          s.configure({rewarded:live()?PLAT_IDS.rewarded:PLAT_IDS.testRewarded,banner:live()?PLAT_IDS.banner:PLAT_IDS.testBanner,
            rcKey:PLAT_IDS.rcKey,products:SHOP_SKUS(),nonConsumables:SHOP_OWNED,
            leaderboards:[PLAT_IDS.gcPro,PLAT_IDS.gcHof]});
          s.ads.onBanner(setBanner);P.banner();
          if(s.iap.available()){syncPurchases();s.iap.owned().then(ids=>{grantOwned(ids);if(['gear','gems'].includes(UI().menu))render();}).catch(()=>{});
            P.loadProducts();}
          if(typeof LB!=='undefined'&&LB.boot)LB.boot();
          mirror();}).finally(()=>s.ready());},
    async ad(){if(busy||!P.adsOn())return false;busy=true;try{const s=sh();if(!s)return await sim('Rewarded ad');
        hush(true);try{const r=await s.ads.showRewarded();if(r&&r.reason==='nofill')platToast('No ad available right now. Try again in a minute.');return!!(r&&r.rewarded);}finally{hush(false);}}
      catch(e){return false;}finally{busy=false;}},
    async buy(sku){if(busy||!P.iapOn())return false;busy=true;try{const s=sh();if(!s)return await sim('Buy '+sku);
        const r=await s.iap.purchase(sku);if(r&&!r.ok&&!r.cancelled)platToast('Purchase failed · '+String(r.error||'try again later').slice(0,80));if(r&&r.ok)lastTxs=Array.isArray(r.txs)?r.txs:null;return!!(r&&r.ok);}
      catch(e){return false;}finally{busy=false;}},
    // the store's list of one-time purchases ([{key,product}]), or null when it cannot be read right now
    lastTxs:()=>lastTxs,
    async txs(){const s=sh();if(!s||!s.iap.available()||typeof s.iap.transactions!=='function')return null;try{const l=await s.iap.transactions();return Array.isArray(l)?l:null;}catch(e){return null;}},
    async restore(){const s=sh();if(s)return s.iap.available()?await s.iap.restore():[];return dev()&&await sim('Restore purchases')?[SHOP_NOADS.sku]:[];},
    gcOn:()=>{const s=sh();return!!(s&&s.gc&&s.gc.available());},
    gcPlayer:()=>{const s=sh();if(s&&s.gc&&typeof s.gc.player==='function')return s.gc.player().catch(()=>null);return Promise.resolve(null);},
    gcBoard:d=>d==='hof'?PLAT_IDS.gcHof:PLAT_IDS.gcPro,
    gcSubmit:(d,sc)=>{const s=sh(),b=P.gcBoard(d);if(!s||!s.gc||!b)return Promise.resolve({ok:false});return s.gc.submitScore(b,sc).catch(()=>({ok:false}));},
    gcShow:d=>{const s=sh(),b=P.gcBoard(d);if(!s||!s.gc||!b)return Promise.resolve(false);return s.gc.showLeaderboard(b).catch(()=>false);},
    review(){const s=sh();if(s&&s.review&&typeof s.review.request==='function')return s.review.request().catch(()=>false);return Promise.resolve(false);},
    async share(opts){opts=opts||{};const s=sh();
      if(s&&typeof s.share==='function'){return s.share(opts).catch(()=>({shared:false}));}
      if(typeof navigator!=='undefined'&&typeof navigator.share==='function'){
        try{
          if(opts.imageBase64&&typeof File==='function'&&typeof atob==='function'){
            const raw=String(opts.imageBase64).replace(/^data:image\/[a-z+.-]+;base64,/i,'');
            const bin=atob(raw),bytes=new Uint8Array(bin.length);
            for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
            const file=new File([bytes],'build-a-goat.png',{type:'image/png'});
            if(typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})){
              await navigator.share({files:[file],title:opts.title||undefined,text:opts.text||undefined});
              return{shared:true};
            }
          }else if(opts.text||opts.url){
            await navigator.share({title:opts.title||undefined,text:opts.text||undefined,url:opts.url||undefined});
            return{shared:true};
          }
        }catch(e){
          if(e&&e.name==='AbortError')return{shared:false};
        }
      }
      return{shared:false,fallback:true};
    },
    notif:{
      available(){const s=sh();return!!(s&&s.notif&&s.notif.available());},
      pref(){return Store.get('bag_notif_pref')||'ask';},
      shouldPrompt(){
        if(wt())return false;
        if(!(P.notif.available()||P.dev()))return false;
        if(P.notif.pref()!=='ask')return false;
        const hasCareer=typeof hallList==='function'&&hallList().length>=1;
        const hasStreak=typeof streakInfo==='function'&&!!streakInfo().claimedToday;
        return hasCareer||hasStreak;
      },
      refreshSchedule(){
        if(P.notif.pref()!=='on')return Promise.resolve({ok:false});
        const s=sh();
        const st=typeof streakInfo==='function'?streakInfo():null;
        const nextDay=st?((st.cycleDay%7)+1):2;
        const rk=typeof isRankedUnlocked==='function'&&isRankedUnlocked();
        const body=rk
          ?`Day ${nextDay} chest & 5 Ranked Tickets are ready — keep your streak rolling!`
          :`Your Day ${nextDay} Daily Chest is waiting — keep your 7-Day Streak alive!`;
        if(s&&s.notif&&typeof s.notif.schedule==='function'){
          return s.notif.schedule({id:'bag_daily_nudge',title:'Build a GOAT',body,delaySec:22*3600}).catch(()=>({ok:false}));
        }
        return Promise.resolve({ok:P.dev(),dev:P.dev()});
      },
      async enable(){
        const s=sh();
        if(s&&s.notif&&typeof s.notif.request==='function'){
          const r=await s.notif.request().catch(()=>({granted:false,status:'denied'}));
          if(r&&r.granted){
            Store.set('bag_notif_pref','on');
            await P.notif.refreshSchedule();
            return{granted:true,status:r.status||'authorized',pref:'on'};
          }
          Store.set('bag_notif_pref','off');
          return{granted:false,status:(r&&r.status)||'denied',pref:'off'};
        }
        if(P.dev()){
          const ok=await sim('Enable daily streak & Ranked reminders?');
          Store.set('bag_notif_pref',ok?'on':'off');
          if(ok)await P.notif.refreshSchedule();
          return{granted:!!ok,status:ok?'authorized':'denied',pref:ok?'on':'off'};
        }
        Store.set('bag_notif_pref','off');
        return{granted:false,status:'unavailable',pref:'off'};
      },
      disable(){
        Store.set('bag_notif_pref','off');
        const s=sh();
        if(s&&s.notif&&typeof s.notif.cancel==='function')s.notif.cancel(['bag_daily_nudge']).catch(()=>{});
        return true;
      },
      dismiss(){return P.notif.disable();}
    }};
  return P;})();
// hoisted so menu code can ask before Plat's const is initialized (render() runs once before the PLATFORM section loads)
function storeOn(){try{return Plat.iapOn();}catch(e){return false;}}
// gems -> GTP: ~0.5-0.6 GTP per gem. A Pro career pays ~25-40 GTP, and a full set of perks (~635 GTP) takes multiple strong careers.
const GEM_TRADES=[[20,10],[50,28],[100,60]];
function tradeGems(i){const t=GEM_TRADES[i];if(!t||gems()<t[0])return;addGems(-t[0]);setGtp(gtpBank()+t[1]);UI().tradeMsg=`+${t[1]} GTP for ${t[0]} gems`;render();}
function gemTradeCard(){const n=gems(),u=UI();
  return`<div class="card"><div class="sh">${icon('gem')} <span class="grow">Trade gems for GTP</span><b class="gold">${n} gems</b></div><div class="sub">Short on GTP for a perk? Swap some gems. GTP is spent on perks for one player; gems buy permanent gear.</div>
  ${GEM_TRADES.map(([g,p],i)=>`<div class="row" style="margin-top:12px;flex-wrap:nowrap"><span class="bub">🪙</span><div class="grow"><b>+${p} GTP</b></div><button class="sm" aria-label="Trade ${g} gems for ${p} GTP" onclick="tradeGems(${i})" ${n<g?'disabled':''}>${g} gems</button></div>`).join('')}
  ${u.tradeMsg?`<div class="ev good" style="margin-top:10px">${esc(u.tradeMsg)}</div>`:''}${storeOn()?`<button class="ghost sm" style="margin-top:12px;width:100%" onclick="openMenu('gems')">${icon('gem')} Get more gems</button>`:''}</div>`;}
function platToast(msg){let t=document.querySelector('.platToast');if(!t){t=document.createElement('div');t.className='platToast';document.body.appendChild(t);}t.textContent=msg;clearTimeout(platToast.t);platToast.t=setTimeout(()=>t.remove(),3200);}
onSaveFail=()=>platToast('Could not save your progress. Your device may be out of storage.');
function grantNoAds(){Store.set('bag_noads','1');Plat.banner();}
function grantStarter(){Store.set('bag_starter','1');if(!noAds())grantNoAds();}
// the one-time purchases the store says this Apple ID owns
function grantOwned(ids){ids=Array.isArray(ids)?ids:[];if(ids.includes(SHOP_NOADS.sku)&&!noAds())grantNoAds();if(ids.includes(SHOP_STARTER.sku)&&!starterOwned())grantStarter();}
function pay(p){addGems(p.gems);if(p.gtp)setGtp(gtpBank()+p.gtp);if(p.starter)grantStarter();}
const payText=p=>p.starter?`+${p.gems} gems, +${p.gtp} GTP and Remove Ads`:`+${p.gems.toLocaleString()} gems`;
// Gem packs are paid out once per store transaction. bag_tx lists the transactions already settled; bag_txdue counts packs
// paid on the spot whose transaction had not reached the list yet. A pack that is approved after its purchase call returned
// (Ask to Buy, a bank approval, the app killed under the payment sheet) is in neither, so syncPurchases() pays it later.
// The first list ever seen only sets the baseline: nothing in it is paid, and neither is anything bought before it that turns up
// later. only=true settles the list without paying (restore).
// Returns what it paid now: [{gems,gtp,starter?}].
function settleTx(txs,paid,only){const due=Store.obj('bag_txdue'),got=[];let seen=Store.json('bag_tx'),mine=!paid;
  if(!Array.isArray(txs)){if(paid){due[paid]=(due[paid]||0)+1;Store.setJson('bag_txdue',due);}return got;}
  const first=!Array.isArray(seen);if(first)seen=[];
  // bag_txsince: when this install started keeping track. A purchase made before it that only now shows up (RevenueCat merging
  // an older install's account into this one at a purchase or restore) is recorded, not paid; 10 minutes of slack for the clock.
  let since=+Store.get('bag_txsince')||0;if(first||!since){since=Date.now();Store.set('bag_txsince',String(since));}
  for(const t of txs){if(!t||seen.includes(t.key))continue;seen.push(t.key);const p=payOf(t.product);if(!p)continue;
    if(!mine&&t.product===paid){mine=true;continue;}
    if(first||only)continue;
    if(t.at>0&&t.at<since-6e5)continue;
    if(due[t.product]>0){due[t.product]--;continue;}
    pay(p);got.push(p);}
  if(!mine)due[paid]=(due[paid]||0)+1;
  Store.setJson('bag_tx',seen.slice(-400));Store.setJson('bag_txdue',due);return got;}
function syncPurchases(){return Plat.txs().then(l=>{const got=settleTx(l);if(got.length){platToast(`Your purchase came through: ${got.map(payText).join(' · ')}`);render();}return got.reduce((n,p)=>n+p.gems,0);}).catch(()=>0);}
function shopBuy(sku){if(Plat.busy())return;UI().shopMsg='';const go=Plat.buy(sku);render();go.then(ok=>{if(ok){const p=payOf(sku);
    if(p){pay(p);settleTx(Plat.lastTxs(),sku);UI().shopMsg=p.starter?`New Player Special unlocked: ${payText(p)}. Thank you!`:`${payText(p)} added. Thank you!`;}
    else if(sku===SHOP_NOADS.sku){grantNoAds();UI().shopMsg='Banner ads removed. Thank you!';}}render();});}
function shopRestore(){if(Plat.busy())return;Plat.restore().then(ids=>{Plat.txs().then(l=>settleTx(l,null,true));grantOwned(ids);
    const had=[ids.includes(SHOP_STARTER.sku)&&'New Player Special',ids.includes(SHOP_NOADS.sku)&&'Remove Ads'].filter(Boolean);
    UI().shopMsg=had.length?had.join(' and ')+' restored.':'Nothing to restore on this Apple ID.';render();})
  .catch(e=>{UI().shopMsg=String(e&&e.message||e);render();});}
// the one-time bundle, above the gem packs until it is owned
function starterCard(b){const s=SHOP_STARTER;if(starterOwned()||!Plat.known(s.sku))return'';
  return`<div class="card deal"><div class="sh">${icon('gift')} <span class="grow">New Player Special</span><span class="pill gold">One time only</span></div>
  <div class="row" style="margin-top:10px;flex-wrap:nowrap"><div class="grow"><div class="dealis"><span>${icon('gem','ici')} ${s.gems} gems</span><span>🪙 ${s.gtp} GTP</span><span>${icon('ban','ici')} Remove Ads</span></div>
  <div class="sub">The best deal in the shop. One per Apple ID.</div></div><button class="sm" aria-label="Buy the New Player Special" onclick="shopBuy('${s.sku}')" ${b}>${Plat.price(s.sku,s.usd)}</button></div></div>`;}
// the gem shop, under Equipment: only in the iOS app (or ?dev=1)
function shopCard(){if(!Plat.iapOn())return'';const u=UI(),b=Plat.busy()?'disabled':'';
  if(SHOP_SKUS().some(k=>!Plat.known(k)))setTimeout(()=>Plat.loadProducts(),0);const note=Plat.storeNote();
  return`${starterCard(b)}<div class="card"><div class="sh">${icon('gem')} <span class="grow">Gem shop</span><b class="gold">${gems()} gems</b></div><div class="sub">Gems buy permanent Equipment, GTP swaps, and Prism Press (pushing cards to 100–104 OVR). 100 gems is one Gold item.</div>
  ${SHOP_PACKS.map(p=>`<div class="row" style="margin-top:12px;flex-wrap:nowrap"><span class="bub">${icon('sparkle')}</span><div class="grow"><b>${p.gems.toLocaleString()} gems</b>${p.tag?` <span class="gold">${p.tag}</span>`:''}</div><button class="sm" aria-label="Buy ${p.gems} gems" onclick="shopBuy('${p.sku}')" ${b}>${Plat.price(p.sku,p.usd)}</button></div>`).join('')}
  <div class="row" style="margin-top:12px;flex-wrap:nowrap"><span class="bub">${icon('ban')}</span><div class="grow"><b>Remove Ads</b><div class="sub">Permanently removes banner ads. Rewarded videos remain completely optional.</div></div>${noAds()?'<b class="gold">Owned</b>':`<button class="sm" aria-label="Buy Remove Ads" onclick="shopBuy('${SHOP_NOADS.sku}')" ${b}>${Plat.price(SHOP_NOADS.sku,SHOP_NOADS.usd)}</button>`}</div>
  ${u.shopMsg?`<div class="ev good" style="margin-top:10px">${esc(u.shopMsg)}</div>`:''}
  <button class="ghost sm" style="margin-top:12px;width:100%" onclick="shopRestore()" ${b}>Restore purchases</button>
  ${note?`<div class="sub" style="margin-top:10px;font-size:.72rem;word-break:break-word">${esc(note)}</div>`:''}</div>`;}
function dailySupplyDropCard(){
  if(!Plat.adsOn())return'';
  const can=typeof canClaimSupplyDrop==='function'?canClaimSupplyDrop():true;
  const adOk=typeof canWatchBonusAd==='function'?canWatchBonusAd('shop_supply_drop'):true;
  const busy=Plat.busy()?'disabled':'';
  return`<div class="card supply-drop"><div class="sh">${icon('gift')} <span class="grow">Daily Supply Drop</span><span class="pill gold">1×/day</span></div><div class="row" style="margin-top:10px;flex-wrap:nowrap"><div class="grow"><b>+5 Gems &amp; +5 GTP</b><div class="sub">Free daily boost for watching one short rewarded ad.</div></div>${can&&adOk?`<button class="sm" onclick="claimDailySupplyDrop()" ${busy}>Watch Ad</button>`:!can?'<span class="pill good">Claimed today</span>':'<span class="sub">Ad cap reached</span>'}</div></div>`;
}
function claimDailySupplyDrop(){
  if(Plat.busy()||!Plat.adsOn())return;
  if(typeof canClaimSupplyDrop==='function'&&!canClaimSupplyDrop())return;
  if(typeof canWatchBonusAd==='function'&&!canWatchBonusAd('shop_supply_drop'))return;
  const go=Plat.ad();
  render();
  go.then(ok=>{
    if(!ok){render();return;}
    addGems(5);
    setGtp(gtpBank()+5);
    if(typeof markSupplyDropClaimed==='function')markSupplyDropClaimed();
    if(typeof recordAdCompletion==='function')recordAdCompletion('shop_supply_drop');
    platToast('Daily Supply Drop claimed: +5 Gems & +5 GTP!');
    render();
  });
}
function rvTry(reason){
  if(Plat.busy()||globalThis.__witnessApi||globalThis.__io)return false;
  if((typeof REPLAY!=='undefined'&&REPLAY)||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF))return false;
  const last=+Store.get('bag_review_at')||0;
  if(last&&Date.now()-last<45*86400000)return false;
  Store.set('bag_review_at',String(Date.now()));
  setTimeout(()=>{Plat.review();},800);
  return true;
}
// end of a career: the gems card, with dual-choice Token or rewarded ad that doubles this career's gems and GTP (never Rookie or Daily Build)
function applyCareerDouble(method,run){run=run||S;if(!run||run.dbl||run.stage!=='end'||run.daily||run.diff==='rookie'||!run.gemsRun)return false;
  const g=run.gemsRun,t=run.gtpRun||0,lbl=method==='token'?'GOAT Token bonus':'Ad bonus';
  run.dbl=true;addGems(g);run.gemsRun=g*2;
  if(t){setGtp(gtpBank()+t);(run.gtpLog=run.gtpLog||[]).push([lbl,t]);run.gtpRun=t*2;}
  // still on the recap: remember the bonus was used. Already building the next player: say what arrived
  if(run===S)writeSnap();else platToast(`${lbl}: +${g} gems${t?` and +${t} GTP`:''}`);
  render();return true;}
function rewardCard(){if(!S.gemsRun)return'';
  const ok=typeof canUseBonus==='function'?canUseBonus('career_double'):(!S.dbl&&!S.daily&&S.diff!=='rookie'&&S.stage==='end');
  const hasTok=typeof canSpendToken==='function'&&canSpendToken(),hasAd=Plat.adsOn()&&(typeof canWatchBonusAd==='function'?canWatchBonusAd('career_double'):true);
  const can=ok&&(hasTok||hasAd),via=hasAd?'Token or Ad':'GOAT Token';
  return`<div class="card"><div class="sh">${icon('sparkle')} <span class="grow">+${S.gemsRun} gems${S.dbl?' <span class="gold">· doubled</span>':''}</span><b class="gold">${gems()} total</b></div><div class="sub">Spend them on permanent Equipment from the menu. Better careers pay more: ${[['Role Player'],['Solid Starter'],['All-Star'],['Hall of Famer'],['🐐 THE GOAT','THE GOAT']].map(([t,l])=>`${l||t} ${Math.round(GEM_TIER[t]*EARN)}`).join(' · ')}${S.diff==='goat'?' (×3 on GOAT)':S.diff==='hof'?' (×1.5 on Hall of Fame)':''}.</div>
  ${can?`<button class="wide" style="margin-top:12px" onclick="openBonusSheet('career_double')" ${Plat.busy()?'disabled':''}>${icon('sparkle','ici')}Double Rewards (${via}) · +${S.gemsRun*2} gems${S.gtpRun?` & +${S.gtpRun*2} GTP`:''}</button>`:''}</div>`;}
function doubleRewards(){if(S.dbl||Plat.busy()||S.stage!=='end')return;const run=S;const go=Plat.ad();render();
  go.then(ok=>{if(!ok||run.dbl){render();return;}if(typeof recordAdCompletion==='function')recordAdCompletion('career_double');applyCareerDouble('ad',run);});}
Plat.boot();
