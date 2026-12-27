// ---------- Classic 2K SimCast Playback Engine (SimCast) ----------
// Drives live broadcast scoreboard, ticking decisecond clock, lead/run momentum graph,
// live Play-by-Play feed, and 100%-reconciled live 10-player Box Score over canonical simEvents.
// Pure presentation playback: never mutates outcomes, Elo, Prism Points, or career RNG.
const SimCast=(()=>{
  const CADENCE={1:650,2:300,4:110};
  let timer=null;
  let savedSpeed=null;
  let crunchActive=false;
  let visBound=false;
  let wasPlayingBeforeHide=false;

  const isHeadless=()=>!!globalThis.__io||!!globalThis.__witnessApi||(typeof document!=='undefined'&&document.documentElement.classList.contains('wt'));
  const safeRender=()=>{if(typeof render==='function')render();};

  function getState(){
    return typeof RANKED!=='undefined'&&RANKED&&RANKED.state?RANKED.state:null;
  }

  function playCue(name){
    if(isHeadless())return;
    try{
      if(typeof sndFx==='function'){sndFx(name);return;}
      if(typeof SND!=='undefined'&&typeof SND.play==='function')SND.play(name);
    }catch(e){}
  }

  function bindVisibility(){
    if(visBound||typeof document==='undefined'||typeof document.addEventListener!=='function')return;
    visBound=true;
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){
        wasPlayingBeforeHide=!!timer;
        stop();
      }else if(wasPlayingBeforeHide){
        wasPlayingBeforeHide=false;
        const st=getState();
        if(st&&!st.paused&&!st.revealAll&&currentGame())start();
      }
    });
  }

  function currentGame(){
    const st=getState();
    if(!st||!st.activeMatch||!st.matchBox||!Array.isArray(st.matchBox.games)||!st.matchBox.games.length)return null;
    const games=st.matchBox.games;
    const gIdx=clamp(st.gameIdx|0,0,games.length-1);
    const gm=games[gIdx];
    const m=st.activeMatch;
    const teamA=(m.series&&m.series.teamA)||m.mySquad;
    const teamB=(m.series&&m.series.teamB)||m.oppSquad;
    let simEvents=Array.isArray(gm.simEvents)?gm.simEvents:null;
    if(!simEvents&&m.series&&m.series.games&&m.series.games[gIdx]&&Array.isArray(m.series.games[gIdx].simEvents)){
      simEvents=m.series.games[gIdx].simEvents;
    }
    if(!simEvents&&typeof buildGameEvents==='function'&&m.series&&m.series.games&&m.series.games[gIdx]){
      simEvents=buildGameEvents(m.matchId,gm.game,m.series.games[gIdx],teamA,teamB);
      gm.simEvents=simEvents;
    }
    return{
      game:gm,
      gameIdx:gIdx,
      totalGames:games.length,
      simEvents:simEvents||[],
      teamA,
      teamB,
      match:m
    };
  }

  function revealedEvents(){
    const cur=currentGame();
    if(!cur)return[];
    const st=getState();
    const evs=cur.simEvents;
    if(!evs.length)return[];
    if(st&&st.revealAll)return evs.slice();
    const idx=st&&st.eventIdx!=null?clamp(st.eventIdx|0,-1,evs.length-1):0;
    return idx<0?[]:evs.slice(0,idx+1);
  }

  function eventBadge(e){
    if(!e)return'';
    if(e.kind==='to')return e.stealer>=0?'STL':'TO';
    if(e.kind==='ft')return'FT';
    if(e.made){
      if(e.clutch)return'CLUTCH';
      if(e.is3)return'3PT';
      if(e.shotType==='dunk'||e.shotType==='putback')return'DUNK';
      return'FG';
    }
    if(e.blocker>=0)return'BLK';
    return e.isOreb?'OREB':'REB';
  }

  function computeRun(evs){
    if(!evs.length)return{team:-1,ptsA:0,ptsB:0,unanswered:0,text:''};
    // Track recent scoring window (last 10 scoring plays) and current unanswered burst
    let unansweredTeam=-1,unansweredPts=0;
    for(let i=evs.length-1;i>=0;i--){
      const e=evs[i];
      if(!e||!(e.points>0))continue;
      if(unansweredTeam<0){unansweredTeam=e.offense;unansweredPts=e.points;}
      else if(e.offense===unansweredTeam)unansweredPts+=e.points;
      else break;
    }
    if(unansweredPts>=8){
      return{team:unansweredTeam,ptsA:unansweredTeam===0?unansweredPts:0,ptsB:unansweredTeam===1?unansweredPts:0,unanswered:unansweredPts,text:`${unansweredPts}-0 Run`};
    }
    let ptsA=0,ptsB=0,scoringSeen=0;
    for(let i=evs.length-1;i>=0&&scoringSeen<9;i--){
      const e=evs[i];
      if(!e||!(e.points>0))continue;
      if(e.offense===0)ptsA+=e.points;else ptsB+=e.points;
      scoringSeen++;
    }
    if(ptsA>=8&&ptsA-ptsB>=6)return{team:0,ptsA,ptsB,unanswered:unansweredPts,text:`${ptsA}-${ptsB} Run`};
    if(ptsB>=8&&ptsB-ptsA>=6)return{team:1,ptsA,ptsB,unanswered:unansweredPts,text:`${ptsB}-${ptsA} Run`};
    return{team:-1,ptsA,ptsB,unanswered:unansweredPts,text:''};
  }

  function liveSnapshot(){
    const cur=currentGame();
    if(!cur)return null;
    const st=getState();
    const evs=cur.simEvents;
    const lastIdx=evs.length-1;
    const upToIdx=st.revealAll?lastIdx:clamp(st.eventIdx!=null?st.eventIdx|0:0,-1,lastIdx);
    const box=typeof boxFromEvents==='function'
      ?boxFromEvents(evs,upToIdx,cur.teamA,cur.teamB)
      :{scoreA:0,scoreB:0,winner:-1,period:1,clockEnd:7200,clockText:'12:00',qA:[0,0,0,0],qB:[0,0,0,0],boxA:[],boxB:[],highlights:[],eventCount:0};

    const rev=upToIdx<0?[]:evs.slice(0,upToIdx+1);
    const lastEv=rev.length?rev[rev.length-1]:null;
    const period=lastEv?lastEv.period:1;
    const clockDs=lastEv?lastEv.clockEnd:7200;
    const clockStr=typeof formatClockDs==='function'?formatClockDs(clockDs):'12:00';
    const periodLabel=period<=4?'Q'+period:'OT'+(period-4);
    const isFinal=!!st.revealAll||(evs.length>0&&upToIdx>=lastIdx);
    const isSeriesFinal=!!st.revealAll||(cur.gameIdx>=cur.totalGames-1&&isFinal);
    const isCrunch=!isFinal&&!!lastEv&&period>=4&&clockDs<=1200&&Math.abs(box.scoreA-box.scoreB)<=8;

    let seriesWinsA=0,seriesWinsB=0;
    const games=st.matchBox.games;
    for(let i=0;i<cur.gameIdx;i++){
      if(games[i].winner===0)seriesWinsA++;else seriesWinsB++;
    }
    if(isFinal){
      if(cur.game.winner===0)seriesWinsA++;else seriesWinsB++;
    }

    const diffs=[0];
    for(let i=0;i<rev.length;i++)diffs.push(rev[i].scoreA-rev[i].scoreB);

    const run=computeRun(rev);
    const recentPbp=[];
    const pbpStart=Math.max(0,rev.length-45);
    for(let i=rev.length-1;i>=pbpStart;i--){
      const e=rev[i];
      recentPbp.push({
        id:e.id,
        period:e.period,
        periodLabel:e.period<=4?'Q'+e.period:'OT'+(e.period-4),
        clockDs:e.clockEnd,
        clockStr:e.clockText||(typeof formatClockDs==='function'?formatClockDs(e.clockEnd):''),
        offense:e.offense,
        kind:e.kind,
        badge:eventBadge(e),
        made:e.made,
        points:e.points,
        clutch:e.clutch,
        scoreA:e.scoreA,
        scoreB:e.scoreB,
        text:e.text
      });
    }

    return{
      gameIdx:cur.gameIdx,
      gameNum:cur.game.game||(cur.gameIdx+1),
      totalGames:cur.totalGames,
      eventIdx:upToIdx,
      totalEvents:evs.length,
      period,
      periodLabel,
      clockDs,
      clockStr,
      scoreA:box.scoreA,
      scoreB:box.scoreB,
      qA:box.qA,
      qB:box.qB,
      seriesWinsA,
      seriesWinsB,
      isFinal,
      isSeriesFinal,
      isCrunch,
      crunchSlowed:crunchActive,
      playing:!!timer&&!st.paused&&!isFinal,
      speed:st.speed||1,
      paused:!!st.paused,
      autoCrunch:st.autoCrunch!==false,
      simTab:st.simTab||'pbp',
      run,
      diffs,
      box,
      lastEvent:lastEv,
      recentPbp
    };
  }

  // Pure inline SVG momentum chart plotting (scoreA - scoreB) with zero <defs>/<clipPath> IDs
  function momentumSVG(diffs,width,height){
    const W=Math.max(160,Math.round(+width||340));
    const H=Math.max(64,Math.round(+height||96));
    const padL=28,padR=10,padT=10,padB=18;
    const plotW=W-padL-padR,plotH=H-padT-padB;
    const midY=padT+plotH/2;
    const arr=Array.isArray(diffs)&&diffs.length?diffs:[0];
    let maxAbs=8;
    for(let i=0;i<arr.length;i++){
      const a=Math.abs(arr[i]);
      if(a>maxAbs)maxAbs=a;
    }
    const maxScale=Math.ceil(maxAbs/4)*4;
    const denom=Math.max(1,arr.length-1);
    const toX=i=>+(padL+(arr.length===1?0:(i/denom)*plotW)).toFixed(1);
    const toY=v=>+(midY-(v/maxScale)*(plotH/2)).toFixed(1);

    // Split trajectory into positive (above zero) and negative (below zero) filled polygons
    const posPolys=[],negPolys=[],linePts=[];
    let curSign=0,curSeg=[];
    const flushSeg=()=>{
      if(curSeg.length>=2&&curSign!==0){
        const first=curSeg[0],last=curSeg[curSeg.length-1];
        const pts=[`${first[0]},${midY.toFixed(1)}`,...curSeg.map(p=>`${p[0]},${p[1]}`),`${last[0]},${midY.toFixed(1)}`].join(' ');
        if(curSign>0)posPolys.push(pts);else negPolys.push(pts);
      }
      curSeg=[];
    };

    for(let i=0;i<arr.length;i++){
      const v=arr[i],x=toX(i),y=toY(v);
      linePts.push(`${x},${y}`);
      const s=v>0?1:v<0?-1:0;
      if(i>0){
        const pv=arr[i-1],ps=pv>0?1:pv<0?-1:0;
        if(ps!==0&&s!==0&&ps!==s){
          // Zero-crossing interpolation
          const t=Math.abs(pv)/(Math.abs(pv)+Math.abs(v));
          const zx=+(toX(i-1)+t*(x-toX(i-1))).toFixed(1);
          curSeg.push([zx,+midY.toFixed(1)]);
          flushSeg();
          curSign=s;
          curSeg=[[zx,+midY.toFixed(1)],[x,y]];
          continue;
        }
      }
      if(s===0){
        if(curSign!==0){curSeg.push([x,+midY.toFixed(1)]);flushSeg();curSign=0;}
      }else{
        if(curSign===0){
          curSign=s;
          curSeg=i>0?[[toX(i-1),+midY.toFixed(1)],[x,y]]:[[x,y]];
        }else{
          curSeg.push([x,y]);
        }
      }
    }
    flushSeg();

    const lastVal=arr[arr.length-1];
    const lastX=toX(arr.length-1),lastY=toY(lastVal);
    const strokeCol=lastVal>=0?'#ffc84a':'#ff6b7a';
    const qMarks=[0.25,0.5,0.75].map((f,idx)=>{
      const qx=+(padL+f*plotW).toFixed(1);
      return`<line x1="${qx}" y1="${padT}" x2="${qx}" y2="${padT+plotH}" stroke="rgba(255,255,255,.08)" stroke-dasharray="2 3"/><text x="${qx}" y="${H-4}" fill="rgba(255,255,255,.42)" font-size="9" font-weight="700" text-anchor="middle">Q${idx+2}</text>`;
    }).join('');

    return`<svg class="sc-mom-svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Game lead momentum chart">
      <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" rx="6" fill="rgba(255,255,255,.025)" stroke="rgba(255,255,255,.08)"/>
      ${qMarks}
      <text x="${padL+3}" y="${H-4}" fill="rgba(255,255,255,.42)" font-size="9" font-weight="700">Q1</text>
      <line x1="${padL}" y1="${midY.toFixed(1)}" x2="${W-padR}" y2="${midY.toFixed(1)}" stroke="rgba(255,255,255,.22)" stroke-dasharray="3 3"/>
      <text x="${padL-4}" y="${padT+8}" fill="#5fd68a" font-size="9" font-weight="700" text-anchor="end">+${maxScale}</text>
      <text x="${padL-4}" y="${(midY+3).toFixed(1)}" fill="rgba(255,255,255,.45)" font-size="8" font-weight="700" text-anchor="end">0</text>
      <text x="${padL-4}" y="${padT+plotH}" fill="#ff6b7a" font-size="9" font-weight="700" text-anchor="end">-${maxScale}</text>
      ${posPolys.map(p=>`<polygon points="${p}" fill="rgba(95,214,138,.28)"/>`).join('')}
      ${negPolys.map(p=>`<polygon points="${p}" fill="rgba(255,91,107,.28)"/>`).join('')}
      ${linePts.length>=2?`<polyline points="${linePts.join(' ')}" fill="none" stroke="${strokeCol}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`:''}
      <circle cx="${lastX}" cy="${lastY}" r="5.5" fill="${strokeCol}" opacity=".26"/>
      <circle cx="${lastX}" cy="${lastY}" r="3" fill="${strokeCol}" stroke="#12141a" stroke-width="1"/>
    </svg>`;
  }

  function restoreCrunchSpeed(st){
    if(crunchActive&&savedSpeed!=null&&st){
      st.speed=savedSpeed;
    }
    savedSpeed=null;
    crunchActive=false;
  }

  function stop(){
    if(timer){clearTimeout(timer);timer=null;}
  }

  function handleAudioForEvent(prevEv,ev,speed,isGameEnd,gameWinner,evsSlice){
    if(isGameEnd){
      playCue(gameWinner===0?'cheer':'buzzer');
      return;
    }
    if(prevEv&&ev&&ev.period>prevEv.period){
      playCue('buzzer');
      return;
    }
    if(speed>2)return;
    if(ev&&ev.kind==='fg'&&ev.made&&ev.is3){
      playCue('swish');
      return;
    }
    if(ev&&ev.points>0&&evsSlice){
      const r=computeRun(evsSlice);
      if(r.unanswered===8)playCue('cheer');
    }
  }

  function stepTick(){
    timer=null;
    const st=getState();
    const cur=currentGame();
    if(!st||!cur||st.paused||st.revealAll)return;
    const evs=cur.simEvents;
    if(!evs.length)return;

    const prevIdx=clamp(st.eventIdx!=null?st.eventIdx|0:0,-1,evs.length-1);
    const nextIdx=Math.min(evs.length-1,prevIdx+1);
    const prevEv=prevIdx>=0?evs[prevIdx]:null;
    const ev=evs[nextIdx];
    st.eventIdx=nextIdx;

    const isGameEnd=nextIdx>=evs.length-1;
    const isCrunch=!isGameEnd&&ev&&ev.period>=4&&ev.clockEnd<=1200&&Math.abs(ev.scoreA-ev.scoreB)<=8;

    // Crunch Time Auto-1x step-down & automatic restoration
    if(st.autoCrunch!==false){
      if(isCrunch&&!crunchActive&&(st.speed||1)>1){
        savedSpeed=st.speed||1;
        st.speed=1;
        crunchActive=true;
      }else if((!isCrunch||isGameEnd)&&crunchActive){
        restoreCrunchSpeed(st);
      }
    }

    handleAudioForEvent(prevEv,ev,st.speed||1,isGameEnd,cur.game.winner,evs.slice(0,nextIdx+1));

    if(isGameEnd){
      if(cur.gameIdx>=cur.totalGames-1){st.revealAll=true;st.simTab='series';}
      safeRender();
      return;
    }

    safeRender();
    scheduleNext();
  }

  function scheduleNext(){
    stop();
    const st=getState();
    const cur=currentGame();
    if(!st||!cur||st.paused||st.revealAll)return;
    if((st.eventIdx|0)>=cur.simEvents.length-1)return;
    const spd=CADENCE[st.speed]||CADENCE[1];
    timer=setTimeout(stepTick,spd);
  }

  function start(){
    bindVisibility();
    const st=getState();
    const cur=currentGame();
    if(!st||!cur)return false;
    if(!st.speed||!CADENCE[st.speed])st.speed=1;
    if(st.autoCrunch==null)st.autoCrunch=true;
    if(!st.simTab)st.simTab='pbp';
    if(st.revealAll)return false;
    if((st.eventIdx|0)>=cur.simEvents.length-1){
      if(cur.gameIdx<cur.totalGames-1){
        st.gameIdx=cur.gameIdx+1;
        st.eventIdx=0;
        restoreCrunchSpeed(st);
      }else{
        st.revealAll=true;
        safeRender();
        return false;
      }
    }
    st.paused=false;
    if(typeof document!=='undefined'&&document.hidden){
      wasPlayingBeforeHide=true;
      return true;
    }
    scheduleNext();
    safeRender();
    return true;
  }

  function setSpeed(n){
    const st=getState();
    if(!st)return;
    const v=n===4?4:n===2?2:1;
    st.speed=v;
    savedSpeed=null;
    crunchActive=false;
    if(timer)scheduleNext();
    safeRender();
  }

  function togglePause(){
    const st=getState();
    if(!st)return;
    st.paused=!st.paused;
    if(st.paused){stop();safeRender();}
    else start();
  }

  function toggleCrunch(){
    const st=getState();
    if(!st)return;
    st.autoCrunch=st.autoCrunch===false?true:false;
    if(!st.autoCrunch&&crunchActive)restoreCrunchSpeed(st);
    if(timer)scheduleNext();
    safeRender();
  }

  function skipQuarter(){
    stop();
    const st=getState();
    const cur=currentGame();
    if(!st||!cur||!cur.simEvents.length)return;
    const evs=cur.simEvents;
    const curIdx=clamp(st.eventIdx|0,0,evs.length-1);
    const curPeriod=evs[curIdx].period;
    // Find last event of curPeriod; if already at end of curPeriod, jump to end of next period
    let targetPeriod=curPeriod;
    let lastInPeriod=curIdx;
    for(let i=curIdx;i<evs.length;i++){
      if(evs[i].period===targetPeriod)lastInPeriod=i;
      else break;
    }
    if(lastInPeriod===curIdx&&curIdx<evs.length-1){
      targetPeriod=evs[curIdx+1].period;
      for(let i=curIdx+1;i<evs.length;i++){
        if(evs[i].period===targetPeriod)lastInPeriod=i;
        else break;
      }
    }
    st.eventIdx=lastInPeriod;
    if(lastInPeriod>=evs.length-1){
      restoreCrunchSpeed(st);
      if(cur.gameIdx>=cur.totalGames-1)st.revealAll=true;
    }
    playCue('buzzer');
    safeRender();
  }

  function skipGame(){
    stop();
    const st=getState();
    const cur=currentGame();
    if(!st||!cur||!cur.simEvents.length)return;
    st.eventIdx=cur.simEvents.length-1;
    st.paused=false;
    restoreCrunchSpeed(st);
    if(cur.gameIdx>=cur.totalGames-1){
      st.revealAll=true;
      st.simTab='series';
      playCue(st.activeMatch&&st.activeMatch.won?'fanfare':'buzzer');
    }else{
      playCue(cur.game.winner===0?'cheer':'buzzer');
    }
    safeRender();
  }

  function nextGame(){
    stop();
    const st=getState();
    const cur=currentGame();
    if(!st||!cur)return;
    if(cur.gameIdx<cur.totalGames-1){
      st.gameIdx=cur.gameIdx+1;
      st.eventIdx=0;
      st.paused=false;
      restoreCrunchSpeed(st);
      start();
    }else{
      st.revealAll=true;
      safeRender();
    }
  }

  function simSeries(){
    stop();
    const st=getState();
    if(!st||!st.matchBox||!Array.isArray(st.matchBox.games)||!st.matchBox.games.length)return;
    const lastG=st.matchBox.games.length-1;
    st.gameIdx=lastG;
    const cur=currentGame();
    st.eventIdx=cur&&cur.simEvents.length?cur.simEvents.length-1:0;
    st.revealAll=true;
    st.simTab='series';
    st.paused=false;
    restoreCrunchSpeed(st);
    playCue(st.activeMatch&&st.activeMatch.won?'fanfare':'buzzer');
    safeRender();
  }

  function setTab(t){
    const st=getState();
    if(!st)return;
    st.simTab=t||'pbp';
    safeRender();
  }

  return{
    CADENCE,currentGame,revealedEvents,liveSnapshot,momentumSVG,
    start,stop,setSpeed,togglePause,toggleCrunch,skipQuarter,skipGame,nextGame,simSeries,setTab
  };
})();

// Top-level UI onclick handlers for Classic 2K SimCast Theater
function scStart(){return SimCast.start();}
function scStop(){return SimCast.stop();}
function scSetSpeed(n){return SimCast.setSpeed(n);}
function scTogglePause(){return SimCast.togglePause();}
function scToggleCrunch(){return SimCast.toggleCrunch();}
function scSkipQuarter(){return SimCast.skipQuarter();}
function scSkipGame(){return SimCast.skipGame();}
function scNextGame(){return SimCast.nextGame();}
function scSimSeries(){return SimCast.simSeries();}
function scSetTab(t){return SimCast.setTab(t);}
