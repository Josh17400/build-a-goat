// Collector view. Keep transient DOM and confirmation state out of career saves.
;(() => {
  let CLB=null,stage=null;
  const overlay=()=>typeof document==='undefined'?null:document.getElementById('clbOverlay');
  const tierOf=card=>clamp(card?.parallel|0,0,9);
  const slots=()=>typeof RANKED_SLOTS!=='undefined'?RANKED_SLOTS:['PG','SG','SF','PF','C'];
  const slotOf=card=>typeof rankedSquad==='function'?rankedSquad().ids.indexOf(card.id):-1;
  const eligible=card=>typeof isCardRankedEligible==='function'?isCardRankedEligible(card):card.diff==='goat'&&!card.legacyHof;
  const ovrOf=card=>typeof cardDisplayedOvr==='function'?cardDisplayedOvr(card):(card?.peak?.ovrDisplay||85);
  const ovrGainOf=card=>{
    if(typeof cardParallelOvrGain==='function')return cardParallelOvrGain(card);
    const t=tierOf(card);
    if(t<=0)return 0;
    const p=CARD_RENDER.parallelInfo(card,t);
    return Math.round(((p.first||0)*3+(p.rest||0)*4)/7);
  };
  const refundOf=card=>salvagePrismRefund(tierOf(card));
  const editable=()=>!!(CLB&&!CLB.readOnly&&!CLB.revealing&&CLB.card.id);
  const paths={
    close:'M6 6l12 12M18 6 6 18',
    prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    flip:'M4 8a9 9 0 0 1 16 0l1 2m0-5v5h-5M20 16a9 9 0 0 1-16 0l-1-2m0 5v-5h5',
    share:'M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13',
    upgrade:'M5 12 12 5l7 7M5 19l7-7 7 7',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
    prism:'M2 9l5-5h10l5 5-10 12zM2 9h20M10 4 7 9l5 12 5-12-3-5'
  };
  const glyph=key=>`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="${paths[key]}"/></svg>`;

  function installStyles(){
    if(typeof document==='undefined'||!document.head||document.getElementById('clb-styles'))return;
    const style=document.createElement('style');
    style.id='clb-styles';
    style.textContent=`
/* Keep the hero proportional even as labels wrap or safe areas change. */
.clb-ov{--clb-line:#eadbb733;position:fixed;inset:0;z-index:9800;display:grid;grid-template-rows:auto minmax(0,1fr);justify-items:center;padding:10px 12px;color:#fff6e8;font-variant-numeric:tabular-nums}
.clb-bd{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,#23252f,#0f1017 65%,#08080d)}
.clb-top,.clb-main{position:relative;width:min(100%,460px)}
.clb-top,.clb-title,.clb-nav,.clb-ov button,.clb-kicker,.clb-stage{display:flex;align-items:center;gap:8px}
.clb-title{flex-wrap:wrap;font:800 15px/1.1 var(--fc,system-ui);letter-spacing:.07em}
.clb-nav{margin-left:auto}
.clb-count{white-space:nowrap;padding:4px 8px;background:#ffffff09;border-radius:6px}
.clb-ov button{justify-content:center;padding:6px;border-radius:10px;background:#1c1e27;border:1px solid var(--clb-line);color:#fff6e8;box-shadow:none}
.clb-ov button:disabled{color:#b5b8c4}
.clb-close,.clb-nav-btn{min-width:44px;height:44px}
.clb-main{display:flex;flex-direction:column;align-self:center;gap:12px;max-height:100%;overflow:auto;overscroll-behavior:contain;padding:12px 0}
.clb-card .tc-card{width:100%;max-width:none}
.clb-meta,.clb-actions,.clb-info,.clb-pair{display:grid;gap:8px}
.clb-kicker,.clb-finish span{color:#ffda88}
.clb-finish{font:400 25px/1.05 var(--fd,system-ui)}
.clb-notice:empty{display:none}
.clb-salvage[data-armed="true"]{background:#872e26}
@media(max-width:359px){
  .clb-top .clb-title{font-size:12px;letter-spacing:.03em}
  .clb-top .clb-nav{gap:3px}
  .clb-main .clb-info .clb-actions :is(.clb-flip,.clb-upgrade){font-size:14px}
}
.clb-stage{position:relative;justify-content:center}
.clb-stage::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse,#ffc26526,transparent 70%);pointer-events:none}
.clb-card{width:min(92vw,420px);--clb-ratio:252 / 364;aspect-ratio:var(--clb-ratio)}
.clb-card-slab{--clb-ratio:266 / 428}
.clb-card .tc-stage{box-shadow:0 25px 40px -9px #000c,0 4px 10px #0009}
.clb-kicker{align-items:center}
.clb-kicker::after{content:"";height:1px;background:linear-gradient(90deg,#ffdb8a99,#ffdb8a29);flex:1}
.clb-kicker svg{width:16px;height:16px}
.clb-kicker span{order:1;letter-spacing:.06em}
.clb-finish,.clb-next{text-wrap:balance}
.clb-finish span{white-space:nowrap}
.clb-play{border-block:1px solid var(--clb-line)}
.clb-affinities{gap:4px 12px}
.clb-actions .clb-top-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.clb-actions .clb-flip,.clb-actions .clb-share{background:linear-gradient(#2d2e39,#21232d);color:#fff6e8;border:1px solid var(--clb-line);box-shadow:inset 0 1px #fff1}
.clb-actions .clb-upgrade:enabled{background:linear-gradient(115deg,#e9ab46,#ffe3a0 55%,#f5b94e);color:#211400;border:1px solid #ffe4a9;box-shadow:inset 0 1px #fff7,0 5px 22px #f5ae371c}
.clb-ov .clb-actions :is(.clb-flip,.clb-share,.clb-upgrade){padding-block:4px;font-size:16px;height:48px}
.clb-actions .clb-pair{grid-template-columns:2fr 3fr}
.clb-ov .clb-actions .clb-pair button{padding-inline:5px}
@media(hover:hover){.clb-ov button:enabled:hover{border-color:#ffda88;filter:brightness(1.12)}}
@media(max-width:739px){
  .clb-ov>.clb-main{height:100%;max-height:1010px}
  .clb-main .clb-stage{container-type:size;flex:1 0 340px}
  .clb-stage>.clb-card{width:min(92vw,420px,100%,calc(100cqh * var(--clb-ratio)))}
}
@media(min-width:740px){
  .clb-ov>.clb-top{max-width:945px;padding:12px 8px;border-bottom:1px solid var(--clb-line);gap:16px}
  .clb-ov>.clb-main{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);width:min(96%,930px);gap:clamp(28px,5vw,80px);padding:24px 0}
  .clb-stage>.clb-card{width:min(100%,420px,max(226px,calc((100dvh - 154px - env(safe-area-inset-top) - env(safe-area-inset-bottom) - var(--adH,0px)) * var(--clb-ratio))))}
  .clb-info{gap:20px}
  .clb-ov .clb-meta{padding:24px;text-align:left;gap:18px}
  .clb-meta .clb-finish{font-size:clamp(28px,3vw,40px)}
  .clb-info .clb-play{justify-content:space-between;padding-block:14px}
  .clb-play .clb-affinities{display:grid;gap:3px;font-size:15px;text-align:right}
  .clb-info .clb-next{font-size:16px}
  .clb-info .clb-kicker{font-size:14px}
  .clb-info .clb-play .tc-style-pill{font-size:14px}
  .clb-ov .clb-info .clb-actions{flex-flow:column nowrap}
  .clb-ov .clb-actions :is(.clb-flip,.clb-upgrade){flex:none;font-size:18px}
}`;
    document.head.appendChild(style);
  }

  function nextParallel(card){
    const next=typeof CARD_PARALLELS!=='undefined'&&CARD_PARALLELS[tierOf(card)+1];
    const wins=Math.max(0,card.rankedWins|0);
    const balance=!CLB.readOnly&&typeof prismPoints==='function'?prismPoints():0;
    const blocked=!next?'MAX · 1/1 FINITE':wins<next.winGate?`Locked · ${wins}/${next.winGate} wins`:
      balance<next.cost?`Need ${next.cost-balance} more PP`:'';
    return {next,wins,blocked};
  }

  function playstyleHTML(card){
    const cls=typeof classifyPlayerStyle==='function'?classifyPlayerStyle(card):null;
    if(!cls)return '';
    const top=Object.entries(cls.affinities||{}).sort((a,b)=>b[1]-a[1]).slice(0,2);
    return `<div class="clb-play">
      ${CARD_RENDER.stylePill(cls,false)}
      <div class="clb-affinities">${top.map(([key,value])=>{
        const name=typeof RANKED_STYLES!=='undefined'&&RANKED_STYLES[key]?.name;
        return `<div><span>${esc(name||key)}</span> <b>· ${Number(value).toFixed(1)} aff</b></div>`;
      }).join('')}</div>
    </div>`;
  }

  function metaHTML(card,{next,wins}){
    const tier=tierOf(card),p=CARD_RENDER.parallelInfo(card,tier);
    const curOvr=ovrOf(card),gain=ovrGainOf(card);
    const nextOvr=next?ovrOf({...card,parallel:tier+1}):curOvr;
    const ovrStep=next&&nextOvr>curOvr?` · <strong>OVR ${curOvr} → ${nextOvr}</strong>`:'';
    const gate=next?.winGate?` · ${next.winGate}W gate (${wins}/${next.winGate} W)`:'';
    return `<div class="clb-meta">
      <div class="clb-kicker">${glyph('prism')}Tier ${String(tier).padStart(2,'0')}<span>${curOvr} OVR${gain>0?` (+${gain} PARALLEL)`:''} · +${p.first}/+${p.rest} CORE</span></div>
      <div class="clb-finish">${esc(p.tierName)} <span>· ${esc(p.serial)}</span></div>
      ${playstyleHTML(card)}
      ${next?`<div class="clb-next">Next: <strong>${esc(next.name)}</strong>${ovrStep} · ${next.cost} PP${gate}</div>`:''}
    </div>`;
  }

  const flipLabel=()=>CLB.flipped?'Show Front':'Flip Card';
  const salvageLabel=()=>`${CLB.confirmMelt?'Confirm ':''}Salvage (+${refundOf(CLB.card)} PP)`;
  function ownedActions(card,{next,blocked}){
    const slot=slotOf(card);
    const slotLabel=slot>=0?'Slotted · '+slots()[slot]:eligible(card)?'Slot in S5':'Legacy HOF';
    const curOvr=ovrOf(card),nextOvr=next?ovrOf({...card,parallel:tierOf(card)+1}):curOvr;
    const ovrTag=next&&nextOvr>curOvr?` · OVR ${curOvr} → ${nextOvr}`:'';
    return `<button type="button" class="clb-upgrade" onclick="lightboxUpgrade()"${blocked?' disabled':''}>
      ${blocked?(next?glyph('lock'):'')+blocked:glyph('upgrade')+`Upgrade Parallel${ovrTag} (${next.cost} PP)`}
    </button>
    <div class="clb-pair">
      <button type="button" class="clb-slot" onclick="lightboxSlot()">${esc(slotLabel)}</button>
      <button type="button" class="clb-salvage" data-armed="${CLB.confirmMelt}" onclick="lightboxSalvage()"${slot>=0?' disabled':''}>${slot>=0?'In Starting 5':salvageLabel()}</button>
    </div>
    <div class="clb-notice" role="status">${esc(CLB.notice)}</div>`;
  }

  function cardLightboxHTML(){
    if(!CLB)return '';
    const {card,readOnly,oppIdx,list,index,flipped}=CLB;
    const info=nextParallel(card);
    const hero=renderTradingCard(card,{id:'clb-hero-card',compact:false,flippable:true,showFlipBtn:false,
      showInspectBtn:false,inLightbox:true,flipped,readOnly,oppIdx});
    return `<div class="clb-ov" id="clbOverlay" role="dialog" aria-modal="true" aria-label="Collector Card View">
      <div class="clb-bd" aria-hidden="true" onclick="closeCardLightboxModal()"></div>
      <div class="clb-top">
        <button type="button" class="clb-close" aria-label="Close collector view" onclick="closeCardLightboxModal()">${glyph('close')}</button>
        <div class="clb-title">COLLECTOR VIEW ${CARD_RENDER.editionTag(card,true)}</div>
        ${list.length>1?`<div class="clb-nav">
          <button type="button" class="clb-nav-btn" aria-label="Previous card" onclick="lightboxStep(-1)">${glyph('prev')}</button>
          <span class="clb-count" aria-live="polite">${index+1} / ${list.length}</span>
          <button type="button" class="clb-nav-btn" aria-label="Next card" onclick="lightboxStep(1)">${glyph('next')}</button>
        </div>`:''}
      </div>
      <div class="clb-main">
        <div class="clb-stage">
          <div class="clb-card${tierOf(card)===9?' clb-card-slab':''}">${hero}</div>
        </div>
        <div class="clb-info">
          ${metaHTML(card,info)}
          <div class="clb-actions">
            <div class="clb-top-acts">
              <button type="button" class="clb-flip" aria-controls="clb-hero-card" aria-pressed="${flipped}" onclick="lightboxFlip()">${glyph('flip')}<span>${flipLabel()}</span></button>
              <button type="button" class="clb-share" onclick="shareTradingCard('${esc(card.id)}')">${glyph('share')}<span>Share Card</span></button>
            </div>
            ${readOnly?'<div class="clb-readonly">Opponent Scout Card · Read-Only</div>':ownedActions(card,info)}
          </div>
        </div>
      </div>
    </div>`;
  }

  function detachStage(){
    if(!stage)return;
    if(typeof FoilRenderer!=='undefined')FoilRenderer?.detachTilt?.(stage);
    stage=null;
  }

  // render() normally includes overlayHTML(). Standalone previews can mount on body.
  function redraw(){
    const previous=overlay();
    if(typeof render==='function')render();
    if(previous?.isConnected)previous.remove();
    if(!CLB||typeof document==='undefined')return;
    if(!overlay())document.body.insertAdjacentHTML('beforeend',cardLightboxHTML());
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(syncCardLightbox);
    else syncCardLightbox();
  }

  function openCardLightboxModal(cardOrId,opts={}){
    if(cardOrId==null)return;
    const snapshot=typeof cardOrId==='object'?cardOrId:null;
    const record=CARD_RENDER.lookup(snapshot?snapshot.id:cardOrId);
    // A fresh owned snapshot may have the same ID as a previously scouted copy.
    const rec=snapshot&&record?.card!==snapshot?null:record;
    const readOnly=!!(opts.readOnly||rec?.readOnly);
    const browse=!opts.list&&!readOnly;
    const needCollection=browse||(!snapshot&&!rec);
    const collection=needCollection&&typeof rankCardList==='function'?rankCardList():[];
    const card=snapshot||rec?.card||collection.find(c=>c&&c.id===cardOrId);
    if(!card)return;
    const list=(opts.list||(browse?collection:[])).filter(Boolean);
    const matches=c=>c===card||(card.id&&c?.id===card.id);
    let index=matches(list[opts.index])?Number(opts.index):list.findIndex(matches);
    if(index<0){list.unshift(card);index=0;}
    else list[index]=card;
    const previousFocus=CLB?.previousFocus||(typeof document!=='undefined'?document.activeElement:null);
    detachStage();
    CLB={card,readOnly,oppIdx:opts.oppIdx??rec?.oppIdx??null,list,index,flipped:!!opts.flipped,
      previousFocus,confirmMelt:false,notice:'',revealing:false};
    installStyles();
    redraw();
  }

  function closeCardLightboxModal(){
    if(!CLB)return;
    const {previousFocus}=CLB;
    detachStage();
    if(typeof document!=='undefined')document.removeEventListener('keydown',keydown,true);
    CLB=null;
    redraw();
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
    else if(previousFocus){
      // The game replaces the entire app subtree, including the original Inspect button.
      const origin=previousFocus.closest?.('.tc-card');
      const control=previousFocus.matches?.('[data-tc-inspect]')?'[data-tc-inspect]':'.tc-stage';
      if(origin)document.getElementById(origin.id)?.querySelector(control)?.focus({preventScroll:true});
    }
  }

  function keydown(event){
    const dialog=overlay();
    if(!CLB||CLB.revealing||!dialog||event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.key==='Tab'){
      const items=dialog.querySelectorAll('button:not(:disabled),[tabindex="0"]');
      const first=items[0],last=items[items.length-1];
      if(!dialog.contains(document.activeElement)||document.activeElement===(event.shiftKey?first:last)){
        event.preventDefault();
        (event.shiftKey?last:first)?.focus();
      }
      return;
    }
    if(!['Escape','ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    event.stopPropagation();
    if(event.key==='Escape')closeCardLightboxModal();
    else lightboxStep(event.key==='ArrowLeft'?-1:1);
  }

  function syncCardLightbox(){
    if(!CLB||CLB.revealing)return;
    const dialog=overlay(),hero=dialog?.querySelector('#clb-hero-card');
    const current=hero?.querySelector('.tc-stage');
    if(!current||current===stage)return;
    detachStage();
    stage=current;
    if(typeof FoilRenderer!=='undefined'&&!stage.querySelector('.fr-tilt-rig')){
      FoilRenderer?.attachTilt?.(stage,{tier:tierOf(CLB.card),maxDeg:9});
    }
    hero.addEventListener('tc-flip',e=>setFace(e.detail));
    document.addEventListener('keydown',keydown,true);
    if(!dialog.contains(document.activeElement)){
      const nav=dialog.querySelectorAll('.clb-nav-btn');
      (nav[CLB.navFocus]||dialog.querySelector('.clb-close')).focus({preventScroll:true});
    }
    CLB.navFocus=null;
  }

  function setFace(flipped){
    if(!CLB||CLB.flipped===flipped)return;
    CLB.flipped=flipped;
    const button=overlay()?.querySelector('.clb-flip');
    if(button){
      button.setAttribute('aria-pressed',String(flipped));
      button.querySelector('span').textContent=flipLabel();
    }
  }

  function lightboxFlip(){
    if(CLB&&!CLB.revealing)setFace(flipTradingCard('clb-hero-card'));
  }

  function lightboxStep(dir){
    if(!CLB||CLB.revealing||CLB.list.length<2||(dir!==-1&&dir!==1))return;
    const dialog=overlay();
    if(dialog)CLB.navFocus=Array.from(dialog.querySelectorAll('.clb-nav-btn')).indexOf(document.activeElement);
    detachStage();
    const n=CLB.list.length;
    CLB.index=(CLB.index+n+dir)%n;
    CLB.card=CLB.list[CLB.index];
    if(CLB.oppIdx!=null)CLB.oppIdx=CLB.index;
    CLB.flipped=CLB.confirmMelt=false;
    CLB.notice='';
    redraw();
  }

  function notice(text){
    CLB.notice=text;
    const el=overlay()?.querySelector('.clb-notice');
    if(el)el.textContent=text;
  }

  function triggerParallelReveal(oldCard,newCard,onDone){
    if(typeof FoilRenderer==='undefined'||!FoilRenderer?.playParallelReveal)return onDone?.();
    const opts={compact:false,flippable:false,showFlipBtn:false,showInspectBtn:false,inLightbox:true};
    const oldHtml=renderTradingCard(oldCard,opts),newHtml=renderTradingCard(newCard,opts);
    return FoilRenderer.playParallelReveal(null,oldHtml,newHtml,tierOf(newCard),onDone);
  }

  function lightboxUpgrade(){
    if(!editable())return;
    const {card}=CLB,oldSnap=JSON.parse(JSON.stringify(card));
    if(typeof rkVaultUpgrade==='function'){
      closeCardLightboxModal();
      return rkVaultUpgrade(card.id);
    }
    if(typeof rkUpgradeCardWithReveal==='function'){
      closeCardLightboxModal();
      return rkUpgradeCardWithReveal(card.id);
    }
    const {blocked}=nextParallel(card);
    if(blocked)return notice(blocked);
    // The press is presentation only. A skipped reveal must never affect the purchase.
    const res=upgradeCardParallel(card.id);
    if(!res.ok)return notice(res.error||'Could not upgrade card.');
    if(tierOf(res.card)>=3&&typeof rvTry==='function'&&!globalThis.__io&&!(typeof REPLAY!=='undefined'&&REPLAY))rvTry('parallel');
    const view=CLB;
    view.card=view.list[view.index]=res.card;
    view.flipped=view.confirmMelt=false;
    view.notice='';
    view.revealing=true;
    detachStage();
    if(slotOf(card)>=0&&typeof RANKED!=='undefined')RANKED.syncSquad?.();
    return triggerParallelReveal(oldSnap,res.card,()=>{
      if(CLB!==view)return;
      view.revealing=false;
      redraw();
      syncCardLightbox();
    });
  }

  function lightboxSlot(){
    if(!editable())return;
    const {card}=CLB,slot=slotOf(card);
    if(slot>=0)return notice(`Slotted · ${slots()[slot]} in your Starting 5`);
    if(!eligible(card))return notice('Legacy HOF card — playable in Exhibition & Collectible in Vault');
    const position=Math.max(0,slots().indexOf((card.peak||card).pos));
    closeCardLightboxModal();
    if(typeof UI==='function'&&UI().menu!=='ranked'){
      if(typeof enterMode==='function')enterMode('ranked',{sub:'squad'});
      else if(typeof openMenu==='function')openMenu('ranked');
    }
    if(typeof rkSetTab==='function')rkSetTab('squad');
    if(typeof rkOpenPicker==='function'){
      rkOpenPicker(position);
      if(typeof document!=='undefined')document.querySelector('.rk-picker')?.scrollIntoView?.({block:'start'});
    }else if(typeof rkSetSlot==='function')rkSetSlot(position,card.id);
  }

  function lightboxSalvage(){
    if(!editable())return;
    const {card}=CLB;
    if(slotOf(card)>=0)return notice('In Starting 5');
    if(!CLB.confirmMelt){
      CLB.confirmMelt=true;
      const button=overlay()?.querySelector('.clb-salvage');
      if(button){
        button.dataset.armed='true';
        button.textContent=salvageLabel();
      }
      return notice('Salvage permanently removes this card from your Vault.');
    }
    const res=typeof rkSalvageCard==='function'?rkSalvageCard(card.id):salvageRankCard(card.id);
    if(res?.ok===false)return notice(res.error||'Could not salvage card.');
    CARD_RENDER.forgetOwned(card.id);
    closeCardLightboxModal();
  }

  Object.assign(globalThis,{cardLightboxHTML,openCardLightboxModal,closeCardLightboxModal,
    lightboxFlip,lightboxStep,lightboxUpgrade,lightboxSlot,lightboxSalvage,triggerParallelReveal,syncCardLightbox});
})();
