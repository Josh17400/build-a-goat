// ---------- Classic 2K Scoreboard SimCast Theater ----------
// Live ticking scoreboard, quarter clock, lead/run momentum graph, variable speed controls,
// Crunch Time Auto-1x, live Play-by-Play feed, live-updating 10-player Box Score & Series summary.

function scPbpBadge(ev){
  if(!ev)return'';
  const tag=ev.badge||(ev.clutch&&ev.made?'CLUTCH':ev.kind==='to'?'TO':ev.points===3?'3PT':ev.kind==='ft'?'FT':ev.made?'2PT':'');
  if(!tag)return'';
  const cls=tag==='CLUTCH'||tag==='3PT'||tag==='DUNK'?'gold':tag==='TO'||tag==='STL'?'bad':'';
  return`<span class="sc-pbp-tag pill ${cls}" style="margin:0;font-size:.66rem">${esc(tag)}</span>`;
}

function scFallbackSnapshot(st){
  const mb=st.matchBox;
  const games=(mb&&mb.games)||[];
  const gIdx=clamp(st.gameIdx|0,0,Math.max(0,games.length-1));
  const g=games[gIdx]||{game:1,scoreA:0,scoreB:0,qA:[0,0,0,0],qB:[0,0,0,0],boxA:[],boxB:[],highlights:[],winner:0,ot:0};
  let wA=0,wB=0;
  for(let i=0;i<=gIdx;i++){if(games[i].winner===0)wA++;else wB++;}
  return{
    gameIdx:gIdx,
    gameNum:g.game||(gIdx+1),
    totalGames:games.length,
    period:4+(g.ot||0),
    periodLabel:g.ot?'OT'+g.ot:'Q4',
    clockDs:0,
    clockStr:'0:00',
    scoreA:g.scoreA||0,
    scoreB:g.scoreB||0,
    qA:g.qA||[0,0,0,0],
    qB:g.qB||[0,0,0,0],
    seriesWinsA:wA,
    seriesWinsB:wB,
    isFinal:true,
    isSeriesFinal:gIdx>=games.length-1,
    isCrunch:false,
    crunchSlowed:false,
    speed:st.speed||1,
    paused:!!st.paused,
    autoCrunch:st.autoCrunch!==false,
    simTab:st.simTab||'pbp',
    run:null,
    diffs:[0,(g.scoreA||0)-(g.scoreB||0)],
    box:{boxA:g.boxA||[],boxB:g.boxB||[]},
    recentPbp:(g.highlights||[]).map(t=>({period:4,periodLabel:'FINAL',clockStr:'0:00',text:t,scoreA:g.scoreA,scoreB:g.scoreB}))
  };
}

function scBoxTableHTML(title,rows,isSeries){
  return`<div style="margin-top:10px">
    <div class="sh" style="margin-bottom:6px"><span>${esc(title)}</span></div>
    <div class="pscroll"><table class="ptab sc-box">
      <tr><th>POS</th><th>PLAYER</th><th>${isSeries?'PPG':'PTS'}</th><th>${isSeries?'RPG':'REB'}</th><th>${isSeries?'APG':'AST'}</th><th>${isSeries?'SPG':'STL'}</th><th>${isSeries?'BPG':'BLK'}</th><th>FG</th><th>3PT</th><th>FT</th></tr>
      ${(rows||[]).map(r=>`<tr>
        <td><b>${esc(r.slot||'')}</b></td>
        <td style="white-space:nowrap">${esc(r.name||'')}</td>
        <td><b>${isSeries?f1(r.ppg):r.pts}</b></td>
        <td>${isSeries?f1(r.rpg):r.reb}</td>
        <td>${isSeries?f1(r.apg):r.ast}</td>
        <td>${isSeries?f1(r.spg):r.stl}</td>
        <td>${isSeries?f1(r.bpg):r.blk}</td>
        <td>${r.fgm}-${r.fga}</td>
        <td>${r.tpm}-${r.tpa}</td>
        <td>${r.ftm}-${r.fta}</td>
      </tr>`).join('')}
    </table></div>
  </div>`;
}

function rankedTheaterHTML(){
  const st=rkState();
  const m=st.activeMatch,mb=st.matchBox;
  if(!m||!mb||!Array.isArray(mb.games)||!mb.games.length)return'';

  const games=mb.games;
  const snap=(typeof SimCast!=='undefined'&&typeof SimCast.liveSnapshot==='function'&&SimCast.liveSnapshot())||scFallbackSnapshot(st);
  const gIdx=clamp(snap.gameIdx!=null?snap.gameIdx:(st.gameIdx|0),0,games.length-1);
  const g=games[gIdx];
  const isFinal=!!snap.isFinal||!!st.revealAll;
  const seriesDone=!!snap.isSeriesFinal||!!st.revealAll||(gIdx>=games.length-1&&isFinal);
  const wA=snap.seriesWinsA!=null?snap.seriesWinsA:0;
  const wB=snap.seriesWinsB!=null?snap.seriesWinsB:0;

  const myName=(typeof LB!=='undefined'&&LB.state&&LB.state.profile&&LB.state.profile.display_name)||'Your Five';
  const oppName=(m.opponent&&m.opponent.display_name)||(st.opponent&&st.opponent.display_name)||'Opponent';
  const mode=m.mode||'rated';
  const isExh=mode==='exhibition';
  const wonSeries=mb.winner===0;

  const myPal=m.mySquad&&m.mySquad[0]&&typeof teamPaletteOf==='function'?teamPaletteOf(m.mySquad[0].peak?.team):{primary:'#ff8a1f'};
  const oppPal=m.oppSquad&&m.oppSquad[0]&&typeof teamPaletteOf==='function'?teamPaletteOf(m.oppSquad[0].peak?.team):{primary:'#6aa8ff'};
  const styleA=m.series&&m.series.teamA?rkStyleMeta(m.series.teamA.style).short:'Hybrid';
  const styleB=m.series&&m.series.teamB?rkStyleMeta(m.series.teamB.style).short:'Hybrid';

  const qA=Array.isArray(snap.qA)?snap.qA:[0,0,0,0];
  const qB=Array.isArray(snap.qB)?snap.qB:[0,0,0,0];
  const qCount=Math.max(4,qA.length,qB.length);
  const qHdrs=Array.from({length:qCount},(_,i)=>i<4?'Q'+(i+1):'OT'+(i-3));

  const pips=w=>`<div class="sc-series">${[0,1,2,3].map(i=>`<span style="width:8px;height:8px;border-radius:50%;background:${i<w?'var(--gold)':'#2a2f3d'};display:inline-block"></span>`).join('')}</div>`;
  const momSvg=typeof SimCast!=='undefined'&&typeof SimCast.momentumSVG==='function'
    ?SimCast.momentumSVG(snap.diffs||[0],340,96):'';

  const spd=snap.speed||st.speed||1;
  const paused=!!snap.paused;
  const autoCrunch=snap.autoCrunch!==false;
  const simTab=snap.simTab||st.simTab||'pbp';
  const perLabel=isFinal?(snap.period>4?'FINAL/'+(snap.period>5?(snap.period-4):'')+'OT':'FINAL'):(snap.periodLabel||'Q1');

  const eloDelta=m.elo?m.elo.delta:(m.mmrDelta!=null?m.mmrDelta:null);
  const nextMmr=m.elo?m.elo.nextMmr:(m.nextMmr!=null?m.nextMmr:null);
  const ppObj=m.pp&&typeof m.pp==='object'?m.pp:null;
  const ppTotal=ppObj?ppObj.total:(typeof m.ppEarned==='number'?m.ppEarned:null);
  const chemRes=m.chemResult||st.chemResult||null;

  // recentPbp is already ordered newest-first from SimCast.liveSnapshot()
  const pbpRows=Array.isArray(snap.recentPbp)?snap.recentPbp:[];
  const pbpTabHTML=`<div class="sc-pbp">
    ${pbpRows.length?pbpRows.map(ev=>{
      const clk=ev.clockStr||'';
      const per=ev.periodLabel||(ev.period!=null?(ev.period<=4?'Q'+ev.period:'OT'+(ev.period-4)):'');
      const sideCls=ev.offense===0?'is-you':ev.offense===1?'is-opp':'';
      const keyCls=ev.clutch||ev.badge==='3PT'||ev.badge==='DUNK'||ev.badge==='BLK'?'is-key':'';
      return`<div class="sc-pbp-row ${sideCls} ${keyCls}">
        <span class="sc-pbp-clk">${esc(per)} ${esc(clk)}</span>
        <div class="grow" style="min-width:0">
          ${scPbpBadge(ev)} <span>${esc(ev.text||'')}</span>
        </div>
        <b class="${ev.offense===0?'gold':''}" style="font-variant-numeric:tabular-nums;white-space:nowrap">${ev.scoreA??0}–${ev.scoreB??0}</b>
      </div>`;
    }).join(''):`<div class="sub" style="text-align:center;padding:14px 0">Waiting for tip-off…</div>`}
  </div>`;

  const boxObj=snap.box||{boxA:g.boxA||[],boxB:g.boxB||[]};
  const showSeriesAvg=seriesDone&&UI().rkViewGame==='series';
  const boxTabHTML=`<div>
    ${seriesDone?`<div class="row" style="gap:6px;margin-bottom:6px">
      <button class="${!showSeriesAvg?'':'ghost'} sm" onclick="rkSelectViewGame(${gIdx})">Game ${g.game}</button>
      <button class="${showSeriesAvg?'':'ghost'} sm" onclick="rkSelectViewGame('series')">Series Averages</button>
    </div>`:''}
    ${showSeriesAvg
      ?scBoxTableHTML(myName+' · Series Averages',mb.seriesStats[0],true)+scBoxTableHTML(oppName+' · Series Averages',mb.seriesStats[1],true)
      :scBoxTableHTML(myName+' · Game '+g.game,boxObj.boxA||[],false)+scBoxTableHTML(oppName+' · Game '+g.game,boxObj.boxB||[],false)}
  </div>`;

  const ms=m.matchup||(m.series&&m.series.teamA&&m.series.teamB&&typeof matchupSummary==='function'?matchupSummary(m.series.teamA.style,m.series.teamB.style):null);
  const seriesTabHTML=`<div class="sc-series-tab">
    <div class="sh" style="margin-bottom:6px">📅 <span class="grow">Best-of-7 Series Log</span><b>${wA}–${wB}</b></div>
    <div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap">
      ${games.map((gm,i)=>{
        const rev=st.revealAll||i<gIdx||(i===gIdx&&isFinal);
        const cur=i===gIdx;
        return`<span class="pill ${cur?'gold':''}" style="margin:0;font-variant-numeric:tabular-nums">G${i+1}: ${rev?`${gm.scoreA}–${gm.scoreB} (${gm.winner===0?'W':'L'})`:'—'}</span>`;
      }).join('')}
    </div>
    ${ms?`<div class="rk-edge ${ms.favor==='A'?'good':ms.favor==='B'?'bad':'neu'}" style="margin-bottom:10px">
      <div class="rk-edge-head"><b>${esc(ms.headline||'Matchup')}</b></div>
      <div class="rk-edge-desc">${esc(ms.reason||'')}</div>
    </div>`:''}
    ${seriesDone&&mb.mvp?`<div class="sc-mvp card" style="margin:8px 0">
      <div class="sh" style="margin-bottom:4px">🏅 <span class="grow">Series MVP</span><b class="gold">${mb.mvp.team===0?esc(myName):esc(oppName)}</b></div>
      <div class="sc-mvp-grid">
        <div style="font-weight:900;font-size:1.1rem">${esc(mb.mvp.name)} <span class="pill gold">${esc(mb.mvp.slot)}</span></div>
        <div class="gold" style="font-weight:800;font-size:.88rem;font-variant-numeric:tabular-nums">${f1(mb.mvp.ppg)} PPG · ${f1(mb.mvp.rpg)} RPG · ${f1(mb.mvp.apg)} APG · ${f1(mb.mvp.spg)} SPG · ${f1(mb.mvp.bpg)} BPG</div>
      </div>
    </div>`:''}
    ${seriesDone?`<div class="row" style="gap:6px;margin:10px 0;justify-content:center;flex-wrap:wrap">
      ${isExh?`<span class="pill">🏀 Exhibition Practice · 0 Energy / 0 MMR / 0 Chemistry</span>`
        :`${eloDelta!=null?`<span class="pill ${eloDelta>=0?'gold':'bad'}">${eloDelta>=0?'+':''}${eloDelta} MMR${nextMmr!=null?' → '+nextMmr:''}</span>`:''}
          ${ppTotal!=null?`<span class="pill gold rk-pp">${icon('prism','ici')}+${ppTotal} PP${ppObj&&ppObj.firstWinBonus?` (incl. +${ppObj.firstWinBonus} First Win)`:''}</span>`:''}
          ${chemRes&&!chemRes.skipped?`<span class="sc-chem-delta pill ${chemRes.delta>=0?'gold':'bad'}">Locker Room: ${chemRes.delta>=0?'+':''}${chemRes.delta} → ${esc(chemRes.label)} (${chemRes.after>=0?'+':''}${chemRes.after})${chemRes.before<0&&chemRes.after>=0?' · 🔥 Slump Broken!':''}</span>`:''}
          ${wonSeries&&!m.isAi?`<span class="pill" style="color:var(--green)">✅ +1 Ranked Win on all 5 cards</span>`:''}`}
    </div>`:''}
  </div>`;

  return`<div class="card sc-wrap">
    <div class="sh" style="margin-bottom:8px">🏀 <span class="grow">2K SimCast · ${isExh?'Exhibition':mode==='revenge'?'Revenge':'Rated Series'}</span><b>Game ${g.game} · Series ${wA}–${wB}</b></div>

    <div class="sc-bug">
      <div class="sc-team is-you" style="border-top:3px solid ${esc(myPal.primary)}">
        <div class="sc-tname">${esc(myName)}</div>
        <div class="muted" style="font-size:.7rem">${esc(styleA)}${g.aIsHome?' · HOME':''}</div>
        <div class="sc-score ${snap.scoreA>=snap.scoreB?'lead':''}">${snap.scoreA}</div>
        ${pips(wA)}
      </div>
      <div class="sc-clock ${snap.isCrunch&&!isFinal?'is-crunch':''}">
        <div class="sc-per">${esc(perLabel)}</div>
        <div class="sc-clk-val">${isFinal?'0:00':esc(snap.clockStr||'12:00')}</div>
        ${snap.isCrunch&&!isFinal?`<span class="pill gold" style="margin:4px 0 0;font-size:.66rem">⚡ CRUNCH</span>`:''}
      </div>
      <div class="sc-team is-opp" style="border-top:3px solid ${esc(oppPal.primary)}">
        <div class="sc-tname">${esc(oppName)}</div>
        <div class="muted" style="font-size:.7rem">${esc(styleB)}${!g.aIsHome?' · HOME':''}</div>
        <div class="sc-score ${snap.scoreB>snap.scoreA?'lead':''}">${snap.scoreB}</div>
        ${pips(wB)}
      </div>
    </div>

    <div class="pscroll" style="margin-top:8px">
      <table class="ptab sc-qtable">
        <tr><th>TEAM</th>${qHdrs.map(h=>`<th>${h}</th>`).join('')}<th>TOT</th></tr>
        <tr><td><b>${esc(myName)}</b></td>${qHdrs.map((_,i)=>`<td>${qA[i]??0}</td>`).join('')}<td><b class="${snap.scoreA>=snap.scoreB?'gold':''}">${snap.scoreA}</b></td></tr>
        <tr><td><b>${esc(oppName)}</b></td>${qHdrs.map((_,i)=>`<td>${qB[i]??0}</td>`).join('')}<td><b class="${snap.scoreB>snap.scoreA?'gold':''}">${snap.scoreB}</b></td></tr>
      </table>
    </div>

    ${momSvg?`<div class="sc-mom" style="margin-top:10px">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:4px">
        <span class="muted" style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em">Lead &amp; Momentum</span>
        ${snap.run&&snap.run.text?`<span class="sc-run pill gold" style="margin:0;font-size:.72rem">🔥 ${esc(snap.run.text)}</span>`:''}
      </div>
      ${momSvg}
    </div>`:''}

    ${!seriesDone?`<div class="sc-ctrl" style="margin-top:10px">
      ${!isFinal?`<div class="row" style="gap:6px;flex-wrap:wrap">
        <div class="seg sm sc-spd" style="flex:1;min-width:140px">
          <button class="${spd===1?'on':''}" onclick="scSetSpeed(1)">1×</button>
          <button class="${spd===2?'on':''}" onclick="scSetSpeed(2)">2×</button>
          <button class="${spd===4?'on':''}" onclick="scSetSpeed(4)">4×</button>
        </div>
        <button class="ghost sm" onclick="scTogglePause()">${paused?'▶ Play':'⏸ Pause'}</button>
      </div>
      <div class="sc-skip-row row" style="gap:6px;margin-top:6px">
        <button class="ghost sm grow" onclick="scSkipQuarter()">Skip Qtr</button>
        <button class="ghost sm grow" onclick="scSkipGame()">Skip Game</button>
        <button class="ghost sm grow" onclick="scSimSeries()">Sim Series</button>
      </div>
      <label class="sc-crunch">
        <input type="checkbox" ${autoCrunch?'checked':''} onchange="scToggleCrunch()">
        <span>Crunch Time Auto-1× (Q4 ≤ 2:00 within 8 pts)</span>
      </label>`
      :`<div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button onclick="scNextGame()">▶ Tip Off Game ${g.game+1}</button>
        <button class="ghost" onclick="scSimSeries()">⏭ Sim Rest of Series</button>
      </div>`}
    </div>`:`<div style="margin-top:10px">
      <div class="ev ${wonSeries?'good':'bad'}" style="margin:0 0 8px;justify-content:center;font-weight:800;font-size:1rem">
        ${wonSeries?`🏆 SERIES VICTORY! ${esc(myName)} wins ${mb.winsA}–${mb.winsB}!`:`💔 SERIES DEFEAT · ${esc(oppName)} wins ${mb.winsB}–${mb.winsA}`}
      </div>
      ${simTab!=='series'?`<div class="row" style="gap:6px;margin-bottom:8px;justify-content:center;flex-wrap:wrap">
        ${mb.mvp?`<span class="pill gold">🏅 MVP: ${esc(mb.mvp.name)} (${f1(mb.mvp.ppg)}/${f1(mb.mvp.rpg)}/${f1(mb.mvp.apg)})</span>`:''}
        ${!isExh&&eloDelta!=null?`<span class="pill ${eloDelta>=0?'gold':'bad'}">${eloDelta>=0?'+':''}${eloDelta} MMR</span>`:''}
        ${!isExh&&ppTotal!=null?`<span class="pill gold rk-pp">${icon('prism','ici')}+${ppTotal} PP</span>`:''}
        ${!isExh&&chemRes&&!chemRes.skipped?`<span class="sc-chem-delta pill ${chemRes.delta>=0?'gold':'bad'}">Chem ${chemRes.delta>=0?'+':''}${chemRes.delta} → ${esc(chemRes.label)}</span>`:''}
      </div>`:''}
      <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button onclick="rkClearMatch();rkScoutOpp(${isExh})">${isExh?'🏀 New Exhibition':'🔥 New Matchup'}</button>
        <button class="ghost" onclick="rkClearMatch();rkSetTab('squad')">◀ Starting 5</button>
      </div>
    </div>`}

    <div class="seg sm sc-tabs" style="margin:12px 0 8px">
      <button class="${simTab==='pbp'?'on':''}" onclick="scSetTab('pbp')">Play-by-Play</button>
      <button class="${simTab==='box'?'on':''}" onclick="scSetTab('box')">Box Score</button>
      <button class="${simTab==='series'?'on':''}" onclick="scSetTab('series')">Series${seriesDone?' & MVP':''}</button>
    </div>

    ${simTab==='pbp'?pbpTabHTML:simTab==='box'?boxTabHTML:seriesTabHTML}
  </div>`;
}
