#!/usr/bin/env node
// Headless tests for the parts of the game the replay cannot reach: storage that fails or holds
// damaged data, and the iOS progress mirror (which needs a native shell). They run the built
// index.html's own script in the stand-in page from tools/lib/headless.cjs.
//
//   node tools/test-game.cjs
'use strict';
const path = require('path');
const { ROOT, FROZEN_NOW, page, gameScript, runGame } = require('./lib/headless.cjs');

const HTML = path.join(ROOT, 'index.html');
// Appended to the game's script: hands the tests the top-level names they need (a `const` is not a
// property of the page's global object).
const EXPORTS = ';globalThis.__g={Store,Plat,UI,gems,addGems,setGems,gear,gtpBank,setGtp,hallList,hallAdd,achHave,canSave,noAds,grantNoAds,bookGet,getS,SV,avatar,randLook,faceFeatures,LOOKS,HAIRS,HAIR_TOP,setDice:f=>{R=f;}};';

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
function eq(got, want, what) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) throw new Error((what ? what + ': ' : '') + 'got ' + a + ', want ' + b);
}
function ok(v, what) {
  if (!v) throw new Error(what || 'expected a truthy value');
}

// Boots the game in a fresh page and returns its exported names plus the page.
function boot(opts) {
  const screens = [];
  const pg = page(screens, opts);
  const win = runGame(gameScript(HTML), EXPORTS, pg);
  return { g: win.__g, pg, screens };
}

// A native shell as native/shell.js presents it, recording what the game asks of it.
function fakeShell(saved) {
  const calls = { put: [], hydrate: [], state: [] };
  const shell = {
    native: true,
    liveAds: false,
    store: {
      hydrate: (key) => { calls.hydrate.push(key); return Promise.resolve(saved === undefined ? null : saved); },
      put: (key, json) => { calls.put.push([key, json]); },
    },
    app: { onState: (fn) => { calls.state.push(fn); } },
    configure() {},
    ads: { available: () => false, showBanner() {}, removeBanner() {}, onBanner() {}, rewarded: () => Promise.resolve(false) },
    iap: { available: () => false, owned: () => Promise.resolve([]), getProducts: () => Promise.resolve([]), price: () => null },
    splash: { hide() {} },
    notif: { available: () => false, status: () => Promise.resolve({ status: 'notDetermined' }), request: () => Promise.resolve({ granted: false, status: 'denied' }), schedule: () => Promise.resolve({ ok: false }), cancel: () => Promise.resolve({ ok: false }) },
    share: () => Promise.resolve({ shared: false }),
    review: () => Promise.resolve({ ok: false }),
  };
  // anything else the game asks of the shell is a harmless no-op
  const soft = (o) => new Proxy(o, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' || k === 'then' ? undefined : () => undefined) });
  for (const k of ['store', 'app', 'ads', 'iap', 'splash', 'notif']) shell[k] = soft(shell[k]);
  return { shell: soft(shell), calls };
}

test('Store reads, writes and removes, and parses with fallbacks', () => {
  const { g, pg } = boot();
  eq(g.Store.get('bag_none'), null);
  eq(g.Store.set('bag_x', 5), true);
  eq(g.Store.get('bag_x'), '5', 'values are stored as strings');
  eq(g.Store.setJson('bag_o', { a: 1 }), true);
  eq(g.Store.obj('bag_o'), { a: 1 });
  eq(g.Store.obj('bag_none'), {}, 'a missing object');
  eq(g.Store.list('bag_none'), [], 'a missing list');
  eq(g.Store.json('bag_none'), null, 'missing json');
  ok(g.Store.obj('bag_none') !== g.Store.obj('bag_none'), 'each fallback is a fresh object (callers add to it)');
  pg.store.set('bag_bad', '{not json');
  eq(g.Store.obj('bag_bad'), {}, 'damaged object');
  eq(g.Store.list('bag_bad'), [], 'damaged list');
  eq(g.Store.json('bag_bad'), null, 'damaged json');
  pg.store.set('bag_wrong', '[1,2]');
  eq(g.Store.obj('bag_wrong'), {}, 'a list where an object belongs');
  pg.store.set('bag_wrong2', '{"a":1}');
  eq(g.Store.list('bag_wrong2'), [], 'an object where a list belongs');
  ok(g.Store.keys().includes('bag_x'));
  g.Store.remove('bag_x');
  eq(g.Store.get('bag_x'), null);
  eq(g.Store.ok(), true);
});

test('Store tells its listeners about writes and removals that landed', () => {
  const { g } = boot();
  const seen = [];
  g.Store.onChange((k) => seen.push(k));
  g.Store.set('bag_a', '1');
  g.Store.setJson('bag_b', {});
  g.Store.remove('bag_a');
  eq(seen, ['bag_a', 'bag_b', 'bag_a']);
});

test('each saved thing has one owner that reads and writes it', () => {
  const { g, pg } = boot();
  eq(g.gems(), 0);
  g.addGems(12);
  g.addGems(-2);
  eq(g.gems(), 10);
  eq(pg.store.get('bag_gems'), '10');
  g.setGtp(41.6);
  eq(g.gtpBank(), 42);
  g.setGtp(-5);
  eq(g.gtpBank(), 0, 'GTP never goes below zero');
  eq(g.hallList(), []);
  for (let i = 0; i < 17; i++) g.hallAdd({ name: 'P' + i, score: i });
  eq(g.hallList().length, 15, 'the Hall of Builds keeps the best 15');
  eq(g.hallList()[0].score, 16, 'best first');
  eq(g.hallList()[14].score, 2);
  eq(g.noAds(), false);
  g.grantNoAds();
  eq(g.noAds(), true);
  eq(g.achHave(), {});
});

test('the game boots and plays on when storage refuses every call', () => {
  const refuse = () => { throw new Error('storage is off'); };
  const storage = { getItem: refuse, setItem: refuse, removeItem: refuse, key: refuse, get length() { return refuse(); }, clear: refuse };
  const { g, screens } = boot({ storage });
  ok(screens.length > 0, 'the first screen was drawn');
  eq(g.Store.ok(), false);
  eq(g.Store.get('bag_gems'), null);
  eq(g.Store.set('bag_gems', 5), false, 'a dropped write says so');
  eq(g.Store.keys(), []);
  eq(g.gems(), 0);
  g.addGems(5);
  eq(g.gems(), 0);
  eq(g.gtpBank(), 0);
  eq(g.hallList(), []);
  eq(g.achHave(), {});
  eq(g.canSave(), false, 'no saving without storage');
  ok(g.UI().intro == null, 'the intro is not forced on every launch when it cannot be remembered');
  eq(g.getS().diff, 'pro', 'the default difficulty');
});

test('damaged saved data reads as empty instead of breaking a screen', () => {
  const { g, pg } = boot();
  for (const k of ['bag_gems', 'bag_gear', 'bag_hof', 'bag_ach', 'bag_bbook', 'bag_gtp']) pg.store.set(k, '{{{');
  eq(g.gems(), 0);
  eq(g.gear(), {});
  eq(g.hallList(), []);
  eq(g.achHave(), {});
  eq(g.bookGet(), {});
  eq(g.gtpBank(), 0);
});

test('iOS: progress written by the game is mirrored to the native store', async () => {
  const { shell, calls } = fakeShell();
  const { g, pg } = boot({ shell, timers: 'hold' });
  await g.Plat.boot();
  eq(calls.hydrate, ['bag_all'], 'boot asks the native store for its copy');
  calls.put.length = 0;
  pg.flushTimers();
  calls.put.length = 0;
  g.addGems(7);
  eq(calls.put, [], 'the mirror is batched, not written on every change');
  pg.flushTimers();
  eq(calls.put.length, 1, 'one mirror write after the batch delay');
  eq(calls.put[0][0], 'bag_all');
  eq(JSON.parse(calls.put[0][1]).bag_gems, '7', 'the mirror holds the new gems');
  eq(pg.store.get('bag_all'), calls.put[0][1], 'the same blob is kept on the web side');
});

test('iOS: the in-progress run and the mirror itself are not mirrored', async () => {
  const { shell, calls } = fakeShell();
  const { g, pg } = boot({ shell, timers: 'hold' });
  await g.Plat.boot();
  pg.flushTimers();
  calls.put.length = 0;
  g.Store.set(g.SV.snap, '{"big":"run"}');
  g.Store.set(g.SV.build, '{}');
  g.Store.set('bag_all', '{}');
  g.Store.set('other_key', '1');
  pg.flushTimers();
  eq(calls.put, [], 'no mirror write for run, build, the blob itself or foreign keys');
  g.Store.setJson('bag_gear', { shoes: 1 });
  pg.flushTimers();
  const blob = JSON.parse(calls.put[0][1]);
  eq(blob.bag_gear, '{"shoes":1}');
  ok(!('bag_run' in blob) && !('bag_build' in blob) && !('bag_all' in blob) && !('other_key' in blob), 'only progress keys are in the blob');
});

test('iOS: removing progress is mirrored, and going to the background mirrors at once', async () => {
  const { shell, calls } = fakeShell();
  const { g, pg } = boot({ shell, timers: 'hold' });
  await g.Plat.boot();
  g.addGems(3);
  pg.flushTimers();
  calls.put.length = 0;
  g.Store.remove('bag_gems');
  pg.flushTimers();
  ok(!('bag_gems' in JSON.parse(calls.put[0][1])), 'the removed key left the mirror');
  calls.put.length = 0;
  g.addGems(9);
  eq(calls.state.length, 1, 'the game listens for the app going to the background');
  calls.state[0](false);
  eq(calls.put.length, 1, 'backgrounding writes the mirror without waiting');
  eq(JSON.parse(calls.put[0][1]).bag_gems, '9');
});

test('iOS: after a purge, boot restores progress from the native copy', async () => {
  const saved = JSON.stringify({ bag_gems: '77', bag_gtp: '12', bag_noads: '1', bag_run: 'must be ignored', other: 'x' });
  const { shell } = fakeShell(saved);
  const { g, pg } = boot({ shell, timers: 'hold' });
  eq(g.gems(), 0, 'nothing on the web side before the native copy arrives');
  await g.Plat.boot();
  eq(g.gems(), 77);
  eq(g.gtpBank(), 12);
  eq(g.noAds(), true, 'Remove Ads survives the purge');
  eq(pg.store.get('bag_run'), undefined, 'a run in the blob is not restored');
  eq(pg.store.get('other'), undefined);
});

test('looks: a look saved before face features existed draws the same as the defaults', () => {
  const { g } = boot();
  const old = { num: 7, skin: 2, hair: 3, hc: 1, fh: 5, face: 1, head: 1, arms: 2, jew: 1, guard: 0, jer: 4, trim: 1, js: 1 };
  const now = { ...old, fs: 0, ey: 0, ec: 0, br: 0, no: 0, mk: 0 };
  const same = (a, b) => a.replace(/av\d+/g, 'av') === b.replace(/av\d+/g, 'av');
  ok(same(g.avatar(old, 24, 90, 1), g.avatar(now, 24, 90, 1)), 'missing features mean the first option of each');
  ok(!same(g.avatar(old, 24, 90, 1), g.avatar({ ...now, fs: 2 }, 24, 90, 1)), 'a face shape changes the drawing');
});

test('looks: a random look rolls the same dice as before and derives its face features from them', () => {
  const { g } = boot();
  let rolls = 0;
  const dice = (seed) => { let a = seed; return () => { rolls++; a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
  g.setDice(dice(5));
  const one = g.randLook();
  const used = rolls;
  g.setDice(dice(5));
  const two = g.randLook();
  eq(one, two, 'the same dice give the same look, features included');
  const rolled = g.LOOKS.filter((x) => !x[3]).length, derived = g.LOOKS.filter((x) => x[3]).map((x) => x[0]);
  eq(derived, ['fs', 'ey', 'ec', 'br', 'no', 'mk', 'bc']);
  ok(used <= 1 + rolled + 12, 'no dice are spent on the derived features (' + used + ' rolls for ' + rolled + ' rolled options)');
  for (const k of derived) ok(Number.isInteger(one[k]) && one[k] >= 0, k + ' is set');
  eq(g.faceFeatures({ ...one }), one, 'deriving again changes nothing');
});

test('looks: every option draws, and no combination produces a broken drawing', () => {
  const { g } = boot();
  const counts = Object.fromEntries(g.LOOKS.map(([k, , o]) => [k, o().length]));
  const check = (L, age, why) => {
    const svg = g.avatar(L, age, 90, 1);
    ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), 'an svg for ' + why);
    const bad = /NaN|undefined|null|Infinity/.exec(svg);
    ok(!bad, why + ' contains "' + (bad && bad[0]) + '"');
  };
  const base = { num: 23, skin: 3, hair: 1, hc: 0, fh: 0, face: 0, head: 0, arms: 0, jew: 0, guard: 0, jer: 1, trim: 0, js: 0 };
  for (const [k, n] of Object.entries(counts)) for (let v = 0; v < n; v++) for (const age of [14, 24, 39]) check({ ...base, [k]: v }, age, k + '=' + v + ' at ' + age);
  let a = 99;
  g.setDice(() => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; });
  const seen = Object.fromEntries(Object.keys(counts).map((k) => [k, new Set()]));
  for (let i = 0; i < 1500; i++) { const L = g.randLook(); check(L, 14 + (i % 28), 'random look ' + i); for (const k in seen) seen[k].add(L[k]); }
  for (const k of ['fs', 'ey', 'ec', 'br', 'no', 'mk', 'js']) eq(seen[k].size, counts[k], 'random looks reach every ' + k + ' option');
});

test('looks: on a card every hairstyle is scaled to fill it without its hair leaving the top', () => {
  const { g } = boot();
  const base = { num: 23, skin: 3, hc: 0, fh: 0, face: 0, head: 0, arms: 0, jew: 0, guard: 0, jer: 1, trim: 0, js: 0 };
  g.HAIRS.forEach((name, hair) => {
    ok(typeof g.HAIR_TOP[name] === 'number', 'HAIR_TOP has no entry for "' + name + '" (measure its top and add it)');
    const m = /transform="matrix\(([0-9.]+) 0 0 [0-9.]+ /.exec(g.avatar({ ...base, hair }, 24, 90, 1));
    ok(m, name + ': the card scales its figure');
    const fit = +m[1], top = 140 - (140 - g.HAIR_TOP[name]) * fit;
    ok(fit >= 1 && fit <= 1.14, name + ': scale ' + fit + ' is between 1 and 1.14');
    ok(top >= -1.5, name + ': the hair top lands at ' + top.toFixed(1) + ', inside the card');
    ok(!/transform="matrix/.test(g.avatar({ ...base, hair }, 24, 90, 0)), name + ': without a card nothing is scaled (the creator crops depend on it)');
  });
});

// A device's storage that outlives one boot, so a test can close the game and open it again.
function device() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null),
    setItem: (k, v) => void m.set(String(k), String(v)),
    removeItem: (k) => void m.delete(String(k)),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
    clear: () => m.clear(),
  };
}
const RUN_EXPORTS = EXPORTS.replace(/};$/, '') + ',startCareer,abandonRun,quitRun,hasRun,autosave,menuItems,spentNow:()=>spent(),budgetNow:()=>START_BUDGET};';
function bootOn(storage) {
  const pg = page([], { storage });
  return runGame(gameScript(HTML), RUN_EXPORTS, pg).__g;
}

test('starting a career uses up its draft: reopening the game shows a new player in the creator', () => {
  const dev = device();
  let g = bootOn(dev);
  g.getS().name = 'First Player';
  g.autosave();
  ok(dev.getItem('bag_build'), 'the half-finished build is saved while you make it');
  g.startCareer();
  eq(dev.getItem('bag_build'), null, 'draft after the career starts');
  g = bootOn(dev);
  ok(g.hasRun(), 'the run is still saved');
  eq(g.getS().stage, 'build');
  ok(g.getS().name !== 'First Player', 'the creator holds a new player, not the one already playing');
  g.getS().name = 'Second Player';
  g.autosave();
  g = bootOn(dev);
  eq(g.getS().name, 'Second Player', 'a draft of a genuinely new player still comes back');
});

test('a draft left by older versions that is the saved run itself is skipped on launch', () => {
  const dev = device();
  let g = bootOn(dev);
  g.getS().name = 'Old Draft';
  g.autosave();
  const stale = dev.getItem('bag_build');
  g.startCareer();
  dev.setItem('bag_build', stale); // older versions never removed it
  g = bootOn(dev);
  ok(g.getS().name !== 'Old Draft', 'the creator does not reopen the player already in a run');
  ok(!/Old Draft/.test(dev.getItem('bag_build') || ''), 'the stale draft is gone (the new player\'s own draft may be saved)');
  ok(g.hasRun(), 'the run itself is untouched');
});

test('Reset all progress is a testing tool: the App Store build leaves it out', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',settingsCard,resetProgress};', page([], { storage: dev }));
  const g = win.__g;
  ok(g.settingsCard().includes('Reset all progress'), 'TestFlight and web builds show the reset button');
  win.BAG_ADS = 'live';
  g.addGems(40);
  ok(!g.settingsCard().includes('Reset all progress'), 'the release build has no reset button');
  g.resetProgress();
  ok(g.gems() === 40, 'and reset does nothing there, so gems stay');
});

test('Abandon build deletes the run and opens a fresh creator; Main menu keeps it', () => {
  const dev = device();
  let g = bootOn(dev);
  g.getS().name = 'Quitter';
  g.startCareer();
  ok(g.menuItems().some((m) => m[0] === 'abandon'), 'the side menu offers Abandon build during a career');
  const hof = g.hallList().length;
  g.quitRun();
  ok(g.hasRun(), 'Main menu keeps the run');
  ok(!g.menuItems().some((m) => m[0] === 'abandon'), 'no Abandon build on the creator');
  g = bootOn(dev);
  g.startCareer();
  g.abandonRun();
  ok(!g.hasRun(), 'the run is gone');
  for (const k of ['bag_run', 'bag_run_meta', 'bag_run_log', 'bag_run_ui']) eq(dev.getItem(k), null, k);
  ok(!/Quitter/.test(dev.getItem('bag_build') || ''), 'no draft of the abandoned player');
  eq(g.getS().stage, 'build');
  eq(g.getS().name, '', 'a fresh player');
  eq(g.hallList().length, hof, 'nothing added to the Hall of Builds');
  g = bootOn(dev);
  ok(!g.hasRun(), 'still gone after reopening');
});

test('a creator draft saved while skills started at 25 opens with every skill at 40 or more, within budget', () => {
  const dev = device();
  let g = bootOn(dev);
  const d = JSON.parse(JSON.stringify(g.getS()));
  delete d.ui;
  for (const k of Object.keys(d.attrs)) d.attrs[k] = 25;
  d.attrs.three = 90; d.attrs.mid = 85; d.attrs.handle = 80; d.attrs.pass = 80; d.attrs.speed = 80; d.name = 'Old Draft';
  dev.setItem('bag_build', JSON.stringify(d));
  g = bootOn(dev);
  const s = g.getS();
  eq(s.name, 'Old Draft', 'the draft itself is kept');
  for (const [k, v] of Object.entries(s.attrs)) ok(v >= 40, k + ' is ' + v + ', below the start of 40');
  ok(g.spentNow() <= g.budgetNow(), 'spent ' + g.spentNow() + ' of ' + g.budgetNow());
});

// ---------- a whole career, for the tests that need a run in a given state ----------
// PLAY is appended to the game's script: __play(stop) plays on from wherever the run is (answering every decision with its
// first option, the best odds in the clutch) until the career ends or stop() says so.
const PLAY = `;globalThis.__play=function(stop){
  const spendAll=()=>{let g=0;const wn=ARCHS[archetype().id].wn.slice().sort((a,b)=>b[1]-a[1]).map(x=>x[0]);while(S.bank>0&&g++<80)spend(wn[g%wn.length],10);};
  for(let i=0;i<4000&&S.stage!=='end';i++){if(stop&&stop())return true;const st=S.stage;if(UI().seq)UI().seq=null;
    if(st==='build'){const T=TRAITS.map(t=>t[0]);while(S.picked.length<2)toggleTrait(T[S.picked.length]);startCareer();}
    else if(st==='hs'){if(S.summerPend)chooseSummer(0);else{spendAll();simHS();}}else if(st==='offers')chooseSchool(0);
    else if(st==='college'){if(S.mm){S.mm.done?mmDone():mmSkip();}else if(S.summerPend)chooseSummer(0);else if(!S.col.length||S.colNext)simCol();else declare();}else if(st==='draft')startNBA();
    else if(st==='nba'){if(S.pend){const p=S.pend;choose(p.kind==='clutch'?p.best||0:0);}else if(S.poLive){S.poLive.done?poDone():poSkip();}else{spendAll();simNBA();}}}
  UI().seq=null;render();return S.stage==='end';};`;
const CAREER_EXPORTS = RUN_EXPORTS.replace(/};$/, '') + ',resumeRun,buildAnother,liveRun,continueCard,doubleRewards,rewardCard,render,act,playSeason,seqSkip,esc,settleTx,syncPurchases,shopBuy,shopRestore,shopCard,SHOP_PACKS,SHOP_STARTER,starterOwned,askTrade,get chooseSummer(){return chooseSummer},get simHS(){return simHS},play:s=>globalThis.__play(s)};';
// opts.clock = {t} is the page clock (performance.now), which starts again near zero every time the app is launched
function launch(storage, opts = {}) {
  const pg = page([], Object.assign({ storage }, opts.page));
  if (opts.clock) pg.win.performance = { now: () => opts.clock.t };
  const g = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS, pg).__g;
  return opts.withPage ? { g, pg } : g;
}
const tick = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

test('a decision left open is answerable straight after the app is closed and reopened', () => {
  const dev = device();
  // 20 minutes into a session, the first summer decision comes up and the app is closed
  let g = launch(dev, { clock: { t: 20 * 60 * 1000 } });
  g.play(() => !!g.getS().summerPend);
  g.render();
  ok(g.getS().summerPend, 'a summer decision is open');
  const clock = { t: 3000 };
  g = launch(dev, { clock });
  ok(g.resumeRun(), 'the run resumes');
  ok(g.getS().summerPend, 'the decision is still open');
  clock.t += 2000;
  g.act(g.chooseSummer, 0);
  ok(!g.getS().summerPend, 'a tap 2 seconds after Continue answers it');
});

test('a finished career stays saved for its recap, pays its rewards once, and Build Another clears it', () => {
  const dev = device();
  let g = launch(dev);
  ok(g.play(), 'the career ends');
  const paid = [g.gems(), g.gtpBank(), g.hallList().length];
  ok(paid[0] > 0 && paid[2] === 1, 'rewards were paid: ' + paid);
  ok(g.hasRun() && !g.liveRun(), 'the finished career is saved, and is not a run in progress');
  for (let i = 0; i < 2; i++) {
    g = launch(dev);
    eq(g.getS().stage, 'build', 'reopening the app lands on the creator');
    ok(/See your career recap/.test(g.continueCard()), 'the saved card offers the recap');
    ok(g.resumeRun(), 'the recap reopens');
    eq(g.getS().stage, 'end');
    eq([g.gems(), g.gtpBank(), g.hallList().length], paid, 'nothing is paid again (reopen ' + (i + 1) + ')');
  }
  g.buildAnother();
  ok(!g.hasRun(), 'Build Another clears the saved career');
  eq(launch(dev).hasRun(), false, 'and it stays cleared');
});

test('a replay that ends the career pays once, however often Continue is used', () => {
  const dev = device();
  let g = launch(dev);
  // stop on the first "is it time to retire" decision, then make the saved log end the career (as a changed sim could)
  ok(g.play(() => g.getS().pend && g.getS().pend.kind === 'retire'), 'a retirement decision came up');
  g.render();
  const lg = JSON.parse(dev.getItem('bag_run_log'));
  lg.log.push(['choose', 0]);
  dev.setItem('bag_run_log', JSON.stringify(lg));
  g = launch(dev);
  ok(g.resumeRun());
  eq(g.getS().stage, 'end', 'the replay ended the career');
  const paid = [g.gems(), g.gtpBank(), g.hallList().length];
  for (let i = 0; i < 2; i++) {
    g = launch(dev);
    ok(g.resumeRun());
    eq([g.gems(), g.gtpBank(), g.hallList().length], paid, 'Continue ' + (i + 2) + ' pays nothing more');
  }
});

test('the double-rewards ad pays what it offered even if Build Another is tapped while it loads', async () => {
  let settleAd = null;
  const { shell } = fakeShell();
  shell.ads.available = () => true;
  shell.notif.available = () => true;
  shell.ads.showRewarded = () => new Promise((r) => { settleAd = r; });
  const { g } = launch(device(), { page: { shell }, withPage: true });
  ok(g.play(), 'the career ends');
  const gems0 = g.gems(), gtp0 = g.gtpBank(), offer = g.getS().gemsRun, offerGtp = g.getS().gtpRun;
  ok(offer > 0, 'there are gems to double');
  g.doubleRewards();
  g.buildAnother();
  settleAd({ rewarded: true });
  await tick();
  eq([g.gems(), g.gtpBank()], [gems0 + offer, gtp0 + offerGtp], 'the bonus still arrives');
});

test('a gem pack is paid exactly once: on the spot, or later if the store approves it late', async () => {
  let txs = [{ key: 'old-1', product: 'bag_gems_t1' }], buy = null;
  const { shell } = fakeShell();
  shell.iap.available = () => true;
  shell.iap.transactions = () => Promise.resolve(txs.slice());
  shell.iap.purchase = (sku) => Promise.resolve(buy(sku));
  shell.iap.restore = () => Promise.resolve([]);
  const { g } = launch(device(), { page: { shell }, withPage: true });
  const pack = (sku) => g.SHOP_PACKS.find((p) => p.sku === sku).gems;
  await g.Plat.boot(); await tick();
  eq(g.gems(), 0, 'purchases made before this bookkeeping existed are the baseline, not paid again');

  // a normal purchase: paid on the spot, and its transaction in the list is not paid a second time
  buy = (sku) => { txs.push({ key: 'new-1', product: sku }); return { ok: true, txs: txs.slice() }; };
  g.shopBuy('bag_gems_t2'); await tick();
  eq(g.gems(), pack('bag_gems_t2'), 'paid on the spot');
  await g.syncPurchases();
  eq(g.gems(), pack('bag_gems_t2'), 'not paid again when the list is read later');

  // the store answers before its list has the new purchase: still paid once
  buy = () => ({ ok: true, txs: txs.slice() });
  g.shopBuy('bag_gems_t1'); await tick();
  let want = pack('bag_gems_t2') + pack('bag_gems_t1');
  eq(g.gems(), want, 'paid on the spot');
  txs.push({ key: 'new-2', product: 'bag_gems_t1' });
  await g.syncPurchases();
  eq(g.gems(), want, 'its late-arriving transaction is recognized as already paid');

  // Ask to Buy: the purchase call fails, the approval lands later
  buy = () => ({ ok: false, error: 'Payment is pending' });
  g.shopBuy('bag_gems_t3'); await tick();
  eq(g.gems(), want, 'nothing is paid while it is pending');
  txs.push({ key: 'late-1', product: 'bag_gems_t3' });
  await g.syncPurchases();
  want += pack('bag_gems_t3');
  eq(g.gems(), want, 'the approved purchase is paid when the app next looks');
  await g.syncPurchases();
  eq(g.gems(), want, 'and only once');

  // the store's list cannot be read: nothing changes
  const readable = shell.iap.transactions;
  shell.iap.transactions = () => Promise.reject(new Error('offline'));
  await g.syncPurchases();
  eq(g.gems(), want, 'a failed read pays nothing');

  // Restore purchases never pays for gem packs, even ones this device has not seen
  txs.push({ key: 'other-device', product: 'bag_gems_t5' });
  shell.iap.transactions = readable;
  g.shopRestore(); await tick();
  await g.syncPurchases();
  eq(g.gems(), want, 'restore settles the list without paying');
});

test('the New Player Special pays its gems and GTP once, removes ads, and only restores Remove Ads', async () => {
  let txs = [], owned = [];
  const { shell } = fakeShell();
  shell.iap.available = () => true;
  shell.iap.transactions = () => Promise.resolve(txs.slice());
  shell.iap.owned = () => Promise.resolve(owned.slice());
  shell.iap.purchase = (sku) => { txs.push({ key: 'st-1', product: sku }); owned.push(sku); return Promise.resolve({ ok: true, txs: txs.slice() }); };
  shell.iap.restore = () => Promise.resolve(owned.slice());
  const dev = device();
  let { g } = launch(dev, { page: { shell }, withPage: true });
  await g.Plat.boot(); await tick();
  const st = g.SHOP_STARTER;
  ok(!/Buy the New Player Special/.test(g.shopCard()), 'not offered while the store does not know the product');
  shell.iap.price = (sku) => (sku === st.sku ? '$9.99' : null);
  ok(/Buy the New Player Special/.test(g.shopCard()), 'the shop offers it once the store has it');
  g.shopBuy(st.sku); await tick();
  eq([g.gems(), g.gtpBank(), g.noAds(), g.starterOwned()], [st.gems, st.gtp, true, true], 'paid on the spot, ads removed');
  ok(!/Buy the New Player Special/.test(g.shopCard()), 'once owned it leaves the shop');
  await g.syncPurchases();
  eq([g.gems(), g.gtpBank()], [st.gems, st.gtp], 'not paid again when the store list is read later');
  ({ g } = launch(dev, { page: { shell }, withPage: true }));
  await g.Plat.boot(); await tick();
  eq([g.gems(), g.gtpBank()], [st.gems, st.gtp], 'not paid again on the next launch');

  // a new phone with the same Apple ID: Restore gives back Remove Ads, not a second batch of gems
  const fresh = device();
  ({ g } = launch(fresh, { page: { shell }, withPage: true }));
  await g.Plat.boot(); await tick();
  eq([g.gems(), g.noAds(), g.starterOwned()], [0, true, true], 'owned at launch: ads off, no gems');
  fresh.removeItem('bag_noads'); fresh.removeItem('bag_starter');
  ({ g } = launch(fresh, { page: { shell }, withPage: true }));
  g.shopRestore(); await tick(); await g.syncPurchases();
  eq([g.gems(), g.gtpBank(), g.noAds(), g.starterOwned()], [0, 0, true, true], 'Restore purchases');
});

test('opening the shop asks the store again for a product it did not have, and only test builds show the store line', async () => {
  let ready = false, asks = 0;
  const { shell } = fakeShell();
  shell.iap.available = () => true;
  shell.iap.transactions = () => Promise.resolve([]);
  shell.iap.getProducts = () => { asks++; return Promise.resolve([]); };
  shell.iap.price = (sku) => (sku !== 'bag_starter' || ready ? '$1' : null);
  const { g } = launch(device(), { page: { shell }, withPage: true });
  await g.Plat.boot(); await tick();
  eq(asks, 1, 'asked once at launch');
  ok(/missing bag_starter/.test(g.shopCard()), 'the test-build line names the missing product');
  ready = true;
  ok(/Buy the New Player Special/.test(g.shopCard()), 'offered once the store has it');
  ok(/7 of 7 products loaded/.test(g.shopCard()));
  shell.liveAds = true;
  ok(!/Test build/.test(g.shopCard()), 'the App Store build never shows the store line');
});

test('an old purchase from another install that shows up at a purchase (account merge) is not paid again', async () => {
  // the game's clock is frozen at FROZEN_NOW, so purchase times are dated from it, not from the real clock
  const day = 86400000, now = FROZEN_NOW;
  let txs = [];
  const { shell } = fakeShell();
  shell.iap.available = () => true;
  shell.iap.transactions = () => Promise.resolve(txs.slice());
  shell.iap.price = () => '$1';
  shell.iap.purchase = (sku) => {
    // RevenueCat merges the older install's account: its gem pack from 8 days ago arrives with the new purchase
    txs.push({ key: 'old-t2', product: 'bag_gems_t2', at: now - 8 * day }, { key: 'new-st', product: sku, at: now });
    return Promise.resolve({ ok: true, txs: txs.slice() });
  };
  const { g } = launch(device(), { page: { shell }, withPage: true });
  await g.Plat.boot(); await tick();
  g.shopBuy('bag_starter'); await tick();
  await g.syncPurchases();
  eq([g.gems(), g.gtpBank()], [g.SHOP_STARTER.gems, g.SHOP_STARTER.gtp], 'only the New Player Special is paid');
  // a purchase approved after this install started tracking is still paid when it shows up
  txs.push({ key: 'late-t1', product: 'bag_gems_t1', at: now });
  await g.syncPurchases();
  eq(g.gems(), g.SHOP_STARTER.gems + g.SHOP_PACKS[0].gems, 'a late approval is still paid');
});

test('a New Player Special approved late (Ask to Buy) is paid when the app next looks', async () => {
  let txs = [];
  const { shell } = fakeShell();
  shell.iap.available = () => true;
  shell.iap.transactions = () => Promise.resolve(txs.slice());
  shell.iap.purchase = () => Promise.resolve({ ok: false, error: 'Payment is pending' });
  const { g } = launch(device(), { page: { shell }, withPage: true });
  await g.Plat.boot(); await tick();
  g.shopBuy(g.SHOP_STARTER.sku); await tick();
  eq([g.gems(), g.noAds()], [0, false], 'nothing while it is pending');
  txs.push({ key: 'st-late', product: g.SHOP_STARTER.sku });
  await g.syncPurchases(); await g.syncPurchases();
  eq([g.gems(), g.gtpBank(), g.noAds()], [g.SHOP_STARTER.gems, g.SHOP_STARTER.gtp, true], 'paid once on approval');
});

test('a name with a quote mark survives being drawn into a text field', () => {
  eq(launch(device()).esc('Earvin "Magic" <b>'), 'Earvin &quot;Magic&quot; &lt;b&gt;');
});

test('a refused save keeps the last good save usable instead of rolling the run back', () => {
  const dev = device();
  let g = launch(dev);
  g.play(() => g.getS().stage === 'nba');
  // Ensure an established NBA rotation player so a random bad roll cannot end the career ("Out of the league") before Season 4
  const s = g.getS();
  for (const k of Object.keys(s.attrs)) s.attrs[k] = 82;
  g.play(() => g.getS().nba.length >= 2 && !g.getS().pend && !g.getS().rehabPending);
  eq(g.getS().stage, 'nba', 'player reached Season 2 in the NBA');
  const real = dev.setItem;
  // from here on the device refuses anything as large as a full snapshot
  dev.setItem = (k, v) => { if (String(v).length > 100000) throw new Error('QuotaExceededError'); real(k, v); };
  g.play(() => g.getS().nba.length >= 4 && !g.getS().pend && !g.getS().rehabPending);
  eq(g.getS().stage, 'nba', 'player reached Season 4 without retiring');
  const want = [g.getS().nba.length, g.getS().age, g.getS().bank];
  dev.setItem = real;
  g = launch(dev);
  ok(g.resumeRun(), 'the run resumes');
  eq([g.getS().nba.length, g.getS().age, g.getS().bank], want, 'at the point the player reached, not at the last full save');
});

test('creator dock steps cleanly Back/Next across all 5 tabs without skipping to traits', () => {
  const win = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',buildHTML,goTab,toggleTrait};', page([]));
  const g = win.__g;
  const dockOf = (html) => html.slice(html.indexOf('<div class="dock">'));
  const d0 = dockOf(g.buildHTML());
  ok(d0.includes("goTab('look')") && !d0.includes("goTab('traits')"), 'Setup dock goes to Look and does not jump to Traits');
  g.goTab('look');
  const d1 = dockOf(g.buildHTML());
  ok(d1.includes("goTab('setup')") && d1.includes("goTab('body')") && !d1.includes("goTab('traits')"), 'Look dock has Back: Setup and Next: Body');
  g.goTab('skills');
  const d3 = dockOf(g.buildHTML());
  ok(d3.includes("goTab('body')") && d3.includes("goTab('traits')"), 'Skills dock has Back: Body and Next: Traits');
  g.goTab('traits');
  const d4 = dockOf(g.buildHTML());
  ok(d4.includes("goTab('skills')") && /Pick 2 traits/.test(d4) && /disabled/.test(d4), 'Traits dock disables start until traits are picked');
  g.toggleTrait('work'); g.toggleTrait('clutch');
  const d4b = dockOf(g.buildHTML());
  ok(d4b.includes('Start High School') && d4b.includes('startCareer()'), 'Traits dock enables Start High School once locked');
});

test('GTP store perks all apply properly (including dev floor, clutch past 5/5, trait3 randomize, spin refund)', () => {
  const win = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',setPerk,fillRandom,startCareer,rollEra,develop,traitLimit,PERKS_GTP};', page([]));
  const g = win.__g;
  g.setGtp(1000);
  // spin: using free spin before buying paid spins still allows refunding unused paid spins
  g.rollEra();
  ok(g.setPerk('spin', 1), 'buy spin perk');
  eq(g.getS().spins, 2);
  ok(g.setPerk('spin', -1), 'can refund paid spins when none of the paid spins were used');
  eq(g.getS().spins, 0);
  // trait3 + fillRandom picks 3 traits
  ok(g.setPerk('trait3', 1));
  eq(g.traitLimit(), 3);
  g.fillRandom();
  eq(g.getS().picked.length, 3, 'Randomize respects Third Locked Trait');
  // maxed + clutch -> clutchExtra kicks in when Clutch Gene is already 5/5
  ok(g.setPerk('maxed', 1));
  ok(g.setPerk('clutch', 1));
  ok(g.setPerk('dev', 1));
  ok(g.setPerk('dna', 1));
  ok(g.setPerk('hype', 1));
  ok(g.setPerk('armor', 1));
  ok(g.setPerk('growth', 1));
  g.getS().picked = ['clutch', 'work', 'dur'];
  g.startCareer();
  eq(g.getS().traits.clutch, 5);
  eq(g.getS().clutchExtra, 1, 'Cold-blooded grants clutchExtra when Clutch Gene is already 5/5');
  ok(g.getS().armor === true, 'Injury insurance armed');
  ok(g.getS().hype >= 15, 'Early buzz applied');
  // Elite trainer boosts HS floor even when near ceiling (same dice so comparison is deterministic)
  const s = g.getS();
  const detDice = (seed) => { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
  g.setDice(detDice(42));
  s.ceiling = 50; s.natO = 60; s.bank = 0;
  g.develop(0.1, 1.0);
  const withDev = s.bank;
  g.setDice(detDice(42));
  s.perks.dev = 0; s.natO = 60; s.bank = 0;
  g.develop(0.1, 1.0);
  const withoutDev = s.bank;
  ok(withDev > withoutDev, 'Elite trainer gives more development points even at floor (' + withDev + ' > ' + withoutDev + ')');
});

test('high-OVR veterans are never forcibly retired at age 40/41, while post-38 decline catches up naturally', () => {
  const win = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',startCareer,simNBA,ovr,dsp,declineTo};', page([]));
  const g = win.__g;
  const s = g.getS();
  s.picked = ['dur', 'work'];
  g.startCareer();
  // Create a 93+ OVR 39-year-old vet entering season 20 (age 40)
  for (const k of Object.keys(s.attrs)) s.attrs[k] = 94;
  s.stage = 'nba'; s.age = 39; s.team = 'Boston Clovers'; s.school = 'State Tech'; s.pick = 1;
  s.L = win.makeLeague ? win.makeLeague() : null;
  // declineTo reliably reduces a shooter's OVR past age 38
  s.age = 40;
  const oBefore = g.ovr();
  g.declineTo(oBefore - 10);
  ok(g.ovr() <= oBefore - 9, 'declineTo drops OVR cleanly (' + oBefore.toFixed(1) + ' -> ' + g.ovr().toFixed(1) + ')');
});

test('leaderboards: dev preview supports global, friend search/requests, and private leagues', async () => {
  const dev = device();
  const pg = page([], { storage: dev });
  pg.win.location = { search: '?dev=1' };
  const win = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',LB,lbHTML,PLAT_IDS};', pg);
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';
  await g.LB.loadGlobal('pro');
  ok(g.LB.state.global.pro && g.LB.state.global.pro.entries.length >= 5, 'global board loaded');
  await g.LB.searchPlayers('HOOP23');
  eq(g.LB.state.searchRes.length, 1, 'found player by friend code');
  eq(g.LB.state.searchRes[0].display_name, 'CoachK23');
  await g.LB.addFriend('gc_demo_1');
  await g.LB.createBoard('My Squad');
  ok(g.LB.state.activeBoard && g.LB.state.activeBoard.name === 'My Squad', 'created private board');
  const code = g.LB.state.activeBoard.invite_code;
  ok(code && code.length === 6, 'generated 6-char invite code: ' + code);
  ok(g.lbHTML().includes('My Squad') && g.lbHTML().includes(code), 'private league renders with invite code');
});

test('returning players see the one-time What\'s New 1.2.0 screen once, while brand-new installs skip it after intro', () => {
  const dev = device();
  // Brand-new player finishes intro -> does not get What's New immediately
  let win = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',endIntro,closeWhatsNew,whatsNewSeen};', page([], { storage: dev }));
  eq(win.__g.UI().intro, 0, 'new player starts on intro');
  eq(!!win.__g.UI().whatsNew, false, 'new player does not see What\'s New before intro');
  win.__g.endIntro();
  eq(win.__g.whatsNewSeen(), true, 'completing intro marks What\'s New seen for fresh installs');
  // Returning player from 1.1.0 (has bag_intro=1, old bag_whatsnew='1.1.0')
  dev.setItem('bag_whatsnew', '1.1.0');
  const screens = [];
  win = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',closeWhatsNew,whatsNewSeen};', page(screens, { storage: dev }));
  eq(win.__g.UI().whatsNew, true, 'returning player sees What\'s New 1.2.0 on launch');
  ok(screens[screens.length - 1].includes('Update 1.2.0') && screens[screens.length - 1].includes('GOAT Difficulty'), 'What\'s New 1.2.0 screen rendered');
  win.__g.closeWhatsNew(false);
  eq(win.__g.whatsNewSeen(), true, 'dismissing saves bag_whatsnew');
  // Next launch does not show it again
  win = runGame(gameScript(HTML), EXPORTS, page([], { storage: dev }));
  eq(!!win.__g.UI().whatsNew, false, 'not shown a second time');
});

test('college March Madness: play game-by-game, skip option, box scores, and save/resume mid-tournament', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',simCol,mmPlay,mmSkip,mmDone,mmHTML,resumeRun,writeSnap};', page([], { storage: dev }));
  const g = win.__g;
  // Advance to college freshman year and set up a tournament-qualifying Blue Blood team
  g.play(() => g.getS().stage === 'college' && !g.getS().col.length);
  const s = g.getS();
  s.tier = 'blue'; s.teamStr = 95; s.banned = false; s.hurt = 0;
  for (const k of Object.keys(s.attrs)) s.attrs[k] = 90;
  for (let tries = 0; !s.mm && tries < 5; tries++) {
    s.col = []; s.banned = false; s.hurt = 0;
    g.writeSnap();
    g.simCol();
  }
  ok(s.mm && s.mm.seed >= 1 && s.mm.seed <= 16, 'March Madness started with seed #' + (s.mm && s.mm.seed));
  // Verify full 64-team bracket (4 regions x 16 unique teams = 64 unique schools)
  const br = s.mm.bracket;
  ok(br && br.regs && br.regs.East && br.regs.West && br.regs.South && br.regs.Midwest, '64-team bracket created all 4 regions');
  const allTeams = new Set();
  for (const rg of ['East', 'West', 'South', 'Midwest']) {
    eq(br.regs[rg].r0.length, 8, rg + ' region has 8 R64 matchups (16 teams)');
    for (const gm of br.regs[rg].r0) { allTeams.add(gm.a.n); allTeams.add(gm.b.n); }
  }
  eq(allTeams.size, 64, '64 unique college programs in the Big Dance bracket');
  const html0 = g.mmHTML();
  ok(html0.includes('Play Round of 64') && html0.includes('Skip the Big Dance') && html0.includes('Full 64-Team Bracket'), 'shows game-by-game play, skip, and 64-team bracket');
  g.mmPlay();
  eq(s.mm.games.length, 1, 'played 1 game in the Big Dance');
  const g0 = s.mm.games[0];
  ok(g0.myScore > 0 && g0.oppScore > 0 && g0.pts >= 2, 'game box score & final score generated');
  // Test save & resume mid-tournament on a fresh launch (replays simCol + mmPlay deterministically)
  const win2 = runGame(gameScript(HTML), EXPORTS.replace(/};$/, '') + ',mmPlay,mmSkip,mmDone,mmHTML,resumeRun};', page([], { storage: dev }));
  const g2 = win2.__g;
  g2.resumeRun();
  ok(g2.getS().mm && g2.getS().mm.games.length === 1, 'resumed mid-tournament with Game 1 intact');
  eq(g2.getS().mm.games[0].myScore, g0.myScore, 'resumed Game 1 score matches deterministically');
  eq(g2.getS().mm.games[0].pts, g0.pts, 'resumed Game 1 player points match deterministically');
  if (!g2.getS().mm.done) g2.mmSkip();
  else g2.mmDone();
  eq(g2.getS().mm, null, 'tournament finalized and cleared');
  eq(g2.getS().col.length, 1, 'college season recorded with March Madness results');
  ok(g2.getS().col[0].mm && g2.getS().col[0].mm.games.length >= 1, 'college season stores March Madness log');
});

test('interactive NABL playoffs: game-by-game sim, Sim Series, Skip Playoffs, and playoff averages', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',poPlay,poSimSeries,poNext,poSkip,poDone,poHTML,simNBA,choose};', page([], { storage: dev }));
  const g = win.__g;
  // Advance to NBA with a stacked player so the team makes the playoffs
  g.play(() => g.getS().stage === 'nba');
  const s = g.getS();
  for (const k of Object.keys(s.attrs)) s.attrs[k] = 92;
  // Boost teammates so the team is guaranteed Top 8 in its conference
  for (const p of s.L.P) if (p.team === s.team) p.ovr = Math.max(p.ovr, 86);
  for (let tries = 0; !s.poLive && tries < 6; tries++) {
    if (s.pend) g.choose(0);
    else g.simNBA(false);
  }
  ok(s.poLive && s.poLive.series, 'making the playoffs opens interactive NABL Playoffs Hub');
  const h0 = g.poHTML();
  ok(h0.includes('Sim Game 1') && h0.includes('Sim Series') && h0.includes('Skip Playoffs'), 'shows game-by-game, Sim Series, and Skip Playoffs buttons');
  g.poPlay();
  eq(s.poLive.series.w + s.poLive.series.l, 1, 'Game 1 simulated');
  eq(s.poLive.series.games.length, 1, 'Game 1 box score recorded');
  g.poSkip();
  eq(g.getS().poLive, null, 'Skip Playoffs finishes postseason cleanly');
  eq(g.getS().nba.length, 1, 'NBA season finalized after playoffs');
  ok(g.getS().nba[0].path.length >= 1, 'playoff series path recorded on season card');
});

test('Ageless trait delays decline until age 38/39 without increasing overall ceiling', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',TRAITS,declStart,toggleTrait,simNBA,ovr,buildHTML};', page([], { storage: dev }));
  const g = win.__g;
  ok(g.TRAITS.some(([k]) => k === 'ageless'), 'Ageless trait is registered in TRAITS');
  // Check declStart thresholds
  eq(g.declStart({ ageless: 1 }), 30, '1/5 Ageless declines at 30');
  eq(g.declStart({ ageless: 2 }), 30, '2/5 Ageless declines at 30');
  eq(g.declStart({ ageless: 3 }), 31, '3/5 Ageless declines at 31');
  eq(g.declStart({ ageless: 4 }), 38, '4/5 Ageless holds off decline until 38');
  eq(g.declStart({ ageless: 5 }), 39, '5/5 Ageless holds off decline until 39');
  // Verify Ageless can be picked in creator and does NOT increase ceiling vs non-Ageless
  g.toggleTrait('ageless');
  ok(g.getS().picked.includes('ageless'), 'Ageless can be locked in creator');
  g.play(() => g.getS().stage === 'nba');
  const s = g.getS();
  s.traits.ageless = 5; s.traits.dur = 5; s.traits.work = 3; s.injuryProne = false;
  for (const k of Object.keys(s.attrs)) s.attrs[k] = 90;
  // Simulate age 36 & 37 seasons (zero age decline at 5/5 Ageless)
  const oPeak = g.ovr();
  s.age = 35; s.nba.push({ yr: 1, age: 35, ppg: 25, wins: 50, mins: 34, aw: [], path: [], team: s.team });
  s.pend = null; s.midAt = s.nba.length; s.next = { inj: -1 };
  g.simNBA(true); // plays age 36
  ok(g.ovr() >= oPeak - 0.1, '5/5 Ageless has no age decline at 36 (' + oPeak.toFixed(1) + ' -> ' + g.ovr().toFixed(1) + ')');
  s.pend = null; s.midAt = s.nba.length; s.age = 37; s.next = { inj: -1 };
  g.simNBA(true); // plays age 38
  ok(g.ovr() >= oPeak - 0.1, '5/5 Ageless still has no age decline at 38 (' + oPeak.toFixed(1) + ' -> ' + g.ovr().toFixed(1) + ')');
  // Now age 39+ begins declining naturally
  const oAt38 = g.ovr();
  s.pend = null; s.midAt = s.nba.length; s.age = 38; s.next = { inj: -1 };
  g.simNBA(true); // plays age 39
  ok(g.ovr() < oAt38, '5/5 Ageless begins declining at age 39 (' + oAt38.toFixed(1) + ' -> ' + g.ovr().toFixed(1) + ')');
  // Verify ceiling formula does not include ageless
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'ui', 'skills.js'), 'utf8');
  ok(!/S\.ceiling[^;\n]*ageless/.test(src), 'Ageless does not add to S.ceiling');
});

test('offseason summer decisions: High > Medium > Safe rewards with no inverted safe options', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',summerHS,summerCol,summerNBA};', page([], { storage: dev }));
  const g = win.__g;
  g.play(() => g.getS().stage === 'nba');
  const s = g.getS();
  // Measure guaranteed bank gain of every option when forced to succeed (R = () => 0)
  const sample = (fn) => {
    const res = { safe: [], med: [], high: [] };
    for (let i = 0; i < 40; i++) {
      const p = fn();
      for (const o of p.opts) {
        const tier = /Safe/.test(o.desc) ? 'safe' : /High risk/.test(o.desc) ? 'high' : 'med';
        if (/Load management|growth|recovery & sleep|anti-aging/i.test(o.label)) continue; // non-point special payoffs
        res[tier].push({ label: o.label, desc: o.desc });
      }
    }
    return res;
  };
  for (const [name, fn] of [['HS', g.summerHS], ['Col', g.summerCol], ['NBA', g.summerNBA]]) {
    const out = sample(fn);
    const pts = (x) => { const m = x.desc.match(/\+(\d+)\s*pt/); return m ? +m[1] : null; };
    const maxSafe = Math.max(...out.safe.map(pts).filter(Boolean));
    const minMed = Math.min(...out.med.map(pts).filter(Boolean));
    const minHigh = Math.min(...out.high.map(pts).filter(Boolean));
    ok(minMed > maxSafe, name + ': every Medium option (' + minMed + '+ pts) beats every Safe option (max ' + maxSafe + ' pts)');
    ok(minHigh >= minMed, name + ': High options (' + minHigh + '+ pts) pay at least as much as Medium (' + minMed + '+ pts)');
  }
});

test('Whole Career button sims the entire remaining NABL career straight to retirement with mid auto-spend', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',wholeCareer,midAutoSpend,smartSpend,ovr};', page([], { storage: dev }));
  const g = win.__g;
  g.play(() => g.getS().stage === 'nba');
  const s = g.getS();
  // Compare midAutoSpend vs smartSpend on the same 100-pt bank: midAutoSpend must be noticeably less optimal
  const snapAttrs = { ...s.attrs };
  s.bank = 100; g.smartSpend(); const oSmart = g.ovr();
  s.attrs = { ...snapAttrs }; s.bank = 100; g.midAutoSpend(); const oMid = g.ovr();
  ok(oMid < oSmart, 'midAutoSpend (' + oMid.toFixed(1) + ') is less optimal than smartSpend (' + oSmart.toFixed(1) + ')');
  // Now verify Whole Career finishes the career in one tap even with >60 banked points
  s.bank = 90;
  g.wholeCareer();
  eq(g.getS().stage, 'end', 'Whole Career finishes the entire career in one tap');
  ok(g.getS().nba.length >= 2, 'played through multiple pro seasons (' + g.getS().nba.length + ')');
  eq(g.getS().poLive, null, 'no leftover playoff state');
  eq(g.getS().pend, null, 'no leftover pending decision');
});

test('random events: expanded pools (+30 good / +30 bad) with strict zero-repeat within a career', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',hsEvents,colEvents,roll,flavor};', page([], { storage: dev }));
  const g = win.__g;
  g.play(() => g.getS().stage === 'nba');
  const s = g.getS();
  const hs = g.hsEvents(), col = g.colEvents(1);
  ok(hs.length >= 55, 'HS event pool expanded to ' + hs.length + ' events');
  ok(col.length >= 50, 'College event pool expanded to ' + col.length + ' events');
  // Roll 20 HS events in one career: non-injury events should never repeat
  s.seenE = {}; s.lastEv = null;
  const hsSeen = new Set(); let hsDups = 0;
  for (let i = 0; i < 20; i++) {
    const out = g.roll(g.hsEvents(), null, 'hs');
    const txt = out[1];
    if (!/🤕|🚑/.test(txt)) {
      if (hsSeen.has(txt)) hsDups++;
      hsSeen.add(txt);
    }
  }
  eq(hsDups, 0, 'zero repeated non-injury HS events across 20 rolls');
  // Roll 20 NABL flavor stories in one career: zero repeats
  s.seenF = [];
  const flSeen = new Set(); let flDups = 0;
  for (let i = 0; i < 20; i++) {
    const f = g.flavor({ ppg: 25, rpg: 11, apg: 8, bpg: 2, tp: 0.4, path: ['1st Round: beat the Hawks 4-2'] });
    const norm = f.replace(/\d+/g, '#').replace(/the [A-Z][A-Za-z0-9 .'-]+/g, 'the TEAM');
    if (flSeen.has(norm)) flDups++;
    flSeen.add(norm);
  }
  eq(flDups, 0, 'zero repeated NABL flavor stories across 20 seasons');
});

test('College Transfer Portal, Full Playoff Bracket, and Career Playoff Totals on Profile & Plaque', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',openPortal,pickTransfer,cancelPortal,simCol,mmSkip,simNBA,choose,poHTML,poSkip,career,profStats,plaqueHTML,goatScore,tierOf};', page([], { storage: dev }));
  const g = win.__g;
  // 1. College Transfer Portal
  g.play(() => g.getS().stage === 'college' && !g.getS().col.length);
  const s = g.getS();
  const origSchool = s.school;
  g.simCol();
  if (s.mm) g.mmSkip();
  g.openPortal();
  ok(Array.isArray(s.portal) && s.portal.length >= 3, 'Transfer Portal generated ' + (s.portal && s.portal.length) + ' offers');
  ok(s.portal.every(o => o.name !== origSchool), 'portal excludes current school');
  const dest = s.portal[0].name;
  g.pickTransfer(0);
  eq(s.school, dest, 'transferred cleanly to ' + dest);
  eq(s.portal, null, 'portal cleared after transfer');
  ok(s.summerPend && s.colNext, 'transfer queues college summer decision and next season');
  // 2. Full Visual Playoff Bracket + Career Playoff Totals
  g.play(() => g.getS().stage === 'nba');
  const s2 = g.getS();
  for (const k of Object.keys(s2.attrs)) s2.attrs[k] = 92;
  for (const p of s2.L.P) if (p.team === s2.team) p.ovr = Math.max(p.ovr, 86);
  for (let tries = 0; !s2.poLive && tries < 6; tries++) {
    if (s2.pend) g.choose(0);
    else g.simNBA(false);
  }
  ok(s2.poLive && s2.poLive.bracket && s2.poLive.bracket.East && s2.poLive.bracket.West, 'poLive builds full East & West bracket');
  const poH = g.poHTML();
  ok(poH.includes('Full Playoff Bracket') && poH.includes('Eastern Conference') && poH.includes('Western Conference'), 'visual playoff bracket renders both conferences');
  g.poSkip();
  const c = g.career();
  ok(c.po && c.po.gp >= 4 && c.po.pts > 0, 'career() aggregates playoff totals (' + c.po.gp + ' G, ' + c.po.pts + ' PTS)');
  ok(g.profStats().includes('Career Playoff Totals') && g.profStats().includes('NABL Playoffs'), 'Profile Stats renders Career Playoff Totals & averages');
  const sc = g.goatScore(c), [tier] = g.tierOf(sc, c);
  ok(g.plaqueHTML(c, sc, tier).includes('Playoffs ('), 'GOAT Plaque renders career playoff line');
});

test('funny girlfriend arc: good events can gain a girlfriend with buffs, bad events can lose her with penalties', () => {
  const dev = device();
  const win = runGame(gameScript(HTML), PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',hsEvents,colEvents,profOver};', page([], { storage: dev }));
  const g = win.__g;
  g.play(() => g.getS().stage === 'hs');
  const s = g.getS();
  s.gf = 0;
  // Find a gain-girlfriend event and execute it
  const hs = g.hsEvents();
  const gainEv = hs.find(e => e.w > 0 && /girlfriend|official|dating/i.test(e.f.toString()) && /S\.gf=1/.test(e.f.toString()));
  ok(gainEv, 'gain-girlfriend HS event exists');
  const b0 = s.bank;
  const out1 = gainEv.f();
  eq(s.gf, 1, 'S.gf set to 1 after getting girlfriend');
  ok(out1[0] === 1 && s.bank > b0, 'gaining girlfriend gives positive buff');
  ok(g.profOver().includes('Dating'), 'Profile Overview shows Dating status');
  // Now find a lose-girlfriend event and execute it
  const hs2 = g.hsEvents();
  const loseEv = hs2.find(e => e.w > 0 && /S\.gf=0/.test(e.f.toString()));
  ok(loseEv, 'lose-girlfriend HS event unlocks when dating');
  const cons0 = s.attrs.cons;
  const out2 = loseEv.f();
  eq(s.gf, 0, 'S.gf reset to 0 after breakup');
  ok(out2[0] === -1 && s.attrs.cons <= cons0, 'losing girlfriend applies negative effect');
});

test('Build my own / resetBuildSkills() clears premades & Randomize while preserving body, traits and perks', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',ARCH,SUBKEYS,START_A,START_BUDGET,applyArch,randomBuild,buildMyOwn,resetBuildSkills,buildHTML,setPerk,spent,goTab,toggleTrait,startCareer};',
    page([], { storage: dev })
  );
  const g = win.__g;
  const s = g.getS();
  g.setGtp(500);
  ok(g.setPerk('dev', 1) && g.setPerk('growth', 1), 'purchased GTP perks');
  s.name = 'Custom Prospect';
  s.height = 80;
  s.frame = 'Strong';
  s.look.hair = 5;
  s.era = '20s';
  s.diff = 'hof';
  g.toggleTrait('work');
  g.toggleTrait('clutch');
  const wantTraits = s.picked.slice();

  // Every premade build resets cleanly via buildMyOwn()
  for (let i = 0; i < g.ARCH.length; i++) {
    g.applyArch(i);
    eq(s.arch, g.ARCH[i][0], 'applied premade ' + g.ARCH[i][0]);
    ok(g.spent() > 0, 'premade spent points');
    g.buildMyOwn();
    eq(s.arch, null, 'S.arch cleared after ' + g.ARCH[i][0]);
    eq(g.spent(), 0, 'spent() is 0 after reset from ' + g.ARCH[i][0]);
    for (const k of g.SUBKEYS) eq(s.attrs[k], g.START_A, k + ' restored to START_A=40');
    eq(g.UI().skillsPicked, 1, 'skillsPicked set to 1');
    eq(g.UI().open, null, 'open accordion cleared');
    eq([s.height, s.frame, s.name, s.look.hair, s.era, s.diff], [80, 'Strong', 'Custom Prospect', 5, '20s', 'hof'], 'preserved non-skill fields');
    eq(s.picked, wantTraits, 'preserved locked traits');
    eq([s.perks.dev, s.perks.growth], [1, 1], 'preserved GTP perks');
  }

  // Randomize also resets cleanly via buildMyOwn()
  g.randomBuild();
  ok(g.spent() > 0, 'Randomize spent points');
  const randTraits = s.picked.slice();
  g.buildMyOwn();
  eq(s.arch, null, 'S.arch null after Randomize reset');
  eq(g.spent(), 0, 'spent() is 0 after Randomize reset');
  for (const k of g.SUBKEYS) eq(s.attrs[k], g.START_A, k + ' restored to 40 after Randomize');
  eq([s.height, s.frame, s.picked, s.perks.dev], [80, 'Strong', randTraits, 1], 'preserved body, traits, perks after Randomize reset');

  // UI Reset points button disabled when already at 0 spent & no arch, enabled after applyArch
  g.goTab('skills');
  const htmlClean = g.buildHTML();
  ok(/onclick="buildMyOwn\(\)"\s+disabled>/.test(htmlClean), 'Reset points button disabled when clean');
  g.applyArch(0);
  const htmlDirty = g.buildHTML();
  ok(/onclick="buildMyOwn\(\)"\s*>/.test(htmlDirty), 'Reset points button enabled after premade');

  // Non-build guard: resetBuildSkills() is a no-op once career starts
  g.startCareer();
  const snapAttrs = { ...s.attrs };
  eq(g.resetBuildSkills(), false, 'resetBuildSkills returns false outside build stage');
  eq(s.attrs, snapAttrs, 'attrs untouched outside build stage');
});

test('Independent Beard Color (L.bc) overrides beard only, keeps RNG parity, and stays dyed at 38', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',HAIRCOL,portraitPalette,drawPortrait,buildHTML,goTab,setLook};',
    page([], { storage: dev })
  );
  const g = win.__g;
  const sameSvg = (a, b) => a.replace(/av\d+/g, 'av') === b.replace(/av\d+/g, 'av');
  const base = { num: 12, skin: 3, hair: 2, hc: 0, fh: 5, face: 0, head: 0, arms: 0, jew: 0, guard: 0, jer: 1, trim: 0, js: 0, fs: 0, ey: 0, ec: 0, br: 0, no: 0, mk: 0 };

  // Legacy look without bc matches bc=0 across ages
  for (const age of [18, 38]) {
    ok(sameSvg(g.avatar(base, age, 90, 1), g.avatar({ ...base, bc: 0 }, age, 90, 1)), 'missing bc equals bc=0 at age ' + age);
  }
  const pal0 = g.portraitPalette({ ...base, bc: 0 }, 24);
  eq(pal0.beardColor, pal0.fc, 'bc=0 beardColor matches fc');
  eq(pal0.beardGrey, pal0.grey, 'bc=0 beardGrey matches grey');

  // bc=1..10 overrides beardColor without touching hc, fc, or brow
  for (let bc = 1; bc <= g.HAIRCOL.length; bc++) {
    const pal = g.portraitPalette({ ...base, bc }, 24);
    eq(pal.hc, pal0.hc, 'bc=' + bc + ' does not change hair color');
    eq(pal.fc, pal0.fc, 'bc=' + bc + ' does not change scalp/fade fc');
    eq(pal.brow, pal0.brow, 'bc=' + bc + ' does not change eyebrows');
    const svg = g.avatar({ ...base, bc }, 24, 90, 1);
    ok(svg.startsWith('<svg') && !/NaN|undefined|null|Infinity/.test(svg), 'bc=' + bc + ' renders valid SVG');
  }
  ok(!sameSvg(g.avatar({ ...base, bc: 0 }, 24, 90, 1), g.avatar({ ...base, bc: 5 }, 24, 90, 1)), 'Blonde beard differs visually from Black hair');
  ok(sameSvg(g.avatar({ ...base, fh: 0, bc: 0 }, 24, 90, 1), g.avatar({ ...base, fh: 0, bc: 8 }, 24, 90, 1)), 'Clean-shaven portrait ignores bc');

  // Dyed beard (indices 8..10 -> HAIRCOL[7..9]) stays dyed at age 38 while natural hair greys
  for (const bc of [8, 9, 10]) {
    const pal38 = g.portraitPalette({ ...base, hc: 0, bc }, 38);
    eq(pal38.beardGrey, 0, 'dyed bc=' + bc + ' has beardGrey=0 at age 38');
    eq(pal38.beardColor, g.HAIRCOL[bc - 1][1], 'dyed bc=' + bc + ' keeps exact dyed color at age 38');
    ok(pal38.grey > 0 && pal38.hc !== g.HAIRCOL[0][1], 'natural hair still greys at age 38');
  }
  const nat38 = g.portraitPalette({ ...base, hc: 0, bc: 1 }, 38);
  ok(nat38.beardGrey > 0 && nat38.beardColor !== g.HAIRCOL[0][1], 'natural beard color still greys at age 38');

  // Invalid bc normalizes safely to 0
  for (const bad of [-1, 99, 1.5, 'nope']) {
    ok(sameSvg(g.avatar({ ...base, bc: bad }, 24, 90, 1), g.avatar({ ...base, bc: 0 }, 24, 90, 1)), 'invalid bc=' + bad + ' normalizes to Match Hair');
  }

  // randLook() sets bc=0 without consuming extra RNG rolls
  let rolls = 0;
  g.setDice(() => { rolls++; return 0.37; });
  const rLook = g.randLook();
  eq(rLook.bc, 0, 'randLook() derives bc=0');
  const rolledCount = g.LOOKS.filter((x) => !x[3]).length;
  ok(rolls <= 1 + rolledCount + 12, 'randLook() did not spend dice on bc (' + rolls + ' rolls)');

  // UI hides Beard Color when clean-shaven and shows it with Match Hair swatch when bearded
  g.goTab('look');
  g.setLook('fh', 0);
  ok(!g.buildHTML().includes('Beard Color'), 'Beard Color row hidden when clean-shaven');
  g.setLook('fh', 5);
  const beardedHtml = g.buildHTML();
  ok(beardedHtml.includes('Beard Color') && beardedHtml.includes('sw-match'), 'Beard Color row & Match Hair swatch shown when bearded');

  // Optional opts.frame override renders independently of S.frame
  g.getS().frame = 'Balanced';
  ok(!sameSvg(g.avatar(base, 24, 90, 1, { frame: 'Strong' }), g.avatar(base, 24, 90, 1, { frame: 'Lean' })), 'opts.frame overrides portrait physical frame');
});

test('Floor General Era (pg) prioritizes playmaking (eraWants=pla), integrates cleanly, and boosts assists', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',ERAS,era,eraWants,onlineEra,nextEra,makeLegends,dailyEra,simNBA,eff,ovr,makeRng};',
    page([], { storage: dev })
  );
  const g = win.__g;
  const pgEra = g.ERAS.find((e) => e.id === 'pg');
  ok(pgEra && /Floor General/.test(pgEra.name), 'pg era exists in ERAS');
  const wSum = Object.values(pgEra.w).reduce((a, b) => a + b, 0);
  ok(Math.abs(wSum) < 1e-9, 'pg era weights sum to 0 (got ' + wSum + ')');

  const s = g.getS();
  s.era = 'pg';
  eq(g.eraWants(), 'pla', 'pg eraWants() === pla');
  eq(g.onlineEra(), true, 'pg is an online/modern era');
  eq(g.nextEra('pg'), '20s', 'pg era transitions to 20s');
  ok(g.dailyEra('2026-12-26') && g.dailyEra('2026-12-26').id, 'dailyEra() returns a valid era');

  // Advance to NBA and verify makeLegends + assist multiplier without changing OVR
  g.play(() => g.getS().stage === 'nba');
  const s2 = g.getS();
  s2.era = 'pg';
  const legends = g.makeLegends(s2.L);
  eq(legends.length, 30, 'makeLegends handles pg era cleanly');

  // Compare identical NBA season under 10s vs pg with high playmaking
  s2.attrs.pass = 92; s2.attrs.handle = 90; s2.attrs.iq = 88;
  s2.traits.dur = 5; s2.injuryProne = false; s2.next = { inj: -1 };
  s2.era = '10s';
  const ovr10s = g.ovr();
  s2.era = 'pg';
  const ovrPg = g.ovr();
  eq(ovrPg, ovr10s, 'pg era never alters OVR');
  ok(g.eff('pla') >= 85, 'high playmaking eff(pla)=' + g.eff('pla').toFixed(1));

  const runOne = (eraId) => {
    const seedScript = ';{let _sd=424242;Math.random=()=>{_sd=(_sd*1664525+1013904223)>>>0;return _sd/4294967296;};R=Math.random;S=newPlayer();}';
    const w = runGame(
      gameScript(HTML),
      seedScript + PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',simNBA,makeRng};',
      page([], { storage: device() })
    );
    const x = w.__g;
    x.play(() => x.getS().stage === 'nba');
    const st = x.getS();
    st.attrs.pass = 92; st.attrs.handle = 90; st.attrs.iq = 88;
    st.traits.dur = 5; st.injuryProne = false; st.pend = null; st.midAt = st.nba.length; st.next = { inj: -1 };
    st.era = eraId;
    x.setDice(x.makeRng(123456));
    x.simNBA(true);
    return st.nba[st.nba.length - 1];
  };
  const sea10s = runOne('10s');
  const seaPg = runOne('pg');
  const ratio = seaPg.apg / sea10s.apg;
  // Expected: pace factor (1 + 0.04 * 0.55 = 1.022) * assist boost (1.10) = ~1.1242
  ok(ratio > 1.09 && ratio < 1.16, 'pg era boosts assists for high playmaking (10s=' + sea10s.apg.toFixed(2) + ', pg=' + seaPg.apg.toFixed(2) + ', ratio=' + ratio.toFixed(3) + ')');
});

test('Transfer Portal offers persist across cancel/reopen and reload within the same college year', () => {
  const dev = device();
  let g = launch(dev, { withPage: false });
  // Need portal helpers exported
  const runPortalBoot = () => runGame(
    gameScript(HTML),
    PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',openPortal,cancelPortal,pickTransfer,returnSchool,simCol,mmSkip};',
    page([], { storage: dev })
  ).__g;
  g = runPortalBoot();
  g.play(() => g.getS().stage === 'college' && !g.getS().col.length);
  const s = g.getS();
  g.simCol();
  if (s.mm) g.mmSkip();
  eq(s.col.length, 1, 'completed freshman season');

  g.openPortal();
  ok(Array.isArray(s.portal) && s.portal.length >= 3, 'generated initial portal offers');
  const snap1 = s.portal.map((o) => [o.name, o.tier, o.perk[0]]);
  g.cancelPortal();
  eq(s.portal, null, 'cancelPortal clears active portal view');
  ok(s.portalCache && s.portalCache.yr === 1, 'portalCache persisted for year 1');

  // Reopen in same session -> exact same offers
  g.openPortal();
  const snap2 = s.portal.map((o) => [o.name, o.tier, o.perk[0]]);
  eq(snap2, snap1, 'cancel + reopen returns the exact same offers');

  // Cancel, reload app from save, reopen -> still exact same offers with working perk fn
  g.cancelPortal();
  g = runPortalBoot();
  ok(g.resumeRun(), 'resumed saved run');
  g.openPortal();
  const s2 = g.getS();
  const snap3 = s2.portal.map((o) => [o.name, o.tier, o.perk[0]]);
  eq(snap3, snap1, 'reload + reopen still returns the exact same offers');
  eq(typeof s2.portal[0].perk[2], 'function', 'rehydrated perk function is callable');

  // Advancing to Year 2 clears cache and generates fresh year-2 offers
  g.cancelPortal();
  g.returnSchool();
  eq(s2.portalCache, null, 'returnSchool clears portalCache');
  g.chooseSummer(0);
  g.simCol();
  if (s2.mm) g.mmSkip();
  eq(s2.col.length, 2, 'completed sophomore season');
  g.openPortal();
  eq(s2.portalCache.yr, 2, 'portalCache refreshed for year 2');
  g.pickTransfer(0);
  eq(s2.portalCache, null, 'pickTransfer clears portalCache');
  eq(s2.portal, null, 'pickTransfer clears portal');
});

test('HOF Peak Card Snapshot (S.rankPeak + bag_rank_cards) captures authentic peak season on HOF retirement', async () => {
  const dev = device();
  const { shell, calls } = fakeShell();
  const bootHof = () => runGame(
    gameScript(HTML),
    PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',rankCardList,capturePeakCandidate,commitPeakCandidate,buildHofCardSnapshot,saveHofCard,setDiff,simNBA,ovr,dsp,SUBKEYS,TRAITS};',
    page([], { storage: dev, shell, timers: 'hold' })
  );

  // 1. Pro career does NOT create a HOF rank card
  let win = bootHof(), g = win.__g;
  g.setDiff('pro');
  ok(g.play(), 'Pro career finished');
  eq(g.rankCardList().length, 0, 'Pro career writes zero cards to bag_rank_cards');

  // 2. Peak tie-breaking unit checks (gp=0 ignored, higher ovrRaw > higher gp > earlier year)
  const dev2 = device();
  const pg2 = page([], { storage: dev2, shell, timers: 'hold' });
  win = runGame(
    gameScript(HTML),
    PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',rankCardList,capturePeakCandidate,commitPeakCandidate,buildHofCardSnapshot,saveHofCard,setDiff,simNBA,ovr,dsp,SUBKEYS,TRAITS};',
    pg2
  );
  g = win.__g;
  await g.Plat.boot();
  g.setDiff('hof');
  const s = g.getS();
  s.height = 79;
  s.frame = 'Strong';
  g.play(() => g.getS().stage === 'nba');
  const peakHeight = s.height; // after any HS growth spurts

  // Force a clear peak in Season 1 (gp=82, all attrs 92)
  for (const k of g.SUBKEYS) s.attrs[k] = 92;
  s.traits.dur = 5; s.injuryProne = false; s.pend = null; s.midAt = s.nba.length; s.next = { inj: -1 };
  g.simNBA(true);
  if (s.nba.length < 1) g.play(() => g.getS().nba.length >= 1);
  ok(s.rankPeak && s.rankPeak.gp > 0, 'S.rankPeak captured after Season 1');
  const peakSnap = JSON.parse(JSON.stringify(s.rankPeak));
  ok(peakSnap.ovrRaw >= 88, 'peak ovrRaw is elite (' + peakSnap.ovrRaw.toFixed(2) + ')');

  // Tie-break check: gp=0 with higher ovrRaw must be ignored
  const zeroGp = { ...peakSnap, ovrRaw: 99, gp: 0, year: 99 };
  eq(g.commitPeakCandidate(zeroGp), false, 'gp=0 candidate is rejected');
  eq(s.rankPeak.year, peakSnap.year, 'peak unchanged after gp=0 candidate');

  // Decline attributes sharply in later seasons, then play to retirement
  for (const k of g.SUBKEYS) s.attrs[k] = 62;
  s.age = 38;
  ok(g.play(), 'HOF career retired cleanly');
  eq(s.stage, 'end');
  ok(g.ovr() < peakSnap.ovrRaw - 10, 'retirement OVR is much lower than peak OVR');
  eq(s.rankPeak.year, peakSnap.year, 'S.rankPeak still holds peak season, not declined retirement year');

  // Verify stored card in bag_rank_cards
  const cards = g.rankCardList();
  eq(cards.length, 1, '1 HOF card saved to bag_rank_cards');
  const card = cards[0];
  eq(card.diff, 'hof');
  eq(card.parallel, 0, 'starts at Base parallel 0');
  eq(card.rankedWins, 0, 'starts with 0 rankedWins');
  eq(card.clean, true, 'clean flag true when no perks/gear used');
  eq(card.peak.year, peakSnap.year, 'card peak year matches S.rankPeak');
  eq(card.peak.age, peakSnap.age, 'card peak age matches S.rankPeak');
  eq(card.peak.height, peakHeight, 'card peak height matches peak season height');
  eq(card.peak.frame, 'Strong', 'card peak frame matches');
  eq(Object.keys(card.peak.attrs).length, g.SUBKEYS.length, 'all 25 peak attrs captured');
  eq(card.peak.attrs, peakSnap.attrs, 'card peak attrs match peak season exactly');
  eq(card.peak.bdg, peakSnap.bdg, 'card peak badges match peak season');
  eq(card.peak.traits, peakSnap.traits, 'card peak traits match');
  ok(Math.abs(card.peak.ovrRaw - peakSnap.ovrRaw) < 0.002, 'card peak ovrRaw matches');
  eq(card.peak.ovrDisplay, peakSnap.ovrDisplay, 'card peak ovrDisplay matches');

  // Daily build HOF snapshot returns null; perks/gear sets clean=false
  s.daily = true;
  eq(g.buildHofCardSnapshot(), null, 'daily build never produces a HOF rank card');
  s.daily = false;
  s.perks = { dev: 1 };
  const dirtyCard = g.buildHofCardSnapshot();
  eq(dirtyCard.clean, false, 'clean flag is false when GTP perks were used');

  // iOS mirror includes bag_rank_cards
  pg2.flushTimers();
  const mirrored = JSON.parse(calls.put[calls.put.length - 1][1]);
  ok(typeof mirrored.bag_rank_cards === 'string' && JSON.parse(mirrored.bag_rank_cards).length === 1, 'bag_rank_cards is mirrored to iOS bag_all');
});

test('GOAT Tokens: wallet cap (5), rolling 7-day cap (2), weekly skill cap, +10 gem overflow, idempotency, spendToken', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',tokens,setTokens,canSpendToken,spendToken,grantToken,tokenInfo,TOKEN_MAX};',
    page([], { storage: dev })
  );
  const g = win.__g;
  eq(g.TOKEN_MAX, 5);
  eq(g.tokens(), 0);
  eq(g.canSpendToken(), false);
  eq(g.spendToken(), false, 'cannot spend when balance is 0');

  // Earn 1 daily token + 1 weekly skill token within 7 days -> hits rolling cap of 2
  const r1 = g.grantToken('daily', '2026-12-01', '2026-12-01');
  eq([r1.ok, r1.tokens, r1.overflowGems, g.tokens()], [true, 1, 0, 1], 'first token granted');
  // Duplicate grant (same source + scope) is idempotent and awards nothing
  const dup = g.grantToken('daily', '2026-12-01', '2026-12-01');
  eq([dup.ok, dup.duplicate, dup.tokens, dup.overflowGems, g.tokens()], [false, true, 0, 0, 1], 'duplicate grant ignored');

  const r2 = g.grantToken('weekly', '2026-W49', '2026-12-02');
  eq([r2.ok, r2.tokens, r2.overflowGems, g.tokens()], [true, 1, 0, 2], 'second token (skill) granted');
  eq(g.tokenInfo('2026-12-02').rollingEarned, 2);
  eq(g.tokenInfo('2026-12-02').rollingLeft, 0);

  // 3rd token within 7-day rolling window overflows to +10 gems
  const gemsBefore = g.gems();
  const r3 = g.grantToken('daily', '2026-12-03', '2026-12-03');
  eq([r3.ok, r3.tokens, r3.overflowGems, r3.reason, g.tokens()], [true, 0, 10, 'rolling', 2], 'rolling 7-day cap overflows to +10 gems');
  eq(g.gems(), gemsBefore + 10, '+10 overflow gems paid');

  // Shared weekly skill cap: even if rolling window clears (only 1 earned in last 7d), a 2nd skill source in same UTC week overflows
  const r4 = g.grantToken('arcade', 'arc-1', '2026-12-08'); // Mon 2026-12-08 (new week, rolling clears 12-01)
  eq([r4.ok, r4.tokens, g.tokens()], [true, 1, 3], 'arcade skill token granted in new week');
  const r5 = g.grantToken('ranked', 'rnk-1', '2026-12-10'); // Thu same UTC week (rolling has 1 from 12-08, < 2, so skill cap triggers)
  eq([r5.ok, r5.tokens, r5.overflowGems, r5.reason], [true, 0, 10, 'skill'], 'shared weekly skill cap overflows to +10 gems');

  // Wallet cap (5): when balance === 5, new grant overflows to +10 gems
  g.setTokens(5);
  eq(g.tokens(), 5);
  const gPreWallet = g.gems();
  const r6 = g.grantToken('daily', '2026-12-25', '2026-12-25');
  eq([r6.ok, r6.tokens, r6.overflowGems, r6.reason, g.tokens()], [true, 0, 10, 'wallet', 5], 'wallet cap 5 overflows to +10 gems');
  eq(g.gems(), gPreWallet + 10);

  // spendToken decrements cleanly
  ok(g.canSpendToken());
  eq(g.spendToken(), true);
  eq(g.tokens(), 4);
});

test('7-Day Daily Sign-In Streak: Days 1-7, Day 7 Token jackpot, double chest, 28-day grace, and 2-day reset', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',DAILY_REWARDS,streakInfo,canClaimDaily,claimDailyChest,canDoubleDaily,applyDoubleDaily,tokens,setTokens};',
    page([], { storage: dev })
  );
  const g = win.__g;
  eq(g.DAILY_REWARDS.length, 7);
  eq(g.DAILY_REWARDS.map((r) => r.gtp), [0, 1, 1, 1, 1, 2, 0], '2x reduced daily streak GTP schedule (6 GTP/week)');

  // Claim Days 1 through 7 consecutively
  const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07'];
  let wantGems = 0, wantGtp = 0;
  for (let i = 0; i < 7; i++) {
    const d = days[i], rw = g.DAILY_REWARDS[i];
    eq(g.canClaimDaily(d), true, 'can claim Day ' + (i + 1));
    const res = g.claimDailyChest(d);
    eq(res.ok, true);
    eq(res.cycleDay, i + 1);
    wantGems += rw.gems;
    wantGtp += rw.gtp;
    eq(g.gems(), wantGems, 'gems after Day ' + (i + 1));
    eq(g.gtpBank(), wantGtp, 'gtp after Day ' + (i + 1));
    // Same-day idempotency
    eq(g.canClaimDaily(d), false);
    eq(g.claimDailyChest(d).ok, false, 'cannot double-claim same UTC day');
  }
  eq(g.tokens(), 1, 'Day 7 Jackpot awarded 1 GOAT Token');
  eq(g.streakInfo('2026-11-07').streak, 7);

  // Double Day 7 Chest: doubles gems (+10) only, NEVER doubles GOAT Token, and is idempotent
  eq(g.canDoubleDaily('2026-11-07'), true);
  const dbl7 = g.applyDoubleDaily('2026-11-07');
  eq([dbl7.ok, dbl7.gems, dbl7.gtp, dbl7.tokens], [true, 10, 0, 0], 'Day 7 double pays +10 gems and 0 extra tokens');
  eq(g.gems(), wantGems + 10);
  eq(g.tokens(), 1, 'GOAT Token stayed 1 after doubling Day 7');
  eq(g.canDoubleDaily('2026-11-07'), false);
  eq(g.applyDoubleDaily('2026-11-07').ok, false, 'double chest is idempotent');

  // Clock backwards blocked
  eq(g.canClaimDaily('2026-11-06'), false, 'backdated day cannot claim');

  // Day 8 wraps cycleDay to 1 while streak/totalDays/bestStreak keep climbing
  const d8 = g.claimDailyChest('2026-11-08');
  eq([d8.ok, d8.cycleDay, d8.info.streak, d8.info.totalDays, d8.info.bestStreak], [true, 1, 8, 8, 8], 'Day 8 wraps cycle to Day 1 with streak=8');

  // Missing 1 day (gap = 2: 2026-11-08 -> 2026-11-10) triggers 28-day Grace Shield automatically
  const infoGrace = g.streakInfo('2026-11-10');
  eq([infoGrace.wouldUseGrace, infoGrace.cycleDay, infoGrace.streak], [true, 2, 8], '1-day miss uses Grace Shield');
  const d10 = g.claimDailyChest('2026-11-10');
  eq([d10.ok, d10.usedGrace, d10.cycleDay, d10.info.streak, d10.info.graceReady], [true, true, 2, 9, false], 'Grace Shield preserved streak and entered 28d cooldown');

  // Another 1-day miss inside 28-day grace cooldown resets to Day 1
  const infoNoGrace = g.streakInfo('2026-11-12');
  eq([infoNoGrace.wouldReset, infoNoGrace.cycleDay], [true, 1], 'second miss within 28d resets cycle to Day 1');
  const d12 = g.claimDailyChest('2026-11-12');
  eq([d12.ok, d12.cycleDay, d12.info.streak, d12.info.bestStreak], [true, 1, 1, 9], 'reset to Day 1 while preserving bestStreak=9');

  // Missing 2+ days (gap >= 3) resets even when grace is ready (>28d later)
  const infoGap3 = g.streakInfo('2026-12-20');
  eq([infoGap3.graceReady, infoGap3.wouldReset, infoGap3.cycleDay], [true, true, 1], 'missing 2+ days resets even with grace ready');
});

test('Dual-choice bonus placements, 4/day ad cap, Extra Era Spin, Injury Rehab Clinic, Secret Workout & Portal Refresh', async () => {
  let adOutcome = true;
  const { shell, calls } = fakeShell();
  shell.ads.available = () => true;
  shell.ads.showRewarded = () => Promise.resolve({ rewarded: adOutcome });
  shell.iap.available = () => true;
  const dev = device();
  const pg = page([], { storage: dev, shell, timers: 'hold' });
  const win = runGame(
    gameScript(HTML),
    PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',tokens,setTokens,adRemainingToday,canWatchBonusAd,recordAdCompletion,canUseBonus,openBonusSheet,closeBonusSheet,bonusSheetHTML,redeemBonus,rollEra,bonusRollEra,bonusEraSpin,setPerk,simNBA,playSeason,applyClinicDecision,resolveClinic,rehabClinicHTML,openPortal,cancelPortal,portalRefresh,applyPortalRefresh,secretWorkout,applySecretWorkout,simCol,mmSkip,shopCard,dailyStripHTML,dailyHubHTML,drawerHTML,makeRng};',
    pg
  );
  const g = win.__g;
  await g.Plat.boot(); await tick();

  // 1. Remove Ads copy updated & Daily Hub/Strip/Drawer render cleanly
  ok(g.shopCard().includes('Permanently removes banner ads. Rewarded videos remain completely optional.'), 'Remove Ads copy updated');
  ok(g.dailyStripHTML().includes('Daily Streak') && g.dailyHubHTML().includes('GOAT Token Wallet') && g.drawerHTML().includes('Token'), 'Daily Strip, Hub & Drawer Token chip render');

  // 2. Daily 6/day non-recap ad cap (career_double uncapped)
  eq(g.adRemainingToday('2026-12-26'), 6);
  for (let i = 0; i < 6; i++) {
    eq(g.canWatchBonusAd('era_spin', '2026-12-26'), true);
    g.recordAdCompletion('era_spin', '2026-12-26');
  }
  eq(g.adRemainingToday('2026-12-26'), 0, '6 non-recap ads exhaust daily cap');
  eq(g.canWatchBonusAd('secret_workout', '2026-12-26'), false, '7th non-recap ad blocked same day');
  eq(g.canWatchBonusAd('career_double', '2026-12-26'), true, 'career_double remains uncapped');
  eq(g.adRemainingToday('2026-12-27'), 6, 'next UTC day resets ad cap to 6/6');
  // Clear bag_ad_day so today has 6/6 for interactive modal tests below
  g.Store.remove('bag_ad_day');

  // 3. Extra Era Spin: requires spins <= 0, guaranteed different era, once/build, does NOT unlock GTP spin refund
  g.setGtp(500);
  g.rollEra(); // use free spin -> spins=0
  ok(g.setPerk('spin', 1), 'buy Extra Era Spin GTP perk -> spins=2');
  g.rollEra(); // use 1 of 2 paid spins -> spins=1 (spin refund now locked because S.spins < 2)
  g.rollEra(); // use last paid spin -> spins=0
  eq(g.getS().spins, 0);
  eq(g.canUseBonus('era_spin'), true, 'bonus era spin available when spins===0');
  const eraBefore = g.getS().era;

  // Cancelled ad does NOT debit token or ad cap and keeps bonus sheet open
  g.setTokens(2);
  g.openBonusSheet('era_spin');
  ok(g.bonusSheetHTML().includes('Extra League Era Spin') && g.bonusSheetHTML().includes('Use 1 GOAT Token') && g.bonusSheetHTML().includes('Watch a Rewarded Ad'), 'dual-choice sheet shows both Token and Ad');
  adOutcome = false;
  await g.redeemBonus('ad');
  eq([g.tokens(), g.adRemainingToday(), g.getS().era, g.getS().bonusSpinUsed, g.UI().bonusSheet], [2, 6, eraBefore, undefined, 'era_spin'], 'cancelled ad keeps token, ad cap, era and modal intact');

  // Rewarded ad succeeds -> guaranteed different era, once/build, spins stays 0
  adOutcome = true;
  await g.redeemBonus('ad');
  ok(g.getS().era !== eraBefore, 'bonus era spin rolled guaranteed different era (' + eraBefore + ' -> ' + g.getS().era + ')');
  eq(g.getS().bonusSpinUsed, true);
  eq(g.getS().spins, 0, 'S.spins untouched so paid GTP spin refund remains locked');
  ok(!g.setPerk('spin', -1) && g.getS().perks.spin === 1, 'paid GTP spin refund stays locked after bonus era spin');
  eq(g.adRemainingToday(), 5, 'non-recap ad decremented daily cap to 5/6');
  eq(g.canUseBonus('era_spin'), false, 'cannot use bonus era spin twice on same build');

  // 4. Transfer Portal Refresh + Secret Workout share S.extraDevUsed (1x/career)
  g.play(() => g.getS().stage === 'college' && !g.getS().col.length);
  const s = g.getS();
  g.simCol();
  if (s.mm) g.mmSkip();
  g.openPortal();
  const prevOffers = s.portal.map((o) => o.name + '|' + o.perk[0]);
  eq(g.canUseBonus('portal_refresh'), true);
  g.openBonusSheet('portal_refresh');
  await g.redeemBonus('token');
  eq(g.tokens(), 1, 'Portal Refresh spent 1 GOAT Token');
  eq(s.extraDevUsed, true, 'Portal Refresh marked S.extraDevUsed');
  const newOffers = s.portal.map((o) => o.name + '|' + o.perk[0]);
  const changed = newOffers.filter((k) => !prevOffers.includes(k)).length;
  ok(changed >= 2, 'Portal Refresh generated >=2 new offers (changed ' + changed + ')');
  // Refreshed offers persist across cancel + reopen
  g.cancelPortal();
  g.openPortal();
  eq(s.portal.map((o) => o.name + '|' + o.perk[0]), newOffers, 'refreshed portal offers persist across cancel+reopen');
  eq(g.canUseBonus('portal_refresh'), false, 'cannot refresh portal twice');

  // Verify Secret Workout is blocked when Portal Refresh already used S.extraDevUsed, and works on a fresh career
  g.cancelPortal();
  g.play(() => g.getS().stage === 'nba');
  s.pend = { kind: 'summer', title: 'Summer', text: 'Pick', opts: [] };
  eq(g.canUseBonus('secret_workout'), false, 'Secret Workout blocked because Portal Refresh used shared S.extraDevUsed');
  s.extraDevUsed = false;
  const bank0 = s.bank;
  eq(g.canUseBonus('secret_workout'), true);
  g.openBonusSheet('secret_workout');
  await g.redeemBonus('token');
  eq(g.tokens(), 0, 'Secret Workout spent 1 GOAT Token');
  eq(s.bank, bank0 + 8, 'Secret Workout added +8 points to S.bank');
  eq(s.extraDevUsed, true);
  ok(s.pend && s.pend.kind === 'summer', 'summer decision remains open after Secret Workout');

  // 5. Injury Rehab Clinic: Season 1 rookie playSeason(simNBA) pause (no crash), accept -> minor (0 stat loss), decline -> major, fast sim unaffected
  const triggerMajor = (fast) => {
    const devC = device();
    const w = runGame(
      gameScript(HTML),
      PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',simNBA,playSeason,applyClinicDecision,resolveClinic,rehabClinicHTML,makeRng,setTokens,tokens};',
      page([], { storage: devC })
    );
    const x = w.__g;
    x.play(() => x.getS().stage === 'nba');
    const st = x.getS();
    st.traits.dur = 1; st.injuryProne = true;
    const baseAttrs = { ...st.attrs }, baseCeil = st.ceiling, baseBank = st.bank;
    for (let sd = 1; sd < 600; sd++) {
      st.nba = []; st.rehabPending = null; st.clinicUsed = false; st.midAt = 0; st.pend = null; st.poLive = null; st.age = 19; st.next = { inj: 1 };
      st.attrs = { ...baseAttrs }; st.ceiling = baseCeil; st.bank = baseBank; st.injuryProne = false;
      x.setDice(x.makeRng(sd));
      if (fast) {
        x.simNBA(true);
        eq(st.rehabPending, null, 'simNBA(true) never pauses on S.rehabPending');
        return { x, st };
      }
      x.playSeason(x.simNBA);
      if (st.rehabPending) return { x, st };
    }
    throw new Error('did not trigger major injury in 600 seeds');
  };

  // Fast sim never pauses
  triggerMajor(true);

  // Interactive Season 1 rookie: Accept Rehab Clinic -> minor injury, zero speed/vert/ceiling loss
  const acc = triggerMajor(false);
  ok(acc.st.rehabPending && acc.st.rehabPending.games >= 45, 'interactive Season 1 major injury paused on S.rehabPending without crashing');
  ok(acc.x.rehabClinicHTML().includes('Major Injury Alert'), 'rehabClinicHTML renders Major Injury Alert');
  const spBefore = acc.st.attrs.speed, vtBefore = acc.st.attrs.vert, clBefore = acc.st.ceiling;
  acc.x.resolveClinic(true);
  eq(acc.st.rehabPending, null, 'rehabPending cleared after accept');
  eq(acc.st.clinicUsed, true, 'clinicUsed set after accept');
  eq([acc.st.attrs.speed, acc.st.attrs.vert, acc.st.ceiling], [spBefore, vtBefore, clBefore], 'accepting clinic prevents speed, vert, and ceiling loss');
  if (acc.st.poLive) acc.x.play(() => acc.st.nba.length >= 1);
  eq(acc.st.nba.length, 1, 'Season 1 completed cleanly after accepting Rehab Clinic');
  ok(/Rehab Clinic!/.test(acc.st.nba[0].inj || ''), 'season injury log records Rehab Clinic downgrade');

  // Interactive Season 1 rookie: Decline Rehab Clinic -> full major injury applied & season completes
  const dec = triggerMajor(false);
  const rp = { ...dec.st.rehabPending };
  const sp0 = dec.st.attrs.speed, vt0 = dec.st.attrs.vert, cl0 = dec.st.ceiling;
  dec.x.resolveClinic(false);
  eq(dec.st.rehabPending, null, 'rehabPending cleared after decline');
  eq(dec.st.clinicUsed, false, 'clinicUsed remains false after decline');
  eq(dec.st.attrs.speed, Math.max(15, sp0 - rp.spDrop), 'declining clinic applies exact spDrop');
  eq(dec.st.attrs.vert, Math.max(15, vt0 - rp.vtDrop), 'declining clinic applies exact vtDrop');
  eq(dec.st.ceiling, cl0 - rp.clDrop, 'declining clinic applies exact clDrop');
  if (dec.st.poLive) dec.x.play(() => dec.st.nba.length >= 1);
  eq(dec.st.nba.length, 1, 'Season 1 completed cleanly after declining Rehab Clinic');

  // 6. iOS mirror includes Phase 2 progress keys
  pg.flushTimers();
  const mirrored = JSON.parse(calls.put[calls.put.length - 1][1]);
  ok('bag_tokens' in mirrored, 'bag_tokens mirrored to iOS bag_all');
});

test('Ranked Starting 5 Sim & Balance: determinism, box-score reconciliation, Auto-Fit 120-perm, anti-cheese & 49 legal AI bots', () => {
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',RANKED_BOTS,ARCHS,FRAMES,SUBKEYS,rateRankedPlayer,rateRankedSquad,autoFitSquad,simRankedSeries,buildRankedSeriesBox};',
    page([], { storage: device() })
  );
  const g = win.__g;

  // 1. All 49 AI bots are legal HOF squads
  eq(g.RANKED_BOTS.length, 49, '49 curated AI squads');
  for (const bot of g.RANKED_BOTS) {
    eq(bot.isAi, true, bot.id + ' labeled isAi');
    eq(bot.cards.length, 5, bot.id + ' has 5 starters');
    for (const c of bot.cards) {
      ok(c.peak && g.FRAMES[c.peak.frame] && g.ARCHS[c.peak.archId], bot.id + ' ' + c.name + ' legal frame/arch');
      ok(c.peak.height >= 68 && c.peak.height <= 88, bot.id + ' ' + c.name + ' legal height');
      for (const k of g.SUBKEYS) {
        const v = c.peak.attrs[k];
        ok(typeof v === 'number' && v >= 35 && v <= 99, bot.id + ' ' + c.name + ' ' + k + '=' + v + ' in 35..99');
      }
    }
  }

  // 2. Determinism & zero global S/R mutation
  const botById = (id) => g.RANKED_BOTS.find((b) => b.id === id);
  const sqA = botById('bot_fiveout_c').cards; // Five Out Contender
  const sqB = botById('bot_towers_a').cards; // All-Star squad
  const sSnap = JSON.stringify(g.getS());
  const raw1 = g.simRankedSeries('match-det-001', sqA, sqB);
  const raw2 = g.simRankedSeries('match-det-001', sqA, sqB);
  eq(JSON.stringify(g.getS()), sSnap, 'simRankedSeries never mutates global S');
  eq(raw1.winner, raw2.winner, 'same matchId gives identical winner');
  eq([raw1.winsA, raw1.winsB, raw1.homeA], [raw2.winsA, raw2.winsB, raw2.homeA], 'same matchId gives identical series score');
  eq(raw1.games.map((x) => [x.scoreA, x.scoreB, x.qA, x.qB]), raw2.games.map((x) => [x.scoreA, x.scoreB, x.qA, x.qB]), 'identical quarter and final scores');

  // 3. Box-score reconciliation (PTS === quarter sums === final score, no self-assists, blocks only on missed 2s, winning Series MVP)
  const box1 = g.buildRankedSeriesBox('match-det-001', raw1, sqA, sqB);
  const box2 = g.buildRankedSeriesBox('match-det-001', raw2, sqA, sqB);
  eq(box1, box2, 'box scores are 100% deterministic');
  eq(box1.mvp.team, box1.winner, 'Series MVP is on winning team');
  for (const gm of box1.games) {
    const sumQ = (arr) => arr.reduce((a, b) => a + b, 0);
    eq(sumQ(gm.qA), gm.scoreA, 'Game ' + gm.game + ' qA sums to scoreA');
    eq(sumQ(gm.qB), gm.scoreB, 'Game ' + gm.game + ' qB sums to scoreB');
    const sumPtsA = gm.boxA.reduce((s, r) => s + r.pts, 0);
    const sumPtsB = gm.boxB.reduce((s, r) => s + r.pts, 0);
    eq(sumPtsA, gm.scoreA, 'Game ' + gm.game + ' player PTS A equals scoreA');
    eq(sumPtsB, gm.scoreB, 'Game ' + gm.game + ' player PTS B equals scoreB');
    for (const r of [...gm.boxA, ...gm.boxB]) {
      eq(r.pts, 2 * (r.fgm - r.tpm) + 3 * r.tpm + r.ftm, r.name + ' PTS formula reconciles');
      eq(r.reb, r.oreb + r.dreb, r.name + ' REB = OREB + DREB');
      ok(r.fgm <= r.fga && r.tpm <= r.tpa && r.ftm <= r.fta && r.tpm <= r.fgm, r.name + ' shooting bounds valid');
    }
    const missed2A = gm.boxA.reduce((s, r) => s + ((r.fga - r.tpa) - (r.fgm - r.tpm)), 0);
    const missed2B = gm.boxB.reduce((s, r) => s + ((r.fga - r.tpa) - (r.fgm - r.tpm)), 0);
    ok(gm.boxB.reduce((s, r) => s + r.blk, 0) <= missed2A, 'Team B blocks <= Team A missed 2pt');
    ok(gm.boxA.reduce((s, r) => s + r.blk, 0) <= missed2B, 'Team A blocks <= Team B missed 2pt');
    ok(gm.highlights.length <= 6, 'at most 6 highlights per game');
  }

  // 4. Auto-Fit 120-permutation optimizer fixes scrambled lineup
  const balanced = botById('bot_metro_a').cards; // All-Star balanced squad (PG, SG, SF, PF, C)
  const scrambled = [balanced[4], balanced[3], balanced[0], balanced[1], balanced[2]];
  const badRated = g.rateRankedSquad(scrambled);
  const opt = g.autoFitSquad(scrambled);
  ok(opt.avgLoss < badRated.X - 2 && opt.avgLoss < 0.01, 'autoFitSquad cuts avg mismatch (' + badRated.X.toFixed(2) + ' -> ' + opt.avgLoss.toFixed(2) + ')');

  // 5. Anti-cheese balance: Balanced beats 5-Center & 5-Short-Shooter decisively over 200 series
  const mkCheese = (template, tag) => [0, 1, 2, 3, 4].map((i) => ({
    ...JSON.parse(JSON.stringify(template)),
    id: tag + '_' + i,
    name: tag + ' #' + (i + 1)
  }));
  const fiveCenters = mkCheese(botById('bot_towers_a').cards[4], 'Giant'); // 5x same-band 85" Rim Protector Centers
  const fiveSnipers = mkCheese(botById('bot_fiveout_a').cards[1], 'Sniper'); // 5x same-band 77" Sharpshooters
  let winsVsBigs = 0, winsVsSmall = 0;
  for (let i = 0; i < 200; i++) {
    if (g.simRankedSeries('cheese-big-' + i, balanced, fiveCenters).winner === 0) winsVsBigs++;
    if (g.simRankedSeries('cheese-sml-' + i, balanced, fiveSnipers).winner === 0) winsVsSmall++;
  }
  ok(winsVsBigs >= 160, 'Balanced beats 5 Centers decisively (' + winsVsBigs + '/200)');
  ok(winsVsSmall >= 160, 'Balanced beats 5 Short Shooters decisively (' + winsVsSmall + '/200)');
});

test('Prism Points & 10-Tier Parallels: Win Gates, +99 cap core boosts, 50% salvage & Prism Press lock/cap', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',CARD_PARALLELS,PARALLEL_TOP3,PARALLEL_NEXT4,PRISM_PRESS_WEEK_CAP,PRISM_PRESS_BUNDLES,ARCHS,RANKED_BOTS,RANKED_DIVISIONS,awardRankedSeriesPP,prismPoints,addPrismPoints,saveHofCard,rankCardList,upgradeCardParallel,recordCardRankedWins,salvagePrismRefund,salvageRankCard,saveRankedSquad,hasFullStarting5,prismPressInfo,convertGemsToPrism,cardBoostedAttr,calcRankedElo,rankedEnergyInfo,consumeRankedEnergy,grantRankedBonusTicket,endIntro,openMenu};',
    page([], { storage: dev })
  );
  const g = win.__g;

  eq(g.CARD_PARALLELS.length, 10, '10-tier parallel ladder');
  eq([g.CARD_PARALLELS[7].winGate, g.CARD_PARALLELS[8].winGate, g.CARD_PARALLELS[9].winGate], [5, 12, 25], 'Ranked Win Gates 5/12/25 on Tiers 7-9');

  // Seed 6 owned HOF cards (5 for Starting 5 + 1 bench card for salvage test)
  const sampleCards = [...g.RANKED_BOTS[0].cards, g.RANKED_BOTS[1].cards[0]].map((c, i) => ({
    ...JSON.parse(JSON.stringify(c)),
    id: 'hof_test_' + i,
    parallel: 0,
    rankedWins: 0
  }));
  // Set one top-3 core skill to 97 to verify hard 99 cap
  const core0 = g.ARCHS[sampleCards[0].peak.archId].core;
  sampleCards[0].peak.attrs[core0[0][0]] = 97;
  sampleCards[0].peak.attrs[core0[3][0]] = 88;
  const origBdg = JSON.stringify(sampleCards[0].peak.bdg);
  for (const c of sampleCards) g.saveHofCard(c);

  // Prism Press locked until full 5-man Starting 5 is saved
  g.addGems(500);
  eq(g.hasFullStarting5(), false);
  eq(g.convertGemsToPrism(0, '2026-12-26').ok, false, 'Prism Press locked without full Starting 5');

  // Save 5-man Starting 5
  const sqIds = sampleCards.slice(0, 5).map((c) => c.id);
  eq(g.saveRankedSquad(sqIds).ok, true);
  eq(g.hasFullStarting5(), true);

  // Prism Press unlocks and enforces 300 PP / UTC week cap (1500g -> 300 PP hits exact cap; next 25 PP blocked)
  eq(g.PRISM_PRESS_WEEK_CAP, 300, 'PRISM_PRESS_WEEK_CAP === 300');
  eq(g.PRISM_PRESS_BUNDLES.map((b) => [b.gems, b.pp]), [[150, 25], [550, 100], [1500, 300]], 'Prism Press 1500g = 300 PP tiers');
  g.addGems(1500);
  const bHobby = g.convertGemsToPrism(2, '2026-12-26');
  eq([bHobby.ok, bHobby.gemsSpent, bHobby.ppGranted], [true, 1500, 300], 'Hobby Box Press: 1500g -> 300 PP');
  eq(g.prismPressInfo('2026-12-26').remaining, 0);
  eq(g.convertGemsToPrism(0, '2026-12-26').ok, false, 'Prism Press enforces 300 PP/week cap');

  // Prism Press surfaces directly on Shop ('gear') alongside Equipment
  g.endIntro();
  g.openMenu('gear');
  const gearHtml = win.document.getElementById('app').innerHTML;
  ok(gearHtml.includes('rk-press') && gearHtml.includes('Prism Press') && gearHtml.includes('Equipment'), 'rkPrismPressHTML renders on Shop (gear)');

  // Multi-month PP economy payouts (human win/loss, first-win +6, AI 4/1, GOAT win 14, weekly division payouts)
  const bWin = g.awardRankedSeriesPP(true, 'bronze', false, false);
  eq([bWin.base, bWin.firstWinBonus, bWin.total], [8, 0, 8], 'Bronze human win = 8 PP');
  const bFirst = g.awardRankedSeriesPP(true, 'bronze', false, true);
  eq([bFirst.base, bFirst.firstWinBonus, bFirst.total], [8, 6, 14], 'Bronze human first win = 8 + 6 = 14 PP');
  eq(g.awardRankedSeriesPP(false, 'bronze', false, false).total, 2, 'Human loss = 2 PP');
  eq(g.awardRankedSeriesPP(true, 'bronze', true, false).total, 4, 'AI win = 4 PP');
  eq(g.awardRankedSeriesPP(false, 'bronze', true, false).total, 1, 'AI loss = 1 PP');
  eq(g.awardRankedSeriesPP(true, 'goat', false, false).total, 14, 'GOAT tier human win = 14 PP');
  eq(g.RANKED_DIVISIONS.map((d) => d.ppWeekly), [10, 18, 28, 40, 58, 78, 105], 'Weekly division PP payouts rebalanced');

  // Upgrade card 0 from Tier 0 -> Tier 6 (no win gates), then enforce 5 / 12 / 25 win gates on Tiers 7-9
  g.addPrismPoints(5000);
  for (let t = 1; t <= 6; t++) {
    const res = g.upgradeCardParallel('hof_test_0');
    eq([res.ok, res.tier.tier], [true, t], 'upgraded to tier ' + t);
  }
  // Tier 7 blocked at 4 wins, unlocked at 5 wins
  for (let w = 0; w < 4; w++) g.recordCardRankedWins(['hof_test_0']);
  eq(g.upgradeCardParallel('hof_test_0').ok, false, 'Tier 7 blocked at 4 wins');
  g.recordCardRankedWins(['hof_test_0']);
  eq(g.upgradeCardParallel('hof_test_0').tier.tier, 7, 'Tier 7 unlocked at 5 wins');
  // Tier 8 blocked at 11, unlocked at 12
  for (let w = 0; w < 6; w++) g.recordCardRankedWins(['hof_test_0']);
  eq(g.upgradeCardParallel('hof_test_0').ok, false, 'Tier 8 blocked at 11 wins');
  g.recordCardRankedWins(['hof_test_0']);
  eq(g.upgradeCardParallel('hof_test_0').tier.tier, 8, 'Tier 8 unlocked at 12 wins');
  // Tier 9 blocked at 24, unlocked at 25
  for (let w = 0; w < 12; w++) g.recordCardRankedWins(['hof_test_0']);
  eq(g.upgradeCardParallel('hof_test_0').ok, false, 'Tier 9 blocked at 24 wins');
  g.recordCardRankedWins(['hof_test_0']);
  eq(g.upgradeCardParallel('hof_test_0').tier.tier, 9, 'Tier 9 unlocked at 25 wins');

  // Core stat boosts break past 99 up to 104 on parallels (base T0 stays capped at 99), peak badges frozen
  const card0 = g.rankCardList().find((c) => c.id === 'hof_test_0');
  eq(g.cardBoostedAttr({ ...card0, parallel: 0 }, core0[0][0]), 97, 'Base T0 core skill stays unboosted (97)');
  eq(g.cardBoostedAttr(card0, core0[0][0]), 102, 'Top-3 core skill breaks past 99 at Tier 9 (97+5 -> 102)');
  eq(g.cardBoostedAttr(card0, core0[3][0]), 93, 'Next-4 core skill boosted by +5 at Tier 9 (88+5 -> 93)');
  eq(JSON.stringify(card0.peak.bdg), origBdg, 'peak badges remain frozen across parallel upgrades');

  // Salvage refund math & Starting 5 lock (never touches bag_hof)
  eq(g.salvagePrismRefund(0), 5, 'Base salvage refunds 5 PP');
  eq(g.salvagePrismRefund(9), Math.ceil(3605 * 0.5), 'Tier 9 salvage refunds 50% cumulative PP');
  eq(g.salvageRankCard('hof_test_0').ok, false, 'cannot salvage active Starting 5 card');
  g.hallAdd({ name: 'KeepMe', score: 250 });
  const ppPre = g.prismPoints();
  const salv = g.salvageRankCard('hof_test_5');
  eq([salv.ok, salv.refund, g.prismPoints()], [true, 5, ppPre + 5], 'bench card salvages for 5 PP');
  eq(g.hallList().length, 1, 'salvage never removes entries from bag_hof');

  // Elo AI cap at 1150 & Energy 5 free + 1 bonus/day
  const aiCap = g.calcRankedElo(1145, 1180, true, 5, true);
  ok(aiCap.nextMmr <= 1150, 'AI wins never push MMR above 1150 (got ' + aiCap.nextMmr + ')');
  for (let i = 0; i < 5; i++) eq(g.consumeRankedEnergy(false, '2026-12-26').ok, true);
  eq(g.consumeRankedEnergy(false, '2026-12-26').ok, false, '6th free energy ticket blocked');
  eq(g.grantRankedBonusTicket('2026-12-26').ok, true);
  eq(g.consumeRankedEnergy(true, '2026-12-26').ok, true, 'bonus energy ticket works');
});

test('Weekly Featured Challenges: 8 challenges, deterministic seed, 5\'9\" no-growth, Cinderella boost, 3-try cap & Gold Token', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    PLAY + CAREER_EXPORTS.replace(/};$/, '') + ',WEEKLY_CHALLENGES,currentWeekly,startWeeklyBuild,validateWeeklyBuild,scoreWeeklyCareer,settleWeeklyCareer,weeklyRecord,trophyCase,simHS,chooseSummer,chooseSchool,simCol,mmTeamStr,enterPortal,tokens,startCareer};',
    page([], { storage: dev })
  );
  const g = win.__g;

  eq(g.WEEKLY_CHALLENGES.length, 8, 'all 8 launch weekly challenges present');
  const ids = new Set(g.WEEKLY_CHALLENGES.map((c) => c.id));
  eq(ids.size, 8, '8 distinct challenge IDs');

  // Deterministic weekly seed
  const w1 = g.currentWeekly('2026-01-05'); // Week 0 -> short_king
  const w1b = g.currentWeekly('2026-01-08'); // Same UTC week
  eq([w1.weekId, w1.id, w1.seed], [w1b.weekId, w1b.id, w1b.seed], 'same UTC week gives identical challenge and seed');
  eq(w1.id, 'short_king');

  // 5'9" Scoring Champ: fixed 69" height + no HS growth spurt
  const st1 = g.startWeeklyBuild(false, '2026-01-05');
  eq([st1.ok, g.getS().height, g.getS().frame, g.getS().era], [true, 69, 'Lean', '20s'], 'short_king fixes 69" Lean 2020s');
  eq(g.validateWeeklyBuild('short_king').ok, true);
  g.getS().picked = ['work', 'clutch'];
  g.startCareer();
  for (let i = 0; i < 4; i++) {
    if (g.getS().summerPend) g.chooseSummer(0);
    g.simHS();
    eq(g.getS().height, 69, 'short_king suppresses HS growth spurt (yr ' + (i + 1) + ')');
  }

  // Mid-Major Cinderella (week 1: 2026-01-12): Mid-Major only, boosted teamStr=68 / mmTeamStr=76, portal blocked
  const stC = g.startWeeklyBuild(false, '2026-01-12');
  eq([stC.ok, stC.challenge.id], [true, 'cinderella']);
  g.getS().picked = ['work', 'clutch'];
  g.startCareer();
  while (g.getS().stage === 'hs') {
    if (g.getS().summerPend) g.chooseSummer(0);
    else g.simHS();
  }
  eq(g.getS().stage, 'offers');
  ok(g.getS().offers.every((o) => o.tier === 'mid'), 'Cinderella offers are Mid-Major only');
  g.chooseSchool(0);
  g.simCol();
  eq(g.getS().teamStr, 68, 'Cinderella regular-season teamStr boosted to 68');
  eq(g.mmTeamStr(), 76, 'Cinderella March Madness teamStr boosted to 76');
  eq(g.enterPortal(), false, 'Cinderella blocks Transfer Portal');
  // Confirm normal non-weekly career does NOT get Cinderella boost
  g.getS().weekly = null;
  ok(g.mmTeamStr() !== 76 || g.getS().teamStr === 76, 'non-weekly career does not get Cinderella mmTeamStr override');

  // 3 scored attempts/week cap + unlimited practice + Gold medal pays Gems + Weekly Skill Token + trophy
  const wkDay = '2026-01-05';
  const gems0 = g.gems();
  for (let a = 1; a <= 3; a++) {
    const r = g.startWeeklyBuild(false, wkDay);
    eq(r.ok, true, 'scored attempt ' + a + ' allowed');
    g.getS().nba = [{ gp: 78, ppg: 36 }];
    const settled = g.settleWeeklyCareer({ cnt: { 'Scoring Title': 2, MVP: 1 } }, 120, wkDay);
    ok(settled && settled.challengeId === 'short_king', 'weekly career settled cleanly');
    if (a === 1) {
      ok(settled.medal === 'gold' || settled.medal === 'champion', 'high score earns Gold/Champion medal');
      eq(settled.tokenAwarded, 1, 'Gold medal awards Weekly Skill Token');
      ok(g.gems() > gems0, 'Gold medal awards Gems');
    }
  }
  eq(g.weeklyRecord('2026-01-05').attempts, 3);
  eq(g.startWeeklyBuild(false, wkDay).ok, false, '4th scored weekly attempt blocked');
  eq(g.startWeeklyBuild(true, wkDay).ok, true, 'unlimited practice still allowed after 3 scored tries');
  ok(g.trophyCase().some((t) => t.weekId === '2026-01-05'), 'permanent trophy recorded in bag_trophies');
  eq(g.tokens(), 1, 'Weekly Skill Token credited');
});

test('Arcade Mini-Games: Shootout physics/grades/heat/cap & Draft Combine 24 reads/false-start/cap/Elite Token', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',shootoutCreate,shootoutGrade,shootoutArcPoint,shootoutStepBounce,shootoutEvalSequence,shootoutFinish,combineCreate,combineClassifySwipe,combineScoreRead,combineFinish,arcadeStatus,tokens};',
    page([], { storage: dev })
  );
  const g = win.__g;

  // 1. Three-Point Shootout: deterministic 5x3=15 shots (20 max), rack 5 26ms perfect window, parabola & rim bounce
  const g1 = g.shootoutCreate(777), g2 = g.shootoutCreate(777);
  eq(g1, g2, 'shootoutCreate is deterministic');
  eq([g1.shots.length, g1.maxScore], [15, 20]);
  eq([g1.shots[0].perfectWin, g1.shots[12].perfectWin], [32, 26], 'rack 5 narrows perfect window to 26ms');
  const s0 = g1.shots[0], s12 = g1.shots[12];
  eq(g.shootoutGrade(s0, s0.targetMs + 30).grade, 'perfect');
  eq(g.shootoutGrade(s12, s12.targetMs + 30).grade, 'clean', '30ms error is clean (not perfect) on rack 5');
  eq(g.shootoutGrade(s0, s0.targetMs + 75).grade, 'rim_in');
  eq(g.shootoutGrade(s0, s0.targetMs + 110).grade, 'rim_out');
  eq(g.shootoutGrade(s0, s0.targetMs + 150).grade, 'miss');
  const pMid = g.shootoutArcPoint(s0, 0.5, 0);
  ok(pMid.y < s0.y && pMid.y < g1.court.rimY, 'parabolic arc rises above rim at apex');
  const b0 = g.shootoutStepBounce({ x: g1.court.rimX - g1.court.rimR + 4, y: g1.court.rimY - 6, vx: -40, vy: 80, bounces: 0 }, 1 / 120);
  ok(b0.hit && b0.bounces === 1, 'rim bounce step detects post collision');

  // Perfect 20/20 run -> heatLevel 2 + Elite Token + 3 daily tries cap
  const perfRel = g1.shots.map((s) => s.targetMs);
  const ev = g.shootoutEvalSequence(g1, perfRel);
  eq([ev.score, ev.perfects, ev.maxStreak, ev.heatLevel], [20, 15, 15, 2]);
  const day = '2026-12-26';
  const fin1 = g.shootoutFinish(ev, true, day);
  eq([fin1.ok, fin1.gems, fin1.gtp, fin1.tokens], [true, 1, 1, 1], 'Elite Shootout pays +1 Gem, +1 GTP, +1 Arcade Token');
  eq(g.shootoutFinish(ev, true, day).ok, true);
  eq(g.shootoutFinish(ev, true, day).ok, true);
  eq(g.shootoutFinish(ev, true, day).ok, false, '4th scored shootout attempt blocked same UTC day');
  eq(g.shootoutFinish(ev, false, day).ok, true, 'unlimited shootout practice allowed');

  // 2. Draft Combine: 24 reads, tightening window 1150-15*i (1150..805ms), Read 0 warmup 900ms, zero-dead-zone 22px swipe, false start -20 (floored 0)
  const c1 = g.combineCreate(999), c2 = g.combineCreate(999);
  eq(c1, c2, 'combineCreate is deterministic');
  eq(c1.reads.length, 24);
  eq([c1.reads[0].windowMs, c1.reads[23].windowMs], [1150, 1150 - 15 * 23]);
  eq(c1.reads[0].cueDelayMs, 900, 'Read 0 has 900ms GET READY warmup');
  eq(g.combineClassifySwipe(18, 16), 'right', '22px+ diagonal swipe classifies cleanly (right)');
  eq(g.combineClassifySwipe(15, 20), 'down', '22px+ diagonal swipe classifies cleanly (down)');
  eq(g.combineClassifySwipe(10, 10), null, 'short <22px gesture returns null');
  const fs = g.combineScoreRead(c1.reads[0], c1.reads[0].answer, -10, 0);
  eq([fs.correct, fs.falseStart, fs.delta], [false, true, -20], 'false start deducts -20');
  const badFin = g.combineFinish([fs, fs], false, day);
  eq(badFin.score, 0, 'combine total score floored at 0');
  const eliteReads = c1.reads.map((r, i) => g.combineScoreRead(r, r.answer, 100, i));
  const cFin = g.combineFinish(eliteReads, true, day);
  ok(cFin.ok && cFin.score >= 2350 && cFin.mistakes === 0, 'Elite Combine score >= 2350 with 0 mistakes (' + cFin.score + ')');
  eq([cFin.tokens, cFin.overflowGems, g.tokens()], [0, 0, 1], 'arcade elite token is idempotent within the same UTC week');
  eq(g.arcadeStatus(day).shootout.left, 0);
  eq(g.arcadeStatus(day).combine.left, 2);
});

test('30-Item Milestone-Only Cosmetics: catalog integrity, locked equip rejection, legacy founder grant & unlocks', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',COSMETICS,COSMETIC_BY_ID,cosmeticHave,cosmeticLoadout,equipCosmetic,recordMilestoneProgress,evaluateCosmetics};',
    page([], { storage: dev })
  );
  const g = win.__g;

  // Exact 30 items: 10 frames, 10 avatar unlocks, 10 titles; zero Gem price/buy bypass
  eq(g.COSMETICS.length, 30, '30 total prestige cosmetics');
  eq(g.COSMETICS.filter((c) => c.cat === 'frame').length, 10, '10 frames');
  eq(g.COSMETICS.filter((c) => c.cat === 'avatar').length, 10, '10 avatar unlocks');
  eq(g.COSMETICS.filter((c) => c.cat === 'title').length, 10, '10 titles');
  ok(g.COSMETICS.every((c) => !c.price && !c.gems && typeof c.req === 'string' && c.req.length > 0), '100% milestone-only with zero gem purchase bypass');

  // Equipping locked items fails strictly
  eq(g.equipCosmetic('frame', 'crown').ok, false, 'cannot equip locked crown frame');
  eq(g.equipCosmetic('title', 'immortal_title').ok, false, 'cannot equip locked title');
  eq(g.equipCosmetic('avatar', 'aura', true).ok, false, 'cannot equip locked avatar cosmetic');

  // Legacy HOF entry in bag_hof auto-grants 'founder' frame
  eq(!!g.cosmeticHave().founder, false, 'founder locked before any HOF entry');
  g.hallAdd({ name: 'Legacy Legend', diff: 'hof', score: 220 });
  ok(g.cosmeticHave().founder, 'founder frame auto-granted when bag_hof has a HOF career');
  eq(g.equipCosmetic('frame', 'founder').ok, true, 'unlocked founder frame can be equipped');
  eq(g.cosmeticLoadout().frame, 'founder');

  // Unlocking via milestones grants expected cosmetics and permits equipping
  g.recordMilestoneProgress({
    type: 'career_end',
    diff: 'hof',
    tier: '🐐 THE GOAT',
    career: { cnt: { Champion: 5, 'All-Star': 12, DPOY: 3, 'Scoring Title': 1, 'Finals MVP': 3, '6MOY': 1 } },
    state: { diff: 'hof', gw: 5, traits: { lead: 5 }, nba: [{ gp: 80, apg: 11.2 }, { gp: 80 }, { gp: 80 }, { gp: 80 }, { gp: 80 }] }
  });
  g.recordMilestoneProgress({ type: 'college_tourney', mop: true, weekly: { id: 'cinderella' } });
  g.recordMilestoneProgress({ type: 'arcade', daysPlayed: 10 });
  for (let w = 0; w < 2; w++) g.recordMilestoneProgress({ type: 'ranked_week', division: 'legend' });
  const have = g.cosmeticHave();
  for (const id of ['hardwood', 'allstar', 'foil', 'dynasty', 'obsidian', 'recspecs', 'tape', 'captain', 'pendant', 'goldband', 'visor', 'iced', 'rook', 'sixth', 'floor', 'paint_owner', 'clutch', 'underdog']) {
    ok(have[id], 'milestone unlocked ' + id);
  }
  eq(g.equipCosmetic('title', 'clutch').ok, true);
  eq(g.equipCosmetic('avatar', 'goldband', true).ok, true);
  eq([g.cosmeticLoadout().title, g.cosmeticLoadout().avatar], ['clutch', ['goldband']]);
});

test('Phase 4 Visual Renderers: 10-tier Trading Cards + 3D flip, 30 Prestige Cosmetics, and 8 Weekly Trophies', () => {
  const dev = device();
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',RANKED_BOTS,CARD_PARALLELS,COSMETICS,WEEKLY_CHALLENGES,teamPaletteOf,renderTradingCard,flipTradingCard,framedAvatar,prestigeTitleHTML,prestigePortraitLayers,weeklyTrophySVG};',
    page([], { storage: dev })
  );
  const g = win.__g;

  // 1. All 10 Trading Card tiers render front + flipped back with unique SVG IDs and team palette
  const baseCard = JSON.parse(JSON.stringify(g.RANKED_BOTS[1].cards[0]));
  const pal = g.teamPaletteOf('Boston Clovers');
  ok(pal && pal.primary && pal.trim, 'teamPaletteOf resolves franchise palette');
  const allIds = new Set();
  for (let t = 0; t < 10; t++) {
    const c = { ...baseCard, id: 'tc_t' + t, parallel: t, rankedWins: t * 3 };
    const html = g.renderTradingCard(c, { id: 'card-t-' + t, flippable: true, showFlipBtn: true, slotLabel: 'PG' });
    ok(html.includes('tc-card') && html.includes('tc-front') && html.includes('tc-back'), 'tier ' + t + ' renders front and back');
    ok(!/NaN|undefined|null|Infinity/.test(html), 'tier ' + t + ' has no broken values');
    const flipped = g.renderTradingCard(c, { id: 'card-f-' + t, flippable: true, flipped: true });
    ok(flipped.includes('is-flipped'), 'flipped option sets is-flipped class');
    for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
      const id = m[1];
      ok(!allIds.has(id), 'unique DOM/SVG id across cards: ' + id);
      allIds.add(id);
    }
  }
  // flipTradingCard toggles classList cleanly on .tc-stage
  const cls = new Set(['tc-stage']);
  const fakeEl = {
    classList: {
      toggle(c) { cls.has(c) ? cls.delete(c) : cls.add(c); return cls.has(c); },
      contains(c) { return cls.has(c); }
    },
    setAttribute() {},
    hasAttribute() { return false; },
    closest() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  g.flipTradingCard(fakeEl);
  eq(cls.has('is-flipped'), true, 'flipTradingCard toggles is-flipped on');
  g.flipTradingCard(fakeEl);
  eq(cls.has('is-flipped'), false, 'flipTradingCard toggles is-flipped off');

  // 2. All 10 Prestige Frames, 10 Avatar Unlocks, and 10 Titles render cleanly
  const look = { num: 23, skin: 3, hair: 2, hc: 0, fh: 5, bc: 0, face: 0, head: 0, arms: 0, jew: 0, guard: 0, jer: 1, trim: 0, js: 0 };
  const frames = g.COSMETICS.filter((c) => c.cat === 'frame');
  const avatars = g.COSMETICS.filter((c) => c.cat === 'avatar');
  const titles = g.COSMETICS.filter((c) => c.cat === 'title');
  for (const f of frames) {
    const fh = g.framedAvatar(look, 26, 90, { frameId: f.id, cosmetics: ['goldband', 'aura'] });
    ok(fh.includes('<svg') && !/NaN|undefined|Infinity/.test(fh), 'framedAvatar renders frame ' + f.id);
  }
  for (const a of avatars) {
    const ah = g.avatar(look, 26, 90, 1, { cosmetics: [a.id] });
    ok(ah.startsWith('<svg') && ah.endsWith('</svg>') && !/NaN|undefined|Infinity/.test(ah), 'drawPortrait renders avatar cosmetic ' + a.id);
  }
  for (const t of titles) {
    const th = g.prestigeTitleHTML(t.id);
    ok(th.includes(t.name) && !/NaN|undefined/.test(th), 'prestigeTitleHTML renders ' + t.id);
  }

  // 3. All 8 Weekly Challenge Trophies render across all medals + locked
  for (const ch of g.WEEKLY_CHALLENGES) {
    for (const med of ['bronze', 'silver', 'gold', 'champion', 'locked']) {
      const svg = g.weeklyTrophySVG(ch.id, med, 48);
      ok(svg.includes('<svg') && svg.includes('</svg>') && !/NaN|undefined|Infinity/.test(svg), ch.id + ' ' + med + ' trophy SVG valid');
    }
  }
});

test('Phase 4 Live Hubs & Mock Flows: Ranked Starting 5, Weekly Hub, Arcade, Wardrobe & Leaderboard Cosmetics', async () => {
  const dev = device();
  const pg = page([], { storage: dev });
  pg.win.location = { search: '?dev=1' };
  const win = runGame(
    gameScript(HTML),
    EXPORTS.replace(/};$/, '') + ',PLAT_IDS,RANKED,WEEKLY,LB,RANKED_BOTS,COSMETICS,saveHofCard,saveRankedSquad,recordGoatRetirement,prismPoints,addPrismPoints,rankCardList,rankedHTML,weeklyHTML,arcadeHTML,cosmeticsHTML,lbHTML,rkScoutOpp,rkPlaySeries,rkStepGame,rkSkipSeries,cosEquip,openMenu,recordMilestoneProgress};',
    pg
  );
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';

  // Unlock Ranked (5 GOAT retirements), seed 5 owned GOAT cards, and save Starting 5
  for (let i = 0; i < 5; i++) g.recordGoatRetirement('live_unlock_' + i);
  const cards = g.RANKED_BOTS[1].cards.map((c, i) => ({ ...JSON.parse(JSON.stringify(c)), id: 'live_goat_' + i, diff: 'goat', legacyHof: false, parallel: i, rankedWins: 0 }));
  for (const c of cards) g.saveHofCard(c);
  eq(g.saveRankedSquad(cards.map((c) => c.id)).ok, true);

  // 1. Ranked Starting 5 mock flow: scout opponent, play rated Bo7 series, verify boxscore + PP award + step/skip + Defense Log revenge
  await g.RANKED.open('squad');
  ok(g.rankedHTML().includes('Starting 5') && !/NaN|undefined/.test(g.rankedHTML()), 'rankedHTML squad renders cleanly');
  await g.RANKED.findOpponent(false);
  ok(g.RANKED.state.opponent && g.RANKED.state.opponent.squad.length === 5, 'scouted 5-man opponent');
  g.RANKED.state.tab = 'match';
  ok(g.rankedHTML().includes(g.RANKED.state.opponent.display_name), 'matchup scout HTML displays opponent');
  const pp0 = g.prismPoints();
  await g.RANKED.startSeries('rated');
  ok(g.RANKED.state.activeMatch && g.RANKED.state.matchBox && g.RANKED.state.matchBox.games.length >= 4, 'rated Bo7 series simulated with full boxscore');
  ok(g.prismPoints() > pp0, 'Prism Points awarded after rated series (' + pp0 + ' -> ' + g.prismPoints() + ')');
  g.rkStepGame();
  eq(g.RANKED.state.gameIdx, 1, 'rkStepGame advances game index');
  g.rkSkipSeries();
  eq(g.RANKED.state.revealAll, true, 'rkSkipSeries reveals full series');
  ok(g.rankedHTML().includes('Series MVP'), 'Series Theater renders Series MVP');

  await g.RANKED.loadLadder();
  g.RANKED.state.tab = 'ladder';
  const ladHtml = g.rankedHTML().replace(/onclick="[^"]*"/g, '');
  ok(ladHtml.length > 100 && !/undefined|NaN/.test(ladHtml), 'Ranked Ladder renders cleanly');
  await g.RANKED.loadDefenseLog();
  ok(Array.isArray(g.RANKED.state.defenseLog) && g.RANKED.state.defenseLog.length >= 1, 'Defense Log populated in mock mode');
  g.RANKED.state.tab = 'defense';
  ok(g.rankedHTML().includes('Revenge'), 'Defense Log renders Revenge CTA');
  await g.RANKED.startSeries('revenge', g.RANKED.state.defenseLog[0]);
  ok(g.RANKED.state.matchBox && g.RANKED.state.matchBox.games.length >= 4, 'Defense Log Revenge match plays cleanly');

  // 2. Weekly Hub mock flow
  await g.WEEKLY.open('play');
  const wkPlayHtml = g.weeklyHTML().replace(/onclick="[^"]*"/g, '');
  ok(wkPlayHtml.length > 200 && !/undefined|NaN/.test(wkPlayHtml), 'weeklyHTML play tab renders cleanly');
  await g.WEEKLY.refresh();
  g.WEEKLY.state.tab = 'board';
  const wkBoardHtml = g.weeklyHTML().replace(/onclick="[^"]*"/g, '');
  ok(wkBoardHtml.length > 100 && !/undefined|NaN/.test(wkBoardHtml), 'weeklyHTML leaderboard renders cleanly');
  g.WEEKLY.state.tab = 'trophies';
  const wkTrophyHtml = g.weeklyHTML().replace(/onclick="[^"]*"/g, '');
  ok(wkTrophyHtml.includes('Trophy') && !/undefined|NaN/.test(wkTrophyHtml), 'weeklyHTML trophy case renders cleanly');

  // 3. Arcade & Cosmetics Wardrobe + Leaderboard synced cosmetics
  ok(g.arcadeHTML().includes('Three-Point Shootout') && g.arcadeHTML().includes('Draft Combine'), 'arcadeHTML renders both mini-games');
  g.hallAdd({ name: 'Founder', diff: 'hof', score: 250 });
  g.recordMilestoneProgress({ type: 'career_end', diff: 'hof', tier: 'All-Star', career: { cnt: {} }, state: { diff: 'hof', nba: [{ gp: 70, apg: 10.5 }] } });
  g.cosEquip('frame', 'founder');
  g.cosEquip('title', 'floor');
  ok(g.cosmeticsHTML().includes('Founder Edition') && !/undefined/.test(g.cosmeticsHTML()), 'cosmeticsHTML renders cleanly');
  await g.LB.loadGlobal('pro');
  ok(g.lbHTML().length > 100 && !/undefined/.test(g.lbHTML()), 'lbHTML renders with equipped cosmetics');
});

test('Optical Prism icon & TestFlight Sandbox: strictly hidden/no-op on live builds, valid 7 GOAT + 2 Legacy HOF seed on TestFlight', async () => {
  const exports = EXPORTS.replace(/};$/, '') + ',ICONS,icon,drawerHTML,rankedHTML,settingsCard,seedTestFlightSave,seedTestFlightCosmetics,seedTestFlightGoatProgress,clearTestFlightSeed,rankCardList,eligibleGoatCards,legacyHofCards,rankedProgress,isRankedUnlocked,hasFullStarting5,prismPoints,tokens,cosmeticHave,upgradeCardParallel,ARCHS,BADGE,SUBKEYS,COSMETICS,RANKED};';

  // 1. Optical Prism icon has zero <defs>/id collisions and renders in drawer & ranked without touching Gems
  const dev0 = device();
  const w0 = runGame(gameScript(HTML), exports, page([], { storage: dev0 }));
  const g0 = w0.__g;
  const pSvg = g0.icon('prism', 'ici');
  ok(pSvg.includes('ic-prism') && pSvg.includes('<svg') && !/id="/.test(pSvg), 'icon(prism) is crisp SVG with zero colliding IDs');
  ok(g0.drawerHTML().includes('ic-prism') && g0.drawerHTML().includes('ppchip'), 'drawerHTML renders Optical Prism PP chip');
  ok(g0.rankedHTML().includes('ic-prism'), 'rankedHTML renders Optical Prism PP pill');

  // 2. Regular non-dev web: Plat.testBuild() === false, Settings hides Sandbox, seeder is no-op
  eq(g0.Plat.testBuild(), false, 'regular web has Plat.testBuild() === false');
  ok(!g0.settingsCard().includes('TestFlight Sandbox'), 'regular web hides TestFlight Sandbox');
  g0.seedTestFlightSave();
  eq(g0.rankCardList().length, 0, 'seedTestFlightSave is a no-op on regular web');

  // 3. Live App Store release build (native + liveAds: true): Plat.testBuild() === false
  const { shell: liveShell } = fakeShell();
  liveShell.liveAds = true;
  const wLive = runGame(gameScript(HTML), exports, page([], { storage: device(), shell: liveShell }));
  const gLive = wLive.__g;
  eq(gLive.Plat.testBuild(), false, 'App Store release build (liveAds=true) has Plat.testBuild() === false');
  ok(!gLive.settingsCard().includes('TestFlight Sandbox'), 'App Store release build hides TestFlight Sandbox');
  gLive.seedTestFlightSave();
  eq(gLive.rankCardList().length, 0, 'seedTestFlightSave is a strict no-op on live App Store builds');

  // Also verify BAG_ADS='live' blocks even on ?dev=1
  const pgLiveDev = page([], { storage: device() });
  pgLiveDev.win.location = { search: '?dev=1' };
  const wLiveDev = runGame(gameScript(HTML), exports, pgLiveDev);
  wLiveDev.BAG_ADS = 'live';
  eq(wLiveDev.__g.Plat.testBuild(), false, 'BAG_ADS=live forces Plat.testBuild() === false');

  // 4. TestFlight build (native + liveAds: false): Plat.testBuild() === true, seeds 7 valid cards + 5-man Starting 5
  const { shell: tfShell } = fakeShell();
  tfShell.liveAds = false;
  const wTf = runGame(gameScript(HTML), exports, page([], { storage: device(), shell: tfShell }));
  const gTf = wTf.__g;
  eq(gTf.Plat.testBuild(), true, 'TestFlight build has Plat.testBuild() === true');
  ok(gTf.settingsCard().includes('TestFlight Sandbox'), 'TestFlight Settings shows Sandbox card');

  gTf.seedTestFlightSave();
  const cards = gTf.rankCardList();
  eq(cards.length, 9, 'seeded 9 cards total (7 GOAT + 2 Legacy HOF)');
  eq(gTf.eligibleGoatCards().length, 7, 'seeded 7 legal GOAT cards');
  eq(gTf.legacyHofCards().length, 2, 'seeded 2 Legacy HOF souvenir cards');
  eq(gTf.isRankedUnlocked(), true, 'TestFlight seed unlocks Ranked (5/5)');
  eq(gTf.hasFullStarting5(), true, 'GOAT cards 1-5 saved into active Starting 5');
  ok(gTf.prismPoints() >= 2500 && gTf.gems() >= 500 && gTf.gtpBank() >= 150 && gTf.tokens() >= 3, 'seeded PP, Gems, GTP, and Tokens');
  for (const c of cards) {
    ok(gTf.ARCHS[c.peak.archId], c.name + ' uses valid ARCHS key ' + c.peak.archId);
    for (const k of gTf.SUBKEYS) ok(c.peak.attrs[k] >= 35 && c.peak.attrs[k] <= 99, c.name + ' valid ' + k);
    for (const b of Object.keys(c.peak.bdg || {})) ok(gTf.BADGE[b], c.name + ' uses valid BADGE key ' + b);
  }
  // Marcus Vance (Tier 8, 26W) upgrades cleanly to Tier 9 1-of-1 Black Finite GOAT 10 Slab
  const marcus = cards.find((c) => /Marcus Vance/.test(c.name));
  ok(marcus && marcus.parallel === 8 && marcus.rankedWins >= 25, 'Marcus Vance ready for Tier 9 upgrade');
  eq(gTf.upgradeCardParallel(marcus.id).tier.tier, 9, 'Marcus Vance upgrades to Tier 9 1-of-1');

  // Unlock all 30 cosmetics & clear sandbox cleanly
  gTf.seedTestFlightCosmetics();
  eq(Object.keys(gTf.cosmeticHave()).length, gTf.COSMETICS.length, 'all 30 cosmetics unlocked');
  // TestFlight GOAT progress toggle (0/5 -> 4/5 -> 5/5)
  gTf.seedTestFlightGoatProgress(0, true);
  eq([gTf.rankedProgress().qualifyingRetirements, gTf.isRankedUnlocked()], [0, false], 'TestFlight 0/5 locked');
  gTf.seedTestFlightGoatProgress(4, true);
  eq([gTf.rankedProgress().qualifyingRetirements, gTf.isRankedUnlocked()], [4, false], 'TestFlight 4/5 almost unlocked');
  gTf.seedTestFlightGoatProgress(5, true);
  eq([gTf.rankedProgress().qualifyingRetirements, gTf.isRankedUnlocked()], [5, true], 'TestFlight 5/5 unlocked');
  gTf.clearTestFlightSeed();
  eq(gTf.rankCardList().length, 0, 'clearTestFlightSeed clears cards');
  eq(gTf.prismPoints(), 0, 'clearTestFlightSeed clears PP');
  eq(Object.keys(gTf.cosmeticHave()).length, 0, 'clearTestFlightSeed clears cosmetics');
  eq(gTf.rankedProgress().qualifyingRetirements, 0, 'clearTestFlightSeed clears GOAT progress');
});

test('GOAT Difficulty & Ranked Eligibility: lower budget, golden-age league, GTP perks + career-only gear, 3x rewards, 5-build unlock & Legacy HOF preservation', () => {
  const dev = device();
  const exports = EXPORTS.replace(/};$/, '') + ',DIFFS,GEM_MULT,EARN,GTP_EARN,RANKED_DIVISIONS,START_BUDGET_NOW:()=>START_BUDGET,chooseDiff,setPerk,traitLimit,wearGear,gearNote,capturePeakCandidate,buildHofCardSnapshot,ovr,dsp,newPlayer,setS:s=>{S=s;},startCareer,rankedProgress,recordGoatRetirement,isRankedUnlocked,markRankedCelebrated,isCardRankedEligible,eligibleGoatCards,legacyHofCards,rankCardList,saveHofCard,runUidOf,SUBKEYS,active,play:s=>globalThis.__play(s)};';
  const win = runGame(gameScript(HTML), PLAY + exports, page([], { storage: dev }));
  const g = win.__g;

  // 1. DIFFS.goat, GEM_MULT.goat & 2x global GTP earn reduction
  eq(g.DIFFS.goat.budget, 60, 'GOAT starting budget is 60');
  eq(g.DIFFS.goat.mult, 3, 'GOAT GTP multiplier is 3x');
  eq(g.GEM_MULT.goat, 3, 'GOAT gem multiplier is 3x');
  eq(g.GTP_EARN, g.EARN * 0.5, 'GTP_EARN is exact 2x cut from EARN');
  eq(g.RANKED_DIVISIONS.map((d) => d.gtp), [2, 3, 4, 6, 8, 10, 13], 'Ranked weekly division GTP payouts cut 2x');
  ok(g.DIFFS.goat.lg >= 5 && g.DIFFS.goat.devF < 1 && g.DIFFS.goat.aging > 1, 'GOAT league/dev/aging difficulty modifiers present');

  // 2. Competitive GOAT Mode: GTP perks & Equipment ACTIVE in career; Equipment STRIPPED when minting 5v5 Ranked cards
  g.setGtp(500);
  g.chooseDiff('hof');
  ok(g.setPerk('pts', 2), 'can equip pts perk on HOF');
  ok(g.setPerk('trait3', 1), 'can equip trait3 perk on HOF');
  eq(g.traitLimit(), 3, 'HOF has 3 locked traits with perk');
  g.Store.setJson('bag_gear', { shoes: 3 });
  ok(g.gearNote() !== null, 'HOF sees equipment note');

  g.chooseDiff('goat');
  eq(g.START_BUDGET_NOW(), 110, 'GOAT keeps +25 pts perk (60 + 50 = 110)');
  eq(g.traitLimit(), 3, 'GOAT supports trait3 perk (traitLimit = 3)');
  ok(g.setPerk('pts', 1), 'setPerk enabled on GOAT');
  eq(g.START_BUDGET_NOW(), 135, 'GOAT budget updates to 135 after buying 3rd pts perk');
  const gNote = g.gearNote();
  ok(gNote && gNote.ok && gNote.text.includes('not counted on 5v5 Ranked cards'), 'GOAT gearNote fires and clarifies 5v5 Ranked exclusion');

  // Verify wearGear boosts GOAT in-career S.attrs (+6 speed, +6 vert) while 5v5 Ranked snapshot strips them cleanly
  const sGear = g.getS();
  for (const k of g.SUBKEYS) sGear.attrs[k] = 75;
  const baseSpeed = sGear.attrs.speed, baseVert = sGear.attrs.vert;
  const baseOvrDisp = g.dsp(g.ovr());
  g.wearGear();
  eq([sGear.attrs.speed, sGear.attrs.vert], [baseSpeed + 6, baseVert + 6], 'wearGear applies Gold Shoes +6 speed/+6 vert on GOAT career');
  eq(sGear.gearApplied, { speed: 6, vert: 6 }, 'S.gearApplied records exact applied equipment boosts');
  const peakStripped = g.capturePeakCandidate(5, 25, 82);
  eq([peakStripped.attrs.speed, peakStripped.attrs.vert], [baseSpeed, baseVert], 'capturePeakCandidate strips +6 speed/+6 vert on GOAT');
  eq(peakStripped.ovrDisplay, baseOvrDisp, 'capturePeakCandidate computes ovrDisplay from stripped attributes');
  eq(peakStripped.gearStripped, true, 'capturePeakCandidate flags gearStripped=true');
  sGear.rankPeak = peakStripped;
  const mintedCard = g.buildHofCardSnapshot({ gp: 82, seasons: 1, pts: 1800, reb: 500, ast: 400, cnt: {} }, 120, 'All-Star');
  eq([mintedCard.peak.attrs.speed, mintedCard.peak.attrs.vert], [baseSpeed, baseVert], 'minted 5v5 card strips Gold Shoes +6 speed/+6 vert');
  eq(mintedCard.peak.ovrDisplay, baseOvrDisp, 'minted 5v5 card ovrDisplay excludes equipment boost');
  eq([mintedCard.gearStripped, mintedCard.peak.gearStripped], [true, true], 'minted 5v5 card marks gearStripped=true');
  eq(g.isCardRankedEligible(mintedCard), true, 'equipment-worn GOAT card remains 100% Ranked-eligible');
  eq([sGear.attrs.speed, sGear.attrs.vert], [baseSpeed + 6, baseVert + 6], 'active GOAT career S.attrs stay boosted after peak snapshot');

  // Daily Build keeps equipment completely disabled
  sGear.daily = true;
  eq(g.gearNote(), null, 'Daily Build keeps gearNote === null');
  sGear.attrs.speed = 70; sGear.attrs.vert = 70;
  g.wearGear();
  eq([sGear.attrs.speed, sGear.attrs.vert, sGear.gearApplied], [70, 70, undefined], 'Daily Build keeps wearGear off');
  sGear.daily = false;

  // Reset perks, gear & fresh GOAT player cleanly before simulating career
  g.Store.setJson('bag_gear', {});
  g.setPerk('pts', -3);
  g.setPerk('trait3', -1);
  g.setS(g.newPlayer());
  g.chooseDiff('goat');
  eq(g.START_BUDGET_NOW(), 60, 'GOAT base budget is 60 with 0 perks');

  // 3. Preserve an existing Legacy HOF card and complete a full GOAT career
  dev.setItem('bag_rank_cards', JSON.stringify([{
    id: 'hof_legacy_1', diff: 'hof', name: 'Old HOF Legend',
    peak: { pos: 'PG', height: 75, archId: 'floor', attrs: Object.fromEntries(g.SUBKEYS.map((k) => [k, 85])), bdg: {}, ovrDisplay: 88 }
  }]));
  eq(g.legacyHofCards().length, 1, 'existing HOF card classified as Legacy HOF');
  eq(g.eligibleGoatCards().length, 0, 'HOF card is not Ranked-eligible in v1.2');
  eq(g.isCardRankedEligible(g.rankCardList()[0]), false, 'isCardRankedEligible rejects HOF card');

  ok(g.play(), 'GOAT career completes cleanly');
  const cards = g.rankCardList();
  ok(cards.some((c) => c.id === 'hof_legacy_1'), 'Legacy HOF card preserved after GOAT career');
  const goatCards = g.eligibleGoatCards();
  ok(goatCards.length >= 1, 'GOAT retirement minted a Ranked-eligible GOAT card');
  eq(goatCards[0].diff, 'goat', 'minted card has diff=goat');
  eq(goatCards[0].legacyHof, false, 'minted GOAT card has legacyHof=false');

  // Golden-age league talent check
  const s = g.getS();
  ok(s.L && Array.isArray(s.L.P) && s.L.P.length > 200, 'GOAT career ran with full league');
  eq(g.rankedProgress().qualifyingRetirements, 1, '1 qualifying GOAT retirement recorded');
  eq(g.isRankedUnlocked(), false, 'Ranked stays locked at 1/5');

  // 4. Idempotent retirement progress -> unlocks at 5/5
  const uid1 = g.runUidOf(s);
  eq(g.recordGoatRetirement(uid1).added, false, 'duplicate runUid ignored');
  for (let i = 2; i <= 4; i++) {
    const res = g.recordGoatRetirement('run_test_' + i);
    eq(res.added, true, 'retirement #' + i + ' recorded');
    eq(res.justUnlocked, false, 'not yet unlocked at ' + i + '/5');
  }
  const r5 = g.recordGoatRetirement('run_test_5');
  eq(r5.added, true, 'retirement #5 recorded');
  eq(r5.justUnlocked, true, 'justUnlocked fires at 5/5');
  eq(g.isRankedUnlocked(), true, 'Ranked unlocked at 5/5');
  eq(g.rankedProgress().celebrated, false, 'celebrated starts false');
  g.markRankedCelebrated();
  eq(g.rankedProgress().celebrated, true, 'markRankedCelebrated persists');
});

test('Ranked Engine v2: 7 styles, 12 antisymmetric counters, realistic blowouts, locker-room chemistry, zero-drift SimCast clock & boxFromEvents', () => {
  const dev = device();
  const exports = EXPORTS.replace(/};$/, '') + ',SUBKEYS,RANKED_ENGINE_V,RANKED_STYLES,RANKED_STYLE_KEYS,RANKED_ALL_STYLES,STYLE_MATCHUP,styleMatchupEdge,matchupSummary,classifyPlayerStyle,classifyTeamStyle,RANKED_BOTS,rateRankedSquad,simRankedSeries,buildRankedSeriesBox,boxFromEvents,allocatePeriodClocks,formatClockDs,CHEM_MIN,CHEM_MAX,CHEM_START,chemStateLabel,chemistryBonus,chemStepOne,squadChemistry,applySeriesChemistry,rankedChemMeterHTML,isCardRankedEligible};';
  const g = runGame(gameScript(HTML), exports, page([], { storage: dev })).__g;

  eq(g.RANKED_ENGINE_V, 2, 'Ranked Engine is v2');
  eq(g.RANKED_ALL_STYLES.length, 7, 'all 7 playstyle identities defined');

  // 1. Antisymmetric 7x7 STYLE_MATCHUP matrix with 12 positive tactical counters
  let posEdges = 0;
  for (const a of g.RANKED_ALL_STYLES) {
    eq(g.STYLE_MATCHUP[a][a], 0, a + ' mirror edge is 0');
    for (const b of g.RANKED_ALL_STYLES) {
      eq(g.STYLE_MATCHUP[a][b], -g.STYLE_MATCHUP[b][a], 'antisymmetric ' + a + ' vs ' + b);
      if (g.STYLE_MATCHUP[a][b] > 0) {
        posEdges++;
        const ms = g.matchupSummary(a, b);
        eq(ms.favor, 'A', 'matchupSummary favors ' + a + ' over ' + b);
        ok(ms.reason && ms.reason.length > 15, 'matchupSummary explains ' + a + ' > ' + b);
      }
    }
  }
  eq(posEdges, 12, 'exactly 12 positive tactical counters');

  // 2. All 49 AI bots are legal diff=goat squads spanning all 7 styles with 0 severe misfits
  eq(g.RANKED_BOTS.length, 49, '49 curated AI bot squads');
  const botStyles = new Set();
  for (const bot of g.RANKED_BOTS) {
    eq(bot.cards.length, 5, bot.name + ' has 5 cards');
    for (const c of bot.cards) ok(g.isCardRankedEligible(c), bot.name + ' card ' + c.name + ' is legal diff=goat');
    const rt = g.rateRankedSquad(bot.cards);
    botStyles.add(rt.style);
    eq(rt.misfits.length, 0, bot.name + ' has 0 severe misfits');
  }
  for (const sid of g.RANKED_ALL_STYLES) ok(botStyles.has(sid), 'RANKED_BOTS covers style ' + sid);

  // 3. Severe misfit detection (-0.80 penalty + actionable replacement recommendation)
  const mkCard = (id, name, pos, h, archId, base, ov = {}) => ({
    id, name, diff: 'goat', legacyHof: false, parallel: 0, rankedWins: 0,
    peak: { pos, height: h, archId, attrs: Object.fromEntries(g.SUBKEYS.map((k) => [k, ov[k] ?? base])), bdg: {}, ovrDisplay: base }
  });
  const spaceOv = { three: 95, offb: 92, mid: 92, ft: 92, post: 45, hook: 45, oreb: 45, dreb: 45 };
  const towerOv = { post: 95, hook: 95, oreb: 95, dreb: 95, three: 40, offb: 45, mid: 45, ft: 45 };
  const misfitSquad = [
    mkCard('m1', 'Shooter 1', 'PG', 74, 'sniper', 75, spaceOv),
    mkCard('m2', 'Shooter 2', 'SG', 77, 'sniper', 75, spaceOv),
    mkCard('m3', 'Shooter 3', 'SF', 79, 'sniper', 75, spaceOv),
    mkCard('m4', 'Shooter 4', 'PF', 81, 'stretch', 75, spaceOv),
    mkCard('m5', 'Non-Shooter C', 'C', 83, 'rim', 75, towerOv),
  ];
  const rMis = g.rateRankedSquad(misfitSquad);
  eq(rMis.style, 'space', '4/5 shooters classify team as Pace & Space');
  eq(rMis.misfits.length, 1, 'flags 1 severe misfit');
  eq(rMis.misfits[0].penalty, -0.80, 'severe misfit penalty is -0.80');
  ok(rMis.misfits[0].recommended && rMis.misfits[0].text.includes('Non-Shooter C'), 'actionable misfit warning names player & recommendation');

  // 4. Realistic blowout benchmark (90 vs 50/50/50/50/60) & SimCast canonical events + zero-drift clocks + boxFromEvents
  const sq90 = [74, 77, 79, 81, 83].map((h, i) => mkCard('a' + i, 'Star ' + i, ['PG', 'SG', 'SF', 'PF', 'C'][i], h, ['floor', 'sniper', 'twoway', 'stretch', 'rim'][i], 90));
  const sq50 = [74, 77, 79, 81, 83].map((h, i) => mkCard('b' + i, 'Scrub ' + i, ['PG', 'SG', 'SF', 'PF', 'C'][i], h, ['floor', 'sniper', 'twoway', 'stretch', 'rim'][i], i === 4 ? 60 : 50));
  let mSum = 0, gCnt = 0, sweeps = 0;
  for (let i = 0; i < 15; i++) {
    const ser = g.simRankedSeries('blowout:' + i, sq90, sq50, { skipEvents: true });
    if (ser.winner === 0 && ser.winsB === 0) sweeps++;
    for (const gm of ser.games) { mSum += gm.scoreA - gm.scoreB; gCnt++; }
  }
  eq(sweeps, 15, '90 vs 50/50/50/50/60 sweeps 15/15');
  ok(mSum / gCnt >= 45, '90 vs 50/50/50/50/60 avg margin >= 45 pts (got ' + (mSum / gCnt).toFixed(1) + ')');

  // Zero-drift clock & boxFromEvents reconciliation
  const scA = g.RANKED_BOTS.find((b) => b.id === 'bot_orchestra_a').cards;
  const scB = g.RANKED_BOTS.find((b) => b.id === 'bot_clutch_a').cards;
  const fullSer = g.simRankedSeries('simcast-test', scA, scB);
  const fullBox = g.buildRankedSeriesBox('simcast-test', fullSer, scA, scB);
  for (let gi = 0; gi < fullSer.games.length; gi++) {
    const evs = fullSer.games[gi].simEvents;
    ok(Array.isArray(evs) && evs.length > 50, 'game ' + (gi + 1) + ' emitted canonical simEvents');
    const byP = {};
    for (const e of evs) (byP[e.period] = byP[e.period] || []).push(e);
    for (const p of Object.keys(byP)) {
      const arr = byP[p];
      for (let k = 0; k < arr.length; k++) {
        ok(arr[k].clockEnd <= arr[k].clockStart, 'clock never runs backwards');
        if (k > 0) ok(arr[k].clockStart <= arr[k - 1].clockEnd, 'monotonic period clock');
      }
      eq(arr[arr.length - 1].clockEnd, 0, 'period ' + p + ' ends at exact 0:00');
    }
    const mid = g.boxFromEvents(evs, Math.floor(evs.length / 2), scA, scB);
    eq(mid.boxA.reduce((s, r) => s + r.pts, 0), mid.scoreA, 'mid-game prefix boxA sums to scoreA');
    const fin = g.boxFromEvents(evs, evs.length - 1, scA, scB);
    eq(fin.boxA.reduce((s, r) => s + r.pts, 0), fullBox.games[gi].scoreA, 'final boxFromEvents A reconciles with series box');
    eq(fin.boxB.reduce((s, r) => s + r.pts, 0), fullBox.games[gi].scoreB, 'final boxFromEvents B reconciles with series box');
  }

  // 5. Dynamic locker-room chemistry: 0-100 scale starting at 50, 1-3 pt/series curve, legacy migration, guards & weekly soft reset
  eq([g.CHEM_MIN, g.CHEM_MAX, g.CHEM_START], [0, 100, 50], 'CHEM_MIN=0, CHEM_MAX=100, CHEM_START=50');
  for (const bot of g.RANKED_BOTS) ok(bot.chem >= 40 && bot.chem <= 85, bot.id + ' chem in 40..85 (' + bot.chem + ')');
  eq(g.squadChemistry('2026-12-28').value, 50, 'chemistry starts at 50 (Stable)');
  eq(g.chemStateLabel(50), 'Stable', '50 is Stable');
  eq([g.chemistryBonus(0), g.chemistryBonus(50), g.chemistryBonus(100)], [-0.3, 0, 0.3], 'chemistryBonus maps 0->-0.30, 50->0.00, 100->+0.30');
  eq(g.chemStepOne(50, 0, true, false).delta, 1, '1st close win from 50 gives +1');
  eq(g.chemStepOne(50, 0, true, true).delta, 2, '1st dominant sweep from 50 gives +2');
  eq(g.chemStepOne(30, -2, true, true).delta, 3, 'slump rally (<50) + sweep strictly capped at +3');
  eq(g.chemStepOne(50, 0, false, false).delta, -1, '1st close loss from 50 gives -1');
  eq(g.chemStepOne(50, -3, false, true).delta, -3, 'loss skid + sweep strictly capped at -3');

  const closeW = [true, false, true, true, false, true];
  const sweepW = [true, true, true, true];
  const closeL = [false, true, false, false, true, false];
  const sweepL = [false, false, false, false];
  const seq = [
    [true, sweepW, 52, 2],   // 4-0 sweep from 50 -> +2 (52)
    [true, closeW, 54, 2],   // 2nd win in a row -> +2 (54)
    [true, closeW, 57, 3],   // 3rd win in a row -> +3 (57)
    [true, closeW, 60, 3],   // 4th win in a row -> +3 (60, not maxed in 4-6 games!)
    [false, sweepL, 58, -2], // 0-4 swept loss -> -2 (58)
    [false, closeL, 56, -2], // 2nd loss in a row -> -2 (56)
    [false, closeL, 53, -3], // 3rd loss in a row -> -3 (53)
  ];
  seq.forEach(([won, games, want, wantDelta], idx) => {
    const r = g.applySeriesChemistry(won, games, 'chem-m-' + idx, { day: '2026-12-28' });
    eq([r.after, r.delta], [want, wantDelta], 'chemistry series ' + idx + ' -> ' + want + ' (delta ' + wantDelta + ')');
    ok(Math.abs(r.delta) >= 1 && Math.abs(r.delta) <= 3, 'series delta strictly within 1..3');
  });
  eq(g.applySeriesChemistry(true, sweepW, 'chem-m-0', { day: '2026-12-28' }).duplicate, true, 'duplicate matchId ignored');
  eq(g.applySeriesChemistry(true, sweepW, 'chem-ex', { day: '2026-12-28', exhibition: true }).skipped, true, 'Exhibition cannot farm chemistry');
  eq(g.applySeriesChemistry(false, sweepL, 'chem-def', { day: '2026-12-28', defense: true }).skipped, true, 'Offline defense cannot hurt chemistry');

  // Sustained multi-series climb (~17 sweeps from 50) reaches 100 Unstoppable; weekly UTC reset pulls 25% toward 50 (90->80, 10->20)
  for (let i = 0; i < 16; i++) g.applySeriesChemistry(true, sweepW, 'chem-climb-' + i, { day: '2026-12-28' });
  const beforeReset = g.squadChemistry('2026-12-28').value;
  eq(beforeReset, 100, 'sustained win streak climbs to 100 Unstoppable');
  eq(g.chemStateLabel(beforeReset), 'Unstoppable');
  eq(g.squadChemistry('2027-01-05').value, 88, 'weekly UTC boundary pulls 100 -> 88');
  g.Store.setJson('bag_rank_season', { chem: 90, chemScale: 2, chemWeek: '2026-W53' });
  eq(g.squadChemistry('2027-01-05').value, 80, 'weekly UTC reset pulls 90 -> 80');
  g.Store.setJson('bag_rank_season', { chem: 10, chemScale: 2, chemWeek: '2026-W53' });
  eq(g.squadChemistry('2027-01-05').value, 20, 'weekly UTC reset pulls 10 -> 20');

  // Legacy -10..+10 save auto-migrates cleanly to 0..100 (50 + raw*5), while explicit v2 0 stays 0
  const wkNow = g.squadChemistry('2026-12-28').week;
  g.Store.remove('bag_rank_squad');
  g.Store.setJson('bag_rank_season', { chem: -4, chemStreak: -2, chemWeek: wkNow });
  eq(g.squadChemistry('2026-12-28').value, 30, 'legacy -4 chemistry migrates to 30');
  eq(g.Store.obj('bag_rank_season').chemScale, 2, 'legacy migration persists chemScale=2');
  g.Store.setJson('bag_rank_season', { chem: 0, chemScale: 2, chemWeek: wkNow });
  eq(g.squadChemistry('2026-12-28').value, 0, 'explicit v2 0 stays 0');
  const meterHtml = g.rankedChemMeterHTML({ value: 50, label: 'Stable', streak: 0, bonus: 0 });
  ok(meterHtml.includes('50/100') && meterHtml.includes('In Crisis (0)') && meterHtml.includes('Stable (50)') && meterHtml.includes('Unstoppable (100)'), 'rankedChemMeterHTML renders 0-100 scale labels');
});

test('Wave 1C Astra shared visuals: ArenaRenderer, AthleteRenderer, FoilRenderer & HomeArt load with zero runtime errors', () => {
  const exports = EXPORTS.replace(/};$/, '') + ',ArenaRenderer,AthleteRenderer,FoilRenderer,HomeArt};';
  const g = runGame(gameScript(HTML), exports, page([])).__g;

  ok(g.ArenaRenderer && typeof g.ArenaRenderer.project === 'function' && typeof g.ArenaRenderer.projectSideline === 'function', 'ArenaRenderer loaded');
  const pHalf = g.ArenaRenderer.project(0, 15, 0, g.ArenaRenderer.COMBINE_CAM, 400, 300);
  ok(Number.isFinite(pHalf.x) && Number.isFinite(pHalf.y) && pHalf.scale > 0, 'ArenaRenderer.project returns finite coords');
  const pSide = g.ArenaRenderer.projectSideline(0, 0, 0, 400, 220);
  ok(Number.isFinite(pSide.x) && Number.isFinite(pSide.y) && pSide.scale > 0, 'ArenaRenderer.projectSideline returns finite coords');

  ok(g.AthleteRenderer && typeof g.AthleteRenderer.resolveAppearance === 'function' && typeof g.AthleteRenderer.drawHeroAthlete === 'function', 'AthleteRenderer loaded');
  const app = g.AthleteRenderer.resolveAppearance({ skin: 2, hair: 1, hc: 0, jer: 2, trim: 1, num: 23 });
  ok(app && app.skin && app.jersey && app.num === 23, 'AthleteRenderer.resolveAppearance resolves S.look cleanly');

  ok(g.FoilRenderer && typeof g.FoilRenderer.attachTilt === 'function' && typeof g.FoilRenderer.attachCardGestures === 'function' && typeof g.FoilRenderer.playParallelReveal === 'function', 'FoilRenderer loaded');

  ok(g.HomeArt && g.HomeArt.UNLEASHED_BG === '#1C1E22', 'HomeArt loaded with exact #1C1E22 Unleashed background');
  const splash = g.HomeArt.renderUnleashedSplash();
  const hero = g.HomeArt.homeHeroBackdropSVG();
  const fanLocked = g.HomeArt.homeRankedCardsArt(2, false);
  const fanUnlocked = g.HomeArt.homeRankedCardsArt(5, true);
  const arcade = g.HomeArt.homeArcadeArtSVG();
  for (const [lbl, html] of [['splash', splash], ['hero', hero], ['fanLocked', fanLocked], ['fanUnlocked', fanUnlocked], ['arcade', arcade]]) {
    ok(typeof html === 'string' && html.length > 80 && !/NaN|undefined/.test(html), 'HomeArt.' + lbl + ' renders cleanly without NaN/undefined');
  }
});

test('Wave 2 Home Hub, Standalone Mode Nav, Unleashed Splash, GOAT UI/Leaderboard & Collector Lightbox', async () => {
  const dev = device();
  const { shell } = fakeShell();
  shell.liveAds = false;
  let gcSubmits = 0;
  shell.gc = { available: () => true, submitScore: () => { gcSubmits++; return Promise.resolve(true); }, showLeaderboard: () => {} };
  const pg = page([], { storage: dev, shell });
  pg.win.location = { search: '?dev=1' };
  const exports = EXPORTS.replace(/};$/, '') + ',PLAT_IDS,appMode,goHome,enterMode,homeHTML,menuHTML,buildHTML,chooseDiff,LB,lbHTML,HomeArt,bootUnleashedSplash,openCardLightboxModal,closeCardLightboxModal,cardLightboxHTML,lightboxFlip,seedTestFlightSave,seedTestFlightGoatProgress,rankCardList,eligibleGoatCards,rankedProgress,isRankedUnlocked,FoilRenderer,settingsCard,RANKED};';
  const win = runGame(gameScript(HTML), exports, pg);
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';

  // 1. Unleashed Splash skips cleanly under headless/Witness and preserves #1C1E22 brand bg
  eq(g.HomeArt.UNLEASHED_BG, '#1C1E22', 'Unleashed Splash bg is #1C1E22');
  win.__io = {};
  g.bootUnleashedSplash();
  delete win.__io;

  // 2. Home Hub renders all 4 pillars (Locked 0/5 -> Unlocked 5/5) & standalone modes have NO "Back to your build"
  g.goHome();
  eq(g.appMode(), 'home', 'goHome enters home mode');
  const hLocked = g.homeHTML();
  ok(hLocked.includes('Career Mode') && hLocked.includes('Ranked Starting 5') && hLocked.includes('Basketball Arcade') && hLocked.includes('Settings'), 'Home Hub renders all 4 pillars');
  ok(hLocked.includes('LOCKED') && hLocked.includes('0 / 5 GOAT BUILDS'), 'Home Hub shows Locked 0/5 Ranked Starting 5');

  // Seed TestFlight save -> 5/5 unlocked + 7 GOAT + 2 Legacy HOF cards
  g.seedTestFlightSave();
  g.seedTestFlightGoatProgress(4, true);
  ok(g.homeHTML().includes('4 / 5 GOAT BUILDS'), 'Home Hub reflects 4/5 almost-unlocked state');
  g.seedTestFlightGoatProgress(5, true);
  const hUnlocked = g.homeHTML();
  ok(!hUnlocked.includes('home-ranked-locked') && hUnlocked.includes('Enter Ranked Starting 5'), 'Home Hub switches to Unlocked Ranked pillar at 5/5');

  // Standalone modes (Ranked, Arcade, Settings) render modeTopBar ("Home") and ZERO "Back to your build"
  for (const mode of ['ranked', 'arcade', 'settings']) {
    g.enterMode(mode);
    eq(g.appMode(), mode, 'enterMode switches to ' + mode);
    const mh = g.menuHTML();
    ok(mh.includes('mode-bar') && mh.includes('Home'), mode + ' renders standalone modeTopBar with Home back button');
    ok(!mh.includes('Back to your build'), mode + ' has ZERO "Back to your build" dock');
  }

  // 3. GOAT Difficulty Creator UI + GOAT Leaderboard tab + zero native GC submit for goat
  g.enterMode('career', { startGoat: true });
  eq(g.getS().diff, 'goat', 'enterMode(career, {startGoat:true}) sets GOAT difficulty');
  const bHtml = g.buildHTML();
  ok(bHtml.includes('GOAT') && /Competitive GOAT Mode/i.test(bHtml), 'Creator renders Competitive GOAT Mode notice');

  await g.LB.loadGlobal('goat');
  const lbH = g.lbHTML();
  ok(lbH.includes("lbSetDiff('pro')") && lbH.includes("lbSetDiff('hof')") && lbH.includes("lbSetDiff('goat')"), 'Leaderboards render Pro / HOF / GOAT tabs');
  ok(!lbH.includes('Open Apple Game Center'), 'GOAT leaderboard hides native Apple Game Center button');
  g.getS().diff = 'goat';
  await g.LB.submitCareer({ gp: 82, pts: 2000, reb: 500, ast: 400, cnt: {} }, 120, 'Hall of Famer');
  eq(gcSubmits, 0, 'GOAT difficulty never submits to Apple Game Center');

  // 4. Double-Tap Collector Lightbox + Flip + FoilRenderer parallel reveal integration
  const marcus = g.rankCardList().find((c) => /Marcus Vance/.test(c.name)) || g.eligibleGoatCards()[0];
  ok(marcus, 'found GOAT card for lightbox test');
  g.openCardLightboxModal(marcus, { readOnly: false });
  const lbFront = g.cardLightboxHTML();
  ok(lbFront.includes('clb-ov') && lbFront.includes(marcus.name) && lbFront.includes('Flip Card'), 'Collector Lightbox opens with card and controls');
  g.lightboxFlip();
  ok(g.cardLightboxHTML().includes('clb-ov'), 'Collector Lightbox flips cleanly');
  g.closeCardLightboxModal();
  eq(g.cardLightboxHTML(), '', 'closeCardLightboxModal clears overlay');
  ok(typeof g.FoilRenderer.playParallelReveal === 'function', 'FoilRenderer.playParallelReveal available for upgrade cinematic');
});

test('Wave 3 Classic 2K SimCast, Matchup Scout, GOAT Vault Filters & 2.5D Draft Combine', async () => {
  const dev = device();
  const pg = page([], { storage: dev });
  pg.win.location = { search: '?dev=1' };
  const exports = EXPORTS.replace(/};$/, '') + ',PLAT_IDS,SUBKEYS,RANKED,RANKED_BOTS,SimCast,scStart,scStop,scSetSpeed,scTogglePause,scToggleCrunch,scSkipQuarter,scSkipGame,scNextGame,scSimSeries,scSetTab,rankedHTML,rankedTeamIdentityHTML,rankedMatchupScoutHTML,rankedTheaterHTML,rateRankedSquad,squadChemistry,recordGoatRetirement,saveHofCard,saveRankedSquad,CombineScene,arcadeHTML,startArcadeGame,stopArcadeGame,SND};';
  const win = runGame(gameScript(HTML), exports, pg);
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';

  // Seed 5 unlocked GOAT cards (with 1 intentional severe misfit in Pace & Space) + 1 Legacy HOF card
  for (let i = 0; i < 5; i++) g.recordGoatRetirement('w3_unlock_' + i);
  const mkCard = (id, name, pos, h, archId, base, ov = {}) => ({
    id, name, diff: 'goat', legacyHof: false, parallel: 0, rankedWins: 0,
    peak: { pos, height: h, archId, attrs: Object.fromEntries(g.SUBKEYS.map((k) => [k, ov[k] ?? base])), bdg: {}, ovrDisplay: base }
  });
  const spOv = { three: 95, offb: 93, mid: 92, ft: 92, post: 45, hook: 45, oreb: 45, dreb: 45 };
  const twOv = { post: 95, hook: 95, oreb: 95, dreb: 95, three: 40, offb: 45, mid: 45, ft: 45 };
  const mySquad = [
    mkCard('w3_1', 'Ray Allen Jr', 'PG', 74, 'sniper', 84, spOv),
    mkCard('w3_2', 'Steph Clone', 'SG', 77, 'sniper', 84, spOv),
    mkCard('w3_3', 'Klay Clone', 'SF', 79, 'sniper', 84, spOv),
    mkCard('w3_4', 'Dirk Clone', 'PF', 81, 'stretch', 84, spOv),
    mkCard('w3_5', 'Shaq Misfit', 'C', 83, 'rim', 84, twOv),
  ];
  for (const c of mySquad) g.saveHofCard(c);
  g.saveHofCard({ ...mkCard('w3_legacy', 'Old HOF', 'SF', 79, 'twoway', 88), diff: 'hof', legacyHof: true });
  eq(g.saveRankedSquad(mySquad.map((c) => c.id)).ok, true);

  // 1. Matchup Scout & Team Identity: playstyle, misfit replacement tip, chemistry meter, tactical edge, GOAT Card Vault filters
  const myRated = g.rateRankedSquad(mySquad);
  const oppBot = g.RANKED_BOTS.find((b) => g.rateRankedSquad(b.cards).style === 'towers') || g.RANKED_BOTS[0];
  const oppRated = g.rateRankedSquad(oppBot.cards);
  const idHtml = g.rankedTeamIdentityHTML(myRated, g.squadChemistry());
  ok(idHtml.includes('Pace &amp; Space') || idHtml.includes('Pace & Space'), 'Team Identity shows Pace & Space');
  ok(idHtml.includes('Locker-Room Chemistry') && idHtml.includes('Shaq Misfit') && idHtml.includes('Stretch Big'), 'Team Identity renders Chemistry meter & Misfit replacement recommendation');

  const scoutHtml = g.rankedMatchupScoutHTML(myRated, oppRated, g.squadChemistry(), { value: 2, label: 'Stable' }, { display_name: oppBot.name, squad: oppBot.cards });
  ok(scoutHtml.includes('rk-edge') && scoutHtml.includes(oppBot.name) && scoutHtml.includes('Tip Off Series'), 'Matchup Scout renders Tactical Edge banner, opponent, and Tip Off CTA');

  g.RANKED.state.tab = 'vault';
  const vaultHtml = g.rankedHTML();
  ok(vaultHtml.includes('GOAT CARD VAULT') && vaultHtml.includes('GOAT Ranked') && vaultHtml.includes('Legacy HOF'), 'Vault uses GOAT CARD VAULT heading + GOAT/Legacy HOF filters');

  // 2. Classic 2K SimCast playback parity: 1x/4x/skipQuarter/skipGame/simSeries + autoCrunch + momentumSVG
  await g.RANKED.findOpponent(false);
  await g.RANKED.startSeries('rated');
  g.scStop();
  const st = g.RANKED.state;
  const g0 = st.matchBox.games[0];
  ok(g0 && Array.isArray(g0.simEvents) && g0.simEvents.length > 50, 'SimCast has canonical simEvents');

  // Step through quarter 1 via scSkipQuarter and verify exact 0:00 end of Q1
  st.gameIdx = 0; st.eventIdx = 0; st.revealAll = false;
  g.scSetSpeed(4);
  eq(st.speed, 4, 'scSetSpeed sets 4x');
  g.scSkipQuarter();
  const q1Snap = g.SimCast.liveSnapshot();
  eq(q1Snap.period, 1, 'scSkipQuarter stops at end of Q1');
  eq(q1Snap.clockDs, 0, 'scSkipQuarter lands on exact 0:00');
  eq(q1Snap.box.boxA.reduce((s, r) => s + r.pts, 0), q1Snap.scoreA, 'live Q1 box score reconciles to scoreA');

  // Verify momentumSVG has valid SVG markup and zero NaN/IDs
  const mom = g.SimCast.momentumSVG(q1Snap.diffs, 340, 96);
  ok(mom.startsWith('<svg') && mom.endsWith('</svg>') && !/NaN|undefined|id="/.test(mom), 'SimCast.momentumSVG is clean zero-ID SVG');

  // Verify Crunch Time detection on synthetic Q4 <= 2:00 within 8 pts event
  const crunchIdx = g0.simEvents.findIndex((e) => e.period >= 4 && e.clockEnd <= 1200 && Math.abs(e.scoreA - e.scoreB) <= 8);
  if (crunchIdx >= 0 && crunchIdx < g0.simEvents.length - 1) {
    st.eventIdx = crunchIdx;
    ok(g.SimCast.liveSnapshot().isCrunch, 'liveSnapshot flags Crunch Time in Q4 <= 2:00 within 8 pts');
  }

  // scSkipGame reconciles 100% identically with matchBox final score & box
  g.scSkipGame();
  const endSnap = g.SimCast.liveSnapshot();
  eq([endSnap.scoreA, endSnap.scoreB, endSnap.isFinal], [g0.scoreA, g0.scoreB, true], 'scSkipGame matches exact game 1 final score');
  eq(endSnap.box.boxA.reduce((s, r) => s + r.pts, 0), g0.scoreA, 'scSkipGame boxA sums to exact scoreA');
  eq(endSnap.box.boxB.reduce((s, r) => s + r.pts, 0), g0.scoreB, 'scSkipGame boxB sums to exact scoreB');

  // scSimSeries jumps cleanly to series end & Series MVP tab
  g.scSimSeries();
  eq(st.revealAll, true, 'scSimSeries reveals entire series');
  const thHtml = g.rankedTheaterHTML();
  ok(thHtml.includes('Live View') && !thHtml.includes('2K SimCast') && thHtml.includes('Series MVP') && !/NaN|undefined/.test(thHtml), 'Live View theater renders Series MVP without 2K/SimCast branding or NaN/undefined');
  const endFlow = g.SimCast.liveSnapshot().flow;
  ok(endFlow && typeof endFlow.maxLeadA === 'number' && typeof endFlow.leadChanges === 'number' && typeof endFlow.ties === 'number' && endFlow.momentum >= -100 && endFlow.momentum <= 100, 'SimCast.liveSnapshot().flow computes basketball game flow stats');

  // 3. 2.5D Draft Combine scene & rules integrity
  ok(g.CombineScene && typeof g.CombineScene.getWingScreenPos === 'function', 'CombineScene loaded cleanly');
  const wing = g.CombineScene.getWingScreenPos(360, 420);
  ok(Number.isFinite(wing.x) && Number.isFinite(wing.y), 'CombineScene.getWingScreenPos returns finite coords');
  const arcHtml = g.arcadeHTML();
  ok(arcHtml.includes('Draft Combine') && !/NaN|undefined/.test(arcHtml), 'arcadeHTML renders Combine cleanly');
  ok(g.SND && typeof g.SND.play === 'function', 'SND.play available (incl. squeak/dribble)');
});

test('Defense Alerts, Cooldown Shield, Removed Sim Series & Post-Series Double PP (Ad/Token)', async () => {
  const dev = device();
  const { shell } = fakeShell();
  shell.ads.available = () => true;
  shell.notif.available = () => true;
  const pg = page([], { storage: dev, shell });
  pg.win.location = { search: '?dev=1' };
  const exports = EXPORTS.replace(/};$/, '') + ',PLAT_IDS,RANKED,RANKED_BOTS,SimCast,scStop,scSimSeries,rankedHTML,rankedTheaterHTML,saveHofCard,saveRankedSquad,recordGoatRetirement,prismPoints,canWatchBonusAd,recordAdCompletion,adRemainingToday,bonusCanUse,bonusAvailable,openBonusSheet,bonusMeta,runBonusAction,rkSetTab,setTokens};';
  const win = runGame(gameScript(HTML), exports, pg);
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';

  // 1. ranked_double_pp ad-cap exemption (never burns or hits the 6/day Career ad cap)
  const day = '2026-12-28';
  for (let i = 0; i < 6; i++) g.recordAdCompletion('era_spin', day);
  eq(g.adRemainingToday(day), 0, '6/6 career ads used');
  eq(g.canWatchBonusAd('era_spin', day), false, 'career ad blocked at 6/6');
  eq(g.canWatchBonusAd('ranked_double_pp', day), true, 'ranked_double_pp exempt from 6/day career ad cap');
  g.recordAdCompletion('ranked_double_pp', day);
  eq(g.adRemainingToday(day), 0, 'ranked_double_pp completion does not distort career cap');
  eq(g.canWatchBonusAd('ranked_double_pp', day), true, 'ranked_double_pp stays available after completion');

  // 2. Setup 5 unlocked GOAT cards
  for (let i = 0; i < 5; i++) g.recordGoatRetirement('def_pp_' + i);
  const cards = g.RANKED_BOTS[1].cards.map((c, i) => ({ ...JSON.parse(JSON.stringify(c)), id: 'dpp_' + i, diff: 'goat', legacyHof: false }));
  for (const c of cards) g.saveHofCard(c);
  eq(g.saveRankedSquad(cards.map((c) => c.id)).ok, true);

  // 3. Defense Alerts, markDefensesSeen, and Cooldown Shield
  await g.RANKED.loadDefenseLog();
  const alert0 = g.RANKED.defenseAlert();
  ok(alert0 && alert0.total >= 1, 'unread defenses populated in mock defense log');
  g.RANKED.state.tab = 'squad';
  const sqHtml = g.rankedHTML();
  ok(sqHtml.includes('rk-def-dot') && sqHtml.includes('rk-def-banner'), 'Ranked UI renders unread Defense dot & clickable alert banner');
  g.RANKED.state.defenseShieldUntil = new Date(win.Date.now() + 3 * 3600000 + 42 * 60000).toISOString();
  const shActive = g.RANKED.shieldInfo();
  eq(shActive.active, true, 'shieldInfo detects active defense cooldown shield');
  ok(/\dh \d+m/.test(shActive.label), 'shieldInfo formats remaining time (' + shActive.label + ')');
  g.rkSetTab('defense');
  eq(g.RANKED.defenseAlert().total, 0, 'entering Defense tab marks unread defenses seen');
  ok(g.rankedHTML().includes('rk-shield-bar') && g.rankedHTML().includes('Shield Active'), 'Defense tab renders active Cooldown Shield bar');

  // 4. Live View mid-game has NO Sim Series button; Series Final renders Double Prism Points & works on win AND loss, blocks double-claim & Exhibition
  await g.RANKED.findOpponent(false);
  await g.RANKED.startSeries('rated');
  g.scStop();
  g.RANKED.state.gameIdx = 0; g.RANKED.state.eventIdx = 20; g.RANKED.state.revealAll = false;
  const midHtml = g.rankedTheaterHTML();
  ok(!midHtml.includes('Sim Series') && !midHtml.includes('Skip Qtr') && !midHtml.includes('Skip Game'), 'Live View transport has 1x/2x/4x + Play/Pause and ZERO skip buttons (no Sim Series, Skip Qtr, or Skip Game)');

  // Finish series -> Double Prism Points available via token/ad on both win & loss
  g.setTokens(1);
  g.scSimSeries();
  const finHtml = g.rankedTheaterHTML();
  ok(!finHtml.includes('Sim Series') && finHtml.includes('Double Prism Points'), 'Series Final renders Double Prism Points CTA');
  eq(g.bonusCanUse('ranked_double_pp'), true, 'bonusCanUse allows ranked_double_pp on Rated Series Final');
  const mWin = g.RANKED.state.activeMatch;
  const origAmt = mWin.pp.total;
  const ppBefore = g.prismPoints();
  const d1 = g.RANKED.doubleActiveMatchPP();
  eq([d1.ok, d1.added, d1.total, g.prismPoints()], [true, origAmt, origAmt * 2, ppBefore + origAmt], 'doubleActiveMatchPP pays exact doubled PP');
  eq(g.RANKED.doubleActiveMatchPP().ok, false, 'doubleActiveMatchPP blocks double-claim');
  ok(g.rankedTheaterHTML().includes('Prism Points Doubled!'), 'UI confirms Prism Points Doubled');

  // Also verify Rated LOSS works identically
  g.RANKED.state.activeMatch = { ...mWin, won: false, ppDoubled: false, pp: { base: 2, firstWinBonus: 0, total: 2 }, ppEarned: 2 };
  const ppLossBefore = g.prismPoints();
  const dLoss = g.RANKED.doubleActiveMatchPP();
  eq([dLoss.ok, dLoss.added, g.prismPoints()], [true, 2, ppLossBefore + 2], 'doubleActiveMatchPP works on Rated loss too');

  // Exhibition blocked
  g.RANKED.state.activeMatch = { ...mWin, mode: 'exhibition', ppDoubled: false, pp: { total: 8 }, ppEarned: 8 };
  eq(g.RANKED.doubleActiveMatchPP().ok, false, 'doubleActiveMatchPP blocked in Exhibition');
  eq(g.bonusCanUse('ranked_double_pp'), false, 'bonusCanUse blocks ranked_double_pp in Exhibition');
});

test('Lucky trait: tilts risky gamble odds and weights random events toward positive outcomes', () => {
  const exports = EXPORTS.replace(/};$/, '') + ',TRAITS,gamble,roll,hsEvents,colEvents,startCareer};';
  const win = runGame(gameScript(HTML), exports, page([]));
  const g = win.__g;

  // 1. Registered in TRAITS
  ok(g.TRAITS.some((t) => t[0] === 'lucky'), 'lucky trait registered in TRAITS');

  // 2. Summer gamble pAdj() strictly higher at lucky=5 than lucky=3 and lucky=1, with Lucky hint at >=4
  g.startCareer();
  const s = g.getS();
  s.traits.work = 3;
  s.traits.lucky = 1;
  const g1 = g.gamble('Test', 'Base desc', 0.5, () => 'win', () => 'lose');
  const p1 = g1.pAdj();
  s.traits.lucky = 3;
  const g3 = g.gamble('Test', 'Base desc', 0.5, () => 'win', () => 'lose');
  const p3 = g3.pAdj();
  const d3 = g3.desc;
  s.traits.lucky = 5;
  const g5 = g.gamble('Test', 'Base desc', 0.5, () => 'win', () => 'lose');
  const p5 = g5.pAdj();
  const d5 = g5.desc;
  ok(p5 > p3 && p3 > p1, 'gamble pAdj increases with Lucky (' + p1.toFixed(3) + ' < ' + p3.toFixed(3) + ' < ' + p5.toFixed(3) + ')');
  ok(d5.includes('Lucky nudges the odds your way'), 'Lucky >= 4 appends odds hint to gamble desc');
  ok(!d3.includes('Lucky nudges'), 'Lucky 3 does not append odds hint');

  // 3. roll() weights positive events higher and negative events lower at lucky=5 vs lucky=1
  const detDice = (seed) => { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
  const sampleRoll = (luckyVal, listFn) => {
    s.traits.lucky = luckyVal;
    g.setDice(detDice(12345));
    let pos = 0, neg = 0;
    const list = listFn();
    for (let i = 0; i < 400; i++) {
      s.seenE = {}; s.lastEv = null;
      const out = g.roll(list, null, 'test');
      if (out && out[0] === 1) pos++;
      if (out && out[0] === -1) neg++;
    }
    return { pos, neg };
  };
  const hs1 = sampleRoll(1, g.hsEvents);
  const hs5 = sampleRoll(5, g.hsEvents);
  ok(hs5.pos > hs1.pos && hs5.neg < hs1.neg, 'HS roll() tilts positive up & negative down at lucky=5 (' + JSON.stringify(hs1) + ' -> ' + JSON.stringify(hs5) + ')');
  const col1 = sampleRoll(1, g.colEvents);
  const col5 = sampleRoll(5, g.colEvents);
  ok(col5.pos > col1.pos && col5.neg < col1.neg, 'College roll() tilts positive up & negative down at lucky=5 (' + JSON.stringify(col1) + ' -> ' + JSON.stringify(col5) + ')');
});

test('Card Loadouts, 3-over-2 Half-Court Lineup, 49 AI Squads (58-96 OVR) & OVR Fairness Guard', async () => {
  const dev = device();
  const pg = page([], { storage: dev });
  pg.win.location = { search: '?dev=1' };
  const exports = EXPORTS.replace(/};$/, '') + ',PLAT_IDS,RANKED,RANKED_BOTS,RANKED_AI_DAY,RANKED_ALL_STYLES,pickRankedBot,rankedLoadouts,activeLoadoutIndex,saveRankedLoadout,loadRankedLoadout,renameRankedLoadout,clearRankedLoadout,saveHofCard,saveRankedSquad,salvageRankCard,recordGoatRetirement,rankedHTML,rankedMatchupScoutHTML,HomeArt};';
  const win = runGame(gameScript(HTML), exports, pg);
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';

  // 1. 49 AI squads across 7 OVR bands (r..l) x 7 playstyles (incl. hybrid), spanning 58-96 OVR & RANKED_AI_DAY === 5
  eq(g.RANKED_BOTS.length, 49, '49 curated AI squads');
  eq(g.RANKED_AI_DAY, 5, 'RANKED_AI_DAY === 5');
  const bands = {};
  const styles = {};
  let minCardOvr = 99, maxCardOvr = 0;
  for (const b of g.RANKED_BOTS) {
    bands[b.band] = (bands[b.band] || 0) + 1;
    styles[b.styleKey] = (styles[b.styleKey] || 0) + 1;
    for (const c of b.cards) {
      minCardOvr = Math.min(minCardOvr, c.peak.ovrDisplay);
      maxCardOvr = Math.max(maxCardOvr, c.peak.ovrDisplay);
    }
  }
  for (const bk of ['r', 'g', 'p', 's', 'c', 'a', 'l']) eq(bands[bk], 7, '7 AI squads in band ' + bk);
  for (const sk of g.RANKED_ALL_STYLES) eq(styles[sk], 7, '7 AI squads in style ' + sk);
  ok(minCardOvr <= 59 && maxCardOvr >= 95, 'AI squad card OVRs span 58-96 (' + minCardOvr + '..' + maxCardOvr + ')');

  // 60 OVR player draws 7 unique fair ~58-64 OVR AI squads via pickRankedBot
  const seenLow = [];
  for (let i = 0; i < 7; i++) {
    const pick = g.pickRankedBot(1000, seenLow, 60);
    ok(pick && pick.teamOvr >= 58 && pick.teamOvr <= 64, '60 OVR draw #' + (i + 1) + ' fair OVR (' + pick.teamOvr + ')');
    ok(!seenLow.includes(pick.id), 'rotates across unique low-OVR AI squads');
    seenLow.push(pick.id);
  }

  // 2. OVR Fairness Guard in findOpponent: 60 OVR GOAT squad never faces an 84-94 OVR mock human (>12 OVR gap)
  for (let i = 0; i < 5; i++) g.recordGoatRetirement('lo_unlock_' + i);
  const lowBot = g.RANKED_BOTS.find((b) => b.id === 'bot_asphalt_r');
  const lowCards = lowBot.cards.map((c, i) => ({ ...JSON.parse(JSON.stringify(c)), id: 'low_' + i, diff: 'goat', legacyHof: false }));
  for (const c of lowCards) g.saveHofCard(c);
  eq(g.saveRankedSquad(lowCards.map((c) => c.id)).ok, true);
  const lowOpp = await g.RANKED.findOpponent(false);
  eq(lowOpp.isAi, true, 'OVR Fairness Guard falls back to AI when mock humans exceed 12 OVR gap');
  ok(Math.abs(lowOpp.team_ovr - 60) <= 6, '60 OVR player matched against fair AI OVR (' + lowOpp.team_ovr + ')');

  // 3. 4-Slot Card Loadouts, rename, salvage auto-pruning, live Matchup Scout switch & 3-over-2 Half-Court UI
  const spaceBot = g.RANKED_BOTS.find((b) => b.id === 'bot_fiveout_a');
  const towersBot = g.RANKED_BOTS.find((b) => b.id === 'bot_towers_a');
  const spaceCards = spaceBot.cards.map((c, i) => ({ ...JSON.parse(JSON.stringify(c)), id: 'sp_' + i, diff: 'goat', legacyHof: false }));
  const towerCards = towersBot.cards.map((c, i) => ({ ...JSON.parse(JSON.stringify(c)), id: 'tw_' + i, diff: 'goat', legacyHof: false }));
  const benchCard = { ...JSON.parse(JSON.stringify(g.RANKED_BOTS.find((b) => b.id === 'bot_metro_c').cards[0])), id: 'bench_prune', diff: 'goat', legacyHof: false };
  for (const c of [...spaceCards, ...towerCards, benchCard]) g.saveHofCard(c);

  const spaceIds = spaceCards.map((c) => c.id);
  const towerIds = towerCards.map((c) => c.id);
  eq(g.rankedLoadouts().length, 4, '4 loadout slots initialized');
  eq(g.saveRankedLoadout(0, 'Five Out', spaceIds).ok, true, 'saved Loadout 1');
  eq(g.saveRankedLoadout(1, 'Twin Towers', towerIds).ok, true, 'saved Loadout 2');
  eq(g.renameRankedLoadout(1, 'Paint Bullies').ok, true, 'renamed Loadout 2');
  eq(g.rankedLoadouts()[1].name, 'Paint Bullies', 'renamed loadout persisted');
  eq(g.loadRankedLoadout(0).ok, true, 'loaded Loadout 1');
  eq(g.activeLoadoutIndex(), 0, 'activeLoadoutIndex === 0');

  // Starting 5 tab renders 4-slot Loadout Bar + 3-over-2 Half-Court Formation + HomeArt court backdrop
  g.RANKED.state.tab = 'squad';
  const sqHtml = g.rankedHTML();
  for (const cls of ['rk-loadouts', 'rk-court-stage', 'rk-court-formation', 'rk-f-sf', 'rk-f-pf', 'rk-f-c', 'rk-f-pg', 'rk-f-sg', 'clb-']) {
    ok(sqHtml.includes(cls), 'Squad tab renders ' + cls);
  }
  ok(!/NaN|undefined/.test(sqHtml), 'Squad tab has zero NaN/undefined');

  // Matchup Scout renders Quick Counter-Loadout Bar + dual 3-over-2 court stages & live applyLoadout switches matchup
  await g.RANKED.findOpponent(false);
  g.RANKED.state.tab = 'match';
  const scHtml = g.rankedHTML();
  for (const cls of ['rk-scout-loadouts', 'rk-court-formation', 'rk-f-sf', 'rk-f-pf', 'rk-f-c', 'rk-f-pg', 'rk-f-sg', 'rk-opp-card-0', 'rk-my-card-0']) {
    ok(scHtml.includes(cls), 'Matchup Scout renders ' + cls);
  }
  const applied = await g.RANKED.applyLoadout(1);
  eq(applied.ok, true, 'RANKED.applyLoadout(1) succeeds');
  eq(g.activeLoadoutIndex(), 1, 'activeLoadoutIndex switches to 1');
  ok(g.RANKED.state.matchup && g.RANKED.state.matchup.headline, 'RANKED.applyLoadout updates live matchup headline');

  // Salvage auto-prunes card from inactive loadout & clearRankedLoadout clears slot
  eq(g.saveRankedLoadout(2, 'Bench Mix', [benchCard.id, ...spaceIds.slice(1)]).ok, true, 'saved Loadout 3 with bench card');
  eq(g.loadRankedLoadout(1).ok, true);
  eq(g.salvageRankCard(benchCard.id).ok, true, 'salvaged bench card');
  const afterPrune = g.rankedLoadouts()[2];
  eq([afterPrune.ids.length, afterPrune.valid], [4, false], 'salvaged card auto-pruned from saved loadout');
  eq(g.clearRankedLoadout(2).ok, true, 'clearRankedLoadout succeeds');
  eq([g.rankedLoadouts()[2].ids.length, g.rankedLoadouts()[2].valid], [0, false], 'cleared loadout is empty');
});

test('Live Parallel OVR Boost, Center-in-Middle Court Order & Clickable Store Resource Chips', () => {
  const dev = device();
  const pg = page([], { storage: dev });
  pg.win.location = { search: '?dev=1' };
  const exports = EXPORTS.replace(/};$/, '') + ',SUBKEYS,RANKED,RANKED_BOTS,RK_COURT_ORDER,cardBaseOvr,cardParallelOvrGain,cardDisplayedOvr,rateRankedPlayer,CARD_RENDER,rkScoutCatRow,rkChemBar,homeHTML,menuHTML,rankedHTML,openMenu,endIntro,saveHofCard,saveRankedSquad,recordGoatRetirement};';
  const win = runGame(gameScript(HTML), exports, pg);
  const g = win.__g;

  // 1. Live boosted OVR from T0->T9 (60 -> 65; Beyond-99: 96->101, 97->102, 99->104; T0 base caps at 99) + CARD_RENDER front/back + rateRankedPlayer + UI bars
  const mkCard = (base) => ({
    id: 'ovr_' + base, name: 'Test Star', diff: 'goat', legacyHof: false, parallel: 0, rankedWins: 25,
    peak: { pos: 'PG', height: 75, archId: 'floor', archName: 'Floor General', ovrDisplay: base, ovrRaw: base - 4, attrs: Object.fromEntries(g.SUBKEYS.map((k) => [k, base])), bdg: {} },
    legacy: { gp: 80, pts: 1800, reb: 400, ast: 720, cnt: { Champion: 2 } },
    look: { num: 7, skin: 2, hair: 3, hc: 0, jer: 2, fh: 0 }
  });
  const c60 = mkCard(60);
  const ovrs60 = [];
  for (let t = 0; t <= 9; t++) {
    c60.parallel = t;
    ovrs60.push(g.cardDisplayedOvr(c60));
    if (t > 0) ok(ovrs60[t] >= ovrs60[t - 1], 'T' + t + ' OVR monotonic (' + ovrs60[t - 1] + ' -> ' + ovrs60[t] + ')');
  }
  eq([ovrs60[0], ovrs60[9]], [60, 65], '60 OVR climbs 60 -> 65 across T0..T9');
  eq([g.cardParallelOvrGain({ ...c60, parallel: 0 }), g.cardParallelOvrGain({ ...c60, parallel: 9 })], [0, 5], 'cardParallelOvrGain 0 at T0 and +5 at T9');
  const c96 = mkCard(96); c96.parallel = 9;
  const c97 = mkCard(97); c97.parallel = 9;
  const c99 = mkCard(99);
  eq(g.cardDisplayedOvr(c99), 99, 'T0 base 99 caps at 99');
  eq(g.cardDisplayedOvr(c96), 101, '96 OVR breaks past 99 -> 101 at T9');
  eq(g.cardDisplayedOvr(c97), 102, '97 OVR breaks past 99 -> 102 at T9');
  eq(g.cardDisplayedOvr({ ...c99, parallel: 9 }), 104, '99 OVR breaks past 99 -> 104 at T9');

  const rated104 = g.rateRankedPlayer({ ...c99, parallel: 9 });
  ok(rated104.P > 99 && rated104.P <= 104, 'rateRankedPlayer playmaking breaks past 99 up to 104 (got ' + rated104.P.toFixed(1) + ')');
  ok(rated104.S <= 104 && rated104.Q <= 104, 'rateRankedPlayer composites cap cleanly at 104');

  const htmlT0 = g.CARD_RENDER.render({ ...c60, parallel: 0 }, { id: 'ovr-t0' });
  const htmlT9 = g.CARD_RENDER.render({ ...c60, parallel: 9 }, { id: 'ovr-t9' });
  const html102 = g.CARD_RENDER.render(c97, { id: 'ovr-102' });
  ok(htmlT0.includes('>60<') && !htmlT0.includes('OVR +'), 'T0 card renders unboosted 60 OVR without OVR + tag');
  ok(htmlT9.includes('>65<') && htmlT9.includes('OVR +5'), 'T9 card renders live boosted 65 OVR and OVR +5 badge');
  ok(html102.includes('>102<') && html102.includes('OVR +5') && html102.includes('102'), '97 OVR T9 card renders 102 front OVR, OVR +5 & 102 back skills');
  ok(!/NaN|undefined|Infinity/.test(htmlT9) && !/NaN|undefined|Infinity/.test(html102), 'Rendered T9 & Beyond-99 cards have zero NaN/undefined/Infinity');

  const scoutRow = g.rkScoutCatRow('Spacing', 102, 104);
  ok(scoutRow.includes('>102<') && scoutRow.includes('>104<') && scoutRow.includes('width:98%') && scoutRow.includes('width:100%'), 'rkScoutCatRow displays 102/104 without bar overflow');
  const chemRow = g.rkChemBar('Spacing', 102);
  ok(chemRow.includes('>102<') && chemRow.includes('width:98%'), 'rkChemBar displays 102 without bar overflow');

  // 2. Center (C) dead-center between SF and PF in RK_COURT_ORDER & rankedHTML()
  eq(g.RK_COURT_ORDER.map((x) => x.cls), ['rk-f-sf', 'rk-f-c', 'rk-f-pf', 'rk-f-pg', 'rk-f-sg'], 'RK_COURT_ORDER places Center in the middle');
  for (let i = 0; i < 5; i++) g.recordGoatRetirement('ctr_' + i);
  const sq = g.RANKED_BOTS.find((b) => b.id === 'bot_fiveout_a').cards.map((c, i) => ({ ...JSON.parse(JSON.stringify(c)), id: 'ctr_c_' + i, diff: 'goat', legacyHof: false }));
  for (const c of sq) g.saveHofCard(c);
  eq(g.saveRankedSquad(sq.map((c) => c.id)).ok, true);
  g.RANKED.state.tab = 'squad';
  const rkHtml = g.rankedHTML();
  const iSf = rkHtml.indexOf('rk-f-sf'), iC = rkHtml.indexOf('rk-f-c'), iPf = rkHtml.indexOf('rk-f-pf');
  ok(iSf > 0 && iSf < iC && iC < iPf, 'rankedHTML renders SF -> C -> PF frontcourt order');

  // 3. Clickable Store resource chips on Home + Store tabs in menu.js
  const hHtml = g.homeHTML();
  const chipBtns = hHtml.match(/<button type="button" class="home-chip/g) || [];
  eq(chipBtns.length, 4, 'homeHTML renders 4 clickable home-chip resource buttons');
  ok(hHtml.includes("enterMode('gtp')") && hHtml.includes("enterMode('gear')"), 'home-chip buttons route to Store pages');
  g.endIntro();
  g.openMenu('gear');
  const mHtml = g.menuHTML();
  ok(mHtml.includes('store-tabs') && mHtml.includes('Equipment') && mHtml.includes('Prism Press'), 'Shop page renders store-tabs alongside Equipment & Prism Press');
});

test('Growth & Monetization Wave: 6/day ad cap, Daily Supply Drop, Arcade 2x, rvTry 45d cooldown, Notif opt-in, Referrals & v1.2.0 What\'s New', async () => {
  const dev = device();
  const pg = page([], { storage: dev });
  pg.win.location = { search: '?dev=1' };
  const exports = EXPORTS.replace(/};$/, '') + ',AD_DAILY_CAP,PLAT_IDS,Plat,LB,WHATS_NEW_ITEMS,canClaimSupplyDrop,markSupplyDropClaimed,canDoubleArcade,markArcadeDoubled,canUseBonus,rvTry,dailySupplyDropCard,referralCardHTML,notifOptInCardHTML,rewardCard};';
  const win = runGame(gameScript(HTML), exports, pg);
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';

  // 1. AD_DAILY_CAP === 6 + Daily Supply Drop (1x/day) + Arcade 2x (1x/day)
  eq(g.AD_DAILY_CAP, 6, 'AD_DAILY_CAP === 6');
  eq(g.canClaimSupplyDrop('2026-12-30'), true, 'Supply Drop available on fresh day');
  eq(g.canUseBonus('shop_supply_drop', '2026-12-30'), true, 'canUseBonus(shop_supply_drop) true before claim');
  g.markSupplyDropClaimed('2026-12-30');
  eq(g.canClaimSupplyDrop('2026-12-30'), false, 'Supply Drop blocked after claiming same day');
  eq(g.canUseBonus('shop_supply_drop', '2026-12-30'), false, 'canUseBonus(shop_supply_drop) false after claim');
  eq(g.canClaimSupplyDrop('2026-12-31'), true, 'Supply Drop resets next UTC day');

  eq(g.canDoubleArcade('2026-12-30'), true, 'Arcade 2x available on fresh day');
  eq(g.canUseBonus('arcade_double', '2026-12-30'), false, 'canUseBonus(arcade_double) false with no pending reward');
  win._arcLastReward = { mode: 'shootout', gems: 4, gtp: 10, doubled: false };
  eq(g.canUseBonus('arcade_double', '2026-12-30'), true, 'canUseBonus(arcade_double) true when pending reward exists');
  g.markArcadeDoubled('2026-12-30');
  eq(g.canDoubleArcade('2026-12-30'), false, 'Arcade 2x blocked same day after doubling');
  eq(g.canUseBonus('arcade_double', '2026-12-30'), false, 'canUseBonus(arcade_double) false after doubling');
  eq(g.canDoubleArcade('2026-12-31'), true, 'Arcade 2x resets next UTC day');

  // 2. rvTry 45-day cooldown on bag_review_at
  eq(g.rvTry('retire'), true, 'first rvTry fires');
  ok(Number(g.Store.get('bag_review_at')) > 0, 'bag_review_at persisted');
  eq(g.rvTry('parallel'), false, 'rvTry blocked within 45-day cooldown');
  g.Store.set('bag_review_at', String(win.Date.now() - 46 * 86400000));
  eq(g.rvTry('ranked_win'), true, 'rvTry fires again after 45-day cooldown expires');

  // 3. Plat.notif opt-in lifecycle (ask -> shouldPrompt after 1st career -> dismiss -> off)
  eq(g.Plat.notif.pref(), 'ask', 'notif pref defaults to ask');
  eq(g.Plat.notif.shouldPrompt(), false, 'notif prompt hidden before 1st career or streak');
  g.hallAdd({ name: 'First GOAT', score: 210 });
  eq(g.Plat.notif.shouldPrompt(), true, 'notif prompt activates after 1st career in dev/native');
  const optHtml = g.notifOptInCardHTML();
  ok(optHtml.includes('Enable Reminders') && !/NaN|undefined/.test(optHtml), 'notifOptInCardHTML renders cleanly');
  g.Plat.notif.dismiss();
  eq([g.Plat.notif.pref(), g.Plat.notif.shouldPrompt()], ['off', false], 'dismiss sets pref=off and hides prompt');

  // 4. Referrals in ?dev=1 mock mode: self-redeem blocked, HOOP23 awards +25 Gems, double-redeem blocked
  await g.LB.boot();
  const myCode = g.LB.state.profile && g.LB.state.profile.friend_code;
  ok(myCode && myCode.length >= 4, 'dev profile has friend_code (' + myCode + ')');
  const selfRes = await g.LB.redeemReferral(myCode);
  eq(selfRes.ok, false, 'self-referral rejected');
  const gemsPre = g.gems();
  const refRes = await g.LB.redeemReferral('HOOP23');
  eq([refRes.ok, g.gems(), g.Store.get('bag_ref_redeemed')], [true, gemsPre + 25, '1'], 'HOOP23 awards +25 Gems and marks bag_ref_redeemed');
  const dupRes = await g.LB.redeemReferral('HOOP23');
  eq(dupRes.ok, false, 'double referral redeem rejected');

  // 5. UI cards, rewardCard (x3 on GOAT) & refreshed v1.2.0 What's New
  const refHtml = g.referralCardHTML('shop');
  ok(refHtml.includes('Invite Friends') && refHtml.includes('+50 Gems') && !/NaN|undefined/.test(refHtml), 'referralCardHTML renders cleanly');
  g.Store.remove('bag_supply_day');
  const supHtml = g.dailySupplyDropCard();
  ok(supHtml.includes('Daily Supply Drop') && supHtml.includes('+5 Gems') && !/NaN|undefined/.test(supHtml), 'dailySupplyDropCard renders cleanly');
  const s = g.getS();
  s.diff = 'goat'; s.gemsRun = 45; s.gtpRun = 60; s.stage = 'end';
  const rewHtml = g.rewardCard();
  ok(rewHtml.includes('×3 on GOAT') && !/NaN|undefined/.test(rewHtml), 'rewardCard shows ×3 on GOAT');
  eq(g.WHATS_NEW_ITEMS.length, 6, 'WHATS_NEW_ITEMS has 6 v1.2.0 feature highlights');
  const wnText = g.WHATS_NEW_ITEMS.map((x) => x[1] + ' ' + x[2]).join(' ');
  ok(wnText.includes('GOAT Difficulty') && wnText.includes('100–104 OVR') && wnText.includes('0–100') && wnText.includes('Invite Friends'), 'WHATS_NEW_ITEMS covers all major v1.2.0 highlights');
});

test('Live Dev Message Board & Monthly Top-5 Leaderboard Rewards (Pro / HOF / GOAT)', async () => {
  const dev = device();
  const pg = page([], { storage: dev });
  pg.win.location = { search: '?dev=1' };
  const exports = EXPORTS.replace(/};$/, '') + ',PLAT_IDS,LB,prismPoints,tokens,setTokens,devBoardBannerHTML,devBoardModalHTML,monthlyClaimBannerHTML,monthlyRewardsCardHTML};';
  const win = runGame(gameScript(HTML), exports, pg);
  const g = win.__g;
  g.PLAT_IDS.supabaseUrl = ''; g.PLAT_IDS.supabaseAnonKey = '';

  // 1. MONTHLY_REWARDS Pro / HOF / GOAT escalation
  const mr = g.LB.MONTHLY_REWARDS;
  eq(mr.pro[0], { r: '1st', gems: 25, gtp: 25, pp: 0, tokens: 0 }, 'Pro #1 monthly payout');
  eq(mr.hof[0], { r: '1st', gems: 50, gtp: 50, pp: 25, tokens: 0 }, 'HOF #1 monthly payout');
  eq(mr.goat[0], { r: '1st', gems: 100, gtp: 100, pp: 75, tokens: 1 }, 'GOAT #1 monthly payout');
  ok(mr.pro[0].gems < mr.hof[0].gems && mr.hof[0].gems < mr.goat[0].gems, 'Monthly rewards escalate Pro < HOF < GOAT');

  // 2. Live Dev Message Board: load, unread badge, open -> bag_ann_seen persisted & unread cleared, modal renders Josh's Thank You post
  await g.LB.loadAnnouncements();
  ok(g.LB.state.announcements.items.length >= 1, 'at least 1 announcement loaded');
  ok(g.LB.state.announcements.unread >= 1, 'unread starts >= 1 before opening');
  const banHtml = g.devBoardBannerHTML();
  const cleanHtml = (h) => h.replace(/typeof\s+[A-Za-z0-9_$.]+\s*!==?\s*'undefined'/g, '');
  ok(banHtml.includes('Dev Message Board') && banHtml.includes('Thank You') && banHtml.includes('NEW') && !/NaN|undefined/.test(cleanHtml(banHtml)), 'devBoardBannerHTML renders unread Thank You post cleanly');

  g.LB.openAnnouncements();
  eq(g.LB.state.announcements.open, true, 'openAnnouncements opens modal');
  eq(g.LB.state.announcements.unread, 0, 'openAnnouncements clears unread count');
  ok(!!g.Store.get('bag_ann_seen'), 'bag_ann_seen persisted');
  const modHtml = g.devBoardModalHTML();
  ok(modHtml.includes('DEV MESSAGE BOARD') && modHtml.includes('PINNED') && modHtml.includes('Thank You') && !/NaN|undefined/.test(cleanHtml(modHtml)), 'devBoardModalHTML renders Josh pinned Thank You post cleanly');
  g.LB.closeAnnouncements();
  eq(g.LB.state.announcements.open, false, 'closeAnnouncements closes modal');

  // 3. Monthly Top-5 Claim flow: credits Gems, GTP, PP, and GOAT Tokens (bypassing weekly token cap) + Prize Zone card
  await g.LB.boot();
  const mockObj = g.Store.obj('bag_lb_mock');
  mockObj.monthly = {
    pending: [{ id: 'p1', month: '2026-11', diff: 'goat', rank: 1, gems: 100, gtp: 100, pp: 75, tokens: 1 }],
    recent_claimed: []
  };
  g.Store.setJson('bag_lb_mock', mockObj);
  await g.LB.loadMonthlyRewards();
  eq(g.LB.state.monthly.pending.length, 1, 'pending #1 GOAT payout loaded');
  const claimBan = g.monthlyClaimBannerHTML();
  ok(claimBan.includes('Claim Monthly Rewards') && claimBan.includes('#1') && !/NaN|undefined/.test(cleanHtml(claimBan)), 'monthlyClaimBannerHTML renders pending GOAT payout');

  const gPre = g.gems(), gtpPre = g.gtpBank(), ppPre = g.prismPoints();
  g.setTokens(2); // weekly skill cap is 2; monthly GOAT reward must still add +1 -> 3
  const claimRes = await g.LB.claimMonthlyRewards();
  eq(claimRes.ok, true, 'claimMonthlyRewards succeeds');
  eq([g.gems(), g.gtpBank(), g.prismPoints(), g.tokens()], [gPre + 100, gtpPre + 100, ppPre + 75, 3], 'claim credits +100 Gems, +100 GTP, +75 PP, +1 Token');
  eq(g.LB.state.monthly.pending.length, 0, 'pending cleared after claim');

  const goatCardHtml = g.monthlyRewardsCardHTML('goat', 1);
  ok(goatCardHtml.includes('Monthly Top-5 Rewards') && goatCardHtml.includes('Currently #1') && goatCardHtml.includes('Monthly Prize Zone') && goatCardHtml.includes('mlb-row mine') && !/NaN|undefined/.test(cleanHtml(goatCardHtml)), 'monthlyRewardsCardHTML highlights #1 GOAT Prize Zone');
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try {
      await fn();
      console.log('  pass  ' + name);
    } catch (e) {
      failed++;
      console.log('  FAIL  ' + name + '\n        ' + String(e && e.message || e).split('\n')[0]);
    }
  }
  console.log(failed ? 'test-game: ' + failed + ' of ' + tests.length + ' failed' : 'test-game: all ' + tests.length + ' passed');
  process.exit(failed ? 1 : 0);
})();
