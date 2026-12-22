// ---------- interactive postseason UI: College March Madness & NABL Playoffs ----------
function mmStepsHTML(m){
  return`<div class="tsteps">${MM_SHORT.map((lbl,i)=>{
    const g=m.games.find(x=>x.rd===i);
    const cls=g?(g.won?'won':'lost'):(!m.done&&i===m.round?'cur':'');
    return`<div class="tstep ${cls}"><b>${lbl}</b><span>${g?(g.won?'✓':'✕'):(!m.done&&i===m.round?'●':'·')}</span></div>`;
  }).join('')}</div>`;
}

function poStepsHTML(P){
  const shorts=['1st Rd','2nd Rd','Conf F','Finals'];
  return`<div class="tsteps t4">${shorts.map((lbl,i)=>{
    const won=i<P.rounds;
    const lost=P.done&&P.champTeam!==S.team&&i===P.round;
    const cur=!P.done&&i===P.round;
    const cls=won?'won':lost?'lost':cur?'cur':'';
    return`<div class="tstep ${cls}"><b>${lbl}</b><span>${won?'✓':lost?'✕':cur?'●':'·'}</span></div>`;
  }).join('')}</div>`;
}

function gameLogRowHTML(g,label,oppLabel,isLatest){
  const cls=isLatest?`card result ${g.won?'':'bad'}`:'glogrow';
  const scoreBadge=`<span class="pill ${g.won?'gold':'bad'}" style="margin:0">${g.won?'W':'L'} ${g.myScore}–${g.oppScore}${g.ot?' OT':''}</span>`;
  const statLine=g.injured
    ?`<div class="sub" style="margin-top:4px">🩹 Out injured</div>`
    :`<div class="hstats" style="margin-top:6px"><span><b>${g.pts}</b> PTS</span><span><b>${g.reb}</b> REB</span><span><b>${g.ast}</b> AST</span><span><b>${g.stl}</b> STL</span><span><b>${g.blk}</b> BLK</span></div>`;
  if(isLatest){
    return`<div class="${cls}">
      <div class="sh">${g.won?'✅':'❌'} <span class="grow">${label} · vs ${oppLabel}</span>${scoreBadge}</div>
      ${g.clutch?'<div class="ev gold" style="margin-top:0">🎯 <b>Clutch Final Possession</b></div>':''}
      <div class="sub" style="color:var(--tx)">${esc(g.note)}</div>
      ${statLine}
    </div>`;
  }
  return`<div class="glogrow">
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px">
      <div class="grow"><b>${label}</b> <span class="muted">vs ${oppLabel}</span></div>
      ${scoreBadge}
    </div>
    ${g.injured?'<div class="sub" style="font-size:.78rem">Out injured</div>':`<div class="sub" style="font-size:.78rem;margin-top:2px">${g.pts} pts · ${g.reb} reb · ${g.ast} ast · ${g.stl} stl · ${g.blk} blk</div>`}
  </div>`;
}

function mmBracketHTML(m){
  const br=m.bracket;if(!br||!br.regs)return'';
  const u=UI(),tab=u.mmTab||(m.round>=4?'Final Four':m.region);
  const shortCol=n=>n.replace(/\s+(University|College|State|Tech|Prep State|Flyers State|Rubber Tech|Crimson Tech)$/,'').slice(0,16);
  const gm=(g)=>{
    if(!g)return`<div class="brm tbd"><div class="brrow"><span>TBD</span><b>–</b></div><div class="brrow"><span>TBD</span><b>–</b></div></div>`;
    const mine=!!(g.a.me||g.b.me);
    const upset=g.done&&g.winner&&((g.winner.n===g.a.n&&g.a.s>=g.b.s+3)||(g.winner.n===g.b.n&&g.b.s>=g.a.s+3));
    const row=(tm,sc)=>`<div class="brrow ${tm.me?'me':''} ${g.done&&g.winner&&g.winner.n===tm.n?'win':g.done?'out':''}"><span><small>#${tm.s}</small> ${esc(shortCol(tm.n))}${g.done&&g.winner&&g.winner.n===tm.n&&upset?' ⚡':''}</span><b>${g.done||g.sa||g.sb?sc:'–'}</b></div>`;
    return`<div class="brm ${mine?'mine':''}">${row(g.a,g.sa)}${row(g.b,g.sb)}</div>`;
  };
  const tabs=[...MM_REGIONS,'Final Four'];
  let body='';
  if(tab==='Final Four'){
    const champCard=br.champ?gm(br.champ):`<div class="brm tbd"><div class="brrow"><span>East/West Champ</span><b>–</b></div><div class="brrow"><span>South/Midwest Champ</span><b>–</b></div></div>`;
    const sf0=br.f4[0]?gm(br.f4[0]):`<div class="brm tbd"><div class="brrow"><span>${br.regs.East.champ?`<small>#${br.regs.East.champ.s}</small> ${esc(shortCol(br.regs.East.champ.n))}`:'East Champ'}</span><b>–</b></div><div class="brrow"><span>${br.regs.West.champ?`<small>#${br.regs.West.champ.s}</small> ${esc(shortCol(br.regs.West.champ.n))}`:'West Champ'}</span><b>–</b></div></div>`;
    const sf1=br.f4[1]?gm(br.f4[1]):`<div class="brm tbd"><div class="brrow"><span>${br.regs.South.champ?`<small>#${br.regs.South.champ.s}</small> ${esc(shortCol(br.regs.South.champ.n))}`:'South Champ'}</span><b>–</b></div><div class="brrow"><span>${br.regs.Midwest.champ?`<small>#${br.regs.Midwest.champ.s}</small> ${esc(shortCol(br.regs.Midwest.champ.n))}`:'Midwest Champ'}</span><b>–</b></div></div>`;
    body=`<div class="brsec"><div class="brhd gold">🏆 Final Four &amp; National Championship</div>
      <div class="brcols br2">
        <div class="brrd"><div class="brrl">Final Four</div>${sf0}${sf1}</div>
        <div class="brrd"><div class="brrl">Championship</div>${champCard}${br.champ&&br.champ.done?`<div class="ev gold" style="margin:4px 0 0;justify-content:center">🏆 #${br.champ.winner.s} ${esc(br.champ.winner.n)}</div>`:''}</div>
      </div></div>`;
  }else{
    const rg=br.regs[tab];
    body=`<div class="brsec"><div class="brhd">${tab} Region${tab===m.region?' <span class="gold">· Your Region</span>':''}${rg.champ?` <span class="muted">· Winner: #${rg.champ.s} ${esc(shortCol(rg.champ.n))}</span>`:''}</div>
      <div class="brcols br4">
        <div class="brrd"><div class="brrl">Round of 64</div>${rg.r0.map(gm).join('')}</div>
        <div class="brrd"><div class="brrl">Round of 32</div>${rg.r1.map(gm).join('')}</div>
        <div class="brrd"><div class="brrl">Sweet 16</div>${rg.r2.map(gm).join('')}</div>
        <div class="brrd"><div class="brrl">Elite 8</div>${rg.r3.map(gm).join('')}</div>
      </div></div>`;
  }
  return`<details class="card" ${u.mmBrOpen?'open':''} ontoggle="UI().mmBrOpen=this.open"><summary>🏀 Full 64-Team Bracket · 4 Regions &amp; Final Four</summary>
    <div class="seg sm" style="margin:8px 0">${tabs.map(t=>`<button class="${tab===t?'on':''}" onclick="UI().mmTab='${t}';UI().mmBrOpen=true;render()">${t==='Final Four'?'Final 4':t}${t===m.region?' ★':''}</button>`).join('')}</div>
    ${body}
    <div class="note">⚡ marks a 3+ seed upset. Scroll sideways to see all 4 rounds of each region.</div></details>`;
}

function mmHTML(){
  const m=S.mm;if(!m)return'';
  const opp=m.opp,ctx=m.ctx,gp=m.totals.gp,winsInDance=m.games.filter(x=>x.won).length;
  const latest=m.games.length?m.games[m.games.length-1]:null;
  const earlier=m.games.length>1?m.games.slice(0,-1).reverse():[];
  const banner=m.champ
    ?`<div class="celebrate"><div class="cel-av">${avatar({...teamLook(S.look,S.school),face:1},S.age,74,1)}</div><div class="cel-t">🏆 NATIONAL CHAMPIONS!</div><div class="cel-s">#${m.seed} ${esc(S.school)} cuts down the nets!${gp?` You averaged ${f1(m.totals.pts/gp)} PPG, ${f1(m.totals.reb/gp)} RPG, ${f1(m.totals.ast/gp)} APG in the Big Dance.`:''}</div></div>`
    :m.done
      ?`<div class="card result bad"><div class="sh">🏀 <span class="grow">Tournament Run Over</span><b>#${m.seed} Seed · ${m.region}</b></div><div style="font-weight:800;font-size:1.1rem">Eliminated in the ${MM_ROUNDS[m.lostRound]||'Round of 64'}</div><div class="sub" style="margin-top:4px">${esc(S.school)} finished ${ctx.wins}-${ctx.losses} (${winsInDance}-${1} in the Big Dance).</div></div>`
      :`<div class="clutch">
          <div class="cl-top">🏀 MARCH MADNESS · ${MM_ROUNDS[m.round].toUpperCase()} · ${m.region.toUpperCase()} REGION</div>
          <div class="board">
            <div class="tm"><span class="gold">#${m.seed} SEED</span><div style="font-weight:800;font-size:1.05rem;margin-top:2px">${esc(S.school)}</div><small class="muted">${ctx.wins}-${ctx.losses}</small></div>
            <div class="clock"><b style="animation:none;color:var(--gold);text-shadow:none;font-size:1.45rem">VS</b><small>${MM_SHORT[m.round]}</small></div>
            <div class="tm"><span>#${opp.seed} SEED</span><div style="font-weight:800;font-size:1.05rem;margin-top:2px">${esc(opp.name)}</div><small class="muted">${opp.wins}-${opp.losses}</small></div>
          </div>
          <div class="cl-sit">${m.seed>=opp.seed+3?`✨ Cinderella spotlight! A win over #${opp.seed} ${esc(opp.name)} would shake up the bracket.`:m.round===5?'One game for college basketball immortality. Win and earn Big Shot Maker!':m.round===4?'One win away from the National Championship game.':'Single elimination — win or go home.'}</div>
        </div>`;

  const avgCard=gp?`<div class="card"><div class="sh">📊 <span class="grow">Your Big Dance Stats</span><b>${gp} game${gp===1?'':'s'} · ${winsInDance}-${gp-winsInDance}</b></div>
    <div class="stat3"><div class="stat"><b>${f1(m.totals.pts/gp)}</b>PPG</div><div class="stat"><b>${f1(m.totals.reb/gp)}</b>RPG</div><div class="stat"><b>${f1(m.totals.ast/gp)}</b>APG</div></div>
    <div class="stat3" style="margin-top:6px"><div class="stat"><b>${f1(m.totals.stl/gp)}</b>SPG</div><div class="stat"><b>${f1(m.totals.blk/gp)}</b>BPG</div><div class="stat"><b>+${winsInDance*2}</b>BONUS PTS</div></div></div>`:'';

  const dockBtns=m.done
    ?`<button onclick="mmDone()">${m.champ?'🏆 Cut Down the Nets · Continue':'Continue'} ▶</button>`
    :`<button onclick="mmPlay()">🏀 Play ${MM_ROUNDS[m.round]}</button><button class="ghost" onclick="mmSkip()">⏭ ${gp?'Skip Rest of Big Dance':'Skip the Big Dance'}</button>`;

  return`${hdr('The Big Dance')}
    <div class="card" style="padding:10px 12px">
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <div><b>#${m.seed} ${esc(S.school)}</b> <span class="muted">· ${ctx.wins}-${ctx.losses} · ${m.region} Region</span></div>
        <span class="pill gold" style="margin:0">OVR ${OV()}</span>
      </div>
      ${mmStepsHTML(m)}
    </div>
    ${banner}
    ${latest?gameLogRowHTML(latest,latest.roundName,`#${latest.oppSeed} ${esc(latest.oppName)}`,true):''}
    ${avgCard}
    ${mmBracketHTML(m)}
    ${earlier.length?`<div class="card"><div class="sh">📜 <span class="grow">Earlier Tournament Games</span><b>${earlier.length}</b></div>${earlier.map(g=>gameLogRowHTML(g,g.roundName,`#${g.oppSeed} ${esc(g.oppName)}`,false)).join('')}</div>`:''}
    ${dock(dockBtns)}`;
}

function poPips(n){
  let s='<div class="popips">';
  for(let i=0;i<4;i++)s+=`<i class="${i<n?'on':''}"></i>`;
  return s+'</div>';
}

function poBracketHTML(P){
  const b=P.bracket;if(!b)return'';
  const seedOf=(cf,t)=>{const i=(P.seeds[cf]||[]).indexOf(t);return i>=0?i+1:'';};
  const match=(m,cf)=>{
    if(!m)return`<div class="brm tbd"><div class="brrow"><span>TBD</span><b>–</b></div><div class="brrow"><span>TBD</span><b>–</b></div></div>`;
    const sA=cf?seedOf(cf,m.a):seedOf(CONF(m.a),m.a),sB=cf?seedOf(cf,m.b):seedOf(CONF(m.b),m.b);
    const mine=m.a===S.team||m.b===S.team;
    const upset=m.done&&m.winner&&((m.winner===m.a&&sA>=sB+3)||(m.winner===m.b&&sB>=sA+3));
    const row=(tm,sd,w)=>`<div class="brrow ${tm===S.team?'me':''} ${m.done&&m.winner===tm?'win':m.done?'out':''}"><span><small>#${sd}</small> ${esc(tShort(tm))}${m.done&&m.winner===tm&&upset?' ⚡':''}</span><b>${w}</b></div>`;
    return`<div class="brm ${mine?'mine':''}">${row(m.a,sA,m.wa)}${row(m.b,sB,m.wb)}</div>`;
  };
  const confSec=(cf)=>{
    const c=b[cf];if(!c)return'';
    const isMine=cf===P.myConf;
    return`<div class="brsec"><div class="brhd">${cf}ern Conference${isMine?' <span class="gold">· Your side</span>':''}</div>
      <div class="brcols">
        <div class="brrd"><div class="brrl">1st Round</div>${c.r0.map(m=>match(m,cf)).join('')}</div>
        <div class="brrd"><div class="brrl">2nd Round</div>${c.r1.map(m=>match(m,cf)).join('')}</div>
        <div class="brrd"><div class="brrl">Conf Finals</div>${c.r2.map(m=>match(m,cf)).join('')}</div>
      </div></div>`;
  };
  const finMatch=b.finals?match(b.finals,null):`<div class="brm tbd"><div class="brrow"><span>${P.myConf} Champ</span><b>–</b></div><div class="brrow"><span><small>#${P.otherChampSeed}</small> ${esc(tShort(P.otherChamp))}</span><b>–</b></div></div>`;
  return`<details class="card" ${UI().brOpen?'open':''} ontoggle="UI().brOpen=this.open"><summary>🏆 Full Playoff Bracket · East &amp; West</summary>
    <div class="pobr">${confSec(P.myConf)}<div class="brsec"><div class="brhd gold">🏆 NABL Finals</div>${finMatch}</div>${confSec(P.otherConf)}</div>
    <div class="note">⚡ marks a 3+ seed upset. Scroll sideways on narrow screens to view all rounds.</div></details>`;
}

function poHTML(){
  const P=S.poLive,c=S.cur;if(!P||!P.series||!c)return'';
  const sr=P.series,gp=P.totals.gp;
  const latest=sr.games.length?sr.games[sr.games.length-1]:null;
  const earlier=sr.games.length>1?sr.games.slice(0,-1).reverse():[];
  const gNum=sr.w+sr.l+1;
  const rival=S.rival&&!S.rival.retired?S.rival:null;
  const isChamp=P.done&&P.champTeam===S.team;
  const statusTag=isChamp?'🏆 NBA CHAMPIONS':P.done?'SEASON OVER':sr.done&&sr.won?`SERIES WON ${sr.w}–${sr.l}`:gNum===7?'GAME 7 · WIN OR GO HOME':(sr.w===3||sr.l===3)?`GAME ${gNum} · ELIMINATION`:`BEST OF 7 · GAME ${gNum}`;

  const celBanner=isChamp
    ?`<div class="celebrate"><div class="cel-av">${avatar({...teamLook(S.look,S.team),face:1},S.age,74,1)}</div><div class="cel-t">🏆 NBA CHAMPIONS!</div><div class="cel-s">The ${esc(S.team)} defeat the ${esc(sr.opp)} ${sr.w}–${sr.l} to win the title!${gp?` Playoff averages: ${f1(P.totals.pts/gp)} PPG, ${f1(P.totals.reb/gp)} RPG, ${f1(P.totals.ast/gp)} APG.`:''}</div></div>`
    :'';

  const board=`<div class="clutch">
    <div class="cl-top">${P.round===3?'🏆 NBA FINALS':`🏀 ${PO_RN[P.round].toUpperCase()} · ${P.myConf.toUpperCase()}`}</div>
    <div class="board">
      <div class="tm"><span class="gold">#${P.mySeed} ${esc(tShort(S.team))}</span><b>${sr.w}</b>${poPips(sr.w)}</div>
      <div class="clock"><b style="animation:none;color:${gNum===7?'#ff5b4a':'var(--gold)'};text-shadow:none;font-size:1.35rem">${sr.vsR?'⚔️':'VS'}</b><small>${statusTag}</small></div>
      <div class="tm"><span>#${sr.oppSeed} ${esc(tShort(sr.opp))}</span><b>${sr.l}</b>${poPips(sr.l)}</div>
    </div>
    <div class="cl-sit">${sr.vsR&&rival?`⚔️ Rivalry Series against <b>${esc(rival.name)}</b> and the ${esc(sr.opp)}!`:`${sr.home?`Home-court advantage for the ${esc(tShort(S.team))}`:`Road underdog against the #${sr.oppSeed} ${esc(sr.opp)}`}.`}${P.round===2&&!P.done?`<div class="note" style="margin-top:4px">Waiting in the NBA Finals: #${P.otherChampSeed} ${esc(P.otherChamp)}</div>`:''}</div>
  </div>`;

  const avgCard=gp?`<div class="card"><div class="sh">📊 <span class="grow">Your Playoff Averages</span><b>${gp} game${gp===1?'':'s'}</b></div>
    <div class="stat3"><div class="stat"><b>${f1(P.totals.pts/gp)}</b>PPG</div><div class="stat"><b>${f1(P.totals.reb/gp)}</b>RPG</div><div class="stat"><b>${f1(P.totals.ast/gp)}</b>APG</div></div>
    <div class="stat3" style="margin-top:6px"><div class="stat"><b>${f1(P.totals.stl/gp)}</b>SPG</div><div class="stat"><b>${f1(P.totals.blk/gp)}</b>BPG</div><div class="stat"><b>${c.wins}-${82-c.wins}</b>REG SEASON</div></div></div>`:'';

  let dockBtns='';
  if(P.done){
    dockBtns=`<button onclick="poDone()">${isChamp?'🏆 Celebrate Title · Season Recap':'Finish Postseason'} ▶</button>`;
  }else if(sr.done&&sr.won){
    dockBtns=`<button onclick="poNext()">Next Round: ${PO_RN[P.round+1]} ▶</button><button class="ghost" onclick="poSkip()">⏭ Skip Rest of Playoffs</button>`;
  }else{
    const gLbl=gNum===7?'🏀 Play Game 7!':(sr.w===3||sr.l===3)?`🏀 Sim Game ${gNum} (Elimination)`:`🏀 Sim Game ${gNum}`;
    dockBtns=`<button onclick="poPlay()">${gLbl}</button><div class="two"><button class="ghost" onclick="poSimSeries()">⏩ Sim Series</button><button class="ghost" onclick="poSkip()">⏭ Skip Playoffs</button></div>`;
  }

  return`${hdr('NABL Playoffs')}
    <div class="card" style="padding:10px 12px">
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <div><b>Season ${c.n+1} · #${P.mySeed} ${esc(S.team)}</b> <span class="muted">(${c.wins}-${82-c.wins})</span></div>
        <span class="pill gold" style="margin:0">OVR ${OV()}</span>
      </div>
      ${poStepsHTML(P)}
    </div>
    ${celBanner}
    ${board}
    ${latest?gameLogRowHTML(latest,`Game ${latest.g}`,esc(tShort(sr.opp)),true):''}
    ${avgCard}
    ${earlier.length?`<div class="card"><div class="sh">📋 <span class="grow">Series Log · ${PO_RN[P.round]}</span><b>${sr.w}-${sr.l}</b></div>${earlier.map(g=>gameLogRowHTML(g,`Game ${g.g}`,esc(tShort(sr.opp)),false)).join('')}</div>`:''}
    ${poBracketHTML(P)}
    ${P.path.length?`<div class="card"><div class="sh">🏆 <span class="grow">Playoff Path</span></div>${P.path.map(x=>`<div class="ev ${x.includes(': beat')?'good':'bad'}">${x.includes(': beat')?'✅':'❌'} ${x}</div>`).join('')}</div>`:''}
    ${dock(dockBtns)}`;
}
