// Basketball Arcade. Only the rules engine owns scores, daily limits and payouts.
const ARCADE_UI = (() => {
  const titles = {shootout:'Three-Point Shootout', combine:'Draft Combine: Read & React'};
  const moves = [
    ['left','Drive Left','M20 12H4m7-7-7 7 7 7'],
    ['up','Pull-Up','M12 20V4m-7 7 7-7 7 7'],
    ['right','Drive Right','M4 12h16m-7-7 7 7-7 7'],
    ['down','Step-Back','M12 4v16m-7-7 7 7 7-7'],
    ['pass','PASS TO WING','M14 2 4 14h7l-1 8 10-12h-7z']
  ];
  const keys = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
    ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'pass',KeyP:'pass'};
  const prompts = {
    left:'SWIPE RIGHT  →', right:'←  SWIPE LEFT', sag:'SWIPE UP  ↑  PULL-UP',
    closeout:'SWIPE DOWN  ↓  STEP-BACK / DRIVE', double:'TAP TEAMMATE  /  PASS'
  };
  const glyph = name => typeof icon === 'function' ? icon(name) : '';
  const number = value => (Number(value) || 0).toLocaleString('en-US');
  const safe = text => typeof esc === 'function' ? esc(text) : text.replace(/&/g,'&amp;');
  const redraw = () => { if (typeof render === 'function') render(); };
  let state = 'hub', run = null, recap = null;

  function playSfx(name) {
    try { if (typeof sndFx === 'function') sndFx(name); } catch { /* Audio is optional. */ }
  }

  // Inline artwork also works in a static hub with no live canvas or asset requests.
  function emblem(shoot) {
    return `<svg class="arc-emblem" viewBox="0 0 112 88" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <g stroke="currentColor" stroke-width="2" opacity=".5"><path d="M4 61 68 5M18 68 82 12M55 85l51-46"/><path stroke-width="7" d="M28 67 86 16"/></g>
      ${shoot ? `<path d="M42 44l7 32h26l8-32M46 60l11 16 23-25M78 61 67 76 44 51M53 45l24 22M71 45 48 67" stroke="#fff2da" stroke-width="2"/>
        <ellipse cx="62" cy="45" rx="26" ry="6" stroke="#a02f13" stroke-width="6"/>
        <g transform="rotate(-27 54 30)" stroke="#311812" stroke-width="2.3">
          <circle cx="54" cy="30" r="23" fill="#ff9336"/>
          <path d="M32 35Q53 48 74 19A23 23 0 0 1 32 35" stroke="none" fill="#e96518"/>
          <path d="M31 30h46M54 7v46M38 14q16 16 0 32M70 14q-16 16 0 32"/></g>
        <path d="M36 45c0 8 52 8 52 0h11" stroke="#ff6935" stroke-width="5"/><path d="M39 45q19 8 46 1" stroke="#ffcf83" stroke-width="1.6"/>` :
        `<g stroke="currentColor" stroke-width="4"><path d="M45 75Q32 52 14 44l2 12m-2-12 12-3M75 71q3-30 26-41L89 28m12 2-2 12"/></g>
        <g stroke="#fff4da" stroke-width="9"><path d="M41 74 56 55l8-24M61 33 43 33 30 46M62 35 74 48 91 51M56 54 76 60 66 79"/></g>
        <path d="M53 29 69 32 65 55 46 50Z" fill="#ffb43d" stroke="#172235" stroke-width="2"/>
        <circle cx="68" cy="17" r="9" fill="#fff4da"/><circle cx="93" cy="63" r="10" stroke="#171d28" stroke-width="2" fill="#ff8c2b"/><path d="M85 57l16 12m-14 2 12-16" stroke="#522917" stroke-width="1.6"/>`}
      </svg>`;
  }

  function actions(mode, left, again) {
    return `<div class="arc-actions">
      ${!again || left > 0 ? `<button type="button" onclick="startArcadeGame('${mode}',true)"${left > 0 ? '' : ' disabled'}>Play Scored${again ? ' Again' : ''}</button>` : ''}
      <button type="button" class="ghost arc-practice" onclick="startArcadeGame('${mode}',false)">Practice${again ? ' Run' : ''}</button>
    </div>`;
  }

  function card(mode, status) {
    const shoot = mode === 'shootout', data = status[mode];
    const tries = typeof ARCADE_DAILY_TRIES === 'number' ? ARCADE_DAILY_TRIES : status.triesMax || 3;
    return `<article class="card arc-mode-card arc-${mode}">
      <div class="arc-art">${emblem(shoot)}
        <div class="sh">${shoot ? '01 &nbsp; / &nbsp; Timing' : '02 &nbsp; / &nbsp; Reaction'}</div>
        <h2>${safe(titles[mode])}</h2>
      </div>
      <div class="arc-description">${shoot ?
        '5 racks · 15 shots · 20 points max<br>10 regular balls and 5 red, white &amp; blue Money Balls. Hold to charge, release in green.' :
        '24 rapid reads · Gold Spotlight every 6th read<br>Wait for the cue. Swipe, tap a move or use arrow keys. Pass out of double-teams.'}</div>
      <div class="arc-records">
        <div><b>${number(data.left)}/${tries}</b>Scored tries left today</div>
        <div><b>${number(data.todayBest)}</b>Today Best</div>
        <div><b>${number(data.best)}</b>All-Time Best</div>
      </div>
      <div class="arc-targets">
        <div>${glyph('gtp')} ${shoot ? '14+ pts' : '1,850+'} = +1 GTP${data.paidSkilled ? ' · Claimed' : ''}</div>
        <div>${glyph('goat')} ${shoot ? '19+ &amp; 10 Perfect' : '2,350+ &amp; 0 Mistakes'} = GOAT Token</div>
      </div>
      ${actions(mode,data.left,false)}
    </article>`;
  }

  function hub(status) {
    const days = Number(status.daysPlayed) || 0;
    return `<section class="arc-hub">
      <header class="card arc-banner">
        <div class="sh">${glyph('gamepad')} Basketball Arcade</div>
        <h2>Daily <em>Rewards</em></h2>
        <div class="arc-badges">
          <span>${glyph('gem')} 1st Run: <b>+1 Gem</b></span>
          <span>${glyph('gtp')} Skilled Score: <b>+1 GTP</b></span>
          <span>${glyph('goat')} Perfection: <b>GOAT Token</b></span>
        </div>
        <div class="arc-milestone"><b>${number(days)} ${days === 1 ? 'day' : 'days'} played</b>
          <progress value="${Math.min(10,days)}" max="10" aria-label="Arcade days toward Finger Tape"></progress>
          <span>Finger Tape ${days >= 10 ? 'unlocked' : 'at 10 days'}</span></div>
      </header>
      <div class="arc-grid">${card('shootout',status)}${card('combine',status)}</div>
      <p class="arc-note">Gem and GTP rewards reset daily per mode. Skill tokens share a weekly limit. Unlimited practice runs earn no rewards.</p>
    </section>`;
  }

  function playing(g) {
    const dock = g.shoot ? `<button type="button" class="arc-shoot-btn" id="arcShoot" aria-keyshortcuts="Space">HOLD &amp; RELEASE TO SHOOT</button>
      <div class="arc-hint">Hold to charge · Release in the green sweet spot · Ball #3 = 2pt Money Ball</div>` :
      `<div class="arc-pad">${moves.map(([action,label,path]) => `<button type="button" class="arc-move" data-arc-move="${action}">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="${action === 'pass' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${label}</button>`).join('')}</div>
      <div class="arc-hint">Wait for green · Swipe court or tap buttons below</div>`;
    return `<section class="arc-game" aria-label="${safe(titles[g.mode])}">
      <div class="arc-hud">
        <div class="arc-mode"><span class="pill arc-badge">${g.scored ? 'SCORED' : 'PRACTICE'}</span><b id="arcProg">${progress(g)}</b></div>
        <div class="arc-stat">Score<b id="arcScore">${g.score}</b></div>
        <div class="arc-stat">Clock<b id="arcClock">${clock(g)}</b></div>
        <span id="arcStreak" class="pill arc-streak">Streak ${g.streak}</span>
        <button type="button" class="ghost sm arc-exit" onclick="stopArcadeGame();render()">Exit</button>
      </div>
      <div class="arc-stage"><canvas id="arcCanvas" class="arc-canvas" width="360" height="420" aria-label="${g.shoot ? 'Hold then release in green to shoot, or use Space' : 'Swipe toward the open lane or tap the open teammate'}"></canvas></div>
      <div class="arc-controls">${dock}</div>
    </section>`;
  }

  function summary(status) {
    const {mode,result:r,best} = recap, shoot = mode === 'shootout';
    const stats = shoot ? [['Makes',r.makes],['Perfects',r.perfects]] :
      [['Correct',r.correct],['Mistakes',r.mistakes],['False Starts',r.falseStarts]];
    stats.push(['Max Streak',r.maxStreak]);
    const rewards = [['gem',r.gems,'Gem'],['gtp',r.gtp,'GTP'],['goat',r.tokens,'GOAT Token'],['gem',r.overflowGems,'Overflow Gems']]
      .filter(([,amount]) => amount > 0)
      .map(([name,amount,label]) => `<span>${glyph(name)} +${number(amount)} ${label}</span>`).join('');
    const left = status[mode].left;
    const dblRec = globalThis._arcLastReward && globalThis._arcLastReward.mode === mode ? globalThis._arcLastReward : null;
    const canDbl = !!(dblRec && !dblRec.doubled && typeof bonusAvailable === 'function' && bonusAvailable('arcade_double'));
    const dblVia = typeof bonusViaLabel === 'function' ? bonusViaLabel('arcade_double') : 'Token or Ad';
    const dblBlock = dblRec && dblRec.doubled
      ? `<div class="ev good" style="margin:8px 0;justify-content:center">${glyph('check')} <b>Arcade Rewards Doubled!</b></div>`
      : canDbl
        ? `<button type="button" class="wide arc-dbl-btn" onclick="openBonusSheet('arcade_double')">${glyph('sparkle')} Double Arcade Rewards (${dblVia}) · 1×/day</button>`
        : '';
    return `<section class="card arc-summary">
      <div class="arc-banner">
        <div class="sh">${glyph('trophy')} ${r.practice ? 'Practice' : r.ok ? 'Scored run' : 'Daily limit'} · Final</div>
        <h2>${safe(titles[mode])}</h2>
        <div class="arc-total">${number(r.score)} <small>PTS</small></div>
        ${best ? `<span class="pill arc-best">${glyph('crown')} New Best</span>` : ''}
      </div>
      <div class="arc-records">${stats.map(([label,value]) => `<div><b>${number(value)}</b>${label}</div>`).join('')}</div>
      ${rewards ? `<div class="arc-badges">${rewards}</div>` : `<div class="arc-note">${r.practice ? 'Practice only. No tries used or rewards earned.' : !r.ok ? 'Daily limit reached. This run was unscored.' : 'No new rewards this run.'}</div>`}
      ${dblBlock}
      <p class="arc-note">${number(left)} scored ${left === 1 ? 'try' : 'tries'} left today · All-Time Best ${number(status[mode].best)}</p>
      ${actions(mode,left,true)}
      <button type="button" class="ghost arc-back" onclick="stopArcadeGame();render()">Back to Arcade Hub</button>
    </section>`;
  }

  function html() {
    const status = arcadeStatus();
    if (state === 'summary') return summary(status);
    if (state === 'playing') {
      scheduleMount(run);
      return playing(run);
    }
    return hub(status);
  }

  function progress(g) {
    if (!g.shoot) return `Read ${g.index+1}/${g.game.count}`;
    const s = g.game.shots[g.index];
    return `Rack ${s.rack+1} · Ball ${s.ball+1}`;
  }

  function clock(g) {
    const dur = (g.game && g.game.durationMs) || (g.shoot ? 30000 : 50400);
    if (g.shoot) return (Math.ceil(Math.max(0,dur-g.time)/100)/10).toFixed(1)+'s';
    const slot = (g.game.reads && g.game.reads[g.index] && g.game.reads[g.index].slotMs) || 2100;
    const rem = Math.max(0,(g.game.count-g.index)*slot-Math.min(slot,Math.max(0,g.time-g.readStart)));
    return (Math.ceil(Math.min(dur,rem)/100)/10).toFixed(1)+'s';
  }

  function updateHUD(g) {
    const set = (el,content) => { if (el && el.textContent !== content) el.textContent = content; };
    const h = g.hud;
    set(h.score,String(g.score));
    set(h.clock,clock(g));
    set(h.progress,progress(g));
    set(h.streak,(g.streak >= 5 ? 'ON FIRE ' : 'Streak ')+g.streak);
    h.streak?.classList.toggle('arc-hot',g.streak >= 3);
    h.clock?.classList.toggle('arc-urgent',g.shoot ? g.game.durationMs-g.time <= 5000 : g.game.count-g.index <= 3);
    if (g.shoot && h.shoot) {
      h.shoot.classList.toggle('arc-pressed',!!g.charge);
      set(h.shoot,g.flight ? 'IN FLIGHT' : g.charge ? 'RELEASE IN GREEN' : 'HOLD & RELEASE TO SHOOT');
    } else if (h.pad) {
      const action = g.feedback && g.time-g.feedback.at < 160 ? g.feedback.action : null;
      if (h.active !== action) {
        h.active = action;
        for (const button of h.pad) button.classList.toggle('arc-pressed',button.dataset.arcMove === action);
      }
    }
  }

  function unmount(g) {
    if (g.raf != null) window.cancelAnimationFrame?.(g.raf);
    g.raf = null;
    for (const remove of g.listeners) remove();
    g.listeners.length = 0;
    g.gesture = null;
    if (!g.shoot) g.combineScene = null;
    g.canvas = g.ctx = g.floor = g.bowl = g.hud = null;
  }

  function stop() {
    if (run) unmount(run);
    state = 'hub';
    run = recap = null;
  }

  function start(mode,scored) {
    stopArcadeGame();
    if (mode !== 'shootout' && mode !== 'combine') return;
    const shoot = mode === 'shootout', status = arcadeStatus()[mode];
    const game = shoot ? shootoutCreate() : combineCreate();
    state = 'playing';
    run = {game,mode,shoot,scored:!!scored && status.left > 0, time:0,start:null,
      index:0,score:0,streak:0,results:[],listeners:[],charge:null,flight:null,
      readStart:0,feedback:null,readyAt:0,netAt:-1000,hitAt:-1000};
    const g = run;
    redraw();
    scheduleMount(g);
  }

  function finish(g) {
    if (run !== g) return;
    unmount(g);
    run = null;
    const prior = arcadeStatus()[g.mode].best || 0;
    const result = g.shoot ? shootoutFinish(g.results,g.scored) : combineFinish(g.results,g.scored);
    const best = g.scored && result.ok && result.score > prior;
    const totGems = (result.gems || 0) + (result.overflowGems || 0);
    const totGtp = result.gtp || 0;
    globalThis._arcLastReward = (g.scored && result.ok && (totGems > 0 || totGtp > 0))
      ? { mode: g.mode, gems: totGems, gtp: totGtp, doubled: false }
      : null;
    recap = {mode:g.mode,result,best};
    state = 'summary';
    playSfx('buzzer');
    if (result.tokens || best) playSfx('fanfare');
    else if (result.gems || result.gtp || result.overflowGems) playSfx('coin');
    redraw();
  }

  // The host replaces app.innerHTML even on incidental renders (e.g. audio changes).
  // Wait until that synchronous render is done and keep only one live binding.
  function scheduleMount(g) {
    if (g.pending || typeof document === 'undefined' || typeof window === 'undefined' ||
        typeof window.requestAnimationFrame !== 'function') return;
    g.pending = true;
    Promise.resolve().then(() => {
      g.pending = false;
      if (run === g) mount(g);
    });
  }

  function mount(g) {
    const byId = id => document.getElementById?.(id);
    const canvas = byId('arcCanvas');
    if (!canvas) { if (g.canvas) stop(); return; }
    if (canvas === g.canvas) return;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return stop();
    // A host redraw replaces the canvas during a live read. Keep only
    // the sound cues already played, releasing the old arena bitmaps.
    const {lastDribbleIdx=-1,lastSwishAt=null} = g.combineScene || {};
    unmount(g);
    g.canvas = canvas;
    g.ctx = ctx;
    g.hud = {score:byId('arcScore'),clock:byId('arcClock'),progress:byId('arcProg'),
      streak:byId('arcStreak'),shoot:byId('arcShoot'),
      pad:g.shoot ? null : document.querySelectorAll('[data-arc-move]')};
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const listen = (target,type,fn) => {
      target.addEventListener(type,fn);
      g.listeners.push(() => target.removeEventListener(type,fn));
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if ((g.floor || g.combineScene) && dpr === g.dpr) return;
      g.dpr = dpr;
      const {w,h} = SHOOTOUT_COURT;
      if (!g.shoot && typeof CombineScene !== 'undefined') {
        canvas.width = Math.round(w*dpr);
        canvas.height = Math.round(h*dpr);
        ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
        ctx.lineJoin = ctx.lineCap = 'round';
        const played = g.combineScene || {lastDribbleIdx,lastSwishAt};
        g.combineScene = CombineScene.createState(dpr);
        g.combineScene.lastDribbleIdx = played.lastDribbleIdx;
        g.combineScene.lastSwishAt = played.lastSwishAt;
        return;
      }
      const floor = g.floor = document.createElement('canvas');
      canvas.width = floor.width = Math.round(w*dpr);
      canvas.height = floor.height = Math.round(h*dpr);
      const base = floor.getContext('2d');
      for (const pen of [base,ctx]) {
        pen.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
        pen.lineJoin = pen.lineCap = 'round';
      }
      if (g.shoot) {
        g.bowl = makeBowl(dpr);
        g.floorYaw = null;
      } else drawCourt(base,false);
    };
    resize();
    listen(window,'resize',resize);
    if (g.start == null) {
      canvas.closest?.('.arc-game')?.scrollIntoView?.({block:'nearest',behavior:'instant'});
      g.start = performance.now();
    }
    bindControls(g,listen);
    function frame(now) {
      if (run !== g || g.canvas !== canvas) return;
      g.raf = null;
      if (canvas.isConnected === false) return mount(g);
      g.reduced = !!reduced?.matches;
      const t = Math.max(g.time,now-g.start);
      advance(g,t);
      if (run !== g) return;
      updateHUD(g);
      paint(g);
      g.raf = window.requestAnimationFrame(frame);
    }
    g.raf = window.requestAnimationFrame(frame);
  }

  const wing = {x:300,y:223};
  function bindControls(g,listen) {
    const canvas = g.canvas;
    const sync = () => {
      if (run !== g || canvas.isConnected === false) return false;
      advance(g,Math.max(g.time,performance.now()-g.start));
      return run === g;
    };
    function charge(id) {
      if (!sync() || g.flight || g.charge) return;
      g.charge = {id,at:g.time};
      playSfx('tick');
    }
    function answer(action) {
      if (sync() && !g.feedback) scoreRead(g,action);
    }
    const position = e => {
      const rect = canvas.getBoundingClientRect();
      return {x:(e.clientX-rect.left)*SHOOTOUT_COURT.w/rect.width,
        y:(e.clientY-rect.top)*SHOOTOUT_COURT.h/rect.height};
    };
    function down(e) {
      if (e.button !== 0 || e.isPrimary === false) return;
      e.preventDefault();
      if (e.currentTarget.hasPointerCapture && !e.currentTarget.hasPointerCapture(e.pointerId)) {
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Pointer already ended. */ }
      }
      if (g.shoot) return charge(e.pointerId);
      if (!sync() || g.feedback) return;
      g.gesture = {...position(e),id:e.pointerId,index:g.index};
    }
    function swipe(e,up) {
      const p = g.gesture;
      if (!p || p.id !== e.pointerId) return;
      const {x,y} = position(e);
      const dx = x-p.x, dy = y-p.y;
      const move = combineClassifySwipe(dx,dy);
      if (!move && !up) return;
      g.gesture = null;
      if (!sync() || p.index !== g.index || g.feedback) return;
      if (move) scoreRead(g,move);
      else if (Math.hypot(dx,dy) < 22) {
        const read = g.game.reads[g.index];
        const isDouble = !!(read && read.cue === 'double');
        if (g.combineScene && typeof CombineScene !== 'undefined') {
          // The projection is at the shoes. Include the torso, head and PASS marker.
          const target = CombineScene.getWingScreenPos(SHOOTOUT_COURT.w,SHOOTOUT_COURT.h);
          const nearestY = Math.max(target.y-135,Math.min(y,target.y+20));
          const hitWing = Math.hypot(x-target.x,y-nearestY) <= 78;
          const hitRightQuad = isDouble && x >= 200 && y >= 110 && y <= 360;
          if (hitWing || hitRightQuad) scoreRead(g,'pass');
        } else if (Math.hypot(x-wing.x,y-wing.y) <= 78 || (isDouble && x >= 200 && y >= 110 && y <= 360)) {
          scoreRead(g,'pass');
        }
      }
    }
    function release(id) {
      if (g.charge?.id === id && sync() && g.charge) launch(g,g.time);
    }
    function cancel(e) {
      if (!e || e.pointerId === g.charge?.id) g.charge = null;
      if (!e || e.pointerId === g.gesture?.id) g.gesture = null;
    }
    listen(canvas,'pointerdown',down);
    if (g.shoot) listen(g.hud.shoot,'pointerdown',down);
    else {
      listen(canvas,'pointermove',e => swipe(e,false));
      for (const button of g.hud.pad) {
        listen(button,'pointerdown',e => {
          if (e.button !== 0 || e.isPrimary === false) return;
          e.preventDefault();
          answer(button.dataset.arcMove);
        });
        // Keyboard activation and assistive clicks have no pointerdown.
        listen(button,'click',e => { if (e.detail === 0) answer(button.dataset.arcMove); });
      }
    }
    listen(window,'pointerup',e => g.shoot ? release(e.pointerId) : swipe(e,true));
    listen(window,'pointercancel',cancel);
    listen(window,'blur',() => cancel());
    listen(window,'keydown',e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target?.matches?.('input,textarea,select,[contenteditable=true]')) return;
      const code = e.code || (e.key === ' ' ? 'Space' : e.key);
      if (g.shoot ? code !== 'Space' : !keys[code]) return;
      if (code === 'Space' && e.target?.classList?.contains('arc-exit')) return;
      e.preventDefault();
      if (e.repeat) return;
      if (g.shoot) charge('space');
      else answer(keys[code]);
    });
    listen(window,'keyup',e => {
      if (g.shoot && (e.code === 'Space' || e.key === ' ')) release('space');
    });
  }

  function scoreRead(g,action) {
    const read = g.game.reads[g.index];
    const elapsed = g.time-g.readStart;
    const reaction = elapsed-read.cueDelayMs;
    if (action !== 'timeout' && reaction < 0 && elapsed < 220) return;
    const result = reaction < 0 ? combineScoreRead(read,'false_start',-1,g.streak) :
      combineScoreRead(read,action,reaction,g.streak);
    g.results.push(result);
    g.score = Math.max(0,g.score+result.delta);
    g.streak = result.nextStreak;
    g.feedback = {result,action,at:g.time,reaction:Math.round(reaction)};
    if (action === 'timeout' && g.time >= g.readStart+read.slotMs) return;
    if (result.correct && (action === 'left' || action === 'right' || action === 'down')) playSfx('squeak');
    playSfx(result.correct ? 'good' : 'bad');
    if (result.correct && read.spotlight) playSfx('cheer');
  }

  // Resolve every elapsed slot, including skipped frames and background tabs.
  function advanceReads(g) {
    while (g.index < g.game.count) {
      const read = g.game.reads[g.index], elapsed = g.time-g.readStart;
      if (!g.feedback && elapsed > read.cueDelayMs+read.windowMs) scoreRead(g,'timeout');
      if (g.feedback) {
        const hold = g.feedback.result.correct ? 620 : 520;
        if (g.time-g.feedback.at >= hold) {
          g.readStart = g.time;
          g.index++;
          g.cued = false;
          g.feedback = g.gesture = null;
          continue;
        }
        return;
      }
      if (elapsed < read.slotMs) {
        if (elapsed >= read.cueDelayMs && !g.cued) {
          g.cued = true;
          playSfx('tick');
        }
        return;
      }
      g.readStart += read.slotMs;
      g.index++;
      g.cued = false;
      g.feedback = g.gesture = null;
    }
    finish(g);
  }

  function launch(g,at) {
    const shot = g.game.shots[g.index];
    const held = at-g.charge.at;
    const grade = shootoutGrade(shot,held);
    g.charge = null;
    const duration = shot.T*1000;
    // A quick tap still completes the lift to the fingers within the shot's
    // original flight time. Grade and meter both use the actual input time.
    const windup = 165*(1-smooth((held/shot.targetMs-.45)/.55));
    const f = g.flight = {shot,grade,held,at,duration,windup,heat:g.streak,impact:duration};
    if (!grade.rimHit) return;
    // Enter the rules' local rim plane one ball + post radius above the iron.
    const c = SHOOTOUT_COURT, offset = grade.targetOffsetX;
    // Solve the descending contact time from the shot's authored arc.
    let lo = .6, hi = 1;
    for (let i=0;i<12;i++) {
      const mid = (lo+hi)/2;
      if (shootoutArcPoint(shot,mid,offset).y < c.rimY-c.postR-c.ballR) lo = mid;
      else hi = mid;
    }
    f.impact = lo*duration;
    f.bounce = {x:c.rimX+offset,y:c.rimY-c.postR-c.ballR,
      vx:Math.sign(offset)*(grade.made ? -8 : 35),vy:192,bounces:0};
    f.steps = 0;
  }

  function bounce(g,f,age) {
    const hz = SHOOTOUT_COURT.stepHz;
    const steps = Math.min(Math.ceil(.28*hz),Math.floor(age*hz/1000));
    while (f.steps < steps) {
      f.bounce = shootoutStepBounce(f.bounce,1/hz);
      f.steps++;
      if (f.bounce.hit && !f.clanked) {
        f.clanked = true;
        g.hitAt = f.at+f.impact+f.steps*1000/hz;
        g.hitSide = Math.sign(f.grade.targetOffsetX);
        playSfx('tap');
      }
    }
  }

  function settle(g,f) {
    const {grade,shot} = f;
    f.settled = true;
    g.results.push(grade);
    g.score += grade.pts;
    g.streak = grade.made ? g.streak+1 : 0;
    if (grade.made) {
      g.netAt = g.time;
      if (grade.swish) playSfx('swish');
      if (grade.grade !== 'perfect') playSfx('good');
      if (shot.money || g.streak === 3 || g.streak === 5) playSfx('cheer');
    } else playSfx('bad');
    const labels = {perfect:'PERFECT SWISH! +1',clean:'CLEAN +1',rim_in:'RIM IN +1',rim_out:'CLANK',
      miss:grade.signedErr < 0 ? 'SHORT' : 'LONG'};
    const label = shot.money && grade.made ? 'MONEY BALL! +2' : labels[grade.grade];
    g.callout = {label,at:g.time,good:grade.made};
  }

  function advance(g,t) {
    g.time = t;
    if (!g.shoot) {
      advanceReads(g);
      const scene = g.combineScene;
      if (scene && !g.feedback) {
        // The ball contacts the floor halfway through each dribble. Input
        // sync and the animation frame can both advance the same beat.
        const beat = Math.floor(t/480-.5);
        if (beat > scene.lastDribbleIdx) {
          scene.lastDribbleIdx = beat;
          if (t-(beat+.5)*480 < 80) playSfx('dribble');
        }
      }
      return;
    }
    const end = g.game.durationMs;
    if (g.charge) {
      const max = g.charge.at+g.game.shots[g.index].targetMs*1.45;
      if (max <= Math.min(end,t)) launch(g,max);
    }
    // A ball already in the air at the horn still counts.
    const f = g.flight;
    if (f) {
      const age = t-f.at-f.impact;
      if (f.bounce && age >= 0) bounce(g,f,age);
      const after = age-(f.bounce ? 280 : 0);
      if (!f.settled && after >= 0) settle(g,f);
      if (after < (g.index+1 === g.game.shots.length || t >= end ? 650 : 300)) return;
      if (g.index+1 === g.game.shots.length) return finish(g);
      g.flight = null;
      g.index++;
      g.readyAt = t;
    }
    if (t >= end) finish(g);
  }

  // Shared canvas primitives. The Combine keeps its own fixed court and players.
  const tau = Math.PI*2;
  const unit = x => Math.max(0,Math.min(1,x));
  const smooth = x => unit(x)**2*(3-2*unit(x));
  const ease = x => 1-(1-unit(x))**3;
  const mix = (a,b,t) => a+(b-a)*t;
  function gradient(grad,...colors) {
    colors.forEach((color,i) => grad.addColorStop(i/(colors.length-1),color));
    return grad;
  }
  function rect(c,x,y,w,h,color,r=0) {
    c.fillStyle = color;
    if (!r) return c.fillRect(x,y,w,h);
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fill();
  }
  function path(c,color,width,...points) {
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  function oval(c,x,y,rx,ry,color,width=0,start=0,end=tau) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,start,end);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function type(c,str,x,y,size,color,heavy=900,italic=false) {
    c.fillStyle = color;
    c.font = `${italic ? 'italic ' : ''}${heavy} ${size}px "Arial Black",Arial,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(str,x,y);
  }
  function glow(c,x,y,r,color) {
    oval(c,x,y,r,r,gradient(c.createRadialGradient(x,y,0,x,y,r),color,'transparent'));
  }
  function threeLine(c,color,width) {
    path(c,color,width,57,78,57,203);
    oval(c,180,203,123,129,color,width,0,Math.PI);
    path(c,color,width,303,78,303,203);
  }
  function drawCourt(c,shoot) {
    let seed = 94;
    const rand = () => (seed=seed*16807%2147483647)/2147483647;
    const ink = '#fff4d7', trim = shoot ? '#ffb342' : '#ffce61';
    rect(c,0,0,360,420,'#11131e');
    // Seating tiers, fan silhouettes, rail and arena lamps.
    for (let row=0;row<4;row++) {
      const y = 9+row*11;
      rect(c,0,y+3,360,2,'#272839');
      for (let x=-5;x<365;x+=9) {
        const sx = x+rand()*5, sy = y-rand()*5;
        oval(c,sx,sy+5,4.5,4,['#332b36','#2d3547','#642f26','#393347','#131827'][Math.floor(rand()*5)]);
        oval(c,sx,sy,2.4,2.6,rand() < .18 ? '#a66d50' : '#53434a');
        if (rand() < .08) glow(c,sx,sy,4,'#fffad5');
      }
    }
    rect(c,0,44,360,35,gradient(c.createLinearGradient(0,44,0,79),'#0a0c14','#25202b','#100d17'));
    for (const x of [47,313]) {
      path(c,'#fff9da0f',0,x-28,6,x+28,6,360-x*.5,350,60-x*.2,350);
      glow(c,x,6,74,'#ffe7ba70');
      for (let j=-2;j<=2;j++) {
        rect(c,x+j*12-4,5,9,3,'#fffde9',1);
        glow(c,x+j*12,7,12,'#fff0c59a');
      }
    }
    rect(c,0,45,360,1.5,trim);
    rect(c,0,59,360,1,'#945136');
    for (const x of [72,288]) {
      type(c,shoot ? 'BUILD A GOAT' : 'DRAFT  //  24',x,53,9,'#ffcf70',900,true);
      for (const side of [-1,1]) {
        for (let i=0;i<3;i++) {
          const a = x+side*(44+i*6);
          path(c,trim,1.6,a,50,a+side*3,53,a,56);
        }
      }
    }
    if (!shoot) {
      type(c,'COMBINE',73,69,12,'#f0dfc58c',900,true);
      type(c,'COMBINE',287,69,12,'#f0dfc58c',900,true);
    }
    // Staggered maple strips, pores and specular reflections.
    const wood = ['#cf8748','#de9958','#d98f50','#e19e5a','#d69153','#d18b52'];
    for (let i=0;i<30;i++) {
      const x = i*12;
      for (let y=78-rand()*95;y<420;) {
        const h = 64+rand()*95, top = Math.max(y,78);
        if (y+h <= top) { y += h; continue; }
        rect(c,x,top,12,y+h-top,wood[Math.floor(rand()*wood.length)]);
        rect(c,x,top,12,.7,'#7037184a');
        rect(c,x,top,.75,y+h-top,'#7837176b');
        rect(c,x+1,top,.55,y+h-top,'#fff8b73f');
        for (let k=0;k<8;k++) {
          const gx = x+2+rand()*9, gy = top+rand()*(y+h-top);
          const len = Math.max(0,Math.min(y+h-gy,8+rand()*42));
          path(c,k%2 ? '#7734171c' : '#fff7bc27',.45,gx,gy,gx+.65,gy+len*.55,gx,gy+len);
        }
        y += h;
      }
    }
    rect(c,0,78,360,342,gradient(c.createLinearGradient(0,78,0,420),'#421e123d','#ffd47717','#5e220b35'));
    const edge = shoot ? '#39151f' : '#171e29';
    path(c,edge,0,0,78,20,78,5,420,0,420);
    path(c,edge,0,360,78,340,78,355,420,360,420);
    path(c,ink,2,5,420,20,78,340,78,355,420);
    const lineY = shoot ? 211 : 230;
    const lane = gradient(c.createLinearGradient(0,78,0,lineY),shoot ? '#451628ee' : '#151922fa',shoot ? '#873421dc' : '#343443f2');
    path(c,lane,0,132,79,228,79,239,lineY,121,lineY);
    path(c,ink,2,132,79,121,lineY,239,lineY,228,79);
    for (let i=0;i<4;i++) {
      const y = 135+i*19;
      const dx = 48+11*(y-79)/(lineY-79);
      for (const side of [-1,1]) path(c,ink,i ? 1.6 : 5,180+side*dx,y,180+side*(dx+7),y);
    }
    oval(c,180,lineY,42,32,ink,1.9,0,Math.PI);
    c.setLineDash([5,5]);
    oval(c,180,lineY,42,32,'#fff4d7c9',1.3,Math.PI,tau);
    c.setLineDash([]);
    oval(c,180,123,30,24,ink,1.8,0,Math.PI);
    for (const x of [150,210]) path(c,ink,1.8,x,115,x,123);
    path(c,'#fffbe436',0,36,79,63,79,141,420,89,420);
    path(c,'#fffbe436',0,324,79,297,79,219,420,271,420);
    threeLine(c,'#682b1f88',5);
    c.shadowColor = '#ffdc80';
    c.shadowBlur = 7;
    threeLine(c,ink,2.6);
    c.shadowBlur = 0;
    if (!shoot) {
      for (let i=0;i<12;i++) {
        const y = 245+i*11, w = i%3 ? 7 : 14;
        for (const side of [-1,1]) {
          const x = 180+side*(70+i*2);
          path(c,'#392c26a3',2,x,y,x+side*w,y);
        }
      }
    } else {
      // Center-court stamp.
      oval(c,180,282,38,26,'#622a2038',2);
      type(c,'GOAT',180,283,20,'#61221d55',900,true);
      path(c,'#60201c55',1.8,162,295,198,295);
    }
    rect(c,0,78,360,342,gradient(c.createRadialGradient(180,132,42,180,180,290),
      '#fff6bf14','#46180708','#140d248f'));
    drawBoard(c);
  }

  function drawBoard(c) {
    const {rimX:x,rimY:y} = SHOOTOUT_COURT;
    c.save();
    c.translate(x,y);
    oval(c,3,-13,49,8,'#1b10183a');
    rect(c,-12,-73,24,47,'#0e101b',4);
    rect(c,-9,-70,18,39,'#3d4658',3);
    path(c,'#fb9738',2,-6,-65,0,-61,6,-65);
    rect(c,-39,-46,78,39,'#111725',4);
    const metal = gradient(c.createLinearGradient(0,-44,0,-8),'#fff','#84929b','#d3dae4','#636a7c');
    rect(c,-37,-44,74,35,metal,3);
    rect(c,-34,-41,68,29,'#1c2732',2);
    rect(c,-33,-40,66,27,gradient(c.createLinearGradient(-33,-40,30,-13),'#99bfcb9e','#cce7ee63','#455365bb'),1);
    path(c,'#ffffff45',0,-32,-14,-16,-40,-7,-40,-23,-14);
    path(c,'#ffffff27',0,4,-14,20,-40,24,-40,8,-14);
    path(c,'#fff6e0',3,-12,-14,-12,-30,12,-30,12,-14,-12,-14);
    path(c,'#f75d2a',1.8,-12,-14,-12,-30,12,-30,12,-14,-12,-14);
    rect(c,-35,-11,70,4,'#242c40',1);
    rect(c,-6,-14,12,10,'#b43a13',1);
    path(c,'#ff8342',2.4,-5,-11,-8,-3,8,-3,5,-11);
    c.restore();
  }

  function hoop(c,g,front) {
    const {rimX:x,rimY:y,rimR:r} = SHOOTOUT_COURT;
    const age = Math.max(0,g.time-g.netAt)/1000, hit = Math.max(0,g.time-g.hitAt)/1000;
    const shake = g.reduced ? 0 : Math.sin(hit*104)*Math.exp(-hit*14);
    if (!front) {
      oval(c,x,y,r,4,'#7c260c',3.6,Math.PI,tau);
      oval(c,x,y-1,r,4,'#ff7735',2,Math.PI,tau);
      return;
    }
    // Each row trails the one above it. Alternate half-mesh offsets connect
    // neighboring strands as the impulse travels down and rebounds.
    let last;
    for (let row=0;row<=6;row++) {
      const v = row/6, t = Math.max(0,age-.066*v);
      const pull = g.reduced ? 0 : Math.exp(-t*6.7)*Math.sin(t*23);
      const width = r-4*v+4*v*pull+shake*v;
      const line = [];
      for (let j=0;j<=8;j++) {
        const u = (j+(row%2 && j>0 && j<8 ? .5 : 0))/4-1;
        const px = x+width*u+v*(shake*4+pull*3);
        const py = y+2+v*(19+pull*20)+2*(1-u*u);
        line.push([px,py]);
        if (last) {
          const k = j+(row%2 ? 1 : -1);
          path(c,'#fff6eecf',.85,...last[j],px,py);
          if (last[k]) path(c,'#fff6eebd',.8,...last[k],px,py);
        }
      }
      last = line;
    }
    oval(c,x,y+1,r,4,'#812708',3.5,0,Math.PI);
    oval(c,x,y,r,4,'#ff6824',2.7,0,Math.PI);
    oval(c,x,y-.55,r,4,'#ffce78',1,0,Math.PI);
    for (const sign of [-1,1]) oval(c,x+r*sign,y,1.9,1.7,'#ff8640');
  }

  function ball(c,x,y,r,money,spin=0,heat=0) {
    if (heat >= 3) glow(c,x,y,r*(heat >= 5 ? 3.4 : 2.35),'#ffb700ee');
    c.save();
    c.translate(x,y);
    c.scale(r/10,r/10);
    oval(c,0,0,10,10,money ? '#f4f6f9' : '#f8741d');
    c.clip();
    c.save();
    c.rotate(spin);
    if (money) {
      rect(c,-11,-11,22,8,'#ee2b3d');
      rect(c,-11,3,22,8,'#1858ce');
    } else if (r > 7) {
      for (let i=-3;i<=3;i++) {
        for (let j=-3;j<=3;j++) rect(c,i*2.6+j%2,j*2.6,.8,.8,'#782c1970');
      }
    }
    c.beginPath();
    c.moveTo(-10,0); c.bezierCurveTo(-4,1,4,1,10,0);
    c.moveTo(0,-10); c.lineTo(0,10);
    for (const side of [-1,1]) {
      c.moveTo(side*7,-7.5);
      c.bezierCurveTo(side*2.5,-4,side*2.5,4,side*7,7.5);
    }
    c.lineWidth = 1.25;
    c.strokeStyle = money ? '#162344' : '#371b14';
    c.stroke();
    c.restore();
    oval(c,0,0,10,10,gradient(c.createRadialGradient(-4,-5,0,-2,-3,14),'#fff7bca3','#ffb35e00','#2b0909a6'));
    c.restore();
    oval(c,x,y,r,r,money ? '#f8ecd6' : '#502113',.95);
  }

  // Shootout world space is in feet. +y runs from the basket towards midcourt.
  // Travel along the arc between stations so the lens doesn't cut through the key.
  const stations = [[-22,3],[-18,15.5],[0,24],[18,15.5],[22,3]].map(([x,y]) =>
    ({angle:Math.atan2(x,y),distance:Math.hypot(x,y)}));
  function camera(g,shot) {
    const b = stations[shot.rack], a = stations[shot.rack-1] || b;
    const pan = g.reduced || shot.ball ? 1 : smooth((g.time-g.readyAt)/450);
    const angle = mix(a.angle,b.angle,pan), radius = mix(a.distance,b.distance,pan);
    const side = Math.sin(angle), yaw = angle-Math.asin(3.8*side/radius);
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const distance = radius*Math.cos(angle-yaw), offset = 2.15*side;
    return {yaw,sin,cos,side,moving:pan<1 && a!==b,wx:radius*side,wy:radius*Math.cos(angle),
      x:2*distance*sin+offset*cos,y:2*distance*cos-offset*sin,focal:21*distance};
  }

  function project(wx,wy,wz,cam) {
    const dx = wx-cam.x, dy = wy-cam.y;
    const scale = cam.focal/Math.max(2,-dx*cam.sin-dy*cam.cos);
    return {x:180+(dx*cam.cos-dy*cam.sin)*scale,y:84+(14-wz)*scale,scale};
  }

  function star(c,x,y,r,color) {
    const pts = [];
    for (let i=0;i<10;i++) {
      const a = i*tau/10, d = i%2 ? r*.46 : r;
      pts.push(x+Math.sin(a)*d,y-Math.cos(a)*d);
    }
    path(c,color,0,...pts);
  }

  function softOval(c,x,y,w,h,color) {
    c.save();
    c.translate(x,y);
    c.scale(w,h);
    glow(c,0,0,1,color);
    c.restore();
  }

  // One repeatable panorama per backing resolution. Only the crop moves on a pan.
  function makeBowl(dpr) {
    const bowl = document.createElement('canvas');
    bowl.width = Math.round(720*dpr);
    bowl.height = Math.round(225*dpr);
    const c = bowl.getContext('2d');
    c.scale(bowl.width/720,bowl.height/225);
    let seed = 518;
    const rand = () => (seed=seed*16807%2147483647)/2147483647;
    rect(c,0,0,720,225,gradient(c.createLinearGradient(0,0,0,210),'#070d1c','#1b2a40','#101523'));
    for (let x=0;x<720;x+=36) {
      path(c,'#293446',1,x,0,x+18,28,x+36,0);
      rect(c,x,27,36,2,'#374354');
    }
    for (let row=0;row<13;row++) {
      const gap = row<5 ? 6 : 8, y = 40+row*8+(row>=5 ? 11 : 0)+(row>=9 ? 9 : 0);
      rect(c,0,y+4,720,2,'#080e1d');
      for (let x=0;x<720;x+=gap) {
        if (x%180>165) continue;
        const px = x+rand()*4, py = y-rand()*5, r = gap*.25;
        const shirt = ['#26344d','#42516a','#683741','#131a2b','#151d31','#86604b','#2d364d'][Math.floor(rand()*7)];
        oval(c,px,py+3*r,r*2.1,r*2.5,shirt);
        oval(c,px,py,r,r*1.25,rand()<.18 ? '#a07860' : '#56505a');
        oval(c,px,py-r*.6,r*1.08,r*.8,'#181c29');
        if (rand()<.11) {
          glow(c,px,py,3+rand()*5,rand()<.5 ? '#c6e9ff96' : '#ffe2acbc');
          oval(c,px,py,.85,.85,'#ffe6bd');
        }
      }
    }
    rect(c,0,30,720,144,gradient(c.createLinearGradient(0,32,0,170),'#050a1eb0','#11163157','#070a16bc'));
    for (const y of [75,119]) {
      rect(c,0,y,720,7,'#0a1223');
      rect(c,0,y,720,1,'#bd8144');
      rect(c,0,y+6,720,.55,'#ffcc69');
      for (let x=0;x<720;x+=36) {
        rect(c,x+6,y+2,26,2,x%108 ? '#47516b' : '#dc8d45');
        star(c,x+2,y+3.5,2.4,'#ffdb8d');
      }
    }
    for (let x=60;x<720;x+=120) {
      const aim = x+(x%240===60 ? 86 : -86);
      const beam = gradient(c.createLinearGradient(x,14,aim,192),'rgba(255,215,150,.16)','rgba(255,215,150,.08)','#ffd79600');
      path(c,beam,0,x-14,17,x+14,17,aim+47,200,aim-47,200);
      glow(c,x,18,56,'#ffc78991');
      rect(c,x-24,11,48,10,'#070d18',2);
      for (let j=-2;j<=2;j++) {
        rect(c,x+j*9-3.6,14,7.2,4,'#fffce9',1);
        glow(c,x+j*9,16,14,'#fff5cde6');
      }
      softOval(c,x,16,48,3,'#fffddad9');
    }
    return bowl;
  }

  function trace(c,points,color,width=0) {
    c.beginPath();
    c.moveTo(points[0].x,points[0].y);
    for (let i=1;i<points.length;i++) c.lineTo(points[i].x,points[i].y);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }

  function ribbon(c,cam,x,y,dx,dy,count) {
    const at = (u,z) => project(x+dx*u,y+dy*u,z,cam);
    for (let i=0;i<count;i++) {
      const a = at(i,0), b = at(i+1,0);
      if (Math.max(a.x,b.x)<0 || Math.min(a.x,b.x)>360 || Math.min(a.y,b.y)>430) continue;
      const l = at(i,2.85), r = at(i+1,2.85);
      trace(c,[a,l,r,b],'#0a0e19');
      trace(c,[l,r],'#e89c45',1);
      trace(c,[a,b],'#8d4c24',1.6);
      const mid = at(i+.5,1.35);
      c.save();
      c.transform((b.x-a.x)/196,(b.y-a.y)/196,0,mid.scale/6,mid.x,mid.y);
      rect(c,-98,-7,196,14,gradient(c.createLinearGradient(0,-7,0,7),'#221924','#523024','#160e1e'));
      c.save();
      c.scale(.91,1);
      if (!cam.moving) {
        c.shadowBlur = 3;
        c.shadowColor = '#ff9d35';
      }
      type(c,'ALL-STAR 3PT CONTEST · BUILD A GOAT',0,.5,8.6,'#ffce74',900,true);
      c.restore();
      for (const sign of [-1,1]) star(c,sign*92,0,4.1,'#ffe6a1');
      c.restore();
    }
  }

  function courtArc(cam,x,y,r,a,b,n) {
    const pts = [];
    for (let i=0;i<=n;i++) {
      const t = mix(a,b,i/n);
      pts.push(project(x+r*Math.cos(t),y+r*Math.sin(t),0,cam));
    }
    return pts;
  }

  function hardwood(c,cam) {
    const at = (x,y) => project(x,y,0,cam);
    const quad = (x,y,w,h) => [at(x,y),at(x+w,y),at(x+w,y+h),at(x,y+h)];
    const apron = gradient(c.createLinearGradient(0,150,0,420),'#221524','#562035','#221828');
    trace(c,quad(-34,-14,68,58),apron);
    ribbon(c,cam,-34,-14,17,0,4);
    ribbon(c,cam,-34,42,0,-18.67,3);
    ribbon(c,cam,34,-14,0,18.67,3);
    trace(c,[at(-25.5,42),at(-25.5,-5.8),at(25.5,-5.8),at(25.5,42)],'#e9b05f9c',1);
    for (const side of [-1,1]) {
      for (let i=0;i<5;i++) {
        const x = (6.5+i*3.8)*side;
        const points = [];
        for (let j=0;j<10;j++) {
          const a = j*tau/10, r = j%2 ? .55 : 1.25;
          points.push(at(x+Math.sin(a)*r,-9-Math.cos(a)*r));
        }
        trace(c,points,'#f3c7808c');
      }
    }
    const floor = quad(-25,-5.25,50,47);
    trace(c,floor,'#cd874f');
    c.save();
    c.clip();
    const wood = ['#d98e4c','#e29f57','#df9a56','#ecad68','#d89552','#e7a15b','#edac63'];
    let seed = 186;
    const rand = () => (seed=seed*16807%2147483647)/2147483647;
    for (let i=0;i<80;i++) {
      const x = i*.625-25;
      for (let y=-5.25-rand()*7;y<42;) {
        const h = 5+rand()*5, color = wood[Math.floor(rand()*wood.length)];
        const a = at(x,y), b = at(x+.625,y+h);
        if (Math.min(a.y,b.y)<435 && Math.max(a.x,b.x)>-22 && Math.min(a.x,b.x)<382) {
          const d = at(x+.625,y), e = at(x,y+h);
          trace(c,[a,d,b,e],color);
          if (!cam.moving) {
            trace(c,[d,a,e],'#79381849',.5);
            trace(c,[at(x+.1,y+.1),at(x+.1,y+h-.15)],'#ffedab55',.55);
            trace(c,[at(x+.42,y+.5),at(x+.35,y+h*.64),at(x+.47,y+h-.3)],'#8b371628',.55);
          }
        }
        y += h;
      }
    }
    rect(c,0,150,360,270,gradient(c.createLinearGradient(0,150,0,420),'#ffe9ac92','#fff2b522','#84351452'));
    const ink = '#fff3cf';
    const lane = quad(-8,-5.25,16,19);
    trace(c,lane,gradient(c.createLinearGradient(0,175,0,301),'#451526eb','#921f37ed','#5b1428f0'));
    trace(c,[...lane,lane[0]],ink,1.6);
    const ft = 13.75;
    trace(c,courtArc(cam,0,ft,6,0,Math.PI,40),ink,1.7);
    c.setLineDash([5,5]);
    trace(c,courtArc(cam,0,ft,6,Math.PI,tau,40),'#fff0d3be',1.2);
    c.setLineDash([]);
    trace(c,[at(4,-1.3),...courtArc(cam,0,0,4,0,Math.PI,36),at(-4,-1.3)],ink,1.5);
    for (let i=0;i<4;i++) for (const side of [-1,1]) {
      const y = 1.7+i*3.2;
      trace(c,[at(side*8,y),at(side*8.85,y)],ink,i ? 1.5 : 3.7);
    }
    const stamp = [];
    for (let i=0;i<10;i++) {
      const angle = tau*i/10, r = i%2 ? 1.36 : 3.3;
      stamp.push(at(r*Math.sin(angle),7.5-r*Math.cos(angle)));
    }
    trace(c,stamp,'#ffe7b43b');
    const pool = at(0,2);
    softOval(c,pool.x,pool.y,128,48,'#ffde9380');
    for (let i=-2;i<=2;i++) {
      softOval(c,pool.x+10*i,pool.y+8,6,41,'#fff6bd30');
      softOval(c,pool.x+10*i,pool.y+9,5,1.3,'#fff5d582');
    }
    for (const d of [-1,1]) {
      softOval(c,pool.x+d*108,264,50,161,'#fffbce72');
      path(c,'#fff5c629',0,pool.x+d*96,175,pool.x+d*109,175,pool.x+d*155,420,pool.x+d*119,420);
    }
    c.restore();
    trace(c,[...floor,floor[0]],ink,2.3);
    const angle = Math.acos(22/23.75);
    const arc = [at(22,-5.25),...courtArc(cam,0,0,23.75,angle,Math.PI-angle,84),at(-22,-5.25)];
    trace(c,arc,'#6d311b96',5);
    trace(c,arc,ink,3);
    rect(c,0,145,360,275,gradient(c.createRadialGradient(180,245,42,180,245,256),'#33081200','#39152a0d','#1e0b2399'));
    return arc;
  }

  function glass(c,cam) {
    const post = (y,z) => project(0,y,z,cam);
    const base = post(-8.4,0), upright = post(-7.7,8.1), mount = post(-1.45,10);
    softOval(c,base.x,base.y,36,9,'#130e1eaa');
    trace(c,[base,upright,mount],'#0a1121',15);
    trace(c,[base,upright,mount],'#424e60',11);
    trace(c,[upright,mount],'#8e9eb1',2);
    trace(c,[post(-7.7,5.2),post(-3,9.5)],'#12192a',6);
    const w = base.scale*1.6, h = base.scale*6.7;
    rect(c,base.x-w+2,base.y-4,2*w-4,7,'#090e16',2);
    rect(c,base.x-w,base.y-h,2*w,h,gradient(c.createLinearGradient(base.x-w,0,base.x+w,0),
      '#0a0d19','#303950','#0d1427','#070b18'),4);
    rect(c,base.x-w+1,base.y-h+2,1,h-5,'#a6b8c994');
    rect(c,base.x-w,base.y-6,2*w,2,'#dc934e');
    star(c,base.x,base.y-19,6,'#e7b161');
    const at = (x,z) => project(x,-1.45,z,cam);
    const box = (w,b,t) => [at(-w,b),at(-w,t),at(w,t),at(w,b),at(-w,b)];
    const pane = box(3.4,9.35,13.45);
    trace(c,pane,'rgba(215,235,255,.18)');
    for (const x of [-3.25,-2.6,.95]) {
      const width = x===-3.25 ? .48 : .22;
      trace(c,[at(x,9.35),at(x+1.85,13.45),at(x+width+1.85,13.45),at(x+width,9.35)],'#f5fbff50');
    }
    trace(c,pane,'#081120',5);
    trace(c,pane,'#e63535',3.4);
    trace(c,pane,'#e1f2ff',1.55);
    trace(c,[pane[0],pane[3]],'#a2b3c8',4);
    trace(c,[pane[0],pane[3]],'#202c47',2);
    trace(c,box(1.22,10,11.84),'#fffaf0',2.4);
    trace(c,box(1.22,10,11.84),'#ff712e',1);
    trace(c,[mount,post(0,10)],'#6d2213',4.5);
    trace(c,[mount,post(0,10)],'#fa521f',2.3);
  }

  function arena(c,g,cam) {
    // Reproject only during the 450 ms sweep or on a backing-size change.
    if (g.floorYaw !== cam.yaw) {
      const base = g.floor.getContext('2d');
      // Reuse the same surface at logical resolution in motion. Keep the
      // live play and overlays at full backing resolution throughout.
      g.cropW = cam.moving ? Math.min(360,g.floor.width) : g.floor.width;
      g.cropH = cam.moving ? Math.min(420,g.floor.height) : g.floor.height;
      base.save();
      base.setTransform(g.cropW/360,0,0,g.cropH/420,0,0);
      base.beginPath();
      base.rect(0,0,360,420);
      base.clip();
      const offset = (cam.yaw*310+720)%720;
      base.drawImage(g.bowl,-offset,0,720,225);
      base.drawImage(g.bowl,720-offset,0,720,225);
      g.arc = hardwood(base,cam);
      glass(base,cam);
      base.restore();
      g.floorYaw = cam.yaw;
    }
    c.drawImage(g.floor,0,0,g.cropW,g.cropH,0,0,360,420);
    if (!g.reduced) {
      const flash = Math.floor(g.time/860), value = unit(1-g.time%860/125);
      if (value>0) {
        const x = 15+(flash*113+76)%330, y = 42+(flash*67)%78;
        glow(c,x,y,10*value,'#d2edffb3');
        path(c,'#f8ffffae',.8,x-4*value,y,x+4*value,y);
      }
    }
    if (g.streak>=3) {
      const fire = g.streak>=5;
      if (fire) trace(c,g.arc,'#ff390032',16);
      trace(c,g.arc,fire ? '#ff520071' : '#ff811a54',9);
      trace(c,g.arc,fire ? '#ff9317' : '#ff7922',5);
      trace(c,g.arc,fire ? '#fff899' : '#ffda86',2.4);
    }
    shotClock(c,g,project(0,-1.45,13.45,cam));
  }

  // Seven-segment LEDs, driven by the same tenths as the external HUD.
  const ledDigits = [63,6,91,79,102,109,125,7,127,111];
  const ledBars = [[-2,-6,2,-6],[3,-5,3,-1],[3,1,3,5],[-2,6,2,6],
    [-3,1,-3,5],[-3,-5,-3,-1],[-2,0,2,0]];
  function shotClock(c,g,top) {
    const x = top.x, y = top.y-14;
    const urgent = g.game.durationMs-g.time<5000;
    rect(c,x-23,y-12,46,25,'#8592a8',3);
    rect(c,x-22,y-11,44,23,'#070915',2.5);
    rect(c,x-19,y-8,38,17,'#240e16',1);
    c.save();
    c.shadowColor = '#ff2222';
    c.shadowBlur = urgent && !g.reduced ? 7+4*Math.sin(g.time*.018) : 4;
    const digits = clock(g).slice(0,-1);
    let dx = x-(digits.length-2)*5-2;
    c.beginPath();
    for (const ch of digits) {
      if (ch==='.') {
        c.moveTo(dx-3, y+5.5);
        c.lineTo(dx-3, y+6);
        dx += 4;
      } else {
        for (let i=0;i<7;i++) if (ledDigits[ch] & (1<<i)) {
          const [a,b,d,e] = ledBars[i];
          c.moveTo(dx+a,y+b);
          c.lineTo(dx+d,y+e);
        }
        dx += 10;
      }
    }
    c.strokeStyle = urgent ? '#ff8372' : '#ff4837';
    c.lineWidth = 1.75;
    c.stroke();
    c.restore();
  }

  // Two halves of the iron and net. Mesh rings alternate by half a diamond.
  function cylinder(c,g,rim,front) {
    const {x,y} = rim, r = .82*rim.scale;
    const hit = (g.time-g.hitAt)*.001, age = (g.time-g.netAt)*.001;
    const rimFlex = g.reduced ? 0 : 5*Math.sin(hit*39)*Math.exp(-hit*11);
    const sign = front ? 1 : -1;
    if (!front && g.streak>=3) glow(c,x,y,24,g.streak>=5 ? '#ff7600cf' : '#ff8b2466');
    c.beginPath();
    let prev;
    for (let row=0;row<=6;row++) {
      const v = row/6, t = Math.max(0,age-.06*v);
      const netWhip = g.reduced ? 0 : Math.sin(t*30)*Math.exp(-6.4*t);
      const width = r*(1-v*.4)+v*netWhip*5.8;
      const line = [];
      for (let j=0;j<=6;j++) {
        const a = Math.PI*(j+(row%2 && j>0 && j<6 ? .5 : 0))/6;
        const px = x+width*Math.cos(a)+v*(netWhip*5+rimFlex);
        const py = y+rimFlex+v*(18-9*netWhip)+sign*Math.sin(a)*(2.3-v);
        line.push({x:px,y:py});
        if (!prev) continue;
        for (const k of [j,j+(row%2 ? 1 : -1)]) if (prev[k]) {
          c.moveTo(prev[k].x,prev[k].y);
          c.lineTo(px,py);
        }
      }
      prev = line;
    }
    c.lineWidth = front ? .96 : .7;
    c.strokeStyle = front ? '#fffaf2f2' : '#bacde2aa';
    c.stroke();
    const a = front ? 0 : Math.PI;
    oval(c,x,y+rimFlex+.55,r,2.35,'#782611',3.7,a,a+Math.PI);
    oval(c,x,y+rimFlex,r,2.35,'#ff5919',2.6,a,a+Math.PI);
    oval(c,x,y+rimFlex-.6,r,2.35,'#ffbf63',.84,a,a+Math.PI);
  }

  function leather(c,x,y,r,money,spin=0,heat=0) {
    if (heat>=3) glow(c,x,y,r*(heat>=5 ? 3.1 : 2.35),'#ffab00f0');
    c.save();
    c.translate(x,y);
    c.scale(r/10,r/10);
    oval(c,0,0,10,10,money ? '#fffaf2' : '#f66b1c');
    c.clip();
    c.save();
    c.rotate(-.32+(money ? spin*.64 : 0));
    // Wrap the seam at the silhouette so backspin always rolls in one direction.
    const phase = 10*Math.sin((spin+Math.PI/2)%Math.PI-Math.PI/2);
    if (money) {
      for (const d of [-1,1]) {
        const edge = d*3.4+Math.sin(spin)*1.4;
        c.beginPath();
        c.moveTo(-11,d*13);
        c.lineTo(-11,edge-1.7);
        c.quadraticCurveTo(0,edge+3.6,11,edge-1.7);
        c.lineTo(11,d*13);
        c.fillStyle = d>0 ? '#174fc0' : '#ef2439';
        c.fill();
      }
      for (let i=-1;i<=1;i++) star(c,i*4,Math.sin(spin)*1.4+1-i*i*.5,1.95,'#1545ad');
    } else if (r>7) {
      for (let i=-4;i<=4;i++) for (let j=-4;j<=4;j++)
        rect(c,i*2.3+j%2,j*2.2,.68,.68,'#6f1c137a');
    }
    c.beginPath();
    const chord = Math.sqrt(Math.max(0,100-phase*phase));
    c.moveTo(-chord,phase);
    c.quadraticCurveTo(0,phase+chord*.18,chord,phase);
    c.moveTo(-1,-10);
    c.quadraticCurveTo(3,0,-1,10);
    for (const s of [-1,1]) {
      c.moveTo(s*7.6,-7);
      const drift = Math.sin(spin*2)*4;
      c.bezierCurveTo(s*3.1,-3+drift,s*3,3+drift,s*7.6,7);
    }
    c.lineWidth = money ? .62 : 1.1;
    c.strokeStyle = money ? '#0d21488a' : '#301414';
    c.stroke();
    c.restore();
    oval(c,0,0,10,10,gradient(c.createRadialGradient(-3,-5,0,-2,-3,14),'#fffbd77a','#ffd17400','#36090ec2'));
    oval(c,-3,-6,2.5,1.1,'#fff5da70');
    c.restore();
    oval(c,x,y,r,r,heat>=5 ? '#ffed7c' : money ? '#152448' : '#542418',.9);
  }

  // The sloped rails feed each remaining ball into the same reachable stop.
  function cart(c,shot,grab) {
    softOval(c,65,-2,49,10,'#271627a3');
    const chrome = (x,y,u,v) => {
      path(c,'#171e30',4,x,y,u,v);
      path(c,'#93a4bc',2.8,x,y,u,v);
      path(c,'#fffcf1',1,x-.52,y-.68,u-.52,v-.68);
    };
    for (const x of [40,91]) {
      const y = x===40 ? -5 : -10;
      for (const dx of [-4,4]) {
        const cy = y+(dx<0 ? -4 : 0);
        oval(c,x+dx,cy,4,4.5,'#101322');
        oval(c,x+dx,cy,2,2,'#98a7b9');
        chrome(x,cy-8,x+dx,cy-3);
      }
      chrome(x,y-5,x,y-57);
    }
    chrome(39,-15,92,-20);
    chrome(37,-56,94,-61);
    chrome(35,-60,35,-70);
    chrome(96,-63,96,-74);
    for (let i=shot.ball+(grab>0 ? 1 : 0);i<3;i++) {
      const n = i-shot.ball-smooth((grab-.14)/.86);
      leather(c,45+20.5*n,-63-2*n,9.8,i===2,n*.58);
    }
    chrome(36,-56,39,-53);
    chrome(39,-53,93,-58);
    chrome(93,-58,96,-63);
    rect(c,55,-58,23,8,'#192237',1);
    for (const d of [-1,0,1]) star(c,66.5+d*6,-54,2.75,'#ffc85a');
  }

  // Feet are the local origin. Hands, elbows and the ball use the same pose
  // coordinates so the grip follows the player through the gather and release.
  function athlete(c,x,y,scale,pose) {
    const {def=false,jersey=7,bend=0,lean=0,jump=0,step=0,arms,grip} = pose;
    const skin = def ? '#a76142' : '#80422c', light = def ? '#e49764' : '#c97748';
    const kit = def ? '#243e71' : '#ff9825', dark = def ? '#172444' : '#8e321b';
    const accent = def ? '#a7deff' : '#fff2c5';
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    oval(c,1,1,20-jump*.32,5,'#28152063');
    c.translate(0,-jump);
    const hip = -26+bend*6, shoulder = hip-20, head = shoulder-11;
    function limb(ax,ay,bx,by,cx,cy,w) {
      path(c,'#301d24',w+2,ax,ay,bx,by,cx,cy);
      path(c,skin,w,ax,ay,bx,by,cx,cy);
      path(c,light,w*.4,ax-1,ay-1,bx-1,by-1,cx-1,cy-1);
    }
    for (const side of [-1,1]) {
      const foot = side*(10+bend*7)+step*side;
      const fy = -3-Math.max(0,-side*step);
      const knee = side*(9+7*bend)-step;
      limb(side*5,hip,knee,hip+11,foot,fy,6);
      path(c,'#f6f2dd',6,mix(foot,knee,.25),fy-5,foot,fy);
      path(c,dark,5,foot,fy-1,foot+4*side,fy+1);
      path(c,accent,2,foot-2*side,fy+2,foot+6*side,fy+2);
    }
    path(c,'#151828',0,-10,hip-5,10,hip-5,13,hip+8,3,hip+10,0,hip+5,-3,hip+10,-13,hip+8);
    for (const d of [-1,1]) path(c,kit,2,d*10,hip-4,d*12,hip+7,d*5,hip+8);
    for (let i=0;i<2;i++) {
      const [ex,ey,hx,hy] = arms[i];
      const ax = lean+(i ? 9 : -9);
      limb(ax,shoulder+3,ex,ey,hx,hy,5.8);
      oval(c,hx,hy,3.7,3.9,light);
      path(c,accent,2.5,mix(hx,ex,.24)-1,mix(hy,ey,.24),mix(hx,ex,.24)+1,mix(hy,ey,.24));
    }
    c.save();
    c.translate(0,hip);
    c.transform(1,0,-lean/20,1,0,0);
    path(c,'#271920',0,-10,1,-12,-19,-6,-23,6,-23,12,-19,10,1);
    path(c,kit,0,-9,0,-11,-19,-6,-22,6,-22,11,-19,9,0);
    path(c,dark,0,6,-21,11,-19,9,0,3,0,8,-10);
    path(c,accent,1.8,-10,-18,-8,-6,-9,-1);
    path(c,accent,2,-5,-21,0,-17,5,-21);
    type(c,String(jersey),0,-8.5,12,def ? '#ffffff' : '#301827');
    c.restore();
    oval(c,lean,head+2,8.3,9.1,'#301b1a');
    oval(c,lean,head+2,7.5,8,skin);
    oval(c,lean,head-2,8.1,def ? 5.4 : 8,'#221a22');
    for (let i=-2;i<=2;i++) oval(c,lean+i*3,head-6+Math.abs(i),2.9,3,'#231921');
    path(c,def ? '#96ceff' : '#fff3d5',2.3,lean-7,head-1,lean,head-2,lean+7,head-1);
    if (def) {
      for (const d of [-1,1]) path(c,'#2a1721',1.65,lean+d*2,head+2,lean+d*5,head+1);
      path(c,'#572428',1,lean-2,head+6,lean+2,head+6);
    }
    if (grip) ball(c,grip[0],grip[1],grip[2],pose.money,pose.spin,pose.heat);
    c.restore();
  }

  function uniform() {
    const saved = typeof S !== 'undefined' && S?.look;
    const look = saved && typeof teamLook === 'function' && typeof JERSEYS !== 'undefined'
      ? teamLook(saved) : saved || {};
    const color = (table,i,fallback) => table?.[i]?.[1] || fallback;
    return {
      skin:color(typeof SKINS !== 'undefined' && SKINS,look.skin,'#a86b43'),
      hair:color(typeof HAIRCOL !== 'undefined' && HAIRCOL,look.hc,'#161616'),
      cut:typeof HAIRS !== 'undefined' && HAIRS[look.hair] || 'Curly Top',
      kit:color(typeof JERSEYS !== 'undefined' && JERSEYS,look.jer,'#224aa7'),
      trim:color(typeof TRIMS !== 'undefined' && TRIMS,look.trim,'#fff2d6'),
      num:String(look.num ?? 7),head:look.head ?? 1,arms:look.arms ?? 1
    };
  }

  // Tapered limbs in joint-local coordinates, with key light and reflected floor light.
  function muscle(c,ax,ay,bx,by,w,r,color,band,ink) {
    const len = Math.hypot(bx-ax,by-ay);
    c.save();
    c.translate(ax,ay);
    c.rotate(Math.atan2(ay-by,ax-bx)+Math.PI/2);
    c.beginPath();
    c.moveTo(-w,0);
    c.bezierCurveTo(-w,-1.17*w,w,-1.17*w,w,0);
    c.bezierCurveTo(1.26*w,len*.35,r,len*.58,r,len);
    c.bezierCurveTo(r,len+r,-r,len+r,-r,len);
    c.bezierCurveTo(-r,len*.67,-w*1.22,len*.56,-w,0);
    c.fillStyle = color;
    c.fill();
    c.lineWidth = .9;
    c.strokeStyle = '#211427b3';
    c.stroke();
    c.clip();
    if (band) rect(c,-w*1.3,len*.54,w*2.6,5,band);
    if (ink) for (let i=0;i<3;i++) {
      const y = 1+i*5;
      path(c,'#11142da6',1.35,-w,y,0,y+4,w,y-1);
    }
    rect(c,-w*1.3,-w,w*2.6,len+w+r,gradient(c.createLinearGradient(-w,0,w,0),
      '#ffe0a99c','#ffbb7622','#46172c13','#21101e96'));
    path(c,'#ffefbd66',.83,-w*.84,0,-w*.79,len*.34);
    c.restore();
  }

  function legs(c,L,hip,bend,jump) {
    for (const d of [-1,1]) {
      const ankle = d*(13.5+bend*2-jump*.13), knee = d*(11+bend*6);
      const foot = -5+d*1.5, ky = -33+bend*5;
      muscle(c,d*8,hip+4,knee,ky,7.6,5.2,L.skin);
      muscle(c,knee,ky,ankle,foot-2,5,3,L.skin);
      muscle(c,mix(knee,ankle,.55),-19,ankle,foot-1,4,3.8,'#fdf8ec',L.kit);
      c.save();
      c.translate(ankle,foot);
      c.scale(d,1);
      c.rotate(-jump*.012);
      path(c,'#10182a',0,-5,-5,4,-6,11,-2,13,2,12,4,2,6,-5,5,-6,1);
      path(c,'#fffbe6',0,-5,-4,3,-4,9,-2,12,1,11,3,1,4,-5,3);
      path(c,L.kit,0,-5,-4,4,-4,6,0,10,2,4,3,-5,2);
      path(c,L.trim,1.4,-3,-2,2,0,7,-2);
      path(c,'#dbe7f7',1.6,-4,4,2,4.7,11,3);
      c.restore();
    }
    c.save();
    c.translate(0,hip);
    const spread = 16+bend*3;
    path(c,'#101222',0,-13,-3,13,-3,spread,18,3,21,0,15,-3,21,-spread,18);
    for (const d of [-1,1]) {
      c.save();
      c.scale(d,1);
      path(c,L.kit,0,0,0,12,-1,spread-1,17,4,20,0,13);
      path(c,'#17112680',0,12,1,spread-1,17,5,19,8,15,5,10,11,12);
      path(c,L.trim,1.7,12,1,spread-1,17,5,19);
      path(c,'#ffffff42',1.1,8,5,4,12);
      c.restore();
    }
    c.restore();
  }

  function jersey(c,L,hip,shoulder,lean,side) {
    c.save();
    c.translate(0,hip);
    c.transform(1-.08*Math.abs(side),.08*side,-lean/42,(hip-shoulder)/42,0,0);
    c.beginPath();
    c.moveTo(-14,1);
    c.lineTo(-13,-10);
    c.quadraticCurveTo(-16,-18,-16,-30);
    c.lineTo(-18,-40);
    c.quadraticCurveTo(0,-52,18,-40);
    c.quadraticCurveTo(16,-19,13,-10);
    c.lineTo(14,1);
    c.quadraticCurveTo(0,4,-14,1);
    c.fillStyle = L.kit;
    c.fill();
    c.strokeStyle = '#1b1327';
    c.lineWidth = 1.5;
    c.stroke();
    c.clip();
    rect(c,-19,-48,38,52,gradient(c.createLinearGradient(-18,0,18,0),
      '#050820a6','#ffffff28','#fff9e012','#0e102332','#090724aa'));
    path(c,'#0a0e2a5c',0,-14,-8,-4,-5,14,-13,11,-7,3,-4,14,-3,13,1,-14,1);
    for (const d of [-1,1]) {
      path(c,L.trim,2.2,d*15,-43,d*14,-34,d*15,-27,d*12,-10,d*13,0);
      path(c,'#fff4c054',1,d*13,-41,d*10,-35,d*12,-32);
    }
    path(c,L.trim,2.2,-8,-45,-5,-41,0,-40,5,-41,8,-45);
    rect(c,-2,-38,4,4,'#141b38',.65);
    star(c,0,-36,1.95,'#ffdea2');
    c.translate(-side*2.5,-19);
    c.scale(.75,1.02);
    c.font = '900 24px Impact, "Arial Black", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 2.6;
    c.strokeStyle = L.trim==='#111111' ? '#fff9dc' : '#101529';
    c.strokeText(L.num,0,0,29);
    c.fillStyle = L.trim;
    c.fillText(L.num,0,0,29);
    c.restore();
  }

  function haircutHeight(cut) {
    if (/Big Fro|Bun|Puff/.test(cut)) return 18;
    if (/Fro|High-Top|Mohawk|Spiky|Pompadour/.test(cut)) return 15;
    return 12;
  }

  function head(c,L,x,y,side) {
    const {hair,cut,skin} = L;
    c.save();
    c.translate(x,y);
    for (const d of [-1,1]) oval(c,d*9,1,2,3.3,skin);
    oval(c,0,0,9.5,11,skin);
    oval(c,0,0,9.5,11,gradient(c.createRadialGradient(-5,-7,1,-3,-5,17),'#ffe7ba78','#44142c00','#260b1c99'));
    c.translate(-side*1.35,0);
    if (cut!=='Bald') {
      const fade = /Fade|Buzz|Shaved|Waves|hawk|Cornrows/.test(cut);
      if (fade) c.globalAlpha = cut==='Shaved' ? .26 : .67;
      oval(c,0,-1,9.6,10,hair);
      c.globalAlpha = 1;
      if (/Fro|Curly|Puff/.test(cut)) {
        const r = cut==='Big Fro' ? 14 : cut==='Fro' ? 11.7 : 9.7;
        oval(c,0,-4,r,r,hair);
        for (let i=0;i<18;i++) {
          const a = i*tau/18;
          oval(c,(r-1.1)*Math.cos(a),-4+(r-1.1)*Math.sin(a),2,2.1,hair);
        }
      } else if (/Top|Flat-top|Pompadour/.test(cut)) {
        const h = haircutHeight(cut);
        rect(c,-9.4,-h,18.8,h-1,hair,2);
        path(c,'#ffffff38',1,-8,-h+1,6,-h+1);
      } else if (/hawk|Spiky/.test(cut)) {
        const r = cut==='Spiky' ? 8 : 4;
        for (let i=-2;i<=2;i++) path(c,hair,0,i*r*.4-2,4,i*r*.5,-haircutHeight(cut)+Math.abs(i)*2,i*r*.4+2,4);
      } else if (/Locs|Braids|Twists|Cornrows|Long|Mullet/.test(cut)) {
        const short = /Bun|Cornrows/.test(cut);
        for (let i=-3;i<=3;i++) {
          const bx = i*2.55, by = short ? 5 : 13+Math.sin(i*7)*2;
          path(c,hair,3.6,bx*.72,-9,bx,-3,bx+.9,3,bx-.5,by);
          path(c,'#ffffff35',.75,bx*.72-1,-8,bx-1,-3,bx,3,bx-1,by-1);
        }
      } else if (/Waves|Slicked|Part|Curtains|Line/.test(cut)) {
        for (let i=0;i<3;i++) path(c,'#fff5dc4a',.8,-7,-6+i*3,0,-4+i*3,7,-6+i*3);
      }
      if (/Bun|Puff/.test(cut)) {
        oval(c,0,-11,7,7,hair);
        oval(c,-2,-14,3,1.25,'#fff3de3d');
      }
      softOval(c,-4,-7,6,4,'#fff0c33f');
    }
    if (L.head>=1 && L.head<=3) {
      const r = /Fro/.test(cut) ? 12 : 9.6;
      path(c,L.trim,L.head===3 ? 2.1 : 3.6,-r,-2,0,0,r,-2);
      path(c,'#14112866',.85,-r,0,0,2,r,0);
      if (L.head===2) {
        path(c,L.trim,0,-3,-1,-4,6,-12,14,-11,9,-7,1);
        path(c,L.trim,0,-6,-1,-1,2,-4,16,-7,10);
        oval(c,-5,0,3,2.7,L.trim);
      }
    }
    c.restore();
  }

  // Bind the grip, feet and release to one pose. Coordinates are relative to
  // the floor at the player's station, including the height of the jump.
  function pose(g,shot,cam,L) {
    const f = g.flight, elapsed = f ? g.time-f.at : 0;
    const held = f ? f.held : g.charge ? g.time-g.charge.at : 0;
    const release = f && elapsed>=f.windup;
    const ms = f ? Math.max(0,elapsed-f.windup) : 0;
    const charge = unit(held/shot.targetMs);
    const q = f ? mix(charge,1,f.windup ? smooth(elapsed/f.windup) : 1) : charge;
    const grab = g.reduced || release ? 1 : smooth(Math.max((g.time-g.readyAt)/245,q/.25));
    const relax = smooth((ms-335)/295), snap = smooth(ms/90);
    const lift = smooth((q-.45)/.55);
    const set = lift*(1-relax);
    const load = smooth(q/.45)*(1-lift);
    const releaseJump = g.reduced ? 0 : 19;
    const jump = releaseJump*smooth((q-.52)/.48)*(1-smooth((ms-60)/275));
    const cushion = g.reduced ? 0 : Math.sin(Math.PI*unit((ms-265)/220));
    const bend = .22*(1-set)+.78*load+.53*cushion;
    const standingHip = -61, standingShoulder = standingHip-42, crown = haircutHeight(L.cut);
    const hip = standingHip+12*bend, shoulder = standingShoulder+16*bend;
    const offset = -cam.side*2.5, lean = 4*(1-grab)+offset-cam.side*3*load;
    const headY = shoulder-14+1.6*bend, headTop = headY-crown;
    const bx = mix(45,mix(20+load+lean*.35,9+lean,lift),grab);
    const by = mix(-63,mix(hip-12+8*load,headTop-14,lift),grab);
    // The flight origin stays at the fully extended pose through the landing.
    const releaseY = standingShoulder-14-crown-14;
    return {held,release,grab,snap,relax,set,jump,bend,hip,shoulder,lean,headY,headTop,bx,by,
      releaseX:9+offset,releaseY,releaseJump,side:cam.side};
  }

  function arms(c,L,p,upper) {
    const {lean,shoulder,set,snap,relax,release,bx,by,hip,grab} = p;
    for (const d of [-1,1]) {
      const right = d>0, reach = right ? 1-grab : 0;
      const ax = lean+16*d, ay = shoulder+4+d*p.side*1.7;
      const ex = lean+d*(mix(24+reach*7,right ? 20 : 24,set)+7*Math.sin(set*Math.PI));
      const ey = shoulder+mix(23-5*reach,right ? -10-snap*11 : -9,set);
      const sleeve = L.arms===2 || right && (L.arms===1 || L.arms===5);
      const tattoo = !right && (L.arms===4 || L.arms===5);
      const band = L.arms===3 ? L.trim : null;
      const color = sleeve ? '#202437' : L.skin;
      if (upper) {
        muscle(c,ax,ay,ex,ey,5.9,4.2,color,band,tattoo);
        if (sleeve) muscle(c,ax,ay,mix(ax,ex,.3),mix(ay,ey,.3),5.8,5.15,L.skin);
        continue;
      }
      const hx = right ? bx+4-5*grab*(1-set) : mix(-14,bx-9,grab);
      const hy = by+(right ? 7 : 2);
      const wx = release ? mix(lean+(right ? 13 : -1-12*snap),d*18,relax) : hx+d*1.5;
      const wy = release ? mix(hy+(right ? -9 : 9)*snap,hip+1,relax) : hy+2;
      muscle(c,ex,ey,wx,wy,4.35,2.65,color,null,tattoo);
      if (sleeve) path(c,'#9ea8c8',1,wx-2,wy+1,wx+2,wy+1);
      oval(c,wx,wy-1.2,3,3.7,L.skin);
      const flick = right ? snap*(1-relax) : 0;
      for (let i=-1;i<=1;i++) {
        const fx = wx+i*1.8, fy = wy-3;
        const fingers = [fx,fy,fx-d*(1+4*flick),fy-3,fx-d*(1+6*flick)+i*.5,fy-6+12*flick+Math.abs(i)];
        path(c,'#33102099',2.3,...fingers);
        path(c,L.skin,1.65,...fingers);
      }
    }
  }

  function shooter(c,g,shot,cam,feet,p,L) {
    const {grab,jump,bend,hip,shoulder,lean,headY,bx,by} = p;
    c.save();
    c.translate(feet.x,feet.y);
    cart(c,shot,grab);
    const air = jump/19;
    softOval(c,2+air*3,1,35-7*air,8+air*2,air>.5 ? '#35152566' : '#271529bf');
    c.translate(0,-jump);
    legs(c,L,hip,bend,jump);
    const high = by<p.headTop;
    const drawGrip = () => {
      if (!p.release && grab>0) leather(c,bx,by,9.8,shot.money,g.reduced ? 0 : grab*.3+p.set*.4,g.streak);
    };
    // Below the crown, ball AND forearms are on the basket side of the
    // jersey. Even the first frame of an early release obeys this ordering.
    if (!high) {
      drawGrip();
      arms(c,L,p,false);
    }
    jersey(c,L,hip,shoulder,lean,cam.side);
    muscle(c,lean,shoulder-12,lean,shoulder-4,5,5.4,L.skin);
    head(c,L,lean,headY,cam.side);
    if (high) {
      drawGrip();
      arms(c,L,p,false);
    }
    arms(c,L,p,true);
    c.restore();
  }

  function meter(c,g,shot,held,feet) {
    const target = shot.targetMs, span = target*1.45;
    // Expand the final approach, keeping the needle and every band on the
    // identical time scale. Angles decrease as the indicator travels up.
    const angle = t => t<target-160 ? mix(1.38,-.04,t/(target-160)) :
      t<=target+160 ? -.04-(t-target+160)*.0036 :
      mix(-1.192,-1.43,(t-target-160)/(span-target-160));
    const x = Math.max(32,Math.min(264,feet.x+36)), y = Math.max(98,Math.min(350,feet.y-139));
    const r = 47, a = angle(Math.min(held,span));
    c.save();
    c.translate(x,y);
    const band = (from,to,color,w) => oval(c,0,0,r,r,color,w,angle(to),angle(from));
    const tick = (t,w,color,len) => {
      const u = Math.cos(t), v = Math.sin(t);
      path(c,color,w,(r-len)*u,(r-len)*v,(r+len)*u,(r+len)*v);
    };
    band(0,span,'#0b1021',17);
    band(0,span,'#c1c6d2',14);
    band(0,span,'#090e1c',12.5);
    c.lineCap = 'butt';
    band(0,target-92,gradient(c.createLinearGradient(0,46,0,-20),'#28314a','#545068','#ab602c'),9);
    band(target+92,span,'#ef4944',9);
    band(target-92,target+92,'#ff8929',10);
    band(target-64,target+64,'#ffdb59',10);
    c.shadowColor = '#14ff98';
    c.shadowBlur = 6;
    band(target-shot.perfectWin,target+shot.perfectWin,'#00ed8c',11);
    c.shadowBlur = 0;
    tick(angle(target),1.25,'#f1fff7',5);
    c.lineCap = 'round';
    if (held>0) oval(c,0,0,r-4,r-4,'#ffe799',1.8,a,angle(0));
    tick(a,5,'#131420',9);
    c.shadowColor = '#fff3a4';
    c.shadowBlur = 5;
    tick(a,2.75,'#fffdf2',9);
    c.shadowBlur = 0;
    if (shot.money) {
      const pulse = g.reduced ? 1 : 1+.09*Math.sin(g.time*.016);
      softOval(c,26,-71,59*pulse,19,'#ffcf42d6');
      rect(c,-23,-80,98,20,'#ffd777',9);
      rect(c,-22,-79,96,18,'#0d1325',8);
      path(c,'#ffc857',0,-16,-73,-12,-70,-9,-75,-6,-70,-2,-73,-4,-66,-14,-66);
      for (let i=0;i<3;i++) rect(c,-14+i*3.4,-66,3.4,1.7,['#ff354d','#fff','#428bff'][i]);
      c.scale(.83,1);
      type(c,'2× MONEY BALL',41,-69.5,9.3,'#ffdf85');
    }
    c.restore();
  }

  function tracker(c,g,shot) {
    rect(c,8,8,115,32,'#070e1fea',5);
    type(c,shot.rackLbl.toUpperCase(),65,16,9.5,'#ffda90',900,true);
    for (let rack=0;rack<5;rack++) {
      const x = 11+rack*22;
      if (rack===shot.rack) rect(c,x,23,21,13,'#ffcd583f',3);
      for (let j=0;j<3;j++) {
        const i = rack*3+j, result = g.results[i], current = i===g.index && !result;
        const px = x+4.5+j*6;
        const color = result ? result.made ? '#56efa9' : '#ff6359' : current ? '#fff' : j===2 ? '#f8bd52' : '#718097';
        if (j===2) star(c,px,29.5,3.65,color);
        else oval(c,px,29.5,2.18,2.18,color);
        if (current) path(c,'#ffdc79',1.25,px-2,34,px+2,34);
      }
    }
  }

  // Decompose the deterministic rules arc into travel and height above its
  // chord. The origin inverts project() at the grip, with no screen-space lerp.
  function flightPoint(f,cam,pose,ms) {
    const {shot,grade} = f, court = SHOOTOUT_COURT;
    const age = ms-f.impact;
    const p = shootoutArcPoint(shot,(Math.min(ms,f.impact)-f.windup)/(f.impact-f.windup),grade.targetOffsetX);
    const u = p.u, loft = (mix(shot.y,court.rimY,u)-p.y)/12.8;
    const originZ = (pose.releaseJump-pose.releaseY)/21;
    const lift = mix(originZ,10,u)+loft;
    let cross = (1-u)*pose.releaseX/21+(p.x-mix(shot.x,court.rimX,u))*.07;
    let depth = grade.grade==='miss' ? -Math.sign(grade.signedErr)*1.45*u : 0;
    let z = lift;
    if (f.bounce) {
      // The solver runs in pixels at 120 Hz. Map its displacement onto the
      // local rim plane, then exit in the direction of the authoritative grade.
      const exit = smooth((age-95)/185), approach = smooth((u-.94)/.06);
      const dx = (f.bounce.x-court.rimX)*.07;
      const dz = (court.rimY-f.bounce.y)*.046;
      cross = mix(cross,mix(dx,grade.made ? 0 : Math.sign(dx)*2.65,exit),approach);
      z += mix(0,mix(dz,0,exit),approach);
    }
    const drop = Math.max(0,age-(f.bounce ? 280 : 0))/1000;
    z -= 16*drop+16*drop*drop;
    if (!grade.made) {
      cross += Math.sign(grade.signedErr)*drop*5;
      depth += drop*4;
    }
    const wx = cam.wx*(1-u)+cross*cam.cos+depth*cam.sin;
    const wy = cam.wy*(1-u)-cross*cam.sin+depth*cam.cos;
    const screen = project(wx,wy,z,cam);
    return {...screen,r:screen.scale*.467,ground:project(wx,wy,0,cam),
      net:grade.made && z<10.7 && Math.hypot(wx,wy)<1.05,
      fade:unit((.30-drop)/.12)};
  }

  function flight(c,g,f,cam,p,point) {
    if (!point?.fade) return;
    const ms = g.time-f.at;
    c.save();
    c.globalAlpha = point.fade;
    if (f.heat>=3 && !g.reduced && ms<f.impact) {
      // Sample past positions analytically, so the trail length is independent of FPS.
      let last;
      for (let i=14;i>=0;i--) {
        const t = ms-i*10;
        if (t<f.windup) continue;
        const q = flightPoint(f,cam,p,t), weight = 1-i/15;
        const r = q.r*weight, jitter = Math.sin(t*.048+i)*i*.37;
        if (last && f.heat>=5) {
          path(c,'#f331177a',r*2.8,last.x+last.jitter,last.y,q.x+jitter,q.y);
          path(c,'#ff9016de',r*2.1,last.x+last.jitter*.5,last.y,q.x+jitter*.5,q.y);
          path(c,'#fff4ac',r*1.25,last.x,last.y,q.x,q.y);
        }
        last = {x:q.x,y:q.y,jitter};
        if (i%2) oval(c,q.x+jitter*3,q.y-i*.75,1,1.45,'#ffcc53');
      }
    }
    leather(c,point.x,point.y,point.r,f.shot.money,g.reduced ? 0 : .7+(ms-f.windup)*.017,f.heat);
    c.restore();
  }

  function feedback(c,g,rim) {
    const hit = (g.time-g.hitAt)/300;
    if (!g.reduced && hit<1) {
      c.globalAlpha = 1-hit;
      for (let i=0;i<14;i++) {
        const dx = Math.cos(i*2.4)*(14+i*1.3), dy = Math.sin(i*2.4)*18-16;
        const x = rim.x+g.hitSide*8+dx*hit, y = rim.y+dy*hit+19*hit*hit;
        path(c,i%2 ? '#fff7cd' : '#ffc246',1.4,x,y,x+dx*.12,y+dy*.12);
      }
      c.globalAlpha = 1;
    }
    const call = g.callout;
    if (!call || g.time-call.at>=790) return;
    const v = (g.time-call.at)/790;
    const y = g.reduced ? 40 : 49-20*ease(v);
    const w = Math.max(43,call.label.length*4.85);
    c.save();
    c.translate(Math.max(138+w,rim.x),y);
    const scale = g.reduced ? 1 : .86+.14*ease(v*6)+.06*Math.sin(Math.PI*unit(v*5));
    c.scale(scale,scale);
    c.globalAlpha = unit((1-v)*4);
    const accent = call.good ? '#62ffbe' : '#ff805d';
    path(c,'#080e1ff5',0,-w+6,-12,w+6,-12,w-6,12,-w-6,12);
    path(c,accent,2.2,-w-5,11,w-6,11);
    type(c,call.label,0,0,14,call.good ? '#ffecb6' : '#ff9579',900,true);
    c.restore();
  }

  function shootoutScene(c,g) {
    const shot = g.game.shots[g.index], f = g.flight;
    const cam = camera(g,shot), rim = project(0,0,10,cam), feet = project(cam.wx,cam.wy,0,cam);
    const L = uniform(), p = pose(g,shot,cam,L);
    const since = g.time-g.hitAt;
    c.save();
    if (!g.reduced && since<145) {
      const amp = 3*(1-since/145);
      c.translate(amp*Math.sin(since*.15),amp*Math.cos(since*.12));
    }
    arena(c,g,cam);
    const point = p.release && flightPoint(f,cam,p,g.time-f.at);
    if (point?.fade) {
      const shadow = point.ground;
      c.globalAlpha = point.fade;
      softOval(c,shadow.x,shadow.y,point.r*1.65,point.r*.52,'#3718276e');
      c.globalAlpha = 1;
    }
    cylinder(c,g,rim,false);
    if (point?.net) flight(c,g,f,cam,p,point);
    cylinder(c,g,rim,true);
    if (!point?.net) flight(c,g,f,cam,p,point);
    shooter(c,g,shot,cam,feet,p,L);
    c.restore();
    tracker(c,g,shot);
    feedback(c,g,rim);
    if (g.charge || (f && g.time-f.at<280)) meter(c,g,shot,p.held,feet);
  }

  function spotlight(c,g) {
    const pulse = g.reduced ? 0 : Math.sin(g.time*.01);
    const cone = gradient(c.createLinearGradient(0,25,0,336),'#fffbd6cc','#ffcc4466','#ffd44021');
    path(c,cone,0,158,0,202,0,320+pulse*6,309,40-pulse*6,309);
    oval(c,180,309,140+pulse*6,44,'#ffdb6069');
    oval(c,180,309,140+pulse*6,44,'#fff29aab',1.5);
    glow(c,180,26,86,'#fff1a5c2');
  }

  function openLane(c,g,read) {
    const mark = '#61ffad', pulse = g.reduced ? 0 : Math.sin(g.time*.023);
    c.save();
    c.shadowColor = '#07f799';
    c.shadowBlur = 8;
    if (read.cue === 'double') {
      const {x,y} = wing;
      c.setLineDash([8,6]);
      path(c,mark,3,201,294,x-25,y+20);
      c.setLineDash([]);
      oval(c,x,y,36+pulse*3,41+pulse*3,'#0433239e');
      oval(c,x,y,36+pulse*3,41+pulse*3,mark,3);
      rect(c,x-31,y-66,62,22,'#0c2822',5);
      type(c,'PASS',x,y-54,14,mark);
    } else {
      const side = read.answer === 'right' ? 1 : read.answer === 'left' ? -1 : 0;
      const down = read.answer === 'down';
      const x = 180+side*86, y = side ? 244 : down ? 366 : 226;
      if (!side) oval(c,180,321,52+pulse*3,15,mark,3);
      path(c,'#024832aa',34,180,303,x,y);
      path(c,'#04ff945c',26,180,303,x,y);
      c.translate(x,y);
      c.rotate(side ? side*Math.PI/2 : down ? Math.PI : 0);
      path(c,'#04281e',12,0,17,0,-14,-13,-1,0,-14,13,-1);
      path(c,mark,7,0,17,0,-14,-13,-1,0,-14,13,-1);
    }
    c.restore();
  }

  function defense(c,g,cue,v) {
    const side = cue === 'left' ? -1 : cue === 'right' ? 1 : 0;
    const close = cue === 'closeout', trap = cue === 'double';
    const dx = side*63-(trap ? 25 : 0), dy = close ? 47 : cue === 'sag' ? -37 : trap ? 29 : 0;
    const reach = (close ? 45 : trap ? 19 : 0)*v;
    const shuffle = g.reduced ? 0 : Math.sin(g.time*.013)*(1-v);
    if (trap) {
      athlete(c,364-150*v,202+60*v,.95,{def:true,jersey:23,bend:.75,lean:-6,
        arms:[[-18,-39,-27,-60],[20,-32,31,-24]]});
    }
    athlete(c,180+dx*v+shuffle*3,234+dy*v,.95+dy*v*.002,{
      def:true,jersey:4,lean:side*7*v,bend:.95-v*(close ? .95 : .37)+shuffle*.06,
      jump:close ? v*8 : 0,step:side*5*v,
      arms:[[-21,-33-reach*.47,-34+reach*.45,-27-reach-side*8*v],
        [21,-33-reach*.47,34-reach*.45,-27-reach+side*8*v]]
    });
  }

  function offense(c,g) {
    const fb = g.feedback, moving = fb?.result.correct, action = moving ? fb.action : '';
    const age = moving ? g.time-fb.at : 0;
    const elapsed = moving ? unit(age/Math.min(400,g.readStart+g.game.reads[g.index].slotMs-fb.at)) : 0;
    const v = g.reduced && moving ? 1 : elapsed;
    const side = action === 'left' ? -1 : action === 'right' ? 1 : 0;
    const passing = action === 'pass', jumper = action === 'up' || action === 'down';
    const burst = ease((v-.15)/.85), gather = ease(v/.35);
    const step = action === 'down' ? 37*gather : 0;
    const x = 180+side*(79*Math.sin(burst*2.4)-9*Math.sin(v*tau));
    const y = 325+step-(side ? 123*burst : 0);
    const jump = jumper ? 19*Math.sin(v*Math.PI) : 0;
    const phase = g.reduced ? .85 : Math.abs(Math.sin(g.time*.009));
    const bx = mix(24,side ? side*26 : passing ? 13 : 3,gather);
    const by = mix(-10-22*phase,side ? -10-24*phase : passing ? -44 : -77,gather);
    const release = (passing || jumper) && v >= .32;
    const scale = 1.12-(side ? burst*.23 : 0);
    const stride = side*8*Math.sin(burst*tau*1.5);
    const left = [-18,-28,-23,-25];
    const right = [18,-29,bx+2,by-5];
    if (side) {
      // Switch dribbling hands at the crossover. Pump the free arm in stride.
      const holdingLeft = bx < 0;
      const hand = holdingLeft ? left : right, free = holdingLeft ? right : left;
      const d = holdingLeft ? -1 : 1;
      hand.splice(0,4,d*23,-32,bx-d*2,by-6);
      free.splice(0,4,-d*15,-31-stride,-d*21,-22-stride*1.6);
    } else if (jumper) {
      left.splice(0,4,-18,-28-26*gather,bx-7,by+5);
      right.splice(0,4,18,-29-27*gather,bx+4,by+5);
    } else if (passing) {
      const push = ease((v-.24)/.2);
      left.splice(0,4,-14+14*push,-29-15*push,bx-6+9*push,by-12*push);
      right.splice(0,4,18,-27-17*push,bx+5+10*push,by-10*push);
    }
    athlete(c,x,y,scale,{
      lean:side*9*gather,bend:jumper ? 1-gather : .7+.12*phase,jump,step:stride,
      arms:[left,right],
      grip:release ? null : [bx,by,8.6],spin:phase*2
    });
    if (release) {
      const u = unit((v-.32)/.68), {rimX,rimY} = SHOOTOUT_COURT;
      const endX = passing ? wing.x-14 : rimX, endY = passing ? wing.y-3 : rimY+9;
      const px = mix(180+(passing ? 14 : 3),endX,u);
      const py = mix(passing ? 276 : 221+step,endY,u)-(passing ? 22 : 203)*u*(1-u);
      if (u < 1 || passing) ball(c,px,py,9-3*u,false,u*8);
      if (jumper && u >= .94 && !fb.swish) {
        fb.swish = true;
        g.netAt = g.time;
        playSfx('swish');
      }
    }
  }

  function combineScene(c,g) {
    const read = g.game.reads[g.index];
    const since = g.time-g.readStart-read.cueDelayMs;
    const fb = g.feedback, active = !fb && since >= 0;
    const show = since >= 0 && !fb?.result.falseStart;
    const v = show ? (g.reduced ? 1 : ease(since/147)) : 0;
    if (read.spotlight) spotlight(c,g);
    hoop(c,g,false);
    if (active) openLane(c,g,read);
    c.globalAlpha = show && read.cue === 'double' ? 1 : .69;
    const clear = fb?.result.correct && fb.action === 'right' ? (g.reduced ? 1 : ease((g.time-fb.at)/200)) : 0;
    athlete(c,wing.x+21*clear,wing.y+27-48*clear,.92,{jersey:11,lean:-3,bend:.35,
      arms:[[-18,-36,-19,-49],[16,-34,21,-45]]});
    c.globalAlpha = 1;
    defense(c,g,show ? read.cue : '',v);
    offense(c,g);
    hoop(c,g,true);
    const ok = fb?.result.correct;
    const ink = fb ? ok ? '#65ffbb' : '#ff9191' : active ? '#65ffbb' : '#fff4da';
    let message = active ? prompts[read.cue] : 'WAIT FOR THE CUE';
    if (fb) {
      message = ok ? `+${fb.result.delta}   /   ${fb.reaction} ms` : fb.result.falseStart ? 'FALSE START -20' :
        fb.action === 'timeout' ? 'TIME UP' : 'WRONG MOVE';
      const alpha = g.reduced ? .09 : .22*(1-unit((g.time-fb.at)/300));
      if (alpha > 0) {
        c.globalAlpha = alpha;
        rect(c,0,0,360,420,ok ? '#1effab' : '#ff2222');
        c.globalAlpha = 1;
      }
    }
    rect(c,12,7,336,52,'#0c111df5',9);
    type(c,message,180,26,message.length > 26 ? 16 : 20,ink,900,true);
    rect(c,24,43,312,7,'#363849',3);
    const fraction = active ? unit(1-since/read.windowMs) : fb ? 0 : unit(1+since/read.cueDelayMs);
    if (fraction > 0) rect(c,24,43,312*fraction,7,active ? (fraction < .25 ? '#ff9536' : ink) : '#9195ab',3);
    if (read.spotlight) {
      rect(c,120,62,120,19,'#ffce4b',5);
      type(c,'GOLD SPOTLIGHT',180,72,11,'#24170a',900,true);
    }
    const note = fb ? ok ? 'GOOD READ' : fb.result.falseStart ? 'WAIT FOR GREEN' : prompts[read.cue] :
      active ? (read.cue === 'double' ? 'DOUBLE-TEAM' : read.cue === 'sag' ? 'OPEN SHOT' :
        read.cue === 'closeout' ? 'CLOSEOUT' : 'OPEN LANE') : 'READ THE DEFENDER';
    rect(c,35,388,290,24,'#171523ed',6);
    type(c,note,180,401,13,ink);
  }

  function paint(g) {
    const c = g.ctx, {w,h} = SHOOTOUT_COURT;
    c.save();
    if (g.shoot) shootoutScene(c,g);
    else if (g.combineScene && typeof CombineScene !== 'undefined') {
      CombineScene.draw(c,g,g.combineScene,{playSfx});
    } else {
      c.drawImage(g.floor,0,0,w,h);
      combineScene(c,g);
    }
    c.restore();
  }

  return {html,start,stop};
})();

function arcadeHTML() { return ARCADE_UI.html(); }
function startArcadeGame(mode, scored) { ARCADE_UI.start(mode, scored); }
function stopArcadeGame() { ARCADE_UI.stop(); }
function arcadeDoublePending() {
  const r = globalThis._arcLastReward;
  return r && !r.doubled && ((r.gems || 0) > 0 || (r.gtp || 0) > 0) ? r : null;
}
function applyArcadeDouble() {
  const r = arcadeDoublePending();
  if (!r) return false;
  if ((r.gems || 0) > 0 && typeof addGems === 'function') addGems(r.gems);
  if ((r.gtp || 0) > 0 && typeof setGtp === 'function' && typeof gtpBank === 'function') setGtp(gtpBank() + r.gtp);
  r.doubled = true;
  if (typeof markArcadeDoubled === 'function') markArcadeDoubled();
  if (typeof platToast === 'function') {
    const parts = [];
    if (r.gems > 0) parts.push(`+${r.gems} Gem${r.gems === 1 ? '' : 's'}`);
    if (r.gtp > 0) parts.push(`+${r.gtp} GTP`);
    platToast(`Arcade rewards doubled! ${parts.join(' & ')}`);
  }
  if (typeof render === 'function') render();
  return true;
}
