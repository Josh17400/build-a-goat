// ---------- Weekly Featured Challenge Hub & Trophy Case UI ----------
// 3 tabs: This Week's Challenge (rules, medal thresholds, scored/practice CTAs),
// Weekly Leaderboard (WEEKLY client), and Trophy Case (weeklyTrophySVG showcase).

function wkState(){
  if(typeof WEEKLY!=='undefined'&&WEEKLY.state)return WEEKLY.state;
  const u=UI();
  if(!u.wkFallback)u.wkFallback={loading:false,err:'',board:[],me:null,tab:'play'};
  return u.wkFallback;
}

function wkSetTab(t){
  const st=wkState();
  st.tab=t;st.err='';
  if(t==='board'&&typeof WEEKLY!=='undefined'&&typeof WEEKLY.refresh==='function')WEEKLY.refresh();
  render();scrollTo(0,0);
}

function wkTrophyImg(challengeId,medal,size){
  if(typeof weeklyTrophySVG==='function')return weeklyTrophySVG(challengeId,medal||'gold',size||64);
  return`<div style="width:${size||64}px;height:${size||64}px;display:grid;place-items:center;border-radius:14px;background:var(--bg2);border:1px solid var(--line2)">${icon('trophy','c-gold')}</div>`;
}

function wkMedalPill(medal){
  if(!medal)return'<span class="pill">No Medal</span>';
  const map={bronze:['🥉 Bronze',''],silver:['🥈 Silver',''],gold:['🥇 Gold','gold'],champion:['👑 Champion','gold']};
  const[lbl,cls]=map[medal]||[medal,''];
  return`<span class="pill ${cls}">${lbl}</span>`;
}

function wkPlayTabHTML(){
  const cur=typeof currentWeekly==='function'?currentWeekly():{weekId:todayKey(),id:'short_king',challenge:WEEKLY_CHALLENGES[0]};
  const ch=cur.challenge;
  const rec=typeof weeklyRecord==='function'?weeklyRecord(cur.weekId):{attempts:0,bestScore:0,bestMedal:null};
  const left=Math.max(0,(typeof WEEKLY_ATTEMPTS_MAX!=='undefined'?WEEKLY_ATTEMPTS_MAX:3)-(rec.attempts||0));
  const thr=ch.medals||{bronze:500,silver:1000,gold:2000,champion:3000};
  const medalRows=[
    ['bronze','Bronze',thr.bronze,`+${WEEKLY_MEDAL_GEMS.bronze} Gems`],
    ['silver','Silver',thr.silver,`+${WEEKLY_MEDAL_GEMS.silver} Gems`],
    ['gold','Gold',thr.gold,`+${WEEKLY_MEDAL_GEMS.gold} Gems + 🐐 Token`],
    ['champion','Champion',thr.champion,`+${WEEKLY_MEDAL_GEMS.champion} Gems + 🐐 Token`]
  ];

  return`<div class="card wk-hero">
    <div class="row" style="align-items:center;gap:14px;flex-wrap:nowrap">
      <div class="wk-trophy-wrap" style="flex:none">${wkTrophyImg(ch.id,rec.bestMedal||'gold',78)}</div>
      <div class="grow">
        <div class="sh" style="margin-bottom:4px">🎯 <span class="grow">Week of ${esc(cur.weekId)}</span><b class="gold">${left}/${WEEKLY_ATTEMPTS_MAX} Scored Left</b></div>
        <div class="pn" style="margin:0 0 4px">${esc(ch.name)}</div>
        <div class="sub">${esc(ch.desc)}</div>
      </div>
    </div>
    <div class="ev gold" style="margin-top:10px">📋 <span><b>Rules &amp; Constraints:</b> ${esc(ch.rulesText)}</span></div>
    <div class="stat3" style="margin-top:10px">
      <div class="stat"><b>${rec.bestScore?rec.bestScore.toLocaleString():'—'}</b>BEST SCORE</div>
      <div class="stat"><b>${rec.bestMedal?rec.bestMedal.toUpperCase():'NONE'}</b>BEST MEDAL</div>
      <div class="stat"><b>${rec.attempts}/${WEEKLY_ATTEMPTS_MAX}</b>ATTEMPTS</div>
    </div>
    <div style="margin-top:12px">
      <div class="sh" style="margin-bottom:6px">🏅 <span class="grow">Medal Targets &amp; Rewards</span><span class="muted" style="text-transform:none;letter-spacing:0">+${WEEKLY_MEDAL_GEMS.qualify} Gems for qualifying</span></div>
      <div class="wk-medals" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        ${medalRows.map(([k,lbl,pts,rw])=>{
          const got=rec.bestMedal&&weeklyMedalRank(rec.bestMedal)>=weeklyMedalRank(k);
          return`<div class="wk-medal-card ${got?'got':''}" style="background:var(--bg2);border:1px solid ${got?'rgba(255,200,74,.45)':'var(--line)'};border-radius:12px;padding:10px">
            <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${lbl}</b><span class="${got?'good':'gold'}" style="font-weight:800">${got?'✅ ':''}${pts.toLocaleString()}</span></div>
            <div class="muted" style="font-size:.76rem;margin-top:3px">${rw}</div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px">
      <button onclick="if(typeof APP_ROUTE!=='undefined'){APP_ROUTE.mode='career';APP_ROUTE.returnTo=null;}wkStartChallenge(false)" ${left<=0?'disabled':''}>🎯 Start Scored Run (${left} left)</button>
      <button class="ghost" onclick="if(typeof APP_ROUTE!=='undefined'){APP_ROUTE.mode='career';APP_ROUTE.returnTo=null;}wkStartChallenge(true)">🏀 Practice Run</button>
    </div>
    <div class="note" style="margin-top:8px">Scored runs use the shared weekly seed on Pro with zero perks. Practice runs are unlimited and don't spend attempts.</div>
  </div>
  <details class="card">
    <summary>🗓️ 8-Week Challenge Rotation</summary>
    <div style="margin-top:8px">${WEEKLY_CHALLENGES.map(c=>`<div class="ev ${c.id===ch.id?'gold':''}" style="padding:4px 0">
      <span><b>${esc(c.name)}</b>${c.id===ch.id?' <span class="pill gold">This Week</span>':''}<br><small class="muted">${esc(c.rulesText)}</small></span>
    </div>`).join('')}</div>
  </details>`;
}

function wkBoardTabHTML(st){
  const cur=typeof currentWeekly==='function'?currentWeekly():{weekId:todayKey(),challenge:WEEKLY_CHALLENGES[0]};
  const rows=Array.isArray(st.board)?st.board:[];
  const me=st.me||null;
  const meId=typeof LB!=='undefined'&&LB.state&&LB.state.profile&&LB.state.profile.player_id;
  const inTop=me&&rows.some(r=>r.player_id===me.player_id);

  const rowHTML=(r,i)=>{
    const rk=r.rank||(i+1);
    const mine=(meId&&r.player_id===meId)||!!r.isMe;
    const rkCls=rk===1?'r1':rk===2?'r2':rk===3?'r3':'';
    const lo=mine&&typeof cosmeticLoadout==='function'?cosmeticLoadout():null;
    const fr=r.equipped_frame||(lo&&lo.frame)||null;
    const ti=r.equipped_title||(lo&&lo.title)||null;
    const av=r.equipped_cosmetics||(lo&&lo.avatar)||[];
    const L=r.avatar_look&&typeof r.avatar_look==='object'?r.avatar_look:{skin:4,hair:1,hc:0,fh:0,face:0,head:0,arms:0,jew:0,guard:0,jer:0,trim:0,js:0,num:23};
    const avEl=typeof framedAvatar==='function'?framedAvatar(L,24,42,{frameId:fr,cosmetics:av,bg:1,compact:true}):avatar(L,24,42,1);
    return`<div class="lbrow ${mine?'mine':''}">
      <div class="lbrank ${rkCls}">#${rk}</div>
      <div class="lbav">${avEl}</div>
      <div class="grow" style="min-width:0">
        <div class="hname"><b>${esc(r.display_name||'Player')}${mine?' <span class="gold">(you)</span>':''}</b></div>
        ${ti&&typeof prestigeTitleHTML==='function'?`<div style="margin:2px 0">${prestigeTitleHTML(ti)}</div>`:''}
        <div class="hstats" style="margin-top:2px">${wkMedalPill(r.medal)}${r.build_name?`<span>${esc(r.build_name)}</span>`:''}</div>
      </div>
      <div class="lbscore"><b>${Number(r.score||0).toLocaleString()}</b><small>PTS</small></div>
    </div>`;
  };

  return`<div class="card">
    <div class="sh">🏆 <span class="grow">${esc(cur.challenge.name)} · Leaderboard</span><button class="ghost sm" style="min-height:28px;padding:4px 10px;font-size:.76rem" onclick="typeof WEEKLY!=='undefined'&&WEEKLY.refresh()">🔄</button></div>
    <div class="sub">Week of ${esc(cur.weekId)} · Highest scored challenge run per player.</div>
    ${st.loading&&!rows.length?`<div class="sub" style="text-align:center;padding:16px 0">Loading Weekly Leaderboard…</div>`
      :rows.length?`<div class="lblist" style="margin-top:8px">${rows.map(rowHTML).join('')}${me&&!inTop?`<div class="lbsep">Your Rank</div>${rowHTML(me,0)}`:''}</div>`
      :`<div class="note" style="padding:12px 0">No weekly runs posted yet. Complete a scored run to set the pace!</div>`}
  </div>`;
}

function wkTrophiesTabHTML(){
  const list=typeof trophyCase==='function'?trophyCase():[];
  const bestByChallenge={};
  for(const t of list){
    if(!t||!t.challengeId)continue;
    const prev=bestByChallenge[t.challengeId];
    if(!prev||weeklyMedalRank(t.medal)>weeklyMedalRank(prev.medal))bestByChallenge[t.challengeId]=t;
  }
  const goldCount=list.filter(t=>t&&(t.medal==='gold'||t.medal==='champion')).length;

  return`<div class="card wk-trophies">
    <div class="sh">🏆 <span class="grow">Trophy Case</span><b class="gold">${list.length} earned · ${goldCount} Gold+</b></div>
    ${list.length?`<div class="wk-trophy-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-top:8px">
      ${list.map(t=>`<div class="wk-trophy-card" style="background:var(--bg2);border:1px solid var(--line);border-radius:14px;padding:12px 10px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px">
        ${wkTrophyImg(t.challengeId,t.medal,68)}
        <div style="font-weight:800;font-size:.86rem">${esc(t.name||weeklyChallengeById(t.challengeId).name)}</div>
        ${wkMedalPill(t.medal)}
        <div class="muted" style="font-size:.74rem">Score <b>${Number(t.score||0).toLocaleString()}</b> · ${esc(t.weekId||'')}</div>
      </div>`).join('')}
    </div>`
    :`<div class="sub" style="text-align:center;padding:16px 0">No weekly trophies yet. Earn Bronze, Silver, Gold, or Champion in a scored Weekly Challenge to display your hardware here!</div>`}
  </div>
  <div class="card">
    <div class="sh">🗓️ <span class="grow">All 8 Challenge Trophies</span><b>${Object.keys(bestByChallenge).length}/8 collected</b></div>
    <div class="wk-trophy-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:8px">
      ${WEEKLY_CHALLENGES.map(c=>{
        const got=bestByChallenge[c.id];
        return`<div style="background:var(--bg2);border:1px solid ${got?'rgba(255,200,74,.35)':'var(--line)'};border-radius:12px;padding:10px 8px;text-align:center;opacity:${got?1:.45};display:flex;flex-direction:column;align-items:center;gap:5px">
          ${wkTrophyImg(c.id,got?got.medal:'bronze',52)}
          <div style="font-weight:700;font-size:.78rem">${esc(c.name)}</div>
          <small class="muted">${got?got.medal.toUpperCase():'Locked'}</small>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function weeklyHTML(){
  const st=wkState();
  const tab=st.tab||'play';
  const tabs=[['play','This Week'],['board','Leaderboard'],['trophies','Trophy Case']];
  return`<div class="seg wk-tabs" style="margin:6px 0 10px">${tabs.map(([k,l])=>`<button class="${tab===k?'on':''}" onclick="wkSetTab('${k}')">${l}</button>`).join('')}</div>
  ${st.notice?`<div class="ev good" style="margin:6px 2px">✅ ${esc(st.notice)}</div>`:''}
  ${st.err?`<div class="ev bad" style="margin:6px 2px">⚠️ ${esc(st.err)}</div>`:''}
  ${tab==='play'?wkPlayTabHTML():tab==='board'?wkBoardTabHTML(st):wkTrophiesTabHTML()}`;
}
