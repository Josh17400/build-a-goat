// ---------- screens ----------
// drawing a screen must never use the career dice, or a saved run could not be rebuilt exactly
function render(){if(REPLAY)return;syncPos();{const u=UI(),pk=(S.pend?S.pend.title:'')+'|'+(S.summerPend?S.summerPend.title:'');if(u.pendKey!==pk){u.pendKey=pk;u.seqT=performance.now();}}const r0=R;R=Math.random;try{drawScreen();}finally{R=r0;}miniStage();autosave();}
// the creator's preview card shrinks once you scroll into the options, so it never hides the grid
function miniStage(){const st=typeof document!=='undefined'&&document.querySelector('.lookcard .stage');if(!st)return;const pin=st.getBoundingClientRect().top<=parseFloat(getComputedStyle(st).top||'64')+1;const on=st.classList.contains('mini'),want=on?(pin&&(window.scrollY||0)>60):(pin&&(window.scrollY||0)>120);if(want===on)return;const h0=st.offsetHeight;st.classList.toggle('mini',want);st.style.marginBottom=want?(10+h0-st.offsetHeight)+'px':'';}
if(typeof addEventListener==='function')addEventListener('scroll',miniStage,{passive:true});
let wnBooted=false,lastRvRetireKey=null;
function drawScreen(){const st=S.stage;let h='';const q=UI().seq;if(q&&q.st!==st)UI().seq=null;
  const atHome=typeof appMode==='function'&&appMode()==='home';
  if((st==='build'||atHome)&&UI().intro==null&&!UI().introSeen&&!document.documentElement.classList.contains('wt')){UI().introSeen=1;if(Store.ok()&&!introSeen())UI().intro=0;}
  if((st==='build'||atHome)&&!wnBooted&&UI().intro==null&&!document.documentElement.classList.contains('wt')){wnBooted=true;if(Store.ok()&&!globalThis.__io&&introSeen()&&!whatsNewSeen())UI().whatsNew=true;}
  if(st==='nba'&&S.rehabPending)UI().seq=null;
  if(UI().intro!=null)h=introHTML();
  else if(UI().whatsNew)h=whatsNewHTML();
  else if(UI().menu&&UI().menu!=='open')h=menuHTML();
  else if(atHome&&typeof homeHTML==='function')h=homeHTML();
  else if(st==='build')h=buildHTML();
  else if(UI().prof&&st!=='build')h=profileHTML();
  else if(st==='nba'&&S.rehabPending)h=rehabClinicHTML();
  else if(UI().seq&&st!=='draft')h=seqHTML();
  else if(st==='hs'){const i=S.hs.length;h=`${hdr('High School')}${playerCard(true)}${S.summerPend?summerCard():S.lastResult&&UI().seenRes===S.lastResult?'':resultCard()}${classCard()}${seasonList(S.hs)}`+(S.summerPend?'':dock(`<button onclick="playSeason(simHS)">Play ${YR[i]} Year</button>`));}
  else if(st==='offers'){const n=stars();h=`${hdr('Recruiting')}${playerCard(true)}<div class="card"><div class="sh">🎓 <span class="grow">Scholarship offers</span><b>${S.offers.length}</b></div><div class="row" style="align-items:baseline"><h2 style="margin:0">${n}-star recruit</h2>${starsHTML(n)}</div>
    <div class="sub">${n>=5?'Every program in the country wants you. Take your pick.':n===4?'Plenty of big-time options.':n===3?'A few solid options.':'Slim pickings. Make the most of it.'}</div>
    ${S.offers.map((o,i)=>`<button class="opt" onclick="chooseSchool(${i})"><div class="grow"><div class="t">${o.name}</div><small>${TIER[o.tier].lbl} · ${TIER[o.tier].d}</small><span class="risk l" style="text-transform:none;letter-spacing:0;font-size:.74rem">${o.perk[0]}: ${o.perk[1]}</span></div></button>`).join('')}
    <div class="note">Stars come from skill (OVR) plus hype from big games, camps, mixtapes and Star Power.</div></div>${seasonList(S.hs)}`;}
  else if(st==='college'&&S.mm)h=mmHTML();
  else if(st==='college'&&S.portal){const pr=typeof bonusAvailable==='function'&&bonusAvailable('portal_refresh');h=`${hdr('Transfer Portal')}${playerCard(true)}<div class="card flash"><div class="sh">🔄 <span class="grow">College Transfer Portal</span><b>${S.portal.length} offers</b></div>
    <div class="sub">Leaving <b>${esc(S.school)}</b> (${TIER[S.tier].lbl})? Pick a new program for your ${YR[S.col.length]||'next'} season — chase a title at a Blue Blood or command the offense at a new home.</div>
    ${S.portal.map((o,i)=>`<button class="opt" onclick="pickTransfer(${i})"><div class="grow"><div class="t">${esc(o.name)}</div><small>${TIER[o.tier].lbl} · ${TIER[o.tier].d}</small><span class="risk l" style="text-transform:none;letter-spacing:0;font-size:.74rem">${o.perk[0]}: ${o.perk[1]}</span></div></button>`).join('')}
    ${pr?`<button class="opt bonus-opt" onclick="openBonusSheet('portal_refresh')"><div class="grow"><div class="t">🔄 Refresh Offers (1×/career)</div><small>Generate a new set of transfer programs (${bonusViaLabel('portal_refresh')}) — shares 1×/career slot with Secret Workout.</small></div></button>`:''}
    </div>${seasonList(S.col)}`+dock(`<button class="ghost" onclick="cancelPortal()">◀ Stay at ${esc(S.school)}</button>`);}
  else if(st==='college'){const y=S.col.length;let dk='';h=`${hdr(S.school)}${playerCard(true)}${S.summerPend?summerCard():S.colNext?resultCard():''}${classCard()}`;
    if(S.summerPend){}
    else if(S.colNext)dk=`<button onclick="playSeason(simCol)">Play ${YR[y]} Season</button>`;
    else if(!y)dk=`<button onclick="playSeason(simCol)">Play Freshman Season</button>`;
    else{const[a,b]=projRange(),ab={18:'+9',19:'+7',20:'+4',21:'+1',22:'−2',23:'−5'}[draftAge()]??'−7';
      h+=`<div class="card flash"><div class="sh">📋 <span class="grow">Draft decision</span><b>Age ${draftAge()} on draft night</b></div><div style="font-size:1.25rem;font-weight:800">${pickTxt(a)} – ${pickTxt(b)}</div><div class="sub">Projected range if you declare now</div>
      ${a>30?`<div class="ev bad">⚠️ Outside the first round${b>=61?', and you could go undrafted':''}. ${S.mustDeclare?'You are out of eligibility, so the combine is your last shot.':'Another year could help.'}</div>`:''}
      <details><summary>How draft stock works</summary><div class="sub">Scouts love youth: ${ab.startsWith('+')?`you get a ${ab} youth bonus`:`you take a ${ab.slice(1)} age penalty`} at age ${draftAge()}. Each year you stay you can improve, but scouts knock you for age, so your stock can drop even after a great year. The combine can still move you a few spots.</div></details></div>`;
      dk=S.mustDeclare?`<div class="two"><button onclick="declare()">Declare for the Draft</button><button class="ghost" disabled>Out of eligibility</button></div>`:`<div class="two"><button onclick="declare()">Declare for the Draft</button><button class="ghost" onclick="returnSchool()">Return for ${YR[y]} Year</button></div><button class="ghost sm" onclick="openPortal()">🔄 Enter Transfer Portal</button>`;}
    h+=(S.colNext?'':resultCard())+seasonList(S.col)+dock(dk);}
  else if(st==='draft'){const p=S.pick,cb=S.combine,d0=S.board.length*.3;
    h=`${hdr('Draft Night')}<div class="card"><div class="sh">📏 <span class="grow">Combine</span></div><div class="stat4">${[['VERT',cb.vert+'"'],['SPRINT',cb.sprint+'s'],['BENCH',cb.bench],['WINGSPAN',ht(cb.wing)]].map(([l,v])=>`<div class="stat"><b>${v}</b>${l}</div>`).join('')}</div>
    <div class="note">${cb.adj>=1?'📈 Scouts are buzzing. Your stock is rising.':cb.adj<=-1?'📉 Underwhelming testing. Your stock slips.':'➖ Solid testing. No big moves.'}${S.projD?(p<S.projD[0]?' Teams liked you more than projected.':p>S.projD[1]?' But teams still passed on you longer than projected.':''):''}</div></div>
    <div class="card"><div class="sh">🎙️ <span class="grow">On the clock</span></div>${S.board.length?'':`<div class="ev reveal">🎙️ <b>With the first pick in the draft...</b></div>`}${S.board.map((b,i)=>`<div class="ev reveal" style="animation-delay:${i*.3}s"><span class="muted">#${b.n}</span> <b>${b.name}</b> <span class="muted">${b.pos} · ${b.school}</span></div>`).join('')}</div>
    <div class="card reveal" style="text-align:center;animation-delay:${d0+.3}s"><div class="avwrap">${avatar(teamLook(S.look),S.age,96,1)}</div><div class="sub">${p>=61?'60 names called. Yours isn’t one of them.':`With the #${p} pick in the NBA Draft, the`}</div>
    <div class="big" style="margin:6px 0">${p>=61?'Undrafted':S.team}</div><div class="sub">${p>=61?`You sign a two-way deal with the ${S.team}. Time to prove everyone wrong.`:`select <b>${esc(S.name)}</b> out of ${S.school}`}</div>
    <div style="margin-top:10px"> <span class="pill">Scout grade ${grade(S.scoutAtDraft)}</span>  <span class="pill">True ceiling ???</span> <span class="pill">Age ${S.age}</span></div></div>
    <div class="card reveal" style="animation-delay:${d0+.7}s"><div class="ev">⚔️ <span>Also in this class: <b>${S.rival.name}</b>, taken by the ${S.rival.team}. The media is already calling him your rival.</span></div></div>`+dock(`<button onclick="startNBA()">Start NBA Career</button>`);}
  else if(st==='nba'&&S.pend&&S.pend.kind==='clutch')h=hdr('Playoffs')+clutchHTML();
  else if(st==='nba'&&S.poLive&&S.cur)h=poHTML();
  else if(st==='nba'){let dk='';const risk=!S.pend&&S.farewell===S.nba.length+1&&S.bank>=10&&ovr()>=63&&!(UI().auto&&UI().autoWhy)?`<div class="card result"><div class="ev gold">🏁 <b>This is your final season.</b></div><div class="sub">You have ${S.bank} unspent points. Spend them now: they are worth nothing after you retire.</div><button class="wide" style="margin-top:8px" onclick="openProfile('skills')">Spend points</button></div>`:!S.pend&&S.nba.length&&S.bank>0&&ovr()<63&&!(UI().auto&&UI().autoWhy)?`<div class="card result bad"><div class="ev bad">⚠️ <b>Your roster spot is at risk at ${OV()} OVR.</b></div><div class="sub">You have ${S.bank} unspent points. Spend them before the next season, or you could be cut.</div><button class="wide" style="margin-top:8px" onclick="openProfile('skills')">Spend points</button></div>`:'';h=S.pend?`${hdr('NBA Career')}${autoCard()}${resultCard()}${decisionCard()}${simmedCard()}${playerCard(true)}${legacyCard()}`:`${hdr('NBA Career')}${autoCard()}${risk}${simmedCard()}${playerCard(true)}${legacyCard()}${resultCard()}`;
    if(S.pend)dk=`<button disabled>Make your call above</button>`;else{h+=goalsCard();if(S.nba.length>=2&&!S.farewell&&(S.faAt||0)>S.nba.length&&S.lastFa!==S.nba.length&&!S.nba[S.nba.length-1].aw.includes('Champion')&&(S.tradeAskAt==null||S.nba.length-S.tradeAskAt>=2))h+=`<div class="card"><div class="row" style="gap:10px;flex-wrap:nowrap"><div class="grow sub" style="margin:0">Not happy with the ${esc(tShort(S.team))}? You can ask out (once every two seasons).</div><button class="ghost sm" onclick="askTrade();render();scrollTo(0,0)">📞 Request a trade</button></div></div>`;dk=`<button onclick="UI().auto=0;UI().autoWhy=null;playSeason(simNBA)">Sim Season ${S.nba.length+1}</button><div class="two"><button class="ghost" onclick="simAll()">Next Decision ⏩</button><button class="ghost" onclick="wholeCareer()">Whole Career ⏭</button></div>`;}
    if(S.nba.length)h+=seasonCard(S.nba[S.nba.length-1]);
    h+=rivalryCard()+allTimeCard()+leagueCard();if(S.nba.length>1)h+=`<details class="card"><summary>📊 Season log · ${S.nba.length} season${S.nba.length===1?'':'s'}</summary>${seasonTable(true)}</details>`;
    h+=dock(dk);}
  else if(st==='end'){if(typeof LB!=='undefined')LB.onEndScreen();if(!globalThis.__io&&!REPLAY&&S.weeklyResult&&!S.weeklyResult.practice&&!S._wkSubmitted&&typeof WEEKLY!=='undefined'&&typeof WEEKLY.submitResult==='function'){S._wkSubmitted=true;WEEKLY.submitResult(S.weeklyResult);}if(!globalThis.__io&&!REPLAY&&typeof rvTry==='function'){const rvKey=`${S.runUid||''}|${S.name||''}|${S.nba?S.nba.length:0}|${S.diff||''}`;if(rvKey!==lastRvRetireKey){const c0=career(),sc0=goatScore(c0),[t0]=tierOf(sc0,c0),r0=(c0.cnt&&c0.cnt.Champion)||0,m0=(c0.cnt&&c0.cnt.MVP)||0;if(t0==='🐐 THE GOAT'||t0==='Hall of Famer'||r0>0||m0>0){lastRvRetireKey=rvKey;rvTry('retire');}}}h=endHTML();}
  if(UI().menu==='open')h+=drawerHTML();
  if(typeof overlayHTML==='function')h+=overlayHTML();
  app.innerHTML=h;iconize(app);if(typeof initCardGestures==='function')try{initCardGestures(app);}catch(e){console.warn(e);}try{fxBefore();sndReact();fxAfter();}catch(e){console.warn(e);}if(!app.contains(document.activeElement))document.body.classList.remove('kb');const d=app.querySelector('.dock');document.documentElement.style.setProperty('--dockH',(d?d.offsetHeight:0)+'px');}
function rehabClinicHTML(){const r=S.rehabPending;if(!r)return'';
  const can=typeof bonusAvailable==='function'&&bonusAvailable('injury_clinic');
  const via=typeof bonusViaLabel==='function'?bonusViaLabel('injury_clinic'):'Token or Ad';
  const drops=[r.spDrop?`Speed −${r.spDrop}`:'',r.vtDrop?`Vertical −${r.vtDrop}`:'',r.clDrop?`Ceiling −${r.clDrop}`:''].filter(Boolean).join(' · ');
  const dk=can?`<button onclick="openBonusSheet('injury_clinic')">🩺 Rehab Clinic (${via})</button><button class="ghost" onclick="resolveClinic(false)">Accept Injury</button>`:`<button class="danger" onclick="resolveClinic(false)">Accept Injury</button>`;
  return`${hdr('Injury Alert')}${playerCard(true)}<div class="card rehab-card flash">
    <div class="sh">🚑 <span class="grow">Major Injury Alert</span><b class="bad">Season ${S.nba.length+1}</b></div>
    <div class="pn bad" style="margin-bottom:2px">${esc(r.name||'Major injury')}</div>
    <div class="sub">Projected absence: <b>${r.games} games</b> this season.</div>
    <div class="ev bad" style="margin-top:10px">⚠️ <span>Without specialist intervention: <b>${drops||'Speed, Vertical & Ceiling drop'}</b>, half your offseason dev points are lost, and future injury risk rises.</span></div>
    ${can?`<div class="rehab-offer"><div class="ev good" style="margin:0">🩺 <span><b>Injury Rehab Clinic (1×/career):</b> Downgrade to <b>${esc(r.minorName||'a minor setback')} (${r.minorGames} games)</b> with <b>zero</b> Speed, Vertical, Ceiling, or development penalties.</span></div></div>`:'<div class="note">No GOAT Tokens or rewarded ads available right now. You can earn GOAT Tokens from Day 7 Daily Streak chests.</div>'}
  </div>`+dock(dk);}
const isField=e=>e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&e.target.type!=='range';
document.addEventListener('focusin',e=>{if(isField(e))document.body.classList.add('kb');});
document.addEventListener('focusout',e=>{if(!isField(e))return;document.body.classList.remove('kb');setTimeout(()=>{window.scrollTo(window.scrollX,window.scrollY);document.body.style.minHeight='100.1vh';requestAnimationFrame(()=>document.body.style.minHeight='');},60);});
if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(visualViewport.height>=innerHeight-1&&!document.activeElement?.matches?.('input[type=text]'))window.scrollTo(window.scrollX,window.scrollY);});
const BIG=['clutch','fa','retire','farewell','trade'];
function simEnd(){let g=0;while(S.stage==='nba'&&g++<120){if(S.rehabPending&&typeof applyClinicDecision==='function')applyClinicDecision(false);else if(S.pend&&BIG.includes(S.pend.kind)&&!SAVE_OFF)break;else if(S.pend)choose(S.pend.kind==='summer'?S.pend.opts.length-2:S.pend.kind==='clutch'?S.pend.best:0);else if(S.poLive)poSkipAll();else simNBA(true);}render();scrollTo(0,0);}
// Whole Career: fast-sims the rest of the pro career to retirement with intentionally mid auto-spend
// and routine safe choices so one tap reaches the career recap without letting players cheese optimal grinds.
function wholeCareer(){const u=UI();u.auto=0;u.autoWhy=null;u.seq=null;u.simmed=null;u.spend=false;
  const r0=render;render=()=>{};let g=0;
  try{while(S.stage==='nba'&&g++<200){
    if(S.rehabPending&&typeof applyClinicDecision==='function')applyClinicDecision(false);
    else if(S.pend){const p=S.pend,k=p.kind;
      const idx=k==='retire'||k==='farewell'?Math.min(1,p.opts.length-1):0;
      choose(idx);}
    else if(S.poLive)poSkipAll();
    else{if(S.bank>0)midAutoSpend();simNBA(true);}
  }}finally{render=r0;}
  u.seq=null;u.auto=0;u.autoWhy=null;render();scrollTo(0,0);}
function autoStep(){const u=UI();u.autoWhy=null;
  if(u.auto&&S.stage==='nba'){if(S.pend){u.autoWhy='call';render();scrollTo(0,0);return;}
    if(!u.goOn&&S.nba.length>=1&&ovr()<63&&S.bank>0){u.autoWhy='cut';render();scrollTo(0,0);return;}
    if(!u.goOn&&S.farewell===S.nba.length+1&&S.bank>=10){u.autoWhy='points';render();scrollTo(0,0);return;}
    if(!u.goOn&&S.bank>=60&&OV()<99&&S.nba.length-(u.ptsPauseAt??-9)>=3){u.ptsPauseAt=S.nba.length;u.autoWhy='points';render();scrollTo(0,0);return;}
    u.goOn=0;playSeason(()=>simNBA(true));return;}
  if(S.stage!=='nba')u.auto=0;render();scrollTo(0,0);}
function autoCard(){const u=UI();if(!u.auto||!['cut','points'].includes(u.autoWhy))return'';if(u.autoWhy==='points'&&S.bank<10)return`<div class="card flash"><div class="ev good">✅ Points spent. Tap Whole Career ⏭ to keep going.</div></div>`;
  return`<div class="card flash"><div class="ev gold">⏸ Career sim paused: ${u.autoWhy==='cut'?`your roster spot is at risk at ${OV()} OVR. Spend your ${S.bank} points to raise it`:`you have ${S.bank} bonus points to spend`}. Then tap Whole Career ⏭ to keep going.</div>${u.autoWhy==='cut'?`<button class="wide" style="margin-top:8px" onclick="openProfile('skills')">Spend points</button>`:''}</div>`;}
function simmedCard(){const q=UI().simmed;if(!q||S.stage!=='nba')return'';const rows=S.nba.slice(q[0],q[1]);if(!rows.length)return'';
  return`<div class="card"><div class="sh">⏩ <span class="grow">While you simmed</span><b class="muted">${rows.length} season${rows.length>1?'s':''}</b></div>${rows.map(s=>`<div class="ev"><span><b>Season ${s.yr}</b> · ${esc(tShort(s.team))} ${s.wins}-${82-s.wins} · ${f1(s.ppg)} / ${f1(s.rpg)} / ${f1(s.apg)} · ${s.po||'Missed playoffs'}${s.ovrIn!=null&&s.ovr?` · OVR ${s.ovrIn} to ${Math.round(dsp(s.ovr))}`:''}${s.aw.length?` · <span class="gold">${s.aw.join(', ')}</span>`:''}</span></div>`).join('')}<div class="note">Full season cards are in your profile timeline.</div></div>`;}
function simAll(){UI().simmed=null;UI().auto=0;UI().autoWhy=null;let g=0;const n0=S.nba.length,bigS=l=>l&&l.aw.some(x=>/Champion|^MVP$/.test(x));while(S.stage==='nba'&&!S.pend&&g++<25){if(S.rehabPending&&typeof applyClinicDecision==='function')applyClinicDecision(false);else simNBA(true);if(bigS(S.nba[S.nba.length-1]))break;}
  // a title or MVP season, or the last season of a career, always gets its story
  if(S.nba.length>n0&&(bigS(S.nba[S.nba.length-1])||S.stage==='end')&&!(S.pend&&['clutch','mid'].includes(S.pend.kind)))startSeq();else if(S.nba.length>n0)UI().simmed=[n0,S.nba.length];render();scrollTo(0,0);}
function weeklyEndCard(){
  const r=S&&S.weeklyResult;if(!r)return'';
  const trophy=typeof weeklyTrophySVG==='function'?weeklyTrophySVG(r.challengeId,r.medal||'bronze',56):'';
  const medTxt=r.medal?r.medal.toUpperCase():'QUALIFIED';
  const rw=[];
  if(r.gemsAwarded)rw.push(`+${r.gemsAwarded} gem${r.gemsAwarded===1?'':'s'}`);
  if(r.tokenAwarded)rw.push(`+${r.tokenAwarded} GOAT Token`);
  if(r.overflowGems)rw.push(`+${r.overflowGems} gems (Token cap)`);
  return`<div class="card flash">
    <div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap">
      ${trophy?`<div style="flex:none">${trophy}</div>`:''}
      <div class="grow">
        <div class="sh" style="margin-bottom:3px">🎯 <span class="grow">Weekly Challenge${r.practice?' (Practice)':''}</span><b class="gold">${esc(medTxt)}</b></div>
        <div style="font-weight:800;font-size:1.05rem">${esc(r.name||'Weekly Challenge')} · <span class="gold">${Number(r.score||0).toLocaleString()} pts</span></div>
        <div class="sub" style="margin-top:2px">${r.practice?'Practice run — zero attempts spent and no leaderboard submission.':`${rw.length?`Earned ${rw.join(' · ')}. `:''}Best this week: <b>${Number(r.bestScore||r.score||0).toLocaleString()}</b> · ${r.attemptsLeft??0} scored attempt${r.attemptsLeft===1?'':'s'} left.`}</div>
      </div>
    </div>
    <button class="ghost wide sm" style="margin-top:10px" onclick="openMenu('weekly')">🎯 Open Weekly Challenge Hub</button>
  </div>`;
}
function starting5RecommenderCard(){
  if(typeof rankCardList!=='function')return'';
  const cards=typeof eligibleGoatCards==='function'?eligibleGoatCards():rankCardList();
  const prog=typeof rankedProgress==='function'?rankedProgress():{qualifyingRetirements:cards.length,unlocked:cards.length>=5};
  const sqCards=typeof rankedSquadCards==='function'?rankedSquadCards():[];
  const REC_BY_SLOT={
    PG:{slot:'PG',archIdx:3,height:74,shortName:'Floor General',title:'a Playmaking Point Guard',reason:'Lead ball-handler to run the offense and lift Playmaking.'},
    SG:{slot:'SG',archIdx:0,height:77,shortName:'Sharpshooter',title:'a Floor-Spacing Guard',reason:'Perimeter shooting threat to stretch the defense.'},
    SF:{slot:'SF',archIdx:2,height:79,shortName:'Two-Way Wing',title:'a Two-Way Wing',reason:'Versatile wing defender and scorer on the perimeter.'},
    PF:{slot:'PF',archIdx:5,height:81,shortName:'Post Bully',title:'a Physical Power Forward',reason:'Interior muscle, scoring touch, and rebounding presence.'},
    C:{slot:'C',archIdx:1,height:84,shortName:'Rim Protector',title:'a Rim-Protecting Center',reason:'Defensive anchor to lock down the paint and glass.'}
  };
  let rec=REC_BY_SLOT.PG,badge=`${Math.min(5,prog.qualifyingRetirements||0)}/5 GOAT builds`,detail='';
  if(sqCards.length===5&&typeof rateRankedSquad==='function'){
    const rated=rateRankedSquad(sqCards);
    const bars=[
      ['P',rated.P,'Playmaking',REC_BY_SLOT.PG],
      ['S',rated.S,'Spacing',REC_BY_SLOT.SG],
      ['R',rated.R,'Rim Defense',REC_BY_SLOT.C],
      ['D',rated.D,'Perimeter Defense',REC_BY_SLOT.SF],
      ['B',rated.B,'Rebounding',REC_BY_SLOT.PF]
    ].sort((a,b)=>a[1]-b[1]);
    const low=bars[0];
    rec=low[3];
    badge=`Lowest Bar: ${low[2]} ${Math.round(low[1])}`;
    detail=`Your Starting 5's biggest upgrade is <b>${low[2]}</b> (currently <b>${Math.round(low[1])}</b>). ${rec.reason}`;
  }else{
    const havePos=new Set(cards.map(c=>c&&c.peak&&c.peak.pos).filter(Boolean));
    const miss=['PG','C','SF','SG','PF'].find(p=>!havePos.has(p))||'PG';
    rec=REC_BY_SLOT[miss];
    const need=Math.max(0,5-(prog.qualifyingRetirements||0));
    detail=!prog.unlocked
      ?`Retire <b>${need} more GOAT-difficulty build${need===1?'':'s'}</b> to unlock Ranked Starting 5 — missing a natural <b>${rec.slot}</b>. ${rec.reason}`
      :cards.length<5
        ?`You have <b>${cards.length}/5</b> GOAT trading cards — missing a natural <b>${rec.slot}</b>. ${rec.reason}`
        :`You have ${cards.length} GOAT cards ready! Slot your 5 starters or draft a fresh <b>${rec.slot}</b>. ${rec.reason}`;
  }
  const goatMinted=S.diff==='goat'&&!S.daily&&!S.weekly;
  const hofMinted=S.diff==='hof'&&!S.daily&&!S.weekly;
  const allVault=typeof rankCardList==='function'?rankCardList():[];
  const mintedCard=(goatMinted||hofMinted)?(allVault.find(c=>c&&c.name===S.name&&c.diff===S.diff)||allVault[0]||null):null;
  const shareMintedBtn=mintedCard&&typeof shareTradingCard==='function'?`<button type="button" class="ghost sm share-btn" style="flex:none" onclick="shareTradingCard('${esc(mintedCard.id)}')">${typeof shareIconSVG==='function'?shareIconSVG():''} Share Card</button>`:'';
  return`<div class="card rk-rec">
    <div class="sh">🏆 <span class="grow">Your Starting 5 Needs…</span><b class="gold">${esc(badge)}</b></div>
    ${goatMinted?`<div class="ev good" style="margin:0 0 8px;align-items:center">🃏 <span class="grow"><b>Ranked GOAT Card minted!</b> ${esc(S.name)} is now in your Card Vault${S.rankProgressUpdate&&S.rankProgressUpdate.justUnlocked?' · 🎉 Ranked Starting 5 UNLOCKED!':''}.</span>${shareMintedBtn}</div>`:''}
    ${hofMinted?`<div class="ev" style="margin:0 0 8px;align-items:center">🏛️ <span class="grow"><b>Legacy HOF Collectible minted!</b> Retire 5 GOAT-difficulty builds to play Rated Ranked Starting 5.</span>${shareMintedBtn}</div>`:''}
    <div style="font-weight:800;font-size:1.05rem;margin-bottom:3px">Draft ${esc(rec.title)}</div>
    <div class="sub">${detail}</div>
    <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
      <button class="diff-goat" onclick="typeof startRecommendedBuild==='function'?startRecommendedBuild(${rec.archIdx},${rec.height}):(buildAnother(),setDiff('goat'),applyArch(${rec.archIdx}))">🐐 Start GOAT ${rec.slot}</button>
      <button class="ghost" onclick="typeof enterMode==='function'?enterMode('ranked'):openMenu('ranked')">🏆 Starting 5</button>
    </div>
  </div>`;
}
function endHTML(){const c=career(),sc=goatScore(c),[t,d]=tierOf(sc,c),k=c.cnt,g=x=>k[x]||0;
  const p=S.pick,sg=grade(S.scoutAtDraft),tc=grade(Math.max(S.ceiling,c.peak));let story;
  const lowT=['Bust','Journeyman','Role Player'].includes(t);if(p<=10&&c.peak<72&&lowT)story='One of the biggest busts of your draft class.';else if(p<=10&&lowT)story='You never lived up to your lottery billing.';else if(p>=31&&c.peak>=84)story='The steal of the draft. 29+ teams passed on a superstar.';
  else if(p>=15&&c.peak>=86)story='Teams slept on you. They regret it.';else if(p<=3&&c.peak>=88)story='You lived up to every ounce of the hype.';else{const v=a=>a[(S.nba.length+S.pick+(S.name||'').length)%a.length],gs=g('Champion');
    if(t==='Bust'||t==='Journeyman')story=v(['It just never came together.','The league figured you out fast.','Some guys just aren’t built for the league.']);
    else if(S.nba.length<=6)story=v(['A short window, but you made it to the league.','In and out of the league before you could settle in.','Your body and your luck never gave you a real run.']);
    else if(gs>=3&&!['GOAT','Top 10 All-Time'].some(x=>t.includes(x)))story=v(['A winner first. The rings speak for themselves.','Wherever you went, banners followed.']);
    else if(c.peak>=S.ceiling-1&&S.bank<40)story=['THE GOAT','Top 10 All-Time','Hall of Famer'].some(x=>t.includes(x))?v(['You squeezed every drop out of your talent.','You maxed out every gift you had, and then some.','You reached your ceiling and lived there for a decade.']):v(['You made the most of what you had.','You got everything out of your game. No regrets.','A pro’s pro. You maxed out your tools.']);
    else story=v(['You left some potential on the table.',(S.nba.filter(x=>x.inj).length>=2?'There was more in the tank. Injuries and bad luck took it.':'There was more in the tank. You never quite put it all together.'),'Good career. You wonder what could have been.']);}
  const acc=[['Comeback Player','💪 Comeback Player'],['Champion','🏆 Champion'],['MVP','👑 MVP'],['Finals MVP','🏅 Finals MVP'],['All-NBA 1st','🥇 All-NBA 1st'],['All-NBA 2nd','🥈 All-NBA 2nd'],['All-NBA 3rd','🎖️ All-NBA 3rd'],['All-Star','⭐ All-Star'],['DPOY','🛡️ DPOY'],['Scoring Title','🔥 Scoring title'],['ROY','🌟 Rookie of the Year'],['6MOY','🪑 6th Man'],['MIP','📈 Most Improved']].filter(([x])=>g(x));
  const bm=benchList(c),rv=S.rival,meR=S.nba.filter(s=>s.aw.includes('Champion')&&s.mins>=20).length*5+g('MVP')*3+g('All-Star')*.8+c.pts/2500,rvR=rv?rv.rings*5+rv.mvps*3+((rv.aw&&rv.aw['All-Star'])||0)*.8+rv.pts/2500:0;
  return`${hdr(esc(S.name))}<div class="sub">${S.retired==='Retires'?'You retire':S.retired} at age ${S.age} after ${c.seasons} season${c.seasons===1?'':'s'}.</div>${plaqueHTML(c,sc,t)}
  <div class="sub" style="text-align:center">${d}</div>${S.newStd?`<div class="card flash" style="text-align:center"><div class="sh" style="justify-content:center">🐐 <span>${S.newStd.prev?'New GOAT standard!':'You set the GOAT standard'}</span></div><div class="sub">${S.newStd.prev?`You broke ${esc(S.newStd.prev.name)}’s record of ${S.newStd.prev.score}. `:''}${sc} is now the record every future career on ${diff().name.replace(/^\S+\s/,'')} has to beat.</div></div>`:''}<div class="note" style="text-align:center">📸 Screenshot the plaque and send it</div>
  <div class="card"><div class="sh">📜 <span class="grow">The story</span></div><div class="gold" style="font-weight:700">${story}</div><div style="margin-top:6px"> <span class="pill">Scout grade ${sg}</span> <span class="pill">True ceiling <b class="gold">${tc}</b></span> <span class="pill">Peak ${grade(c.peak)}</span></div><div class="note">${pickTxt(p)} out of ${S.school} at age ${S.age-c.seasons+1}</div>${(()=>{const m=S.mentee&&S.L?S.L.P.find(x=>x.id===S.mentee):null;return m?`<div class="ev">🧑‍🏫 Your protégé ${m.name}: ${(m.aw['All-Star']||0)} All-Star selection${(m.aw['All-Star']||0)===1?'':'s'}, ${Math.round(m.car.pts).toLocaleString()} points</div>`:'';})()}</div>
  ${(()=>{const h=highlights();return h.length?`<div class="card"><div class="sh">🎬 <span class="grow">Career highlights</span></div>${h.map(x=>`<div class="ev">${x}</div>`).join('')}</div>`:'';})()}
  ${acc.length?`<div class="card"><div class="sh">🏆 <span class="grow">Accolades</span></div>${acc.map(([x,l])=>`<span class="pill gold">${l} ×${g(x)}</span>`).join('')}</div>`:''}
  ${inductionHTML(t)}${goatDebateHTML()}${jerseyHTML()}
  ${rv?`<div class="card"><div class="sh">⚔️ <span class="grow">Rivalry</span><b class="${meR>=rvR?'good':'bad'}">${meR>=rvR?'Won':'Lost'}</b></div><table><tr><th></th><th>${esc(S.name)}</th><th>${rv.name}</th></tr><tr><td>Rings</td><td>${g('Champion')}</td><td>${rv.rings}</td></tr><tr><td>MVPs</td><td>${g('MVP')}</td><td>${rv.mvps}</td></tr><tr><td>Points</td><td>${Math.round(c.pts).toLocaleString()}</td><td>${Math.round(rv.pts).toLocaleString()}</td></tr></table><div class="note">${meR>=rvR?'You won the rivalry.':'History remembers '+rv.name+' first.'} Rings count most (titles where you played real minutes), then MVPs, All-Star seasons and career points.${(S.oldRivals||[]).length?` Earlier rival${S.oldRivals.length>1?'s':''}: ${S.oldRivals.map(r=>`${esc(r.name)} (${r.rings} ring${r.rings===1?'':'s'})`).join(', ')}.`:''}${S.rvH2H?` Head-to-head: ${S.rvH2H.w}-${S.rvH2H.l}, and ${S.rvH2H.pw}-${S.rvH2H.pl} in playoff series.`:''}</div></div>`:''}
  <div class="card"><div class="sh">🪙 <span class="grow">Generational Talent Points</span><b class="gold">${diff().mult?'+'+(S.gtpRun||0):'—'}</b></div>${diff().mult?`<div class="sub">Earned on ${diff().name.replace(/^\S+\s/,'')} (${diff().mult}× bonus already included below). Your bank: <b>${gtpBank()}</b></div><details><summary>Breakdown</summary><div class="sub">${(S.gtpLog||[]).map(([w,g])=>w+' +'+g).join(' · ')}</div></details>`:'<div class="sub">Rookie earns no GTP and unlocks no achievements. Try Pro or Hall of Fame.</div>'}</div>
  <details class="card"><summary>📊 More career numbers</summary><div class="stat3" style="margin-top:10px">${[['TOTAL STL',Math.round(c.stl||0).toLocaleString()],['TOTAL BLK',Math.round(c.blk||0).toLocaleString()],['GAMES',c.gp],['TOTAL REB',Math.round(c.reb).toLocaleString()],['TOTAL AST',Math.round(c.ast).toLocaleString()],['PEAK OVR',dsp(c.peak)]].map(([l,v])=>`<div class="stat"><b>${v}</b>${l}</div>`).join('')}</div></details>
  <details class="card"><summary>🌟 Legend benchmarks · ${bm.filter(x=>x[1]).length}/${bm.length}</summary>${bm.map(([l,ok])=>`<div class="ev ${ok?'good':'muted'}">${ok?'✅':'⬜'} ${l}</div>`).join('')}</details>
  ${(S.log||[]).length?`<details class="card"><summary>📝 Career decisions · ${S.log.length}</summary>${S.log.map(x=>`<div class="ev">${x}</div>`).join('')}</details>`:''}
  ${rewardCard()}${weeklyEndCard()}${starting5RecommenderCard()}${lbEndCard(c,sc)}${eraCard()}<details class="card"><summary>🏀 Season log · ${c.seasons}</summary>${seasonTable(false)}</details>${S.nba.length?`<div class="sh" style="margin:14px 0 6px">${icon('calendar','ici')} <span class="grow">Your final season</span></div>`+seasonCard({...S.nba[S.nba.length-1],notes:(S.nba[S.nba.length-1].notes||[]).map(x=>x.replace(/📈 Development: \+\d+ pts to spend · /,'📉 ')).filter(x=>!/pts to spend/.test(x))})+((S.nba[S.nba.length-1].clutch||[]).length?`<div class="card">${S.nba[S.nba.length-1].clutch.map(x=>`<div class="ev ${x.won?'good':'bad'}">${x.won?'✅':'💔'} ${x.title}: ${esc(x.text)}</div>`).join('')}</div>`:''):''}${achHTML(S.newAch)}${hofHTML()}`+dock(`<button onclick="buildAnother()">Build Another</button>`);}
function hofHTML(full){const h=hallList();if(!h.length)return'';
  return`<details class="card" ${full?'open':''}><summary>🏛️ Your Hall of Builds · ${h.length}</summary><div class="hofl">${h.map((x,i)=>`<div class="hofr"><div class="hk">${i+1}</div><div><div class="hname"><b>${esc(x.name)}</b><span class="htier">${x.tier}</span></div><div class="hrole">${x.arch?esc(x.arch):x.pos}${x.bd?` · ${x.bd} badge${x.bd===1?'':'s'}`:''}</div><div class="hstats"><span>${x.diff?DIFFS[x.diff].name.split(' ')[0]+' ':''}Score <b>${x.score}</b></span><span><b>${f1(x.ppg)}</b> PPG</span><span><b>${x.rings}</b> ring${x.rings===1?'':'s'}</span><span><b>${x.mvp}</b> MVP</span><span>${x.pick>=61?'Undrafted':'Pick <b>#'+x.pick+'</b>'}</span></div>${x.hl&&x.hl.length?`<div class="note">${x.hl.map(esc).join(' · ')}</div>`:''}</div></div>`).join('')}</div></details>`;}
function achHTML(fresh,full){const have=achHave(),n=Object.keys(have).length;fresh=fresh||[];
  return`<details class="card" ${full||fresh.length?'open':''}><summary>🏆 Achievements · ${n}/${ACH.length}${S.diff==='rookie'?' · none on Rookie':''}${fresh.length?` · <span class="gold">${fresh.length} new</span>`:''}</summary>${S.diff==='rookie'&&S.stage==='end'?'<div class="note">🔒 Achievements don’t unlock on Rookie.</div>':S.stage!=='end'&&S.stage!=='build'?'<div class="note">Achievements unlock when your career ends.</div>':''}
  <div class="ach">${ACH.map(([id,l,d])=>`<div class="${have[id]?'got':''} ${fresh.includes(id)?'new':''}"><b>${have[id]?l:'🔒 '+l.replace(EMO_RE,'').trim()}</b>${have[id]?'<span class="gotlbl">Unlocked</span>':''}<small>${d}${fresh.includes(id)?' · New':''}</small></div>`).join('')}</div></details>`;}


