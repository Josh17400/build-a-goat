// ---------- what the buttons do: run the rule, then redraw ----------
// The rules (career/, economy/, creator/, save/ ...) change the game and never draw. Each handler here is
// the name a button calls, and the name a saved run's action log replays, so these names are part of the
// save format: never rename one. A handler runs its rule and redraws only when the rule did something.
function chooseSchool(i){enroll(i);render();}
function declare(){enterDraft();render();}
function startNBA(){turnPro();UI().spMsg=null;render();scrollTo(0,0);}
function returnSchool(){stayInSchool();render();}
function toggleDaily(){flipDaily();render();}
function buyPerk(k,d){if(setPerk(k,d))render();}
function setDiff(d){if(chooseDiff(d))render();}
function buyGear(k){if(upgradeGear(k))render();}
function spinEra(){if(rollEra())render();}
function applyArch(i){fillArch(i);render();}
function randomBuild(){fillRandom();render();}
function buildMyOwn(){if(!resetBuildSkills())return;const u=UI();u.skillsPicked=1;u.open=null;u.spMsg=null;u.maxArm=null;render();}
function resumeRun(){const ok=loadRun();render();if(ok)scrollTo(0,0);return ok;}
// leaving the recap for a new player: the finished career's saved copy is no longer needed
function buildAnother(){if(canSave())clearRun();R=Math.random;S=newPlayer();render();scrollTo(0,0);}
function quitRun(){leaveRun();render();scrollTo(0,0);}
function abandonRun(){dropRun();render();scrollTo(0,0);}
// interactive March Madness & NABL Playoffs actions (logged for deterministic save replay)
function mmPlay(){if(mmPlayOne()){render();scrollTo(0,0);}}
function mmSkip(){if(mmSkipAll()){mmFinalize();UI().mmTab=null;startSeq();render();scrollTo(0,0);}}
function mmDone(){if(mmFinalize()){UI().mmTab=null;startSeq();render();scrollTo(0,0);}}
function poPlay(){if(poPlayOne(false)){render();scrollTo(0,0);}}
function poSimSeries(){if(poSimCurSeries()){render();scrollTo(0,0);}}
function poNext(){if(poAdvanceRound()){render();scrollTo(0,0);}}
function poSkip(){if(poSkipAll()){startSeq();render();scrollTo(0,0);}}
function poDone(){if(poFinalize()){startSeq();render();scrollTo(0,0);}}
// college transfer portal actions (logged for deterministic save replay)
function openPortal(){if(enterPortal()){render();scrollTo(0,0);}}
function pickTransfer(i){if(transferTo(i)){render();scrollTo(0,0);}}
function cancelPortal(){if(leavePortal()){render();scrollTo(0,0);}}
// Phase 2 dual-choice bonus & daily streak actions (bonusEraSpin, resolveClinic, secretWorkout, portalRefresh are LOGGED)
function bonusEraSpin(){if(bonusRollEra())render();}
function resolveClinic(useClinic){if(applyClinicDecision(!!useClinic)){startSeq();render();scrollTo(0,0);}}
function secretWorkout(){if(applySecretWorkout()){UI().spMsg=null;render();}}
function portalRefresh(){if(applyPortalRefresh())render();}
function claimDaily(){const r=claimDailyChest();if(!r||!r.ok)return;const p=[];if(r.gems)p.push(`+${r.gems} gem${r.gems===1?'':'s'}`);if(r.gtp)p.push(`+${r.gtp} GTP`);if(r.tokens)p.push(`+${r.tokens} GOAT Token`);if(r.overflowGems)p.push(`+${r.overflowGems} gems (Token cap)`);UI().dailyMsg=`Claimed Day ${r.cycleDay||1} Chest: ${p.join(' · ')}${r.usedGrace?' (Grace Shield used)':''}`;render();}
function doubleDailyBonus(){const r=applyDoubleDaily();if(!r||!r.ok)return;const p=[];if(r.gems)p.push(`+${r.gems} gem${r.gems===1?'':'s'}`);if(r.gtp)p.push(`+${r.gtp} GTP`);UI().dailyMsg=`Doubled Day ${r.cycleDay||1} Chest: ${p.join(' · ')}`;render();}
// Phase 4 Ranked Starting 5, Weekly Challenge, Prestige Wardrobe & Recap Recommender actions
function rkSetSlot(slotIdx,cardId){
  const si=clamp(slotIdx|0,0,4);
  const st=typeof RANKED!=='undefined'?RANKED.state:null;
  if(st){st.err='';st.notice='';}
  const sq=rankedSquad();
  if(sq.ids.length===5){
    if(!cardId){if(st)st.slotPickIdx=null;render();return{ok:false};}
    const ids=sq.ids.slice();
    const other=ids.indexOf(cardId);
    if(other>=0&&other!==si){const tmp=ids[si];ids[si]=ids[other];ids[other]=tmp;}
    else ids[si]=cardId;
    const r=saveRankedSquad(ids);
    if(st){
      st.draftIds=null;
      st.slotPickIdx=null;
      if(r.ok){st.notice=`Updated ${RANKED_SLOTS[si]} slot.`;if(typeof SND!=='undefined')SND.play('good');RANKED.syncSquad();}
      else st.err=r.error||'Could not update Starting 5.';
    }
    render();
    return r;
  }
  const eligList=typeof eligibleGoatCards==='function'?eligibleGoatCards():rankCardList();
  const owned=new Set(eligList.map(c=>c&&c.id).filter(Boolean));
  const draft=(st&&Array.isArray(st.draftIds)&&st.draftIds.length===5)?st.draftIds.slice():[0,1,2,3,4].map(i=>sq.ids[i]||null);
  for(let i=0;i<5;i++)if(draft[i]&&!owned.has(draft[i]))draft[i]=null;
  if(cardId&&owned.has(cardId)){
    const other=draft.indexOf(cardId);
    if(other>=0&&other!==si)draft[other]=draft[si]||null;
    draft[si]=cardId;
  }else if(!cardId){
    draft[si]=null;
  }
  if(st){st.draftIds=draft;st.slotPickIdx=null;}
  if(draft.every(Boolean)){
    const r=saveRankedSquad(draft);
    if(st){
      if(r.ok){st.draftIds=null;st.notice='Starting 5 locked in!';if(typeof SND!=='undefined')SND.play('level');RANKED.syncSquad();}
      else st.err=r.error||'Could not save Starting 5.';
    }
    render();
    return r;
  }
  render();
  return{ok:true,draft};
}
function rkAutoFit(){
  const st=typeof RANKED!=='undefined'?RANKED.state:null;
  if(st){st.err='';st.notice='';}
  let cards=rankedSquadCards();
  if(cards.length!==5){
    const src=typeof eligibleGoatCards==='function'?eligibleGoatCards():rankCardList();
    const all=src.slice().sort((a,b)=>((cardPeak(b)&&cardPeak(b).ovrDisplay)||0)-((cardPeak(a)&&cardPeak(a).ovrDisplay)||0));
    if(all.length<5){
      if(st)st.err=`Retire at least 5 GOAT-difficulty careers to Auto-Fit a Starting 5 (${all.length}/5).`;
      render();
      return{ok:false,error:st?st.err:'Need 5 GOAT cards'};
    }
    cards=all.slice(0,5);
  }
  const fit=autoFitSquad(cards);
  const r=saveRankedSquad(fit.cards.map(c=>c.id));
  if(st){
    st.draftIds=null;st.slotPickIdx=null;
    if(r.ok){st.notice='Starting 5 Auto-Fit applied for optimal positional chemistry!';if(typeof SND!=='undefined')SND.play('good');RANKED.syncSquad();}
    else st.err=r.error||'Auto-Fit failed.';
  }
  render();
  return r;
}
function rkUpgradeCard(cardId){
  const st=typeof RANKED!=='undefined'?RANKED.state:null;
  if(st){st.err='';st.notice='';}
  const r=upgradeCardParallel(cardId);
  if(st){
    if(r.ok){
      st.notice=`Upgraded ${r.card.name} to ${r.tier.name} (-${r.spent} PP)!`;
      if(typeof SND!=='undefined')SND.play('level');
      if(rankedSquad().ids.includes(cardId))RANKED.syncSquad();
    }else{
      st.err=r.error||'Could not upgrade card.';
    }
  }
  render();
  return r;
}
function rkSalvageCard(cardId){
  const st=typeof RANKED!=='undefined'?RANKED.state:null;
  if(st){st.err='';st.notice='';}
  const r=salvageRankCard(cardId);
  if(st){
    if(r.ok){
      st.notice=`Salvaged card for +${r.refund} PP (Balance: ${r.balance} PP).`;
      if(st.inspectCardId===cardId)st.inspectCardId=null;
      if(typeof SND!=='undefined')SND.play('coin');
    }else{
      st.err=r.error||'Could not salvage card.';
    }
  }
  render();
  return r;
}
function rkPressGems(tierIdx){
  const st=typeof RANKED!=='undefined'?RANKED.state:null;
  if(st){st.err='';st.pressMsg='';}
  const r=convertGemsToPrism(tierIdx);
  if(st){
    if(r.ok){
      st.pressMsg=`Pressed ${r.gemsSpent} Gems → +${r.ppGranted} PP (${r.remaining} PP weekly cap left).`;
      if(typeof SND!=='undefined')SND.play('coin');
    }else{
      st.err=r.error||'Could not press Gems into Prism Points.';
    }
  }
  render();
  return r;
}
function rkScoutOpp(isExh){
  if(typeof RANKED==='undefined')return Promise.resolve(null);
  return RANKED.findOpponent(!!isExh);
}
function rkPlaySeries(mode,revengeRow){
  if(typeof RANKED==='undefined')return Promise.resolve({ok:false});
  return RANKED.startSeries(mode||'rated',revengeRow);
}
function rkStepGame(){
  if(typeof RANKED==='undefined')return;
  const st=RANKED.state,box=st.matchBox;
  if(!box||!Array.isArray(box.games)||!box.games.length)return;
  const last=box.games.length-1;
  if(st.gameIdx<last)st.gameIdx++;
  if(st.gameIdx>=last){
    st.revealAll=true;
    if(typeof SND!=='undefined')SND.play(st.activeMatch&&st.activeMatch.won?'fanfare':'buzzer');
  }else if(typeof SND!=='undefined'){
    SND.play('swish');
  }
  render();
}
function rkSkipSeries(){
  if(typeof SimCast!=='undefined'&&typeof SimCast.simSeries==='function'){SimCast.simSeries();return;}
  if(typeof RANKED==='undefined')return;
  const st=RANKED.state,box=st.matchBox;
  if(!box||!Array.isArray(box.games)||!box.games.length)return;
  st.gameIdx=box.games.length-1;
  const lastGm=box.games[st.gameIdx];
  if(lastGm&&Array.isArray(lastGm.simEvents)&&lastGm.simEvents.length)st.eventIdx=lastGm.simEvents.length-1;
  st.revealAll=true;
  st.simTab='series';
  if(typeof SND!=='undefined')SND.play(st.activeMatch&&st.activeMatch.won?'fanfare':'buzzer');
  render();
}
function rkBuyRankedTicket(){
  const info=typeof rankedEnergyInfo==='function'?rankedEnergyInfo():null;
  if(!info||!info.canGrantBonus){
    if(typeof RANKED!=='undefined'){
      RANKED.state.err=info&&info.weekLeft<=0?'Weekly 35-series Ranked cap reached.':'Daily bonus ticket already claimed.';
      render();
    }
    return false;
  }
  if(typeof openBonusSheet==='function'){
    openBonusSheet('ranked_ticket');
    return true;
  }
  return false;
}
function wkStartChallenge(practice){
  const r=startWeeklyBuild(!!practice);
  if(!r||!r.ok){
    if(typeof WEEKLY!=='undefined')WEEKLY.state.err='All 3 scored attempts used this week. Try Unlimited Practice!';
    render();
    return r;
  }
  if(typeof stopArcadeGame==='function')stopArcadeGame();
  const u=UI();u.menu=null;u.tab='setup';u.open=null;u.spMsg=null;
  render();
  scrollTo(0,0);
  return r;
}
function wkOpenHub(tab){
  if(typeof openMenu==='function')openMenu('weekly');
  if(typeof WEEKLY!=='undefined')WEEKLY.open(tab||'play');
}
function cosEquip(cat,id,on){
  const r=equipCosmetic(cat,id,on);
  if(r&&r.ok){
    if(typeof LB!=='undefined'&&typeof LB.syncCosmetics==='function')LB.syncCosmetics();
    if(typeof SND!=='undefined')SND.play('good');
  }
  render();
  return r;
}
function startRecommendedBuild(archIdx,height){
  // Never silently wipe an unfinished saved career; only clear a finished career recap.
  const activeRun=typeof liveRun==='function'&&liveRun();
  if(!activeRun&&canSave())clearRun();
  R=Math.random;
  S=newPlayer();
  S.diff='goat';
  Store.set('bag_diff','goat');
  S.perks={};
  S.spins=1;
  const a=typeof ARCH!=='undefined'&&ARCH[archIdx]?ARCH[archIdx]:null;
  if(height!=null)S.height=clamp(Math.round(+height),H_MIN,H_MAX);
  else if(a)S.height=clamp(a[2],H_MIN,H_MAX);
  if(a&&a[3])S.frame=a[3];
  trimToBudget();
  if(a)fillArch(archIdx);
  if(typeof stopArcadeGame==='function')stopArcadeGame();
  const u=UI();u.menu=null;u.tab='setup';u.open=null;u.spMsg=null;
  if(typeof enterMode==='function')enterMode('career');
  else{render();scrollTo(0,0);}
}
// v1.2.0 Wave 2 Navigation, Collector Lightbox, Parallel Reveal & Sandbox Progress actions
function navHome(){
  if(typeof goHome==='function'){goHome();return;}
  if(typeof openMenu==='function')openMenu(null);
}
function navMode(mode,sub){
  if(typeof enterMode==='function'){
    enterMode(mode,sub?{sub}:undefined);
  }else if(typeof openMenu==='function'){
    openMenu(mode);
  }
  if(mode==='ranked'&&sub&&typeof RANKED!=='undefined'){
    RANKED.state.tab=sub;
    if(typeof RANKED.refresh==='function')RANKED.refresh();
  }else if(mode==='weekly'&&sub&&typeof WEEKLY!=='undefined'){
    WEEKLY.state.tab=sub;
    if(typeof WEEKLY.refresh==='function')WEEKLY.refresh();
  }
}
function openCardLightbox(cardId,oppIdx){
  let card=null,readOnly=false;
  const st=typeof RANKED!=='undefined'?RANKED.state:null;
  if(oppIdx!=null&&st&&st.opponent&&Array.isArray(st.opponent.squad)){
    card=st.opponent.squad[oppIdx|0]||null;
    readOnly=true;
  }
  if(!card&&cardId&&typeof rankCardList==='function'){
    card=rankCardList().find(c=>c&&c.id===cardId)||null;
    readOnly=false;
  }
  if(!card&&cardId&&st){
    const oppList=(st.opponent&&Array.isArray(st.opponent.squad)?st.opponent.squad:[])
      .concat(st.activeMatch&&Array.isArray(st.activeMatch.oppSquad)?st.activeMatch.oppSquad:[]);
    card=oppList.find(c=>c&&c.id===cardId)||null;
    if(card)readOnly=true;
    if(!card&&st.activeMatch&&Array.isArray(st.activeMatch.mySquad)){
      card=st.activeMatch.mySquad.find(c=>c&&c.id===cardId)||null;
    }
  }
  if(!card)return false;
  if(typeof openCardLightboxModal==='function'){
    openCardLightboxModal(card,{readOnly});
    return true;
  }
  if(st){st.inspectCardId=card.id;render();return true;}
  return false;
}
function closeCardLightbox(){
  if(typeof closeCardLightboxModal==='function'){closeCardLightboxModal();return true;}
  if(typeof RANKED!=='undefined'&&RANKED.state){RANKED.state.inspectCardId=null;render();return true;}
  return false;
}
function rkUpgradeCardWithReveal(cardId){
  const list=typeof rankCardList==='function'?rankCardList():[];
  const existing=list.find(c=>c&&c.id===cardId);
  const oldCard=existing?JSON.parse(JSON.stringify(existing)):null;
  const oldHtml=oldCard&&typeof renderTradingCard==='function'
    ?renderTradingCard(oldCard,{compact:false,flippable:false})
    :'';
  // Commit transaction BEFORE playing any visual reveal (skip/crash cannot double-spend)
  const r=rkUpgradeCard(cardId);
  if(!r||!r.ok)return r;
  const newCard=r.card;
  if(typeof triggerParallelReveal==='function'&&oldCard&&newCard){
    triggerParallelReveal(oldCard,newCard);
  }else if(typeof FoilRenderer!=='undefined'&&typeof FoilRenderer.playParallelReveal==='function'&&oldHtml&&newCard){
    const newHtml=typeof renderTradingCard==='function'?renderTradingCard(newCard,{compact:false,flippable:false}):'';
    if(newHtml)FoilRenderer.playParallelReveal(null,oldHtml,newHtml,r.tier?r.tier.tier:newCard.parallel,()=>render());
  }
  return r;
}
function tfSetGoatProgress(n){
  if(typeof seedTestFlightGoatProgress==='function')return seedTestFlightGoatProgress(n);
  return{ok:false};
}
