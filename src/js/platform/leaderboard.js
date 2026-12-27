// ================= LEADERBOARDS (LB) =================
// Hybrid social leaderboard client:
//   - On iOS: Apple Game Center (via Plat.gc*) provides automatic player identity (teamPlayerID + displayName)
//     and native Apple Global Leaderboards (com.buildagoat.game.lb.goat_pro / goat_hof).
//   - Supabase REST RPCs (supabase/schema.sql) power the in-app Global Leaderboard (with Build a GOAT SVG
//     portraits), Find Friends (search by Game Center name or 6-char Friend Code), Friend Requests, and
//     custom Private Friend Leaderboards (joinable by 6-char invite code).
//   - Under ?dev=1 when Supabase keys are not configured yet, a local mock engine lets every flow be tested
//     end-to-end in any browser. Under Witness / REPLAY / SAVE_OFF, LB does nothing.
const LB=(()=>{
  const MOCK_KEY='bag_lb_mock';
  const state={
    ready:false,loading:false,err:'',notice:'',
    profile:null, // {player_id, display_name, friend_code, source:'gamecenter'|'web'|'mock'}
    diff:'pro',tab:'global',
    global:{pro:null,hof:null,goat:null},
    friends:{pro:null,hof:null,goat:null},
    searchQ:'',searchRes:null,searchBusy:false,
    boards:null,
    activeBoard:null, // {id,name,invite_code,owner_id}
    boardRows:null,
    busyAction:false
  };

  const wt=()=>!!globalThis.__witnessApi||!!globalThis.__io||typeof document!=='undefined'&&document.documentElement.classList.contains('wt');
  const configured=()=>!wt()&&typeof fetch==='function'&&!!(PLAT_IDS.supabaseUrl&&PLAT_IDS.supabaseAnonKey);
  const isMock=()=>!configured()&&Plat.dev();
  const enabled=()=>configured()||isMock();

  function cleanCode(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);}
  function genLocalId(){
    let id=Store.get('bag_lb_id');
    if(!id){
      const chars='abcdefghjkmnpqrstuvwxyz23456789';
      let r='';for(let i=0;i<12;i++)r+=chars[Math.floor(Math.random()*chars.length)];
      id='web_'+r;
      Store.set('bag_lb_id',id);
    }
    return id;
  }
  function genLocalCode(seedStr){
    const alpha='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let h=2166136261>>>0;
    for(let i=0;i<seedStr.length;i++)h=Math.imul(h^seedStr.charCodeAt(i),16777619)>>>0;
    let out='';
    for(let i=0;i<6;i++){h=(Math.imul(h,1664525)+1013904223)>>>0;out+=alpha[h%alpha.length];}
    return out;
  }
  function bestLook(){
    if(typeof S!=='undefined'&&S&&S.look)return S.look;
    return{skin:4,hair:1,hc:0,fh:0,face:0,head:0,arms:0,jew:0,guard:0,jer:0,trim:0,js:0,num:23,fs:0,ey:0,ec:0,br:0,no:0,mk:0};
  }

  // ---------- Supabase REST RPC transport ----------
  async function rpc(fn,params){
    const base=PLAT_IDS.supabaseUrl.replace(/\/+$/,''),key=PLAT_IDS.supabaseAnonKey;
    const headers={'Content-Type':'application/json',apikey:key};
    // Legacy JWT anon keys use Bearer auth; modern sb_publishable_ keys authenticate via apikey alone.
    if(/^eyJ/.test(key))headers.Authorization='Bearer '+key;
    const res=await fetch(`${base}/rest/v1/rpc/${fn}`,{
      method:'POST',
      headers,
      body:JSON.stringify(params||{})
    });
    const txt=await res.text();
    let data=null;try{data=txt?JSON.parse(txt):null;}catch(e){}
    if(!res.ok)throw new Error((data&&(data.message||data.error||data.hint))||`Server error (${res.status})`);
    return data;
  }

  // ---------- ?dev=1 local mock store ----------
  const SEED_PLAYERS=[
    {player_id:'gc_demo_1',display_name:'CoachK23',friend_code:'HOOP23',avatar_look:{skin:5,hair:1,hc:0,fh:3,face:0,head:1,arms:0,jew:1,guard:0,jer:0,trim:0,js:0,num:23},
      equipped_frame:'crown',equipped_title:'immortal_title',equipped_cosmetics:['aura','iced'],
      pro:{goat_score:418,build_name:'Marcus Vance',archetype:'Two-Way Shot Creator',tier:'🐐 THE GOAT',rings:7,mvps:5,ppg:31.4,peak_ovr:99,seasons:19},
      hof:{goat_score:362,build_name:'Marcus Vance',archetype:'Two-Way Shot Creator',tier:'🐐 THE GOAT',rings:5,mvps:4,ppg:29.8,peak_ovr:98,seasons:18},
      goat:{goat_score:244,build_name:'Marcus Vance',archetype:'Two-Way Wing',tier:'Top 10 All-Time',rings:4,mvps:2,ppg:26.4,peak_ovr:94,seasons:17}},
    {player_id:'gc_demo_2',display_name:'SplashBro99',friend_code:'SPLS99',avatar_look:{skin:2,hair:3,hc:1,fh:2,face:0,head:0,arms:1,jew:0,guard:0,jer:2,trim:1,js:0,num:30},
      equipped_frame:'obsidian',equipped_title:'untouchable',equipped_cosmetics:['goldband','pendant'],
      pro:{goat_score:374,build_name:'Devon Curry',archetype:'Playmaking Sharpshooter',tier:'🐐 THE GOAT',rings:6,mvps:4,ppg:30.2,peak_ovr:98,seasons:18},
      hof:{goat_score:312,build_name:'Devon Curry',archetype:'Playmaking Sharpshooter',tier:'Top 10 All-Time',rings:4,mvps:3,ppg:28.1,peak_ovr:96,seasons:17},
      goat:{goat_score:198,build_name:'Devon Curry',archetype:'Sharpshooter',tier:'Hall of Famer',rings:3,mvps:1,ppg:24.7,peak_ovr:91,seasons:16}},
    {player_id:'gc_demo_3',display_name:'RimRunner88',friend_code:'DUNK88',avatar_look:{skin:6,hair:6,hc:0,fh:1,face:0,head:0,arms:2,jew:0,guard:0,jer:4,trim:2,js:1,num:34},
      equipped_frame:'prism',equipped_title:'paint_owner',equipped_cosmetics:['visor','captain'],
      pro:{goat_score:338,build_name:'Tyson Okafor',archetype:'High-Flying Rim Protector',tier:'Top 10 All-Time',rings:5,mvps:3,ppg:27.6,peak_ovr:97,seasons:17},
      hof:{goat_score:289,build_name:'Tyson Okafor',archetype:'High-Flying Rim Protector',tier:'Top 10 All-Time',rings:4,mvps:2,ppg:26.4,peak_ovr:96,seasons:16},
      goat:{goat_score:162,build_name:'Tyson Okafor',archetype:'Rim Protector',tier:'Hall of Famer',rings:2,mvps:1,ppg:21.5,peak_ovr:89,seasons:15}},
    {player_id:'gc_demo_4',display_name:'BucketsDaily',friend_code:'BUCK44',avatar_look:{skin:3,hair:2,hc:0,fh:0,face:1,head:0,arms:0,jew:0,guard:0,jer:1,trim:0,js:0,num:7},
      equipped_frame:'foil',equipped_title:'clutch',equipped_cosmetics:['patch'],
      pro:{goat_score:264,build_name:'Jalen Brooks',archetype:'Slashing Floor General',tier:'Top 10 All-Time',rings:3,mvps:2,ppg:26.1,peak_ovr:95,seasons:16},
      hof:{goat_score:210,build_name:'Jalen Brooks',archetype:'Slashing Floor General',tier:'Top 10 All-Time',rings:2,mvps:2,ppg:24.8,peak_ovr:94,seasons:15},
      goat:{goat_score:118,build_name:'Jalen Brooks',archetype:'Floor General',tier:'Perennial All-Star',rings:1,mvps:0,ppg:19.8,peak_ovr:86,seasons:14}},
    {player_id:'gc_demo_5',display_name:'HoopDreamer',friend_code:'GOAT77',avatar_look:{skin:4,hair:4,hc:0,fh:4,face:0,head:0,arms:0,jew:1,guard:0,jer:3,trim:1,js:0,num:1},
      equipped_frame:'allstar',equipped_title:'floor',equipped_cosmetics:['recspecs'],
      pro:{goat_score:196,build_name:'Andre Mercer',archetype:'Lockdown Two-Way Wing',tier:'Top 10 All-Time',rings:2,mvps:1,ppg:23.9,peak_ovr:93,seasons:15},
      hof:{goat_score:154,build_name:'Andre Mercer',archetype:'Lockdown Two-Way Wing',tier:'Top 10 All-Time',rings:2,mvps:0,ppg:22.2,peak_ovr:91,seasons:14},
      goat:{goat_score:84,build_name:'Andre Mercer',archetype:'3-and-D Wing',tier:'All-Star',rings:1,mvps:0,ppg:17.2,peak_ovr:83,seasons:13}}
  ];
  function myCosmetics(){
    const lo=typeof cosmeticLoadout==='function'?cosmeticLoadout():{frame:null,title:null,avatar:[]};
    return{
      equipped_frame:lo.frame||'',
      equipped_title:lo.title||'',
      equipped_cosmetics:Array.isArray(lo.avatar)?lo.avatar.slice():[]
    };
  }
  function normRow(r){
    if(!r||typeof r!=='object')return r;
    return{
      ...r,
      equipped_frame:r.equipped_frame||'',
      equipped_title:r.equipped_title||'',
      equipped_cosmetics:Array.isArray(r.equipped_cosmetics)?r.equipped_cosmetics.slice():[]
    };
  }
  function loadMock(){
    const m=Store.obj(MOCK_KEY);
    if(!Array.isArray(m.scores))m.scores=[];
    if(!Array.isArray(m.friends))m.friends=['gc_demo_2'];
    if(!Array.isArray(m.incoming))m.incoming=[{id:'req_demo_1',player_id:'gc_demo_4',display_name:'BucketsDaily',friend_code:'BUCK44',avatar_look:SEED_PLAYERS[3].avatar_look,equipped_frame:SEED_PLAYERS[3].equipped_frame,equipped_title:SEED_PLAYERS[3].equipped_title,equipped_cosmetics:SEED_PLAYERS[3].equipped_cosmetics}];
    if(!Array.isArray(m.outgoing))m.outgoing=[];
    if(!Array.isArray(m.boards))m.boards=[{id:'brd_demo_1',name:'Squad GOAT Race',invite_code:'SQUAD1',owner_id:'gc_demo_2',members:['gc_demo_2','gc_demo_5']}];
    return m;
  }
  function saveMock(m){Store.setJson(MOCK_KEY,m);}
  function mockAllEntries(d,me){
    const m=loadMock(),rows=[];
    for(const p of SEED_PLAYERS){
      const s=p[d];if(!s)continue;
      rows.push({player_id:p.player_id,display_name:p.display_name,friend_code:p.friend_code,avatar_look:p.avatar_look,equipped_frame:p.equipped_frame||'',equipped_title:p.equipped_title||'',equipped_cosmetics:Array.isArray(p.equipped_cosmetics)?p.equipped_cosmetics.slice():[],diff:d,...s});
    }
    const mine=m.scores.filter(x=>x.diff===d).sort((a,b)=>b.goat_score-a.goat_score)[0];
    // Also fold in the best local Hall of Builds run for this difficulty so dev preview feels alive
    const hofBest=(!mine&&typeof hallList==='function')?hallList().filter(x=>x.diff===d).sort((a,b)=>b.score-a.score)[0]:null;
    const myEntry=mine||(hofBest?{goat_score:hofBest.score,build_name:hofBest.name,archetype:hofBest.arch||hofBest.pos||'',tier:hofBest.tier||'',rings:hofBest.rings||0,mvps:hofBest.mvp||0,ppg:+(hofBest.ppg||0).toFixed(1),peak_ovr:90,seasons:12,avatar_look:bestLook()}:null);
    if(myEntry&&me){
      const cos=myCosmetics();
      rows.push({player_id:me.player_id,display_name:me.display_name,friend_code:me.friend_code,...cos,diff:d,...myEntry});
    }
    rows.sort((a,b)=>b.goat_score-a.goat_score);
    return rows.map((r,i)=>({rank:i+1,...r}));
  }

  // ---------- identity ----------
  async function ensureProfile(force){
    if(state.profile&&!force)return state.profile;
    let pid=null,dname=null,source='web';
    const gcp=await Plat.gcPlayer();
    if(gcp&&gcp.playerId){
      pid=String(gcp.playerId);
      dname=String(gcp.displayName||gcp.alias||'Game Center Player').trim();
      source='gamecenter';
    }else{
      pid=genLocalId();
      dname=Store.get('bag_lb_name')||((typeof S!=='undefined'&&S&&S.name&&S.name.trim())||'GOAT Player');
      source=isMock()?'mock':'web';
    }
    let code=Store.get('bag_lb_code')||genLocalCode(pid);
    if(configured()){
      try{
        const p=await rpc('upsert_profile',{p_player_id:pid,p_display_name:dname,p_avatar_look:bestLook()});
        if(p&&p.friend_code){code=p.friend_code;Store.set('bag_lb_code',code);}
        if(p&&p.display_name)dname=p.display_name;
      }catch(e){
        state.err=String(e&&e.message||e||'Could not reach leaderboard server');
      }
    }else{
      Store.set('bag_lb_code',code);
    }
    state.profile={player_id:pid,display_name:dname,friend_code:code,source,...myCosmetics()};
    state.ready=true;
    return state.profile;
  }

  // ---------- cosmetics sync ----------
  async function syncCosmetics(){
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY))return{ok:false,skipped:true};
    const cos=myCosmetics();
    if(state.profile)Object.assign(state.profile,cos);
    if(isMock()||Plat.dev()){
      const m=loadMock();
      m.cosmetics=cos;
      saveMock(m);
      state.global={pro:null,hof:null,goat:null};
      state.friends={pro:null,hof:null,goat:null};
      return{ok:true,mock:true,...cos};
    }
    if(!configured())return{ok:false,offline:true,...cos};
    try{
      const me=await ensureProfile();
      if(state.profile)Object.assign(state.profile,cos);
      const res=await rpc('save_profile_cosmetics',{
        p_player_id:me.player_id,
        p_frame:cos.equipped_frame||'',
        p_title:cos.equipped_title||'',
        p_cosmetics:cos.equipped_cosmetics
      });
      state.global={pro:null,hof:null,goat:null};
      state.friends={pro:null,hof:null,goat:null};
      return res||{ok:true,...cos};
    }catch(e){
      return{ok:false,error:String(e&&e.message||e)};
    }
  }

  // ---------- career submission ----------
  const LB_DIFFS=['pro','hof','goat'];
  async function submitCareer(){
    if(wt()||typeof SAVE_OFF!=='undefined'&&SAVE_OFF||typeof REPLAY!=='undefined'&&REPLAY)return;
    if(!S||S.stage!=='end'||S.daily||!LB_DIFFS.includes(S.diff))return;
    const c=career(),sc=goatScore(c),[tier]=tierOf(sc,c);
    const payload={
      diff:S.diff,goat_score:sc,build_name:S.name||'Prospect',archetype:archName(),tier,
      rings:c.cnt['Champion']||0,mvps:c.cnt['MVP']||0,ppg:+(c.gp?c.pts/c.gp:0).toFixed(1),
      peak_ovr:Math.round(dsp(c.peak)),seasons:c.seasons||1,avatar_look:teamLook(S.look,S.nba.length?mainTeam():null)
    };
    // 1. Apple Game Center native submission (iOS): Pro & HOF only until a dedicated GC GOAT board is provisioned
    if(S.diff==='pro'||S.diff==='hof'){
      Plat.gcSubmit(S.diff,sc).then(r=>{
        if(r&&r.ok){S.lbGcOk=1;if(S.stage==='end')render();}
      });
    }
    // 2. Supabase or dev mock submission
    if(!enabled())return;
    try{
      const me=await ensureProfile();
      if(configured()){
        const res=await rpc('submit_career_score',{
          p_player_id:me.player_id,p_display_name:me.display_name,p_diff:payload.diff,
          p_goat_score:payload.goat_score,p_build_name:payload.build_name,p_archetype:payload.archetype,
          p_tier:payload.tier,p_rings:payload.rings,p_mvps:payload.mvps,p_ppg:payload.ppg,
          p_peak_ovr:payload.peak_ovr,p_seasons:payload.seasons,p_avatar_look:payload.avatar_look
        });
        if(res&&res.rank)S.lbRank=res.rank;
        S.lbSynced=1;
      }else if(isMock()){
        const m=loadMock();
        m.scores.push(payload);
        saveMock(m);
        const rows=mockAllEntries(payload.diff,me);
        const mine=rows.find(r=>r.player_id===me.player_id);
        if(mine)S.lbRank=mine.rank;
        S.lbSynced=1;
      }
      state.global[payload.diff]=null;
      state.friends[payload.diff]=null;
      if(S.stage==='end')render();
    }catch(e){
      S.lbErr=String(e&&e.message||e||'Offline');
      if(S.stage==='end')render();
    }
  }

  // ---------- loaders ----------
  async function loadGlobal(d){
    d=d||state.diff;state.diff=d;state.err='';state.loading=true;render();
    try{
      const me=await ensureProfile();
      if(configured()){
        const res=await rpc('get_global_leaderboard',{p_diff:d,p_limit:50,p_player_id:me.player_id});
        const entries=Array.isArray(res&&res.entries)?res.entries.map(normRow):[];
        state.global[d]={entries,me:res&&res.me?normRow(res.me):null,total:(res&&res.total)||entries.length};
      }else if(isMock()){
        const entries=mockAllEntries(d,me);
        state.global[d]={entries,me:entries.find(x=>x.player_id===me.player_id)||null,total:entries.length};
      }else{
        state.global[d]={entries:[],me:null,total:0};
      }
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.loading=false;render();}
  }

  async function loadFriends(d){
    d=d||state.diff;state.diff=d;state.err='';state.loading=true;render();
    try{
      const me=await ensureProfile();
      if(configured()){
        const res=await rpc('get_friends_bundle',{p_player_id:me.player_id,p_diff:d});
        state.friends[d]={
          entries:Array.isArray(res&&res.entries)?res.entries.map(normRow):[],
          incoming:Array.isArray(res&&res.incoming)?res.incoming:[],
          outgoing:Array.isArray(res&&res.outgoing)?res.outgoing:[]
        };
      }else if(isMock()){
        const m=loadMock(),all=mockAllEntries(d,me),fset=new Set([...m.friends,me.player_id]);
        const entries=all.filter(x=>fset.has(x.player_id)).map((x,i)=>({...x,rank:i+1}));
        // Include friends with no score yet
        for(const fid of m.friends){
          if(!entries.some(x=>x.player_id===fid)){
            const p=SEED_PLAYERS.find(s=>s.player_id===fid);
            if(p)entries.push({rank:entries.length+1,player_id:p.player_id,display_name:p.display_name,friend_code:p.friend_code,avatar_look:p.avatar_look,equipped_frame:p.equipped_frame||'',equipped_title:p.equipped_title||'',equipped_cosmetics:Array.isArray(p.equipped_cosmetics)?p.equipped_cosmetics.slice():[],goat_score:null});
          }
        }
        state.friends[d]={entries,incoming:m.incoming,outgoing:m.outgoing};
      }else{
        state.friends[d]={entries:[],incoming:[],outgoing:[]};
      }
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.loading=false;render();}
  }

  async function searchPlayers(q){
    q=String(q||'').trim();state.searchQ=q;state.err='';
    if(q.length<2){state.searchRes=[];render();return;}
    state.searchBusy=true;render();
    try{
      const me=await ensureProfile();
      if(configured()){
        state.searchRes=await rpc('search_players',{p_query:q,p_player_id:me.player_id})||[];
      }else if(isMock()){
        const m=loadMock(),ql=q.toLowerCase(),qc=cleanCode(q);
        state.searchRes=SEED_PLAYERS.filter(p=>p.friend_code===qc||p.display_name.toLowerCase().includes(ql)).map(p=>({
          player_id:p.player_id,display_name:p.display_name,friend_code:p.friend_code,avatar_look:p.avatar_look,
          best_score:Math.max(p.pro?.goat_score||0,p.hof?.goat_score||0,p.goat?.goat_score||0),
          friend_status:m.friends.includes(p.player_id)?'accepted':(m.outgoing.some(x=>x.player_id===p.player_id)||m.incoming.some(x=>x.player_id===p.player_id))?'pending':null
        }));
      }else{state.searchRes=[];}
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.searchBusy=false;render();}
  }

  async function addFriend(targetId){
    if(state.busyAction)return;state.busyAction=true;state.err='';state.notice='';render();
    try{
      const me=await ensureProfile();
      if(configured()){
        const r=await rpc('request_friend',{p_requester_id:me.player_id,p_target_id:targetId});
        state.notice=r&&r.status==='accepted'?'Friend added!':'Friend request sent.';
      }else if(isMock()){
        const m=loadMock(),p=SEED_PLAYERS.find(x=>x.player_id===targetId);
        if(p&&!m.friends.includes(targetId)){
          const inc=m.incoming.findIndex(x=>x.player_id===targetId);
          if(inc>=0){m.incoming.splice(inc,1);m.friends.push(targetId);state.notice=`You and ${p.display_name} are now friends!`;}
          else{m.friends.push(targetId);state.notice=`Added ${p.display_name} (dev preview auto-accepts).`;}
          saveMock(m);
        }
      }
      if(state.searchQ)await searchPlayers(state.searchQ);
      await loadFriends(state.diff);
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.busyAction=false;render();}
  }

  async function respondFriend(friendshipId,accept){
    if(state.busyAction)return;state.busyAction=true;state.err='';state.notice='';render();
    try{
      const me=await ensureProfile();
      if(configured()){
        await rpc('respond_friend',{p_player_id:me.player_id,p_friendship_id:friendshipId,p_accept:!!accept});
      }else if(isMock()){
        const m=loadMock(),i=m.incoming.findIndex(x=>x.id===friendshipId);
        if(i>=0){const r=m.incoming.splice(i,1)[0];if(accept&&!m.friends.includes(r.player_id))m.friends.push(r.player_id);saveMock(m);}
      }
      state.notice=accept?'Friend request accepted!':'Request declined.';
      await loadFriends(state.diff);
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.busyAction=false;render();}
  }

  async function removeFriend(friendId){
    if(state.busyAction)return;state.busyAction=true;state.err='';render();
    try{
      const me=await ensureProfile();
      if(configured()){
        await rpc('remove_friend',{p_player_id:me.player_id,p_friend_id:friendId});
      }else if(isMock()){
        const m=loadMock();m.friends=m.friends.filter(x=>x!==friendId);saveMock(m);
      }
      state.notice='Friend removed.';
      await loadFriends(state.diff);
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.busyAction=false;render();}
  }

  // ---------- private friend leaderboards ----------
  async function loadBoards(){
    state.err='';state.loading=true;render();
    try{
      const me=await ensureProfile();
      if(configured()){
        state.boards=await rpc('get_private_boards',{p_player_id:me.player_id})||[];
      }else if(isMock()){
        const m=loadMock();
        // Ensure me is in default demo board
        if(m.boards[0]&&!m.boards[0].members.includes(me.player_id)){m.boards[0].members.push(me.player_id);saveMock(m);}
        state.boards=m.boards.map(b=>({id:b.id,name:b.name,invite_code:b.invite_code,owner_id:b.owner_id,member_count:b.members.length}));
      }else{state.boards=[];}
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.loading=false;render();}
  }

  async function createBoard(name){
    name=String(name||'').trim().slice(0,32);
    if(!name){state.err='Enter a name for your private leaderboard.';render();return;}
    if(state.busyAction)return;state.busyAction=true;state.err='';state.notice='';render();
    try{
      const me=await ensureProfile();
      let board=null;
      if(configured()){
        const r=await rpc('create_private_board',{p_owner_id:me.player_id,p_name:name});
        if(!r||!r.ok)throw new Error((r&&r.error)||'Could not create leaderboard');
        board=r.board;
      }else if(isMock()){
        const m=loadMock(),code=genLocalCode(name+Date.now());
        board={id:'brd_'+Date.now(),name,invite_code:code,owner_id:me.player_id,members:[me.player_id]};
        m.boards.unshift(board);saveMock(m);
      }
      state.notice=`Created "${board.name}" · Invite code: ${board.invite_code}`;
      await loadBoards();
      if(board)await openBoard(board.id,state.diff);
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.busyAction=false;render();}
  }

  async function joinBoard(code){
    code=cleanCode(code);
    if(code.length<4){state.err='Enter a valid 6-character invite code.';render();return;}
    if(state.busyAction)return;state.busyAction=true;state.err='';state.notice='';render();
    try{
      const me=await ensureProfile();
      let board=null;
      if(configured()){
        const r=await rpc('join_private_board',{p_player_id:me.player_id,p_invite_code:code});
        if(!r||!r.ok)throw new Error((r&&r.error)||'Invite code not found');
        board=r.board;
      }else if(isMock()){
        const m=loadMock();
        board=m.boards.find(b=>b.invite_code===code);
        if(!board)throw new Error(`No private leaderboard found with code ${code}`);
        if(!board.members.includes(me.player_id)){board.members.push(me.player_id);saveMock(m);}
      }
      state.notice=`Joined "${board.name}"!`;
      await loadBoards();
      if(board)await openBoard(board.id,state.diff);
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.busyAction=false;render();}
  }

  async function openBoard(boardId,d){
    d=d||state.diff;state.diff=d;state.err='';state.loading=true;render();
    try{
      const me=await ensureProfile();
      const b=(state.boards||[]).find(x=>x.id===boardId)||state.activeBoard;
      state.activeBoard=b||{id:boardId,name:'Private League',invite_code:''};
      if(configured()){
        const rows=await rpc('get_private_board_standings',{p_board_id:boardId,p_diff:d});
        state.boardRows=Array.isArray(rows)?rows.map(normRow):[];
      }else if(isMock()){
        const m=loadMock(),mb=m.boards.find(x=>x.id===boardId);
        const all=mockAllEntries(d,me),rows=[];
        if(mb){
          for(const mid of mb.members){
            const hit=all.find(x=>x.player_id===mid);
            if(hit)rows.push({...hit});
            else{
              const p=mid===me.player_id?me:SEED_PLAYERS.find(s=>s.player_id===mid);
              const cos=mid===me.player_id?myCosmetics():{equipped_frame:(p&&p.equipped_frame)||'',equipped_title:(p&&p.equipped_title)||'',equipped_cosmetics:Array.isArray(p&&p.equipped_cosmetics)?p.equipped_cosmetics.slice():[]};
              if(p)rows.push({player_id:p.player_id,display_name:p.display_name,friend_code:p.friend_code,avatar_look:p.avatar_look||bestLook(),...cos,goat_score:null});
            }
          }
        }
        rows.sort((a,b)=>(b.goat_score??-1)-(a.goat_score??-1));
        state.boardRows=rows.map((r,i)=>({...r,rank:i+1}));
      }else{state.boardRows=[];}
      // Make sure friends list is loaded so "Invite a Friend" chips show up
      if(!state.friends[d])await loadFriends(d);
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.loading=false;render();}
  }

  async function addFriendToBoard(boardId,friendId){
    if(state.busyAction)return;state.busyAction=true;state.err='';state.notice='';render();
    try{
      const me=await ensureProfile();
      if(configured()){
        const r=await rpc('add_friend_to_board',{p_owner_id:me.player_id,p_board_id:boardId,p_friend_id:friendId});
        if(!r||!r.ok)throw new Error((r&&r.error)||'Could not add friend');
      }else if(isMock()){
        const m=loadMock(),b=m.boards.find(x=>x.id===boardId);
        if(b&&!b.members.includes(friendId)){b.members.push(friendId);saveMock(m);}
      }
      state.notice='Friend added to this leaderboard!';
      await loadBoards();
      await openBoard(boardId,state.diff);
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.busyAction=false;render();}
  }

  async function leaveBoard(boardId){
    if(state.busyAction)return;state.busyAction=true;state.err='';state.notice='';render();
    try{
      const me=await ensureProfile();
      if(configured()){
        await rpc('leave_private_board',{p_player_id:me.player_id,p_board_id:boardId});
      }else if(isMock()){
        const m=loadMock(),b=m.boards.find(x=>x.id===boardId);
        if(b){b.members=b.members.filter(x=>x!==me.player_id);if(!b.members.length)m.boards=m.boards.filter(x=>x.id!==boardId);saveMock(m);}
      }
      state.activeBoard=null;state.boardRows=null;state.notice='Left private leaderboard.';
      await loadBoards();
    }catch(e){state.err=String(e&&e.message||e);}
    finally{state.busyAction=false;render();}
  }

  async function setWebName(name){
    name=String(name||'').trim().slice(0,24);
    if(!name)return;
    Store.set('bag_lb_name',name);
    if(state.profile)state.profile.display_name=name;
    await ensureProfile(true);
    platToast('Display name saved: '+name);
    refresh();
  }

  function copyText(text,label){
    if(typeof navigator!=='undefined'&&navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(()=>platToast((label||'Copied')+': '+text)).catch(()=>platToast((label||'Code')+': '+text));
    }else{
      platToast((label||'Code')+': '+text);
    }
  }

  function refresh(){
    if(state.tab==='global')return loadGlobal(state.diff);
    if(state.tab==='friends')return loadFriends(state.diff);
    if(state.tab==='private'){
      if(state.activeBoard)return openBoard(state.activeBoard.id,state.diff);
      return loadBoards();
    }
  }

  function open(tab,diffKey){
    if(tab)state.tab=tab;
    if(diffKey==='pro'||diffKey==='hof'||diffKey==='goat')state.diff=diffKey;
    state.err='';state.notice='';
    if(state.tab!=='private')state.activeBoard=null;
    refresh();
  }

  function onEndScreen(){
    if(!S||S.stage!=='end'||S.lbSent||S.daily||!LB_DIFFS.includes(S.diff))return;
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY))return;
    S.lbSent=1;
    setTimeout(()=>submitCareer(),0);
  }

  function boot(){
    if(wt())return;
    ensureProfile().catch(()=>{});
  }

  return{
    state,configured,isMock,enabled,rpc,boot,ensureProfile,syncCosmetics,submitCareer,onEndScreen,
    open,refresh,loadGlobal,loadFriends,searchPlayers,addFriend,respondFriend,removeFriend,
    loadBoards,createBoard,joinBoard,openBoard,addFriendToBoard,leaveBoard,setWebName,copyText
  };
})();
