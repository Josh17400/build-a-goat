// ---------- builder pieces ----------
function activeWeeklyChallenge(){
  if(!S||!S.weekly||typeof weeklyChallengeById!=='function')return null;
  return weeklyChallengeById(S.weekly.id||S.weekly.challengeId);
}
function wkHeightBounds(ch){
  const min=ch&&ch.fixedHeight!=null?ch.fixedHeight:ch&&ch.heightMin!=null?ch.heightMin:H_MIN;
  const max=ch&&ch.fixedHeight!=null?ch.fixedHeight:ch&&ch.heightMax!=null?ch.heightMax:H_MAX+(S.perks&&S.perks.growth?3:0);
  return[min,max];
}
function wkSetH(d){
  const ch=activeWeeklyChallenge();
  const[mn,mx]=wkHeightBounds(ch);
  S.height=clamp(S.height+d,mn,mx);
  render();
}
function wkFixCaps(){
  const ch=activeWeeklyChallenge();
  if(!ch||!S||!S.attrs)return;
  if(ch.maxStartAttrs){
    for(const[k,mx]of Object.entries(ch.maxStartAttrs)){if(S.attrs[k]>mx)S.attrs[k]=mx;}
  }
  if(ch.maxStartOffense!=null&&typeof WEEKLY_OFFENSE_KEYS!=='undefined'){
    for(const k of WEEKLY_OFFENSE_KEYS){if(S.attrs[k]>ch.maxStartOffense)S.attrs[k]=ch.maxStartOffense;}
  }
  render();
}
function weeklyBannerHTML(){
  const ch=activeWeeklyChallenge();if(!ch)return'';
  const val=typeof validateWeeklyBuild==='function'?validateWeeklyBuild(ch,S):{ok:true,errors:[]};
  const ic=typeof weeklyTrophySVG==='function'?weeklyTrophySVG(ch.id,'gold',36):icon('target','c-gold');
  const tag=S.weekly.practice?'Practice Run':`Scored #${S.weekly.attempt||1}/${typeof WEEKLY_ATTEMPTS_MAX!=='undefined'?WEEKLY_ATTEMPTS_MAX:3}`;
  return`<div class="card deal wk-banner">
    <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
      <div style="flex:none">${ic}</div>
      <div class="grow">
        <div class="sh" style="margin-bottom:2px">🎯 <span class="grow">Weekly Challenge</span><span class="pill gold" style="margin:0">${tag}</span></div>
        <div style="font-weight:800;font-size:.98rem">${esc(ch.name)}</div>
        <div class="sub" style="font-size:.78rem">${esc(ch.rulesText)}</div>
      </div>
      <button class="ghost sm" onclick="S.weekly=null;render()">Exit</button>
    </div>
    ${val.ok
      ?`<div class="ev good" style="margin:6px 0 0;font-size:.8rem">✅ Build meets all challenge rules</div>`
      :`<div class="ev bad" style="margin:6px 0 0;font-size:.8rem">⚠️ <span>${val.errors.map(esc).join(' · ')}</span></div>`}
  </div>`;
}
function gtpCard(full){const bank=gtpBank(),cost=perkCost();
  if(S.daily||S.weekly||S.diff==='goat')return`<div class="card"><div class="sh">🪙 <span class="grow">Generational Talent Points</span><b>${bank}</b></div><div class="sub">Perks are off for ${S.diff==='goat'?'GOAT Difficulty (standardized competitive mode — Ranked cards stay 100% fair, and you still earn 3× GTP & gems!)':S.weekly?'Weekly Challenges':'the Daily Build'} so everyone plays on equal terms${S.daily?' (your cart is set aside and comes back when you turn the Daily off). You still earn GTP, but no gems.':'.'}</div></div>`;
  const canBuy=PERKS_GTP.some(([k,l,d,c,mx])=>c<=bank-cost&&((S.perks&&S.perks[k])||0)<mx);
  return`<details class="card" ${full||cost||canBuy?'open':''}><summary role="button">🪙 <span class="grow">GTP Store · <span class="gold">${bank-cost} available</span>${cost?` · ${cost} in cart`:canBuy?' · tap a perk to buy':''}</span></summary>
  <div class="sub" style="margin-top:6px">${bank?'':'You have no GTP yet. Earn it on Pro or Hall of Fame from great seasons. '}Perks last for one player: they are used up when that career starts.</div>
  ${PERKS_GTP.map(([k,l,d,c,mx])=>{const n=(S.perks&&S.perks[k])||0,spinLocked=k==='spin'&&n&&S.spins<2;return`<div class="row" style="margin-top:12px;flex-wrap:nowrap"><div class="grow"><b>${l}</b>${n?` <span class="gold">×${n}</span>`:''}<div class="sub">${d}${spinLocked?' · already used, so it can’t be refunded':''}</div></div>
    ${n?`<button class="ghost sm" aria-label="Remove ${l}" onclick="buyPerk('${k}',-1)" ${spinLocked?'disabled':''}>−</button>`:''}<button class="sm perkbuy" aria-label="Buy ${l} for ${c} GTP" onclick="buyPerk('${k}',1)" ${n>=mx||bank-cost<c?'disabled':''}>${n>=mx?'Added':c+' GTP'}</button></div>`;}).join('')}</details>`;}
function diffCard(){const lock=S.stage!=='build',wk=!!S.weekly;return`<div class="card"><div class="sh">${icon('sliders')} <span class="grow">Difficulty</span>${lock||wk?'<b>Locked for this run</b>':''}</div><div class="seg">${Object.entries(DIFFS).map(([k,v])=>`<button class="${S.diff===k?'on':''}${k==='goat'?' diff-goat':''}" onclick="setDiff('${k}')" ${((S.daily||wk)&&k!=='pro')||(lock&&S.diff!==k)?'disabled':''}>${v.name.replace(/^\S+\s/,'')}</button>`).join('')}</div>${S.diff==='goat'?`<div class="ev gold" style="margin:8px 0 4px">${icon('goat','ici')} <span><b>Standardized Competitive Mode:</b> GTP perks &amp; Equipment boosts are off. Earn <b>3× GTP &amp; Gems</b>, and retire 5 GOAT builds to unlock <b>Ranked Starting 5</b>!</span></div>`:''}<div class="note"><b>${diff().name.replace(/^\S+\s/,'')}:</b> ${(lock?diff().d.replace(/^Want a relaxed, less challenging career\? Play Rookie: /,'').replace(/^[^:]*\? /,''):diff().d).replace(S.daily?'Earns GTP, gems and achievements.':'@@@','Earns GTP and achievements.')+(wk?' Weekly Challenges are always played on Pro with no perks.':S.daily?' The Daily Build is always played on Pro and earns no gems.':'')}</div></div>`;}
const LOOK_GROUPS=[['face','Face',['skin','fs','no','face','fh','bc','mk']],['eyes','Eyes',['ey','ec','br']],['hair','Hair',['hair','hc']],['gear','Gear',['head','arms','jew','guard']],['kit','Uniform',['jer','trim','js']]];
const SWATCH={skin:()=>SKINS.map(x=>x[1]),hc:()=>HAIRCOL.map(x=>x[1]),bc:()=>[HAIRCOL[(S.look.hc||0)%HAIRCOL.length][1],...HAIRCOL.map(x=>x[1])],jer:()=>JERSEYS.map(x=>x[1]),trim:()=>TRIMS.map(x=>x[1]),ec:()=>EYECOL.map(x=>x[1])};
// Centre square crops on the feature. Keep the wide crops at their native ratio.
const THUMB={
  fs:[28,26,64,64],ey:[40,39,40,40],br:[40,37,40,40],no:[43,49,34,34],
  face:[31,35,58,58],mk:[35,40,50,50],fh:[30,45,60,60],guard:[46,63,28,28],
  hair:[15,0,90,90],head:[15,0,90,90],jew:[27,46,66,66],arms:[0,89,120,51],js:[0,88,120,52]
};
function setLook(k,v){S.look[k]=v;render();}
function mainTeam(){const by={};for(const x of S.nba)by[x.team]=(by[x.team]||0)+1+(x.aw.includes('Champion')?1:0);return Object.entries(by).sort((a,b)=>b[1]-a[1])[0]?.[0]||S.team;}
function teamLook(L,tm){const nm=tm||(['draft','nba','end'].includes(S.stage)?S.team:S.stage==='college'?S.school:null);if(!nm)return L;let h=0;for(const ch of nm)h=(h*31+ch.charCodeAt(0))>>>0;const tj=JERSEYS.map((_,i)=>i).filter(i=>JERSEYS[i][0]!=='White'),j=tj[h%tj.length];return{...L,jer:j,trim:JERSEYS[j][0]==='White'?1:JERSEYS[j][0]==='Black'||JERSEYS[j][0]==='Navy'?(h>>4)%2?2:0:(h>>4)%2?0:1};}
function lookThumb(k,i,age){
  // Isolate the choice in the tile. Keep the complete outfit in the live card.
  const L={...S.look,head:0,fh:0,guard:0,jew:0,arms:0,mk:0,face:0,[k]:i};
  if(k==='head'||k==='guard')L.face=S.look.face;
  if(!['hair','head','face','fh'].includes(k))L.hair=1;
  let box=THUMB[k];
  if(k==='hair'||k==='head'){
    const style=HAIRS[Math.max(0,L.hair|0)%HAIRS.length],top=Math.max(0,Math.floor(HAIR_TOP[style]??0)-4);
    const long=['Box Braids','Locs','Long & Wavy','Mullet'].includes(style);
    const side=Math.max(k==='head'?92:68,(long?108:90)-top);
    box=[60-side/2,top,side,side];
  }
  return drawPortrait(L,age,60,false,box);
}
function lookEditor(){const u=UI(),g=u.lookG||'face',grp=LOOK_GROUPS.find(x=>x[0]===g)||LOOK_GROUPS[0],age=u.lookAge||18,cl=n=>n.replace(EMO_RE,'').trim();
  const row=([k,l,o])=>{if(k==='bc'&&!(S.look.fh||0))return'';const opts=o(),cur=k==='bc'?(Number.isInteger(S.look.bc)&&S.look.bc>=0&&S.look.bc<opts.length?S.look.bc:0):(S.look[k]||0)%opts.length;let body;
    if(SWATCH[k]){const cs=SWATCH[k]();body=`<div class="swatches${cs.length===10?' c10':cs.length===11?' c11':''}">${cs.map((c,i)=>{const mt=k==='bc'&&i===0,ink=mt&&portraitLight(c)>.55?'#1a1613':'#fff8eb';return`<button class="sw${mt?' sw-match':''}${i===cur?' on':''}" style="background:${c}" aria-label="${l}: ${cl(opts[i])}" onclick="setLook('${k}',${i})">${mt?`<svg viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1.4 1.4"/><path d="M14 11a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.4-1.4"/></svg>`:''}</button>`;}).join('')}</div>`;}
    else body=`<div class="thumbs${k==='arms'||k==='js'?' t3':''}">${opts.map((n,i)=>`<button class="th ${i===cur?'on':''}" aria-label="${l}: ${cl(n)}" onclick="setLook('${k}',${i})">${lookThumb(k,i,age)}<small>${cl(n)}</small></button>`).join('')}</div>`;
    return`<div class="lkrow"><div class="lkh"><span>${l}</span><b>${cl(opts[cur])}</b></div>${body}${k==='fh'&&cur>1?'<div class="note" style="margin-top:4px">Grows in at 17. Until then, a little stubble.</div>':''}</div>`;};
  return`<div class="card lookcard"><div class="stage">${avatar(S.look,age,132,1)}<div class="stagebar"><div class="pn" style="margin:0">${esc(S.name||'Your prospect')}</div><div class="sub" style="margin:0">#${S.look.num} · ${cl(SKINS[(S.look.skin||0)%SKINS.length][0])} · ${cl(HAIRS[(S.look.hair||0)%HAIRS.length])}</div><div class="seg sm">${[[18,'At 18'],[36,'At 36']].map(([a,n])=>`<button class="${age===a?'on':''}" onclick="UI().lookAge=${a};render()">${n}</button>`).join('')}</div><button class="sm ghost" onclick="S.look=randLook();render()">🎲 Random look</button></div></div>
  <div class="seg lktabs">${LOOK_GROUPS.map(([id,n])=>`<button class="${g===id?'on':''}" onclick="UI().lookG='${id}';render()">${n}</button>`).join('')}</div>
  ${grp[2].map(k=>row(LOOKS.find(x=>x[0]===k))).join('')}
  ${g==='kit'?`<div class="lkrow"><div class="lkh"><span>Number</span><b>#${S.look.num}</b></div><div class="row" style="gap:8px;flex-wrap:nowrap"><button class="ghost sm" aria-label="Lower number" onclick="S.look.num=(S.look.num+99)%100;render()">◀</button><input type="number" min="0" max="99" inputmode="numeric" value="${S.look.num}" aria-label="Jersey number" style="text-align:center;font-weight:800;font-size:1.1rem" onchange="S.look.num=clamp(Math.round(+this.value||0),0,99);render()"><button class="ghost sm" aria-label="Higher number" onclick="S.look.num=(S.look.num+1)%100;render()">▶</button></div></div>`:''}</div>`;}
const SKN=Object.fromEntries(Object.values(SUBS).flat());
// live "You project as" card: best role, its OVR, the top three fits, and what to raise to lean into the next one (OVR math only)
function projCard(){const a=archetype(),f=a.fits.slice(0,3),lk=S.idLock&&Object.keys(ARCHS).find(k=>ARCHS[k].n===S.idLock),nx=lk&&lk!==a.id?lk:(f.find(([id])=>id!==a.id)||f[1])[0],base=archRaw()[nx];
  const tips=SUBKEYS.filter(k=>S.stage==='build'?S.attrs[k]<BUILD_MAX&&es(k)<99:!atCap(k)).map(k=>{const v=S.attrs[k];S.attrs[k]=Math.min(99,v+5);const x=archRaw()[nx]-base;S.attrs[k]=v;return[k,x];}).sort((x,y)=>y[1]-x[1]).slice(0,3).map(x=>SKN[x[0]]);
  return`<div class="card"><div class="sh">🧬 <span class="grow">${S.idLock?'Your style':'You project as'}</span><b>OVR ${OV()}</b></div><div class="pn">${S.idLock?esc(S.idLock):a.name}</div>${S.idLock&&S.idLock!==a.name?`<div class="note" style="margin:2px 0 6px">You chose to keep this style. Your skills currently lean ${a.name}.</div>`:''}${a.fits[0][0]!==a.id?`<div class="note" style="margin:2px 0 6px">Leaning toward ${ARCHS[a.fits[0][0]].n}: it takes a clear edge to switch styles</div>`:''}${f.map(([id,v])=>`<div class="fit"><span>${ARCHS[id].n}</span><div class="bar"><i style="width:${clamp(dsp(v),0,99)}%"></i></div><b>${dsp(v)}</b></div>`).join('')}${(()=>{const A=ARCHS[lk||a.id],nm=`${/^[AEIOU]/.test(A.n)?'an':'a'} ${A.n}`,mx=k=>Math.round(Math.min(99,es(k)))>=99||atCap(k),rest=Math.round(A.rest.reduce((t,[k,w])=>t+w*Math.min(99,es(k)),0));return A.core.every(([k])=>mx(k))?`<div class="note"><b>Road to 99 as ${nm}:</b> your 7 core skills are maxed. Next, raise the rest of your game toward 72 (now about <b>${rest}</b>).</div>`:`<div class="note"><b>Road to 99 as ${nm}:</b> get these 7 core skills as high as they go (now ${A.core.map(([k])=>`${SKN[k]} <b>${Math.round(Math.min(99,es(k)))}</b>${mx(k)?' max':''}`).join(', ')}), and the rest of your game to about 72 (now about <b>${rest}</b>).</div>`;})()}<div class="note">OVR rates you at your best fit, so your style can change as you spend. To lean into <b>${ARCHS[nx].n}</b>, raise ${tips.join(', ')}.</div>${projBadges(a)}</div>`;}
function projBadges(a){const sig=ARCH_SIG[a.id].map(id=>BADGE[id].n).join(' · ');let start='';
  if(S.stage==='build'){const q=badgeQual(),got=BADGES.filter(b=>q[b.id]).sort((x,y)=>q[y.id]-q[x.id]);start=`<div class="note">${got.length?`Badges you can earn in your first season: ${got.map(b=>`${BTN[q[b.id]]} ${b.n}`).join(' · ')}`:`No badges in reach yet: a skill at ${BT[0]} earns your first Bronze.`}</div>`;}
  return`${start}<div class="note">Signature badges: ${sig}</div>`;}
function frameFx(){const f=FRAMES[S.frame],ks=Object.keys(f).filter(k=>SKN[k]),up=ks.filter(k=>f[k]>0),dn=ks.filter(k=>f[k]<0);
  return`<div class="fx">${up.map(k=>`<span class="good">${SKN[k]} +${f[k]}</span>`).join('')}${dn.map(k=>`<span class="bad">${SKN[k]} ${f[k]}</span>`).join('')}</div>`;}
function heightText(){const h=S.height;return h<74?'Guard size: quick and shifty with a tight handle, but rebounding, blocks and dunks are hard':h<78?'Guard-wing size: handle and speed still strong, a little help on the boards':h<81?'Wing size: a bit of everything, fits almost any role':h<84?'Big-man size: rebounding, blocking and finishing up, handle and speed down (a little more injury risk)':'Giant: you own the paint, but handle and speed take a big hit (more injury risk)';}
function dunkCap(){return S.height<=76&&es('dunk')<S.attrs.dunk?`<div class="ev gold">⚠️ Dunk is capped at ${Math.round(es('dunk'))} by your size. Add Vertical to raise it.</div>`:'';}
function updHeight(){const a=document.getElementById('hval'),b=document.getElementById('hnote'),c=document.getElementById('heff');if(a)a.textContent=ht(S.height);if(b)b.textContent=heightText();if(c)c.innerHTML=heightNote();}
const TABS=[['setup','Setup','user'],['look','Look','shirt'],['body','Body','ruler'],['skills','Skills','bars'],['traits','Traits','sparkle']];
function goTab(k){document.activeElement?.blur?.();const u=UI();u.tab=k;u.replaceOk=0;render();scrollTo(0,0);}
function buildHTML(){const u=UI(),left=START_BUDGET-spent(),ti=Math.max(0,TABS.findIndex(t=>t[0]===u.tab)),tab=TABS[ti][0],wkCh=activeWeeklyChallenge(),wkVal=wkCh&&typeof validateWeeklyBuild==='function'?validateWeeklyBuild(wkCh,S):{ok:true,errors:[]},[hMin,hMax]=wkHeightBounds(wkCh),hFixed=!!(wkCh&&wkCh.fixedHeight!=null),wkBan=weeklyBannerHTML();let h=`<div class="tabs">${TABS.map(([k,l,ic],i)=>`<button class="${tab===k?'on':''} ${i<ti?'done':''}" onclick="goTab('${k}')"><span class="n">${i+1}</span>${icon(ic,'ici')}<span>${l}</span></button>`).join('')}</div>`;
  const hd=hdr;
  if(tab==='setup'){if(S.diff==='goat'&&S.spins>1)S.spins=1;const homeBtn=typeof isHeadlessApp==='function'&&!isHeadlessApp()?`<button class="ghost sm mode-back" onclick="goHome()" aria-label="Back to Home">‹ Home</button>`:'';h+=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px">${homeBtn}<h1 class="grow">Build a <span>GOAT</span></h1>${menuBtn()}</div>${wkBan}${continueCard()}${typeof dailyStripHTML==='function'?dailyStripHTML():''}<div class="sub">Build a raw prospect, survive high school and college, and find out if you become the greatest of all time. Pick how hard your career will be below.</div>${diffCard()}
    <div class="card"><div class="sh">🎰 <span class="grow">League era</span>${S.daily?'<b>Daily</b>':wkCh&&wkCh.era?'<b>Weekly</b>':`<div class="row" style="gap:6px"><button class="ghost sm" onclick="spinEra()" ${S.spins<=0?'disabled':''}>🎲 Re-spin · ${S.spins}</button>${S.diff!=='goat'&&typeof bonusAvailable==='function'&&bonusAvailable('era_spin')?`<button class="sm" onclick="openBonusSheet('era_spin')">🎰 +1 Bonus Spin</button>`:''}</div>`}</div><div style="font-size:1.15rem;font-weight:800">${era().name}</div><div class="sub">${era().d}</div><div class="sub">Teams in this era pay extra for <b>${catName(eraWants())}</b>. It shapes draft buzz and free agency choices.</div>
    ${wkCh?'':`<details open><summary>📅 Daily Build${S.daily?' · on':''}</summary><div class="sub">Same era and same dice for everyone today (today: ${(typeof dailyEra==='function'?dailyEra():ERAS[seedFrom('era'+todayKey())%ERAS.length]).name.replace(/^\S+\s/,'')}). Played on Pro with no perks. Earns GTP, but no gems.</div><button class="${S.daily?'sel':'ghost'} wide" style="margin-top:8px" onclick="toggleDaily()">${S.daily?'Daily Build is on · tap to turn off':'Play today\'s Daily Build'}</button>${S.daily&&dailyBest().length?`<div class="note">Today's best: ${dailyBest().slice(0,3).map(x=>`<b>${esc(x.name)}</b> ${x.score}`).join(' · ')}</div>`:''}</details>`}</div>
    ${gtpBank()&&!S.daily&&!wkCh&&S.diff!=='goat'?`<button class="opt" onclick="openMenu('gtp')"><div class="grow"><div class="t">🪙 ${perkCost()?`${perkCost()} GTP of perks ready for this player`:`${gtpBank()} GTP to spend`}</div><small>${perkCost()?`They apply when you start High School · ${gtpBank()-perkCost()} GTP left`:'Open the GTP Store to buy perks for this player'}</small></div></button>`:''}`;}
  if(tab==='look')h+=`${hd('Look')}${wkBan}<div class="card"><div class="sh">✍️ <span class="grow">Name</span></div><input id="nm" type="text" maxlength="24" value="${esc(S.name)}" placeholder="Name your prospect" oninput="S.name=this.value" onchange="S.name=this.value"></div>${lookEditor()}`;
  if(tab==='body')h+=`${hd('Body')}${wkBan}<div class="avwrap" style="margin-top:4px">${avatar(S.look,18,120,1)}</div><div class="sub">No positions to pick. Choose your size and frame, then build your skills: the game tells you what kind of player you are turning into.</div>
    <div class="card"><div class="sh">📏 <span class="grow">Height${hFixed?' (Locked by Weekly)':''}</span><b id="hval">${ht(S.height)}</b></div><div class="row" style="flex-wrap:nowrap;gap:8px"><button class="ghost sm" aria-label="One inch shorter" onclick="${wkCh?'wkSetH(-1)':'setH(-1)'}" ${hFixed||S.height<=hMin?'disabled':''}>−</button><input type="range" aria-label="Height" min="${hMin}" max="${hMax}" value="${S.height}" ${hFixed?'disabled':''} oninput="S.height=+this.value;updHeight()" onchange="render()"><button class="ghost sm" aria-label="One inch taller" onclick="${wkCh?'wkSetH(1)':'setH(1)'}" ${hFixed||S.height>=hMax?'disabled':''}>+</button></div><div class="sub" id="hnote">${heightText()}</div><div class="note" id="heff">${heightNote()}</div>${dunkCap()}</div>
    <div class="card"><div class="sh">💪 <span class="grow">Frame${wkCh&&wkCh.frame?' (Locked by Weekly)':''}</span></div><div class="seg">${Object.keys(FRAMES).map(f=>`<button class="${S.frame===f?'on':''}" onclick="setF('frame','${f}')" ${wkCh&&wkCh.frame&&wkCh.frame!==f?'disabled':''}>${f}</button>`).join('')}</div><div class="note">${FRAMES[S.frame].d}</div>${frameFx()}</div>`;
  const capWarn=wkCh&&(wkCh.maxStartAttrs||wkCh.maxStartOffense!=null)&&!wkVal.ok?`<div class="card"><div class="ev bad" style="margin:0 0 8px">⚠️ <span>Weekly skill cap exceeded: ${wkVal.errors.map(esc).join(' · ')}</span></div><button class="sm wide" onclick="wkFixCaps()">🔧 Auto-Clamp Skills to Legal Caps</button></div>`:'';
  if(tab==='skills'&&!u.skillsPicked)h+=`${hd('Skills')}${wkBan}${capWarn}<div class="sub">Start from a premade build, or put every point in yourself.</div><div class="card"><div class="sh">⚡ <span class="grow">Quick start</span></div><div class="chips">${ARCH.map((a,i)=>[a,i]).sort((x,y)=>Math.abs(S.height-x[0][2])-Math.abs(S.height-y[0][2])).map(([a,i])=>`<button class="chip ${S.arch===a[0]?'on':''}" onclick="UI().skillsPicked=1;applyArch(${i})">${a[0]}<small>${Math.abs(S.height-a[2])<=2?'Fits your size':'Best at '+ht(a[2]-2)+' to '+ht(a[2]+2)}</small></button>`).join('')}<button class="chip" onclick="UI().skillsPicked=1;randomBuild()">🎲 Randomize<small>Random skills and traits</small></button></div><div class="note">Premade builds only fill in your skills. Your height and frame stay as you picked them. You can still change everything after.</div>
    <button class="ghost wide" style="margin-top:10px" onclick="buildMyOwn()">✍️ Build my own</button></div>`;
  else if(tab==='skills')h+=`${hd('Skills')}${wkBan}${capWarn}<div class="row" style="margin-bottom:6px"><span class="grow sub" style="margin:0">${S.arch?`Using the <b>${S.arch}</b> build. Tweak anything below.`:'Your own build.'}</span><div class="row" style="gap:6px"><button class="ghost sm" onclick="buildMyOwn()" ${spent()===0&&!S.arch?'disabled':''}>🔄 Reset points</button><button class="ghost sm" onclick="UI().skillsPicked=0;render()">⚡ Premade builds</button></div></div>${left<=0?'<div class="ev gold">🔒 No points left: tap − on a skill to free points, then + works again.</div>':''}<div class="sub" style="margin-bottom:0">Tap a group below to open it, then use + and − on each skill.</div><details class="howsk"><summary>How skills and points work</summary><div class="sub">Skills cost 1 point each up to 80, then 2 up to 90, then 3 (the + button shows the price; it goes by the skill's base level, before height and frame). Max 90 here; grow higher during the career. Numbers shown include your height bonus. OVR rates you at the role you fit best, so the skills that matter shift as you build.</div></details>${projCard()}${skillAcc('build')}`;
  if(tab==='traits')h+=`${hd('Traits')}${wkBan}<div class="sub">Every player has all ${TRAITS.length} traits, each rated from 1 (weak) to 5 (elite). Lock in ${traitLimit()} you care about most: they start at ${S.perks&&S.perks.maxed?'5':'4 or 5'}. The other ${TRAITS.length-traitLimit()} get a random 1 to 5 rating when your career starts, so you find out what you got in high school.</div><div class="note" style="text-align:center">Locked: <b>${S.picked.length}/${traitLimit()}</b></div><div class="card"><div class="chips">${TRAITS.map(([k,l,d])=>{const req=wkCh&&Array.isArray(wkCh.lockedTraits)&&wkCh.lockedTraits.includes(k);return`<button class="chip ${S.picked.includes(k)?'on':''}" onclick="toggleTrait('${k}')" ${req&&S.picked.includes(k)?'disabled':''}>${l}${req?' 🔒':''}<small>${d}</small></button>`;}).join('')}</div></div>`;
  const ready=S.picked.length>=traitLimit()&&wkVal.ok,prev=TABS[ti-1],nxt=TABS[ti+1],need=traitLimit()-S.picked.length;
  const startLbl=!wkVal.ok?'Fix challenge rules':need>0?`Pick ${need} trait${need===1?'':'s'}`:'Start High School';
  const nav=nxt
    ?(prev?`<div class="two"><button class="ghost" onclick="goTab('${prev[0]}')">◀ Back: ${prev[1]}</button><button onclick="goTab('${nxt[0]}')">Next: ${nxt[1]} ▶</button></div>`:`<button onclick="goTab('${nxt[0]}')">Next: ${nxt[1]} ▶</button>`)
    :`<div class="two"><button class="ghost" onclick="goTab('${prev[0]}')">◀ Back: ${prev[1]}</button><button ${ready?`onclick="${liveRun()?'UI().replaceOk=1;render()':'startCareer()'}"`:'disabled'}>${startLbl}</button></div>`;
  return h+dock(`<div class="meta"><span><b>${left}</b> pts left${left>0&&ready?' <small class="muted">(saved as bonus pts)</small>':''}</span><span>OVR <b>${OV()}</b></span><span>Traits <b>${S.picked.length}/${traitLimit()}</b></span></div>
    ${nav}
    ${u.replaceOk&&liveRun()?`<div class="ev bad" style="margin:2px 0 0">Starting a new player replaces your saved run: <b>${esc((runMeta()?.sum?.name)||'your player')}</b>${(()=>{const s=runMeta()?.sum;return s?`, age ${s.age}${s.team?', '+esc(s.team):s.school?', '+esc(s.school):''}`:'';})()}.</div><div class="two"><button class="ghost" onclick="UI().replaceOk=0;render()">Keep my run</button><button class="danger" onclick="UI().replaceOk=0;startCareer()">Start new player</button></div>`:''}`);}

