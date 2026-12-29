// Home Hub · studio ident and inline key art. No gameplay state or random draws.
const HomeArt = (() => {
  const UNLEASHED_BG = '#1C1E22';
  const UNLEASHED_LOGO_URI = 'data:image/png;base64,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';
  const HOLD_MS = 1350, FADE_MS = 320;
  let activeSplash = null;

  function splashLogoSize(vw, vh) {
    const size = Math.min(vw * 0.84, vh * 0.68);
    // Also usable by a standalone launch screen before the game helpers load.
    const px = typeof clamp === 'function' ? clamp(size, 260, 920) : Math.max(260, Math.min(size, 920));
    return +px.toFixed(12);
  }

  function splashStyles(doc) {
    if (doc.getElementById('ug-splash-style')) return;
    const sheet = doc.createElement('style');
    sheet.id = 'ug-splash-style';
    sheet.textContent = `
      @keyframes ug-splash-in { from { transform:scale(0.96) } to { transform:scale(1.0) } }
      .ug-splash.ug-splash-out { opacity:0 }
      @media (prefers-reduced-motion:no-preference) {
        .ug-splash:not(.ug-splash-still) { transition:opacity ${FADE_MS}ms ease-out }
        .ug-splash:not(.ug-splash-still) .ug-splash-logo {
          animation:ug-splash-in 550ms cubic-bezier(0.22, 1, 0.36, 1) both
        }
      }`;
    doc.head.appendChild(sheet);
  }

  function renderUnleashedSplash(opts = {}, doc = globalThis.document) {
    if (doc?.head) splashStyles(doc);
    const still = opts.reducedMotion ? ' ug-splash-still' : '';
    return `<div id="ugSplash" class="ug-splash${still}" style="position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;place-items:center;overflow:hidden;background:${UNLEASHED_BG};touch-action:none;user-select:none">
      <img class="ug-splash-logo" src="${UNLEASHED_LOGO_URI}" alt="Unleashed Gaming" draggable="false" style="display:block;width: clamp(260px, min(84vw, 68vh), 920px); aspect-ratio: 1;max-width:none;height:auto" />
    </div>`;
  }

  function playUnleashedSplash(containerEl, onDone, opts = {}) {
    const doc = containerEl.ownerDocument;
    const keys = doc.defaultView || doc;
    const capture = { capture: true };
    activeSplash?.destroy();
    containerEl.insertAdjacentHTML('beforeend', renderUnleashedSplash(opts, doc));
    const splash = containerEl.lastElementChild;
    let ended = false, fadeTimer;
    function finish(notify) {
      if (ended) return;
      ended = true;
      clearTimeout(holdTimer);
      clearTimeout(fadeTimer);
      splash.removeEventListener('click', skipInput);
      splash.removeEventListener('touchstart', skipInput);
      keys.removeEventListener('keydown', skipInput, capture);
      splash.remove();
      activeSplash = null;
      if (notify && typeof onDone === 'function') onDone();
    }
    function skipInput(event) {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
      finish(true);
    }
    splash.addEventListener('click', skipInput);
    splash.addEventListener('touchstart', skipInput, { passive: false });
    keys.addEventListener('keydown', skipInput, capture);
    // The zoom is part of the hold. Input stays live throughout the fade.
    const holdTimer = setTimeout(() => {
      if (opts.reducedMotion || keys.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        finish(true);
        return;
      }
      splash.classList.add('ug-splash-out');
      fadeTimer = setTimeout(() => finish(true), FADE_MS);
    }, HOLD_MS);
    // Teardown (including replacement) cancels a stale navigation callback.
    activeSplash = { skip: () => finish(true), destroy: () => finish(false) };
    return activeSplash;
  }

  // All definitions, including those shared between cards, belong to one SVG.
  let inst = 0;
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const color = (value, fallback) => typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value) ? value : fallback;
  const num = n => +n.toFixed(2);
  const path = (d, fill, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
  const line = (d, stroke, width = 1, opacity = 1) =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`;
  const oval = (x, y, rx, ry, fill, opacity = 1) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"/>`;
  const at = (x, y, art, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
  const glint = (x, y, size) => at(x, y, path('M0 -1 Q.06 -.08 .76 0 Q.06 .08 0 1 Q-.06 .08 -.76 0 Q-.06 -.08 0 -1Z', '#fffce4'), size);
  const vertical = 'x2="0" y2="1"', diagonal = 'x2=".75" y2="1"';

  function paints(prefix = `ha${++inst}-`) {
    const defs = [];
    function define(type, attrs, body) {
      const id = prefix + defs.length;
      defs.push(`<${type} id="${id}" ${attrs}>${body}</${type}>`);
      return `url(#${id})`;
    }
    function stops(colors) {
      return colors.map((stop, i) => {
        const [offset, shade, alpha = 1] = Array.isArray(stop) ? stop : [num(i / (colors.length - 1)), stop];
        return `<stop offset="${offset}" stop-color="${shade}" stop-opacity="${alpha}"/>`;
      }).join('');
    }
    const linear = (colors, dir = '') => define('linearGradient', dir, stops(colors));
    const radial = (colors, pos = '') => define('radialGradient', pos, stops(colors));
    const glow = shade => radial([[0, shade], [1, shade, 0]]);
    const clip = d => define('clipPath', '', `<path d="${d}"/>`);
    const pattern = (w, h, art) => define('pattern', `patternUnits="userSpaceOnUse" width="${w}" height="${h}"`, art);
    function svg(w, h, body, attrs = 'aria-hidden="true"') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" style="display:block" focusable="false" ${attrs}>
        <defs>${defs.join('')}</defs>${body}</svg>`;
    }
    return { prefix, linear, radial, glow, clip, pattern, svg };
  }

  // Two rows of lamps in a narrow metal housing, with a soft spill outside it.
  function lightBank(x, y, angle, scale, spill) {
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
      <rect x="-40" y="-8" width="80" height="16" rx="2" fill="#0d101a" stroke="#6a6570"/>
      ${oval(0, 0, 75, 34, spill, .65)}
      ${repeat(10, i => `<path d="M${i * 8 - 39} -5h6v4h-6z m0 7h6v4h-6z" fill="#fff9dd"/>`)}
      ${oval(0, 1, 52, 10, spill, .8)}
    </g>`;
  }

  // Fixed placement keeps the crowd, dust and foil highlights stable on redraw.
  function specks(n, width, height, fill, radius) {
    return repeat(n, i => {
      const x = (i * 73 + 19) % width, y = (i * i * 7 + i * 11 + 3) % height;
      const r = num(radius * (.3 + (i * 13 % 17) / 24));
      return oval(x, y, r, r, fill, num(.18 + (i * 7 % 11) / 15));
    });
  }

  function homeHeroBackdropSVG(opts = {}) {
    const { prefix, linear, glow, pattern, svg } = paints();
    const accent = color(opts.accent, '#ff8831'), night = color(opts.dark, '#0b1121');
    const sky = linear(['#03050c', night, '#233049', '#070b14'], vertical);
    const amber = glow('#ffaa33'), white = glow('#fff6cf'), team = glow(accent);
    const crowd = pattern(139, 37, specks(59, 139, 37, '#b5c7de', 1.45) + specks(19, 139, 37, '#ffd687', 1));
    const ribbon = linear(['#281518', '#683816', '#2c1a19', '#603415', '#21111a']);
    const leds = pattern(3, 3, oval(1.4, 1.4, .85, .85, '#ffae48', .6));
    const vignette = linear([[0, '#040612', .84], [.28, night, .04], [.72, night, .04], [1, '#040612', .84]]);
    const lamps = lightBank(121, 28, 17, 1, white) + lightBank(253, 51, 7, .54, white);
    const mirror = art => art + `<g transform="translate(720 0) scale(-1 1)">${art}</g>`;

    const bowl = `
      <rect width="720" height="260" fill="${sky}"/>
      ${oval(360, 162, 342, 179, team, .37)}
      ${path('M0 0 Q360 136 720 0V-1H0Z', '#03050a', .76)}
      ${mirror(repeat(7, i => line(`M${70 + i * 46} 0L${164 + i * 32} 60`, '#303649', 2, .52)))}
      ${line('M0 -8Q360 128 720 -8M0 3Q360 139 720 3', '#727d90', 1.2, .31)}
      ${path('M0 31Q360 164 720 31V185H0Z', '#080d19')}
      ${path('M0 36Q360 168 720 36V167H0Z', crowd, .44)}
      ${repeat(3, i => {
        const y = 51 + i * 37, mid = 179 - i * 22;
        const edge = `M-10 ${y}Q360 ${mid} 730 ${y}`;
        return line(edge, '#060814', 12) + line(edge, '#9fb6ce', 1.4, .32) +
          line(`M-10 ${y + 4}Q360 ${mid + 4} 730 ${y + 4}`, accent, 1, .66);
      })}
      ${mirror(repeat(7, i => line(`M${i * 45} ${31 + i * 10}l${i * 6 - 41} 120`, '#050913', 7, .8)))}
      ${at(0, 88, specks(87, 719, 67, '#ffd978', 2.25))}
      ${at(0, 99, specks(43, 717, 53, '#cee6ff', 2.5))}
      ${oval(360, 161, 376, 56, team, .33)}
      <rect y="154" width="720" height="29" fill="#090b12"/>
      <rect y="156" width="720" height="16" fill="${ribbon}"/>
      <rect y="156" width="720" height="16" fill="${leds}" opacity=".47"/>
      ${line('M0 156H720M0 172H720M0 181H720', '#ffc45a', 1, .8)}
      ${[164, 556].map(x => `<text x="${x}" y="167.5" text-anchor="middle" fill="#ffe6a8" font-family="Arial,sans-serif" font-weight="900" font-size="10" letter-spacing="1.18">BUILD A GOAT · CAREER MODE</text>`).join('')}
      ${mirror(repeat(5, i => line(`M${280 + 8 * i} 159l5 5-5 5`, '#ffbf4f', 3, .86 - i * .14)))}
      ${oval(360, 182, 314, 22, amber, .85)}`;

    // Converging shafts feather out at the court. Keep the middle open for the live build.
    function beam(shade) {
      const mist = linear([[0, shade, .94], [.6, shade, .45], [1, shade, 0]], diagonal);
      return repeat(6, i => path(`M96 23L143 28L${679 - i * 36} 204H${234 + i * 36}Z`, mist, .17)) +
        path('M124 27L405 191H367ZM139 32L565 189H546ZM242 50L367 192H274Z', mist, .19);
    }
    const lights = beam('#ffaa33') + `<g transform="translate(720 0) scale(-1 1)">${beam('#ffd978')}</g>` +
      mirror(oval(121, 30, 129, 68, amber, .72) + lamps + glint(135, 31, 13)) +
      oval(360, 159, 212, 117, amber, .36) + oval(360, 181, 162, 88, white, .33);

    // Project long strips of maple into the same vanishing point as the lane.
    const maple = linear(['#62301c', '#bd763a', '#64311c', '#1b1116'], vertical);
    const sheen = linear([[0, '#ffb74e', 0], [.32, '#fff2aa', .35], [.5, '#ffce7b', .1], [.68, '#fff2aa', .35], [1, '#ffb74e', 0]]);
    const boards = repeat(34, i => {
      const x = (i - 17) * 23, y = 4 + i * 31 % 75, k = (y + 36) / 115;
      return path(`M${x} 79l${num(-x * 79 / 115)} -79h7.2L${x + 23} 79Z`, i % 3 ? '#ffbb72' : '#320e08', num(.04 + i * 7 % 5 * .03)) +
        line(`M${x} 79L${num(x * 36 / 115)} 0M${num(x * k)} ${y}h${num(23 * k)}`, '#381712', .65, .52);
    });
    const arc = 'M79 182L64 191C44 220 168 247 360 247S676 220 656 191L641 182';
    const lane = 'M290 182L238 213H482L430 182Z';
    const floor = `
      <rect y="182" width="720" height="78" fill="${maple}"/>
      ${at(360, 182, boards)}
      ${path(lane, accent, .3)}
      ${line(lane, '#fff1c1', 1.2, .81)}
      <ellipse cx="360" cy="213" rx="83" ry="12" fill="none" stroke="#ffecb9" stroke-width="1.3" opacity=".73"/>
      ${mirror(line('M263 194h7M255 199h7M247 204h7M240 209h7', '#ffe3a9', 1.35))}
      ${line(arc, '#ffac42', 6, .27)}
      ${line(arc, '#fff3cc', 2.2, .91)}
      ${oval(360, 189, 310, 41, white, .49)}
      ${path('M0 182H720V260H0Z', sheen)}
      ${mirror(path('M213 182H276L218 260H97Z', white, .47))}
      ${repeat(18, i => line(`M${i * 103 % 594} ${184 + i * 17 % 75}h${i * 37 % 159 + 23}`, '#fff6c9', .7, .17))}
      ${oval(360, 238, 221, 24, glow('#180f15'), .77)}`;

    const dust = `<style>@media (prefers-reduced-motion:no-preference) {
      @keyframes ${prefix}drift { to { transform:translateY(-9px); opacity:.25 } }
      .${prefix}dust { animation:${prefix}drift 5s ease-in-out infinite alternate }
    }</style><g class="${prefix}dust">${at(89, 14, specks(57, 541, 157, '#fff3c2', 1.4))}</g>`;
    return svg(720, 260, bowl + lights + floor + dust +
      `<rect width="720" height="260" fill="${vignette}"/>` +
      (opts.dark === true ? '<rect width="720" height="260" fill="#040711" opacity=".24"/>' : ''),
      'aria-hidden="true" height="100%" preserveAspectRatio="xMidYMid slice"');
  }

  // A lineup and its opponent can share the page, each with its own court.
  let lineupInst = 0;
  function courtLineupBackdropSVG(opts = {}) {
    const { linear, radial, glow, pattern, svg } = paints(`clb-${++lineupInst}-`);
    const frame = color(opts.dark, '#060810'), gold = '#ffe09e';
    const amber = glow('#ffad45'), ivory = glow('#fff2c4');
    const mirror = art => art + `<g transform="translate(360 0) scale(-1 1)">${art}</g>`;
    const court = 'M0 0H360V440H0Z';

    // Offset the end grain on adjacent boards. A fine highlight catches the lacquer at each seam.
    const walnut = linear(['#2d1a0e', '#442713', '#382011', '#4a2b16', '#3c2212', '#2d1a0e']);
    const boards = pattern(120, 232, [23, 75, 41, 12, 86, 32, 64, 10, 53, 98].map((y, i) => {
      const x = i * 12, end = y + 93 + i * 17 % 40;
      const joints = `M${x} 0V232M${x} ${y}h12M${x} ${end}h12`;
      return path(`M${x} ${y}h12V${end}h-12Z`, i % 3 ? '#bc7030' : '#180904', i % 3 ? .095 : .27) +
        at(.7, .8, line(joints, '#ffd494', .65, .13)) + line(joints, '#130908', 1, .66);
    }).join(''));
    const grain = pattern(36, 142,
      line('M3 0Q1 44 4 78T3 142M9 24Q6 64 9 128M14 0Q17 89 14 142M21 17Q17 48 22 91M26 0Q30 53 26 142M33 32L32 127', '#160a04', .75, .29) +
      line('M5 8Q3 30 6 88M10 83L10 128M18 41Q16 97 19 139M31 0Q29 114 31 142', '#ffbf78', .7, .09));
    const floor = `
      ${path(court, walnut)}
      ${path(court, boards)}
      ${path(court, grain)}
      ${oval(180, 175, 185, 280, amber, .26)}
      ${oval(180, 258, 164, 49, ivory, .085)}`;

    const key = 'M114 26V196H246V26';
    const enamel = linear(['#070c18', '#1c2a40', '#101a2c', '#080f1c', '#19253a'], diagonal);
    const brush = pattern(19, 5, line('M0 1H14M7 4H19', '#c6deff', .55, .052) +
      line('M3 2H19', '#040713', .7, .28));
    const circle = 'M126 196A54 54 0 0 1 234 196';
    const lane = `
      ${path(key, enamel)}
      ${path(key, brush)}
      ${oval(180, 33, 63, 112, ivory, .1)}
      <g opacity=".12">
        ${star(180, 100, 1.55, gold)}
        ${mirror(path('M137 98H155L161 103H142ZM145 106H164L163 110H149Z', gold))}
        <text x="180" y="132" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="10" letter-spacing="2" fill="${gold}">GOAT</text>
      </g>
      ${line(key, '#ffad48', 5, .1)}
      ${line(key, gold, 1.6, .73)}
      ${mirror(line('M105 79H114M108 103H114M108 127H114M108 151H114', gold, 1.5, .67))}
      ${line('M146 26V34A34 34 0 0 0 214 34V26', gold, 1.4, .56)}
      ${line(circle, '#ffb64c', 5, .13)}
      ${line(circle, gold, 1.55, .73)}
      <path d="M126 196A54 54 0 0 0 234 196" fill="none" stroke="${gold}" stroke-width="1.55" stroke-opacity=".65" stroke-dasharray="8 5.48"/>`;

    // The arc meets both corners vertically and dips to y=295 between the guards.
    const arc = 'M24 26V135C24 238 88 295 180 295S336 238 336 135V26';
    const markings = `
      ${line(arc, '#ff870e', 12, .045)}
      ${line(arc, '#ff9d27', 7, .09)}
      <path d="${arc}" fill="none" stroke="#ffb240" stroke-width="4" stroke-opacity=".22"/>
      <path d="${arc}" fill="none" stroke="${gold}" stroke-width="1.8" stroke-opacity=".62"/>
      ${line('M126 440A54 54 0 0 1 234 440', gold, 1.6, .44)}
      ${path('M0 0H360V26H0Z', linear(['#05060b', '#151923', '#080b12'], vertical))}
      ${line('M0 26H360', '#ffae40', 5, .14)}
      ${line('M0 26H360', gold, 1.8, .84)}`;

    const beam = linear([[0, '#fff6c7'], [.42, '#ffcd81', .45], [1, '#ffb455', 0]], vertical);
    const spill = repeat(5, i => path(`M${i * 6 - 12} 0H${40 - i * 6}L${226 - i * 16} 236H${61 + i * 16}Z`, beam, .03));
    const shade = radial([[.46, frame, 0], [.78, frame, .14], [1, frame, .58]], 'r=".63"');
    const edges = [[0, frame, .86], [.105, frame, 0], [.895, frame, 0], [1, frame, .86]];
    const lights = `
      ${mirror(spill + oval(48, 27, 84, 100, ivory, .17) + oval(59, 26, 54, 8, ivory, .45) +
        oval(54, 241, 43, 40, amber, .15))}
      ${path(court, shade)}
      ${path(court, linear(edges))}
      ${path(court, linear(edges, vertical))}`;

    const steel = linear(['#41485b', '#d2e2f1', '#465064', '#101521', '#7e8ea2', '#e2e7e8', '#38435a']);
    const glass = linear(['#23334c', '#8caec1', '#25354c', '#101c31'], vertical);
    const board = 'M144 14H216V26H144Z';
    const rim = linear(['#ffcc68', '#ff7c20', '#b63208', '#ff6b11'], vertical);
    const basket = `
      ${oval(180, 39, 16, 12, glow('#000108'), .96)}
      ${path('M169 8H191L187 18H173Z', steel)}
      ${path('M172 9H188L185 16H175Z', '#131b2a')}
      ${line('M165 15L175 10H185L195 15', steel, 2)}
      ${path(board, glass, .68)}
      ${path('M146 15H168L158 25H146ZM199 15H205L195 25H189Z', '#effaff', .16)}
      ${line(board, steel, 1.4)}
      ${line('M145 14H215M168 25V18H192V25', '#e1f5ff', 1, .77)}
      ${path('M174 21H186L184 28H176Z', steel)}
      ${oval(180, 33, 24, 22, glow('#ff6509'), .46)}
      <circle cx="180" cy="34" r="9" fill="none" stroke="#ff5409" stroke-width="5" stroke-opacity=".31"/>
      <circle cx="180" cy="34" r="9" fill="none" stroke="${rim}" stroke-width="2.6"/>
      ${line('M171 34A9 9 0 0 1 184 26M174 39A8 8 0 0 0 186 39', '#ffe398', 1, .87)}
      ${oval(174, 27, 9, 7, ivory, .48)}${glint(174, 27, 3.8)}`;
    return svg(360, 440, floor + lane + markings + lights + basket,
      'aria-hidden="true" height="100%" preserveAspectRatio="xMidYMid slice"');
  }

  // Same tier order and accent tones as the full trading cards.
  const tones = ['#dfba85', '#c6d7eb', '#77aaff', '#52efa8', '#c097ff',
    '#b6dcff', '#cb96ff', '#ffc345', '#84e9ff', '#ffce66'];

  function cardTone(card, fallback) {
    if (!card) return fallback;
    const tier = Math.max(0, Math.min(9, card.parallel | 0));
    const team = card.peak?.team || card.team;
    if ((tier === 3 || tier === 6) && team && typeof teamPaletteOf === 'function') {
      return color(teamPaletteOf(team).glow, tones[tier]);
    }
    return tones[tier];
  }

  function star(x, y, scale, gold) {
    return at(x, y,
      path('M0 -15L4 -5L15 -4L7 3L9 14L0 8L-9 14L-7 3L-15 -4L-4 -5Z', gold) +
      path('M0 0V-15L-4 -5ZM0 0L15 -4L7 3ZM0 0L-9 14L0 8Z', '#fffad2', .82) +
      path('M0 0L9 14L7 3ZM0 0L-15 -4L-4 -5Z', '#995212', .7), scale);
  }

  function crown(gold, edge, halo) {
    return at(230, 20,
      oval(0, 0, 62, 36, halo, .9) +
      line('M-21 10L-27 -10L-10 -3L0 -16L10 -3L27 -10L21 10L0 14Z', '#6a3607', 4) +
      path('M-21 10L-27 -10L-10 -3L0 -16L10 -3L27 -10L21 10L0 14Z', gold) +
      path('M-27 -10L-10 -3L-14 5ZM27 -10L10 -3L14 5ZM0 -16L10 -3L0 6Z', '#ad5704') +
      path('M0 -16L-10 -3L0 6ZM-27 -10L-20 7L-14 5ZM27 -10L14 5L20 7Z', '#fff8ae') +
      line('M-26 -9L-10 -2L0 -15L10 -2L26 -9', '#fffccc', 1.4) +
      path('M-22 6Q0 1 22 6L20 12Q0 8 -20 12Z', edge) +
      line('M-21 7Q0 2 21 7M-19 12Q0 8 19 12', '#fff9aa', 1.3) +
      path('M0 -8L4 -2L0 3L-4 -2Z', '#ff8427') + path('M0 -8V3L-4 -2Z', '#b53b15') +
      [-27, 0, 27].map(x => oval(x, x ? -10 : -16, 2.7, 2.7, gold)).join('') + glint(-26, -10, 9));
  }

  function lockMedallion(count, linear, glow, steel, brush) {
    const chrome = linear(['#394359', '#f3fafc', '#8b99af', '#ffffff', '#626f84']);
    const enamel = linear(['#43516a', '#121a29', '#060914'], vertical);
    const shackle = 'M-12 -4V-13A12 12 0 0 1 12 -13V-4';
    const plate = 'M-18 -9L-15 -12H15L18 -9V8L15 11H-15L-18 8Z';
    return at(230, 107, oval(0, 4, 56, 42, glow('#000000')) +
      oval(0, 2, 37, 37, '#050711') + oval(0, 0, 36, 36, steel) +
      oval(0, 0, 35, 35, brush) + oval(0, 0, 32, 32, '#070c19') +
      oval(0, 0, 30.8, 30.8, enamel) +
      line('M-29 -7A30 30 0 0 1 29 -7M-26 15A30 30 0 0 0 26 15', '#91a7c9', .8) +
      line(shackle, '#070b14', 9) + line(shackle, chrome, 6) +
      line('M-13 -12A13 13 0 0 1 9 -22', '#fff', 1.4) +
      line(plate, '#040710', 4) + path(plate, steel) +
      path('M-15 -9H15V7H-15Z', chrome, .68) + path(plate, brush) +
      line('M-16 -9L-14 -11H14L16 -9', '#fff', 1.4) +
      line('M-16 8H16', '#424b62', 1.5) +
      `<path d="M-2 0a4 4 0 1 1 4 0l1.5 6h-7Z" fill="#090f1b" stroke="#eef7ff" stroke-width=".85"/>
       <text x="0" y="25" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="13" fill="#f3f8ff">${count} / 5</text>` +
      glint(-23, -25, 7));
  }

  function homeRankedCardsArt(count, unlocked, cards) {
    const open = unlocked === true || count >= 5;
    const filled = open ? 5 : Math.max(0, Math.floor(+count) || 0);
    const { linear, glow, pattern, clip, svg } = paints();
    const gold = linear(['#99510f', '#ffdf78', '#fffbd3', '#e79216', '#814010', '#ffe979', '#fff6b7', '#bf6b0d'], diagonal);
    const edge = linear(['#ffde78', '#9e4707', '#fff8a3', '#ffbd31', '#ffef8e', '#924606', '#ffda56']);
    const steel = linear(['#566687', '#d7e3f1', '#69768e', '#f7feff', '#718398', '#37435b', '#ccd6e4'], diagonal);
    const foil = open && linear(['#ffb432', '#fff3a5', '#8aeeff', '#c47aff', '#ff94a4', '#ffe565', '#80ffeb', '#7b9aff', '#fffbc9'], diagonal);
    const slate = linear(['#37445c', '#171e2c', '#0c101c', '#283347'], diagonal);
    const stock = linear(['#8b4e12', '#2f1b12', '#110f19', '#52300f', '#100f19'], diagonal);
    const jersey = linear(['#ffdc67', '#fff4b3', '#e79622', '#74310b', '#ffd557'], diagonal);
    const halo = glow('#ffb127'), shade = glow('#070911');
    const flash = linear([[0, '#fff', 0], [.43, '#fff', 0], [.44, '#fff', .16], [.54, '#fff', .03], [.56, '#fff', .17], [.58, '#fff', 0], [1, '#fff', 0]], diagonal);
    const brush = pattern(9, 7, line('M0 1H9M2 4H8', '#fff', .6, .32) + line('M0 3H6M3 6H9', '#15101a', .6, .32));
    const cut = 'M-45 -49L-37 -57H37L45 -49V49L37 57H-37L-45 49Z';
    const face = 'M-39 -46L-34 -51H34L39 -46V46L34 51H-34L-39 46Z';
    const inner = clip(face);
    const seal = oval(0, -34, 13, 13, '#40200b') + oval(0, -35, 12.5, 12.5, gold) +
      oval(0, -35, 10.3, 10.3, '#007357') + oval(0, -38, 8, 6, glow('#14df95'), .84) +
      `<path d="M-5.5 -35l3.7 4L6 -39" stroke="#f1fff7" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    const vest = 'M-12 -15L-21 -11Q-18 2 -28 7L-23 39L0 45L23 39L28 7Q18 2 21 -11L12 -15Q0 5 -12 -15Z';
    const silhouette = 'M-29 44V28Q-29 21 -10 16L-9 10Q-14 5 -14 -4C-16 -27 16 -27 14 -4Q14 5 9 10L10 16Q29 21 29 28V44L0 49Z';

    function emptyCard() {
      return path(cut, steel, .48) + line(face, '#131d30', 3.5) + path(face, slate) +
        `<path d="${face}" fill="none" stroke="#9daac1" stroke-width="1.25" stroke-dasharray="4 3"/>
        <path d="${silhouette}" fill="#0c1220" stroke="#657694" stroke-width="1.5"/>
        <text x="0" y="-26" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="25" fill="#b6c3d9">?</text>` +
        line('M-13 18Q0 32 13 18M-19 26V43M19 26V43', '#46556e', 1.6) + path(cut, flash, .45);
    }

    function litCard(i) {
      const tint = cardTone(cards?.[i], open ? ['#4dbfff', '#d874ff', '#ffba29', '#ff896a', '#52eddb'][i] : '#ffae38');
      const faceLight = glow(tint);
      const crest = open ? star(0, -34, .65, edge) : seal;
      return path(cut, gold) + path(cut, brush) +
        line(cut, '#fff09d', 1.4) + path(face, stock) + line(face, '#6c340d', 3) +
        line(face, foil || tint, open ? 4 : 1.8) +
        `<g clip-path="${inner}">
          ${oval(0, -5, 59, 72, faceLight, open ? .98 : .58)}
          ${path('M-44 -46L0 24L-45 -21ZM44 -46L0 24L46 -21ZM-40 19L0 40L40 19L0 51Z', foil || gold, .48)}
          ${line('M-38 -47L0 19L38 -47M-39 -4L0 29L39 -4M-39 26L0 48L39 26', tint, 3)}
          ${line('M-39 -22L0 23L39 -22M-39 14L0 41L39 14', gold, 1.8)}
          ${path(vest, jersey)}
          ${line(vest, '#ffeb9a', 1.8)}
          ${path('M-28 8L-16 34L-22 40ZM28 8L16 34L22 40Z', '#693313', .72)}
          ${line('M-14 -12Q0 10 14 -12M-20 -8Q-16 5 -25 8M20 -8Q16 5 25 8', '#52240c', 2)}
          ${oval(0, 16, 17.5, 17.5, '#25131a')}
          ${star(0, 15, 1, gold)}
          ${path(face, flash)}
        </g>` +
        line('M-42 -28V-48L-36 -54H-15M42 28V48L36 54H15', '#fff9d3', 1.5) +
        line('M-42 35V12M42 -35V-12', tint, 2.8) +
        (open && i === 2 ? '' : crest) +
        glint(i < 2 ? -33 : 33, -50, 6) + (open ? glint(i < 2 ? -31 : 31, 30, 9) : '');
    }

    function card(i) {
      const offset = i - 2, x = 230 + offset * 73, y = 68 + Math.abs(offset) * 6;
      const lit = i < filled;
      return `<g transform="translate(${x} ${y}) rotate(${offset * 6})" data-filled="${lit}">
        ${at(0, 2, line(cut, '#060914', 5) + path(cut, lit ? '#73390a' : '#091021'))}
        ${path(cut, '#101526')}
        ${lit ? litCard(i) : emptyCard()}
      </g>`;
    }

    const aura = open ? oval(230, 85, 228, 86, halo, .84) +
      path('M6 0H73L222 128ZM454 0H387L238 128Z', halo, .68) + specks(57, 457, 139, '#ffda61', 2) : '';
    const fan = [0, 4, 1, 3, 2].map(card).join('');
    const badge = open ? crown(gold, edge, halo) : lockMedallion(filled, linear, glow, steel, brush);
    const label = open ? 'Ranked Starting 5 unlocked' : `Ranked Starting 5 locked, ${filled} of 5 GOAT builds retired`;
    return svg(460, 148, aura + oval(230, 130, 230, 19, shade) + fan + badge, `role="img" aria-label="${label}"`);
  }

  function arcadeFloor({ linear, glow, clip }, accent) {
    // Court coordinates are square before projection. The origin is below the hoop.
    const wood = linear(['#7e3a1d', '#f9b553', '#965124', '#d68a39', '#4b2021'], diagonal);
    const lacquer = linear([[0, '#ffcc6c', .1], [.23, '#fff3af', .58], [.4, '#ffb623', .1], [1, '#4d1913', .52]]);
    const amber = glow('#ffae33');
    const apron = 'M-162 -40H162V257H-162Z';
    const bounds = clip(apron);
    const arc = 'M-128 -33V35A133 133 0 0 0 128 35V-33';
    const lane = 'M-46 -33H46V78H-46Z';
    return `<g transform="matrix(1 .28 -1 .275 225 123)" clip-path="${bounds}">
      ${path(apron, wood)}
      ${repeat(41, i => {
        const x = i * 8 - 162, y = i * 29 % 72 - 34;
        return path(`M${x} -40h8v300h-8Z`, i % 3 ? '#642612' : '#ffe78b', num(.06 + (i * 7 % 8) / 50)) +
          line(`M${x} -40v300M${x} ${y}h8m-8 72h8m-8 72h8`, '#452325', .85, .47);
      })}
      ${path(apron, lacquer)}
      ${path(lane, '#331c27', .85)}
      ${path(lane, accent, .23)}
      ${line(lane, '#ffe1a0', 2.4)}
      ${line('M-146 251V-33H146V251M-53 -7h7m-7 16h7m-7 17h7m-7 17h7M46 -7h7m-7 16h7m-7 17h7m-7 17h7', '#fff1bb', 2)}
      ${line('M-23 -6V0A23 23 0 0 0 23 0V-6', '#ffe4a6', 2)}
      <circle cy="78" r="35" fill="none" stroke="#fff0ad" stroke-width="2"/>
      ${line(arc, '#ff8200', 16, .43)}
      ${line(arc, '#ffbb26', 7)}
      ${line(arc, '#fffcca', 2.6)}
    </g>
    ${oval(123, 123, 111, 39, amber, .6)}
    ${oval(225, 124, 33, 7, glow('#110916'), .88)}
    ${line('M152 136l38 -10m-76 22l29 -8m103 6l56 -16m-265 0l61 -16', '#ffedaa', 1, .6)}`;
  }

  function arcadeGoal({ linear, glow }) {
    const glass = linear(['#98ecff', '#375b80', '#bcecff', '#275575', '#112d47'], diagonal);
    const metal = linear(['#7891a6', '#102038', '#496784', '#0e1024'], vertical);
    const rim = linear(['#f74613', '#ff7023', '#ffe58a', '#ff8017', '#e3290e']);
    const support = 'M254 39L335 19M259 46L334 60M272 45L303 24M288 51L320 23';
    const board = 'M0 0H88V56H0Z', target = 'M25 48V19H63V48Z';
    const glassBox = `
      ${line(support, '#040a15', 9)}
      ${line(support, metal, 5)}
      <g transform="matrix(1 .28 0 1 211 6)">
        ${at(5, -3, path(board, '#16263d', .55) + line(board, metal, 3))}
        ${path(board, glass, .52)}
        ${path('M0 47L34 0H53L12 56H0ZM55 56L88 11V19L61 56Z', '#c0f5ff', .22)}
        ${line(board, '#142536', 5)}
        ${line(board, '#b1eaff', 2)}
        ${line('M1 2H86M2 54V6', '#edffff', .9)}
        ${line(target, '#b52421', 4.2)}
        ${line(target, '#ff3025', 2.8)}
        ${line('M24 47V18H64', '#ff9987', .85)}
        ${path('M-2 51H90V59H-2Z', metal)}
        ${line('M0 53H88', '#ee4223', 2)}
        ${[5, 83].map(x => oval(x, 5, 1.7, 1.7, '#f8fbff') + oval(x, 47, 1.7, 1.7, '#adc7db')).join('')}
        ${path('M33 41H55V55H33Z', '#562027')}
        ${path('M34 42H54V51H34Z', rim)}
      </g>
      ${glint(212, 7, 7)}
      ${path('M258 75L240 81V72L263 66Z', '#91200c')}
      ${path('M238 70L246 65L264 65L245 74Z', rim)}`;

    // Hoop lip sandwiches the net. The lower loops kick out toward the baseline.
    const back = 'M201 74C201 64 251 64 251 74', front = 'M201 74C201 85 251 85 251 74';
    const mesh = repeat(9, i => {
      const x = 202 + i * 6, y = num(76 + 6 * Math.sin(i * Math.PI / 8));
      return `M${x} ${y}Q${x + 8} 96 ${num(222 + 3.1 * i)} 106M${x} ${y}Q${x - 2} 92 ${219 + 2 * i} 109`;
    });
    return glassBox + oval(226, 74, 34, 12, glow('#ff5715'), .75) +
      line(back, '#8a210c', 5) + line(back, rim, 3.4) +
      line('M202 75Q221 80 246 74L240 105L223 105Z', '#b7cede', 1.15, .76) +
      line(mesh, '#204158', 2.4, .55) + line(mesh, '#fffdfa', 1.3) +
      line('M209 90Q223 96 244 89M219 109Q233 111 247 106', '#fff', 1.5) +
      line(front, '#701b0d', 7) + line(front, rim, 4.8) +
      line('M201 73C201 83 251 83 251 73', '#ffd988', 1.35) + glint(208, 78, 5);
  }

  function cometBall({ linear, radial, glow, pattern }) {
    const heat = glow('#ff6b07'), core = glow('#ffeb71');
    const flame = linear([[0, '#ff3a08', 0], [.36, '#ff3708'], [.77, '#ffb11a'], [1, '#fff6b7']]);
    const leather = radial(['#ffd05c', '#ff9f20', '#fa630c', '#c1300b', '#671316'], 'cx=".38" cy=".28" r=".75"');
    const pebble = pattern(3, 3, oval(.7, .7, .5, .5, '#612204', .48) + oval(2, 2, .55, .55, '#662003', .45));
    const tail = `
      ${oval(111, 32, 94, 35, heat, .78)}
      ${line('M-6 99Q67 -7 162 37', flame, 9, .29)}
      ${line('M-6 92Q69 -6 158 34', flame, 2.4)}
      ${path('M0 89Q38 43 79 28L60 31Q88 15 119 15L102 10Q128 9 147 17L138 9Q169 12 178 31L166 54Q134 61 112 43L130 47Q106 30 73 42L90 34Q42 44 0 89Z', flame)}
      ${path('M25 67Q57 35 106 27L80 26Q106 17 128 24L116 16Q146 20 163 33L155 49Q137 49 120 38L133 40Q105 26 61 44L74 37Q47 47 25 67Z', '#ffb50e')}
      ${path('M49 51Q89 21 138 32L115 23Q132 24 140 27L135 20Q163 30 161 45Q136 37 93 33L103 31Q78 33 49 51Z', '#fff58b')}
      ${line('M4 96Q57 35 106 39M23 59Q43 42 54 38M72 19L92 15', flame, 1.4)}
      ${at(6, 9, specks(32, 139, 53, '#ffbc35', 1.5))}
      ${oval(157, 35, 62, 48, heat)}
      ${oval(157, 35, 39, 32, core)}`;
    const seams = 'M-21 0Q-5 -7 21 0M2 -21C-5 -12 -6 6 0 21M-16 -14Q1 -6 -16 14M14 -15Q1 -5 16 13';
    const ball = `<g transform="translate(160 36) rotate(-23)">
      <circle r="22" fill="${leather}" stroke="#fff881" stroke-width="1.7"/>
      <circle r="21" fill="${pebble}"/>
      ${at(0, .8, line(seams, '#ffc044', 2.1, .8))}
      ${line(seams, '#451310', 2.1)}
      ${line('M-20 1A20 20 0 0 1 5 -20', '#fff795', 2.3)}
      ${line('M7 20A21 21 0 0 0 21 0', '#ff9c22', 1.6)}
      ${oval(-7, -11, 12, 8, core, .62)}
    </g>`;
    return tail + ball + glint(144, 22, 7);
  }

  function homeArcadeArtSVG(opts = {}) {
    const art = paints();
    const { linear, glow, pattern, svg } = art;
    const accent = color(opts.accent, '#1577ba');
    const sky = linear([color(opts.dark, '#040819'), '#18314d', '#080918'], vertical);
    const spill = glow('#9ae3ff'), crowd = pattern(79, 31, specks(28, 79, 31, '#d1eaff', 1.3));
    const bowl = `
      <rect width="320" height="156" fill="${sky}"/>
      ${oval(152, 68, 191, 86, glow(accent), .33)}
      ${path('M0 50L116 32L320 73V156H0Z', '#040818', .75)}
      ${path('M0 52L116 34L320 75V120H0Z', crowd, .53)}
      ${line('M0 74L112 50L320 97M0 98L103 68L320 129', '#010816', 7)}
      ${line('M0 74L112 50L320 97M0 98L103 68L320 129', accent, 2)}
      ${path('M12 14L45 12L189 102L74 94ZM303 9L320 12L175 91L82 93Z', linear([[0, '#8adfff', .28], [1, '#a8cdff', 0]], vertical))}
      ${lightBank(26, 13, -9, .56, spill)}
      ${lightBank(304, 13, 14, .56, spill)}
      ${at(2, 45, specks(43, 313, 47, '#ffdc9e', 1.7))}`;
    return svg(320, 156, bowl + arcadeFloor(art, accent) + arcadeGoal(art) + cometBall(art),
      'aria-hidden="true" preserveAspectRatio="xMidYMid slice"');
  }

  function boothWindow({ linear, glow, pattern }, opts) {
    const night = linear([color(opts.dark, '#040819'), '#243e5b', '#0a1021'], vertical);
    const accent = color(opts.accent, '#36baff');
    const amber = glow('#ff9c23'), ice = glow('#89eaff');
    const crowd = pattern(63, 21, specks(31, 63, 21, '#c2deff', 1.15) + specks(13, 59, 21, '#ffb858', 1));
    const tier = 'M-8 -4Q160 31 328 -4M-8 10Q160 43 328 10';
    const maple = linear(['#68301a', '#f59223', '#ffe493', '#ff9a21', '#662319']);
    const stands = `
      <rect width="320" height="68" fill="${night}"/>
      ${oval(160, 20, 131, 32, glow(accent), .35)}
      ${path('M0 -8Q160 21 320 -8V64H0Z', '#040819')}
      ${path('M0 -7Q160 22 320 -7V64H0Z', crowd, .69)}
      ${line(tier, '#020717', 5)}
      ${line(tier, accent, 1.2, .88)}
      ${line('M0 16Q160 46 320 16', '#ffa332', 1.3)}
      ${path('M106 31H214L292 60H28Z', maple)}
      ${path('M94 37H121L113 43H78ZM226 37H199L207 43H242Z', '#452638')}
      ${oval(160, 39, 112, 29, amber, .64)}
      ${line('M48 56L108 32H212L272 56M160 32V53M124 32Q148 42 84 49M196 32Q172 42 236 49', '#ffefb4', 1.1)}
      <ellipse cx="160" cy="40" rx="12" ry="3.5" fill="none" stroke="#fff4c8"/>`;

    // The far sideline catches both banks of lights through the sloping booth glass.
    const shaft = linear([[0, '#fff2aa', .78], [.38, '#ffb344', .4], [1, '#ff8711', 0]], vertical);
    const pane = linear([[0, '#abf4ff', .5], [1, '#67cfff', 0]], vertical);
    const side = `
      ${path('M45 4L91 10L193 50H79Z', shaft, .88)}
      ${path('M53 5L62 6L129 53H107ZM80 8L86 9L170 51H159Z', shaft)}
      ${oval(72, 8, 64, 37, amber)}
      ${lightBank(68, 7, 10, .53, glow('#ffdd81'))}
      ${glint(82, 9, 6)}
      ${path('M35 0H58L14 52H0V39ZM65 0H70L22 58H16Z', pane, .44)}
      ${path('M12 0H25L51 65H35Z', '#060a15')}
      ${line('M25 0L51 65', '#6b9bb8', 1.4)}
      ${line('M16 0L41 65', '#283d54', 5)}
      ${oval(29, 10, 18, 32, ice, .43)}
      ${line('M25 0L34 22', '#c4faff', 1.4)}`;
    return stands + side + `<g transform="translate(320 0) scale(-1 1)">${side}</g>` +
      path('M116 0H145L93 45H78ZM151 0H157L110 43H106Z', pane, .23) +
      at(31, 4, specks(28, 259, 42, '#ffe8a2', 1.35));
  }

  function mixerDeck({ linear, glow }, steel) {
    const bezel = 'M32 60H93L96 63L90 93L87 95H23L21 92L28 63Z';
    const glass = linear(['#284156', '#060914', '#30190f'], vertical);
    const levels = linear(['#fffdae', '#ffda21', '#ff9409', '#ff5509'], vertical);
    const heat = glow('#ff8900');
    const segments = repeat(8, i => `M-6 ${3 + i * 3}h12`);
    const meters = repeat(4, i => {
      const peak = [6, 15, 0, 9][i];
      return `<g transform="matrix(1 0 -.22 1 ${39 + 16 * i} 64)">
        ${path('M-6 -1H6V28H-6Z', '#030510')}
        ${oval(0, 19, 14, 24, heat, .76)}
        ${path(`M-5 ${peak}H5V27H-5Z`, levels)}
        ${line(segments, '#250e08', .85)}
        ${line(`M-5 ${peak - 1}H5`, '#fff7a3', 1.5)}
      </g>`;
    });
    const cap = linear(['#ffc558', '#fffbea', '#fff4d6', '#9ba4ab', '#fed27a', '#fff7cb'], vertical);
    const ticks = repeat(11, j => `M4 ${j * 4}h${j % 5 ? 2 : 4}`);
    const faders = repeat(4, i => {
      const y = [14, 28, 8, 21][i];
      return `<g transform="matrix(1 0 ${-.26 + i * .04} 1 ${29 + 17 * i} 99)">
        ${line(ticks, '#ffde8a', 1.25)}
        ${line('M.6 0V42', '#a4b3c5', 5, .61)}
        ${line('M0 -1V41', '#030611', 4.5)}
        ${line(`M0 ${y}V40`, '#ffa720', 1.4)}
        ${at(0, y, path('M-7 -3H7V8L5 10H-6L-8 8Z', '#02040c', .85) +
          path('M-7 -5H7V5L5 7H-6L-7 5Z', steel) +
          path('M-7 -5H7V5H-7Z', cap) +
          line('M-5 -3H5M-5 3H5', '#69451f', .8) +
          line('M-7 0H7', '#120f18', 2.7) + line('M-5 0H5', '#ffae21', 1.2))}
      </g>`;
    });
    return line(bezel, steel, 2.7) + path(bezel, glass) + meters +
      path('M30 62H92L25 73Z', '#b8eeff', .16) + faders + glint(56, 102, 4);
  }

  function calibrationDeck({ linear, glow }, brass, steel) {
    const gold = glow('#ffae2f'), green = glow('#00ffab');
    const face = linear(['#733511', '#ffbc43', '#fff4a8', '#b2640c', '#ffdc78'], diagonal);
    const ticks = repeat(17, i =>
      `<path transform="rotate(${i * 16 - 128})" d="M0 -15.5v${i % 4 ? -1.8 : -3}" stroke="#ffe6a5" stroke-width="${i % 4 ? 1 : 1.7}"/>`);
    function dial(x, angle) {
      return at(x, 82,
        oval(0, 3, 18, 17, '#030713', .87) + ticks +
        oval(0, 3, 15, 14, brass) + oval(0, 0, 15, 14, '#67330d') +
        `<ellipse rx="13.5" ry="12.5" fill="none" stroke="${brass}" stroke-width="3" stroke-dasharray="1.3 .8"/>` +
        oval(0, -1, 12.8, 12, brass) + oval(0, -1, 11.3, 10.6, '#452108') +
        oval(0, -1, 10.3, 9.6, face) +
        path('M0 -1L-10 -3Q-10 -6 -7 -8ZM0 -1L10 0Q10 3 6 6Z', '#fff6ca', .48) +
        `<g transform="rotate(${angle})">${line('M0 -14V-2', '#542004', 4)}${line('M0 -14V-2', '#fffbd0', 1.9)}</g>` +
        oval(0, -1, 3, 3, '#9d5313') + oval(0, -1, 2.3, 2.3, brass) +
        oval(-9, -11, 16, 16, gold, .78) + glint(-9, -11, angle < 0 ? 6 : 8));
    }
    const switches = repeat(3, i => {
      const on = i !== 1, y = on ? -8 : 8;
      return at(245 + i * 23, 116,
        oval(-9, 0, 3.7, 3.7, '#080a10') + oval(-9, 0, 9, 9, on ? green : gold, .84) +
        oval(-9, 0, 2.5, 2.5, on ? '#24ffb2' : '#ffad15') + oval(-9, -.8, 1.4, 1, '#fffede') +
        oval(2, 1, 7, 8.5, '#070a10') + oval(2, 0, 6.4, 7.3, steel) + oval(2, 0, 5, 6, '#0d111b') +
        path(`M0 0L-1 ${y}H5L4 0Z`, brass) + oval(2, y, 3.2, 2.6, steel) +
        line(`M0 ${y - 1}h4`, '#fffad0', 1.4));
    });
    const plate = 'M237 132H303L306 141L304 143H238L235 134Z';
    return dial(244, -14) + dial(281, 49) +
      line('M230 102H299', '#060916', 2) + line('M230 103H299', '#8d9dab', .7) + switches +
      line(plate, '#0b0c10', 2.5) + path(plate, brass) +
      '<text x="270" y="140" text-anchor="middle" textLength="52" lengthAdjust="spacingAndGlyphs" font-family="Arial,sans-serif" font-weight="900" font-size="7" fill="#381d0b">STUDIO · CTRL</text>' +
      oval(240, 137, 1.3, 1.3, '#5b371d') + oval(301, 137, 1.3, 1.3, '#5b371d');
  }

  function playMonitor({ linear, glow, pattern, clip }, steel, brush) {
    const housing = 'M104 43H216L222 49L230 132L224 139H96L90 132L98 49Z';
    const screen = 'M109 52H211L215 56L221 125L217 130H103L99 125L105 56Z';
    const glass = linear(['#174058', '#071327', '#020817', '#152d42'], diagonal);
    const scan = pattern(4, 3, line('M0 1H4', '#83dfff', .7, .19));
    const planks = pattern(17, 44, path('M0 0H8V44H0Z', '#ffc162', .07) +
      line('M0 0V44M8 0V44M0 13H8M8 35H17', '#ffb357', .65, .28));
    const court = 'M114 59H206L212 124H108Z';
    const arc = 'M121 59L120 74C122 119 198 119 200 74L199 59';
    const key = 'M145 59L144 87H176L175 59Z';
    const heat = glow('#ff8519');
    const diagram = `
      ${path(screen, glass)}
      ${oval(160, 78, 60, 48, heat, .38)}
      ${path(court, planks)}
      ${line(court, '#ffd87b', 1.3)}
      ${path(key, '#ff7f0e', .36)}
      ${line(key, '#ffdb77', 1.6)}
      ${line('M141 69H145M141 75H145M141 81H145M175 69H179M175 75H179M175 81H179M149 124A11 10 0 0 1 171 124', '#ffe294', 1.4)}
      <circle cx="160" cy="87" r="9" fill="none" stroke="#ffdf84" stroke-width="1.4"/>
      ${line(arc, '#ff6800', 8, .32)}
      ${line(arc, '#ffac14', 4)}
      ${line(arc, '#fff9bc', 1.9)}
      ${oval(160, 68, 19, 17, glow('#ff4a02'))}
      ${line('M152 63H168', '#fff3c9', 1.8)}
      <circle cx="160" cy="69" r="4" fill="#ff4b08" stroke="#ffdf65" stroke-width="1.8"/>
      ${oval(160, 69, 2, 2, '#fff4b8')}`;

    // Two cuts across the arc, with the pass drawn as a broken line.
    const cuts = 'M126 112Q118 92 138 78M130 78L139 77L137 86M191 114Q186 99 175 96M179 103L173 95L182 93';
    const plays = `
      ${line(cuts, '#03243b', 4.3)}
      ${line(cuts, '#69faff', 2.3)}
      <path d="M194 79Q181 70 170 70" fill="none" stroke="#fff9c9" stroke-width="1.7" stroke-dasharray="3 2"/>
      ${line('M175 66L169 70L174 74', '#fff9c9', 1.8)}
      ${line('M136 89l6 6m0 -6l-6 6M182 80l6 6m0 -6l-6 6', '#ff642a', 2.5)}
      <path d="M127 112a3 3 0 1 0 .1 0M192 112a3 3 0 1 0 .1 0" fill="#052943" stroke="#90ffff" stroke-width="2"/>
      ${path(screen, scan)}
      ${path('M94 52H147L100 109ZM154 52H161L99 123ZM218 85V128H181Z', '#a6edff', .1)}
      ${oval(139, 52, 74, 12, glow('#6bddff'), .35)}`;
    return at(0, 6, path(housing, '#060711') + line(housing, '#03040b', 5, .64)) +
      line(housing, '#040713', 3.5) + path(housing, steel) + path(housing, brush) +
      line('M98 49L104 43H216L222 49', '#fff1ab', 2) +
      line(screen, '#0a0c14', 10) + line(screen, '#648395', 1.6) +
      `<g clip-path="${clip(screen)}">${diagram}${plays}</g>` +
      line('M102 135H219', '#111627', 2.4) +
      line('M145 135H175', '#ffc44a', 1.6) + glint(105, 43, 6);
  }

  let settingsInst = 0;
  function homeSettingsArt(opts = {}) {
    const art = paints(`hs-${++settingsInst}-`);
    const { linear, glow, pattern, svg } = art;
    const windowView = boothWindow(art, opts);
    const steel = linear(['#56617a', '#ffefbe', '#8499b3', '#253448', '#b0c8db', '#556477', '#ecd092'], diagonal);
    const brass = linear(['#8a4209', '#ffd15e', '#fff3b2', '#bf7018', '#f8c256', '#ffefa2', '#a15611']);
    const titanium = linear(['#738da5', '#303d4e', '#151e30', '#485367', '#182133'], diagonal);
    const brush = pattern(19, 5, line('M0 1H15M7 4H19', '#f0faff', .6, .12) + line('M5 2H19', '#040612', .6, .32));
    const walnut = linear(['#280f11', '#984326', '#4d1d15', '#b55925', '#321010']);
    const grain = pattern(9, 65, line('M2 0Q-1 21 3 35T2 65M6 0Q4 29 7 42L6 65', '#2a0a09', 1.3, .64));
    const cheek = `<g transform="matrix(1 0 -.29 1 6 53)">
      ${path('M0 3L4 0H21V105H0Z', walnut)}
      ${path('M1 3H21V104H1Z', grain)}
      ${line('M1 4L5 1H21V101', '#ffbb52', 2)}
      ${line('M18 3V100', '#ffb756', 1, .68)}
    </g>`;
    const panel = 'M28 55H292L319 147H1Z';
    const edge = 'M0 148L28 54H292L320 148Z';
    const desk = `
      ${path('M0 50H320V156H0Z', '#080a13')}
      ${path('M0 147H320V166H0Z', linear(['#260d0c', '#834022', '#36100e'], vertical))}
      ${line('M0 153H320M0 155H320', '#411513', .9)}
      ${cheek}<g transform="translate(320 0) scale(-1 1)">${cheek}</g>
      ${line(edge, steel, 6)}
      ${path(panel, titanium)}
      ${path(panel, brush)}
      ${line(edge, '#ffe193', 1.6)}
      ${line('M30 57H290M3 145H317', '#0a0c18', 2)}
      ${oval(68, 54, 63, 8, glow('#ffaf27'), .95)}
      ${oval(256, 54, 61, 8, glow('#ffbf45'), .95)}
      ${line('M29 54H290', '#fff6cd', 1.4)}
      ${oval(73, 148, 105, 12, glow('#ffb629'), .56)}
      ${glint(291, 54, 5)}`;
    // The desk angles away from the window. Keep all three panels on the same plane.
    const consoleArt = desk + mixerDeck(art, steel) +
      calibrationDeck(art, brass, steel) + playMonitor(art, steel, brush);
    return svg(320, 156, windowView + `<g transform="matrix(1.04 -.05 .05 1.03 -10 6)">${consoleArt}</g>`,
      'aria-hidden="true" preserveAspectRatio="xMidYMid slice"');
  }

  // Each daily illustration owns its paints and animation, even when the hub and strip coexist.
  let dailyInst = 0;
  const clampDay = (day, min) => Math.max(min, Math.min(7, day | 0));

  function dailyPulse(prefix, art) {
    return `<style>@media (prefers-reduced-motion:no-preference) {
      @keyframes ${prefix}pulse { to { transform:scale(1.16); opacity:.36 } }
      .${prefix}beacon .dhub-pulse { transform-box:fill-box; transform-origin:center; animation:${prefix}pulse 1s ease-in-out infinite alternate }
    }</style><g class="${prefix}beacon"><g class="dhub-pulse">${art}</g></g>`;
  }

  // The two sizes share a 48-unit sphere. Widen the grooves and omit the grain at icon scale.
  function dailyBasketball({ radial, glow, pattern, clip }, mini = false) {
    const leather = radial(['#ffdf83', [.19, '#ffaf44'], [.43, '#ff7016'], [.66, '#cc3a0b'],
      [.84, '#771a09'], [1, '#2c0909']], 'cx=".36" cy=".28" r=".73"');
    const edge = radial([[.69, '#481004', 0], [.93, '#360a05', .34], [.98, '#fc5911', .38], [1, '#ffb744', .92]]);
    const shade = radial([[.42, '#350607', 0], [1, '#240507', .47]], 'cx=".36" cy=".28" r=".73"');
    const bounce = radial([[0, '#fff6a3'], [.48, '#ffb124', .89], [1, '#ff6000', 0]]);
    const rim = glow('#fff7c5');
    const surface = clip('M-48 0A48 48 0 1 0 48 0A48 48 0 1 0 -48 0Z');
    const grain = mini ? '' : pattern(4.4, 3.8, repeat(2, i => {
      const x = 1.1 + i * 2.2, y = .9 + i * 1.9;
      return oval(x, y + .22, .95, .8, '#4d0e04', .39) +
        oval(x, y, .88, .72, '#ffad49', .21) + oval(x - .23, y - .32, .46, .24, '#fff4ba', .55);
    }));
    const seams = 'M-48 0A48 10 0 0 0 48 0M0 -48A10 48 0 0 0 0 48' +
      'M-35 -34C-19 -19 -14 15 -42 25M26 -41C-2 -26 2 26 33 36';
    const width = mini ? 5 : 3.15;
    return `<g clip-path="${surface}">
      ${oval(0, 0, 48, 48, leather)}
      ${mini ? '' : oval(0, 0, 48, 48, grain)}
      ${oval(-19, -27, 25, 18, rim, .3)}
      <g transform="rotate(-22)">
        ${at(.24, .85, line(seams, '#ffe299', width + 1, .68))}
        ${line(seams, '#53251a', width + .7)}
        ${line(seams, '#110e12', width - .65)}
      </g>
      ${oval(0, 0, 48, 48, shade)}
      ${oval(0, 0, 48, 48, edge)}
      ${oval(3, 51, 43, 15, bounce)}
      ${path('M-33 34.86Q-3 56 33 34.86A48 48 0 0 1 -33 34.86', '#ffd96a', .87)}
      ${path('M-46 13.71A48 48 0 0 1 23 -42.13A51.4 51.4 0 0 0 -46 13.71Z', '#ffc655')}
      ${line('M-43 -17A46.3 46.3 0 0 1 -9 -45.4', '#fff3b2', mini ? 3.7 : 1.55)}
      ${oval(-31, -34, 15, 12, rim, .6)}
      ${oval(32, -31, 14, 11, rim, .28)}
    </g>${mini ? '' : glint(-32, -34, 5)}`;
  }

  function dailyArena({ linear, radial, glow, pattern }, amber) {
    const walnut = radial(['#854314', '#3b1d12', '#170f10', '#090911'], 'cx=".5" cy=".35" r=".62"');
    const crowd = pattern(91, 31, specks(43, 91, 31, '#ffb65b', 1.2));
    const haze = glow('#ffca64');
    const beam = linear([[0, '#ffec98', .95], [.54, '#ffb235', .42], [1, '#f9841c', 0]], vertical);
    const bowl = 'M-5 59Q180 142 365 59';
    const lamps = `<g transform="translate(22 38) rotate(22)">
      ${oval(0, 0, 51, 16, amber, .38)}
      ${repeat(6, i => oval(i * 7 - 17.5, 0, 2.7, 1.8, '#ffe6a4', .55))}
      ${oval(0, 0, 34, 6, haze, .68)}
    </g>`;
    return `
      <rect width="360" height="220" fill="${walnut}"/>
      ${path(`${bowl}V173H-5Z`, '#100c12', .72)}
      ${path(`${bowl}V141H-5Z`, crowd, .25)}
      ${[0, 29].map(y => at(0, y, line(bowl, '#030509', 6, .7) +
        line(bowl, '#ae6c37', 1.2, .35) + at(0, 3, line(bowl, '#ffd480', .6, .21)))).join('')}
      ${lamps}<g transform="translate(360 0) scale(-1 1)">${lamps}</g>
      ${path('M0 30L45 45L189 168H97ZM360 30L315 45L171 168H263Z', beam, .13)}
      ${oval(180, 137, 232, 35, amber, .32)}
      ${oval(180, 79, 116, 108, amber, .59)}
      ${repeat(8, i => path(`M${136 + i * 4} 0H${224 - i * 4}L${302 - i * 8} 181H${58 + i * 8}Z`, beam, .078))}
      ${path('M143 0H157L110 163H81ZM202 0H208L257 161H245Z', beam, .19)}
      ${oval(180, -6, 87, 42, haze, .72)}
      ${oval(180, 115, 94, 79, haze, .68)}
      ${at(5, 4, specks(86, 349, 157, '#ffcf69', 1.03))}
      ${at(75, 17, specks(36, 212, 145, '#fff0ae', 1.22))}
      ${oval(180, 186, 214, 35, amber, .25)}
      ${oval(180, 206, 134, 13, glow('#000002'))}`;
  }

  function dailyPlinth({ linear, radial, glow, pattern }, brass, amber, strk) {
    const metal = linear(['#100f14', '#59504a', '#201d20', '#090a0e', '#2c2524', '#100f14', '#504846', '#0a090d']);
    const top = radial(['#2a1712', '#4c2814', '#c37b2f', '#3c291f', '#14121a']);
    const brush = pattern(17, 4, line('M0 1H15M6 3H17', '#fff0ce', .6, .16));
    const riser = 'M91 170V190A89 11 0 0 0 269 190V170Z';
    const lip = 'M87 167V172A93 11 0 0 0 273 172V167Z';
    const base = 'M81 192V197A99 11 0 0 0 279 197V192Z';
    const plate = 'M112 180H248L253 185V195L248 200H112L107 195V185Z';
    const plaque = linear(['#a85610', '#ffd467', '#fff3ae', '#e8a336', '#ffdc7f', '#b86a15']);
    const label = strk ? `${strk}-DAY STREAK` : '7-DAY LOGIN STREAK';
    return `
      ${oval(180, 206, 137, 13, amber, .86)}
      ${oval(180, 208, 89, 5, glow('#ffe16b'), .88)}
      ${line('M82 197A98 13 0 0 0 278 197', '#ff9515', 3, .35)}
      ${line('M82 197A98 12 0 0 0 278 197', '#ffcd46', 1.2)}
      ${path(base, brass)}
      ${oval(180, 192, 99, 12, metal)}
      ${line('M81 193A99 12 0 0 0 279 193', '#ffde84', 1.4)}
      ${line('M91 191A89 11 0 0 0 269 191', '#ff9211', 3)}
      ${path(riser, metal)}${path(riser, brush)}
      ${path(lip, brass)}
      ${line('M87 172A93 11 0 0 0 273 172', '#ffda83', .9)}
      ${oval(180, 167, 93, 12, brass)}
      ${oval(180, 167, 88, 10.4, '#fff2af')}
      ${oval(180, 167, 86, 9.6, top)}
      ${oval(180, 167, 74, 8.2, brass)}
      ${oval(180, 167, 72, 7.5, top)}
      ${[126, 234].map(x => oval(x, 166, 31, 5.4, amber, .6)).join('')}
      ${oval(180, 166, 54, 7, glow('#100401'))}
      ${oval(180, 165, 32, 4.8, glow('#020104'))}
      ${at(0, 1.4, line(plate, '#090608', 5))}
      ${line(plate, brass, 3)}
      ${path(plate, plaque)}${path(plate, brush)}${line(plate, '#6b340c', 1)}
      ${line('M112 181H248', '#fff6bf', 1)}
      ${[114, 246].map(x => oval(x, 190.5, 2.3, 2.3, '#fff5a3') + oval(x, 190, 2.3, 2.3, '#6d310e') +
        oval(x, 190, 1.6, 1.6, brass) + line(`M${x - 1} 191l2 -2`, '#692c0b', .8)).join('')}
      <text x="180" y="194.3" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,Arial,sans-serif"
        font-weight="900" font-size="12.5" letter-spacing=".7" fill="#301406"
        textLength="${Math.min(119, label.length * 7.1)}" lengthAdjust="spacingAndGlyphs">${label}</text>
      ${glint(104, 174, 4.8)}`;
  }

  // Each node owns the rail on either side of it. Mirror D1–D3 for D6–D4, leaving D7 at the apex.
  function dailyOrbit({ prefix, linear, radial, glow }, brass, amber, done, next, claim) {
    const left = ['M91 181Q73 170 64 154Q57 142 56 129', 'M56 129Q55 116 58 104Q61 92 71 79',
      'M71 79Q80 67 92 58Q110 45 133 38'];
    const apex = 'M133 38Q156 31 180 31T227 38';
    const mirror = art => `<g transform="translate(360 0) scale(-1 1)">${art}</g>`;
    function rail(shade, width) {
      return line(left.join('') + apex, shade, width) + mirror(line(left.join(''), shade, width));
    }
    function segment(d, day) {
      return day > done ? '' : line(d, '#ff8900', 9, .24) + line(d, '#ffb20b', 4) + line(d, '#fff5a3', 1.7);
    }
    const orbit = rail('#09070a', 7) + rail('#936031', 5) + rail('#392419', 3) +
      left.map((d, i) => segment(d, i + 1) + mirror(segment(d, 6 - i))).join('') + segment(apex, 7);
    const rim = linear(['#fffde5', '#ffdc73', '#a35308', '#592504', '#ffc335', '#fffac5'], diagonal);
    const socket = linear(['#443527', '#e8c386', '#845628', '#342217', '#c5985b'], diagonal);
    const dark = linear(['#0b0b13', '#1a1a23', '#383435'], vertical);
    const gold = radial(['#fff9be', '#ffda54', '#f8a51b', '#c86304'], 'cx=".38" cy=".26" r=".8"');
    const beacon = radial(['#fffadb', '#ffe784', '#ffad0c', '#ff7500'], 'cx=".5" cy=".42" r=".6"');
    const halo = glow('#ffe351');
    const jackpot = done === 7 || (next === 7 && claim);
    const prism = jackpot && glow('#3deaff');
    const sparks = jackpot ? `
      ${oval(180, 29, 72, 39, halo, .64)}
      ${[146, 214].map(x => oval(x, 23, 14, 14, prism, .93) +
        path(`M${x} 14l2 7 5 2-5 2-2 7-2-7-5-2 5-2Z`, '#6cffff') + glint(x, 23, 7)).join('')}
      ${star(153, 44, .34, rim)}${star(207, 44, .34, rim)}
      ${glint(161, 9, 4)}${glint(199, 9, 4)}${glint(131, 30, 3)}${glint(229, 30, 3)}` : '';

    function node(day, x, y) {
      const last = day === 7, r = last ? 17 : 13;
      const earned = day <= done, active = !earned && day === next && claim;
      const lit = earned || active;
      const face = earned ? gold : active ? beacon : dark;
      const pulse = active ? dailyPulse(prefix,
        `<circle r="${r + (last ? 6 : 4)}" fill="none" stroke="#ffe775" stroke-width="2"/>`) : '';
      return at(x, y, `
        ${lit ? oval(0, 0, r * 2.3, r * 2.3, amber, active ? 1 : .64) : ''}
        ${active ? oval(0, 0, r * 1.9, r * 1.9, halo) + pulse : ''}
        ${last ? oval(0, 0, 20.5, 20.5, brass) + oval(0, 0, 19, 19, '#46200a') : ''}
        ${oval(0, 1, r + 1.5, r + 1.5, '#0e0908')}
        ${oval(0, 0, r + .7, r + .7, active ? '#fffbc6' : lit ? rim : socket)}
        ${oval(0, 0, r - 1, r - 1, lit ? '#9a4804' : '#07060c')}
        ${oval(0, 0, r - 1.8, r - 1.8, face)}
        ${lit ? line(`M${-r + 3} -4Q-4 ${-r - 1} 4 ${-r + 3}`, '#fffbe1', 1.2, .86) : ''}
        ${earned ? `<path d="M-4 -4.7L-1.3 -2L4 -7.5" fill="none" stroke="#472108" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        <text y="${earned ? (last ? 10 : 8) : 4.2}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900"
          font-size="${(earned ? 9.5 : 11.5) + (last ? 2 : 0)}" fill="${lit ? '#351708' : '#ffe5b4'}">D${day}</text>
        ${active ? glint(r - 2, -7, 5.5) : ''}`);
    }
    return orbit + sparks + node(1, 64, 154) + node(2, 58, 104) + node(3, 92, 58) +
      node(4, 268, 58) + node(5, 302, 104) + node(6, 296, 154) + node(7, 180, 32) +
      at(180, 13.5, at(-230, -20, crown(rim, brass, amber)), .54);
  }

  function dailyStreakBallSVG(doneThru = 0, nextDay = 1, canClaim = false, streak = 0) {
    const done = clampDay(doneThru, 0), next = clampDay(nextDay, 1);
    const claim = !!canClaim, strk = Math.max(0, streak | 0);
    const art = paints(`db-${++dailyInst}-`);
    const brass = art.linear(['#854310', '#ffda71', '#fff7b3', '#ae570b', '#ffd55e', '#a65b18', '#fffab6', '#e6962a', '#784019']);
    const amber = art.glow('#ff910d');
    const scene = dailyArena(art, amber) + dailyOrbit(art, brass, amber, done, next, claim) +
      dailyPlinth(art, brass, amber, strk) + at(180, 114, dailyBasketball(art));
    const label = `7-Day Login Streak, ${done} of 7 days complete` +
      (strk ? `, ${strk}-day streak` : '') + (claim && next > done ? `, day ${next} ready to claim` : '') +
      (done === 7 ? ', GOAT Jackpot earned' : next === 7 && claim ? ', GOAT Jackpot ready' : '');
    return art.svg(360, 220, scene, `preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}"`);
  }

  function dailyMiniBallSVG(doneThru = 0, canClaim = false) {
    const done = clampDay(doneThru, 0);
    const art = paints(`dbm-${++dailyInst}-`);
    const brass = art.linear(['#93612b', '#3a271c', '#6c4926'], diagonal);
    const gold = art.linear(['#fffed3', '#ffcd38', '#ffad15'], diagonal);
    const step = 2 * Math.PI / 7;
    const point = a => `${num(19 * Math.sin(a))} ${num(-19 * Math.cos(a))}`;
    const ring = repeat(7, i => {
      const arc = `M${point(i * step + .1)}A19 19 0 0 1 ${point((i + 1) * step - .1)}`;
      return i < done ? line(arc, '#ffa20c', 5.4, .28) + line(arc, gold, 3.3) : line(arc, brass, 3);
    });
    const halo = canClaim ? oval(0, 0, 22, 22, art.radial([[.6, '#ff8004', 0], [.86, '#ffbe2c', .61], [1, '#ff9700', 0]])) : '';
    const spark = canClaim ? at(14, -14, dailyPulse(art.prefix,
      oval(0, 0, 6.8, 6.8, art.glow('#ffad1b')) + glint(0, 0, 6))) : '';
    return art.svg(44, 44, at(22, 22, oval(0, 0, 20.5, 20.5, '#110d10') + halo + ring +
      at(0, 0, dailyBasketball(art, true), 13.5 / 48) + spark), 'aria-hidden="true" height="44"');
  }

  return {
    UNLEASHED_BG, UNLEASHED_LOGO_URI, splashLogoSize, renderUnleashedSplash, playUnleashedSplash,
    homeHeroBackdropSVG, homeRankedCardsArt, homeArcadeArtSVG, homeSettingsArt,
    courtLineupBackdropSVG,
    dailyStreakBallSVG, dailyMiniBallSVG
  };
})();
