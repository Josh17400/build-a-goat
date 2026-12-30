// ---------- Live View Broadcast Theater ----------
// Live ticking scoreboard, quarter clock, lead/run momentum graph, variable speed controls,
// Crunch Time Auto-1x, live Play-by-Play feed, live-updating 10-player Box Score & Series summary.

let _lastRvRankedWinKey=null;

function scPbpBadge(ev){
  if(!ev)return'';
  const tag=ev.badge||(ev.clutch&&ev.made?'CLUTCH':ev.kind==='to'?'TO':ev.points===3?'3PT':ev.kind==='ft'?'FT':ev.made?'2PT':'');
  if(!tag)return'';
  const cls=tag==='CLUTCH'||tag==='3PT'||tag==='DUNK'?'gold':tag==='TO'||tag==='STL'?'bad':'';
  return`<span class="sc-pbp-tag pill ${cls}" style="margin:0;font-size:.66rem">${esc(tag)}</span>`;
}

function scFlowFallback(diffs){
  const ds=Array.isArray(diffs)&&diffs.length?diffs:[0];
  let maxLeadA=0,maxLeadB=0,leadChanges=0,ties=0,prevSign=0;
  for(let i=0;i<ds.length;i++){
    const d=+ds[i]||0;
    if(d>maxLeadA)maxLeadA=d;
    if(-d>maxLeadB)maxLeadB=-d;
    const s=d>0?1:d<0?-1:0;
    if(i>0&&s===0&&prevSign!==0)ties++;
    if(s!==0){
      if(prevSign!==0&&s!==prevSign)leadChanges++;
      prevSign=s;
    }
  }
  const win=ds.slice(-9);
  const swing=win.length>=2?(+win[win.length-1]||0)-(+win[0]||0):(+ds[ds.length-1]||0);
  const momentum=clamp(Math.round(swing*8),-100,100);
  return{maxLeadA,maxLeadB,leadChanges,ties,momentum};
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
  if(seriesDone&&wonSeries&&mode==='rated'&&!REPLAY&&!globalThis.__io&&typeof rvTry==='function'){
    const winKey=String(m.id||m.seed||`${oppName}|${mb.winsA}-${mb.winsB}|${m.elo?m.elo.nextMmr:''}`);
    if(winKey!==_lastRvRankedWinKey){_lastRvRankedWinKey=winKey;rvTry('ranked_win');}
  }

  const myPal=m.mySquad&&m.mySquad[0]&&typeof teamPaletteOf==='function'?teamPaletteOf(m.mySquad[0].peak?.team):{primary:'#ff8a1f'};
  const oppPal=m.oppSquad&&m.oppSquad[0]&&typeof teamPaletteOf==='function'?teamPaletteOf(m.oppSquad[0].peak?.team):{primary:'#6aa8ff'};
  const styleIdA=(m.series&&m.series.teamA&&m.series.teamA.style)||'hybrid';
  const styleIdB=(m.series&&m.series.teamB&&m.series.teamB.style)||'hybrid';
  const styleA=rkStyleMeta(styleIdA).short;
  const styleB=rkStyleMeta(styleIdB).short;
  const styleIcA=typeof styleIcon==='function'?styleIcon(styleIdA,'ici'):'';
  const styleIcB=typeof styleIcon==='function'?styleIcon(styleIdB,'ici'):'';

  const qA=Array.isArray(snap.qA)?snap.qA:[0,0,0,0];
  const qB=Array.isArray(snap.qB)?snap.qB:[0,0,0,0];
  const qCount=Math.max(4,qA.length,qB.length);
  const qHdrs=Array.from({length:qCount},(_,i)=>i<4?'Q'+(i+1):'OT'+(i-3));

  const colA=(myPal&&myPal.primary)||'#ffb340';
  const colB=(oppPal&&oppPal.primary)||'#6aa8ff';
  const pips=w=>`<div class="sc-series">${[0,1,2,3].map(i=>`<span style="width:8px;height:8px;border-radius:50%;background:${i<w?'var(--gold)':'#2a2f3d'};display:inline-block"></span>`).join('')}</div>`;
  const momSvg=typeof SimCast!=='undefined'&&typeof SimCast.momentumSVG==='function'
    ?SimCast.momentumSVG(snap.diffs||[0],340,128,{teamA:myName,teamB:oppName,colA,colB,period:snap.period,isFinal}):'';
  const flow=snap.flow&&typeof snap.flow==='object'?snap.flow:scFlowFallback(snap.diffs);
  const momVal=clamp(Math.round(+flow.momentum||0),-100,100);
  const momPct=clamp(50+momVal*0.45,5,95);
  const liveDiff=(snap.scoreA||0)-(snap.scoreB||0);
  const flowBadge=snap.run&&snap.run.text
    ?`<span class="sc-run pill gold" style="margin:0;font-size:.72rem;white-space:nowrap;flex:none;display:inline-flex;align-items:center;gap:4px">${icon('flame','ici')}<span>${esc(snap.run.text)}</span></span>`
    :liveDiff===0
      ?`<span class="pill" style="margin:0;font-size:.7rem;white-space:nowrap;flex:none">TIED</span>`
      :liveDiff>0
        ?`<span class="pill gold" style="margin:0;font-size:.7rem;white-space:nowrap;flex:none">YOUR LEAD +${liveDiff}</span>`
        :`<span class="pill bad" style="margin:0;font-size:.7rem;white-space:nowrap;flex:none">OPP LEAD +${Math.abs(liveDiff)}</span>`;
  const shortA=myName.length>12?myName.slice(0,11)+'…':myName;
  const shortB=oppName.length>12?oppName.slice(0,11)+'…':oppName;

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
          ${chemRes&&!chemRes.skipped?`<span class="sc-chem-delta pill ${chemRes.delta>=0?'gold':'bad'}">Locker Room: ${chemRes.before} → ${chemRes.after}/100 (${chemRes.delta>=0?'+':''}${chemRes.delta}) · ${esc(chemRes.label)}${chemRes.before<50&&chemRes.after>=50?' · 🔥 Slump Broken!':''}</span>`:''}
          ${wonSeries&&!m.isAi?`<span class="pill" style="color:var(--green)">✅ +1 Ranked Win on all 5 cards</span>`:''}`}
    </div>`:''}
  </div>`;

  return`<div class="card sc-wrap">
    <div class="sh" style="margin-bottom:8px">${icon('tv')} <span class="grow">Live View · ${isExh?'Exhibition':mode==='revenge'?'Revenge':'Rated Series'}</span><b>Game ${g.game} · Series ${wA}–${wB}</b></div>

    <div class="sc-bug">
      <div class="sc-team is-you" style="border-top:3px solid ${esc(myPal.primary)}">
        <div class="sc-tname">${esc(myName)}</div>
        <div class="muted" style="font-size:.7rem;display:inline-flex;align-items:center;justify-content:center;gap:3px">${styleIcA}<span>${esc(styleA)}${g.aIsHome?' · HOME':''}</span></div>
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
        <div class="muted" style="font-size:.7rem;display:inline-flex;align-items:center;justify-content:center;gap:3px">${styleIcB}<span>${esc(styleB)}${!g.aIsHome?' · HOME':''}</span></div>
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
      <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:nowrap;gap:8px;margin-bottom:6px">
        <span style="display:inline-flex;align-items:center;gap:5px;font-size:.74rem;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--tx2);white-space:nowrap">${icon('ball','ici')}<span>GAME FLOW</span></span>
        ${flowBadge}
      </div>
      <div class="sc-tug" style="margin-bottom:7px">
        <div class="row" style="justify-content:space-between;align-items:center;font-size:.66rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;margin-bottom:3px">
          <span style="color:${esc(colA)}">${esc(shortA)}</span>
          <span class="muted">MOMENTUM</span>
          <span style="color:${esc(colB)}">${esc(shortB)}</span>
        </div>
        <div style="position:relative;height:7px;border-radius:999px;overflow:hidden;background:${esc(colB)};box-shadow:inset 0 1px 2px rgba(0,0,0,.55)">
          <div style="position:absolute;left:0;top:0;bottom:0;width:${momPct.toFixed(1)}%;background:${esc(colA)};transition:width .25s ease"></div>
          <span style="position:absolute;left:50%;top:0;bottom:0;width:1.5px;background:rgba(255,255,255,.75);transform:translateX(-50%)"></span>
          <span style="position:absolute;left:${momPct.toFixed(1)}%;top:50%;width:9px;height:9px;border-radius:50%;background:#fff;border:1.5px solid #12151d;transform:translate(-50%,-50%);box-shadow:0 0 6px rgba(255,255,255,.7)"></span>
        </div>
      </div>
      ${momSvg}
      <div class="sc-flow-stats" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:7px">
        <div class="pill" style="margin:0;justify-content:center;flex-direction:column;gap:1px;padding:4px 6px;border-radius:10px;font-size:.68rem"><span class="muted" style="font-size:.62rem;text-transform:uppercase;letter-spacing:.04em">Best Lead</span><span style="font-variant-numeric:tabular-nums"><b style="color:${esc(colA)}">+${flow.maxLeadA||0}</b><span class="muted"> / </span><b style="color:${esc(colB)}">-${flow.maxLeadB||0}</b></span></div>
        <div class="pill" style="margin:0;justify-content:center;flex-direction:column;gap:1px;padding:4px 6px;border-radius:10px;font-size:.68rem"><span class="muted" style="font-size:.62rem;text-transform:uppercase;letter-spacing:.04em">Lead Changes</span><b style="font-variant-numeric:tabular-nums">${flow.leadChanges||0}</b></div>
        <div class="pill" style="margin:0;justify-content:center;flex-direction:column;gap:1px;padding:4px 6px;border-radius:10px;font-size:.68rem"><span class="muted" style="font-size:.62rem;text-transform:uppercase;letter-spacing:.04em">Times Tied</span><b style="font-variant-numeric:tabular-nums">${flow.ties||0}</b></div>
      </div>
    </div>`:''}

    ${!seriesDone?`<div class="sc-ctrl" style="margin-top:10px">
      ${!isFinal?`<div class="row" style="gap:6px;flex-wrap:wrap">
        <div class="seg sm sc-spd" style="flex:1;min-width:140px">
          <button class="${spd===1?'on':''}" onclick="scSetSpeed(1)">1×</button>
          <button class="${spd===2?'on':''}" onclick="scSetSpeed(2)">2×</button>
          <button class="${spd===4?'on':''}" onclick="scSetSpeed(4)">4×</button>
        </div>
        <button class="ghost sm" onclick="scTogglePause()">${icon(paused?'play':'pause','ici')} ${paused?'Play':'Pause'}</button>
      </div>
      <label class="sc-crunch">
        <input type="checkbox" ${autoCrunch?'checked':''} onchange="scToggleCrunch()">
        <span>Crunch Time Auto-1× (Q4 ≤ 2:00 within 8 pts)</span>
      </label>`
      :`<button class="wide" onclick="scNextGame()">${icon('play','ici')} Tip Off Game ${g.game+1}</button>`}
    </div>`:`<div style="margin-top:10px">
      <div class="ev ${wonSeries?'good':'bad'}" style="margin:0 0 8px;justify-content:center;font-weight:800;font-size:1rem">
        ${wonSeries?`🏆 SERIES VICTORY! ${esc(myName)} wins ${mb.winsA}–${mb.winsB}!`:`💔 SERIES DEFEAT · ${esc(oppName)} wins ${mb.winsB}–${mb.winsA}`}
      </div>
      ${simTab!=='series'?`<div class="row" style="gap:6px;margin-bottom:8px;justify-content:center;flex-wrap:wrap">
        ${mb.mvp?`<span class="pill gold">🏅 MVP: ${esc(mb.mvp.name)} (${f1(mb.mvp.ppg)}/${f1(mb.mvp.rpg)}/${f1(mb.mvp.apg)})</span>`:''}
        ${!isExh&&eloDelta!=null?`<span class="pill ${eloDelta>=0?'gold':'bad'}">${eloDelta>=0?'+':''}${eloDelta} MMR</span>`:''}
        ${!isExh&&ppTotal!=null?`<span class="pill gold rk-pp">${icon('prism','ici')}+${ppTotal} PP</span>`:''}
        ${!isExh&&chemRes&&!chemRes.skipped?`<span class="sc-chem-delta pill ${chemRes.delta>=0?'gold':'bad'}">Chem ${chemRes.before} → ${chemRes.after}/100 (${chemRes.delta>=0?'+':''}${chemRes.delta}) · ${esc(chemRes.label)}</span>`:''}
      </div>`:''}
      ${!isExh&&ppTotal>0?(m.ppDoubled
        ?`<div class="ev good" style="margin:10px 0;justify-content:center">${icon('check','ici')} <b>Prism Points Doubled! (+${ppTotal*2} PP total)</b></div>`
        :(typeof bonusAvailable==='function'&&bonusAvailable('ranked_double_pp')
          ?`<button class="wide" style="margin-top:10px" onclick="openBonusSheet('ranked_double_pp')">${icon('prism','ici')} Double Prism Points (+${ppTotal} PP · ${bonusViaLabel('ranked_double_pp')})</button><div class="note" style="text-align:center;margin:4px 0 10px">Watch a short ad or spend 1 GOAT Token — available on wins &amp; losses!</div>`
          :'')):''}
      <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button onclick="rkClearMatch();rkScoutOpp(${isExh})">${isExh?`${icon('ball','ici')} New Exhibition`:`${icon('swords','ici')} Find Opponent`}</button>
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
