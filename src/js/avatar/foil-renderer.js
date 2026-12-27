// Collector card interaction and Prism Press presentation. Purchases belong to the caller.
const FoilRenderer = (() => {
  const tilts = new WeakMap(), gestures = new WeakMap();
  const noop = () => {};
  const unit = n => Math.max(0, Math.min(1, n));
  const tierOf = n => Math.max(0, Math.min(9, n | 0));
  const controls = '.tc-flip-btn,[data-tc-inspect]';
  const names = ['Base Hardwood', 'Silver Chrome', 'Hyper Wave (RWB)', 'Team Color Velocity',
    'Purple Mojo', 'Silver Cracked Ice', 'Team Color Shimmer', 'Gold Cracked Ice',
    'Chromatic Nebula', '1-of-1 Black Finite · GOAT 10 Slab'];

  // The first color lights the rim. Team stock carries the actual jersey dye and highlight.
  function colors(t, card) {
    if (t === 3 || t === 6) {
      const light = card?.style.getPropertyValue('--tc-tone').trim() || '#91ffca';
      const dye = card?.querySelector('[id$="-front-stock"] stop:nth-child(2)')?.getAttribute('stop-color');
      return [light, '#fffbed', dye || light];
    }
    return [
      ['#ffe2b6', '#fff1df', '#e9bf84'], ['#c7dfff', '#ffffff', '#80a2d7'],
      ['#ff485d', '#fffaff', '#377aff'], null, ['#ca8cff', '#fbe4ff', '#7d3cff'],
      ['#abe4ff', '#ffffff', '#7898ed'], null, ['#ffcb51', '#fffaca', '#ff941f'],
      ['#69faff', '#cf95ff', '#ff66bd', '#ffdf83', '#71ffbe'], ['#ffcd55', '#fff4af', '#ff840e']
    ][t];
  }

  function element(tag, cls, parent) {
    const el = document.createElement(tag);
    el.className = cls;
    if (parent) parent.appendChild(el);
    return el;
  }

  function installStyles() {
    if (typeof document === 'undefined' || !document.head || document.getElementById('fr-foil-styles')) return;
    const style = element('style', '');
    style.id = 'fr-foil-styles';
    style.textContent = `
.fr-tilt-rig{position:absolute;inset:0;border-radius:inherit;transform-style:preserve-3d;touch-action:pinch-zoom}
.fr-glare{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;mix-blend-mode:screen}
.fr-light{position:absolute;inset:-25%;opacity:0;mask-image:radial-gradient(ellipse,#000 4%,#0009 31%,transparent 65%);-webkit-mask-image:radial-gradient(ellipse,#000 4%,#0009 31%,transparent 65%)}
html.wt .fr-tilt-rig{transform:none!important}
html.wt .fr-glare{display:none}
@media(prefers-reduced-motion:reduce){.fr-tilt-rig{transform:none!important}.fr-glare{display:none}}
.fr-host{position:relative}
.fr-vault{position:absolute;inset:0;z-index:10000;overflow:hidden;isolation:isolate;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;text-align:center;color:#fff8df;font:700 14px/1.15 system-ui,sans-serif}
.fr-vault.fr-full{position:fixed}
.fr-vault.fr-inline{position:relative;height:min(100vh,720px);height:min(100dvh,720px)}
.fr-room,.fr-field,.fr-fx{position:absolute;inset:0;pointer-events:none}
.fr-room{background:radial-gradient(ellipse at 50% 43%,#fff1c612,transparent 58%,#0009),rgba(6,5,9,0.92)}
.fr-room::before{content:"";position:absolute;inset:0;clip-path:polygon(46% 0,54% 0,100% 95%,0 95%);background:radial-gradient(ellipse at 50% 0,#fff3cd70,transparent 19%),linear-gradient(#ffeeca20,transparent 88%)}
.fr-full .fr-field{inset:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.fr-fx{width:100%;height:100%;background:transparent;border-radius:0}
.fr-hero{position:absolute;left:50%;border-radius:2%;pointer-events:none;transform-origin:center;will-change:transform,opacity}
.fr-rim{position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 3px 2px #fff9cf,0 0 16px 4px var(--fr-tone),0 0 58px 8px var(--fr-tone)}
.fr-vault .fr-hero .tc-card{display:block;width:100%;max-width:none;margin:0}
.fr-hero :is(.tc-footer,.tc-slot-bar),.fr-hero .tc-card::before{display:none}
.fr-hero :is(.tc-beam,.tc-mote,.tc-cosmos,.tc-spark){animation:none!important}
.fr-mast,.fr-title{position:absolute;left:3%;width:94%;transform:translateY(-50%);text-wrap:balance;text-shadow:0 1px 5px #000}
.fr-mast{display:flex;align-items:center;justify-content:center;gap:1em;font-size:11px;letter-spacing:.27em;color:#ffe3a6}
.fr-mast::before,.fr-mast::after{content:"";width:min(14%,80px);height:1px;background:linear-gradient(90deg,transparent,currentColor)}
.fr-mast::after{transform:scaleX(-1)}
.fr-title{font-weight:800;letter-spacing:.06em;color:var(--fr-tone)}
.fr-vault .fr-skip{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;pointer-events:auto;color:#fff5dc;background:#17141bee;border:1px solid #ffe3a64d;border-radius:40px;padding:0 18px;min-height:0;font:600 12px/1 system-ui,sans-serif;box-shadow:inset 0 1px #fff1,0 3px 16px #0006}
.fr-skip:focus-visible{outline:2px solid var(--fr-tone);outline-offset:3px}`;
    document.head.appendChild(style);
  }
  installStyles();

  function listeners() {
    const off = [];
    return {
      on(target, type, fn, capture = false) {
        target?.addEventListener?.(type, fn, capture);
        off.push(() => target?.removeEventListener?.(type, fn, capture));
      },
      clear() { for (const remove of off.splice(0)) remove(); }
    };
  }
  const motionQuery = () => window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = media => media?.matches || document.documentElement.classList.contains('wt');

  // Paint the foil once, then move only its composited reflection. The hidden face
  // has its own mirrored light so a flip works even after the spring has settled.
  function reflection(t, palette) {
    const [a, b, c] = palette;
    if (!t) return 'radial-gradient(ellipse,#fff3d8,transparent 55%)';
    const band = [
      '', a+'55 41%,white 48% 50%,'+c+'99 51%,white 54%',
      a+' 42%,'+b+' 50%,'+c+' 58%', c+' 39%,'+a+' 45%,white 49%,'+a+' 50%,transparent 52%,'+b+' 55%',
      c+' 36%,'+a+' 48%,white 50%,'+b+' 53%,'+c+' 60%',
      c+'aa 40%,white 49%,'+a+' 52%,white 53%', a+' 36%,'+c+' 45%,white 50%,'+a+' 58%',
      c+' 39%,'+a+' 46%,white 50%,'+b+' 53%,'+a+' 59%',
      palette.map((color, i) => color+' '+(34+i*8)+'%').join(','),
      c+' 35%,'+a+' 45%,white 49%,'+b+' 50%,'+c+' 52%,'+a+' 59%'
    ][t];
    const layers = ['radial-gradient(ellipse,white,transparent 28%)',
      'linear-gradient('+(t === 3 ? 145 : 116)+'deg,transparent 29%,'+band+',transparent 71%)'];
    if (t === 4) layers.unshift('repeating-radial-gradient(ellipse,#ffcaff77,transparent 5%,transparent 9%)');
    if (t === 6) layers.unshift('repeating-linear-gradient(65deg,#fff8,transparent 1%,transparent 4%)');
    if (t === 5 || t === 7 || t === 8) {
      for (const point of ['35% 61%', '57% 37%', '68% 55%']) {
        layers.unshift('radial-gradient(ellipse 2px 16px at '+point+',white,transparent)',
          'radial-gradient(ellipse 13px 2px at '+point+',white,transparent)');
      }
    }
    return layers.join(',');
  }

  function detachTilt(containerEl) { tilts.get(containerEl)?.(); }

  function attachTilt(containerEl, opts = {}) {
    if (!containerEl || typeof document === 'undefined') return noop;
    installStyles();
    detachTilt(containerEl);
    const stage = containerEl.matches('.tc-stage') ? containerEl : containerEl.querySelector('.tc-stage');
    const flipper = stage?.querySelector('.tc-flipper');
    if (!flipper) return noop;
    detachTilt(stage);
    const card = stage.closest('.tc-card') || stage;
    const t = tierOf(opts.tier ?? card.dataset.tier);
    const limit = Number.isFinite(opts.maxDeg) ? Math.max(0, opts.maxDeg) : 9;
    const rig = element('div', 'fr-tilt-rig');
    flipper.parentNode.insertBefore(rig, flipper);
    rig.appendChild(flipper);
    const paint = reflection(t, colors(t, card));
    const lights = ['.tc-front', '.tc-back'].map(selector => {
      const glare = element('div', 'fr-glare', flipper.querySelector(selector));
      glare.setAttribute('aria-hidden', 'true');
      const light = element('div', 'fr-light', glare);
      light.style.backgroundImage = paint;
      return light;
    });

    const events = listeners(), media = motionQuery();
    const pos = [0, 0, 0], goal = [0, 0, 0], velocity = [0, 0, 0];
    let frame = null, last = 0, disposed = false;
    function draw() {
      const [x, y, intensity] = pos;
      rig.style.transform = 'perspective(1050px) rotateX('+(-y*limit)+'deg) rotateY('+(x*limit)+'deg)';
      lights.forEach((light, i) => {
        light.style.transform = 'translate3d('+(x*(i ? -32 : 32))+'%,'+(y*32)+'%,0)';
        light.style.opacity = intensity * (t === 0 ? .16 : t === 8 || t === 9 ? .6 : .46);
      });
    }
    function step(now) {
      frame = null;
      if (disposed) return;
      if (reduced(media)) return reset();
      // Analytic critically damped spring, stable even on a dropped frame.
      const dt = last ? (now-last)/1000 : 1/60, rate = 24, decay = Math.exp(-rate*dt);
      let moving = false;
      for (let i = 0; i < 3; i++) {
        const delta = pos[i]-goal[i], impulse = velocity[i]+rate*delta;
        pos[i] = goal[i]+(delta+impulse*dt)*decay;
        velocity[i] = (velocity[i]-rate*impulse*dt)*decay;
        if (Math.abs(pos[i]-goal[i]) < .0002 && Math.abs(velocity[i]) < .004) {
          pos[i] = goal[i];
          velocity[i] = 0;
        } else moving = true;
      }
      draw();
      last = moving ? now : 0;
      if (moving) frame = requestAnimationFrame(step);
    }
    function reset() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      last = 0;
      pos.fill(0);
      goal.fill(0);
      velocity.fill(0);
      draw();
    }
    function aim(x, y, intensity) {
      if (reduced(media)) return reset();
      goal[0] = x;
      goal[1] = y;
      goal[2] = intensity;
      if (frame === null) frame = requestAnimationFrame(step);
    }
    function track(e) {
      if (e.isPrimary === false || e.target.closest?.(controls)) return;
      const r = stage.getBoundingClientRect();
      if (r.width && r.height) aim(unit((e.clientX-r.left)/r.width)*2-1, unit((e.clientY-r.top)/r.height)*2-1, 1);
    }
    const level = () => aim(0, 0, 0);
    for (const type of ['pointerdown', 'pointermove']) events.on(containerEl, type, track);
    for (const type of ['pointerleave', 'pointerup', 'pointercancel']) events.on(containerEl, type, level);
    if (stage !== containerEl) events.on(stage, 'pointerleave', level);
    events.on(window, 'blur', level);
    events.on(containerEl, 'blur', level, true);
    events.on(media, 'change', reset);
    function detach() {
      if (disposed) return;
      disposed = true;
      events.clear();
      if (frame !== null) cancelAnimationFrame(frame);
      for (const light of lights) light.parentNode.remove();
      if (flipper.parentNode === rig && rig.parentNode) rig.parentNode.replaceChild(flipper, rig);
      else rig.remove();
      tilts.delete(containerEl);
      tilts.delete(stage);
    }
    tilts.set(containerEl, detach);
    tilts.set(stage, detach);
    return detach;
  }

  // Delegation keeps replacement cards live. Capture runs before the renderer's
  // inline click handler, while a keyboard-generated click still goes straight through.
  function attachCardGestures(rootEl, opts = {}) {
    if (!rootEl || typeof document === 'undefined') return noop;
    gestures.get(rootEl)?.();
    const {doubleTapMs = 260, moveTolPx = 12, onInspect,
      onFlip = card => { if (typeof flipTradingCard === 'function') flipTradingCard(card); }} = opts;
    const events = listeners(), pending = new Map();
    const distance = (a, b) => Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY);
    const cardAt = e => e.target.closest?.('.tc-card');
    let down, handled;
    function discard(card) {
      clearTimeout(pending.get(card)?.timer);
      pending.delete(card);
    }
    function cancel() {
      down = null;
      for (const card of pending.keys()) discard(card);
    }
    function start(e) {
      if (e.isPrimary === false || e.button > 0 || down) return cancel();
      const card = cardAt(e);
      if (!card || e.target.closest(controls)) return cancel();
      down = {card, pointerId:e.pointerId, clientX:e.clientX, clientY:e.clientY};
      handled = card;
    }
    function move(e) {
      if (down) {
        if (e.pointerId === down.pointerId && distance(e, down) > moveTolPx) cancel();
      } else {
        for (const [card, tap] of pending) {
          if (e.pointerId === tap.pointerId && distance(e, tap) > moveTolPx) discard(card);
        }
      }
    }
    function end(e) {
      if (!down || e.pointerId !== down.pointerId) return;
      const {card} = down;
      if (cardAt(e) !== card || e.target.closest(controls) || distance(e, down) > moveTolPx) return cancel();
      down = null;
      const first = pending.get(card);
      if (first) {
        discard(card);
        if (e.timeStamp-first.timeStamp <= doubleTapMs && distance(e, first) <= moveTolPx) {
          cancel();
          onInspect?.(card);
          return;
        }
      }
      const timer = setTimeout(() => {
        pending.delete(card);
        if (rootEl.contains(card) && card.isConnected && !card.closest('[inert]')) onFlip(card);
      }, doubleTapMs);
      pending.set(card, {timer, clientX:e.clientX, clientY:e.clientY, pointerId:e.pointerId, timeStamp:e.timeStamp});
    }
    function click(e) {
      if (e.target.closest?.(controls) || (!e.detail && !e.pointerType)) return cancel();
      if (handled && handled === cardAt(e)) {
        handled = null;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
    events.on(rootEl, 'pointerdown', start, true);
    events.on(rootEl, 'click', click, true);
    events.on(window, 'pointermove', move, true);
    events.on(window, 'pointerup', end, true);
    for (const type of ['pointercancel', 'scroll', 'pagehide', 'popstate', 'hashchange']) events.on(window, type, cancel, true);
    events.on(window, 'blur', cancel);
    events.on(document, 'visibilitychange', cancel);
    events.on(document, 'beforetoggle', cancel, true);
    events.on(document, 'focusin', e => {
      if (!rootEl.contains(e.target) || !cardAt(e)) cancel();
    });
    function detach() {
      cancel();
      handled = null;
      events.clear();
      if (gestures.get(rootEl) === detach) gestures.delete(rootEl);
    }
    gestures.set(rootEl, detach);
    return detach;
  }

  const tau = Math.PI*2;
  const progress = (ms, start, duration) => unit((ms-start)/duration);
  const smooth = p => p*p*(3-2*p);
  const pulse = p => Math.sin(Math.PI*p);
  const gold = '#ffcd55';

  // A continuous, jittered sheet of 70 quadrilaterals. Reuse the cut edges for
  // the laser, the fragments and the new finish. No simulation steps or game RNG.
  function cutSheet() {
    let state = 1203;
    const roll = () => (state = Math.imul(state, 1664525)+1013904223 >>> 0) / 4294967296;
    const grid = Array.from({length:11}, (_, j) => Array.from({length:8}, (_, i) => [
      (i+(i && i < 7 ? .7*roll()-.35 : 0))*36-126,
      (j+(j && j < 10 ? .7*roll()-.35 : 0))*36.4-182
    ]));
    return Array.from({length:70}, (_, k) => {
      const i = k%7, j = Math.floor(k/7);
      const corners = [grid[j][i], grid[j][i+1], grid[j+1][i+1], grid[j+1][i]];
      const x = (i-3)*36, y = (j-4.5)*36.4;
      const angle = Math.atan2(y, x) + roll()-.5, speed = 85+roll()*280;
      return {corners, x, y, vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed,
        depth:roll()*620-360, spin:(roll()-.5)*16, tumble:3+roll()*10, phase:roll()*tau};
    }).sort((a, b) => a.depth-b.depth);
  }

  // All optics use card units with the origin at the center of the stage.
  function optics(ctx, t, palette) {
    const cells = cutSheet(), [tone, pearl] = palette;
    const metal = [...palette, '#fffce0', gold];
    function path(points, fill, stroke, width = 1) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
      if (fill || points.length > 2) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    function ring(radius, color, width, alpha, start = 0, end = tau) {
      ctx.globalAlpha = unit(alpha);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, start, end);
      ctx.stroke();
    }
    function glow(x, y, rx, ry, color, alpha) {
      if (alpha <= 0 || rx <= 0 || ry <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(.16, color);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.globalAlpha = unit(alpha);
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    function star(x, y, r, color, alpha) {
      ctx.globalAlpha = unit(alpha);
      const s = r*.13;
      path([[x-r,y],[x-s,y-s],[x,y-r*1.45],[x+s,y-s],
        [x+r,y],[x+s,y+s],[x,y+r*1.45],[x-s,y+s]], color);
    }

    // The split dial and radial light shafts leave the real foil unobscured.
    function vault(ms, alpha, lift) {
      // The single FX surface sits above both cards. Cut a window for the hero
      // when drawing the background so the dial never prints over the artwork.
      const slabVisible = t === 9 && ms >= 1550;
      const hw = slabVisible ? 133 : 126, hh = slabVisible ? 214 : 182;
      ctx.save();
      if (ms < 1150 || ms >= 1550) {
        ctx.beginPath();
        ctx.rect(-500, -500, 1000, 1000);
        ctx.rect(-hw, lift-hh, hw*2, hh*2);
        ctx.clip('evenodd');
      }
      for (const a of [0, Math.PI]) {
        ring(177, gold, .7, alpha*.33, a-1.16, a+1.16);
        ring(188, tone, 1, alpha*.21, a-1.04, a+1.04);
        ctx.globalAlpha = alpha*.45;
        ctx.beginPath();
        for (let j = -24; j <= 24; j++) {
          const x = Math.cos(a+j/24), y = Math.sin(a+j/24);
          const r = j%6 === 0 ? 196 : 186;
          ctx.moveTo(x*180, y*180);
          ctx.lineTo(x*r, y*r);
        }
        ctx.strokeStyle = pearl;
        ctx.lineWidth = .8;
        ctx.stroke();
        star(Math.cos(a)*177, 0, 6, gold, alpha);
      }
      glow(0, hh+12, 174, 12, tone, .4*alpha);
      ctx.restore();
      if (ms < 1150) return;
      ctx.save();
      ctx.translate(0, lift);
      const blast = progress(ms, 1150, 400), emerge = progress(ms, 1550, 450);
      const strength = ms < 1550 ? pulse(blast) : .19+.75*(1-emerge);
      const shafts = metal.map(color => {
        const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 375);
        light.addColorStop(0, '#fff');
        light.addColorStop(.39, color);
        light.addColorStop(1, 'transparent');
        return light;
      });
      for (let i = 0; i < 58; i++) {
        const angle = i*tau/58+ms*.00016+.04*Math.sin(i*4), c = Math.cos(angle), s = Math.sin(angle);
        const r = ms < 1550 ? 0 : 1/Math.max(Math.abs(c)/hw, Math.abs(s)/hh);
        const span = 284+(i*71)%154, w = 1+(i*23)%16;
        ctx.globalAlpha = strength*(i%3 ? .28 : .55);
        path([[c*r,s*r],[c*span-s*w,s*span+c*w],[c*span+s*w,s*span-c*w]], shafts[i%shafts.length]);
      }
      ctx.restore();
    }

    function scan(p) {
      const y = 364*p-182;
      for (const {corners, x, y:cy} of cells) {
        const edge = Math.max(Math.abs(x)/126, Math.abs(cy)/182);
        const light = unit((Math.abs(cy)+y+24)/52)*edge;
        if (!light) continue;
        ctx.globalAlpha = .17*light;
        path(corners, tone, tone, 2.5);
        ctx.globalAlpha = .85*light;
        path(corners, null, '#fff7ce', .8);
      }
      for (const sign of [-1, 1]) {
        const beam = sign === 1 ? gold : tone;
        const at = y*sign;
        glow(0, at, 214, 25, beam, .75);
        glow(0, at, 218, 5, beam, 1);
        ctx.globalAlpha = .88;
        path([[-139, at], [139, at]], null, beam, 3.6);
        path([[-139, at], [139, at]], null, '#fff', 1.25);
        for (const x of [-126, 126]) {
          glow(x, at, 18, 18, beam, 1);
          star(x, at, 11, '#fff', 1);
        }
      }
    }

    function shatter(p) {
      const fade = 1-smooth(progress(p, .62, .38));
      ring(15+325*p, gold, 4*(1-p)+.4, fade);
      ring(12+260*p, tone, 1.5, fade);
      glow(0, 0, 218, 206, tone, 1-p);
      glow(0, 0, 340, 26, gold, fade);
      glow(0, 0, 65, 65, '#fffed5', fade);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i], {x, y, vx, vy, depth, corners, spin, tumble} = cell;
        // Rotate each vertex about two axes before projecting it through a 560-unit lens.
        const ca = Math.cos(spin*p), sa = Math.sin(spin*p);
        const cb = Math.cos(tumble*p), sb = Math.sin(tumble*p), travel = p*(1.35-.35*p);
        const cx = x+vx*travel, cy = y+vy*travel+96*p*p;
        const points = corners.map(([u, v]) => {
          const dx = (u-x)*(1-p*.48), dy = (v-y)*(1-p*.48);
          const scale = 560/(560-depth*travel-dx*sb);
          return [(cx+dx*ca*cb-dy*sa)*scale, (cy+dx*sa*cb+dy*ca)*scale];
        });
        const color = metal[i%metal.length], shine = Math.abs(Math.sin(tumble*p+cell.phase));
        const [a, b, c, d] = points;
        const ridge = [a[0]*.4+c[0]*.6, a[1]*.4+c[1]*.6];
        ctx.globalAlpha = fade;
        path(points, '#211932', pearl, 1.4);
        ctx.globalAlpha = fade*(.18+shine*.78);
        path(points, color);
        ctx.globalAlpha = fade*(.25+.58*shine);
        path([a, b, c], metal[(i+2)%metal.length], '#fff', .7);
        ctx.globalAlpha = fade*(.8-.57*shine);
        path([a, ridge, d], '#130f24');
        path([a, b, ridge], '#fff');
        if (shine > .9) {
          glow(...b, 14, 14, color, fade*.9);
          star(...b, 8*shine, '#fff', fade);
        }
      }
      ctx.restore();
    }

    function crystal(p) {
      const line = smooth(p)*460-230;
      for (let i = 0; i < cells.length; i++) {
        const {corners, x, y} = cells[i], strength = unit(1-Math.abs(y+.26*x-line)/79);
        if (strength) {
          ctx.globalAlpha = strength*.53;
          path(corners, metal[i%metal.length], '#ffffff', 1.1);
          if (i%3 === 0) star(x, y, 12*strength, '#fff', strength);
        }
      }
      glow(0, line, 160, 16, tone, .59*pulse(p));
    }

    function slab(p) {
      const close = smooth(unit(p/.69)), weld = progress(p, .69, .31);
      for (const sign of [-1, 1]) {
        ctx.save();
        ctx.scale(1, sign);
        ctx.translate(0, (1-close)*260);
        const acrylic = ctx.createLinearGradient(-133, 0, 133, 140);
        ['#f9ffff4c','#bddeff18','#f8ffff34','#81c4ff0a','#cce6ff22','#ffffff42'].forEach(
          (color, i) => acrylic.addColorStop(i/5, color));
        ctx.globalAlpha = unit(p*7)*(1-weld);
        path([[-133,0],[-133,207],[-126,214],[126,214],[133,207],[133,0]], acrylic, '#eeffff', 1.5);
        ctx.strokeStyle = '#bcdfff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-128, 2, 256, 206);
        for (const x of [-127, 127]) {
          for (let j = 7; j < 202; j += 4) ctx.fillRect(x-2, j, 4, .65);
        }
        ctx.restore();
      }
      if (weld > 0) {
        const flash = pulse(weld);
        ring(36+268*weld, gold, 4-3*weld, flash);
        glow(0, 0, 250, 23, gold, flash);
        for (const x of [-127, 127]) for (const y of [-208, 208]) {
          glow(x, y, 40, 40, gold, flash);
          star(x, y, 22*flash, '#fff', flash);
        }
      }
    }

    function polish(p) {
      for (let i = 0; i < cells.length; i++) {
        const {phase, vx, vy} = cells[i];
        const x = (i%2 ? 1 : -1)*(138+Math.abs(vx)*.43)+6*Math.sin(phase+p*4);
        const y = vy*.77+47-79*p, r = 1.3+1.8*Math.abs(Math.sin(phase+p*3));
        star(x, y, r, metal[i%metal.length], .75);
      }
      if (p >= 1) return;
      const hw = t === 9 ? 133 : 126, hh = t === 9 ? 214 : 182;
      const sweep = 584*p-292;
      const mirror = ctx.createLinearGradient(sweep, 0, sweep+74, 34);
      ['transparent', tone, '#ffffff', pearl, 'transparent'].forEach((color, i) => mirror.addColorStop(i/4, color));
      ctx.globalAlpha = .57*pulse(p);
      ctx.fillStyle = mirror;
      ctx.fillRect(-hw, -hh, hw*2, hh*2);
      // Hit the stamped serial and the last crown jewel in card coordinates.
      const shine = pulse(p);
      star(-46, t === 9 ? 49 : 13, 12*shine, '#fff', shine);
      if (t === 9) {
        glow(0, -149, 76, 31, gold, .56*shine);
        star(0, -161, 16*shine, '#fff', shine);
      }
    }

    return (ms, lift, still) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      vault(ms, smooth(progress(ms, 0, 300)), lift);
      ctx.translate(0, lift);
      if (ms >= 750 && ms < 1150) scan(progress(ms, 750, 400));
      if (ms >= 1150 && ms < 1550) shatter(progress(ms, 1150, 400));
      if (ms >= 1490 && ms < 2000) {
        const flare = ms < 1550 ? progress(ms, 1490, 60) : 1-smooth(progress(ms, 1550, 390));
        glow(0, 0, 330, 330, tone, flare);
        glow(0, 0, 225, 257, '#fff5d9', flare);
        glow(0, 0, 380, 26, '#ffffff', flare);
      }
      if (ms >= 2000 && ms < 2400) {
        const p = progress(ms, 2000, 400);
        if (t === 9) slab(p);
        else crystal(p);
      }
      if (ms >= 2400 && !still) polish(progress(ms, 2400, 400));
      ctx.restore();
    };
  }

  function playParallelReveal(containerEl, oldCardHtml, newCardHtml, newTier, onDone, opts = {}) {
    // Also accept (oldHtml, newHtml, tier, onDone, opts) for a full-screen press.
    if (typeof containerEl === 'string') {
      return playParallelReveal(null, containerEl, oldCardHtml, newCardHtml, newTier, onDone);
    }
    if (typeof document === 'undefined' || !(containerEl || document.body)) {
      onDone?.();
      return {skip:noop, destroy:noop};
    }
    installStyles();
    const host = containerEl || document.body, full = host === document.body;
    const inline = !full && host.clientHeight === 0;
    const positionHost = !full && !inline && getComputedStyle(host).position === 'static';
    if (positionHost) host.classList.add('fr-host');
    const t = tierOf(newTier), slab = t === 9;
    const name = (typeof CARD_PARALLELS !== 'undefined' && CARD_PARALLELS[t]?.name) || names[t];
    const previousFocus = document.activeElement;
    const vault = element('div', 'fr-vault'+(full ? ' fr-full' : inline ? ' fr-inline' : ''), host);
    vault.setAttribute('role', 'dialog');
    vault.setAttribute('aria-label', 'Prism Press · '+name);
    if (full) vault.setAttribute('aria-modal', 'true');
    const room = element('div', 'fr-room', vault);
    const field = element('div', 'fr-field', vault);
    function hero(html, cls) {
      const el = element('div', 'fr-hero '+cls, field);
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = html || '';
      return el;
    }
    const old = hero(oldCardHtml, 'fr-old'), fresh = hero(newCardHtml, 'fr-new');
    const oldRim = element('div', 'fr-rim', old), newRim = element('div', 'fr-rim', fresh);
    const card = fresh.querySelector('.tc-card'), palette = colors(t, card);
    const shell = fresh.querySelector('.tc-front .tc-case');
    const plate = fresh.querySelector('.tc-front .tc-plate');
    const crown = fresh.querySelector('.tc-crown');
    const serial = card?.querySelector('.tc-stage')?.getAttribute('aria-label')?.match(/(?:BASE|CHROME|\d+\/\d+)$/)?.[0];
    vault.style.setProperty('--fr-tone', palette[0]);
    const canvas = element('canvas', 'fr-fx', field);
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    const paint = ctx && optics(ctx, t, palette);
    const mast = element('div', 'fr-mast', field);
    const title = element('div', 'fr-title', field);
    const button = element('button', 'fr-skip', field);
    button.type = 'button';
    const events = listeners(), media = motionQuery();
    const seeking = Number.isFinite(opts.seekMs);
    const cues = [[1150,'swish'], [1240,'level'], [2276,slab ? 'fanfare' : 'good'], [2400,slab ? 'cheer' : 'coin']];
    let still = reduced(media) || !ctx;
    let ms = still ? 2800 : seeking ? Math.max(0, Math.min(2800, opts.seekMs)) : 0;
    let frame = null, start = null, closed = false, observer;
    let scale, cx, cy, dpr;

    function layout() {
      const w = field.clientWidth || host.clientWidth || window.innerWidth;
      const h = field.clientHeight || host.clientHeight || window.innerHeight;
      const head = Math.min(h*.16, 67), foot = Math.min(h*.29, 114);
      const sw = slab ? 266 : 252, sh = slab ? 428 : 364;
      scale = Math.min(w*.83/sw, 440/sw, (h-head-foot)/sh);
      cx = w/2;
      cy = head+(h-head-foot)/2;
      const half = sh*scale/2;
      for (const el of [old, fresh]) {
        const isSlab = !!el.querySelector('.tc-slab');
        const width = (isSlab ? 266 : 252)*scale, height = (isSlab ? 428 : 364)*scale;
        el.style.width = width+'px';
        el.style.height = height+'px';
        el.style.marginLeft = -width/2+'px';
        el.style.top = (cy-height/2)+'px';
      }
      mast.style.top = (cy-half)/2+'px';
      mast.style.fontSize = Math.min(11, w*.034, head*.3)+'px';
      title.style.top = (cy+half+foot*.26)+'px';
      title.style.fontSize = Math.min(18, w*.042, foot*.22)+'px';
      button.style.top = (cy+half+foot*.54)+'px';
      button.style.height = Math.min(42, foot*.38)+'px';
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
    }

    function draw() {
      const dim = smooth(progress(ms, 0, 300)), spin = smooth(progress(ms, 300, 450));
      const lift = -18*spin*(1-smooth(progress(ms, 1150, 400)));
      const emerge = progress(ms, 1550, 450), lock = progress(ms, 2000, 400);
      const finish = progress(ms, 2400, 400);
      room.style.opacity = dim;
      old.style.opacity = ms < 1150 ? dim : 0;
      old.style.transform = 'perspective(1050px) translateY('+(lift*scale)+'px) rotateY('+(spin*360)+'deg)';
      oldRim.style.opacity = .08+.84*spin*spin;
      const size = .84+.2*smooth(unit(emerge/.63))-.04*smooth(progress(emerge, .63, .37));
      fresh.style.opacity = smooth(unit(emerge*2.5));
      fresh.style.transform = 'scale('+size+')';
      newRim.style.opacity = .27+.52*pulse(emerge)+.42*pulse(lock);
      if (slab) {
        if (shell) shell.style.opacity = smooth(progress(lock, .65, .12));
        if (plate) plate.style.transform = 'translateY('+(-7.8*(1-smooth(unit(lock/.69))))+'%)';
        if (crown) {
          crown.style.opacity = smooth(unit(finish*3));
          crown.style.transform = 'translateY('+(-40*(1-smooth(unit(finish*2))))+'%)';
        }
      }
      const complete = ms >= 2400;
      const heading = 'PRISM PRESS'+(complete && serial ? ' · '+serial : '');
      const badge = slab ? 'GOAT 10 · BLACK LABEL' : 'TIER '+t;
      const caption = complete ? 'TIER '+t+' · '+name.toUpperCase() : badge;
      const instruction = complete ? 'Tap anywhere to continue' : 'Tap anywhere to skip';
      if (mast.textContent !== heading) mast.textContent = heading;
      if (title.textContent !== caption) title.textContent = caption;
      if (button.textContent !== instruction) button.textContent = instruction;
      mast.style.opacity = dim*(1-pulse(progress(ms, 1150, 400)));
      title.style.opacity = complete ? 1 : pulse(lock);
      title.style.transform = 'translateY(-50%) scale('+(complete ? 1 : 1+.18*pulse(lock))+')';
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(scale*dpr, 0, 0, scale*dpr, cx*dpr, cy*dpr);
        paint(ms, lift, still);
      }
    }

    // Natural playback holds the finished card for inspection without an RAF.
    // Skip, continue and owner teardown share the same one-shot completion.
    function close() {
      if (closed) return;
      closed = true;
      if (frame !== null) cancelAnimationFrame(frame);
      events.clear();
      observer?.disconnect();
      const restore = vault.contains(document.activeElement);
      vault.remove();
      if (positionHost) host.classList.remove('fr-host');
      if (restore && previousFocus?.isConnected) previousFocus.focus?.({preventScroll:true});
      onDone?.();
    }
    function tick(now) {
      frame = null;
      if (closed) return;
      if (!vault.isConnected) return close();
      if (start === null) start = now;
      const previous = ms;
      still = reduced(media);
      ms = still ? 2800 : Math.min(2800, now-start);
      if (!still) {
        for (const [at, cue] of cues) {
          if (previous < at && ms >= at && typeof sndFx === 'function') {
            try { sndFx(cue); } catch {}
          }
        }
      }
      draw();
      if (!closed && ms < 2800) frame = requestAnimationFrame(tick);
    }
    function resize() {
      if (!closed) { layout(); draw(); }
    }
    events.on(vault, 'click', e => {
      e.stopPropagation();
      close();
    }, true);
    events.on(vault, 'keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (full && e.key === 'Tab') {
        e.preventDefault();
        button.focus();
      }
    });
    events.on(window, 'resize', resize);
    events.on(window, 'pagehide', close);
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(resize);
      observer.observe(field);
    }
    resize();
    button.focus({preventScroll:true});
    if (!closed && !still && !seeking) frame = requestAnimationFrame(tick);
    return {skip:close, destroy:close};
  }

  return {attachTilt, detachTilt, attachCardGestures, playParallelReveal};
})();
