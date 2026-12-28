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

  function computeFlow(rev,diffs){
    let maxLeadA=0,maxLeadB=0,leadChanges=0,ties=0,leader=0;
    for(let i=0;i<diffs.length;i++){
      const d=diffs[i];
      maxLeadA=Math.max(maxLeadA,d);
      maxLeadB=Math.max(maxLeadB,-d);
      if(d===0){
        if(i>0&&diffs[i-1]!==0)ties++;
        continue; // A tie ends a lead, but the last leader still determines a change.
      }
      const side=Math.sign(d);
      if(leader&&leader!==side)leadChanges++;
      leader=side;
    }

    // Use hundredths of a point for the 1.35 and 1.00 weights to round half steps exactly.
    let ptsA=0,ptsB=0,scoring=0;
    for(let i=rev.length-1;i>=0&&scoring<8;i--){
      const e=rev[i];
      if(!(e.points>0))continue;
      const pts=e.points*(scoring<3?135:100);
      if(e.offense===0)ptsA+=pts;else ptsB+=pts;
      scoring++;
    }
    const momentum=clamp(Math.round(125*(ptsA-ptsB)/Math.max(10*100,ptsA+ptsB)),-100,100)||0;
    return{maxLeadA,maxLeadB,leadChanges,ties,momentum};
  }

  // Keep the public diffs array numeric while preserving clock positions for the live court.
  const flowTimes=new WeakMap();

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

    // All OT periods share the fifth court panel. Clocks count down in deciseconds.
    const diffs=[0],times=[0],overtimes=Math.max(1,period-4);
    for(const e of rev){
      diffs.push(e.scoreA-e.scoreB);
      const elapsed=e.period-e.clockEnd/(e.period>4?3000:7200);
      times.push(elapsed>4?4+(elapsed-4)/overtimes:elapsed);
    }
    flowTimes.set(diffs,times);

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
      flow:computeFlow(rev,diffs),
      box,
      lastEvent:lastEv,
      recentPbp
    };
  }

  function shortTag(name,fallback){
    const words=String(name||'').normalize('NFKD').toUpperCase().match(/[A-Z0-9]+/g)||[];
    const first=words[0]||'';
    const tag=first.length===4&&first!=='YOUR'?first:words.join('').slice(0,3);
    return esc(tag.length>=3?tag:fallback);
  }

  // Normalize even rgb() to hex so no CSS expressions can enter the SVG.
  function flowColor(input,fallback){
    const value=String(input||'').trim();
    if(/^#[0-9a-f]{6}$/i.test(value))return value;
    if(/^#[0-9a-f]{3}$/i.test(value))return value.replace(/[0-9a-f]/gi,c=>c+c);
    const rgb=/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(value);
    if(!rgb||rgb.slice(1).some(n=>+n>255))return fallback;
    return '#'+rgb.slice(1).map(n=>(+n).toString(16).padStart(2,'0')).join('');
  }

  function flowLight(color){
    const n=parseInt(color.slice(1),16);
    return 0.299*(n>>16)+0.587*((n>>8)&255)+0.114*(n&255);
  }

  const px=n=>+n.toFixed(2);

  function flowRibbon(points,midY,colA,colB){
    // Both colors meet at the same point on the tie line.
    const knots=[points[0]];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if((a.y-midY)*(b.y-midY)<0){
        knots.push({x:a.x+(b.x-a.x)*(midY-a.y)/(b.y-a.y),y:midY});
      }
      knots.push(b);
    }
    // Limit the tangent at each cap so smooth bends never overshoot a peak or cross zero.
    const slopes=knots.map((p,i)=>{
      if(!i||i===knots.length-1)return 0;
      const a=knots[i-1],b=knots[i+1];
      const left=(p.y-a.y)/(p.x-a.x),right=(b.y-p.y)/(b.x-p.x);
      return left*right>0?2*left*right/(left+right):0;
    });
    let upper='',lower='';
    for(let i=1;i<knots.length;i++){
      const a=knots[i-1],b=knots[i],dx=(b.x-a.x)/3;
      if(a.y===midY&&b.y===midY)continue;
      const move=i===1||a.y===midY?`M${px(a.x)} ${px(a.y)}`:'';
      const curve=`${move}C${px(a.x+dx)} ${px(a.y+dx*slopes[i-1])} ${px(b.x-dx)} ${px(b.y-dx*slopes[i])} ${px(b.x)} ${px(b.y)}`;
      if(a.y<midY||b.y<midY)upper+=curve;else lower+=curve;
    }
    const trace=(d,color)=>d?`<path d="${d}" stroke="${color}" stroke-width="2.2"/>`+
      (flowLight(color)<90?`<path d="${d}" stroke="#fff" stroke-opacity="0.52" stroke-width="2"/>`:''):'';
    return `<g fill="none">${trace(upper,colA)}${trace(lower,colB)}</g>`;
  }

  function momentumSVG(diffs,width,height,opts){
    opts=opts||{};
    const W=Math.max(160,Number.isFinite(+width)?Math.round(+width)||340:340);
    const H=Math.max(64,Number.isFinite(+height)?Math.round(+height)||128:128);
    const tagA=shortTag(opts.teamA,'YOU'),tagB=shortTag(opts.teamB,'OPP');
    const colA=flowColor(opts.colA,'#ffb340'),colB=flowColor(opts.colB,'#6aa8ff');
    const period=Number.isFinite(+opts.period)?Math.max(1,Math.round(+opts.period)||4):4;
    const isFinal=!!opts.isFinal;
    const panels=period>4?5:4,active=Math.min(period,panels);
    const compact=H<90;
    const padT=compact?5:7,padB=compact?18:24;
    const plotLeft=50,plotRight=W-11,plotW=plotRight-plotLeft,plotH=H-padT-padB;
    const plotMidX=plotLeft+plotW/2,midY=padT+plotH/2,panelW=plotW/panels;
    const arr=Array.isArray(diffs)&&diffs.length?Array.from(diffs,d=>Number.isFinite(d)?Math.round(d):0):[0];
    const last=arr.length-1,lastVal=arr[last];
    const peak=arr.reduce((max,d)=>Math.max(max,Math.abs(d)),6);
    const toY=d=>px(midY-d/peak*(plotH/2-7));

    // Snapshot clocks use quarter units. Plain arrays span the indicated period.
    const times=flowTimes.get(diffs);
    const timed=times&&times.length===arr.length&&times.every(Number.isFinite);
    const timeAt=i=>timed?times[i]:i;
    const end=timeAt(last);
    const elapsed=timed?clamp(end,0,active):last>1?active:0;
    const progress=isFinal?1:elapsed/panels;
    const span=plotW*progress,lastX=plotLeft+span,lastY=toY(lastVal);

    let court='',rail='',columns='',ribbon='';
    for(let i=0;i<panels;i++){
      const x=plotLeft+i*panelW,cx=x+panelW/2,on=i+1===active;
      court+=`<rect x="${px(x)}" y="${padT}" width="${px(panelW)}" height="${plotH}" fill="${i%2?'#181e2a':'#141923'}"/>`;
      if(i)court+=`<path d="M${px(x)} ${padT}v${plotH}" stroke="#fff" stroke-opacity="0.10"/>`;
      if(on)court+=`<path d="M${px(x+2)} ${padT+1}h${px(panelW-4)}" stroke="#ffbf54" stroke-opacity="0.46" stroke-width="1.5"/>`;
      const w=Math.min(42,panelW-3),h=compact?13:15,y=H-padB+(padB-h)/2;
      rail+=`<rect x="${px(cx-w/2)}" y="${y}" width="${px(w)}" height="${h}" rx="${h/2}" fill="${on?'#ffbf54':'#080b11'}" stroke="${on?'#ffe4a6':'#303845'}"/>
        <text x="${px(cx)}" y="${y+h/2+3.3}" fill="${on?'#231507':'#aab5c8'}" font-size="9.5">${i===4?'OT':'Q'+(i+1)}</text>`;
    }

    // Stagger the grain and mirror the paint, hoops and three-point lines at the baselines.
    for(let i=0;i<18;i++){
      const x=plotLeft+plotW*((i*17)%31)/55,w=plotW*(0.18+(i*7%13)/50);
      court+=`<rect x="${px(x)}" y="${px(padT+plotH*(i+0.5)/18)}" width="${px(w)}" height="${i%3?1:2}" fill="#c98c4b" fill-opacity="0.05"/>`;
    }
    const scale=Math.min(plotH/100,plotW/240);
    const endCourt=(x,dir)=>`<g transform="translate(${x} ${midY}) scale(${px(dir*scale)} ${px(scale)})">
      <path d="M0 -44H24A47 47 0 0 1 24 44H0 M0 -16H38V16H0 M10 -8A8 8 0 0 1 10 8 M8 -6V6"/>
      <circle cx="11" cy="0" r="2"/><circle cx="38" cy="0" r="12"/>
    </g>`;
    court+=`<g fill="none" stroke="#f3b664" stroke-opacity="0.11" stroke-width="1.2">
      ${endCourt(plotLeft,1)}${endCourt(plotRight,-1)}
      ${panels===5?`<path d="M${plotMidX} ${padT}v${plotH}"/>`:''}
      <circle cx="${plotMidX}" cy="${midY}" r="${px(scale*17)}"/>
      <circle cx="${plotMidX}" cy="${midY}" r="${px(scale*5)}"/>
      <rect x="${plotLeft}" y="${padT}" width="${plotW}" height="${plotH}"/>
    </g>
    <path d="M${plotLeft} ${midY}H${plotRight}" stroke="#fff" stroke-opacity="0.22"/>`;

    const badgeH=Math.min(18,Math.floor(plotH*0.32));
    const badge=(cy,color,tag,arrow)=>`<g transform="translate(5 ${cy})" fill="${flowLight(color)>145?'#0c1018':'#fff'}">
      <rect y="${-badgeH/2}" width="39" height="${badgeH}" rx="${badgeH/2}" fill="${color}" stroke="#fff" stroke-opacity="0.22"/>
      <text x="15.5" y="3.4" font-size="10"${tag.length===4?' textLength="23" lengthAdjust="spacingAndGlyphs"':''}>${tag}</text>
      <text x="32" y="2.5" font-size="8" fill-opacity="0.8">${arrow}</text>
    </g>`;
    rail+=badge(padT+badgeH/2+1,colA,tagA,'▲')+badge(padT+plotH-badgeH/2-1,colB,tagB,'▼')+
      `<text x="22" y="${midY+3}" font-size="8.5" letter-spacing="1" fill="#c5cddb">TIE</text>
       <circle cx="39" cy="${midY}" r="1.6" fill="#c5cddb"/>
       <path d="M11 ${H-padB/2+4}l5 -8h5l-5 8z M20 ${H-padB/2+4}l5 -8h5l-5 8z M29 ${H-padB/2+4}l5 -8h5l-5 8z" fill="#ffbf54" fill-opacity="0.55"/>`;

    // Average four samples per column, interpolating sparse stretches and skipping frozen clocks.
    const count=40;
    if(last>1&&end>0&&span>=1){
      const pitch=span/count,w=px(pitch*0.84),core=px(pitch*0.58);
      const points=[{x:plotLeft,y:toY(arr[0])}];
      let cursor=1;
      for(let i=0;i<count;i++){
        let d=0;
        for(let j=0;j<4;j++){
          const target=(i+(j+0.5)/4)/count*end;
          while(cursor<last&&timeAt(cursor)<=target)cursor++;
          const start=timeAt(cursor-1),duration=timeAt(cursor)-start;
          const f=duration>0?(target-start)/duration:1;
          d+=(arr[cursor-1]*(1-f)+arr[cursor]*f)/4;
        }
        const x=plotLeft+(i+0.5)*pitch,y=toY(d);
        points.push({x,y});
        if(Math.abs(y-midY)<0.1)continue;
        const color=d>0?colA:colB,h=px(Math.max(2,Math.abs(y-midY)));
        const top=d>0?midY-h:midY,cap=d>0?top:midY+h-2;
        // A soft reflection keeps black and navy uniforms visible on the slate floor.
        const sheen=flowLight(color)<90?`<rect x="${px(x-core/2)}" y="${px(top)}" width="${core}" height="${h}" fill="#fff" fill-opacity="0.26"/>`:'';
        columns+=`<g fill="${color}">
          <rect x="${px(x-w/2)}" y="${px(top)}" width="${w}" height="${h}" fill-opacity="0.28"/>
          <rect x="${px(x-core/2)}" y="${px(top)}" width="${core}" height="${h}" fill-opacity="0.58"/>${sheen}
          <rect x="${px(x-w/2)}" y="${px(cap)}" width="${w}" height="2" fill-opacity="0.92"/>
        </g>`;
      }
      points.push({x:lastX,y:lastY});
      ribbon=flowRibbon(points,midY,colA,colB);
    }

    const ink=lastVal>0?colA:lastVal<0?colB:'#dce4f0';
    const lead=lastVal>0?'+'+lastVal:lastVal<0?String(lastVal):'TIE';
    const pillX=lastX>plotRight-42?lastX-41:lastX+9;
    const pillY=clamp(lastY,padT+10,padT+plotH-10);
    const status=lastVal===0?'tied':`${lastVal>0?tagA:tagB} leads by ${Math.abs(lastVal)}`;
    return `<svg class="sc-mom-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Game flow, ${isFinal?'final':period>4?'overtime':'Q'+period}, ${status}" font-family="Arial, sans-serif" font-weight="900" text-anchor="middle">
      <rect x="0.5" y="0.5" width="${W-1}" height="${H-1}" rx="9" fill="#0e1118" stroke="#38404c"/>
      <path d="M9 1.5H${W-9}" stroke="#ffe4be" stroke-opacity="0.14"/>
      ${court}${rail}${columns}${ribbon}
      <g transform="translate(${px(lastX)} ${px(lastY)})">
        <circle r="10" fill="${ink}" fill-opacity="0.22"/>
        <circle r="6.5" fill="#080b11"/>
        <circle r="5.5" fill="#f07c1e"/>
        <path d="M-4.5 3A5.45 5.45 0 0 0 5 -2Q4 4 -4.5 3" fill="#a43e07"/>
        <ellipse cx="-2.1" cy="-2.5" rx="2.3" ry="1.5" fill="#ffc97a"/>
        <path d="M-5.5 0Q0 -1 5.5 0M0 -5.5Q1 0 0 5.5M-3.8 -4Q0 0 -3.8 4M3.8 -4Q1 0 3.8 4" fill="none" stroke="#2d1405" stroke-width="0.85"/>
      </g>
      <g transform="translate(${px(pillX)} ${px(pillY)})">
        <rect y="-8" width="32" height="16" rx="8" fill="#080b12" fill-opacity="0.96" stroke="${ink}" stroke-width="1.3"/>
        ${flowLight(ink)<90?'<rect y="-8" width="32" height="16" rx="8" fill="none" stroke="#fff" stroke-opacity="0.48"/>':''}
        <path d="M7 -6H25" stroke="#fff" stroke-opacity="0.18"/>
        <text x="16" y="3.5" font-size="10.5" fill="${flowLight(ink)<135?'#fff':ink}">${lead}</text>
      </g>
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
