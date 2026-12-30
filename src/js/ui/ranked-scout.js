// ---------- Ranked Starting 5: Team Identity, Locker-Room Chemistry, Misfit Warnings & Tactical Matchup Scout ----------

function rkStyleMeta(styleId){
  if(typeof RANKED_STYLES!=='undefined'&&RANKED_STYLES[styleId])return RANKED_STYLES[styleId];
  return{id:'hybrid',name:'Balanced Hybrid',short:'Hybrid',icon:'star',desc:'Adaptable five-man lineup with no exploitable stylistic extreme.'};
}

function rkChemTone(val){
  const v=Math.round(val==null?50:+val);
  if(v>=65)return'pos';
  if(v<=35)return'neg';
  return'neu';
}

function rankedChemMeterHTML(chemObj){
  const c=chemObj||(typeof squadChemistry==='function'?squadChemistry():{value:50,label:'Stable',streak:0,bonus:0});
  const raw=c.value==null?50:+c.value;
  const val=clamp(Math.round(Number.isFinite(raw)?raw:50),0,100);
  const lbl=c.label||(typeof chemStateLabel==='function'?chemStateLabel(val):'Stable');
  const tone=rkChemTone(val);
  const pct=val;
  const bonus=c.bonus!=null?c.bonus:(typeof chemistryBonus==='function'?chemistryBonus(val):+(0.006*(val-50)).toFixed(2));
  const bStr=(bonus>=0?'+':'')+Number(bonus).toFixed(2);
  const st=c.streak|0;
  const streakPill=st>=2?`<span class="pill gold" style="margin:0;font-size:.72rem">🔥 ${st}W Streak</span>`
    :st<=-2?`<span class="pill bad" style="margin:0;font-size:.72rem">❄️ ${Math.abs(st)}L Skid</span>`:'';

  return`<div class="rk-chem-meter">
    <div class="rk-chem-head">
      <span>Locker-Room Chemistry · <b class="rk-chem-state ${tone}">${esc(lbl)} (${val}/100)</b></span>
      <span class="row" style="gap:6px;align-items:center">${streakPill}<small class="muted" style="font-variant-numeric:tabular-nums">Edge ${bStr}</small></span>
    </div>
    <div class="rk-chem-bar">
      <i class="rk-chem-fill ${tone}" style="width:${pct}%"></i>
      <span class="rk-chem-mid"></span>
    </div>
    <div class="row" style="justify-content:space-between;font-size:.66rem;margin-top:3px;color:var(--tx3)">
      <span>In Crisis (0)</span><span>Stable (50)</span><span>Unstoppable (100)</span>
    </div>
  </div>`;
}

function rankedTeamIdentityHTML(rated,chemObj){
  if(!rated)return'';
  const si=rated.styleInfo||{style:rated.style||'hybrid',name:rkStyleMeta(rated.style).name,matchCount:0,majorityBonus:0,misfits:[]};
  const styleKey=si.style||rated.style||'hybrid';
  const meta=rkStyleMeta(styleKey);
  const styleBadgeIc=typeof styleIcon==='function'?styleIcon(styleKey,'ici ic-style'):icon(meta.icon||'star','ici c-gold');
  const misfits=Array.isArray(rated.misfits)?rated.misfits:(Array.isArray(si.misfits)?si.misfits:[]);
  const teamOvr=Math.round(rated.O||80);
  const fitPill=si.style&&si.style!=='hybrid'&&si.matchCount>=3
    ?`<span class="pill gold rk-fit-pill">${si.matchCount}/5 FIT · +${Number(si.majorityBonus||0).toFixed(2)}</span>`
    :`<span class="pill rk-fit-pill">Balanced Hybrid · 0.00</span>`;

  return`<div class="card rk-id-card">
    <div class="rk-id-top">
      <div class="row" style="gap:8px;align-items:center">
        <span class="rk-style-badge">${styleBadgeIc}${esc(si.name||meta.name)}</span>
        <span class="pill gold" style="margin:0">${teamOvr} OVR</span>
      </div>
      ${fitPill}
    </div>
    <div class="sub" style="margin:6px 0 8px;font-size:.8rem">${esc(meta.desc)}</div>
    ${rankedChemMeterHTML(chemObj)}
    ${misfits.length?`<div style="margin-top:10px;display:flex;flex-direction:column;gap:6px">
      ${misfits.map(mf=>`<div class="rk-misfit">
        <div class="rk-misfit-title">
          <span>⚠️ Poor Fit · ${esc(mf.playerName)}${mf.slot?` (${esc(mf.slot)})`:''}</span>
          <span class="pill bad" style="margin:0;font-size:.7rem">${Number(mf.penalty||-0.8).toFixed(2)} fit</span>
        </div>
        <div class="sub" style="margin:3px 0 0;font-size:.78rem">Strongest skills favor <b>${esc(mf.playerStyleName)}</b> over ${esc(mf.teamStyleName)}.</div>
        <div class="rk-misfit-rec">Recommended: <b>${esc(mf.recommended)}</b></div>
      </div>`).join('')}
    </div>`:''}
  </div>`;
}

function rkScoutCatRow(label,aVal,bVal){
  const a=Math.round(clamp(+aVal||0,0,104));
  const b=Math.round(clamp(+bVal||0,0,104));
  const aW=Math.min(100,Math.round(a/104*100));
  const bW=Math.min(100,Math.round(b/104*100));
  const diff=a-b;
  return`<div class="rk-cat-row">
    <b class="${diff>=0?'good':'muted'}" style="text-align:right">${a}</b>
    <div class="bar" style="transform:scaleX(-1)"><i style="width:${aW}%;background:${diff>=0?'linear-gradient(90deg,#2da866,#5fd68a)':'linear-gradient(90deg,#60677a,#8f97ad)'}"></i></div>
    <span class="muted" style="text-align:center;font-weight:700;font-size:.74rem">${label}</span>
    <div class="bar"><i style="width:${bW}%;background:${diff<0?'linear-gradient(90deg,#c0392b,#ff6b6b)':'linear-gradient(90deg,#60677a,#8f97ad)'}"></i></div>
    <b class="${diff<0?'bad':'muted'}" style="text-align:left">${b}</b>
  </div>`;
}

function rkScoutLoadoutSwitcherHTML(){
  if(typeof rankedLoadouts!=='function')return'';
  const all=rankedLoadouts();
  const valid=all.filter(l=>l&&l.valid&&Array.isArray(l.ids)&&l.ids.length===5);
  if(valid.length<2)return'';
  const goatCards=typeof eligibleGoatCards==='function'?eligibleGoatCards():(typeof rankCardList==='function'?rankCardList():[]);
  const byId=new Map(goatCards.map(c=>[c.id,c]));
  const actIdx=typeof activeLoadoutIndex==='function'?activeLoadoutIndex():-1;
  return`<div class="rk-scout-loadouts" aria-label="Quick switch loadout">
    <span class="muted" style="font-size:.68rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;width:100%">Quick Counter-Switch</span>
    ${valid.map(lo=>{
      const cards=lo.ids.map(id=>byId.get(id)).filter(Boolean);
      const rated=cards.length===5&&typeof rateRankedSquad==='function'?rateRankedSquad(cards):null;
      const stId=(rated&&rated.style)||'hybrid';
      const stIc=typeof styleIcon==='function'?styleIcon(stId,'ici ic-style'):icon('star','ici');
      const ovr=Math.round((rated&&rated.O)||85);
      const isAct=lo.index===actIdx;
      return`<button class="${isAct?'':'ghost '}sm rk-scout-lo-pill${isAct?' on':''}" onclick="rkUseLoadout(${lo.index})">${stIc}<span>${esc(lo.name)}</span><b>${ovr}</b></button>`;
    }).join('')}
  </div>`;
}

function rankedMatchupScoutHTML(myRated,oppRated,myChem,oppChem,oppObj){
  const opp=oppObj||{};
  const oppCards=Array.isArray(opp.squad)?opp.squad:(Array.isArray(opp.cards)?opp.cards:[]);
  const myCards=myRated&&Array.isArray(myRated.players)?myRated.players.map(p=>p.card).filter(Boolean):[];
  const myName=(typeof LB!=='undefined'&&LB.state&&LB.state.profile&&LB.state.profile.display_name)||'Your Five';
  const oppName=opp.display_name||opp.name||'Opponent';

  const styleA=myRated&&myRated.style?myRated.style:'hybrid';
  const styleB=oppRated&&oppRated.style?oppRated.style:(opp.style_id||'hybrid');
  const styleIcA=typeof styleIcon==='function'?styleIcon(styleA,'ici ic-style'):icon('star','ici');
  const styleIcB=typeof styleIcon==='function'?styleIcon(styleB,'ici ic-style'):icon('star','ici');
  const ms=typeof matchupSummary==='function'?matchupSummary(styleA,styleB):{edge:0,favor:'even',nameA:rkStyleMeta(styleA).name,nameB:rkStyleMeta(styleB).name,headline:'Even Matchup',reason:'Talent and execution decide the series.'};
  const edgeCls=ms.favor==='A'?'good':ms.favor==='B'?'bad':'neu';
  const edgeBadge=ms.favor==='A'?'▲ TACTICAL EDGE':ms.favor==='B'?'▼ TACTICAL DISADVANTAGE':'◆ NEUTRAL MATCHUP';

  const rawCA=myChem&&myChem.value!=null?+myChem.value:50;
  const valCA=clamp(Math.round(Number.isFinite(rawCA)?rawCA:50),0,100);
  const cA={value:valCA,label:(myChem&&myChem.label)||(typeof chemStateLabel==='function'?chemStateLabel(valCA):'Stable')};
  const rawCB=oppChem&&oppChem.value!=null?+oppChem.value:(opp.chemistry!=null?+opp.chemistry:50);
  const valCB=clamp(Math.round(Number.isFinite(rawCB)?rawCB:50),0,100);
  const cB={value:valCB,label:(oppChem&&oppChem.label)||(typeof chemStateLabel==='function'?chemStateLabel(valCB):'Stable')};
  const isExh=!!opp.isExhibition||!(typeof hasFullStarting5==='function'&&hasFullStarting5());
  const isRev=!!opp.isRevenge;
  const mode=isRev?'revenge':isExh?'exhibition':'rated';
  const st=rkState();

  return`<div class="card">
    <div class="rk-scout-vs">
      <div class="rk-scout-side">
        <div class="muted" style="font-size:.7rem;text-transform:uppercase;letter-spacing:.08em">Your Five</div>
        <div style="font-weight:900;font-size:1.02rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(myName)}</div>
        <div class="row" style="gap:4px;margin-top:4px">
          ${myRated?`<span class="pill gold" style="margin:0">${Math.round(myRated.O||85)} OVR</span>`:''}
          <span class="pill" style="margin:0">${styleIcA}${esc(ms.nameA)}</span>
          <span class="pill" style="margin:0">${esc(cA.label)} (${cA.value})</span>
        </div>
      </div>
      <div class="rk-scout-mid">VS</div>
      <div class="rk-scout-side" style="text-align:right">
        <div class="muted" style="font-size:.7rem;text-transform:uppercase;letter-spacing:.08em">${opp.isAi?'AI Contender':'Opponent'} · ${opp.mmr||1000} MMR</div>
        <div style="font-weight:900;font-size:1.02rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(oppName)}</div>
        <div class="row" style="gap:4px;margin-top:4px;justify-content:flex-end">
          ${oppRated?`<span class="pill gold" style="margin:0">${Math.round(oppRated.O||85)} OVR</span>`:''}
          <span class="pill" style="margin:0">${styleIcB}${esc(ms.nameB)}</span>
          <span class="pill" style="margin:0">${esc(cB.label)} (${cB.value})</span>
        </div>
      </div>
    </div>

    ${rkScoutLoadoutSwitcherHTML()}

    <div class="rk-edge ${edgeCls}" style="margin-top:12px">
      <div class="rk-edge-head">
        <b>${edgeBadge}</b>
        <span style="font-size:.78rem;font-weight:700">${esc(ms.nameA)} vs ${esc(ms.nameB)}</span>
      </div>
      <div class="rk-edge-desc">${esc(ms.reason)}</div>
    </div>

    ${myRated&&oppRated?`<div class="rk-cat-list" style="margin-top:12px">
      ${rkScoutCatRow('Spacing',myRated.S,oppRated.S)}
      ${rkScoutCatRow('Playmaking',myRated.P,oppRated.P)}
      ${rkScoutCatRow('Rim D',myRated.R,oppRated.R)}
      ${rkScoutCatRow('Perimeter',myRated.D,oppRated.D)}
      ${rkScoutCatRow('Rebounding',myRated.B,oppRated.B)}
      ${rkScoutCatRow('Clutch',myRated.Q,oppRated.Q)}
      ${rkScoutCatRow('Chemistry',cA.value,cB.value)}
    </div>`:''}
  </div>

  ${myRated&&myRated.misfits&&myRated.misfits.length?`<div class="card" style="padding:10px 14px">
    ${myRated.misfits.map(mf=>`<div class="rk-misfit"><div class="rk-misfit-title"><span>⚠️ Lineup Warning · ${esc(mf.playerName)}</span><span class="pill bad" style="margin:0;font-size:.7rem">${Number(mf.penalty||-0.8).toFixed(2)}</span></div><div class="rk-misfit-rec">${esc(mf.text)}</div></div>`).join('')}
  </div>`:''}

  <div class="card">
    <div class="sh">${icon('defense')} <span class="grow">Opponent Starting 5</span><button class="ghost sm" style="min-height:32px;padding:4px 10px;font-size:.76rem" onclick="rkFlipAllOpp()">Flip All 5</button></div>
    ${typeof rkCourtCardsStageHTML==='function'
      ?rkCourtCardsStageHTML(oppCards,'rk-opp-card-',{readOnly:true})
      :`<div class="rk-slots rk-scout-cards" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px">${oppCards.slice(0,5).map((c,i)=>rkRenderCard(c,{id:'rk-opp-card-'+i,compact:true,flippable:true,showFlipBtn:false,readOnly:true,oppIdx:i,slotLabel:RANKED_SLOTS[i]})).join('')}</div>`}
    <div class="note" style="margin-top:8px">Tap to flip · Double-tap to enlarge any card in the full-screen Collector Lightbox.</div>
  </div>

  ${myCards.length?`<div class="card">
    <div class="sh">${icon('court')} <span class="grow">Your Starting 5${myCards.length<5?' (+ Loaners on Tip-Off)':''}</span></div>
    ${typeof rkCourtCardsStageHTML==='function'
      ?rkCourtCardsStageHTML(myCards,'rk-my-card-')
      :`<div class="rk-slots rk-scout-cards" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px">${myCards.slice(0,5).map((c,i)=>rkRenderCard(c,{id:'rk-my-card-'+i,compact:true,flippable:true,showFlipBtn:false,slotLabel:RANKED_SLOTS[i]})).join('')}</div>`}
  </div>`:''}

  <div class="dock rk-dock"><div class="in">
    <div class="row" style="gap:6px;flex-wrap:nowrap">
      <button class="ghost sm" style="padding:8px 10px;font-size:.82rem;white-space:nowrap" onclick="rkSetTab('squad')">‹ Lineup</button>
      <button class="grow" onclick="rkTipOffSeries('${mode}')" ${st.busy?'disabled':''}>${icon(isRev?'swords':'ball','ici')} ${isExh?'Tip Off Exhibition':isRev?'Tip Off Revenge':'Tip Off Series'}</button>
      <button class="ghost sm" style="padding:8px 10px;font-size:.82rem;white-space:nowrap" onclick="rkScoutOpp(${isExh})" ${st.busy?'disabled':''} aria-label="Find new opponent">${icon('refresh','ici')} Find Opponent</button>
    </div>
  </div></div>`;
}
