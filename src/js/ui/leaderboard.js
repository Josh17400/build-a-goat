// ---------- leaderboards UI: Global, Find Friends, Private Friend Leagues ----------
function lbDiffLabel(d){return d==='goat'?'GOAT':d==='hof'?'Hall of Fame':'Pro';}
function lbOpen(tab,d){if(typeof enterMode==='function'&&typeof isHeadlessApp==='function'&&!isHeadlessApp()){enterMode('lb',{sub:tab||'global',diff:d});return;}openMenu('lb');if(typeof LB!=='undefined')LB.open(tab||'global',d);}
function lbSetTab(t){if(typeof LB==='undefined')return;LB.state.tab=t;if(t!=='private')LB.state.activeBoard=null;LB.state.err='';LB.state.notice='';LB.refresh();}
function lbSetDiff(d){if(typeof LB==='undefined')return;LB.state.diff=d;LB.refresh();}
function lbDoSearch(){const el=document.getElementById('lbSearchIn');if(el&&typeof LB!=='undefined')LB.searchPlayers(el.value);}
function lbDoCreate(){const el=document.getElementById('lbNewBoard');if(el&&typeof LB!=='undefined'){const v=el.value;el.value='';LB.createBoard(v);}}
function lbDoJoin(){const el=document.getElementById('lbJoinCode');if(el&&typeof LB!=='undefined'){const v=el.value;el.value='';LB.joinBoard(v);}}
function lbSaveName(){const el=document.getElementById('lbNameIn');if(el&&typeof LB!=='undefined')LB.setWebName(el.value);}

function lbAvatar(look,row,mine){
  const L=look&&typeof look==='object'?look:{skin:4,hair:1,hc:0,fh:0,face:0,head:0,arms:0,jew:0,guard:0,jer:0,trim:0,js:0,num:23};
  const lo=mine&&typeof cosmeticLoadout==='function'?cosmeticLoadout():null;
  const fr=(row&&row.equipped_frame)||(lo&&lo.frame)||null;
  const av=(row&&Array.isArray(row.equipped_cosmetics)&&row.equipped_cosmetics.length?row.equipped_cosmetics:null)||(lo&&lo.avatar)||[];
  const inner=typeof framedAvatar==='function'&&(fr||av.length)?framedAvatar(L,24,44,{frameId:fr,cosmetics:av,bg:1,compact:true}):avatar(L,24,44,1);
  return`<div class="lbav">${inner}</div>`;
}

function lbRowHTML(r,meId,opts){
  opts=opts||{};
  const mine=meId&&r.player_id===meId;
  const rkCls=r.rank===1?'r1':r.rank===2?'r2':r.rank===3?'r3':'';
  const hasScore=r.goat_score!=null;
  const lo=mine&&typeof cosmeticLoadout==='function'?cosmeticLoadout():null;
  const titleId=r.equipped_title||(lo&&lo.title)||null;
  const titleHtml=titleId&&typeof prestigeTitleHTML==='function'?`<div style="margin:2px 0">${prestigeTitleHTML(titleId)}</div>`:'';
  const stats=hasScore
    ?`<div class="hstats" style="margin-top:4px">${r.rings?`<span>🏆 <b>${r.rings}</b></span>`:''}${r.mvps?`<span>👑 <b>${r.mvps}</b></span>`:''}<span><b>${f1(Number(r.ppg||0))}</b> PPG</span>${r.peak_ovr?`<span>Peak <b>${r.peak_ovr}</b></span>`:''}</div>`
    :`<div class="sub" style="margin-top:2px;font-size:.78rem">No ${lbDiffLabel(LB.state.diff)} run posted yet</div>`;
  const subLine=hasScore
    ?`<div class="hrole">${esc(r.build_name||'Prospect')}${r.archetype?' · '+esc(r.archetype):''}${r.tier?' · <span class="gold">'+esc(r.tier)+'</span>':''}</div>`
    :'';
  const rmBtn=opts.canRemove&&!mine?`<button class="ghost sm" style="min-width:34px;padding:4px 8px;font-size:.75rem" aria-label="Remove ${esc(r.display_name)}" onclick="LB.removeFriend('${esc(r.player_id)}')">✕</button>`:'';
  return`<div class="lbrow ${mine?'mine':''}">
    <div class="lbrank ${rkCls}">${hasScore?'#'+r.rank:'—'}</div>
    ${lbAvatar(r.avatar_look,r,mine)}
    <div class="grow" style="min-width:0">
      <div class="hname"><b>${esc(r.display_name||'Player')}${mine?' <span class="gold">(you)</span>':''}</b>${r.friend_code?`<span class="lbtag">${esc(r.friend_code)}</span>`:''}</div>
      ${titleHtml}${subLine}${stats}
    </div>
    <div class="lbscore">${hasScore?`<b>${r.goat_score}</b><small>GOAT</small>`:'<small class="muted">—</small>'}${rmBtn}</div>
  </div>`;
}

function lbProfileCard(){
  const st=LB.state,p=st.profile,gc=Plat.gcOn();
  const badge=p&&p.source==='gamecenter'
    ?`<span class="pill gold">🎮 Apple Game Center</span>`
    :LB.isMock()?`<span class="pill">🧪 Preview Mode (?dev=1)</span>`:`<span class="pill">🌐 Web Profile</span>`;
  const lo=typeof cosmeticLoadout==='function'?cosmeticLoadout():{frame:null,title:null,avatar:[]};
  const myAv=typeof framedAvatar==='function'&&S&&S.look?framedAvatar(teamLook(S.look),24,52,{frameId:lo.frame,cosmetics:lo.avatar,bg:1,compact:true}):'';
  return`<div class="card">
    <div class="sh">${icon('user')} <span class="grow">Your Profile</span>${badge}</div>
    <div class="row" style="align-items:center;gap:10px;flex-wrap:nowrap">
      ${myAv?`<div style="flex:none">${myAv}</div>`:''}
      <div class="grow">
        ${p&&p.source==='gamecenter'
          ?`<div style="font-weight:800;font-size:1.1rem">${esc(p.display_name)}</div>${lo.title&&typeof prestigeTitleHTML==='function'?`<div style="margin:3px 0">${prestigeTitleHTML(lo.title)}</div>`:''}<div class="sub">Signed in via Apple Game Center. Your Pro and Hall of Fame careers submit automatically.</div>`
          :`<div class="row" style="gap:6px;flex-wrap:nowrap"><input id="lbNameIn" type="text" maxlength="24" value="${esc(p?p.display_name:'GOAT Player')}" placeholder="Your display name" style="padding:8px 10px;font-size:.92rem"><button class="ghost sm" onclick="lbSaveName()">Save</button></div>${lo.title&&typeof prestigeTitleHTML==='function'?`<div style="margin-top:4px">${prestigeTitleHTML(lo.title)}</div>`:''}<div class="sub" style="margin-top:4px">${gc?'Sign in to Game Center in iOS Settings to use your Apple profile.':'On iOS, your Apple Game Center profile connects automatically.'}</div>`}
      </div>
    </div>
    ${p&&p.friend_code?`<div class="lbcodebar">
      <div><small class="muted" style="display:block;font-size:.7rem;text-transform:uppercase;letter-spacing:.08em">Your Friend Code</small><b class="lbcode">${esc(p.friend_code)}</b></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap">
        <button class="ghost sm" onclick="openMenu('cosmetics')">👑 Wardrobe</button>
        <button class="ghost sm" onclick="LB.copyText('${esc(p.friend_code)}','Friend code copied')">Copy code</button>
      </div>
    </div>`:''}
    ${gc&&st.diff!=='goat'?`<button class="ghost wide" style="margin-top:10px" onclick="Plat.gcShow('${st.diff}')">🏆 Open Apple Game Center Leaderboard</button>`:''}
  </div>`;
}

function lbSetupNotice(){
  return`<div class="card">
    <div class="sh">${icon('globe')} <span class="grow">Online Leaderboards Not Connected Yet</span></div>
    <div class="sub">Apple Game Center handles native iOS global rankings once leaderboards are added in App Store Connect. To enable in-app Global, Find Friends, and Private Leagues, add your Supabase URL and anon key to <b>PLAT_IDS</b> (see <code>supabase/README.md</code>).</div>
    <div class="note">Tip: open the game with <b>?dev=1</b> in a browser to preview Global, Friends, and Private Leagues right now.</div>
  </div>`;
}

function lbGlobalTab(){
  const st=LB.state,d=st.diff,data=st.global[d],meId=st.profile&&st.profile.player_id;
  if(!LB.enabled())return lbSetupNotice();
  const rows=(data&&data.entries)||[];
  const meRow=data&&data.me;
  const inTop=meRow&&rows.some(r=>r.player_id===meRow.player_id);
  const myRank=(meRow&&meRow.rank)||((rows.find(r=>meId&&r.player_id===meId)||{}).rank)||null;
  const monthlyTop=(typeof monthlyClaimBannerHTML==='function'?monthlyClaimBannerHTML():'')
    +(typeof monthlyRewardsCardHTML==='function'?monthlyRewardsCardHTML(d,myRank):'');
  if(st.loading&&!data)return`${monthlyTop}<div class="card"><div class="sub" style="text-align:center;padding:18px 0">Loading Global Leaderboard…</div></div>`;
  return`${monthlyTop}<div class="card">
    <div class="sh">🏆 <span class="grow">Global Top · ${lbDiffLabel(d)}</span><b>${data&&data.total?data.total.toLocaleString()+' players':''}</b></div>
    <div class="sub">Best All-Time GOAT Score per player on <b>${lbDiffLabel(d)}</b>. Rookie and Daily runs are excluded.</div>
    ${rows.length
      ?`<div class="lblist">${rows.map(r=>lbRowHTML(r,meId)).join('')}${meRow&&!inTop?`<div class="lbsep">Your Rank</div>${lbRowHTML(meRow,meId)}`:''}</div>`
      :`<div class="note" style="padding:12px 0">No ${lbDiffLabel(d)} careers posted yet. Finish a career to claim #1!</div>`}
  </div>`;
}

function lbFriendsTab(){
  const st=LB.state,d=st.diff,data=st.friends[d],meId=st.profile&&st.profile.player_id;
  if(!LB.enabled())return lbSetupNotice();
  const incoming=(data&&data.incoming)||[];
  const rows=(data&&data.entries)||[];
  const searchCard=`<div class="card">
    <div class="sh">🔍 <span class="grow">Find Friends</span></div>
    <div class="sub">Search by Apple Game Center name or 6-character Friend Code.</div>
    <div class="row" style="margin-top:8px;gap:6px;flex-wrap:nowrap">
      <input id="lbSearchIn" type="text" maxlength="32" value="${esc(st.searchQ)}" placeholder="Name or Friend Code (e.g. HOOP23)" onkeydown="if(event.key==='Enter')lbDoSearch()">
      <button class="sm" onclick="lbDoSearch()" ${st.searchBusy?'disabled':''}>${st.searchBusy?'…':'Find'}</button>
    </div>
    ${Array.isArray(st.searchRes)?(st.searchRes.length
      ?`<div class="lblist" style="margin-top:8px">${st.searchRes.map(p=>`<div class="lbrow">
          ${lbAvatar(p.avatar_look,p,false)}
          <div class="grow" style="min-width:0">
            <div class="hname"><b>${esc(p.display_name)}</b><span class="lbtag">${esc(p.friend_code)}</span></div>
            <div class="hrole">${p.best_score?`Best GOAT Score: <b class="gold">${p.best_score}</b>`:'No score posted yet'}</div>
          </div>
          ${p.friend_status==='accepted'
            ?`<span class="pill gold">Friends ✓</span>`
            :p.friend_status==='pending'
              ?`<span class="pill">Pending</span>`
              :`<button class="sm" onclick="LB.addFriend('${esc(p.player_id)}')" ${st.busyAction?'disabled':''}>+ Add</button>`}
        </div>`).join('')}</div>`
      :`<div class="note">No players matched "${esc(st.searchQ)}". Check the spelling or ask for their 6-character Friend Code.</div>`):''}
  </div>`;

  const reqCard=incoming.length?`<div class="card deal">
    <div class="sh">📩 <span class="grow">Friend Requests</span><b>${incoming.length}</b></div>
    <div class="lblist">${incoming.map(r=>`<div class="lbrow">
      ${lbAvatar(r.avatar_look,r,false)}
      <div class="grow" style="min-width:0"><div class="hname"><b>${esc(r.display_name)}</b><span class="lbtag">${esc(r.friend_code)}</span></div><div class="sub">Wants to compete on your Friends board</div></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap">
        <button class="sm" onclick="LB.respondFriend('${esc(r.id)}',true)" ${st.busyAction?'disabled':''}>Accept</button>
        <button class="ghost sm" onclick="LB.respondFriend('${esc(r.id)}',false)" ${st.busyAction?'disabled':''}>✕</button>
      </div>
    </div>`).join('')}</div>
  </div>`:'';

  const boardCard=`<div class="card">
    <div class="sh">🤝 <span class="grow">Friends Leaderboard · ${lbDiffLabel(d)}</span><b>${rows.length}</b></div>
    ${st.loading&&!data
      ?`<div class="sub" style="text-align:center;padding:14px 0">Loading friends…</div>`
      :rows.length>1
        ?`<div class="lblist">${rows.map(r=>lbRowHTML(r,meId,{canRemove:true})).join('')}</div>`
        :`<div class="sub">You haven’t added any friends yet. Share your Friend Code above or search for friends to start competing!</div>${rows.length?`<div class="lblist" style="margin-top:8px">${rows.map(r=>lbRowHTML(r,meId)).join('')}</div>`:''}`}
  </div>`;

  return(typeof referralCardHTML==='function'?referralCardHTML('friends'):'')+searchCard+reqCard+boardCard;
}

function lbPrivateTab(){
  const st=LB.state,d=st.diff,meId=st.profile&&st.profile.player_id;
  if(!LB.enabled())return lbSetupNotice();

  // Detail view for a selected private leaderboard
  if(st.activeBoard){
    const b=st.activeBoard,rows=st.boardRows||[];
    const memberIds=new Set(rows.map(r=>r.player_id));
    const friendsList=((st.friends[d]&&st.friends[d].entries)||[]).filter(f=>f.player_id!==meId&&!memberIds.has(f.player_id));
    return`<div class="card">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:8px">
        <button class="ghost sm" onclick="LB.state.activeBoard=null;LB.loadBoards()">◀ All Leagues</button>
        <button class="ghost sm" style="color:var(--red)" onclick="LB.leaveBoard('${esc(b.id)}')" ${st.busyAction?'disabled':''}>Leave</button>
      </div>
      <div class="pn" style="margin:2px 0 4px">${esc(b.name)}</div>
      <div class="lbcodebar" style="margin-top:8px">
        <div><small class="muted" style="display:block;font-size:.7rem;text-transform:uppercase;letter-spacing:.08em">League Invite Code</small><b class="lbcode">${esc(b.invite_code)}</b></div>
        <button class="ghost sm" onclick="LB.copyText('${esc(b.invite_code)}','Invite code copied')">Copy invite</button>
      </div>
      ${friendsList.length?`<div style="margin-top:10px"><div class="sub" style="margin-bottom:6px">Quick-add a friend to this league:</div><div class="row" style="gap:6px">${friendsList.map(f=>`<button class="ghost sm" onclick="LB.addFriendToBoard('${esc(b.id)}','${esc(f.player_id)}')" ${st.busyAction?'disabled':''}>+ ${esc(f.display_name)}</button>`).join('')}</div></div>`:''}
    </div>
    <div class="card">
      <div class="sh">🏆 <span class="grow">Standings · ${lbDiffLabel(d)}</span><b>${rows.length} member${rows.length===1?'':'s'}</b></div>
      ${st.loading&&!st.boardRows
        ?`<div class="sub" style="text-align:center;padding:14px 0">Loading standings…</div>`
        :`<div class="lblist">${rows.map(r=>lbRowHTML(r,meId)).join('')}</div>`}
    </div>`;
  }

  // List + Create + Join private leaderboards
  const boards=st.boards||[];
  return`<div class="card">
    <div class="sh">🏟️ <span class="grow">Your Private Leaderboards</span><b>${boards.length}</b></div>
    <div class="sub">Make a private league with your friends and compete for the highest All-Time GOAT Score.</div>
    ${st.loading&&!st.boards
      ?`<div class="sub" style="text-align:center;padding:14px 0">Loading leagues…</div>`
      :boards.length
        ?boards.map(b=>`<button class="opt" onclick="LB.openBoard('${esc(b.id)}','${d}')"><div class="grow"><div class="t">🏆 ${esc(b.name)}</div><small>${b.member_count} member${b.member_count===1?'':'s'} · Invite code: <b>${esc(b.invite_code)}</b></small></div><span class="chev" style="align-self:center;color:var(--tx3);font-size:1.2rem">›</span></button>`).join('')
        :`<div class="note">No private leaderboards yet. Create one below or enter a friend’s invite code!</div>`}
  </div>
  <div class="card">
    <div class="sh">➕ <span class="grow">Create Private Leaderboard</span></div>
    <div class="row" style="gap:6px;flex-wrap:nowrap">
      <input id="lbNewBoard" type="text" maxlength="32" placeholder="League name (e.g. Boys Group Chat)" onkeydown="if(event.key==='Enter')lbDoCreate()">
      <button class="sm" onclick="lbDoCreate()" ${st.busyAction?'disabled':''}>Create</button>
    </div>
  </div>
  <div class="card">
    <div class="sh">🔑 <span class="grow">Join by Invite Code</span></div>
    <div class="row" style="gap:6px;flex-wrap:nowrap">
      <input id="lbJoinCode" type="text" maxlength="8" placeholder="6-char code (e.g. SQUAD1)" style="text-transform:uppercase;letter-spacing:.12em;font-weight:700" onkeydown="if(event.key==='Enter')lbDoJoin()">
      <button class="sm" onclick="lbDoJoin()" ${st.busyAction?'disabled':''}>Join</button>
    </div>
  </div>`;
}

function lbHTML(){
  if(typeof LB==='undefined')return'<div class="card"><div class="sub">Leaderboards unavailable.</div></div>';
  const st=LB.state,incN=((st.friends[st.diff]&&st.friends[st.diff].incoming)||[]).length;
  const tabs=[['global','Global'],['friends','Friends'+(incN?` (${incN})`:'')],['private','Private']];
  return`${lbProfileCard()}
  <div class="seg" style="margin:10px 0 6px">${tabs.map(([k,l])=>`<button class="${st.tab===k?'on':''}" onclick="lbSetTab('${k}')">${l}</button>`).join('')}</div>
  <div class="seg sm" style="margin:0 0 10px">
    <button class="${st.diff==='pro'?'on':''}" onclick="lbSetDiff('pro')">🟡 Pro</button>
    <button class="${st.diff==='hof'?'on':''}" onclick="lbSetDiff('hof')">🔴 HOF</button>
    <button class="${st.diff==='goat'?'on':''} diff-goat" onclick="lbSetDiff('goat')">🐐 GOAT</button>
  </div>
  ${st.notice?`<div class="ev good" style="margin:6px 2px">✅ ${esc(st.notice)}</div>`:''}
  ${st.err?`<div class="ev bad" style="margin:6px 2px">⚠️ ${esc(st.err)}</div>`:''}
  ${st.tab==='global'?lbGlobalTab():st.tab==='friends'?lbFriendsTab():lbPrivateTab()}`;
}

function lbEndCard(c,sc){
  if(S.daily||(S.diff!=='pro'&&S.diff!=='hof'&&S.diff!=='goat'))return'';
  if(typeof LB==='undefined')return'';
  const dLbl=lbDiffLabel(S.diff);
  const showGc=Plat.gcOn()&&S.diff!=='goat';
  const status=S.lbRank
    ?`Posted to Global ${dLbl} Leaderboard · <b class="gold">Ranked #${S.lbRank}</b>`
    :S.lbGcOk
      ?`Submitted to Apple Game Center (${dLbl})`
      :LB.enabled()
        ?`Submitting GOAT Score <b>${sc}</b> to ${dLbl} Leaderboards…`
        :`Compete globally and in private friend leagues on ${dLbl}.`;
  return`<div class="card">
    <div class="sh">${icon('globe')} <span class="grow">Global &amp; Friend Leaderboards</span><b class="gold">${sc} pts</b></div>
    <div class="sub">${status}</div>
    <div class="two" style="display:grid;grid-template-columns:${showGc?'1fr 1fr':'1fr'};gap:8px;margin-top:10px">
      <button class="ghost" onclick="lbOpen('global','${S.diff}')">🏆 View Leaderboards</button>
      ${showGc?`<button class="ghost" onclick="Plat.gcShow('${S.diff}')">🎮 Game Center</button>`:''}
    </div>
  </div>`;
}
