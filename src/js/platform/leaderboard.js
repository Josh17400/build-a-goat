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
  const MONTHLY_REWARDS={
    pro:[
      {r:'1st',gems:25,gtp:25,pp:0,tokens:0},
      {r:'2nd',gems:18,gtp:20,pp:0,tokens:0},
      {r:'3rd',gems:15,gtp:15,pp:0,tokens:0},
      {r:'4th–5th',gems:10,gtp:10,pp:0,tokens:0}
    ],
    hof:[
      {r:'1st',gems:50,gtp:50,pp:25,tokens:0},
      {r:'2nd',gems:35,gtp:35,pp:20,tokens:0},
      {r:'3rd',gems:25,gtp:25,pp:15,tokens:0},
      {r:'4th–5th',gems:18,gtp:18,pp:10,tokens:0}
    ],
    goat:[
      {r:'1st',gems:100,gtp:100,pp:75,tokens:1},
      {r:'2nd',gems:75,gtp:75,pp:55,tokens:1},
      {r:'3rd',gems:60,gtp:60,pp:45,tokens:0},
      {r:'4th–5th',gems:45,gtp:45,pp:30,tokens:0}
    ]
  };
  const DEFAULT_ANNOUNCEMENTS=[{
    id:'9e18bdd4-7eef-4678-9ce1-319a76ff7067',
    tag:'Thank You',
    title:'Thank You for Playing Build a GOAT!',
    body:'A huge thank you to everyone who has been playing Build a GOAT — it has been amazing to see! I could not keep pushing out these updates without everyone\'s support, and I hope you all enjoy everything in this new update!',
    author:'Unleashed Gaming',
    pinned:true,
    created_at:'2026-12-30T16:34:36.969309+00:00'
  }];
  function computeAnnUnread(items){
    const list=Array.isArray(items)?items:[];
    if(!list.length)return 0;
    const seen=Store.get('bag_ann_seen')||'';
    if(!seen)return 1;
    const idx=list.findIndex(a=>a&&String(a.id)===seen);
    if(idx===0)return 0;
    if(idx>0)return Math.min(list.length,idx);
    return list.length;
  }
  function curMonthStartIso(){
    const now=new Date();
    return new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1,0,0,0)).toISOString().slice(0,10);
  }
  function nextMonthStartIso(){
    const now=new Date();
    return new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1,0,0,0)).toISOString();
  }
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
    busyAction:false,
    referral:{
      loaded:false,busy:false,
      invited_count:0,rewarded_count:0,reward_cap:10,unclaimed_count:0,
      redeemed:Store.get('bag_ref_redeemed')==='1',redeemed_by:null,
      err:'',msg:''
    },
    announcements:{
      loaded:false,loading:false,
      items:DEFAULT_ANNOUNCEMENTS.slice(),
      unread:computeAnnUnread(DEFAULT_ANNOUNCEMENTS),
      latestId:DEFAULT_ANNOUNCEMENTS[0].id,
      open:false,err:''
    },
    monthly:{
      loaded:false,loading:false,claiming:false,
      current_month:curMonthStartIso(),
      next_payout_at:nextMonthStartIso(),
      pending:[],recent_claimed:[],msg:'',err:''
    }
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
    if(!m.referrals||typeof m.referrals!=='object')m.referrals={invited_count:0,rewarded_count:0,reward_cap:10,unclaimed_count:0,redeemed:Store.get('bag_ref_redeemed')==='1',redeemed_by:null};
    if(!m.monthly||typeof m.monthly!=='object')m.monthly={pending:[],recent_claimed:[]};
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

  // ---------- referrals (Invite Friends: +50 Gems & +50 PP referrer, +25 Gems invitee) ----------
  async function claimReferrals(){
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY))return{ok:false,gems_awarded:0,pp_awarded:0};
    if(state.referral.busy)return{ok:false,gems_awarded:0,pp_awarded:0};
    state.referral.busy=true;state.referral.err='';
    try{
      const me=await ensureProfile();
      let res=null;
      if(configured()){
        res=await rpc('claim_referral_rewards',{p_player_id:me.player_id});
      }else if(isMock()){
        const m=loadMock();
        const rf=m.referrals;
        const cap=rf.reward_cap||10;
        const canClaim=Math.max(0,Math.min(rf.unclaimed_count||0,cap-(rf.rewarded_count||0)));
        rf.rewarded_count=(rf.rewarded_count||0)+canClaim;
        rf.unclaimed_count=0;
        saveMock(m);
        res={claimed_count:canClaim,gems_awarded:canClaim*50,pp_awarded:canClaim*50,rewarded_total:rf.rewarded_count,reward_cap:cap};
      }
      const g=Math.max(0,parseInt(res&&res.gems_awarded,10)||0);
      const pp=Math.max(0,parseInt(res&&res.pp_awarded,10)||0);
      if(g>0&&typeof addGems==='function')addGems(g);
      if(pp>0&&typeof addPrismPoints==='function')addPrismPoints(pp);
      if(res){
        if(res.rewarded_total!=null)state.referral.rewarded_count=parseInt(res.rewarded_total,10)||0;
        if(res.reward_cap!=null)state.referral.reward_cap=parseInt(res.reward_cap,10)||10;
        state.referral.unclaimed_count=0;
      }
      if(g>0||pp>0){
        const msg=`Friend invite bonus: +${g} Gems & +${pp} PP!`;
        state.referral.msg=msg;
        if(typeof platToast==='function')platToast(msg);
      }
      return{ok:true,gems_awarded:g,pp_awarded:pp,claimed_count:parseInt(res&&res.claimed_count,10)||0};
    }catch(e){
      state.referral.err=String(e&&e.message||e||'Could not claim referral rewards');
      return{ok:false,error:state.referral.err,gems_awarded:0,pp_awarded:0};
    }finally{
      state.referral.busy=false;
      if(typeof render==='function')render();
    }
  }

  async function loadReferrals(autoClaim=true){
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY))return state.referral;
    if(!enabled())return state.referral;
    try{
      const me=await ensureProfile();
      let res=null;
      if(configured()){
        res=await rpc('get_referral_status',{p_player_id:me.player_id});
      }else if(isMock()){
        const m=loadMock();
        res={...m.referrals};
      }
      if(res&&typeof res==='object'){
        state.referral.loaded=true;
        state.referral.invited_count=Math.max(0,parseInt(res.invited_count,10)||0);
        state.referral.rewarded_count=Math.max(0,parseInt(res.rewarded_count,10)||0);
        state.referral.reward_cap=Math.max(1,parseInt(res.reward_cap,10)||10);
        state.referral.unclaimed_count=Math.max(0,parseInt(res.unclaimed_count,10)||0);
        state.referral.redeemed=!!res.redeemed||Store.get('bag_ref_redeemed')==='1';
        state.referral.redeemed_by=res.redeemed_by||null;
        if(state.referral.redeemed)Store.set('bag_ref_redeemed','1');
      }
      if(autoClaim&&state.referral.unclaimed_count>0){
        await claimReferrals();
      }else if(typeof render==='function'){
        render();
      }
      return state.referral;
    }catch(e){
      return state.referral;
    }
  }

  async function redeemReferral(code){
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY))return{ok:false,error:'Unavailable'};
    code=cleanCode(code);
    state.referral.err='';state.referral.msg='';
    if(code.length<4){
      state.referral.err='Enter a valid friend invite code.';
      if(typeof render==='function')render();
      return{ok:false,error:state.referral.err};
    }
    if(state.referral.redeemed||Store.get('bag_ref_redeemed')==='1'){
      state.referral.redeemed=true;
      state.referral.err='You have already redeemed a friend invite code.';
      if(typeof render==='function')render();
      return{ok:false,error:state.referral.err};
    }
    if(state.referral.busy)return{ok:false,error:'Busy'};
    state.referral.busy=true;
    if(typeof render==='function')render();
    try{
      const me=await ensureProfile();
      if(me.friend_code&&cleanCode(me.friend_code)===code){
        throw new Error('You cannot redeem your own invite code.');
      }
      let res=null;
      if(configured()){
        res=await rpc('redeem_referral_code',{p_player_id:me.player_id,p_code:code});
        if(!res||!res.ok)throw new Error((res&&res.error)||'Invite code not found');
      }else if(isMock()){
        const m=loadMock();
        const hit=SEED_PLAYERS.find(p=>cleanCode(p.friend_code)===code);
        if(!hit)throw new Error(`No player found with invite code ${code}`);
        if(m.referrals.redeemed)throw new Error('You have already redeemed a friend invite code.');
        m.referrals.redeemed=true;
        m.referrals.redeemed_by=hit.display_name;
        if(!m.friends.includes(hit.player_id))m.friends.push(hit.player_id);
        saveMock(m);
        res={ok:true,gems_awarded:25,referrer_name:hit.display_name};
      }else{
        throw new Error('Connect online to redeem a friend invite code.');
      }
      const g=Math.max(0,parseInt(res&&res.gems_awarded,10)||25);
      if(g>0&&typeof addGems==='function')addGems(g);
      Store.set('bag_ref_redeemed','1');
      state.referral.redeemed=true;
      state.referral.redeemed_by=(res&&res.referrer_name)||code;
      state.referral.msg=`Code redeemed! +${g} free Gems added${res&&res.referrer_name?' (added '+res.referrer_name+' as a friend!)':'.'}`;
      if(typeof platToast==='function')platToast(`+${g} free Gems from friend invite!`);
      state.referral.busy=false;
      await loadReferrals(false);
      if(state.tab==='friends')await loadFriends(state.diff);
      return{ok:true,gems_awarded:g,referrer_name:state.referral.redeemed_by};
    }catch(e){
      state.referral.err=String(e&&e.message||e||'Could not redeem code');
      return{ok:false,error:state.referral.err};
    }finally{
      state.referral.busy=false;
      if(typeof render==='function')render();
    }
  }

  // ---------- Live Dev Message Board ----------
  function markAnnouncementsSeen(){
    const id=state.announcements.latestId||(state.announcements.items[0]&&state.announcements.items[0].id)||'';
    if(id)Store.set('bag_ann_seen',String(id));
    state.announcements.unread=0;
  }

  async function loadAnnouncements(){
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY)){
      return state.announcements.items;
    }
    state.announcements.loading=true;
    state.announcements.err='';
    try{
      let items=DEFAULT_ANNOUNCEMENTS.slice();
      if(configured()){
        const rows=await rpc('get_dev_announcements',{p_limit:20});
        if(Array.isArray(rows))items=rows.length?rows:DEFAULT_ANNOUNCEMENTS.slice();
      }
      state.announcements.items=items;
      state.announcements.latestId=items[0]&&items[0].id!=null?String(items[0].id):null;
      state.announcements.loaded=true;
      if(state.announcements.open){
        markAnnouncementsSeen();
      }else{
        state.announcements.unread=computeAnnUnread(items);
      }
      return items;
    }catch(e){
      state.announcements.err=String(e&&e.message||e||'Offline');
      if(!state.announcements.items.length)state.announcements.items=DEFAULT_ANNOUNCEMENTS.slice();
      state.announcements.latestId=state.announcements.items[0]&&state.announcements.items[0].id!=null?String(state.announcements.items[0].id):null;
      state.announcements.unread=state.announcements.open?0:computeAnnUnread(state.announcements.items);
      return state.announcements.items;
    }finally{
      state.announcements.loading=false;
      if(typeof render==='function')render();
    }
  }

  function openAnnouncements(){
    state.announcements.open=true;
    markAnnouncementsSeen();
    if(!state.announcements.loaded)loadAnnouncements().catch(()=>{});
    if(typeof render==='function')render();
  }

  function closeAnnouncements(){
    state.announcements.open=false;
    if(typeof render==='function')render();
  }

  // ---------- Monthly Top-5 Leaderboard Rewards ----------
  async function loadMonthlyRewards(){
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY)){
      return state.monthly;
    }
    state.monthly.loading=true;
    state.monthly.err='';
    try{
      if(configured()){
        const me=await ensureProfile();
        const res=await rpc('get_monthly_lb_rewards',{p_player_id:me.player_id});
        if(res&&typeof res==='object'){
          state.monthly.current_month=res.current_month||curMonthStartIso();
          state.monthly.next_payout_at=res.next_payout_at||nextMonthStartIso();
          state.monthly.pending=Array.isArray(res.pending)?res.pending:[];
          state.monthly.recent_claimed=Array.isArray(res.recent_claimed)?res.recent_claimed:[];
          state.monthly.loaded=true;
        }
      }else{
        const m=isMock()?loadMock():{monthly:{pending:[],recent_claimed:[]}};
        const mm=m.monthly||{pending:[],recent_claimed:[]};
        state.monthly.current_month=curMonthStartIso();
        state.monthly.next_payout_at=nextMonthStartIso();
        state.monthly.pending=Array.isArray(mm.pending)?mm.pending.slice():[];
        state.monthly.recent_claimed=Array.isArray(mm.recent_claimed)?mm.recent_claimed.slice():[];
        state.monthly.loaded=true;
      }
      return state.monthly;
    }catch(e){
      state.monthly.err=String(e&&e.message||e||'Could not load monthly rewards');
      return state.monthly;
    }finally{
      state.monthly.loading=false;
      if(typeof render==='function')render();
    }
  }

  async function claimMonthlyRewards(){
    if(wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY)){
      return{ok:false,claimed_count:0,gems:0,gtp:0,pp:0,tokens:0};
    }
    if(state.monthly.claiming)return{ok:false,claimed_count:0,gems:0,gtp:0,pp:0,tokens:0};
    state.monthly.claiming=true;
    state.monthly.err='';
    state.monthly.msg='';
    if(typeof render==='function')render();
    try{
      let res=null;
      if(configured()){
        const me=await ensureProfile();
        res=await rpc('claim_monthly_lb_rewards',{p_player_id:me.player_id});
      }else if(isMock()){
        const m=loadMock();
        const pend=Array.isArray(m.monthly.pending)?m.monthly.pending.slice():[];
        let g=0,gt=0,p=0,tk=0;
        for(const it of pend){
          g+=Math.max(0,parseInt(it&&it.gems,10)||0);
          gt+=Math.max(0,parseInt(it&&it.gtp,10)||0);
          p+=Math.max(0,parseInt(it&&it.pp,10)||0);
          tk+=Math.max(0,parseInt(it&&it.tokens,10)||0);
        }
        m.monthly.recent_claimed=[...pend,...(m.monthly.recent_claimed||[])].slice(0,15);
        m.monthly.pending=[];
        saveMock(m);
        res={claimed_count:pend.length,gems:g,gtp:gt,pp:p,tokens:tk,items:pend};
      }
      const gemsN=Math.max(0,parseInt(res&&res.gems,10)||0);
      const gtpN=Math.max(0,parseInt(res&&res.gtp,10)||0);
      const ppN=Math.max(0,parseInt(res&&res.pp,10)||0);
      const tokN=Math.max(0,parseInt(res&&res.tokens,10)||0);
      const cnt=Math.max(0,parseInt(res&&res.claimed_count,10)||0);
      if(gemsN>0&&typeof addGems==='function')addGems(gemsN);
      if(gtpN>0&&typeof setGtp==='function'&&typeof gtpBank==='function')setGtp(gtpBank()+gtpN);
      if(ppN>0&&typeof addPrismPoints==='function')addPrismPoints(ppN);
      if(tokN>0&&typeof setTokens==='function'&&typeof tokens==='function')setTokens(tokens()+tokN);
      const parts=[];
      if(gemsN>0)parts.push(`+${gemsN} Gems`);
      if(gtpN>0)parts.push(`+${gtpN} GTP`);
      if(ppN>0)parts.push(`+${ppN} PP`);
      if(tokN>0)parts.push(`+${tokN} GOAT Token${tokN===1?'':'s'}`);
      if(parts.length){
        const msg=`Monthly Top-5 Rewards claimed: ${parts.join(' · ')}!`;
        state.monthly.msg=msg;
        if(typeof platToast==='function')platToast(msg);
      }
      state.monthly.claiming=false;
      await loadMonthlyRewards();
      return{ok:true,claimed_count:cnt,gems:gemsN,gtp:gtpN,pp:ppN,tokens:tokN,items:(res&&res.items)||[]};
    }catch(e){
      state.monthly.err=String(e&&e.message||e||'Could not claim monthly rewards');
      return{ok:false,error:state.monthly.err,claimed_count:0,gems:0,gtp:0,pp:0,tokens:0};
    }finally{
      state.monthly.claiming=false;
      if(typeof render==='function')render();
    }
  }

  function boot(){
    if(wt())return;
    const okBg=!(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)&&!(typeof REPLAY!=='undefined'&&REPLAY);
    if(okBg)loadAnnouncements().catch(()=>{});
    ensureProfile().then(()=>{
      if(!wt()&&!(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)&&!(typeof REPLAY!=='undefined'&&REPLAY)){
        loadReferrals(true).catch(()=>{});
        loadMonthlyRewards().catch(()=>{});
      }
    }).catch(()=>{});
  }

  return{
    state,MONTHLY_REWARDS,configured,isMock,enabled,rpc,boot,ensureProfile,syncCosmetics,submitCareer,onEndScreen,
    open,refresh,loadGlobal,loadFriends,searchPlayers,addFriend,respondFriend,removeFriend,
    loadBoards,createBoard,joinBoard,openBoard,addFriendToBoard,leaveBoard,setWebName,copyText,
    loadReferrals,redeemReferral,claimReferrals,
    loadAnnouncements,openAnnouncements,closeAnnouncements,markAnnouncementsSeen,
    loadMonthlyRewards,claimMonthlyRewards
  };
})();
