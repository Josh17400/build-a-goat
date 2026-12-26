// Basketball Arcade. Only the rules engine owns scores, daily limits and payouts.
const ARCADE_UI = (() => {
  const titles = {shootout:'Three-Point Shootout', combine:'Draft Combine: Read & React'};
  const moves = [
    ['left','Drive Left','M20 12H4m7-7-7 7 7 7'],
    ['up','Pull-Up','M12 20V4m-7 7 7-7 7 7'],
    ['pass','PASS','M14 2 4 14h7l-1 8 10-12h-7z'],
    ['down','Step-Back','M12 4v16m-7-7 7 7 7-7'],
    ['right','Drive Right','M4 12h16m-7-7 7 7-7 7']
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
      <div class="arc-hint">Wait for green · Swipe or use arrows / WASD · Space to pass</div>`;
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
    return `<section class="card arc-summary">
      <div class="arc-banner">
        <div class="sh">${glyph('trophy')} ${r.practice ? 'Practice' : r.ok ? 'Scored run' : 'Daily limit'} · Final</div>
        <h2>${safe(titles[mode])}</h2>
        <div class="arc-total">${number(r.score)} <small>PTS</small></div>
        ${best ? `<span class="pill arc-best">${glyph('crown')} New Best</span>` : ''}
      </div>
      <div class="arc-records">${stats.map(([label,value]) => `<div><b>${number(value)}</b>${label}</div>`).join('')}</div>
      ${rewards ? `<div class="arc-badges">${rewards}</div>` : `<div class="arc-note">${r.practice ? 'Practice only. No tries used or rewards earned.' : !r.ok ? 'Daily limit reached. This run was unscored.' : 'No new rewards this run.'}</div>`}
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
    return (Math.ceil(Math.max(0,g.game.durationMs-g.time)/100)/10).toFixed(1)+'s';
  }

  function updateHUD(g) {
    const set = (el,content) => { if (el && el.textContent !== content) el.textContent = content; };
    const h = g.hud;
    set(h.score,String(g.score));
    set(h.clock,clock(g));
    set(h.progress,progress(g));
    set(h.streak,(g.streak >= 5 ? 'ON FIRE ' : 'Streak ')+g.streak);
    h.streak?.classList.toggle('arc-hot',g.streak >= 3);
    h.clock?.classList.toggle('arc-urgent',g.game.durationMs-g.time <= 5000);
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
    g.canvas = g.ctx = g.floor = g.racks = g.hud = null;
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
      readStart:0,feedback:null,particles:[],netAt:-1000,hitAt:-1000};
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
      if (g.floor && dpr === g.dpr) return;
      g.dpr = dpr;
      const {w,h} = SHOOTOUT_COURT;
      const floor = g.floor = document.createElement('canvas');
      canvas.width = floor.width = Math.round(w*dpr);
      canvas.height = floor.height = Math.round(h*dpr);
      const base = floor.getContext('2d');
      for (const pen of [base,ctx]) {
        pen.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
        pen.lineJoin = pen.lineCap = 'round';
      }
      drawCourt(base,g.shoot);
      if (g.shoot) g.racks = makeRacks(dpr);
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
      const dt = Math.min(50,t-g.time);
      advance(g,t);
      if (run !== g) return;
      updateHUD(g);
      paint(g,dt);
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
      else if (Math.hypot(dx,dy) < 28 && Math.hypot(x-wing.x,y-wing.y) <= 43) scoreRead(g,'pass');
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
    const reaction = g.time-g.readStart-read.cueDelayMs;
    const result = reaction < 0 ? combineScoreRead(read,'false_start',-1,g.streak) :
      combineScoreRead(read,action,reaction,g.streak);
    g.results.push(result);
    g.score = Math.max(0,g.score+result.delta);
    g.streak = result.nextStreak;
    g.feedback = {result,action,at:g.time,reaction:Math.round(reaction)};
    if (action === 'timeout' && g.time >= g.readStart+read.slotMs) return;
    playSfx(result.correct ? 'good' : 'bad');
    if (result.correct && read.spotlight) playSfx('cheer');
  }

  // Resolve every elapsed slot, including skipped frames and background tabs.
  function advanceReads(g) {
    while (g.index < g.game.count) {
      const read = g.game.reads[g.index], elapsed = g.time-g.readStart;
      if (!g.feedback && elapsed > read.cueDelayMs+read.windowMs) scoreRead(g,'timeout');
      if (elapsed < read.slotMs) {
        if (!g.feedback && elapsed >= read.cueDelayMs && !g.cued) {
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
    const f = g.flight = {shot,grade,held,at,duration,heat:g.streak,impact:duration};
    if (!grade.rimHit) return;
    // Meet the post on approach, before the center of the ball crosses the rim.
    // Find the descending point one contact radius above the ring.
    const c = SHOOTOUT_COURT, offset = grade.targetOffsetX;
    let lo = .6, hi = 1;
    for (let i=0;i<12;i++) {
      const mid = (lo+hi)/2;
      if (shootoutArcPoint(shot,mid,offset).y < c.rimY-c.postR-c.ballR) lo = mid;
      else hi = mid;
    }
    const p = shootoutArcPoint(shot,lo,offset);
    f.impact = lo*duration;
    f.bounce = {x:p.x,y:p.y,vx:(c.rimX+offset-p.x)/((1-lo)*shot.T),
      vy:(c.rimY-shot.y+4*shot.H*(2*lo-1))/shot.T,bounces:0};
    f.steps = 0;
  }

  function bounce(g,f,age) {
    const hz = SHOOTOUT_COURT.stepHz;
    const steps = Math.min(22,Math.floor(age*hz/1000));
    while (f.steps < steps) {
      f.bounce = shootoutStepBounce(f.bounce,1/hz);
      f.steps++;
      if (f.bounce.hit && !f.clanked) {
        f.clanked = true;
        g.hitAt = g.time;
        playSfx('tap');
        sparks(g,SHOOTOUT_COURT.rimX+f.grade.targetOffsetX,SHOOTOUT_COURT.rimY,14);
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
    const label = grade.made ? (shot.money ? 'MONEY BALL!' : grade.rimHit ? 'RIM IN!' : 'SWISH!')+' +'+grade.pts : 'BRICK';
    const detail = grade.grade === 'perfect' ? 'PERFECT!' : grade.rimHit && grade.made ? 'RIM IN!' :
      grade.made ? 'CLEAN' : grade.signedErr < 0 ? 'EARLY' : 'LATE';
    g.callout = {label,detail,at:g.time,good:grade.made};
  }

  function advance(g,t) {
    g.time = t;
    if (!g.shoot) return advanceReads(g);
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
    }
    if (t >= end) finish(g);
  }

  // All drawing uses court coordinates. The floor, fixtures and crowd are baked
  // once per backing resolution so only the moving play needs repainting.
  const tau = Math.PI*2;
  const unit = x => Math.max(0,Math.min(1,x));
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

  // The four inventory states share a small sprite sheet. Keep all the
  // stationary balls' gradients, curved seams and clipping off the hot path.
  function makeRacks(dpr) {
    const sheet = document.createElement('canvas');
    sheet.width = Math.round(52*dpr);
    sheet.height = 4*Math.round(30*dpr);
    const c = sheet.getContext('2d');
    c.scale(sheet.width/52,sheet.height/120);
    for (let used=0;used<=3;used++) {
      const x = 26, y = used*30+13;
      oval(c,x,y+11,25,4,'#351d2559');
      for (const d of [-17,17]) {
        path(c,'#282432',3,x+d,y+2,x+d,y+10);
        oval(c,x+d,y+10,2.5,2.5,'#171c2a');
      }
      rect(c,x-22,y-3,44,6,'#282338',2);
      for (let j=used;j<3;j++) ball(c,x+(j-1)*14,y-4,6.65,j === 2,.4+j*.8);
      rect(c,x-22,y+1,44,4,'#211f2b',1);
      rect(c,x-22,y+1,44,1.6,'#b2bccc',.8);
    }
    return sheet;
  }

  function racks(c,g,shot) {
    const sheet = g.racks, h = sheet.height/4;
    for (let i=0;i<SHOOTOUT_RACKS.length;i++) {
      const rack = SHOOTOUT_RACKS[i], active = i === shot.rack;
      const x = rack.x+(i === 2 ? -40 : i < 2 ? -14 : 14), y = rack.y+(i === 2 ? 9 : -30);
      const used = i < shot.rack ? 3 : active ? shot.ball+1 : 0;
      if (active) {
        const pulse = g.reduced ? 0 : Math.sin(g.time*.007);
        glow(c,rack.x,rack.y+34,43,'#ffdc59cd');
        oval(c,rack.x,rack.y+35,24+pulse*2,7,'#ffca24',3);
        oval(c,rack.x,rack.y+35,24+pulse*2,7,'#ffffce',1.25);
      }
      c.drawImage(sheet,0,used*h,sheet.width,h,x-26,y-13,52,30);
      if (active) rect(c,x-22,y+1,44,1.6,'#fff6ac',.8);
    }
  }

  function sparks(g,x,y,count) {
    if (g.reduced) return;
    for (let i=0;i<count;i++) {
      const angle = i*2.4, speed = 24+Math.random()*95;
      g.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-73,
        at:g.time,life:190+Math.random()*200,r:1.2});
    }
  }

  function trail(c,g,p,heat,dt) {
    if (!g.reduced && p && heat >= 3 && dt > 0) {
      const fire = heat >= 5;
      const n = fire ? 3 : 1;
      for (let i=0;i<n;i++) {
        g.particles.push({x:p.x,y:p.y,vx:Math.random()*44-22,vy:-24-Math.random()*55,
          at:g.time,life:130+Math.random()*140,r:fire && i ? i*5 : 1.65});
      }
    }
    for (let i=g.particles.length-1;i>=0;i--) {
      const q = g.particles[i], age = g.time-q.at, v = age/q.life;
      if (v >= 1 || g.reduced) { g.particles.splice(i,1); continue; }
      const x = q.x+q.vx*age*.001, y = q.y+q.vy*age*.001, r = q.r*(1-v);
      c.globalAlpha = 1-v;
      if (q.r > 2) {
        oval(c,x,y,r,r*1.35,'#ff5412');
        oval(c,x,y+2,r*.7,r,'#ffcf29');
      } else path(c,'#ffef8c',1.5,x,y,x+q.vx*.037,y+q.vy*.037);
    }
    c.globalAlpha = 1;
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

  function shooter(c,g,shot,held) {
    const flight = g.flight, ms = flight ? g.time-flight.at : 0;
    const q = unit(held/shot.targetMs);
    const rise = flight ? ease(ms/105) : 0;
    const snap = flight ? ease(ms/65) : 0;
    const relax = flight ? ease((ms-380)/350) : 0;
    const bend = (1-rise)*q;
    const lift = g.reduced ? 0 : 12*rise*(1-ease((ms-160)/260));
    const bx = mix(13,1,q), by = mix(-34,-76,q);
    const wrist = mix(mix(by+7,-76,rise),-26,relax);
    const elbow = mix(mix(-27,-56,rise),-34,relax);
    const scale = .6, x = shot.x, y = shot.y+35;
    athlete(c,x,y,scale,{bend,jump:lift,lean:(180-x)/45,
      arms:[[mix(-13,-18,relax),elbow,mix(bx-8,-17,relax),wrist+relax*3],
        [14,elbow,mix(bx+6,10,relax),wrist]],
      grip:flight ? null : [bx,by,13.8],money:shot.money,heat:g.streak,spin:q*.7});
    if (flight && ms < 530) {
      const wx = x+mix(bx+6,10,relax)*scale, wy = y+(wrist-lift)*scale;
      path(c,'#5c2b20',2.65,wx,wy,wx-3,wy-3,wx-6,wy-3+6*snap);
    }
  }

  function meter(c,shot,held,x,y,length,thickness,vertical) {
    const span = shot.targetMs*1.45, cursor = unit(held/span)*length;
    c.save();
    c.translate(x,y);
    if (vertical) c.rotate(-Math.PI/2);
    const h = thickness;
    rect(c,-4,-4,length+8,h+8,'#10121bf2',5);
    rect(c,0,0,length,h,'#444655',2);
    if (cursor > 0) rect(c,0,0,cursor,h,'#d56d2a');
    for (const [windowMs,color] of [[92,'#f68b22'],[64,'#ffd64a'],[shot.perfectWin,'#0bea86']]) {
      const w = windowMs*length/span;
      rect(c,length/1.45-w,-1,w*2,h+2,color);
    }
    rect(c,length/1.45-.6,0,1.2,h,'#117844');
    rect(c,cursor-2.4,-3,4.8,h+6,'#13151d',1);
    c.shadowColor = '#ffffff';
    c.shadowBlur = 6;
    rect(c,cursor-1.25,-3,2.5,h+6,'white',1);
    c.restore();
  }

  function flightPoint(f,t) {
    const court = SHOOTOUT_COURT, {shot,grade} = f;
    const elapsed = t-f.at, age = elapsed-f.impact;
    const p = shootoutArcPoint(shot,Math.min(elapsed,f.impact)/f.duration,grade.targetOffsetX);
    // Blend the player's hand position into the rules trajectory at takeoff.
    const start = 1-ease(elapsed/115), charge = unit(f.held/shot.targetMs);
    p.x += mix(13,1,charge)*.6*start;
    p.y += (35+mix(-34,-76,charge)*.6)*start;
    if (age < 0) return p;
    if (f.bounce) {
      // Let the contact solver rattle the ball. Once it clears the posts
      // in depth, guide the exit through the net or away from the basket.
      const u = unit((age-95)/185), blend = u*u*(3-2*u);
      const side = Math.sign(grade.targetOffsetX);
      p.x = mix(f.bounce.x,court.rimX+(grade.made ? 0 : side*38),blend);
      p.y = mix(f.bounce.y,court.rimY,blend);
      if (age < 280) return p;
    }
    const v = (age-(f.bounce ? 280 : 0))/1000;
    p.y += 165*v+court.gravity*v*v*.5;
    if (!grade.made) p.x += Math.sign(grade.targetOffsetX)*92*v;
    return p;
  }

  function shootoutScene(c,g,dt) {
    const f = g.flight, shot = g.game.shots[g.index], court = SHOOTOUT_COURT;
    const held = f ? f.held : g.charge ? g.time-g.charge.at : 0;
    if (g.streak >= 5) {
      c.save();
      c.shadowBlur = 12;
      c.shadowColor = '#ff6200';
      c.globalAlpha = g.reduced ? .85 : .74+.25*Math.sin(g.time*.009);
      threeLine(c,'#ffe263',4);
      c.restore();
    }
    racks(c,g,shot);
    hoop(c,g,false);
    shooter(c,g,shot,held);
    const p = f && flightPoint(f,g.time);
    const age = f ? g.time-f.at-f.impact-(f.bounce ? 280 : 0) : 0;
    const fade = unit((300-age)/120);
    if (p && fade) {
      const sy = mix(shot.y+35,court.rimY+47,p.u);
      oval(c,p.x,Math.max(sy,p.y+6),10*p.scale,3*p.scale,'#26152560');
    }
    trail(c,g,fade ? p : null,f?.heat,dt);
    if (p && fade) {
      c.globalAlpha = fade;
      ball(c,p.x,p.y,court.ballR*p.scale,shot.money,g.reduced ? 0 : p.u*10,f.heat);
      c.globalAlpha = 1;
    }
    hoop(c,g,true);
    const call = g.callout;
    if (call && g.time-call.at < 880) {
      const v = (g.time-call.at)/880, y = g.reduced ? 181 : 196-ease(v)*26;
      c.globalAlpha = unit((1-v)*4);
      rect(c,93,y-21,174,43,'#120f1bef',9);
      type(c,call.label,180,y-6,18,call.good ? '#ffe37a' : '#ff857a',900,true);
      type(c,call.detail,180,y+11,11,call.good ? '#66ffc2' : '#ffdbce');
      c.globalAlpha = 1;
    }
    rect(c,79,10,202,26,'#11131ef2',7);
    type(c,shot.money ? 'MONEY BALL   /   2 PTS' : shot.rackLbl.toUpperCase()+'   /   1 PT',180,24,13,shot.money ? '#ffcf51' : '#fff4df');
    const x = Math.max(12,Math.min(342,shot.x+(shot.x > 180 ? -34 : 27)));
    meter(c,shot,held,x,Math.min(380,shot.y+36),94,7,true);
    meter(c,shot,held,17,395,326,13,false);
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

  function paint(g,dt) {
    const c = g.ctx, {w,h} = SHOOTOUT_COURT;
    c.save();
    c.drawImage(g.floor,0,0,w,h);
    const since = g.time-g.hitAt;
    if (g.shoot && !g.reduced && since < 145) {
      const amp = 1.8*(1-since/145);
      c.translate(amp*Math.sin(since*.15),amp*Math.cos(since*.12));
      c.drawImage(g.floor,0,0,w,h);
    }
    if (g.shoot) shootoutScene(c,g,dt);
    else combineScene(c,g);
    c.restore();
  }

  return {html,start,stop};
})();

function arcadeHTML() { return ARCADE_UI.html(); }
function startArcadeGame(mode, scored) { ARCADE_UI.start(mode, scored); }
function stopArcadeGame() { ARCADE_UI.stop(); }
