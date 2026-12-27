// Feet are the local origin. Callers own the clock, court projection and balls in flight.
// Hero scale 1 is about 125 px tall. Use projectedHeight / 36 for a sideline sprite.
// Set poseSpec.ball to false at launch. The release pose still returns the ball
// centre, active palm and head centre in the caller's coordinate system.
const AthleteRenderer = (() => {
  'use strict';

  const tau = Math.PI * 2;
  const sides = [-1, 1];
  const edge = '#161529';
  const paper = '#fff9e9';
  const unit = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;

  // The two halves meet with opposite velocities at the floor. Keep the
  // player's joints on a separate, smooth cycle through that impact.
  const fall = beat => (1 - Math.abs(2*beat - 1)) ** 2;

  function index(v, count) {
    const n = typeof v === 'string' ? Number(v) : v;
    return Number.isInteger(n) && n >= 0 && n < count ? n : 0;
  }

  // Read through a callback so a preview can run both before the palette
  // declarations initialize and after they arrive. Never cache a missing table.
  function optional(read) {
    try {
      return read();
    } catch (error) {
      if (error instanceof ReferenceError) return undefined;
      throw error;
    }
  }

  function swatch(table, i, fallback) {
    const color = table?.[index(i, table.length)]?.[1];
    return typeof color === 'string' && color || fallback;
  }

  function rgb(color) {
    const hex = color.length === 4 ? color.replace(/[0-9a-f]/gi, '$&$&') : color;
    return parseInt(hex.slice(1, 7), 16) || 0;
  }

  function darken(color) {
    const v = rgb(color);
    const n = (Math.round((v >> 16) * .68) << 16) + (Math.round((v >> 8 & 255) * .61) << 8)
      + Math.round((v & 255) * .69);
    return '#' + n.toString(16).padStart(6, '0');
  }

  function contrast(color) {
    const v = rgb(color);
    return (v >> 16) * .299 + (v >> 8 & 255) * .587 + (v & 255) * .114 > 145 ? edge : paper;
  }

  // Keep gear indices in save order. Resolve only the uniform through the optional
  // team helper, so an opponent's kit cannot replace the player's physical traits.
  function resolveAppearance(look, opts) {
    look = look || {};
    opts = opts || {};
    let kit = look;
    const dress = opts.team && optional(() => teamLook);
    if (typeof dress === 'function') {
      try {
        kit = dress(look, opts.team) || look;
      } catch {
        // The creator helper can be present before its team tables in previews.
      }
    }
    const skin = swatch(optional(() => SKINS), look.skin, '#a86b43');
    const cuts = optional(() => HAIRS);
    const num = opts.num ?? look.num ?? 0;
    return {
      skin,
      skinShade: darken(skin),
      hairStyle: cuts?.[index(look.hair, cuts.length)] || 'Curly Top',
      hairColor: swatch(optional(() => HAIRCOL), look.hc, '#161616'),
      beard: index(look.fh, 8),
      headband: index(look.head, 6),
      arms: index(look.arms, 6),
      jersey: opts.jerseyColor || swatch(optional(() => JERSEYS), kit.jer, '#224aa7'),
      trim: opts.trimColor || swatch(optional(() => TRIMS), kit.trim, '#fff2d6'),
      num: Math.max(0, Math.min(99, Math.round(finite(typeof num === 'string' ? Number(num) : num)))),
      buildScale: opts.frame === 'Strong' ? 1.1 : opts.frame === 'Lean' ? .91 : 1
    };
  }

  function gradient(g, ...stops) {
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
  }

  function fill(c, color) {
    c.fillStyle = color;
    c.fill();
  }

  function stroke(c, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  function chain(c, xy) {
    c.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  }

  function poly(c, color, ...xy) {
    c.beginPath();
    chain(c, xy);
    c.closePath();
    fill(c, color);
  }

  function line(c, color, w, ...xy) {
    c.beginPath();
    chain(c, xy);
    stroke(c, color, w);
  }

  function curve(c, color, w, x, y, cx, cy, u, v) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(cx, cy, u, v);
    stroke(c, color, w);
  }

  function oval(c, color, x, y, rx, ry, width = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    if (width) stroke(c, color, width);
    else fill(c, color);
  }

  function star(c, x, y, radius, color) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * tau / 10, r = i % 2 ? radius * .48 : radius;
      c.lineTo(x + r * Math.sin(a), y - r * Math.cos(a));
    }
    c.closePath();
    fill(c, color);
  }

  // Condensed block numerals. Same ink bounds on every platform, even at 6 px.
  const digits = [
    [1,0, 5,0, 6,1, 6,9, 5,10, 1,10, 0,9, 0,1, 1,0],
    [1,2, 3.5,0, 3.5,10, 1,10, 5.5,10],
    [0,2, 0,1, 1,0, 5,0, 6,1, 6,4, 0,7, 0,10, 6,10],
    [0,0, 5,0, 6,1, 6,4, 5,5, 2,5, 5,5, 6,6, 6,9, 5,10, 0,10],
    [5,10, 5,0, 0,6, 0,7, 6,7],
    [6,0, 0,0, 0,4.5, 5,4.5, 6,5.5, 6,9, 5,10, 0,10],
    [5.5,0, 1,0, 0,1, 0,9, 1,10, 5,10, 6,9, 6,6, 5,5, 0,5],
    [0,1, 0,0, 6,0, 6,1, 2,10],
    [1,5, 0,4, 0,1, 1,0, 5,0, 6,1, 6,4, 5,5, 1,5, 0,6, 0,9, 1,10, 5,10, 6,9, 6,6, 5,5],
    [0,10, 5,10, 6,9, 6,1, 5,0, 1,0, 0,1, 0,4, 1,5, 6,5]
  ];

  function number(c, a, x, y, size, mini = false) {
    c.save();
    c.translate(x, y);
    c.scale(size * (mini ? .84 : .78), size);
    c.translate(a.num < 10 ? -3 : -8, 0);
    c.lineJoin = 'bevel';
    c.lineCap = 'square';
    c.beginPath();
    if (a.num >= 10) {
      chain(c, digits[Math.floor(a.num / 10)]);
      c.translate(10, 0);
    }
    chain(c, digits[a.num % 10]);
    if (!mini) stroke(c, contrast(a.trim), 3.6);
    stroke(c, mini ? contrast(a.jersey) : a.trim, mini ? 2.15 : 2.35);
    c.restore();
  }

  function crown(cut) {
    if (/Big Fro|Puff|Bun/.test(cut)) return 20;
    if (/Fro|High-Top|Mohawk|Spiky|Pompadour/.test(cut)) return 17;
    if (/Curly|Flat-top|hawk|Twists|Locs/.test(cut)) return 15;
    return 12;
  }

  // t is one beat (0..1), repeated for live dribbles. Yaw is signed screen
  // direction (-1..1). Lean and lift are offsets in unscaled court pixels.
  function skeleton(spec, a, front) {
    const pose = spec.pose || 'ready';
    const shoot = pose === 'setpoint' || pose === 'pullup';
    const release = pose === 'release', load = pose === 'load' || pose === 'dip';
    const t = finite(spec.t, shoot ? 1 : release ? .3 : .8), u = unit(t), drive = smooth(u);
    const wave = Math.sin(t * tau), hop = Math.sin(u * Math.PI);
    const cross = pose === 'crossover_l' ? -1 : pose === 'crossover_r' ? 1 : 0;
    const yaw = unit((finite(spec.yaw) + 1) / 2) * 2 - 1;
    const right = front ? -1 : 1;
    const dir = cross || Math.sign(yaw) || right;
    const pass = pose === 'pass', dribble = pose === 'dribble';
    const defend = pose === 'defend_slide', close = pose === 'closeout';
    const block = pose === 'contest_jump', celebrate = pose === 'celebrate';
    const step = pose === 'stepback', sag = pose === 'sag';
    const bounce = .5 - .5 * Math.cos(t*tau);
    const transfer = smooth(unit((u - .14) / .72));
    let bend = .27 + wave * .045, stance = 16, shift = 0, lean = 0, air = 0, tilt = 0;
    if (pose === 'idle') {
      bend = .12 + wave * .045;
      stance = 13;
    } else if (dribble) {
      bend = .42 + .23 * bounce;
      stance = 20;
      lean = right * (3 + bounce);
      tilt = right * 2;
    } else if (load) {
      bend = .82 + .22 * drive;
      stance = 19;
      lean = right * 3;
      tilt = right * 2.5;
    } else if (shoot || release) {
      bend = .03;
      air = release ? 19 * (1 - smooth(unit((u - .4) / .6))) : 11 + 8 * drive;
      stance = pose === 'pullup' ? 12 : 10;
      lean = pose === 'pullup' ? dir * 3 * (1 - drive) : 0;
      tilt = -right * (release ? 3 : 1.6);
    } else if (cross) {
      bend = .51 + .48 * hop;
      stance = 23 + 5 * hop;
      shift = cross * (17 * drive - 6);
      lean = cross * (19 * drive - 7);
      tilt = cross * (7 * drive - 3);
    } else if (step) {
      bend = .75 - hop * .43;
      shift = -dir * 8 * drive;
      lean = -dir * (5 + 4 * hop);
      air = hop * 10;
      stance = 22;
    } else if (pass) {
      bend = .46 - .21 * drive;
      shift = dir * 7 * drive;
      lean = dir * 6 * drive;
      tilt = -dir * 2;
      stance = 21;
    } else if (defend || sag) {
      bend = (defend ? .86 : .57) + wave * .07;
      stance = defend ? 29 : 23;
      shift = yaw * 8 + wave * 2;
      lean = yaw * 5;
      tilt = -yaw * 3;
    } else if (close || block) {
      bend = close ? .64 - .38 * drive : .07;
      stance = close ? 19 : 11;
      shift = dir * (close ? 8 : 3) * drive;
      lean = dir * (close ? 9 : 4) * drive;
      air = block ? 15 + 10 * hop : 4 * hop;
      tilt = -dir * (close ? 4 : 5);
    } else if (celebrate) {
      bend = .08;
      lean = 3 * wave;
      tilt = 2 * wave;
      air = 4 * Math.max(0, wave);
    }
    const lift = Math.max(0, finite(spec.lift, air));
    lean += finite(spec.lean) + yaw * 2;
    tilt += yaw * 1.4;
    const hip = -62 + bend * 15;
    const shoulder = hip - 41 + bend * 5;
    const chest = shift + lean;
    const hx = chest + yaw * 3 + lean * .16, hy = shoulder - 14 + bend * 1.6;
    const top = hy - crown(a.hairStyle);
    let bx = chest + right * (load ? 17 : 13), by = hip - (load ? 4 : 13);
    let holding = shoot || load || dribble || step || !!cross || (pass && u < .62)
      || (!front && (pose === 'idle' || pose === 'ready'));
    let active = right;
    if (shoot || release) {
      bx = hx + right * 10;
      by = top - 12;
    } else if (dribble) {
      bx = chest + right * (28 + 4 * bounce);
      by = lerp(hip - 5, -9.5 + lift, fall(t - Math.floor(t)));
    } else if (cross) {
      bx = shift + cross * (transfer * 2 - 1) * 37;
      by = lerp(hip + 3, -9.5 + lift, fall(u));
      active = u < .5 ? -cross : cross;
    } else if (pass) {
      bx = chest + dir * (5 + 35 * drive);
      by = shoulder + 20 - 17 * drive;
      active = dir;
    } else if (block || close) active = dir;
    holding = spec.ball == null ? holding || spec.ballInFrontOfBody === true : !!spec.ball;

    const legs = [], arms = [];
    for (const d of sides) {
      const lead = d === dir, strong = d === right;
      const trail = !lead && (cross || pass || close || step);
      const heel = trail ? (close ? 16 : cross ? 2.5 : 5) * drive
        : !lift && !strong && !defend && !cross && !pass && !step && !close ? 1.35 : 0;
      const footX = d * stance + (defend ? yaw * 4 : 0) + (step ? shift * .65 : 0);
      const kneeX = lerp(shift + d * 8, footX, .57) + d * (2 + 7 * bend)
        + (close ? dir * 5 : 0);
      legs.push({ d, footX, footY: -5 - heel, kneeX, kneeY: -33 + 6 * bend - heel * .76,
        tip: .014 * lift + heel * .045, skid: cross && trail ? hop : 0 });

      const ax = chest + d * 15 * a.buildScale * (1 - .16 * Math.abs(yaw));
      const ay = shoulder + 3 + d * tilt;
      let ex = chest + d * 24, ey = shoulder + 22;
      let wx = bx + d * 9, wy = by + 3, angle = -d * .54;
      let hand = 'grip';
      if (shoot || release) {
        if (strong) {
          wx = bx + d * 3;
          wy = by + 10;
          // Project the tucked upper arm toward the rim, forearm nearly vertical.
          ex = ax + d * 10;
          ey = ay - 4;
          if (release) {
            ex = ax + d * 2;
            ey = ay - 21;
            wy = by - 2;
            hand = 'snap';
          }
        } else {
          ex = chest + d * (release ? 24 : 17);
          ey = shoulder - (release ? 8 : 13);
          wx = bx + d * (release ? 25 : 10);
          wy = by + (release ? 13 : 4);
          angle = -d * .32;
          hand = 'open';
        }
      } else if (dribble || cross) {
        const pump = dribble ? bounce : hop;
        const reach = dribble ? (strong ? 1 : 0) : (d === cross ? transfer : 1 - transfer);
        ex = chest + d * lerp(30, 20, reach);
        ey = ay + lerp(19, 16 + pump * 3, reach);
        wx = chest + d * lerp(37, 31 + 4 * pump, reach);
        wy = lerp(shoulder + 7, hip - (dribble ? 14 : 7) + 13 * pump, reach);
        angle = -d * lerp(.2, 1.58 + pump * .54, reach);
        hand = 'open';
      } else if (pass) {
        ex = chest + d * (24 + (lead ? 5 : -9) * drive);
        ey = shoulder + 23 - (lead ? 14 : 5) * drive;
        wx = bx + d * 8 - dir * (lead ? 6 : 33) * drive;
        wy = by + 4 + (lead ? -2 : 8) * drive;
        angle = lerp(-d*.42, dir*1.45, drive);
        hand = 'open';
      } else if (defend || sag) {
        ex = ax + d * (defend ? 18 : 11);
        ey = ay + (defend ? 10 - d * yaw * 6 : 18);
        wx = ex + d * (defend ? 17 : 12);
        wy = ey + (defend ? -8 - d * (wave * 4 + yaw * 6) : 9 + d * wave * 3);
        angle = d * (defend ? .97 : 1.64);
        hand = 'open';
      } else if (close || block || celebrate) {
        const up = lead || celebrate;
        ex = ax + d * (up ? 6 : 19);
        ey = ay + (up ? -19 : block ? -5 : 11);
        wx = ex + d * (up ? -5 + 5 * wave : 14);
        wy = ey + (up ? -22 : block ? -16 : 8);
        if (celebrate && !lead) { wy += 13 + 7 * wave; wx -= d * 7; }
        angle = d * (up ? .18 : block ? .6 : 1.65);
        hand = celebrate ? 'fist' : 'open';
      } else if (!holding) {
        const idle = pose === 'idle';
        wx = chest + d * (idle ? 21 : 26);
        wy = shoulder + (idle ? 42 : 6 + d * wave * 3);
        angle = idle ? d * 2.95 : -d * .28;
        hand = 'open';
      } else if (load || step) {
        ey += 4;
        ex += d * (strong ? 3 : -5);
      }
      arms.push({ d, strong, ax, ay, ex, ey, wx, wy, angle, hand });
    }
    return { front, yaw, shift, lean, tilt, hip, shoulder, hx, hy, legs, arms,
      lift, bx, by, holding, high: (shoot || release) && by + 9.5 < top,
      active: arms[active > 0 ? 1 : 0] };
  }

  // Draw in joint space, with +Y down the bone. Reverse the key light on the
  // upward swing so the rim stays on the arena side of a rotating limb.
  function limb(c, a, x, y, u, v, w, r, gear = '', upper = false) {
    const len = Math.hypot(u - x, v - y);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(x - u, v - y));
    c.beginPath();
    const sock = gear === 'sock';
    const cap = sock ? .25 : upper ? 1.29 : .94;
    c.moveTo(-w, 0);
    c.bezierCurveTo(-w, -cap*w, w, -cap*w, w, 0);
    c.bezierCurveTo(1.33*w, len*.31, r, len*.65, r, len);
    c.bezierCurveTo(r, len + r, -r, len + r, -r, len);
    c.bezierCurveTo(-r, len*.66, -1.23*w, len*.48, -w, 0);
    c.closePath();
    fill(c, a.skin);
    stroke(c, upper || sock ? '#211326b8' : '#21132685', .81);
    c.clip();
    if (gear === 'sleeve' || sock) {
      const start = upper ? len * .36 : -w;
      c.fillStyle = sock ? '#f5f4ef' : '#22283c';
      c.fillRect(-w*2, start, w*4, len + r - start);
      if (sock || upper) {
        const band = sock ? 1 : start;
        line(c, sock ? a.jersey : '#8e98ad', sock ? 2 : 1, -w*2,band, w*2,band);
        line(c, sock ? a.trim : edge, .9, -w*2,band+2, w*2,band+2);
      } else {
        line(c, '#949db9', 1, -r,len-1, r,len-1);
        line(c, '#59647e', 1.1, -w,len*.42, 0,len*.53, w,len*.41);
      }
    } else if (gear === 'band' && upper) {
      curve(c, a.trim, 4.8, -w,len*.48, 0,len*.58, w,len*.48);
      curve(c, a.jersey, 1, -w,len*.48, 0,len*.58, w,len*.48);
    } else if (gear === 'ink') {
      const ink = contrast(a.skin) === paper ? '#171329b5' : '#251d3bbf';
      for (let i = 0; i < 3; i++) {
        const k = len * (.03 + .24 * i);
        line(c, ink, 1.3, -w,k, .5,k+4, w,k-1, 1,k+7, -w,k+3);
      }
    }
    const light = v - y > (u - x) * .4 ? w : -w;
    c.fillStyle = gradient(c.createLinearGradient(-light,0,light,0),
      '#ffdf9d7d', '#fff2ce27', '#3b132017', '#2411268c');
    c.fillRect(-w*2, -w, w*4, len+w+r);
    curve(c, '#fff6dc66', .85, -.74*light,-1, -.94*light,len*.14, -.72*light,len*.37);
    poly(c, '#150d251f', .5*w,len*.13, -.22*w,len*.73, r,len, w,0);
    if (upper) {
      curve(c, '#fff5cd45', .8, -.53*light,-w*.46, 0,-w, .41*light,-w*.58);
      curve(c, '#33162933', .68, .6*light,len*.12, .7*light,len*.27, .05*light,len*.42);
    }
    c.restore();
  }

  function legs(c, a, p) {
    for (const leg of p.legs) {
      const {d, kneeX:kx, kneeY:ky, footX:fx, footY:fy, tip} = leg;
      const b = a.buildScale;
      limb(c, a, p.shift + d*8, p.hip+5, kx, ky, 7.3*b, 4.8*b);
      limb(c, a, kx, ky, fx, fy-1, 4.47*b, 2.8*b);
      if (p.front) curve(c,'#fff2d23d',1.14,kx-2*b,ky-1,kx-1,ky+1,kx+1,ky+.6);
      else curve(c,'#35112049',.76,kx-2.7*b,ky,kx,ky+1.9,kx+2.6*b,ky-.2);
      limb(c, a, lerp(kx,fx,.52), lerp(ky,fy,.52), fx, fy-1, 3.82*b, 3.2*b, 'sock');
      c.save();
      c.translate(fx, fy);
      c.scale(d, 1);
      c.rotate(tip);
      // Padded collar, instep, heel counter and a separate rubber outsole.
      poly(c, edge, -5,-5, 3,-6, 7,-2, 12,0, 13,3, 11,4.6, -5,5, -6,2);
      poly(c, a.jersey, -4.5,-4.2, 2.7,-4.9, 6,-1, 10,1, 5,3, -4,2.5);
      poly(c, '#17172785', -4,-3, 0,-2, 2,2, -4,2);
      line(c, a.trim, 1.65, -3,-1.8, 1,.9, 6,-1);
      line(c, paper, 1, 3,-3.7, 1,-2.4, 4.5,-2.4, 3,-1.3);
      poly(c, paper, -5,2, 2,2.6, 11.8,1.5, 11,3.5, -4.5,4);
      line(c, '#8e98b3', .8, -3,3.2, 1,3.3);
      c.restore();
    }
  }

  function shorts(c, a, p) {
    const waist = 12.6 * a.buildScale * (1 - .1*Math.abs(p.yaw));
    c.save();
    c.translate(p.shift, p.hip);
    for (const leg of p.legs) {
      const d = leg.d, spread = d * (leg.kneeX - p.shift);
      const hem = Math.min(19, (leg.kneeY - p.hip) * .71);
      const outside = lerp(8, spread, .68) + 7.5, inside = Math.max(2, outside - 15);
      c.save();
      c.scale(d, 1);
      poly(c, a.jersey, -.5,-2, waist,-2, outside,hem-2, inside,hem+1, -.5,11);
      poly(c, '#100e2d52', waist,0, outside,hem-2, inside,hem+1, inside+4,hem-4,
        inside+1,hem-10, outside-5,hem-6);
      poly(c, '#1713296e', 0,7, inside+2,hem-3, inside,hem+1, 0,11);
      line(c, edge, 1.25, waist,-1, outside,hem-2, inside,hem+1, 0,11);
      line(c, a.trim, 1.9, waist-1.5,0, outside-1.6,hem-3.2, inside+.9,hem-.6);
      line(c, '#ffffff60', .8, 6,3, inside+3,hem-6);
      c.restore();
    }
    c.restore();
  }

  function uniform(c, a, p, team) {
    const w = (1 - .15 * Math.abs(p.yaw)) * a.buildScale;
    c.save();
    c.transform(w, p.tilt/15, -p.lean/41, (p.hip-p.shoulder)/41, p.shift, p.hip);
    // Trapezius and neck under the scoop and both straps.
    poly(c, a.skinShade, -15,-39, -5,-46, -5,-53, 5,-53, 5,-46, 15,-39, 0,-30);
    poly(c, a.skin, -13,-40, -4,-46, 1,-44, 6,-45, 11,-40, 0,-32);
    const neck = p.front ? -32.5 : -39;
    c.beginPath();
    c.moveTo(-13, 1);
    c.quadraticCurveTo(-12, -7, -15.5, -26);
    c.quadraticCurveTo(-12, -32, -14, -42);
    c.lineTo(-7, -44);
    c.quadraticCurveTo(0, neck, 7, -44);
    c.lineTo(14, -42);
    c.quadraticCurveTo(12, -32, 15.5, -26);
    c.quadraticCurveTo(12, -7, 13, 1);
    c.quadraticCurveTo(0, 4, -13, 1);
    c.closePath();
    fill(c, a.jersey);
    stroke(c, edge, 1.25);
    c.clip();
    c.fillStyle = gradient(c.createLinearGradient(-16,0,16,0),
      '#0e0b2b94','#fff5d830','#ffffff0f','#20163722','#080922b0');
    c.fillRect(-18,-46,36,50);
    for (const d of sides) {
      const stripe = d*14 + p.yaw*1.6;
      curve(c, a.trim, 2.8, d*13,-43, d*11.7,-32, d*15,-26);
      line(c, a.trim, 1.65, stripe,-27, stripe*.82,-10, stripe*.87,2);
      line(c, '#fff5d95e', 1.1, d*10,-41, d*8,-37, d*10,-34);
      poly(c, '#18122d33', d*16,-25, d*6,-27, d*14,-23, d*8,-18);
    }
    curve(c, a.trim, 3.6, -7,-44, 0,neck, 7,-44);
    poly(c, '#17122d61', -14,-9, -4,-5, 13,-10, 7,-5, 14,-3, -5,-2, 12,2, -14,2);
    line(c, '#fffde54a', .8, -11,-6, -5,-4, 2,-5);
    c.translate(1.6*p.yaw,0);
    if (p.front) {
      const name = typeof team === 'string' && team.trim() ? team.trim().toUpperCase() : 'GOAT';
      poly(c, a.trim, -10,-34, 10,-34, 9,-28, -9,-28);
      c.fillStyle = contrast(a.trim);
      c.font = '900 5.7px Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(name, 0, -30.65, 17);
    } else {
      poly(c, edge, -2.8,-39, 2.8,-39, 2.6,-35, 0,-33.6, -2.6,-35);
      star(c, 0, -36.7, 2.4, '#ffda85');
    }
    c.scale(1 - .1*Math.abs(p.yaw),1);
    number(c, a, 0, p.front ? -24 : -29, p.front ? 1.22 : 1.41);
    c.restore();
  }

  function arm(c, a, joint, upper) {
    const {strong, ax, ay, ex, ey, wx, wy} = joint;
    const b = a.buildScale;
    const sleeve = a.arms === 2 || strong && (a.arms === 1 || a.arms === 5);
    const ink = !strong && (a.arms === 4 || a.arms === 5);
    const gear = sleeve ? 'sleeve' : ink ? 'ink' : a.arms === 3 ? 'band' : '';
    if (upper) limb(c, a, ax, ay, ex, ey, 5.8*b, 4*b, gear, true);
    else limb(c, a, ex, ey, wx, wy, 4.15*b, 2.38*b, gear);
  }

  function palm(c, a, joint) {
    const {d, wx, wy, angle, hand} = joint;
    c.save();
    c.translate(wx, wy);
    c.rotate(angle);
    c.scale(d, 1);
    const fist = hand === 'fist', snap = hand === 'snap', open = hand === 'open';
    if (snap) {
      curve(c, a.skinShade, 5, 0,0, -3,-5, -6,-2);
      curve(c, a.skin, 4, 0,0, -3,-5, -6,-2);
      for (let i = 0; i < 3; i++) {
        const x = -5 - i*1.45;
        curve(c, a.skinShade, 1.94, x,-2, x-1,1, x-.6,3+i*.6);
        curve(c, a.skin, 1.3, x,-2, x-1,1, x-.6,3+i*.6);
      }
    } else {
      oval(c, a.skinShade, 0,-2, fist ? 4 : 3.4, 3.9);
      oval(c, a.skin, -.2,-2.35, fist ? 3.7 : 3, 3.55);
      for (let i = 0; i < 4; i++) {
        const x = (i-1.5)*1.46, y = fist ? -5.3 : -9 + Math.abs(i-1)*.78;
        const end = x*(open ? 1.8 : 1.16);
        line(c, a.skinShade, 1.98, x,-4, end,y);
        line(c, a.skin, 1.36, x,-4, end,y);
      }
      line(c, a.skin, 2.15, -2,-1, fist ? -1 : -4.7, -4);
      line(c, '#ffedc44a', .8, -1,-2, -.7,-4);
    }
    c.restore();
  }

  // Scalloped silhouette with a second, shorter line of curls in the light.
  function curls(c, hair, x, y, rx, ry) {
    c.beginPath();
    for (let i = 0; i < 20; i++) {
      const t = i * tau/20, u = t+tau/40, v = t+tau/20;
      if (!i) c.moveTo(x+rx, y);
      const r = i%3 === 0 ? 1.21 : 1.13;
      c.quadraticCurveTo(x+rx*r*Math.cos(u), y+ry*r*Math.sin(u), x+rx*Math.cos(v), y+ry*Math.sin(v));
    }
    fill(c, hair);
    stroke(c, '#160e236b', .72);
    for (let i = 0; i < 8; i++) {
      const t = 3.56 + i*.22;
      const u = x + rx*.81*Math.cos(t), v = y + ry*.77*Math.sin(t);
      curve(c,'#fff0d036',.86, u-1,v+1, u-1,v-1, u+1,v-.4);
    }
  }

  function hair(c, a, front) {
    const {hairStyle:cut, hairColor:base} = a;
    const shine = '#fff1db40';
    if (cut === 'Bald') {
      curve(c, shine, 1.6, -6,-6, -4,-9, -1,-9);
      return;
    }
    const h = gradient(c.createLinearGradient(-8,-12,6,7), base,base,darken(base));
    const fade = /Fade|Shaved|Buzz|Waves|hawk|Cornrows/.test(cut);
    const end = front ? -5.5 : fade ? 6 : 8;
    c.save();
    if (fade) c.globalAlpha *= cut === 'Shaved' ? .28 : .74;
    c.beginPath();
    c.moveTo(-9, 1);
    c.bezierCurveTo(-12,-15, 11,-15, 9,1);
    c.lineTo(7.6,front ? -3 : 4);
    c.lineTo(6.5,end);
    c.quadraticCurveTo(0,end+1, -6.5,end);
    c.lineTo(-7.6,front ? -3 : 4);
    c.closePath();
    fill(c, h);
    c.restore();
    if (cut === 'Shaved') return;

    if (/Fro|Curly/.test(cut)) {
      const big = cut === 'Big Fro', short = cut === 'Curly Top';
      const r = big ? 13.8 : short ? 9.7 : 11.5;
      if (front) curls(c,h,0,big ? -10 : -8,r,big ? 8.5 : 6.2);
      else curls(c,h,0,short ? -7 : -5,r,short ? 6.8 : r*.92);
    } else if (/High-Top|Flat-top/.test(cut)) {
      const y = cut === 'Flat-top' ? -13 : -16;
      poly(c,h,-9,-3, -9.8,y+1, -9,y, 9,y, 9.8,y+1, 9,-3);
      line(c,shine,1.2,-8,y+2,-7,y+1,7,y+1);
      poly(c,'#11152c42',5,y+1,9.5,y,9,-3,4,-4);
    } else if (/hawk|Spiky/.test(cut)) {
      const r = cut === 'Mohawk' ? 3.8 : cut === 'Faux-hawk' ? 6.5 : 9.5;
      for (let i = -2; i <= 2; i++) {
        const x = i*r*.4, y = 1 - crown(cut) + Math.abs(i)*1.55;
        poly(c,h,x-r*.46,-4, x*1.35+1,y, x+r*.46,-4);
        line(c,shine,.68,x-1,-6, x*1.35+.6,y+2);
      }
      if (!front && cut === 'Mohawk') poly(c,h,-4,-5, 4,-5, 2.8,8, -2.8,8);
    } else if (/Cornrows|Braids|Locs|Twists|Long|Mullet/.test(cut)) {
      const rows = cut === 'Cornrows', bun = cut === 'Locs Bun';
      const braid = cut === 'Box Braids', wide = /Long|Mullet/.test(cut);
      for (let i = -3; i <= 3; i++) {
        const x = i*2.72, y = -10.7 + i*i*.39;
        const fringe = front && (Math.abs(i) < 3 || rows || bun);
        const bottom = fringe ? -4.9 + Math.cos(i*3) : rows || bun ? 5-i*i*.18
          : (cut === 'Twists' ? 9 : braid || wide ? 16 : 13) + Math.sin(i*8)*1.6;
        const xx = x*(fringe || rows ? .94 : 1.23);
        const w = rows ? 1.85 : braid ? 2.45 : wide ? 5 : 3.35;
        c.beginPath();
        c.moveTo(x*.8, y);
        c.bezierCurveTo(x*1.37, y+3, xx+(wide ? -3 : 1), bottom-3, xx, bottom);
        stroke(c, rows ? a.skinShade : '#110d20', w+.77);
        stroke(c, h, w);
        stroke(c, shine, .63);
        if (braid && !fringe) {
          for (let j = 1; j < bottom; j += 3) line(c, '#1511298c', .87, xx-1,j, xx+1,j-1);
          line(c,a.trim,2.3,xx,bottom-1,xx,bottom);
        }
      }
    } else if (/Waves|Slicked|Part|Curtains|Pompadour|Bowl/.test(cut)) {
      const pomp = cut === 'Pompadour', bowl = cut === 'Bowl Cut';
      const split = cut === 'Curtains' ? 0 : 4;
      if (pomp || bowl || /Part|Curtains/.test(cut)) {
        oval(c,h,0,pomp ? -9 : -7,10,pomp ? 6.7 : front ? 4.1 : 5.85);
        if (!bowl) curve(c,'#120e2377',1.2,split,-11,split-1,-8,split+1,-4);
      }
      for (let i = 0; i < 3; i++) {
        const y = (pomp ? -12 : -8) + i*(front ? 1.3 : 3.5);
        curve(c,shine,.78,-6,y+1,0,y+(cut === '360 Waves' ? 4 : -3),6,y);
      }
    } else if (cut === 'Fade + Line' || cut === 'Low Fade') {
      oval(c,h,0,-7,7.75,4.42);
      if (cut === 'Fade + Line') line(c,a.skin,1, -9,-3, -5,-5, -2,-5);
    }
    if (/Puff|Bun/.test(cut)) {
      if (cut === 'Afro Puff') curls(c,h,0,-13,8,6.4);
      else {
        oval(c,h,0,-13,6.5,5.9);
        curve(c,shine,1.2,-5,-14,-3,-19,3,-16);
        if (cut === 'Locs Bun') curve(c,shine,.85,-4,-11,-4,-16,4,-16);
      }
    }
    curve(c,shine,.88,-7,-6,-6,-8,-3,-9);
  }

  function face(c, a, beardColor) {
    const ink = '#1a101b', beard = a.beard;
    for (const d of sides) {
      c.save();
      c.scale(d,1);
      poly(c,'#4a152023',1,2, 7,1, 6,4, 3,6);
      oval(c,paper,3.7,1,2.32,1.07);
      oval(c,ink,3.42,.93,1,1.17);
      oval(c,'#fff',3.14,.6,.28,.28);
      line(c,ink,.72,1.55,.77, 4,-.14, 6,.63);
      line(c,ink,1.13,1.25,-.8, 4.8,-1.95, 6.3,-1.45);
      if (a.headband >= 4) {
        const mask = a.headband === 5;
        const frame = mask ? '#d7eff9' : edge;
        line(c,frame,1.1,0,.5, 1,.5);
        oval(c,'#8cdcff32',3.95,.85,3.45,2.54);
        oval(c,frame,mask ? 3.55 : 3.95,.85,3.45,2.54,mask ? .7 : 1.15);
        line(c,frame,1,7.35,.74,9,.26);
        line(c,'#f6ffff99',.74,4.7,.76,5.8,-.54);
        if (mask) line(c,frame,.7,0,5,2,4,5,4.7,7,3);
      }
      c.restore();
    }
    line(c,a.skinShade,.87,.24,1.8,-.8,4,1.22,4.22);
    if (beard === 1 || beard === 4 || beard === 5 || beard === 6) {
      c.save();
      if (beard === 1) c.globalAlpha *= .46;
      const full = beard >= 5, drop = beard === 6 ? 4 : 0;
      poly(c,beardColor,-8,1, -6,full ? 4 : 6, -3,full ? 5 : 8, 0,8.6, 3,full ? 5 : 8,
        6,full ? 4 : 6, 8,1, 7,8, 4,11+drop, 0,12+drop, -4,11+drop, -7,8);
      c.restore();
    }
    if (beard === 2 || beard === 3 || beard === 5 || beard === 6) {
      curve(c,beardColor,1.33,-3.6,6.3,0,4.5,3.6,6.3);
    }
    if (beard === 3 || beard === 7) {
      oval(c,beardColor,0,beard === 3 ? 10 : 8.7,beard === 3 ? 3.4 : 1.3,beard === 3 ? 2 : .8);
    }
    curve(c,ink,.87,-2.35,7,0,6.48,2.35,6.8);
  }

  function head(c, a, p, look) {
    c.save();
    c.translate(p.hx,p.hy);
    const turn = p.yaw * (p.front ? 1 : -1);
    for (const d of sides) {
      oval(c,a.skinShade,9*d-turn,1,1.86,3.2);
      oval(c,a.skin,9*d-turn,1,1.64,2.56);
    }
    c.beginPath();
    c.moveTo(-9,0);
    c.bezierCurveTo(-11,-14.7,11,-14.7,9,0);
    c.lineTo(7.3+turn,6.4);
    c.quadraticCurveTo(2+turn*2,15,-6.9+turn,6.7);
    c.closePath();
    fill(c,gradient(c.createLinearGradient(-9,-3,8,3),a.skin,a.skin,a.skinShade));
    stroke(c,'#2c172785',.8);
    curve(c,'#ffefd857',.96,-7.8,-2,-7,-8,-3,-9);
    if (p.front) {
      c.save();
      c.translate(turn*2.5,-.22);
      c.scale(1-Math.abs(turn)*.17,1);
      const bc = index(look?.bc,11);
      face(c,a,bc ? swatch(optional(() => HAIRCOL),bc-1,a.hairColor) : a.hairColor);
      c.restore();
    }
    c.translate(-turn*.75,0);
    hair(c,a,p.front);
    const band = a.headband;
    if (band && band <= 3) {
      const r = /Fro/.test(a.hairStyle) ? (a.hairStyle === 'Fro' ? 11.5 : 13) : 9.5;
      const y = p.front ? -3.3 : -.7, bow = p.front ? -3.3 : 2.7;
      const w = band === 3 ? 1.65 : 3.4;
      curve(c,edge,w+.8,-r,y,0,y+bow,r,y);
      curve(c,a.trim,w,-r,y,0,y+bow,r,y);
      if (band === 1) curve(c,a.jersey,1,-r,y,0,y+bow,r,y);
      if (band === 2) {
        const x = p.front ? -r : -4 + turn*3;
        poly(c,a.trim,x,y, x-5,y+4, x-12,y+13, x-6,y+11, x+1,y+1);
        poly(c,a.trim,x-1,y, x+2,y+3, x-1,y+16, x-4,y+11);
        line(c,'#25163766',.86,x-1,y+3, x-3,y+10);
        oval(c,a.trim,x,y+1,2.8,2.55);
        line(c,'#23182d75',.91,x-1,y, x+.5,y+2);
      }
    } else if (band >= 4 && !p.front) {
      curve(c,edge,2.2,-9,0,0,3,9,0);
      line(c,a.trim,1.1,-3,1.5,3,1.5);
    }
    c.restore();
  }

  function basketball(c, p, spec) {
    if (!p.holding) return;
    c.save();
    c.translate(p.bx,p.by);
    const hot = finite(spec.heat), money = spec.money;
    if (hot >= 3) {
      const r = hot >= 5 ? 24 : 18;
      oval(c, gradient(c.createRadialGradient(0,0,7,0,0,r),'#ffba20cb','#ffa91400'),0,0,r,r);
    }
    oval(c,money ? paper : '#f67422',0,0,9.5,9.5);
    stroke(c,hot >= 5 ? '#fff0a1' : edge,1.18);
    c.clip();
    c.save();
    const spin = finite(spec.t) * (spec.pose === 'dribble' ? tau : 1.1);
    c.rotate(-.38 + spin);
    if (money) {
      poly(c,'#e72d44',-10,-10,10,-10,10,-4,0,-2.6,-10,-4);
      poly(c,'#2052be',-10,10,10,10,10,4,0,2.6,-10,4);
      for (let i = -1; i <= 1; i++) star(c,i*4.5,0,2.1,'#1640a1');
    }
    const seam = money ? '#15234a9c' : '#451c21';
    line(c,seam,.92,-10,0,10,0);
    curve(c,seam,.95,-1,-10,3,0,-1,10);
    for (const d of sides) curve(c,seam,.94,d*9,-7,d*1.7,0,d*9,7);
    c.restore();
    oval(c,gradient(c.createRadialGradient(-4,-5,.5,-3,-4,14),
      '#fff1ba90','#fff1cc00','#2a0623b0'),0,0,10,10);
    oval(c,'#fff8d885',-3.5,-5.6,2.1,.95);
    c.restore();
  }

  function drawHeroAthlete(ctx, x, y, scale, poseSpec, look, opts) {
    const c = ctx, spec = poseSpec || {};
    const a = resolveAppearance(look, opts);
    const p = skeleton(spec, a, (spec.facing ?? opts?.facing) === 'front');
    const s = finite(scale, 1), floorX = finite(x), floorY = finite(y);
    c.save();
    c.translate(floorX,floorY);
    c.scale(s,s);
    c.lineJoin = c.lineCap = 'round';
    const air = unit(p.lift / 24);
    const radius = (p.legs[1].footX - p.legs[0].footX) / 2 + 14;
    c.save();
    c.scale(radius*(1-.28*air),7-air*2);
    c.globalAlpha *= 1 - .35*air;
    oval(c,gradient(c.createRadialGradient(0,0,0,0,0,1),'#100d22b3','#150d2580','#1c132700'),
      0,0,1,1);
    c.restore();
    if (!air) for (const {d,footX,footY,skid} of p.legs) {
      if (footY > -7) oval(c,'#150e256b',footX+3*d,-.1,10,1.67);
      if (skid) {
        line(c,'#fff3c974',1.6,footX,0,footX+d*24*skid,0);
        line(c,'#fff8dd5c',.76,footX+6*d,-2,footX+d*34*skid,-3);
      }
    }
    c.translate(0,-p.lift);

    // A low grip is always in front of the body in world space. From the
    // basket side that puts the grip toward us. From behind, even an explicit
    // ball:true must pass behind legs, shorts, jersey and hair until clear.
    const farGrip = !p.front && !p.high;
    if (farGrip) basketball(c,p,spec);
    legs(c,a,p);
    if (farGrip) for (const j of p.arms) {
      arm(c,a,j,false);
      palm(c,a,j);
    }
    shorts(c,a,p);
    for (const j of p.arms) arm(c,a,j,true);
    uniform(c,a,p,opts?.team);
    head(c,a,p,look);
    if (!farGrip) {
      basketball(c,p,spec);
      for (const j of p.arms) {
        arm(c,a,j,false);
        palm(c,a,j);
      }
    }
    c.restore();
    // The palm pivots at the wrist. Keep the launch origin available even
    // after ball:false hands the draw over to the caller's flight animation.
    const {wx, wy, d, hand, angle} = p.active;
    const palmX = hand === 'snap' ? -3*d : 2.35*Math.sin(angle);
    const palmY = hand === 'snap' ? -2.5 : -2.35*Math.cos(angle);
    return {
      handX: floorX + s*(wx+palmX), handY: floorY + s*(wy+palmY-p.lift),
      ballX: floorX + s*p.bx, ballY: floorY + s*(p.by-p.lift),
      headY: floorY + s*(p.hy-p.lift)
    };
  }

  // Broadcast pass. A 36 px player at scale 1, phase in radians. Use solid
  // silhouettes, a single bend per limb and no gradient or font work per digit.
  const miniRim = '#211628c2';

  // Offset both sides along the segment normals. Keeping the bend in one
  // path also avoids a seam across the elbow when the arm goes horizontal.
  function miniLimb(c, color, x, y, kx, ky, fx, fy, width) {
    const dx = kx-x, dy = ky-y, ux = fx-kx, uy = fy-ky;
    const first = width / (Math.sqrt(dx*dx + dy*dy) || 1);
    const last = width / (Math.sqrt(ux*ux + uy*uy) || 1);
    const ax = dy*first, ay = -dx*first, bx = uy*last, by = -ux*last;
    const mx = (ax+bx)*.48, my = (ay+by)*.48;
    poly(c,color,x+ax,y+ay,kx+mx,ky+my,fx+bx*.58,fy+by*.58,
      fx-bx*.58,fy-by*.58,kx-mx,ky-my,x-ax,y-ay);
    stroke(c,miniRim,.68);
  }

  function miniHair(c, a, x, y) {
    const cut = a.hairStyle, h = a.hairColor;
    if (cut === 'Bald') return;
    if (/Fro|Curly/.test(cut)) {
      const r = cut === 'Big Fro' ? 4.75 : cut === 'Fro' ? 4.1 : 3.45;
      oval(c,h,x,y-1.8,r,r*.77);
    } else if (/Top|Flat-top|Pompadour/.test(cut)) {
      c.fillStyle = h;
      c.fillRect(x-3,y-5,6,4.8);
    } else if (/hawk|Spiky/.test(cut)) {
      poly(c,h,x-3,y,x-1.2,y-5.4,x,y-4,x+1.9,y-5,x+2.8,y);
    } else {
      oval(c,h,x,y-1.76,3.05,1.96);
      if (/Bun|Puff/.test(cut)) oval(c,h,x-.7,y-4,2.4,2);
      else if (/Locs|Twists|Braids|Long|Mullet/.test(cut)) {
        for (const d of sides) line(c,h,1.65,x+d*2.4,y-2,x+d*3.27,y+3.5);
      } else if (cut === 'Cornrows') {
        for (const d of sides) line(c,a.skinShade,.65,x+d*.8,y-3.2,x+d*1.55,y-.6);
      }
    }
  }

  function nameplate(c, label, y, live) {
    const name = String(label).slice(0,18);
    c.font = 'bold 7.5px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const r = Math.ceil(c.measureText(name).width/2);
    line(c,live ? '#ffdc70' : '#121525ed',10.5,-r,y,r,y);
    c.fillStyle = live ? '#251824' : paper;
    c.fillText(name,0,y+.4);
  }

  function drawSidelinePlayer(ctx, x, y, scale, opts) {
    const c = ctx, o = opts || {}, a = resolveAppearance(o.look, o);
    if (!o.jerseyColor && o.teamColor) a.jersey = o.teamColor;
    const s = finite(scale,1), phase = finite(o.phase);
    const wave = Math.sin(phase), hop = Math.max(0,wave);
    const move = o.action || (o.hasBall ? 'dribble' : 'run');
    const defend = move === 'defend', screen = move === 'screen';
    const run = move === 'run' || move === 'dribble';
    const shoot = move === 'shoot', board = move === 'rebound';
    const dir = o.dir < 0 ? -1 : 1;
    const stride = dir * (run ? 7.9 : defend ? 2 : 0) * wave;
    const jump = board ? 7*hop : shoot ? 5*hop : 0;
    const hip = -17-jump + (defend ? 2.3 : run ? 1.3*Math.abs(wave) : 0);
    const shoulder = hip - 11, lean = run ? 2.1*dir : defend ? wave*2 : 0;
    const wide = defend ? 8 : screen ? 5.6 : run ? 1.8 : 3.5;
    const chest = 5.36*a.buildScale, hy = shoulder-4.33;
    const gold = '#ffda58';
    c.save();
    c.translate(x,y);
    c.scale(s,s);
    c.lineCap = c.lineJoin = 'round';
    if (o.teamColor) {
      c.save();
      c.globalAlpha *= .3;
      oval(c,o.teamColor,0,0,11,3.7);
      c.restore();
    }
    oval(c,'#120e2185',0,0,9.8-jump*.42,2.5);
    if (o.isScorer || o.isAssister) {
      const r = 13.7+1.8*wave;
      oval(c,o.isScorer ? '#fff2ad' : '#84faff',0,0,r,r*.35,1.37);
    }
    if (o.hasBall) {
      oval(c,'#ffb01857',0,0,10.7,3.46,3.3);
      oval(c,gold,0,0,10.7,3.46,1.2);
    }
    let bx = lean+dir*8.7, by = hip-2;
    if (shoot || board) {
      bx = lean+dir*1.6;
      by = hy-3.75-crown(a.hairStyle)*.28-1.6*hop;
    } else if (move === 'dribble') {
      const beat = phase / Math.PI;
      by = lerp(hip-1.25,-2.95,fall(beat-Math.floor(beat)));
    }

    for (const d of sides) {
      const swing = run ? Math.max(0,d*Math.cos(phase)) : 0;
      const fx = d*(wide+stride), fy = -1.8-jump-swing*5;
      const kx = (fx+d*3)*.52 + (run ? dir*(1.3+4*swing) : d*1.4), ky = (hip+fy)*.5-1.4*swing;
      miniLimb(c,d === dir ? a.skin : a.skinShade,d*2,hip+2,kx,ky,fx,fy,1.95);
      line(c,paper,2.35,lerp(fx,kx,.38),lerp(fy,ky,.38),fx,fy);
      line(c,edge,2.35,fx-.6*dir,fy+.36,fx+dir*2.5,fy+.6);

      let ex = lean + d*7.65 - d*stride*.21, ey = shoulder+5;
      let wx = lean + d*7.5 - d*stride*.46, wy = shoulder+7 + d*wave*3;
      if (board || shoot) {
        ex = lean+d*(board ? 7 : 5.8);
        ey = shoulder-2-2*hop;
        wx = bx+d*3;
        wy = by+1+(1-hop)*(board ? -1 : 1.5);
      } else if (screen) {
        wx = lean + d*1.6;
        wy = shoulder + 6 + d*wave;
      } else if (defend) {
        ex = lean + d*8;
        ey = shoulder+2;
        wx = lean+d*12;
        wy = shoulder-2+d*wave*3;
      } else if (d === dir && o.hasBall) {
        ex = lean + d*7;
        wx = bx;
        wy = hip-(move === 'dribble' ? 1+3.2*Math.abs(Math.cos(phase)) : 4);
      }
      const ax = lean + d*(chest-.7);
      miniLimb(c,a.skin,ax,shoulder,ex,ey,wx,wy,1.62);
      if (a.arms === 2 || d === dir && (a.arms === 1 || a.arms === 5))
        line(c,'#22273a',2.38,lerp(ax,ex,.4),lerp(shoulder,ey,.4),ex,ey,wx,wy);
    }

    poly(c,a.jersey,-4.6,hip-1,4.6,hip-1,5.7,hip+5,.7,hip+5,0,hip+3,-.7,hip+5,-5.7,hip+5);
    fill(c,'#19163054');
    stroke(c,miniRim,.58);
    c.beginPath();
    c.moveTo(-5.25,hip+4.5);
    c.lineTo(-1.2,hip+4.5);
    c.moveTo(5.25,hip+4.5);
    c.lineTo(1.2,hip+4.5);
    stroke(c,a.trim,.94);
    poly(c,a.jersey,lean-chest,shoulder-1,lean+chest,shoulder-1,4.85,hip,-4.85,hip);
    stroke(c,miniRim,.69);
    line(c,a.trim,1,lean-2.4,shoulder-1, lean,shoulder+.44, lean+2.4,shoulder-1);
    number(c,a,lean*.53,shoulder+2.25,.53,true);
    oval(c,a.skin,lean,hy,3.04,3.63);
    stroke(c,miniRim,.72);
    miniHair(c,a,lean,hy);
    if (a.headband > 0 && a.headband < 4) {
      line(c,a.trim,1.2,lean-3,hy-.92,lean+3,hy-.92);
      if (a.headband === 2) line(c,a.trim,1.12,lean-dir*3,hy-1,lean-dir*5,hy+2);
    }
    if (o.hasBall) {
      oval(c,'#ff892e',bx,by,2.82,2.82);
      stroke(c,'#4a2125',.72);
      curve(c,'#783020',.65,bx-2.6,by-1,bx,by+1,bx+2.6,by);
      curve(c,'#783020',.7,bx,by-2.7,bx+2,by,bx-.4,by+2.7);
    }
    c.restore();
    if (o.label) {
      c.save();
      c.translate(x,y);
      c.lineCap = 'round';
      nameplate(c,o.label,Math.ceil(6*s+6),o.hasBall);
      c.restore();
    }
  }

  return { resolveAppearance, drawHeroAthlete, drawSidelinePlayer };
})();
