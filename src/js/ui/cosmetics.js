// ---------- Prestige Wardrobe & Career Milestones UI ----------
// 100% milestone-only cosmetics (10 Frames, 10 Avatar Unlocks, 10 Titles) — zero Gem bypass.

function cosSetTab(t){
  UI().cosTab=t;
  render();scrollTo(0,0);
}

function cosProgressFor(id,m,ctx){
  const pct=(cur,tgt)=>({cur:Math.min(cur,tgt),tgt,pct:Math.min(100,Math.round(Math.min(cur,tgt)/Math.max(1,tgt)*100))});
  const signIns=ctx.totalSignIns,streak=ctx.bestSignStreak,arcDays=ctx.arcadeDays,wkGolds=ctx.weeklyGolds,hofLeg=ctx.hofLegacy;
  const map={
    hardwood:pct(m.careers,1),
    varsity:pct(m.proHofCareers,3),
    founder:hofLeg?pct(1,1):pct(m.hofCareers,25),
    court:pct(signIns,7),
    allstar:pct(m.hofAllStarsSingle,5),
    foil:pct(m.hofChampsSingle,1),
    dynasty:pct(m.hofChampsSingle,5),
    prism:pct(Math.min(m.rankedHumanSeries,10)+(m.rankedDiamond?1:0),11),
    obsidian:pct(Math.min(m.rankedLegendWeeks,2)+Math.min(m.hofGoats,1),3),
    crown:pct(Math.min(m.rankedGoatWeeks,1)+Math.min(m.hofGoats,3)+Math.min(wkGolds,3),7),
    recspecs:pct(m.collegeTourneys,1),
    patch:pct(m.proHofCareers,3),
    tape:pct(arcDays,10),
    captain:pct(m.hofCaptain5?1:0,1),
    pendant:pct(m.hofChampsSingle,1),
    goldband:pct(m.hofScoring?1:0,1),
    visor:pct(m.hofDpoy?1:0,1),
    iced:pct(m.hofFmvps,3),
    aura:pct(Math.min(m.hofFmvps,5)+(m.rankedDiamond?1:0),6),
    immortal:pct(Math.min(m.hofGoats,5)+Math.min(signIns,90),95),
    rook:pct(m.careers,1),
    gym:pct(streak,7),
    sixth:pct(m.proHofSixMoy?1:0,1),
    floor:pct(m.floor10Apg?1:0,1),
    paint_owner:pct(m.hofDpoySingle,3),
    clutch:pct(m.hofGwSingle,5),
    underdog:pct(m.cinderellaMop,1),
    champ:pct(m.rankedHumanWins,50),
    untouchable:pct(m.rankedBestWinStreak,10),
    immortal_title:pct(Math.min(m.rankedGoatWeeks,3)+Math.min(wkGolds,5),8)
  };
  return map[id]||pct(0,1);
}

function cosTierCls(tier){
  const t=String(tier||'Common').toLowerCase();
  if(t==='mythic'||t==='legendary')return'gold';
  return'';
}

function cosDoEquip(cat,id,on){
  if(typeof cosEquip==='function'){cosEquip(cat,id,on);return;}
  if(typeof equipCosmetic==='function')equipCosmetic(cat,id,on);
  if(typeof LB!=='undefined'&&typeof LB.syncCosmetics==='function')LB.syncCosmetics();
  render();
}

function cosPreviewHTML(item,look){
  if(item.cat==='frame'){
    if(typeof framedAvatar==='function')return framedAvatar(look,24,58,{frameId:item.id,bg:1,compact:true});
    return avatar(look,24,58,1);
  }
  if(item.cat==='avatar'){
    if(typeof framedAvatar==='function')return framedAvatar(look,24,58,{cosmetics:[item.id],bg:1,compact:true});
    return avatar(look,24,58,1);
  }
  if(typeof prestigeTitleHTML==='function')return`<div style="min-width:96px;text-align:center">${prestigeTitleHTML(item.id)}</div>`;
  return`<span class="pill gold">${esc(item.name)}</span>`;
}

function cosmeticsHTML(){
  const ev=!globalThis.__io&&typeof evaluateCosmetics==='function'?evaluateCosmetics():null;
  const have=(ev&&ev.have)||(typeof cosmeticHave==='function'?cosmeticHave():{});
  const loadout=typeof cosmeticLoadout==='function'?cosmeticLoadout():{frame:null,title:null,avatar:[]};
  const m=(ev&&ev.milestones)||(typeof milestoneProgress==='function'?milestoneProgress():{});
  const st=typeof streakInfo==='function'?streakInfo():{totalDays:0,bestStreak:0,streak:0};
  const arc=typeof arcadeStatus==='function'?arcadeStatus():{daysPlayed:0};
  const tr=typeof trophyCase==='function'?trophyCase():[];
  const ctx={
    totalSignIns:st.totalDays||0,
    bestSignStreak:Math.max(st.bestStreak||0,st.streak||0),
    arcadeDays:Math.max(m.arcadeDays||0,arc.daysPlayed||0),
    weeklyGolds:Math.max(m.weeklyGolds||0,tr.filter(x=>x&&(x.medal==='gold'||x.medal==='champion')).length),
    hofLegacy:typeof hasLegacyHofEntry==='function'&&hasLegacyHofEntry()
  };

  const tab=UI().cosTab||'frame';
  const look=S&&S.look?teamLook(S.look):{skin:4,hair:1,hc:0,fh:0,face:0,head:0,arms:0,jew:0,guard:0,jer:0,trim:0,js:0,num:23};
  const dispName=(typeof LB!=='undefined'&&LB.state&&LB.state.profile&&LB.state.profile.display_name)||(S&&S.name)||'Your GOAT';

  const countCat=cat=>COSMETICS.filter(c=>c.cat===cat&&have[c.id]).length;
  const totalGot=COSMETICS.filter(c=>have[c.id]).length;
  const items=COSMETICS.filter(c=>c.cat===tab);

  const heroAv=typeof framedAvatar==='function'
    ?framedAvatar(look,S&&S.age?S.age:24,92,{frameId:loadout.frame,cosmetics:loadout.avatar,bg:1})
    :avatar(look,S&&S.age?S.age:24,92,1);

  const heroCard=`<div class="card wd-hero">
    <div class="row" style="align-items:center;gap:16px;flex-wrap:nowrap">
      <div style="flex:none">${heroAv}</div>
      <div class="grow">
        <div class="pill gold" style="margin:0 0 6px;font-size:.72rem">👑 100% Milestone-Only · Earned by skill — never sold</div>
        <div style="font-weight:900;font-size:1.2rem">${esc(dispName)}</div>
        <div style="margin-top:4px">${loadout.title&&typeof prestigeTitleHTML==='function'?prestigeTitleHTML(loadout.title):'<span class="muted" style="font-size:.82rem">No Prestige Title equipped</span>'}</div>
        <div class="sub" style="margin-top:6px">Unlocked <b>${totalGot}/${COSMETICS.length}</b> · Equipped: <b>${loadout.frame?COSMETIC_BY_ID[loadout.frame].name:'Default Frame'}</b>${loadout.avatar.length?` · ${loadout.avatar.length} Gear`:''}</div>
      </div>
    </div>
  </div>`;

  const catTabs=[
    ['frame',`Frames (${countCat('frame')}/10)`],
    ['avatar',`Avatar Gear (${countCat('avatar')}/10)`],
    ['title',`Titles (${countCat('title')}/10)`]
  ];

  const hasEquippedInTab=tab==='avatar'?loadout.avatar.length>0:!!loadout[tab];

  const listHTML=`<div class="wd-grid" style="display:grid;grid-template-columns:1fr;gap:10px">
    ${items.map(item=>{
      const unlocked=!!have[item.id];
      const equipped=item.cat==='avatar'?loadout.avatar.includes(item.id):loadout[item.cat]===item.id;
      const prog=cosProgressFor(item.id,m,ctx);
      const nextId=item.cat==='avatar'?item.id:(equipped?'':item.id);
      const nextOn=item.cat==='avatar'?!equipped:!equipped;
      return`<div class="card wd-item ${unlocked?'got':'locked'} ${equipped?'eq':''}" style="margin:0;border-color:${equipped?'rgba(255,200,74,.55)':unlocked?'var(--line2)':'var(--line)'}">
        <div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap">
          <div class="wd-prev" style="flex:none;opacity:${unlocked?1:.6}">${cosPreviewHTML(item,look)}</div>
          <div class="grow" style="min-width:0">
            <div class="row" style="gap:6px;align-items:center">
              <b style="font-size:.96rem">${esc(item.name)}</b>
              <span class="pill ${cosTierCls(item.tier)}" style="margin:0;font-size:.68rem">${esc(item.tier)}</span>
              ${equipped?'<span class="pill gold" style="margin:0;font-size:.68rem">Equipped</span>':''}
            </div>
            <div class="sub" style="margin-top:3px;font-size:.8rem">${esc(item.req)}</div>
            ${!unlocked?`<div class="row" style="gap:8px;margin-top:6px;flex-wrap:nowrap;align-items:center">
              <div class="bar grow"><i style="width:${prog.pct}%"></i></div>
              <small class="muted" style="white-space:nowrap">${prog.cur}/${prog.tgt}</small>
            </div>`:''}
          </div>
          <div style="flex:none">
            ${unlocked
              ?`<button class="${equipped?'ghost':''} sm" onclick="cosDoEquip('${item.cat}','${esc(nextId)}',${nextOn})">${equipped?'Unequip':'Equip'}</button>`
              :`<span class="pill" style="margin:0">🔒 Locked</span>`}
          </div>
        </div>
      </div>`;
    }).join('')}
  </div>`;

  const milestonesCard=`<div class="card wd-milestones" style="margin-top:12px">
    <div class="sh">📊 <span class="grow">Career Milestones</span><b>${totalGot}/${COSMETICS.length} unlocked</b></div>
    <div class="pgrid">
      <div><small>Careers</small><b>${m.careers||0}</b></div>
      <div><small>HOF / GOAT</small><b>${m.hofCareers||0}${m.goatCareers?` (${m.goatCareers}🐐)`:''}</b></div>
      <div><small>HOF GOATs</small><b>${m.hofGoats||0}</b></div>
      <div><small>Ranked Series</small><b>${m.rankedHumanSeries||0}</b></div>
      <div><small>Ranked Wins</small><b>${m.rankedHumanWins||0}</b></div>
      <div><small>Best Streak</small><b>${m.rankedBestWinStreak||0}W</b></div>
      <div><small>Sign-In Days</small><b>${ctx.totalSignIns}</b></div>
      <div><small>Arcade Days</small><b>${ctx.arcadeDays}</b></div>
      <div><small>Weekly Golds</small><b>${ctx.weeklyGolds}</b></div>
    </div>
  </div>`;

  return`${heroCard}
  <div class="seg wd-tabs" style="margin:10px 0 8px">${catTabs.map(([k,l])=>`<button class="${tab===k?'on':''}" onclick="cosSetTab('${k}')">${l}</button>`).join('')}</div>
  ${hasEquippedInTab?`<div class="row" style="justify-content:flex-end;margin-bottom:6px"><button class="ghost sm" onclick="cosDoEquip('${tab}','',false)">Clear ${tab==='avatar'?'Avatar Gear':tab==='frame'?'Frame':'Title'}</button></div>`:''}
  ${listHTML}
  ${milestonesCard}`;
}
