// ---------- the equipment page ----------
function gearCard(){const g=gear(),n=gems();
  let canStore=false,showSpecial=false,specialPrice='$9.99';
  try{
    canStore=typeof storeOn==='function'&&storeOn();
    const hasStarter=typeof starterOwned==='function'&&starterOwned();
    showSpecial=canStore&&!hasStarter&&hallList().length>=1;
    if(showSpecial&&typeof Plat!=='undefined'&&typeof SHOP_STARTER!=='undefined'&&typeof Plat.price==='function'){
      specialPrice=Plat.price(SHOP_STARTER.sku,SHOP_STARTER.usd);
    }
  }catch{}
  return`<div class="card"><div class="sh">${icon('sparkle')} <span class="grow">Equipment</span><b class="gold">${n} gems</b></div><div class="sub">Gear is permanent: every future player wears it across Pro, Hall of Fame &amp; GOAT careers (not Daily Build or 5v5 Ranked cards). Earn gems at the end of every career.</div>
  ${GEAR.map(([k,l,ic,d,ks])=>{const lv=g[k]||0,c=GEAR_COST[lv];return`<div class="row" style="margin-top:12px;flex-wrap:nowrap"><span class="bub">${icon(ic)}</span><div class="grow"><b>${l}</b>${lv?` <span class="gold">${GEAR_LV[lv-1]}</span>`:''}<div class="sub">${d} · ${gearNames(ks.map(sname))} ${lv?`+${GEAR_BOOST[lv]}`:`+${GEAR_BOOST[1]}`} each${lv&&lv<3?` · next level +${GEAR_BOOST[lv+1]}`:''}</div></div>
    ${lv>=3?'<b class="gold">Maxed</b>':n<c&&canStore?`<button class="sm shortfall-btn" aria-label="Need ${c-n} more gems for ${l}" onclick="openMenu('gems')">Need ${c-n} more</button>`:`<button class="sm" aria-label="Buy ${l}" onclick="buyGear('${k}')" ${n<c?'disabled':''}>${c} gems</button>`}</div>`;}).join('')}
  ${showSpecial?`<button type="button" class="gear-special" onclick="openMenu('gems')"><span class="bub">${icon('gift')}</span><div class="grow"><div class="t">New Player Special · <span class="gold">${esc(specialPrice)}</span></div><small>150 Gems · 100 GTP · Remove Ads — one-time bundle</small></div><span class="chev">›</span></button>`:''}
  ${canStore?`<button class="ghost sm" style="margin-top:12px;width:100%" onclick="openMenu('gems')">${icon('gem')} Get more gems</button>`:''}</div>`;}
