// ---------- 1-Tap Card & Starting 5 PNG Sharing, Invite Friends & Opt-In Reminders UI ----------
;(() => {
  let _shareModal = null;
  let _shareBusy = false;

  const SHARE_SVG = '<svg class="ic ici" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>';
  const BELL_SVG = '<svg class="ic ici" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';

  function shareIconSVG() { return SHARE_SVG; }
  function bellIconSVG() { return BELL_SVG; }

  function getCardById(cardId) {
    if (!cardId) return null;
    if (typeof cardId === 'object') return cardId;
    const idStr = String(cardId);
    if (typeof rankCardList === 'function') {
      const hit = rankCardList().find(c => c && String(c.id) === idStr);
      if (hit) return hit;
    }
    if (typeof rankedSquadCards === 'function') {
      const hit = rankedSquadCards().find(c => c && String(c.id) === idStr);
      if (hit) return hit;
    }
    if (typeof CARD_RENDER !== 'undefined' && typeof CARD_RENDER.lookup === 'function') {
      const rec = CARD_RENDER.lookup(idStr);
      if (rec && rec.card) return rec.card;
    }
    return null;
  }

  function safeInviteCode() {
    try {
      const p = typeof LB !== 'undefined' && LB.state && LB.state.profile;
      return p && p.friend_code ? String(p.friend_code).trim().toUpperCase() : '';
    } catch {
      return '';
    }
  }

  function safeReferralState() {
    const def = { loaded: false, busy: false, invited_count: 0, rewarded_count: 0, reward_cap: 10, unclaimed_count: 0, redeemed: false, redeemed_by: null, err: '', msg: '' };
    try {
      if (typeof LB !== 'undefined' && LB.state && LB.state.referral) {
        return { ...def, ...LB.state.referral };
      }
      if (typeof Store !== 'undefined' && Store.get('bag_ref_redeemed') === '1') {
        def.redeemed = true;
      }
    } catch {}
    return def;
  }

  function safeToast(msg) {
    try {
      if (typeof platToast === 'function') { platToast(msg); return; }
    } catch {}
  }

  function safeCopy(text, label) {
    try {
      if (typeof LB !== 'undefined' && typeof LB.copyText === 'function') {
        LB.copyText(text, label || 'Copied!');
        return;
      }
    } catch {}
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => safeToast(label || 'Copied!')).catch(() => safeToast(text));
        return;
      }
    } catch {}
    safeToast(label || text);
  }

  function cardMeta(card) {
    const pk = (card && card.peak) || {};
    const tier = clamp((card && card.parallel) | 0, 0, 9);
    const par = (typeof CARD_PARALLELS !== 'undefined' && CARD_PARALLELS[tier]) || { name: 'Base Prism' };
    const ovr = typeof cardDisplayedOvr === 'function' ? cardDisplayedOvr(card) : (pk.ovrDisplay || 85);
    const name = (card && card.name) || 'GOAT Legend';
    return { pk, tier, tierName: par.name || 'Base Prism', ovr, name };
  }

  function loadSvgImage(svgMarkup, width, height) {
    return new Promise(resolve => {
      if (typeof Image === 'undefined') { resolve(null); return; }
      let xml = String(svgMarkup || '').trim();
      if (!xml.startsWith('<svg')) { resolve(null); return; }
      if (!/\bxmlns=/.test(xml)) xml = xml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      if (!/\bxmlns:xlink=/.test(xml)) xml = xml.replace('<svg', '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
      // Ensure explicit pixel width/height so WebKit/Safari rasterizes SVGs cleanly onto canvas.
      xml = xml.replace(/<svg\b([^>]*)>/, (_, attrs) => {
        let a = attrs.replace(/\s+(?:width|height)=["'][^"']*["']/g, '');
        return `<svg${a} width="${Math.round(width)}" height="${Math.round(height)}">`;
      });

      let settled = false;
      const done = img => { if (!settled) { settled = true; resolve(img); } };
      const timer = setTimeout(() => done(null), 2600);

      const tryDataUri = () => {
        try {
          const img2 = new Image();
          img2.onload = () => { clearTimeout(timer); done(img2); };
          img2.onerror = () => { clearTimeout(timer); done(null); };
          img2.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
        } catch {
          clearTimeout(timer);
          done(null);
        }
      };

      try {
        if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            clearTimeout(timer);
            try { URL.revokeObjectURL(url); } catch {}
            done(img);
          };
          img.onerror = () => {
            try { URL.revokeObjectURL(url); } catch {}
            tryDataUri();
          };
          img.src = url;
          return;
        }
      } catch {}
      tryDataUri();
    });
  }

  function extractCardFrontSvgs(card) {
    let html = '';
    try {
      if (typeof renderTradingCardSVG === 'function') {
        html = renderTradingCardSVG(card, { size: 'lg', detailed: true });
      } else if (typeof renderTradingCard === 'function') {
        html = renderTradingCard(card, { compact: false, flippable: false, inLightbox: true, showFlipBtn: false, showInspectBtn: false });
      }
    } catch {}
    if (!html) return null;
    if (typeof document !== 'undefined') {
      try {
        const box = document.createElement('div');
        box.innerHTML = html;
        const front = box.querySelector('.tc-front') || box;
        const svgs = Array.from(front.querySelectorAll('svg'));
        if (svgs.length) {
          const slab = svgs.find(s => s.classList.contains('tc-case'));
          const crown = svgs.find(s => s.classList.contains('tc-crown'));
          const face = svgs.find(s => !s.classList.contains('tc-case') && !s.classList.contains('tc-crown')) || svgs[0];
          return {
            isSlab: !!slab,
            caseXml: slab ? slab.outerHTML : '',
            faceXml: face ? face.outerHTML : '',
            crownXml: crown ? crown.outerHTML : ''
          };
        }
      } catch {}
    }
    const matches = html.match(/<svg[\s\S]*?<\/svg>/g);
    if (!matches || !matches.length) return null;
    return { isSlab: false, caseXml: '', faceXml: matches[0], crownXml: '' };
  }

  function drawFallbackCard(ctx, card, x, y, w, h) {
    const { pk, tier, tierName, ovr, name } = cardMeta(card);
    const pal = typeof teamPaletteOf === 'function' ? teamPaletteOf(pk.team) : { primary: '#ff8a1f', secondary: '#ffc84a' };
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 20);
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#222636');
    grad.addColorStop(0.5, '#131620');
    grad.addColorStop(1, '#1f1812');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = tier >= 7 ? '#ffda78' : (pal.primary || '#ffc84a');
    ctx.stroke();

    ctx.fillStyle = '#ffc84a';
    ctx.font = `900 ${Math.round(w * 0.16)}px "Bebas Neue","Arial Black",sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(String(ovr), x + w * 0.08, y + h * 0.06);

    ctx.fillStyle = '#dce3f0';
    ctx.font = `700 ${Math.round(w * 0.06)}px "Barlow Condensed",Arial,sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(String(pk.pos || 'SF'), x + w * 0.92, y + h * 0.08);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(w * 0.095)}px "Barlow Condensed","Arial Black",sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(name.slice(0, 22).toUpperCase(), x + w / 2, y + h * 0.56);

    ctx.fillStyle = '#ffd573';
    ctx.font = `700 ${Math.round(w * 0.055)}px system-ui,sans-serif`;
    ctx.fillText(tierName.toUpperCase(), x + w / 2, y + h * 0.68);

    const stats = `${f1(pk.ppg || 0)} PPG · ${f1(pk.rpg || 0)} RPG · ${f1(pk.apg || 0)} APG`;
    ctx.fillStyle = '#b9c2d4';
    ctx.font = `600 ${Math.round(w * 0.05)}px system-ui,sans-serif`;
    ctx.fillText(stats, x + w / 2, y + h * 0.8);
    ctx.restore();
  }

  async function drawCardOnCanvas(ctx, card, x, y, w, h) {
    const parts = extractCardFrontSvgs(card);
    if (!parts || !parts.faceXml) {
      drawFallbackCard(ctx, card, x, y, w, h);
      return;
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.62)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;

    if (parts.isSlab && parts.caseXml) {
      const [caseImg, faceImg, crownImg] = await Promise.all([
        loadSvgImage(parts.caseXml, w * 2, h * 2),
        loadSvgImage(parts.faceXml, w * 2, h * 2),
        parts.crownXml ? loadSvgImage(parts.crownXml, w, h * 0.3) : Promise.resolve(null)
      ]);
      if (caseImg && faceImg) {
        ctx.drawImage(caseImg, x, y, w, h);
        ctx.shadowColor = 'transparent';
        ctx.drawImage(faceImg, x + w * (10 / 266), y + h * (66 / 428), w * (246 / 266), h * (352 / 428));
        if (crownImg) {
          const cw = w * 0.44;
          const ch = cw * (39 / 116);
          ctx.drawImage(crownImg, x + (w - cw) / 2, y - ch * 0.22, cw, ch);
        }
        ctx.restore();
        return;
      }
    } else {
      const faceImg = await loadSvgImage(parts.faceXml, w * 2, h * 2);
      if (faceImg) {
        ctx.drawImage(faceImg, x, y, w, h);
        ctx.restore();
        return;
      }
    }
    ctx.restore();
    drawFallbackCard(ctx, card, x, y, w, h);
  }

  function drawStudioBackdrop(ctx, W, H, accent) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#181c28');
    bg.addColorStop(0.42, '#0f121b');
    bg.addColorStop(1, '#080a10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const spot = ctx.createRadialGradient(W * 0.5, H * 0.22, 20, W * 0.5, H * 0.28, W * 0.72);
    spot.addColorStop(0, accent || 'rgba(255, 196, 74, 0.22)');
    spot.addColorStop(0.55, 'rgba(255, 138, 31, 0.06)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // Subtle broadcast arena border frame
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 208, 96, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(22, 22, W - 44, H - 44, 24);
    ctx.stroke();
    ctx.restore();
  }

  function drawStudioFooter(ctx, W, H, code) {
    const barH = code ? 104 : 76;
    const barY = H - barH - 22;
    ctx.save();
    const grad = ctx.createLinearGradient(0, barY, 0, barY + barH);
    grad.addColorStop(0, 'rgba(18, 21, 31, 0.92)');
    grad.addColorStop(1, 'rgba(10, 12, 18, 0.96)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(38, barY, W - 76, barH, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 204, 78, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe6a3';
    ctx.font = `800 ${Math.round(W * 0.032)}px "Barlow Condensed","Arial Black",system-ui,sans-serif`;
    ctx.fillText('BUILD A GOAT  ·  iOS APP STORE', W / 2, barY + (code ? 34 : barH / 2));

    if (code) {
      ctx.fillStyle = '#ffb838';
      ctx.font = `800 ${Math.round(W * 0.028)}px system-ui,sans-serif`;
      ctx.fillText(`INVITE CODE: ${code}  ·  +25 FREE GEMS`, W / 2, barY + 72);
    }
    ctx.restore();
  }

  function drawPill(ctx, cx, cy, text, bg, border, fg, fontSize) {
    ctx.save();
    ctx.font = `800 ${fontSize}px "Barlow Condensed",system-ui,sans-serif`;
    const tw = ctx.measureText(text).width;
    const pw = tw + fontSize * 1.4;
    const ph = fontSize * 1.85;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, ph / 2);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
    return pw;
  }

  async function dispatchShare(dataUrl, opts) {
    const base64 = dataUrl && dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
    const code = safeInviteCode();
    let res = { shared: false, fallback: true };
    try {
      if (typeof Plat !== 'undefined' && typeof Plat.share === 'function') {
        res = await Plat.share({
          imageBase64: base64 || undefined,
          title: opts.title,
          text: opts.text
        }) || { shared: false, fallback: true };
      }
    } catch {
      res = { shared: false, fallback: true };
    }
    if (res && res.fallback) {
      openShareModal({
        dataUrl,
        filename: opts.filename || 'build-a-goat.png',
        title: opts.title || 'Share Image',
        text: opts.text || '',
        code
      });
    } else if (res && res.shared) {
      safeToast('Shared!');
    }
    return res;
  }

  async function shareTradingCard(cardOrId) {
    if (_shareBusy) return;
    const card = getCardById(cardOrId);
    if (!card) { safeToast('Card not found.'); return; }
    if (typeof document === 'undefined') return;
    _shareBusy = true;
    try {
      const { tier, tierName, ovr, name } = cardMeta(card);
      const code = safeInviteCode();
      const W = 720, H = 1040;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      drawStudioBackdrop(ctx, W, H, tier >= 7 ? 'rgba(255, 206, 84, 0.28)' : 'rgba(255, 146, 48, 0.2)');

      // Top kicker
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd97d';
      ctx.font = '800 22px "Barlow Condensed",system-ui,sans-serif';
      ctx.fillText(`COLLECTOR CARD  ·  ${ovr} OVR  ·  ${tierName.toUpperCase()}`, W / 2, 62);
      ctx.restore();

      const isSlab = tier === 9;
      const cardH = isSlab ? 768 : 756;
      const cardW = isSlab ? Math.round(cardH * (266 / 428)) : Math.round(cardH * (252 / 364));
      const cx = Math.round((W - cardW) / 2);
      const cy = Math.round(98 + (768 - cardH) / 2);
      await drawCardOnCanvas(ctx, card, cx, cy, cardW, cardH);

      drawStudioFooter(ctx, W, H, code);

      const dataUrl = canvas.toDataURL('image/png');
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'goat-card';
      const text = `Check out my ${ovr} OVR ${tierName} ${name} card in Build a GOAT!${code ? ` Use my invite code ${code} for +25 free Gems` : ''} 🏀🔥`;
      await dispatchShare(dataUrl, {
        title: `${name} (${ovr} OVR)`,
        text,
        filename: `${slug}-${ovr}ovr.png`
      });
    } finally {
      _shareBusy = false;
    }
  }

  async function shareStartingFive() {
    if (_shareBusy) return;
    if (typeof document === 'undefined') return;
    const sqCards = typeof rankedSquadCards === 'function' ? rankedSquadCards() : [];
    if (!sqCards || sqCards.length < 5) {
      safeToast('Fill all 5 Starting 5 slots to share your lineup!');
      return;
    }
    _shareBusy = true;
    try {
      const code = safeInviteCode();
      const chem = typeof squadChemistry === 'function' ? squadChemistry() : { value: 50, label: 'Stable' };
      const chemVal = clamp(Math.round(chem.value != null ? +chem.value : 50), 0, 100);
      const rated = typeof rateRankedSquad === 'function' ? rateRankedSquad(sqCards, { chemistry: chemVal }) : null;
      const teamOvr = Math.round((rated && rated.O) || 85);
      const styleId = (rated && rated.style) || 'hybrid';
      const styleName = (rated && rated.styleInfo && rated.styleInfo.name) ||
        (typeof rkStyleMeta === 'function' ? rkStyleMeta(styleId).name : 'Balanced Hybrid');

      const W = 1080, H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      drawStudioBackdrop(ctx, W, H, 'rgba(255, 194, 68, 0.24)');

      // Subtle half-court line geometry behind the 3-over-2 formation
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 208, 120, 0.12)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, 230, 420, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(W / 2 - 150, 220, 300, 330, 8);
      ctx.stroke();
      ctx.restore();

      // Header title & pills
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff5dc';
      ctx.font = '900 56px "Bebas Neue","Arial Black",system-ui,sans-serif';
      ctx.fillText('MY ALL-TIME STARTING 5', W / 2, 86);
      ctx.restore();

      const pillY = 148;
      drawPill(ctx, W * 0.22, pillY, `${teamOvr} TEAM OVR`, 'rgba(255,196,74,0.2)', 'rgba(255,210,100,0.65)', '#ffe8a8', 24);
      drawPill(ctx, W * 0.52, pillY, styleName.toUpperCase(), 'rgba(38,54,84,0.65)', 'rgba(140,196,255,0.5)', '#d8ecff', 24);
      drawPill(ctx, W * 0.82, pillY, `CHEM ${chemVal}/100`, chemVal >= 65 ? 'rgba(45,168,102,0.25)' : 'rgba(255,255,255,0.1)', chemVal >= 65 ? 'rgba(95,214,138,0.6)' : 'rgba(255,255,255,0.28)', chemVal >= 65 ? '#9bf7be' : '#e0e6f2', 24);

      // 3-over-2 formation: SF (2), C (4), PF (3) on row 1; PG (0), SG (1) on row 2
      const topRow = [{ idx: 2, sl: 'SF' }, { idx: 4, sl: 'C' }, { idx: 3, sl: 'PF' }];
      const botRow = [{ idx: 0, sl: 'PG' }, { idx: 1, sl: 'SG' }];
      const drawFormationCard = async (item, cx, topY, boxW, boxH) => {
        const card = sqCards[item.idx];
        const isSlab = clamp((card && card.parallel) | 0, 0, 9) === 9;
        const h = boxH;
        const w = isSlab ? Math.round(h * (266 / 428)) : Math.round(h * (252 / 364));
        const x = Math.round(cx - w / 2);
        await drawCardOnCanvas(ctx, card, x, topY, w, h);
        drawPill(ctx, cx, topY + h + 22, item.sl, 'rgba(14,17,26,0.92)', 'rgba(255,204,78,0.55)', '#ffe399', 20);
      };

      const row1Y = 208, cardBoxH = 426;
      await Promise.all([
        drawFormationCard(topRow[0], W * 0.21, row1Y, 300, cardBoxH),
        drawFormationCard(topRow[1], W * 0.50, row1Y, 300, cardBoxH),
        drawFormationCard(topRow[2], W * 0.79, row1Y, 300, cardBoxH)
      ]);

      const row2Y = 708;
      await Promise.all([
        drawFormationCard(botRow[0], W * 0.34, row2Y, 300, cardBoxH),
        drawFormationCard(botRow[1], W * 0.66, row2Y, 300, cardBoxH)
      ]);

      drawStudioFooter(ctx, W, H, code);

      const dataUrl = canvas.toDataURL('image/png');
      const text = `Check out my ${teamOvr} OVR ${styleName} All-Time Starting 5 (${chemVal}/100 Chem) in Build a GOAT!${code ? ` Use my invite code ${code} for +25 free Gems` : ''} 🏀🔥`;
      await dispatchShare(dataUrl, {
        title: `My ${teamOvr} OVR All-Time Starting 5`,
        text,
        filename: `build-a-goat-starting-5-${teamOvr}ovr.png`
      });
    } finally {
      _shareBusy = false;
    }
  }

  function openShareModal(opts) {
    _shareModal = opts || null;
    if (typeof render === 'function') render();
  }

  function closeShareModal() {
    if (!_shareModal) return;
    _shareModal = null;
    if (typeof render === 'function') render();
  }

  function downloadSharePng() {
    if (!_shareModal || !_shareModal.dataUrl || typeof document === 'undefined') return;
    const a = document.createElement('a');
    a.href = _shareModal.dataUrl;
    a.download = _shareModal.filename || 'build-a-goat.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    safeToast('Image downloaded!');
  }

  function copyShareCode() {
    if (!_shareModal) return;
    if (_shareModal.code) safeCopy(_shareModal.code, `Invite code ${_shareModal.code} copied!`);
    else if (_shareModal.text) safeCopy(_shareModal.text, 'Caption copied!');
  }

  function shareModalHTML() {
    if (!_shareModal) return '';
    const m = _shareModal;
    return `<div class="sh-ov" role="dialog" aria-modal="true" aria-label="${esc(m.title || 'Share Preview')}">
      <div class="sh-bd" onclick="closeShareModal()"></div>
      <div class="sh-card">
        <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:nowrap;margin-bottom:8px">
          <div class="sh" style="margin:0">${SHARE_SVG} <span>${esc(m.title || 'Share Preview')}</span></div>
          <button type="button" class="ghost sm" aria-label="Close share preview" onclick="closeShareModal()">${icon('x')}</button>
        </div>
        ${m.dataUrl ? `<div class="sh-img-wrap"><img class="sh-img" src="${m.dataUrl}" alt="${esc(m.title || 'Shared card')}"></div>` : ''}
        <div class="sh-acts">
          <button type="button" class="wide" onclick="downloadSharePng()">Download PNG</button>
          ${m.code ? `<button type="button" class="ghost wide" onclick="copyShareCode()">Copy Invite Code (${esc(m.code)})</button>` : `<button type="button" class="ghost wide" onclick="copyShareCode()">Copy Caption</button>`}
        </div>
      </div>
    </div>`;
  }

  // ---------- Invite Friends Card & Actions ----------
  function refShareInvite() {
    const code = safeInviteCode();
    const text = code
      ? `Build your basketball legend in Build a GOAT! Enter my invite code ${code} in Friends or Gem Shop for +25 free Gems 🏀🔥`
      : 'Build your basketball legend in Build a GOAT on the iOS App Store! 🏀🔥';
    try {
      if (typeof Plat !== 'undefined' && typeof Plat.share === 'function') {
        Plat.share({ title: 'Join me on Build a GOAT!', text }).then(r => {
          if (r && r.fallback) safeCopy(text, code ? `Invite message & code ${code} copied!` : 'Invite copied!');
          else if (r && r.shared) safeToast('Invite shared!');
        }).catch(() => safeCopy(text, 'Invite copied!'));
        return;
      }
    } catch {}
    safeCopy(text, code ? `Invite message & code ${code} copied!` : 'Invite copied!');
  }

  function refCopyCode() {
    const code = safeInviteCode();
    if (!code) { safeToast('Open online Leaderboards first to get your code.'); return; }
    safeCopy(code, `Invite code ${code} copied!`);
  }

  function refRedeemSubmit(ctx) {
    const id = 'refCodeIn-' + (ctx || 'shop');
    const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
    const val = el ? String(el.value || '').trim().toUpperCase() : '';
    if (!val) { safeToast('Enter a 6-character friend code.'); return; }
    try {
      if (typeof LB !== 'undefined' && typeof LB.redeemReferral === 'function') {
        LB.redeemReferral(val);
        return;
      }
    } catch {}
    safeToast('Online referrals unavailable right now.');
  }

  function refClaimNow() {
    try {
      if (typeof LB !== 'undefined' && typeof LB.claimReferrals === 'function') {
        LB.claimReferrals();
        return;
      }
    } catch {}
  }

  function referralCardHTML(ctx) {
    const tag = ctx || 'shop';
    const ref = safeReferralState();
    const code = safeInviteCode();
    const rewarded = Math.max(0, ref.rewarded_count | 0);
    const cap = Math.max(1, ref.reward_cap | 0);
    const unclaimed = Math.max(0, ref.unclaimed_count | 0);
    const busy = !!ref.busy;
    let lbReady = false;
    try { lbReady = typeof LB !== 'undefined' && typeof LB.enabled === 'function' && LB.enabled(); } catch {}

    return `<div class="card ref-card">
      <div class="sh">${icon('users')} <span class="grow">Invite Friends · Earn +50 Gems &amp; +50 PP</span><span class="pill gold ref-prog" style="margin:0">${rewarded}/${cap}</span></div>
      <div class="sub">Each friend who enters your code gets <b>+25 free Gems</b> and you earn <b>+50 Gems &amp; +50 PP</b> (up to ${cap} friends)!</div>
      <div class="ref-codebar">
        <div class="grow" style="min-width:0">
          <small class="muted" style="display:block;font-size:.68rem;text-transform:uppercase;letter-spacing:.08em">Your Invite Code</small>
          <b class="ref-code">${code ? esc(code) : (lbReady ? 'Loading…' : 'Connect Online')}</b>
        </div>
        <div class="row" style="gap:6px;flex-wrap:nowrap">
          <button type="button" class="sm share-btn" onclick="refShareInvite()">${SHARE_SVG} Share Invite</button>
          ${code ? `<button type="button" class="ghost sm" onclick="refCopyCode()">Copy</button>` : ''}
        </div>
      </div>
      <div class="row" style="justify-content:space-between;align-items:center;margin-top:8px;font-size:.78rem">
        <span class="muted"><b>${rewarded} / ${cap}</b> friends rewarded${ref.invited_count > rewarded ? ` · ${ref.invited_count} invited` : ''}</span>
        ${unclaimed > 0 ? `<button type="button" class="sm" onclick="refClaimNow()" ${busy ? 'disabled' : ''}>Claim +${unclaimed * 50} Gems &amp; +${unclaimed * 50} PP</button>` : ''}
      </div>
      ${ref.redeemed
        ? `<div class="ev good" style="margin-top:8px;font-size:.8rem">${icon('check', 'ici')} <span>Friend invite bonus claimed (+25 Gems).</span></div>`
        : `<div class="ref-redeem">
            <label class="muted" for="refCodeIn-${esc(tag)}" style="display:block;font-size:.74rem;margin-bottom:5px">Have a friend’s code?</label>
            <div class="ref-row">
              <input id="refCodeIn-${esc(tag)}" type="text" maxlength="12" placeholder="Enter 6-char code" autocomplete="off" autocapitalize="characters" onkeydown="if(event.key==='Enter')refRedeemSubmit('${esc(tag)}')">
              <button type="button" class="sm" onclick="refRedeemSubmit('${esc(tag)}')" ${busy ? 'disabled' : ''}>${busy ? '…' : 'Redeem (+25 Gems)'}</button>
            </div>
          </div>`}
      ${ref.err ? `<div class="ev bad" style="margin-top:8px;font-size:.8rem">${esc(ref.err)}</div>` : ''}
      ${ref.msg ? `<div class="ev good" style="margin-top:8px;font-size:.8rem">${esc(ref.msg)}</div>` : ''}
    </div>`;
  }

  // ---------- Gentle Notification Opt-In Banner ----------
  function notifPromptEnable() {
    try {
      if (typeof Plat !== 'undefined' && Plat.notif && typeof Plat.notif.enable === 'function') {
        const p = Plat.notif.enable();
        if (p && typeof p.then === 'function') p.then(() => { if (typeof render === 'function') render(); });
        else if (typeof render === 'function') render();
      }
    } catch {}
  }

  function notifPromptDismiss() {
    try {
      if (typeof Plat !== 'undefined' && Plat.notif && typeof Plat.notif.dismiss === 'function') {
        Plat.notif.dismiss();
      }
    } catch {}
    if (typeof render === 'function') render();
  }

  function notifOptInCardHTML() {
    let show = false;
    try {
      show = typeof Plat !== 'undefined' && Plat.notif && typeof Plat.notif.shouldPrompt === 'function' && !!Plat.notif.shouldPrompt();
    } catch {
      show = false;
    }
    if (!show) return '';
    return `<div class="card notif-opt-card" role="region" aria-label="Daily reminder opt-in">
      <div class="sh" style="margin-bottom:4px">${BELL_SVG} <span class="grow">Daily Streak Reminders</span></div>
      <div class="sub" style="margin:0 0 10px">Don’t break your 7-Day Streak — want a gentle daily reminder when your chest &amp; Ranked Tickets reset?</div>
      <div class="row" style="gap:8px;flex-wrap:nowrap">
        <button type="button" class="sm grow" onclick="notifPromptEnable()">Enable Reminders</button>
        <button type="button" class="ghost sm" onclick="notifPromptDismiss()">Not Now</button>
      </div>
    </div>`;
  }

  // ---------- Live Dev Message Board & Monthly Top-5 Leaderboard Rewards ----------
  const FALLBACK_MONTHLY_REWARDS = {
    pro: [
      { r: '1st', gems: 25, gtp: 25, pp: 0, tokens: 0 },
      { r: '2nd', gems: 18, gtp: 20, pp: 0, tokens: 0 },
      { r: '3rd', gems: 15, gtp: 15, pp: 0, tokens: 0 },
      { r: '4th–5th', gems: 10, gtp: 10, pp: 0, tokens: 0 }
    ],
    hof: [
      { r: '1st', gems: 50, gtp: 50, pp: 25, tokens: 0 },
      { r: '2nd', gems: 35, gtp: 35, pp: 20, tokens: 0 },
      { r: '3rd', gems: 25, gtp: 25, pp: 15, tokens: 0 },
      { r: '4th–5th', gems: 18, gtp: 18, pp: 10, tokens: 0 }
    ],
    goat: [
      { r: '1st', gems: 100, gtp: 100, pp: 75, tokens: 1 },
      { r: '2nd', gems: 75, gtp: 75, pp: 55, tokens: 1 },
      { r: '3rd', gems: 60, gtp: 60, pp: 45, tokens: 0 },
      { r: '4th–5th', gems: 45, gtp: 45, pp: 30, tokens: 0 }
    ]
  };

  function safeAnnouncementsState() {
    try {
      if (typeof LB !== 'undefined' && LB.state && LB.state.announcements) return LB.state.announcements;
    } catch {}
    return null;
  }

  function safeMonthlyState() {
    try {
      if (typeof LB !== 'undefined' && LB.state && LB.state.monthly) return LB.state.monthly;
    } catch {}
    return null;
  }

  function formatAnnDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return '';
    }
  }

  function formatResetCountdown(nextIso) {
    let targetMs = 0;
    if (nextIso) {
      const t = Date.parse(nextIso);
      if (!isNaN(t)) targetMs = t;
    }
    if (!targetMs) {
      const now = new Date();
      targetMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0);
    }
    const diffMs = Math.max(0, targetMs - Date.now());
    const totalHours = Math.floor(diffMs / 3600000);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days <= 0 && hours <= 0) return 'Resets soon';
    return `Resets in ${days}d ${hours}h`;
  }

  function monthlyDiffLabel(d) {
    const k = String(d || 'pro').toLowerCase();
    return k === 'goat' ? 'GOAT' : k === 'hof' ? 'Hall of Fame' : 'Pro';
  }

  function devBoardBannerHTML() {
    if (globalThis.__io || (typeof REPLAY !== 'undefined' && REPLAY)) return '';
    const ann = safeAnnouncementsState();
    if (!ann) return '';
    const items = Array.isArray(ann.items) ? ann.items : [];
    const lead = items.find(a => a && a.pinned) || items[0];
    if (!lead) return '';
    const unread = Math.max(0, ann.unread | 0);
    return `<button type="button" class="ann-banner" onclick="try{if(typeof LB!=='undefined'&&typeof LB.openAnnouncements==='function')LB.openAnnouncements();}catch{}">
      <span class="bub">${icon('megaphone')}</span>
      <div class="grow" style="min-width:0">
        <div class="ann-kicker">
          <span>Dev Message Board · Unleashed Gaming</span>
          ${unread > 0 ? `<span class="pill gold ann-dot">${unread > 1 ? `NEW · ${unread}` : 'NEW'}</span>` : ''}
        </div>
        <div class="t">${esc(lead.title || 'Latest Updates')}</div>
      </div>
      <span class="chev">›</span>
    </button>`;
  }

  function devBoardModalHTML() {
    const ann = safeAnnouncementsState();
    if (!ann || !ann.open) return '';
    const items = Array.isArray(ann.items) ? ann.items : [];
    return `<div class="ann-ov" role="dialog" aria-modal="true" aria-label="Dev Message Board">
      <div class="ann-bd" onclick="try{if(typeof LB!=='undefined'&&typeof LB.closeAnnouncements==='function')LB.closeAnnouncements();}catch{}"></div>
      <div class="ann-card">
        <div class="ann-hdr">
          <div class="grow" style="min-width:0">
            <div class="sh" style="margin:0">${icon('megaphone')} <span>DEV MESSAGE BOARD</span></div>
            <div class="sub" style="margin:2px 0 0;font-size:.78rem">Live updates from Unleashed Gaming</div>
          </div>
          <div class="row" style="gap:6px;flex-wrap:nowrap">
            <button type="button" class="ghost sm" onclick="try{if(typeof LB!=='undefined'&&typeof LB.loadAnnouncements==='function')LB.loadAnnouncements();}catch{}" ${ann.loading ? 'disabled' : ''}>${ann.loading ? '…' : 'Refresh'}</button>
            <button type="button" class="ghost sm" aria-label="Close Dev Message Board" onclick="try{if(typeof LB!=='undefined'&&typeof LB.closeAnnouncements==='function')LB.closeAnnouncements();}catch{}">${icon('x')}</button>
          </div>
        </div>
        ${ann.err ? `<div class="ev bad" style="margin:8px 0">${esc(ann.err)}</div>` : ''}
        <div class="ann-list">
          ${ann.loading && !items.length
            ? `<div class="sub" style="text-align:center;padding:24px 0">Loading announcements…</div>`
            : items.length
              ? items.map(a => {
                  const dateStr = formatAnnDate(a.created_at || a.published_at);
                  const bodyHtml = esc(String(a.body || '')).replace(/\r?\n/g, '<br>');
                  return `<article class="ann-item${a.pinned ? ' is-pinned' : ''}">
                    <div class="ann-meta">
                      ${a.pinned ? '<span class="pill gold ann-pin">PINNED</span>' : ''}
                      ${a.tag ? `<span class="pill" style="margin:0;font-size:.68rem">${esc(a.tag)}</span>` : ''}
                      ${dateStr ? `<span class="muted" style="margin-left:auto;font-size:.72rem">${esc(dateStr)}</span>` : ''}
                    </div>
                    <h3 class="ann-title">${esc(a.title || 'Update')}</h3>
                    <div class="ann-body">${bodyHtml}</div>
                    <div class="ann-author">— ${esc(a.author || 'Unleashed Gaming')}</div>
                  </article>`;
                }).join('')
              : `<div class="sub" style="text-align:center;padding:20px 0">No announcements right now. Check back soon!</div>`}
        </div>
      </div>
    </div>`;
  }

  function monthlyClaimBannerHTML() {
    const m = safeMonthlyState();
    if (!m) return '';
    const pending = Array.isArray(m.pending) ? m.pending : [];
    if (!pending.length && !m.msg) return '';
    if (!pending.length && m.msg) {
      return `<div class="card mlb-claim">
        <div class="ev good" style="margin:0">${icon('trophy', 'ici')} <span><b>${esc(m.msg)}</b></span></div>
      </div>`;
    }
    let totGems = 0, totGtp = 0, totPp = 0, totTok = 0;
    const rowsHtml = pending.map(p => {
      const rank = p.rank | 0;
      const diffLbl = monthlyDiffLabel(p.difficulty || p.diff);
      const g = p.gems | 0, gtp = p.gtp | 0, pp = p.pp | 0, tok = (p.tokens != null ? p.tokens : p.goat_tokens) | 0;
      totGems += g; totGtp += gtp; totPp += pp; totTok += tok;
      const parts = [];
      if (g > 0) parts.push(`+${g} Gems`);
      if (gtp > 0) parts.push(`+${gtp} GTP`);
      if (pp > 0) parts.push(`+${pp} PP`);
      if (tok > 0) parts.push(`+${tok} Token${tok === 1 ? '' : 's'}`);
      return `<div class="mlb-claim-item">
        <span class="pill gold" style="margin:0">#${rank || '?'} ${esc(diffLbl)}</span>
        <span class="grow" style="font-size:.82rem;font-weight:700">${esc(parts.join(' · '))}</span>
      </div>`;
    }).join('');
    const totals = [];
    if (totGems > 0) totals.push(`+${totGems} Gems`);
    if (totGtp > 0) totals.push(`+${totGtp} GTP`);
    if (totPp > 0) totals.push(`+${totPp} PP`);
    if (totTok > 0) totals.push(`+${totTok} GOAT Token${totTok === 1 ? '' : 's'}`);
    return `<div class="card mlb-claim">
      <div class="sh">${icon('trophy')} <span class="grow">Monthly Top-5 Rewards Ready!</span><span class="pill gold" style="margin:0">${pending.length} prize${pending.length === 1 ? '' : 's'}</span></div>
      <div class="mlb-claim-list">${rowsHtml}</div>
      ${totals.length ? `<div class="sub" style="margin:6px 0 10px">Total payout: <b class="gold">${esc(totals.join(' · '))}</b></div>` : ''}
      ${m.err ? `<div class="ev bad" style="margin:0 0 8px;font-size:.8rem">${esc(m.err)}</div>` : ''}
      <button type="button" class="wide" onclick="try{if(typeof LB!=='undefined'&&typeof LB.claimMonthlyRewards==='function')LB.claimMonthlyRewards();}catch{}" ${m.claiming ? 'disabled' : ''}>${m.claiming ? 'Claiming…' : 'Claim Monthly Rewards'}</button>
    </div>`;
  }

  function monthlyRewardsCardHTML(diff, myRank) {
    const key = String(diff || 'pro').toLowerCase();
    const diffLbl = monthlyDiffLabel(key);
    let table = null;
    try {
      if (typeof LB !== 'undefined' && LB.MONTHLY_REWARDS && Array.isArray(LB.MONTHLY_REWARDS[key])) {
        table = LB.MONTHLY_REWARDS[key];
      }
    } catch {}
    if (!table) table = FALLBACK_MONTHLY_REWARDS[key] || FALLBACK_MONTHLY_REWARDS.pro;
    const m = safeMonthlyState();
    const resetLabel = formatResetCountdown(m && m.next_payout_at);
    const rk = myRank != null && Number.isFinite(+myRank) ? (+myRank | 0) : 0;
    const inZone = rk >= 1 && rk <= 5;
    const activeRowIdx = rk === 1 ? 0 : rk === 2 ? 1 : rk === 3 ? 2 : (rk === 4 || rk === 5) ? 3 : -1;

    return `<div class="card mlb-card">
      <div class="sh">${icon('trophy')} <span class="grow">Monthly Top-5 Rewards · ${esc(diffLbl)}</span><span class="pill" style="margin:0;font-size:.7rem">${esc(resetLabel)}</span></div>
      <div class="${inZone ? 'ev gold' : 'sub'}" style="${inZone ? 'margin:6px 0 10px;font-weight:700;font-size:.82rem' : 'margin:4px 0 10px;font-size:.8rem'}">
        ${inZone
          ? `🔥 Currently #${rk} — in the Monthly Prize Zone!`
          : 'Finish Top 5 at month-end to earn monthly payouts — higher difficulties pay bigger rewards!'}
      </div>
      <div class="mlb-table">
        ${table.map((row, idx) => {
          const isMine = idx === activeRowIdx;
          const chips = [];
          if (row.gems > 0) chips.push(`<span>${icon('gem', 'ici')}+${row.gems}</span>`);
          if (row.gtp > 0) chips.push(`<span>${icon('gtp', 'ici')}+${row.gtp}</span>`);
          if (row.pp > 0) chips.push(`<span>${icon('prism', 'ici')}+${row.pp} PP</span>`);
          if (row.tokens > 0) chips.push(`<span class="gold">${icon('token', 'ici')}+${row.tokens} Token</span>`);
          return `<div class="mlb-row${isMine ? ' mine' : ''}">
            <b class="mlb-rank">${esc(row.r)}${isMine ? ' <span class="pill gold" style="margin:0 0 0 4px;font-size:.62rem">YOU</span>' : ''}</b>
            <div class="mlb-prizes">${chips.join('')}</div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  Object.assign(globalThis, {
    getCardById,
    shareIconSVG,
    bellIconSVG,
    shareTradingCard,
    shareStartingFive,
    openShareModal,
    closeShareModal,
    downloadSharePng,
    copyShareCode,
    shareModalHTML,
    refShareInvite,
    refCopyCode,
    refRedeemSubmit,
    refClaimNow,
    referralCardHTML,
    notifPromptEnable,
    notifPromptDismiss,
    notifOptInCardHTML,
    devBoardBannerHTML,
    devBoardModalHTML,
    monthlyClaimBannerHTML,
    monthlyRewardsCardHTML
  });
})();
