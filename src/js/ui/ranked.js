// ---------- All-Time Starting 5 Ranked Hub UI ----------
// 5-slot Starting 5 court builder, Auto-Fit, 6 Chemistry bars + Coach Feedback,
// Card Vault (3D Flip Trading Cards, Parallel Upgrades, Win Gates, 50% Salvage, Prism Press),
// Matchup Scout View (tap-to-flip all 10 cards), 7-Game Series Theater, Ranked Ladder & Defense Log.

let rkFastTimer=null;
function rkStopFastSim(){if(rkFastTimer){clearInterval(rkFastTimer);rkFastTimer=null;}if(typeof scStop==='function')scStop();}

function rkState(){
  if(typeof RANKED!=='undefined'&&RANKED.state)return RANKED.state;
  const u=UI();
  if(!u.rkFallback)u.rkFallback={tab:'squad',loading:false,busy:false,err:'',notice:'',rating:null,season:null,opponent:null,activeMatch:null,matchBox:null,gameIdx:0,revealAll:false,ladder:[],defenseLog:[],recentOppIds:[],vaultFilter:'all',inspectCardId:null,pressMsg:''};
  return u.rkFallback;
}

function rkDefenseAlert(){
  try{return typeof RANKED!=='undefined'&&typeof RANKED.defenseAlert==='function'?(RANKED.defenseAlert()||{total:0,losses:0,latest:null}):{total:0,losses:0,latest:null};}
  catch{return{total:0,losses:0,latest:null};}
}

function rkShieldInfo(){
  try{return typeof RANKED!=='undefined'&&typeof RANKED.shieldInfo==='function'?(RANKED.shieldInfo()||{active:false,until:null,label:''}):{active:false,until:null,label:''};}
  catch{return{active:false,until:null,label:''};}
}

function rkQuietCheckDefenses(){
  if(REPLAY||globalThis.__io||globalThis.__witnessApi)return;
  try{if(typeof RANKED!=='undefined'&&typeof RANKED.checkDefenses==='function')RANKED.checkDefenses();}catch{}
}

function rkSetTab(t){
  rkStopFastSim();
  const st=rkState();
  st.tab=t;st.err='';st.notice='';
  UI().rkPickerSlot=null;UI().rkMeltId=null;
  if(typeof RANKED!=='undefined'){
    if(t==='ladder'&&typeof RANKED.loadLadder==='function')RANKED.loadLadder();
    if(t==='defense'){
      if(typeof RANKED.markDefensesSeen==='function')RANKED.markDefensesSeen();
      if(typeof RANKED.loadDefenseLog==='function')RANKED.loadDefenseLog();
    }
  }
  render();scrollTo(0,0);
}

function rkSetFilter(f){
  const st=rkState();
  st.vaultFilter=f;
  UI().rkMeltId=null;
  render();
}

function rkOpenPicker(slotIdx){
  UI().rkPickerSlot=slotIdx;
  render();
}

function rkClosePicker(){
  UI().rkPickerSlot=null;
  render();
}

function rkPickSlotCard(slotIdx,cardId){
  UI().rkPickerSlot=null;
  if(typeof rkSetSlot==='function'){rkSetSlot(slotIdx,cardId);return;}
  const sq=rankedSquad();
  const ids=sq.ids.slice();
  const existing=ids.indexOf(cardId);
  if(existing>=0&&existing!==slotIdx&&ids[slotIdx]){const tmp=ids[slotIdx];ids[slotIdx]=cardId;ids[existing]=tmp;}
  else{while(ids.length<=slotIdx)ids.push(null);ids[slotIdx]=cardId;}
  if(ids.filter(Boolean).length===5&&new Set(ids).size===5){
    saveRankedSquad(ids);
    if(typeof RANKED!=='undefined'&&typeof RANKED.syncSquad==='function')RANKED.syncSquad();
  }
  render();
}

function rkCardOvr(c){
  if(!c)return 85;
  return typeof cardDisplayedOvr==='function'?cardDisplayedOvr(c):(c.peak?.ovrDisplay||85);
}

function rkAutoFill5(){
  const cards=typeof eligibleGoatCards==='function'?eligibleGoatCards():rankCardList();
  if(cards.length<5)return;
  const top5=cards.slice().sort((a,b)=>rkCardOvr(b)-rkCardOvr(a)||(b.parallel||0)-(a.parallel||0)).slice(0,5);
  const fit=typeof autoFitSquad==='function'?autoFitSquad(top5):{cards:top5};
  saveRankedSquad(fit.cards.map(c=>c.id));
  if(typeof RANKED!=='undefined'&&typeof RANKED.syncSquad==='function')RANKED.syncSquad();
  const st=rkState();
  st.notice='Auto-filled and optimized your GOAT Starting 5!';
  render();
}

function rkTipOffSeries(mode,revengeRow){
  if(typeof rkPlaySeries==='function'){
    const p=rkPlaySeries(mode,revengeRow);
    if(p&&typeof p.then==='function')p.then(r=>{if(r&&r.ok&&typeof scStart==='function')scStart();});
    else if(typeof scStart==='function')scStart();
  }else if(typeof RANKED!=='undefined'&&typeof RANKED.startSeries==='function'){
    const p=RANKED.startSeries(mode,revengeRow);
    if(p&&typeof p.then==='function')p.then(r=>{if(r&&r.ok&&typeof scStart==='function')scStart();});
  }
}

function rkVaultUpgrade(cardId){
  const listBefore=typeof rankCardList==='function'?rankCardList():[];
  const before=listBefore.find(c=>c&&c.id===cardId);
  const beforeTier=before?clamp(before.parallel|0,0,9):0;
  const res=typeof rkUpgradeCardWithReveal==='function'?rkUpgradeCardWithReveal(cardId):(typeof rkUpgradeCard==='function'?rkUpgradeCard(cardId):null);
  const listAfter=typeof rankCardList==='function'?rankCardList():[];
  const after=listAfter.find(c=>c&&c.id===cardId);
  const afterTier=after?clamp(after.parallel|0,0,9):beforeTier;
  if(afterTier>beforeTier&&afterTier>=3&&typeof rvTry==='function'&&!REPLAY&&!globalThis.__io)rvTry('parallel');
  return res;
}

function rkArmMelt(cardId){
  UI().rkMeltId=UI().rkMeltId===cardId?null:cardId;
  render();
}

function rkConfirmMelt(cardId){
  UI().rkMeltId=null;
  if(typeof rkSalvageCard==='function'){rkSalvageCard(cardId);return;}
  salvageRankCard(cardId);
  render();
}

function rkFlipAllOpp(){
  if(typeof document==='undefined'||typeof flipTradingCard!=='function')return;
  const ids=[0,1,2,3,4].map(i=>'rk-opp-card-'+i);
  const els=ids.map(id=>document.getElementById(id)).filter(Boolean);
  if(!els.length)return;
  const anyFront=els.some(el=>!el.classList.contains('is-flipped'));
  for(const el of els){
    const flipped=el.classList.contains('is-flipped');
    if(anyFront&&!flipped)flipTradingCard(el);
    else if(!anyFront&&flipped)flipTradingCard(el);
  }
}

function rkFastSim(){
  if(rkFastTimer){rkStopFastSim();render();return;}
  const st=rkState();
  const mb=st.matchBox;
  if(!mb||!Array.isArray(mb.games))return;
  if(st.revealAll||(st.gameIdx|0)>=mb.games.length-1)return;
  rkFastTimer=setInterval(()=>{
    const cur=rkState();
    const box=cur.matchBox;
    if(!box||!Array.isArray(box.games)||cur.revealAll||(cur.gameIdx|0)>=box.games.length-1){
      rkStopFastSim();render();return;
    }
    if(typeof rkStepGame==='function')rkStepGame();
    else{cur.gameIdx=(cur.gameIdx|0)+1;if(cur.gameIdx>=box.games.length-1)cur.revealAll=true;render();}
    if(cur.revealAll||(cur.gameIdx|0)>=box.games.length-1)rkStopFastSim();
  },420);
  render();
}

function rkSelectViewGame(v){
  UI().rkViewGame=v;
  render();
}

function rkToggleBox(){
  const u=UI();
  u.rkShowBox=u.rkShowBox===false?true:false;
  render();
}

function rkStartRevenge(idx){
  const st=rkState();
  const row=Array.isArray(st.defenseLog)?st.defenseLog[idx]:null;
  if(!row)return;
  st.tab='match';
  UI().rkViewGame=null;UI().rkShowBox=true;
  rkTipOffSeries('revenge',row);
}

function rkClearMatch(){
  rkStopFastSim();
  const st=rkState();
  st.activeMatch=null;st.matchBox=null;st.opponent=null;st.gameIdx=0;st.revealAll=false;
  UI().rkViewGame=null;
  render();
}

function rkCardFallback(card,opts){
  opts=opts||{};
  const pk=card&&card.peak?card.peak:{};
  const p=clamp((card&&card.parallel)|0,0,CARD_PARALLELS.length-1);
  const par=CARD_PARALLELS[p]||CARD_PARALLELS[0];
  const ovrD=rkCardOvr(card);
  return`<div class="card rk-card-fb" ${opts.id?`id="${esc(opts.id)}"`:''} style="margin:0;padding:10px">
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:4px">
      <span class="pill gold">${esc(opts.slotLabel||pk.pos||'SF')}</span>
      <b>${ovrD}</b>
    </div>
    <div style="font-weight:800;font-size:.92rem;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(card.name||'Player')}</div>
    <div class="sub" style="font-size:.76rem">${esc(pk.archName||'Two-Way Wing')} · ${ht(pk.height||78)}</div>
    <div class="muted" style="font-size:.7rem;margin-top:4px">${esc(par.name)}</div>
  </div>`;
}

function rkRenderCard(card,opts){
  if(typeof renderTradingCard==='function')return renderTradingCard(card,opts);
  return rkCardFallback(card,opts);
}

function rkDivBadge(mmr){
  const d=typeof divisionOf==='function'?divisionOf(mmr):{key:'bronze',name:'Bronze'};
  const crest=typeof divisionCrest==='function'?divisionCrest(d.name||d.key,'ic-crest'):icon('trophy','ici c-gold');
  return`<span class="pill rk-div rk-div-${esc(d.key)}">${crest}${esc(d.name)}</span>`;
}

function rkAvatarMini(look,frameId,cosmetics,size){
  const L=look&&typeof look==='object'?look:{skin:4,hair:1,hc:0,fh:0,face:0,head:0,arms:0,jew:0,guard:0,jer:0,trim:0,js:0,num:23};
  if(typeof framedAvatar==='function')return framedAvatar(L,26,size||44,{frameId:frameId||null,cosmetics:cosmetics||[],bg:1,compact:true});
  return avatar(L,26,size||44,1);
}

function rkChemBar(label,val,oppVal){
  const v=Math.round(clamp(+val||0,0,104));
  const vW=Math.min(100,Math.round(v/104*100));
  const cls=v>=75?'good':v<60?'bad':'gold';
  const fill=v>=75?'linear-gradient(90deg,#2da866,#5fd68a)':v<60?'linear-gradient(90deg,#c0392b,#ff6b6b)':'linear-gradient(90deg,#f27a0c,#ffc84a)';
  const diffHtml=oppVal!=null?(()=>{const d=v-Math.round(+oppVal||0);return`<span class="${d>0?'good':d<0?'bad':'muted'}" style="font-size:.74rem;min-width:34px;text-align:right">${d>0?'+'+d:d}</span>`;})():'';
  return`<div class="rk-chem-row" style="display:grid;grid-template-columns:92px 1fr 34px${oppVal!=null?' 36px':''};gap:8px;align-items:center;padding:4px 0;font-size:.84rem">
    <span class="muted" style="font-weight:600">${label}</span>
    <div class="bar"><i style="width:${vW}%;background:${fill}"></i></div>
    <b class="${cls}" style="text-align:right">${v}</b>${diffHtml}
  </div>`;
}

function rkChemBlock(rated,oppRated){
  if(!rated)return'';
  const cVal=Number(rated.C||0);
  const cStr=(cVal>=0?'+':'')+cVal.toFixed(1);
  const cCls=cVal>=0?'good':cVal<-3?'bad':'gold';
  return`<div class="card rk-chem">
    <div class="sh">🧬 <span class="grow">Starting 5 Chemistry</span><b class="${cCls}">Chem ${cStr}</b></div>
    ${rkChemBar('Spacing',rated.S,oppRated&&oppRated.S)}
    ${rkChemBar('Playmaking',rated.P,oppRated&&oppRated.P)}
    ${rkChemBar('Rim D',rated.R,oppRated&&oppRated.R)}
    ${rkChemBar('Perimeter',rated.D,oppRated&&oppRated.D)}
    ${rkChemBar('Rebounding',rated.B,oppRated&&oppRated.B)}
    ${rkChemBar('Clutch',rated.Q,oppRated&&oppRated.Q)}
    <div class="rk-feedback" style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px">
      ${rated.feedback&&rated.feedback.length
        ?rated.feedback.map(f=>`<span class="pill bad">⚠️ ${esc(f)}</span>`).join('')
        :`<span class="pill" style="color:var(--green);border-color:rgba(95,214,138,.3)">✅ Balanced championship five — zero chemistry leaks</span>`}
    </div>
  </div>`;
}

function rkHeaderHTML(st){
  const season=st.season||(typeof rankedSeasonInfo==='function'?rankedSeasonInfo():{mmr:1000,wins:0,losses:0,streak:0,provisional:true,division:{key:'bronze',name:'Bronze'}});
  const mmr=st.rating&&st.rating.mmr!=null?st.rating.mmr:season.mmr;
  const wins=st.rating&&st.rating.wins!=null?st.rating.wins:season.wins;
  const losses=st.rating&&st.rating.losses!=null?st.rating.losses:season.losses;
  const pp=typeof prismPoints==='function'?prismPoints():0;
  const en=typeof rankedEnergyInfo==='function'?rankedEnergyInfo():{freeLeft:5,freeCap:5,bonusTickets:0,totalAvailable:5,weekLeft:35,weekCap:35,canGrantBonus:false};
  const canTicket=en.canGrantBonus&&(typeof bonusAvailable==='function'?bonusAvailable('ranked_ticket'):true);
  return`<div class="card rk-hdr">
    <div class="row" style="justify-content:space-between;align-items:center;gap:8px">
      <div>
        <div class="row" style="gap:8px;align-items:center">${rkDivBadge(mmr)}<b style="font-size:1.25rem">${mmr} <small class="muted" style="font-size:.72rem;font-weight:700">MMR</small></b></div>
        <div class="sub" style="margin-top:3px">Record <b>${wins}-${losses}</b>${season.streak>=2?` · <span class="gold">🔥 ${season.streak}W streak</span>`:''}${season.provisional?' · <span class="muted">Provisional</span>':''}</div>
      </div>
      <div style="text-align:right">
        <button type="button" class="pill gold rk-pp" style="margin:0;font-weight:800" onclick="typeof enterMode==='function'?enterMode('gear'):openMenu('gear')" aria-label="Open Shop &amp; Prism Press">${icon('prism','ici')}${pp.toLocaleString()} PP</button>
        <div class="sub" style="margin-top:4px;font-size:.78rem">Energy: <b>${en.freeLeft}/${en.freeCap}</b> free${en.bonusTickets?` + <b class="gold">${en.bonusTickets}</b> ticket`:''}</div>
      </div>
    </div>
    <div class="row" style="justify-content:space-between;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid var(--line);font-size:.8rem">
      <span class="muted">Weekly Rated Cap: <b>${en.weekCap-en.weekLeft}/${en.weekCap}</b>${!en.firstWinDone?` · <span class="gold">${icon('prism','ici')}+6 PP First Win bonus ready</span>`:''}</span>
      ${canTicket?`<button class="ghost sm" onclick="typeof rkBuyRankedTicket==='function'?rkBuyRankedTicket():openBonusSheet('ranked_ticket')">🎟️ +1 Ticket</button>`:''}
    </div>
  </div>`;
}

function rkSlotPickerHTML(slotIdx,allCards,sqIds){
  const slotName=RANKED_SLOTS[slotIdx]||'SF';
  const curId=sqIds[slotIdx]||null;
  const sorted=allCards.slice().sort((a,b)=>{
    const fa=typeof slotFit==='function'?slotFit(a,slotIdx).fit:80;
    const fb=typeof slotFit==='function'?slotFit(b,slotIdx).fit:80;
    return fb-fa||rkCardOvr(b)-rkCardOvr(a);
  });
  return`<div class="card deal rk-picker">
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:8px">
      <div class="sh" style="margin:0">🏀 <span>Select ${slotName} Starter</span></div>
      <button class="ghost sm" onclick="rkClosePicker()">✕ Close</button>
    </div>
    ${sorted.length?`<div class="rk-pick-list">${sorted.map(c=>{
      const pk=c.peak||{};
      const ovrD=rkCardOvr(c);
      const sf=typeof slotFit==='function'?slotFit(c,slotIdx):{fit:85};
      const atIdx=sqIds.indexOf(c.id);
      const isHere=c.id===curId;
      const par=CARD_PARALLELS[clamp(c.parallel|0,0,CARD_PARALLELS.length-1)]||CARD_PARALLELS[0];
      return`<button class="opt ${isHere?'sel':''}" onclick="rkPickSlotCard(${slotIdx},'${esc(c.id)}')" style="align-items:center">
        <div class="grow">
          <div class="t">${esc(c.name)} <span class="gold">${ovrD} OVR</span>${atIdx>=0?` <span class="pill">${isHere?'Current '+slotName:'In '+RANKED_SLOTS[atIdx]}</span>`:''}</div>
          <small>${esc(pk.archName||'Wing')} · ${ht(pk.height||78)} · ${esc(pk.frame||'Balanced')} · ${esc(par.name)}</small>
        </div>
        <div style="text-align:right;flex:none"><b class="${sf.fit>=88?'good':sf.fit<70?'bad':'gold'}">${sf.fit}%</b><small>Fit</small></div>
      </button>`;
    }).join('')}</div>`:`<div class="sub">No GOAT cards in your Vault yet. Finish a GOAT-difficulty career to mint your first Ranked trading card!</div>`}
  </div>`;
}

const RK_COURT_ORDER=[
  {idx:2,sl:'SF',cls:'rk-f-sf'},
  {idx:4,sl:'C',cls:'rk-f-c'},
  {idx:3,sl:'PF',cls:'rk-f-pf'},
  {idx:0,sl:'PG',cls:'rk-f-pg'},
  {idx:1,sl:'SG',cls:'rk-f-sg'}
];

function rkCourtBackdropHTML(){
  const svg=typeof HomeArt!=='undefined'&&typeof HomeArt.courtLineupBackdropSVG==='function'
    ?HomeArt.courtLineupBackdropSVG():'';
  return svg?`<div class="rk-court-bg">${svg}</div>`:'';
}

function rkCourtCardsStageHTML(cards,idPrefix,extraOpts){
  extraOpts=extraOpts||{};
  return`<div class="rk-court-stage">
    ${rkCourtBackdropHTML()}
    <div class="rk-court-formation">
      ${RK_COURT_ORDER.map(({idx,sl,cls})=>{
        const c=cards&&cards[idx];
        if(!c)return`<div class="rk-court-slot empty ${cls}"><div class="rk-slot-empty" style="border:1px dashed var(--line2);border-radius:12px;padding:12px 6px;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;min-height:132px;background:rgba(12,15,22,.72)"><span class="pill" style="margin:0">${sl}</span><div class="muted" style="font-size:.7rem">Loaner</div></div></div>`;
        const opts={id:idPrefix+idx,compact:true,flippable:true,showFlipBtn:false,slotLabel:sl,...extraOpts};
        if(extraOpts.readOnly)opts.oppIdx=idx;
        return`<div class="rk-court-slot filled ${cls}">${rkRenderCard(c,opts)}</div>`;
      }).join('')}
    </div>
  </div>`;
}

function rkLoadoutsSafe(){
  if(typeof rankedLoadouts==='function')return rankedLoadouts();
  return[0,1,2,3].map(i=>({index:i,name:i===0?'Main 5':'Loadout '+(i+1),ids:[],valid:false}));
}

function rkActiveLoadoutIdx(){
  return typeof activeLoadoutIndex==='function'?activeLoadoutIndex():-1;
}

function rkLoadoutSummary(slot,byId){
  if(!slot||!slot.valid||!Array.isArray(slot.ids)||slot.ids.length!==5)return{valid:false,styleId:'hybrid',styleName:'Empty',ovr:0};
  const cards=slot.ids.map(id=>byId.get(id)).filter(Boolean);
  if(cards.length!==5)return{valid:false,styleId:'hybrid',styleName:'Empty',ovr:0};
  const rated=typeof rateRankedSquad==='function'?rateRankedSquad(cards):null;
  const styleId=(rated&&rated.style)||'hybrid';
  const meta=typeof rkStyleMeta==='function'?rkStyleMeta(styleId):{short:'Hybrid'};
  return{valid:true,styleId,styleName:meta.short||meta.name||'Hybrid',ovr:Math.round((rated&&rated.O)||85)};
}

function rkUseLoadout(i){
  const u=UI();
  u.rkSelectedLoadout=i;
  u.rkRenamingLoadout=null;
  const slot=rkLoadoutsSafe()[i];
  if(slot&&slot.valid){
    if(typeof RANKED!=='undefined'&&typeof RANKED.applyLoadout==='function'){
      RANKED.applyLoadout(i);
      return;
    }
    if(typeof loadRankedLoadout==='function'){
      const res=loadRankedLoadout(i);
      if(res&&res.ok)rkState().notice='Loaded '+res.name+'!';
    }
    render();
    return;
  }
  if(typeof hasFullStarting5==='function'&&hasFullStarting5()){
    rkSaveToLoadout(i);
    return;
  }
  render();
}

function rkSaveToLoadout(i){
  const u=UI();
  u.rkSelectedLoadout=i;
  u.rkRenamingLoadout=null;
  const slot=rkLoadoutsSafe()[i];
  if(typeof saveRankedLoadout==='function'){
    const res=saveRankedLoadout(i,slot&&slot.name);
    const st=rkState();
    if(res&&res.ok){st.err='';st.notice='Saved Starting 5 to '+((res.slot&&res.slot.name)||('Loadout '+(i+1)))+'!';}
    else st.err=(res&&res.err)||'Fill all 5 GOAT starter slots to save a loadout.';
  }
  render();
}

function rkStartRenameLoadout(i){
  const u=UI();
  u.rkSelectedLoadout=i;
  u.rkRenamingLoadout=i;
  render();
}

function rkCommitRenameLoadout(i){
  const inp=typeof document!=='undefined'?document.getElementById('rk-lo-rename-inp'):null;
  const val=inp?String(inp.value||'').trim():'';
  if(typeof renameRankedLoadout==='function')renameRankedLoadout(i,val||('Loadout '+(i+1)));
  UI().rkRenamingLoadout=null;
  rkState().notice='Renamed loadout!';
  render();
}

function rkCancelRenameLoadout(){
  UI().rkRenamingLoadout=null;
  render();
}

function rkClearLoadout(i){
  UI().rkRenamingLoadout=null;
  if(typeof clearRankedLoadout==='function')clearRankedLoadout(i);
  rkState().notice='Cleared Loadout '+(i+1)+'.';
  render();
}

function rkLoadoutBarHTML(full,byId){
  const loadouts=rkLoadoutsSafe();
  const actIdx=rkActiveLoadoutIdx();
  const u=UI();
  const selIdx=u.rkSelectedLoadout!=null?clamp(u.rkSelectedLoadout|0,0,loadouts.length-1):(actIdx>=0?actIdx:0);
  const selLo=loadouts[selIdx]||loadouts[0];
  const renaming=u.rkRenamingLoadout===selIdx;
  const tiles=loadouts.map((lo,i)=>{
    const sum=rkLoadoutSummary(lo,byId);
    const isAct=i===actIdx;
    const isSel=i===selIdx;
    const stIc=sum.valid?(typeof styleIcon==='function'?styleIcon(sum.styleId,'ici ic-style'):icon('star','ici')):'';
    return`<button class="rk-lo-btn${isAct?' on':''}${isSel&&!isAct?' sel':''}${!sum.valid?' empty':''}" onclick="rkUseLoadout(${i})">
      <div class="row" style="justify-content:space-between;align-items:center;gap:4px;flex-wrap:nowrap;width:100%">
        <b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.8rem">${esc(lo.name)}</b>
        ${sum.valid?`<span class="pill ${isAct?'gold':''}" style="margin:0;font-size:.66rem;flex:none">${sum.ovr}</span>`:`<span class="muted" style="font-size:.66rem;flex:none">Empty</span>`}
      </div>
      <div class="row" style="align-items:center;gap:4px;margin-top:3px;font-size:.7rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%">
        ${sum.valid?`${stIc}<span>${esc(sum.styleName)}</span>`:`<span class="muted">${full?'Tap to save 5':'Need 5 starters'}</span>`}
      </div>
    </button>`;
  }).join('');

  const actionsBar=renaming
    ?`<div class="rk-lo-actions row" style="gap:6px;flex-wrap:nowrap;margin-bottom:10px">
      <input id="rk-lo-rename-inp" type="text" maxlength="18" value="${esc(selLo.name)}" placeholder="Loadout name" style="flex:1;min-width:0;padding:6px 10px;font-size:.82rem" onkeydown="if(event.key==='Enter')rkCommitRenameLoadout(${selIdx});if(event.key==='Escape')rkCancelRenameLoadout()">
      <button class="sm" onclick="rkCommitRenameLoadout(${selIdx})">Save</button>
      <button class="ghost sm" onclick="rkCancelRenameLoadout()">Cancel</button>
    </div>`
    :`<div class="rk-lo-actions row" style="justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px">
      <span class="muted" style="font-size:.74rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Slot ${selIdx+1}: <b>${esc(selLo.name)}</b></span>
      <div class="row" style="gap:5px;flex-wrap:nowrap">
        ${full&&selIdx!==actIdx?`<button class="sm" style="padding:4px 8px;min-height:28px;font-size:.72rem" onclick="rkSaveToLoadout(${selIdx})">Save Here</button>`:''}
        <button class="ghost sm" style="padding:4px 8px;min-height:28px;font-size:.72rem" onclick="rkStartRenameLoadout(${selIdx})">Rename</button>
        ${selLo.valid?`<button class="ghost sm" style="padding:4px 8px;min-height:28px;font-size:.72rem" onclick="rkClearLoadout(${selIdx})">Clear</button>`:''}
      </div>
    </div>`;

  return`<div class="rk-loadouts" aria-label="Starting 5 Loadouts">${tiles}</div>${actionsBar}`;
}

function rkSquadTabHTML(st){
  const allCards=typeof rankCardList==='function'?rankCardList():[];
  const goatCards=typeof eligibleGoatCards==='function'?eligibleGoatCards():allCards;
  const prog=typeof rankedProgress==='function'?rankedProgress():{qualifyingRetirements:goatCards.length,unlocked:goatCards.length>=5};
  const unlocked=!!prog.unlocked;
  const sq=typeof rankedSquad==='function'?rankedSquad():{ids:[],rev:0};
  const activeIds=sq.ids.length===5?sq.ids:(Array.isArray(st.draftIds)&&st.draftIds.length?st.draftIds:sq.ids);
  const byId=new Map(goatCards.map(c=>[c.id,c]));
  const slotCards=[0,1,2,3,4].map(i=>activeIds[i]?byId.get(activeIds[i])||null:null);
  const full=slotCards.every(Boolean);
  const chemObj=typeof squadChemistry==='function'?squadChemistry():{value:50,label:'Stable',streak:0,bonus:0};
  const rated=full&&typeof rateRankedSquad==='function'?rateRankedSquad(slotCards,{chemistry:chemObj.value}):null;
  const en=typeof rankedEnergyInfo==='function'?rankedEnergyInfo():{totalAvailable:5};
  const pickerSlot=UI().rkPickerSlot!=null?UI().rkPickerSlot:st.slotPickIdx;

  const progressCard=!unlocked||goatCards.length<5?`<div class="card">
    <div class="sh">🐐 <span class="grow">${!unlocked?'Unlock Ranked Starting 5':'Build Your 5-Man GOAT Squad'}</span><b class="gold">${!unlocked?`${Math.min(5,prog.qualifyingRetirements||0)} / 5 retired`:`${goatCards.length} / 5 GOAT cards`}</b></div>
    <div class="sub">${!unlocked?`Retire <b>${Math.max(0,5-(prog.qualifyingRetirements||0))} more GOAT-difficulty build${Math.max(0,5-(prog.qualifyingRetirements||0))===1?'':'s'}</b> to unlock Rated Ranked Starting 5. Legacy HOF cards remain viewable in your Vault and playable in Exhibition Practice!`:`Collect 5 GOAT-difficulty trading cards to enter Rated Series — or play <b>Exhibition Practice</b> right now with ${allCards.length?`${allCards.length} card${allCards.length===1?'':'s'} + loaner starters`:'your first card'}!`}</div>
    <div class="bar" style="margin-top:8px"><i style="width:${Math.min(100,(!unlocked?(prog.qualifyingRetirements||0):goatCards.length)*20)}%"></i></div>
    ${!unlocked?`<button class="wide sm diff-goat" style="margin-top:10px" onclick="typeof enterMode==='function'?enterMode('career',{startGoat:true}):openMenu(null)">🐐 Start Your Next GOAT Build</button>`:''}
  </div>`:'';

  const courtSlots=`<div class="card rk-court">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px">
      <div class="sh" style="margin:0">${icon('court')} <span>All-Time Starting 5</span></div>
      <div class="row" style="gap:6px">
        ${!full&&goatCards.length>=5?`<button class="sm" onclick="rkAutoFill5()">✨ Auto-Fill Best 5</button>`:''}
        ${full&&typeof shareStartingFive==='function'?`<button class="ghost sm share-btn" onclick="shareStartingFive()">${typeof shareIconSVG==='function'?shareIconSVG():''} Share 5</button>`:''}
        ${full?`<button class="ghost sm" onclick="rkAutoFit()">✨ Auto-Fit</button>`:''}
      </div>
    </div>
    ${rkLoadoutBarHTML(full,byId)}
    <div class="rk-court-stage">
      ${rkCourtBackdropHTML()}
      <div class="rk-court-formation">
        ${RK_COURT_ORDER.map(({idx,sl,cls})=>{
          const c=slotCards[idx];
          if(!c){
            return`<div class="rk-court-slot empty ${cls}">
              <div class="rk-slot-empty" style="border:1px dashed var(--line2);border-radius:12px;padding:12px 6px;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;min-height:142px;background:rgba(12,15,22,.72)">
                <span class="pill" style="margin:0">${sl}</span>
                <div class="muted" style="font-size:.7rem">Empty</div>
                <button class="ghost sm rk-swap-btn" onclick="rkOpenPicker(${idx})" ${!goatCards.length?'disabled':''}>+ Add</button>
              </div>
            </div>`;
          }
          const sf=rated?rated.players[idx]:(typeof slotFit==='function'?slotFit(c,idx):{fit:90});
          return`<div class="rk-court-slot filled ${cls}">
            ${rkRenderCard(c,{id:'rk-sq-card-'+idx,compact:true,flippable:true,showFlipBtn:false,slotLabel:sl})}
            <div class="rk-slot-bar">
              <span class="rk-fit-tag ${sf.fit<75?'bad':'good'}">${sl} ${sf.fit}%</span>
              <button class="ghost sm rk-swap-btn" onclick="rkOpenPicker(${idx})">Swap</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="note" style="margin-top:10px">Tap to flip · Double-tap to enlarge any card in the full-screen Collector Lightbox.</div>
  </div>`;

  return progressCard
    +(pickerSlot!=null?rkSlotPickerHTML(pickerSlot,goatCards,activeIds):'')
    +courtSlots
    +(rated&&typeof rankedTeamIdentityHTML==='function'?rankedTeamIdentityHTML(rated,chemObj):'')
    +(rated?rkChemBlock(rated):'');
}

function rkPrismPressHTML(st){
  st=st||{};
  const info=typeof prismPressInfo==='function'?prismPressInfo():{unlocked:false,converted:0,cap:300,remaining:300,bundles:[]};
  const g=typeof gems==='function'?gems():0;
  let hasStore=false,canBuyGems=false;
  try{hasStore=typeof storeOn==='function'&&storeOn();canBuyGems=hasStore&&UI().menu!=='gems';}catch{}
  return`<div class="card rk-press">
    <div class="sh">${icon('prism')} <span class="grow">Prism Press · Gems → PP</span>${info.unlocked?`<b class="gold">${info.converted}/${info.cap} PP this week</b>`:`<span class="pill bad">🔒 Locked</span>`}</div>
    ${!info.unlocked
      ?`<div class="ev bad">🔒 <span>Complete your <b>5-man GOAT Starting 5</b> to unlock the Prism Press. Weekly cap: ${info.cap} PP.</span></div>`
      :`<div class="sub">Convert Gems into Prism Points to upgrade your trading cards (capped at ${info.cap} PP/week · <b>${info.remaining} PP</b> left · You have <b>${g} gems</b>).</div>
        <div class="bar" style="margin:8px 0 10px"><i style="width:${Math.min(100,Math.round(info.converted/Math.max(1,info.cap)*100))}%"></i></div>
        ${st.pressMsg?`<div class="ev good" style="margin-bottom:8px">${esc(st.pressMsg)}</div>`:''}
        <div class="rk-press-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">
          ${(info.bundles||[]).map((b,i)=>{
            const overCap=b.pp>info.remaining;
            const shortGems=g<b.gems;
            const shortfall=b.gems-g;
            return`<div style="background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px">
              <b>${esc(b.name)}</b>
              <div class="gold" style="font-weight:800;font-size:1.05rem">${icon('prism','ici')}+${b.pp} PP</div>
              ${shortGems&&!overCap&&hasStore
                ?`<button class="sm wide shortfall-btn" onclick="${canBuyGems?"openMenu('gems')":'scrollTo(0,0)'}">${icon('gem','ici')}Need ${shortfall} Gems</button>`
                :`<button class="sm wide" onclick="rkPressGems(${i})" ${shortGems||overCap?'disabled':''}>${icon('gem','ici')}${b.gems} Gems</button>`}
            </div>`;
          }).join('')}
        </div>`}
    ${canBuyGems?`<button class="ghost sm" style="margin-top:10px;width:100%" onclick="openMenu('gems')">${icon('gem','ici')} Get more gems</button>`:''}
  </div>`;
}

function rkVaultTabHTML(st){
  const allCards=typeof rankCardList==='function'?rankCardList():[];
  const sqIds=new Set((typeof rankedSquad==='function'?rankedSquad().ids:[]));
  const bal=typeof prismPoints==='function'?prismPoints():0;
  const flt=st.vaultFilter||'all';
  const meltId=UI().rkMeltId;

  let list=allCards.slice();
  if(flt==='goat')list=list.filter(c=>typeof isCardRankedEligible==='function'?isCardRankedEligible(c):c.diff==='goat');
  else if(flt==='legacy')list=list.filter(c=>typeof isCardRankedEligible==='function'?!isCardRankedEligible(c):c.diff!=='goat');
  else if(flt==='squad')list=list.filter(c=>sqIds.has(c.id));
  else if(flt==='up')list=list.filter(c=>{const p=clamp(c.parallel|0,0,9);if(p>=9)return false;const nx=CARD_PARALLELS[p+1];return bal>=nx.cost&&(c.rankedWins|0)>=nx.winGate;});

  const filters=[['all',`All (${allCards.length})`],['goat','GOAT Ranked'],['legacy','Legacy HOF'],['squad','Starting 5'],['up','Ready']];

  const vaultGrid=list.length?`<div class="rk-vault-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px">
    ${list.map(c=>{
      const p=clamp(c.parallel|0,0,CARD_PARALLELS.length-1);
      const cur=CARD_PARALLELS[p]||CARD_PARALLELS[0];
      const next=p<CARD_PARALLELS.length-1?CARD_PARALLELS[p+1]:null;
      const inSq=sqIds.has(c.id);
      const wins=c.rankedWins|0;
      const winOk=!next||wins>=next.winGate;
      const ppOk=!next||bal>=next.cost;
      const refund=typeof salvagePrismRefund==='function'?salvagePrismRefund(p):5;
      const curOvr=rkCardOvr(c);
      const nextOvr=next?rkCardOvr({...c,parallel:p+1}):curOvr;
      const ovrJump=next&&nextOvr>curOvr?` · OVR ${curOvr} → ${nextOvr}`:'';
      const armed=meltId===c.id;
      const vaultLock=p>=7;
      return`<div class="card rk-vault-item" style="margin:0;display:flex;flex-direction:column;gap:8px;align-items:center">
        ${rkRenderCard(c,{id:'rk-vault-tc-'+c.id,compact:false,flippable:true,showFlipBtn:true,badgeText:inSq?'STARTING 5':null})}
        <div style="width:100%;display:flex;flex-direction:column;gap:6px">
          <div class="row" style="justify-content:space-between;font-size:.78rem">
            <span class="muted">Tier ${p}/9 · ${esc(cur.name)} · <b class="gold">${curOvr} OVR</b></span>
            <b class="gold">${wins} W</b>
          </div>
          ${next?`${next.winGate>0?`<div class="sub" style="font-size:.76rem;color:${winOk?'var(--green)':'var(--gold)'}">${winOk?'✅':'🔒'} Win Gate: ${wins}/${next.winGate} human Ranked wins</div>`:''}
            <button class="sm wide" onclick="rkVaultUpgrade('${esc(c.id)}')" ${!winOk||!ppOk?'disabled':''}>⬆ ${esc(next.name)}${ovrJump} · ${icon('prism','ici')}${next.cost} PP</button>`
            :`<div class="pill gold" style="justify-content:center;width:100%;margin:0">👑 MAX 1-of-1 GOAT 10 SLAB</div>`}
          ${inSq
            ?`<div class="note" style="text-align:center;margin:0;font-size:.74rem">In active Starting 5 (swap out to melt)</div>`
            :armed
              ?`<div class="ev bad" style="margin:2px 0;font-size:.78rem">${vaultLock?`🔒 <b>VAULT LOCK (Tier ${p} ${esc(cur.name)}):</b> Permanently destroy this rare slab for <b>+${refund} PP</b>?`:`Melt <b>${esc(c.name)}</b> permanently for <b>+${refund} PP</b> (50% salvage)?`}</div>
                <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                  <button class="ghost sm" onclick="rkArmMelt('${esc(c.id)}')">Cancel</button>
                  <button class="danger sm" onclick="rkConfirmMelt('${esc(c.id)}')">🔥 Confirm Melt</button>
                </div>`
              :`<button class="ghost sm wide" onclick="rkArmMelt('${esc(c.id)}')">♻️ Melt Card (${icon('prism','ici')}+${refund} PP)</button>`}
        </div>
      </div>`;
    }).join('')}
  </div>`:`<div class="card"><div class="sub" style="text-align:center;padding:14px 0">${allCards.length?'No cards match this filter.':'Your GOAT Card Vault is empty. Finish a GOAT-difficulty career to mint your first Ranked trading card!'}</div></div>`;

  return`<div class="card" style="padding:10px 14px">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
      <div class="sh" style="margin:0">${icon('vault')} <span>GOAT CARD VAULT</span></div>
      <span class="sub" style="margin:0;font-size:.76rem">Tap to flip · Double-tap to enlarge</span>
    </div>
    <div class="seg sm">${filters.map(([k,l])=>`<button class="${flt===k?'on':''}" onclick="rkSetFilter('${k}')">${l}</button>`).join('')}</div>
  </div>${vaultGrid}${rkPrismPressHTML(st)}`;
}

function rkBoxTableHTML(title,rows,isSeries){
  return`<div style="margin-top:10px">
    <div class="sh" style="margin-bottom:6px"><span>${esc(title)}</span></div>
    <div class="pscroll"><table class="ptab">
      <tr><th>POS</th><th>PLAYER</th><th>${isSeries?'PPG':'PTS'}</th><th>${isSeries?'RPG':'REB'}</th><th>${isSeries?'APG':'AST'}</th><th>${isSeries?'SPG':'STL'}</th><th>${isSeries?'BPG':'BLK'}</th><th>FG</th><th>3P</th><th>FT</th></tr>
      ${rows.map(r=>`<tr>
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

function rkSeriesTheaterHTML(st){
  const m=st.activeMatch,mb=st.matchBox;
  if(!m||!mb||!Array.isArray(mb.games)||!mb.games.length)return'';
  const games=mb.games;
  const shownIdx=st.revealAll?games.length-1:clamp(st.gameIdx|0,0,games.length-1);
  const done=!!st.revealAll||shownIdx>=games.length-1;
  let wA=0,wB=0;
  for(let i=0;i<=shownIdx;i++){if(games[i].winner===0)wA++;else wB++;}
  const viewSel=UI().rkViewGame;
  const isSeriesView=done&&viewSel==='series';
  const gIdx=typeof viewSel==='number'?clamp(viewSel,0,shownIdx):shownIdx;
  const g=games[gIdx];
  const oppName=(m.opponent&&m.opponent.display_name)||(st.opponent&&st.opponent.display_name)||'Opponent';
  const myName=(typeof LB!=='undefined'&&LB.state&&LB.state.profile&&LB.state.profile.display_name)||'Your Five';
  const mode=m.mode||'rated';
  const isExh=mode==='exhibition';
  const wonSeries=mb.winner===0;
  const showBox=UI().rkShowBox!==false;

  const qHeaders=g.qA.map((_,i)=>i<4?'Q'+(i+1):'OT'+(i-3));
  const seriesPips=wins=>`<div style="display:inline-flex;gap:4px">${[0,1,2,3].map(i=>`<span style="width:10px;height:10px;border-radius:50%;background:${i<wins?'var(--gold)':'#2a2e3a'};display:inline-block"></span>`).join('')}</div>`;

  const eloDelta=m.elo?m.elo.delta:(m.mmrDelta!=null?m.mmrDelta:null);
  const nextMmr=m.elo?m.elo.nextMmr:(m.nextMmr!=null?m.nextMmr:null);
  const ppObj=m.pp&&typeof m.pp==='object'?m.pp:null;
  const ppTotal=ppObj?ppObj.total:(typeof m.ppEarned==='number'?m.ppEarned:null);

  return`<div class="card rk-theater">
    <div class="sh">🏀 <span class="grow">7-Game Series Theater · ${isExh?'Exhibition':mode==='revenge'?'Revenge Match':'Rated Series'}</span><b>${done?'FINAL':'GAME '+(shownIdx+1)+' OF 7'}</b></div>
    <div class="rk-scoreboard" style="display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;text-align:center;padding:12px 8px;background:var(--bg2);border-radius:14px;border:1px solid var(--line)">
      <div>
        <div style="font-weight:800;font-size:.95rem">${esc(myName)}</div>
        <div style="font-size:2rem;font-weight:900;color:${wA>=wB?'var(--gold)':'var(--tx)'}">${wA}</div>
        ${seriesPips(wA)}
      </div>
      <div class="muted" style="font-weight:800;font-size:.82rem">VS<br><small>${g.aIsHome?'HOME':'AWAY'}</small></div>
      <div>
        <div style="font-weight:800;font-size:.95rem">${esc(oppName)}</div>
        <div style="font-size:2rem;font-weight:900;color:${wB>wA?'var(--red)':'var(--tx)'}">${wB}</div>
        ${seriesPips(wB)}
      </div>
    </div>

    ${done?`<div class="ev ${wonSeries?'good':'bad'}" style="margin-top:10px;justify-content:center;font-weight:800;font-size:1rem">
      ${wonSeries?`🏆 SERIES VICTORY! ${esc(myName)} wins ${mb.winsA}–${mb.winsB}!`:`💔 SERIES DEFEAT · ${esc(oppName)} wins ${mb.winsB}–${mb.winsA}`}
    </div>`:''}

    ${done&&mb.mvp?`<div class="card" style="margin:10px 0 0;background:linear-gradient(135deg,#2a2112,#191c25);border-color:rgba(255,200,74,.35)">
      <div class="sh" style="margin-bottom:4px">🏅 <span class="grow">Series MVP</span><b class="gold">${mb.mvp.team===0?esc(myName):esc(oppName)}</b></div>
      <div class="row" style="justify-content:space-between;align-items:baseline">
        <div style="font-weight:900;font-size:1.1rem">${esc(mb.mvp.name)} <span class="pill gold">${esc(mb.mvp.slot)}</span></div>
        <div class="gold" style="font-weight:700;font-size:.88rem">${f1(mb.mvp.ppg)} PPG · ${f1(mb.mvp.rpg)} RPG · ${f1(mb.mvp.apg)} APG</div>
      </div>
    </div>`:''}

    ${done?`<div class="row" style="gap:8px;margin-top:10px;justify-content:center">
      ${isExh?`<span class="pill">🏀 Exhibition Practice · 0 Energy / 0 MMR</span>`
        :`${eloDelta!=null?`<span class="pill ${eloDelta>=0?'gold':'bad'}">${eloDelta>=0?'+':''}${eloDelta} MMR${nextMmr!=null?' → '+nextMmr:''}</span>`:''}
          ${ppTotal!=null?`<span class="pill gold rk-pp">${icon('prism','ici')}+${ppTotal} PP${ppObj&&ppObj.firstWinBonus?` (incl. +${ppObj.firstWinBonus} First Win)`:''}</span>`:''}
          ${wonSeries&&!(m.opponent&&m.opponent.isAi)?`<span class="pill" style="color:var(--green)">✅ +1 Ranked Win on all 5 cards</span>`:''}`}
    </div>`:''}

    <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">
      ${games.slice(0,shownIdx+1).map((gm,i)=>`<button class="${!isSeriesView&&gIdx===i?'':'ghost'} sm" style="min-width:44px;padding:6px 10px;font-size:.8rem" onclick="rkSelectViewGame(${i})">G${i+1} <small>(${gm.winner===0?'W':'L'})</small></button>`).join('')}
      ${done?`<button class="${isSeriesView?'':'ghost'} sm" style="padding:6px 10px;font-size:.8rem" onclick="rkSelectViewGame('series')">Series Avg</button>`:''}
    </div>

    ${!isSeriesView?`<div style="margin-top:10px">
      <div class="sh" style="margin-bottom:6px">📊 <span class="grow">Game ${g.game} Scoreboard${g.ot?` (${g.ot>1?g.ot:''}OT)`:''}</span><b>${g.scoreA} – ${g.scoreB}</b></div>
      <div class="pscroll"><table class="ptab">
        <tr><th>TEAM</th>${qHeaders.map(q=>`<th>${q}</th>`).join('')}<th>FINAL</th></tr>
        <tr><td><b>${esc(myName)}</b></td>${g.qA.map(v=>`<td>${v}</td>`).join('')}<td><b class="${g.winner===0?'gold':''}">${g.scoreA}</b></td></tr>
        <tr><td><b>${esc(oppName)}</b></td>${g.qB.map(v=>`<td>${v}</td>`).join('')}<td><b class="${g.winner===1?'gold':''}">${g.scoreB}</b></td></tr>
      </table></div>
      ${g.highlights&&g.highlights.length?`<div style="margin-top:10px"><div class="sh" style="margin-bottom:4px">🔥 <span>Clutch Play-by-Play</span></div>${g.highlights.map(hl=>`<div class="ev">⚡ <span>${esc(hl)}</span></div>`).join('')}</div>`:''}
    </div>`:''}

    ${!done?`<div class="row" style="gap:8px;margin-top:12px">
      <button class="grow" onclick="rkStopFastSim();rkStepGame()">▶ Watch Game ${shownIdx+2}</button>
      <button class="ghost" onclick="rkFastSim()">${rkFastTimer?'⏸ Pause':'⏩ Fast Sim'}</button>
    </div>`
    :`<div style="margin-top:12px">
      <button class="ghost wide sm" onclick="rkToggleBox()">${showBox?'▾ Hide':'▸ Show'} 10-Player Box Score (${isSeriesView?'Series Averages':'Game '+g.game})</button>
      ${showBox?(isSeriesView
        ?rkBoxTableHTML(myName+' · Series Averages',mb.seriesStats[0],true)+rkBoxTableHTML(oppName+' · Series Averages',mb.seriesStats[1],true)
        :rkBoxTableHTML(myName+' · Game '+g.game,g.boxA,false)+rkBoxTableHTML(oppName+' · Game '+g.game,g.boxB,false)):''}
      <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
        <button onclick="rkClearMatch();rkScoutOpp(${isExh})">${isExh?`${icon('ball','ici')} New Exhibition`:`${icon('swords','ici')} Find Opponent`}</button>
        <button class="ghost" onclick="rkClearMatch();rkSetTab('squad')">◀ Starting 5</button>
      </div>
    </div>`}
  </div>`;
}

function rkMatchTabHTML(st){
  if(st.activeMatch&&st.matchBox){
    if(typeof rankedTheaterHTML==='function')return rankedTheaterHTML();
    return rkSeriesTheaterHTML(st);
  }
  const allCards=typeof rankCardList==='function'?rankCardList():[];
  const unlocked=typeof isRankedUnlocked==='function'?isRankedUnlocked():true;
  const full=typeof hasFullStarting5==='function'&&hasFullStarting5();
  const en=typeof rankedEnergyInfo==='function'?rankedEnergyInfo():{totalAvailable:5};

  if(!st.opponent){
    return`<div class="card" style="text-align:center;padding:22px 14px">
      <div class="sh" style="justify-content:center">${icon('swords')} <span>Matchup &amp; Live View Series</span></div>
      <div class="sub">Find an opponent's Starting 5, check Tactical Style Edge &amp; Locker-Room Chemistry, flip or double-tap any card, then tip off a Best-of-7 Live View!</div>
      <div class="note" style="margin-top:10px">Tap <b>Find Opponent</b> or <b>Exhibition</b> in the bar below to load a matchup.</div>
    </div>`;
  }

  const opp=st.opponent;
  const oppCards=Array.isArray(opp.squad)?opp.squad:(Array.isArray(opp.cards)?opp.cards:[]);
  const myCards=full?rankedSquadCards():(Array.isArray(st.exhibitionMySquad)&&st.exhibitionMySquad.length===5?st.exhibitionMySquad:allCards.slice(0,5));
  const myChem=typeof squadChemistry==='function'?squadChemistry():{value:50,label:'Stable'};
  const rawOppChem=opp.chemistry!=null&&Number.isFinite(+opp.chemistry)?+opp.chemistry:50;
  const oppChemVal=clamp(Math.round(rawOppChem),0,100);
  const oppChem={value:oppChemVal,label:typeof chemStateLabel==='function'?chemStateLabel(oppChemVal):'Stable'};
  const myRated=myCards.length===5&&typeof rateRankedSquad==='function'?rateRankedSquad(myCards,{chemistry:myChem.value}):null;
  const oppRated=oppCards.length===5&&typeof rateRankedSquad==='function'?rateRankedSquad(oppCards,{chemistry:oppChem.value}):null;
  if(typeof rankedMatchupScoutHTML==='function')return rankedMatchupScoutHTML(myRated,oppRated,myChem,oppChem,opp);
  const isExh=!!opp.isExhibition||!full;
  const isRev=!!opp.isRevenge;
  const mode=isRev?'revenge':isExh?'exhibition':'rated';

  return`<div class="card rk-scout-hdr">
    <div class="row" style="justify-content:space-between;align-items:center;gap:10px">
      <div class="row" style="gap:10px;align-items:center;flex-wrap:nowrap">
        ${rkAvatarMini(oppCards[0]&&oppCards[0].look,opp.equipped_frame,opp.equipped_cosmetics,48)}
        <div>
          <div style="font-weight:800;font-size:1.05rem">${esc(opp.display_name||opp.name||'Opponent')} ${opp.isAi?'<span class="pill">AI Squad</span>':''}</div>
          ${opp.equipped_title&&typeof prestigeTitleHTML==='function'?prestigeTitleHTML(opp.equipped_title):''}
          <div class="sub" style="margin-top:2px">${rkDivBadge(opp.mmr||1000)} <b>${opp.mmr||1000} MMR</b>${opp.style?` · ${typeof styleIcon==='function'?styleIcon(opp.style_id||opp.style,'ici ic-style'):''}${esc(opp.style)}`:''}</div>
        </div>
      </div>
      <button class="ghost sm" onclick="rkFlipAllOpp()">🔄 Flip All 5</button>
    </div>
    <div class="sub" style="margin-top:8px">Tap any of the 10 cards below to flip &amp; scout core skills, badges, traits and parallel boosts before tipping off!</div>
  </div>

  <div class="card">
    <div class="sh">${icon('defense')} <span class="grow">Opponent Starting 5</span><button class="ghost sm" style="min-height:28px;padding:4px 10px;font-size:.76rem" onclick="rkFlipAllOpp()">Flip All 5</button></div>
    ${rkCourtCardsStageHTML(oppCards,'rk-opp-card-',{readOnly:true})}
  </div>

  ${myCards.length?`<div class="card">
    <div class="sh">${icon('court')} <span class="grow">Your Starting 5${myCards.length<5?' (+ Loaners on Tip-Off)':''}</span></div>
    ${rkCourtCardsStageHTML(myCards,'rk-my-card-')}
  </div>`:''}

  ${myRated?rkChemBlock(myRated,oppRated):''}

  <div class="dock rk-dock"><div class="in">
    <div class="row" style="gap:6px;flex-wrap:nowrap">
      <button class="ghost sm" style="padding:8px 10px;font-size:.82rem;white-space:nowrap" onclick="rkSetTab('squad')">‹ Lineup</button>
      <button class="grow" onclick="rkTipOffSeries('${mode}')" ${st.busy?'disabled':''}>${icon(isRev?'swords':'ball','ici')} ${isExh?'Tip Off Exhibition':isRev?'Tip Off Revenge':'Tip Off Series'}</button>
      <button class="ghost sm" style="padding:8px 10px;font-size:.82rem;white-space:nowrap" onclick="rkScoutOpp(${isExh})" ${st.busy?'disabled':''}>${icon('refresh','ici')} Find Opponent</button>
    </div>
  </div></div>`;
}

function rkLadderTabHTML(st){
  const rows=Array.isArray(st.ladder)?st.ladder:[];
  const meId=typeof LB!=='undefined'&&LB.state&&LB.state.profile&&LB.state.profile.player_id;
  return`<div class="card">
    <div class="sh">${icon('trophy')} <span class="grow">Global Ranked Starting 5 Ladder</span><button class="ghost sm" style="min-height:28px;padding:4px 10px;font-size:.76rem" onclick="typeof RANKED!=='undefined'&&RANKED.loadLadder()">🔄</button></div>
    <div class="sub">Weekly competitive divisions from Bronze to GOAT Tier. Soft-resets Monday 00:00 UTC.</div>
    ${st.loading&&!rows.length?`<div class="sub" style="text-align:center;padding:16px 0">Loading Ranked Ladder…</div>`
      :rows.length?`<div class="lblist" style="margin-top:8px">${rows.map((r,i)=>{
        const rk=r.rank||(i+1);
        const mine=meId&&r.player_id===meId||!!r.isMe;
        const rkCls=rk===1?'r1':rk===2?'r2':rk===3?'r3':'';
        const lo=mine&&typeof cosmeticLoadout==='function'?cosmeticLoadout():null;
        const fr=r.equipped_frame||(lo&&lo.frame)||null;
        const ti=r.equipped_title||(lo&&lo.title)||null;
        const av=r.equipped_cosmetics||(lo&&lo.avatar)||[];
        const stId=r.style_id||r.style||null;
        const stKnown=stId&&typeof RANKED_STYLES!=='undefined'&&RANKED_STYLES[stId];
        const stBadge=stId?`<span class="pill" style="margin:0;font-size:.7rem">${typeof styleIcon==='function'?styleIcon(stId,'ici ic-style'):''}${esc(stKnown?stKnown.short:(r.style_name||stId))}</span>`:'';
        return`<div class="lbrow ${mine?'mine':''}">
          <div class="lbrank ${rkCls}">#${rk}</div>
          <div class="lbav">${rkAvatarMini(r.avatar_look,fr,av,44)}</div>
          <div class="grow" style="min-width:0">
            <div class="hname"><b>${esc(r.display_name||'Player')}${mine?' <span class="gold">(you)</span>':''}</b></div>
            ${ti&&typeof prestigeTitleHTML==='function'?`<div style="margin:2px 0">${prestigeTitleHTML(ti)}</div>`:''}
            <div class="hstats" style="margin-top:3px">${rkDivBadge(r.mmr||1000)}${stBadge}<span><b>${r.wins||0}-${r.losses||0}</b> W-L</span></div>
          </div>
          <div class="lbscore"><b>${r.mmr||1000}</b><small>MMR</small></div>
        </div>`;
      }).join('')}</div>`
      :`<div class="note" style="padding:12px 0">Play your first Rated Starting 5 series to appear on the ladder!</div>`}
  </div>`;
}

function rkDefenseTabHTML(st){
  const rows=Array.isArray(st.defenseLog)?st.defenseLog:[];
  const shield=rkShieldInfo();
  const shieldBanner=shield&&shield.active
    ?`<div class="rk-shield-bar">${icon('shield','ici')} <div class="grow"><b>Squad Cooldown Shield Active · ${esc(shield.label||'Active')} remaining</b> — opponents cannot draw your squad until the timer ends. You never lose MMR on defense!</div></div>`
    :`<div class="rk-shield-bar">${icon('shield','ici')} <div class="grow"><b>Ready to Defend</b> · 4h shield triggers automatically after a defense loss (30m breather after a win). <b>You never lose MMR on defense!</b></div></div>`;
  return`<div class="card">
    <div class="sh">${icon('defense')} <span class="grow">Defense Log</span><button class="ghost sm" style="min-height:28px;padding:4px 10px;font-size:.76rem" onclick="typeof RANKED!=='undefined'&&RANKED.loadDefenseLog()">🔄</button></div>
    ${shieldBanner}
    ${st.loading&&!rows.length?`<div class="sub" style="text-align:center;padding:16px 0">Loading Defense Log…</div>`
      :rows.length?`<div class="lblist">${rows.map((r,i)=>{
        const defended=r.defended!=null?!!r.defended:(r.winner==='defender'||r.result==='W');
        const scoreTxt=r.score||(r.defWins!=null&&r.attWins!=null?`${r.defWins}-${r.attWins}`:(defended?'4-2':'2-4'));
        return`<div class="lbrow">
          <div class="lbav">${rkAvatarMini(r.avatar_look,r.equipped_frame,r.equipped_cosmetics,44)}</div>
          <div class="grow" style="min-width:0">
            <div class="hname"><b>${esc(r.challenger_name||r.display_name||'Challenger')}</b>${r.equipped_title&&typeof prestigeTitleHTML==='function'?' '+prestigeTitleHTML(r.equipped_title):''}</div>
            <div class="hstats" style="margin-top:3px">${rkDivBadge(r.challenger_mmr||r.mmr||1000)}<span class="${defended?'good':'bad'}"><b>${defended?'Defended':'Challenger Won'} ${esc(scoreTxt)}</b></span></div>
          </div>
          <button class="ghost sm" onclick="rkStartRevenge(${i})" ${st.busy?'disabled':''}>⚔️ Revenge</button>
        </div>`;
      }).join('')}</div>`
      :`<div class="note" style="padding:12px 0">No challengers have faced your Starting 5 yet. Sync a 5-man squad to start defending!</div>`}
  </div>`;
}

function rkDockHTML(st){
  const allCards=typeof rankCardList==='function'?rankCardList():[];
  const goatCards=typeof eligibleGoatCards==='function'?eligibleGoatCards():allCards;
  const prog=typeof rankedProgress==='function'?rankedProgress():{qualifyingRetirements:goatCards.length,unlocked:goatCards.length>=5};
  const unlocked=!!prog.unlocked;
  const full=typeof hasFullStarting5==='function'&&hasFullStarting5();
  const en=typeof rankedEnergyInfo==='function'?rankedEnergyInfo():{totalAvailable:5};

  if(st.opponent){
    const oppName=st.opponent.display_name||st.opponent.name||'Opponent';
    const isExh=!!st.opponent.isExhibition||!full;
    return`<div class="dock rk-dock"><div class="in">
      <div class="meta"><span>Matchup ready vs <b>${esc(oppName)}</b></span><span>${isExh?'Exhibition':`${en.totalAvailable} energy`}</span></div>
      <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button onclick="rkSetTab('match')">${icon('swords','ici')} Resume Matchup</button>
        <button class="ghost" onclick="rkScoutOpp(${isExh})" ${st.busy?'disabled':''}>${icon('refresh','ici')} Find Opponent</button>
      </div>
    </div></div>`;
  }

  let hint='';
  if(!unlocked){
    const need=Math.max(0,5-(prog.qualifyingRetirements||0));
    hint=`<div class="meta"><span>${icon('lock','ici')} Retire ${need} more GOAT build${need===1?'':'s'} for Rated</span><span>Exhibition open</span></div>`;
  }else if(!full){
    hint=`<div class="meta"><span>${icon('court','ici')} Fill all 5 GOAT slots for Rated</span><span>Exhibition open</span></div>`;
  }else if(en.totalAvailable<=0){
    hint=`<div class="meta"><span>0 Rated energy left today</span><span>Exhibition open</span></div>`;
  }

  return`<div class="dock rk-dock"><div class="in">
    ${hint}
    <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button onclick="rkScoutOpp(false)" ${!unlocked||!full||en.totalAvailable<=0||st.busy?'disabled':''}>${icon('swords','ici')} Find Opponent</button>
      <button class="ghost" onclick="rkScoutOpp(true)" ${!allCards.length||st.busy?'disabled':''}>${icon('ball','ici')} Exhibition</button>
    </div>
  </div></div>`;
}

function rankedHTML(){
  rkQuietCheckDefenses();
  const st=rkState();
  const tab=st.tab||'squad';
  const defAlert=rkDefenseAlert();
  const tabs=[['squad','court','Starting 5'],['vault','vault','Card Vault'],['match','swords','Matchup'],['ladder','trophy','Ladder'],['defense','defense','Defense']];
  const inMatchSim=!!(st.activeMatch&&st.matchBox);
  const scoutOwnsDock=!inMatchSim&&tab==='match'&&!!st.opponent;
  const hasDock=!inMatchSim;
  let body='';
  if(tab==='squad')body=rkSquadTabHTML(st);
  else if(tab==='vault')body=rkVaultTabHTML(st);
  else if(tab==='match')body=rkMatchTabHTML(st);
  else if(tab==='ladder')body=rkLadderTabHTML(st);
  else if(tab==='defense')body=rkDefenseTabHTML(st);
  const defBanner=defAlert.total>0&&tab!=='defense'
    ?`<button class="rk-def-banner" onclick="rkSetTab('defense')">${icon('defense','ici')}<div class="grow" style="text-align:left"><b>While you were away: ${defAlert.total} defense${defAlert.total===1?'':'s'}${defAlert.losses?` (${defAlert.losses} loss${defAlert.losses===1?'':'es'})`:''} · Tap for Revenge</b></div><span class="pill bad" style="margin:0;flex:none;font-size:.7rem">${defAlert.losses?defAlert.losses+'L':defAlert.total} ›</span></button>`:'';
  return`<div class="rk-wrap${hasDock?' rk-has-dock':''}">
  ${rkHeaderHTML(st)}
  ${defBanner}
  <div class="seg rk-tabs" style="margin:10px 0 8px">${tabs.map(([k,ic,l])=>`<button class="${tab===k?'on':''}" onclick="rkSetTab('${k}')" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:7px 2px;font-size:.72rem;line-height:1.1">${icon(ic,'rk-tab-ic')}<span>${l}</span>${k==='defense'&&defAlert.total>0?`<span class="rk-def-dot">${defAlert.losses?defAlert.losses+'L':defAlert.total}</span>`:''}</button>`).join('')}</div>
  ${st.notice?`<div class="ev good" style="margin:6px 2px">✅ ${esc(st.notice)}</div>`:''}
  ${st.err?`<div class="ev bad" style="margin:6px 2px">⚠️ ${esc(st.err)}</div>`:''}
  ${body}
  </div>${hasDock&&!scoutOwnsDock?rkDockHTML(st):''}`;
}
