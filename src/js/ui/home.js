// ---------- Dedicated 4-Pillar Home Hub ----------
// Default destination on iOS & Web: Build a GOAT (Career), Ranked Starting 5, Basketball Arcade, Settings + Utility Dock.

function homePlayerPreview(){
  const meta=typeof runMeta==='function'?runMeta():null;
  const sum=meta&&meta.sum?meta.sum:null;
  if(sum){
    const where=sum.stage==='end'?'Career Complete':sum.stage==='nba'?(sum.team||'NABL'):sum.stage==='college'?(sum.school||'College'):sum.stage==='draft'?'Draft Night':'High School';
    const dName=DIFFS[sum.diff]?DIFFS[sum.diff].name.replace(/^\S+\s/,''):'Pro';
    return{
      hasSave:true,
      isLive:sum.stage!=='end',
      name:sum.name||'Your Prospect',
      arch:sum.arch||sum.pos||'Prospect',
      age:sum.age||18,
      ovr:sum.ovr||OV(),
      where,
      diffKey:sum.diff||'pro',
      diffLabel:dName,
      look:sum.look||(S&&S.look)
    };
  }
  if(S&&S.stage!=='build'){
    const where=S.stage==='end'?'Career Complete':S.stage==='nba'?(S.team||'NABL'):S.stage==='college'?(S.school||'College'):S.stage==='draft'?'Draft Night':'High School';
    return{
      hasSave:true,
      isLive:S.stage!=='end',
      name:S.name||'Your Prospect',
      arch:archName(),
      age:S.age||18,
      ovr:OV(),
      where,
      diffKey:S.diff||'pro',
      diffLabel:diff().name.replace(/^\S+\s/,''),
      look:teamLook(S.look)
    };
  }
  return{
    hasSave:false,
    isLive:false,
    name:(S&&S.name)||'Create Your Legend',
    arch:'Draft Your Next Prospect',
    age:14,
    ovr:OV(),
    where:'High School → College → NABL',
    diffKey:(S&&S.diff)||savedDiff(),
    diffLabel:(DIFFS[(S&&S.diff)||savedDiff()]||DIFFS.pro).name.replace(/^\S+\s/,''),
    look:S&&S.look?S.look:null
  };
}

function homeDailyStripHTML(){
  if(typeof streakInfo!=='function')return'';
  const info=streakInfo();
  const ready=typeof canClaimDaily==='function'&&canClaimDaily();
  const day=clamp(info.cycleDay||1,1,7);
  const doneThru=ready?Math.max(0,day-1):day;
  const tok=typeof tokens==='function'?tokens():0;
  const miniBall=typeof HomeArt!=='undefined'&&typeof HomeArt.dailyMiniBallSVG==='function'
    ?`<div class="home-daily-ball" style="flex:none">${HomeArt.dailyMiniBallSVG(doneThru,ready)}</div>`:'';
  if(ready){
    return`<div class="home-daily ready" role="region" aria-label="Daily reward ready">
      ${miniBall}
      <div class="grow">
        <div class="t">${icon('gift','ici')} Day ${day} Chest Ready</div>
        <small>Streak: ${info.streak||0} day${info.streak===1?'':'s'} · Tap to claim your daily reward</small>
      </div>
      <button class="sm home-daily-cta" onclick="claimDaily()">Claim</button>
      <button class="ghost sm" onclick="enterMode('daily')" aria-label="Open Daily Rewards">›</button>
    </div>`;
  }
  return`<button class="home-daily" onclick="enterMode('daily')">
    ${miniBall}
    <div class="grow">
      <div class="t">${icon('gift','ici')} Daily Rewards · Day ${day}/7</div>
      <small>Streak: ${info.streak||0}d · ${tok}/5 GOAT Tokens · Claimed today</small>
    </div>
    <span class="chev">›</span>
  </button>`;
}

function homeRankedPillarHTML(){
  const prog=typeof rankedProgress==='function'?rankedProgress():{qualifyingRetirements:0,unlocked:false,celebrated:false};
  const unlocked=!!prog.unlocked;
  const count=Math.min(5,prog.qualifyingRetirements||0);
  const elig=typeof eligibleGoatCards==='function'?eligibleGoatCards():[];
  const legacy=typeof legacyHofCards==='function'?legacyHofCards():[];
  const art=typeof HomeArt!=='undefined'&&typeof HomeArt.homeRankedCardsArt==='function'
    ?HomeArt.homeRankedCardsArt(count,unlocked,elig.slice(0,5)):'';
  const pips=Array.from({length:5},(_,i)=>`<span class="home-pip${i<count?' on':''}">${i<count?icon('goat','pip-ic'):icon('lock','pip-ic muted')}</span>`).join('');

  if(!unlocked){
    const need=Math.max(0,5-count);
    return`<section class="home-pillar home-ranked home-ranked-locked" aria-label="Ranked Starting 5 locked">
      <div class="home-ranked-head">
        <div>
          <span class="home-lock-badge">${icon('lock','ici')} LOCKED · ${count} / 5 GOAT BUILDS</span>
          <h2>Ranked Starting 5</h2>
        </div>
        <div class="home-ranked-pips" aria-label="${count} of 5 GOAT builds retired">${pips}</div>
      </div>
      ${art?`<div class="home-ranked-art">${art}</div>`:''}
      <div class="sub">Retire <b>${need} more GOAT-difficulty build${need===1?'':'s'}</b> to unlock Ranked Starting 5. Every retired GOAT career counts — you don’t need THE GOAT verdict.</div>
      <div class="row" style="gap:8px;margin-top:10px">
        <button class="grow diff-goat" onclick="enterMode('career',{startGoat:true})">${icon('goat','ici')} Start Your Next GOAT Build</button>
        ${legacy.length?`<button class="ghost sm" onclick="enterMode('ranked',{sub:'vault'})">${icon('vault','ici')} Legacy Vault (${legacy.length})</button>`:''}
      </div>
    </section>`;
  }

  const season=typeof rankedSeasonInfo==='function'?rankedSeasonInfo():{mmr:1000,wins:0,losses:0,division:{name:'Bronze'}};
  const sqCards=typeof rankedSquadCards==='function'?rankedSquadCards():[];
  const chem=typeof squadChemistry==='function'?squadChemistry():{value:50,label:'Stable'};
  const styleInfo=sqCards.length===5&&typeof rateRankedSquad==='function'&&typeof classifyTeamStyle==='function'
    ?classifyTeamStyle(rateRankedSquad(sqCards).players):null;
  const showBanner=!prog.celebrated;
  const divName=season.division?season.division.name:'Bronze';
  const divCrest=typeof divisionCrest==='function'?divisionCrest(divName,'ici ic-crest'):icon('trophy','ici');
  const styleIc=styleInfo&&styleInfo.style?(typeof styleIcon==='function'?styleIcon(styleInfo.style,'ici ic-style'):icon('star','ici')):'';
  let defAlert={total:0,losses:0,latest:null};
  try{
    if(typeof RANKED!=='undefined'){
      if(!REPLAY&&!(typeof isHeadlessApp==='function'&&isHeadlessApp())&&typeof RANKED.checkDefenses==='function')RANKED.checkDefenses();
      if(typeof RANKED.defenseAlert==='function')defAlert=RANKED.defenseAlert()||defAlert;
    }
  }catch{}

  return`<section class="home-pillar home-ranked" aria-label="Ranked Starting 5">
    ${showBanner?`<div class="ev gold" style="margin:0 0 8px;justify-content:center;font-weight:800">${icon('sparkle','ici')} RANKED STARTING 5 UNLOCKED! Your 5 GOAT legends are ready for tip-off!</div>`:''}
    <div class="home-ranked-head">
      <div>
        <span class="pill gold" style="margin:0 0 4px">${divCrest} ${esc(divName)} · ${season.mmr} MMR</span>
        <h2>Ranked Starting 5</h2>
      </div>
      <div class="home-ranked-pips">${pips}</div>
    </div>
    ${art?`<div class="home-ranked-art">${art}</div>`:''}
    <div class="home-ranked-meta">
      <span class="pill">Record <b>${season.wins||0}-${season.losses||0}</b></span>
      ${styleInfo&&styleInfo.name?`<span class="pill gold">${styleIc} ${esc(styleInfo.name)}</span>`:''}
      <span class="pill">Locker Room: <b>${esc(chem.label||'Stable')} (${clamp(Math.round(chem.value!=null?+chem.value:50),0,100)})</b></span>
      <span class="pill">${elig.length} GOAT Card${elig.length===1?'':'s'}</span>
      ${defAlert.total>0?`<span class="pill bad" style="margin:0">${icon('shield','ici')} ${defAlert.losses?`${defAlert.losses} Defense Loss${defAlert.losses===1?'':'es'} · Revenge`:`${defAlert.total} New Defense${defAlert.total===1?'':'s'}`}</span>`:''}
    </div>
    <button class="wide" style="margin-top:10px" onclick="enterMode('ranked')">${icon('trophy','ici')} Enter Ranked Starting 5</button>
  </section>`;
}

function homeHTML(){
  const p=homePlayerPreview();
  const gtp=gtpBank(),g=gems(),tok=typeof tokens==='function'?tokens():0,pp=typeof prismPoints==='function'?prismPoints():0;
  const heroBg=typeof HomeArt!=='undefined'&&typeof HomeArt.homeHeroBackdropSVG==='function'
    ?HomeArt.homeHeroBackdropSVG({accent:'#ff8a1f'}):'';
  const arcArt=typeof HomeArt!=='undefined'&&typeof HomeArt.homeArcadeArtSVG==='function'
    ?HomeArt.homeArcadeArtSVG():'';
  const setArt=typeof HomeArt!=='undefined'&&typeof HomeArt.homeSettingsArt==='function'
    ?HomeArt.homeSettingsArt():'';
  const arc=typeof arcadeStatus==='function'?arcadeStatus():{shootout:{left:3},combine:{left:3}};
  const av=p.look?(typeof myFramedAvatar==='function'?myFramedAvatar(p.look,p.age,68,1,true):avatar(p.look,p.age,68,1)):'';
  const pt=typeof myPrestigeTitle==='function'?myPrestigeTitle():'';
  let isTest=false,hasGemStore=false;try{isTest=typeof Plat!=='undefined'&&typeof Plat.testBuild==='function'&&Plat.testBuild();}catch{}try{hasGemStore=typeof storeOn==='function'&&storeOn();}catch{}
  const gemDest=hasGemStore?'gems':'gear';

  const primaryCta=p.isLive
    ?`<button class="wide home-hero-cta" onclick="enterMode('career',{continueRun:true})">${icon('play','ici')} Continue Career</button>`
    :p.hasSave
      ?`<button class="wide home-hero-cta" onclick="enterMode('career',{continueRun:true})">${icon('clipboard','ici')} View Career Recap</button>`
      :`<button class="wide home-hero-cta" onclick="enterMode('career',{newCareer:true})">${icon('ball','ici')} Start New Career</button>`;

  return`<div class="home-wrap">
    <header class="home-topbar">
      <div class="home-brand">${BALL}<div>BUILD A <span>GOAT</span></div></div>
      <div class="home-chips">
        <button type="button" class="home-chip" onclick="enterMode('gtp')" aria-label="Open GTP Store · ${gtp} GTP">${icon('gtp','ici')}${gtp}</button>
        <button type="button" class="home-chip gemchip" onclick="enterMode('${gemDest}')" aria-label="Open Gem Store · ${g} Gems">${icon('gem','ici')}${g}</button>
        <button type="button" class="home-chip tokchip" onclick="enterMode('gear')" aria-label="Open Store · ${tok} GOAT Tokens">${icon('token','ici')}${tok}</button>
        <button type="button" class="home-chip ppchip" onclick="enterMode('gear')" aria-label="Open Shop &amp; Prism Press · ${pp} PP">${icon('prism','ici')}${pp}</button>
      </div>
    </header>

    ${homeDailyStripHTML()}
    ${typeof notifOptInCardHTML==='function'?notifOptInCardHTML():''}
    ${typeof monthlyClaimBannerHTML==='function'?monthlyClaimBannerHTML():''}

    <section class="home-hero" aria-label="Build a GOAT Career Mode">
      ${heroBg?`<div class="home-hero-art">${heroBg}</div>`:''}
      <div class="home-hero-body">
        <div class="sh" style="margin-bottom:6px">${icon('goat','ici')} <span class="grow">Career Mode</span><span class="pill ${p.diffKey==='goat'?'gold diff-goat':''}" style="margin:0">${esc(p.diffLabel)}</span></div>
        <div class="home-hero-player">
          ${av?`<div style="flex:none">${av}</div>`:''}
          <div class="grow" style="min-width:0">
            <div class="pn" style="margin:0">${esc(p.name)}</div>
            ${pt?`<div style="margin:2px 0">${pt}</div>`:''}
            <div class="sub" style="margin:2px 0 0">${esc(p.arch)}${p.hasSave?` · Age ${p.age} · ${esc(p.where)}`:` · ${esc(p.where)}`}</div>
          </div>
          ${p.hasSave?`<div class="ovr" style="--p:${p.ovr}"><div><b>${p.ovr}</b><span>OVR</span></div></div>`:''}
        </div>
        ${primaryCta}
        <div class="home-quick-row">
          <button class="ghost sm" onclick="enterMode('career',{newCareer:true})">${icon('sparkle','ici')} New Career</button>
          <button class="ghost sm" onclick="enterMode('career',{startDaily:true})">${icon('calendar','ici')} Daily Build</button>
          <button class="ghost sm" onclick="enterMode('weekly')">${icon('target','ici')} Weekly</button>
        </div>
      </div>
    </section>

    ${homeRankedPillarHTML()}

    <div class="home-grid2">
      <button class="home-tile home-arcade" onclick="enterMode('arcade')">
        ${arcArt?`<div class="home-tile-art">${arcArt}</div>`:''}
        <div class="home-tile-body">
          <div class="t">${icon('ball','ici')} Basketball Arcade</div>
          <small>3PT ${arc.shootout.left}/3 · Combine ${arc.combine.left}/3 left</small>
        </div>
      </button>
      <button class="home-tile home-settings" onclick="enterMode('settings')">
        ${setArt?`<div class="home-tile-art">${setArt}</div>`:''}
        <div class="home-tile-body">
          <div class="t">${icon('gear','ici')} Settings</div>
          <small>${esc(diff().name.replace(/^\S+\s/,''))} · Sound, difficulty${isTest?' & Sandbox':''}</small>
        </div>
      </button>
    </div>

    <button type="button" class="home-invite-strip" onclick="typeof lbOpen==='function'?lbOpen('friends'):enterMode('${gemDest}')">
      <span class="bub">${icon('users')}</span>
      <div class="grow">
        <div class="t">Invite Friends · <span class="gold">+50 Gems &amp; +50 PP</span></div>
        <small>Friends get +25 free Gems when they enter your code</small>
      </div>
      <span class="chev">›</span>
    </button>

    ${typeof devBoardBannerHTML==='function'?devBoardBannerHTML():''}

    <nav class="home-dock" aria-label="Utility Navigation">
      <div class="home-dock-in">
        <button class="home-dock-btn" onclick="enterMode('lb')">${icon('globe')}<span>Leaders</span></button>
        <button class="home-dock-btn" onclick="enterMode('cosmetics')">${icon('crown')}<span>Wardrobe</span></button>
        <button class="home-dock-btn" onclick="enterMode('hof')">${icon('pillars')}<span>Hall</span></button>
        <button class="home-dock-btn" onclick="enterMode('gear')">${icon('shirt')}<span>Shop</span></button>
      </div>
    </nav>
  </div>`;
}
