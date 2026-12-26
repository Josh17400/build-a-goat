// ================= WEEKLY FEATURED CHALLENGE PLATFORM CLIENT (WEEKLY) =================
// Supabase RPC client + ?dev=1 / offline mock for submit_weekly_entry & get_weekly_leaderboard.
// Never makes network calls under Witness / REPLAY / SAVE_OFF. All local storage goes through Store.
const WEEKLY=(()=>{
  const MOCK_KEY='bag_weekly_mock';
  const state={
    loading:false,
    err:'',
    notice:'',
    board:null, // array of leaderboard entries
    me:null,
    total:0,
    tab:'play', // 'play'|'board'|'trophies'
    weekId:null
  };

  const wt=()=>!!globalThis.__witnessApi||!!globalThis.__io||(typeof document!=='undefined'&&document.documentElement.classList.contains('wt'));
  const blocked=()=>wt()||(typeof SAVE_OFF!=='undefined'&&SAVE_OFF)||(typeof REPLAY!=='undefined'&&REPLAY);
  const configured=()=>!blocked()&&typeof fetch==='function'&&typeof PLAT_IDS!=='undefined'&&!!(PLAT_IDS.supabaseUrl&&PLAT_IDS.supabaseAnonKey);
  const isMock=()=>blocked()||!configured()||(typeof Plat!=='undefined'&&Plat.dev());
  const safeRender=()=>{if(typeof render==='function')render();};

  async function rpc(fn,params){
    if(typeof LB!=='undefined'&&typeof LB.rpc==='function')return LB.rpc(fn,params);
    const base=PLAT_IDS.supabaseUrl.replace(/\/+$/,''),key=PLAT_IDS.supabaseAnonKey;
    const headers={'Content-Type':'application/json',apikey:key};
    if(/^eyJ/.test(key))headers.Authorization='Bearer '+key;
    const res=await fetch(`${base}/rest/v1/rpc/${fn}`,{method:'POST',headers,body:JSON.stringify(params||{})});
    const txt=await res.text();
    let data=null;try{data=txt?JSON.parse(txt):null;}catch(e){}
    if(!res.ok)throw new Error((data&&(data.message||data.error||data.hint))||`Server error (${res.status})`);
    return data;
  }

  async function safeProfile(){
    if(typeof LB!=='undefined'&&typeof LB.ensureProfile==='function'){
      try{return await LB.ensureProfile();}catch(e){}
    }
    const pid=Store.get('bag_lb_id')||'web_local';
    const dname=Store.get('bag_lb_name')||((typeof S!=='undefined'&&S&&S.name&&S.name.trim())||'GOAT Player');
    const code=Store.get('bag_lb_code')||'GOAT01';
    return{player_id:pid,display_name:dname,friend_code:code,source:'mock'};
  }

  function myCosmetics(){
    const lo=typeof cosmeticLoadout==='function'?cosmeticLoadout():{frame:null,title:null,avatar:[]};
    return{
      equipped_frame:lo.frame||'',
      equipped_title:lo.title||'',
      equipped_cosmetics:Array.isArray(lo.avatar)?lo.avatar.slice():[]
    };
  }

  function bestLook(){
    if(typeof S!=='undefined'&&S&&S.look)return S.look;
    return{skin:4,hair:1,hc:0,fh:0,face:0,head:0,arms:0,jew:0,guard:0,jer:0,trim:0,js:0,num:23,fs:0,ey:0,ec:0,br:0,no:0,mk:0};
  }

  function loadMock(){
    const m=Store.obj(MOCK_KEY);
    if(!m.entries||typeof m.entries!=='object')m.entries={};
    return m;
  }
  function saveMock(m){Store.setJson(MOCK_KEY,m);}

  function medalForScore(ch,sc){
    const thr=(ch&&ch.medals)||{bronze:500,silver:1000,gold:2000,champion:3000};
    if(sc>=thr.champion)return'champion';
    if(sc>=thr.gold)return'gold';
    if(sc>=thr.silver)return'silver';
    if(sc>=thr.bronze)return'bronze';
    return'';
  }

  function mockEntriesForWeek(wk,me){
    const cur=currentWeekly(wk);
    const ch=cur.challenge;
    const thr=ch.medals||{bronze:500,silver:1000,gold:2000,champion:3000};
    const seeds=[
      {player_id:'wk_demo_1',display_name:'CoachK23',friend_code:'HOOP23',build_name:'Marcus Vance',archetype:'Two-Way Shot Creator',mult:1.08,base:thr.champion,attempts:1,
        equipped_frame:'crown',equipped_title:'immortal_title',equipped_cosmetics:['aura','iced'],
        avatar_look:{skin:5,hair:1,hc:0,fh:3,face:0,head:1,arms:0,jew:1,guard:0,jer:0,trim:0,js:0,num:23}},
      {player_id:'wk_demo_2',display_name:'SplashBro99',friend_code:'SPLS99',build_name:'Devon Curry',archetype:'Playmaking Sharpshooter',mult:1.02,base:thr.gold,attempts:2,
        equipped_frame:'obsidian',equipped_title:'untouchable',equipped_cosmetics:['goldband','pendant'],
        avatar_look:{skin:2,hair:3,hc:1,fh:2,face:0,head:0,arms:1,jew:0,guard:0,jer:2,trim:1,js:0,num:30}},
      {player_id:'wk_demo_3',display_name:'RimRunner88',friend_code:'DUNK88',build_name:'Tyson Okafor',archetype:'Rim Protector',mult:0.94,base:thr.gold,attempts:1,
        equipped_frame:'prism',equipped_title:'paint_owner',equipped_cosmetics:['visor','captain'],
        avatar_look:{skin:6,hair:6,hc:0,fh:1,face:0,head:0,arms:2,jew:0,guard:0,jer:4,trim:2,js:1,num:34}},
      {player_id:'wk_demo_4',display_name:'BucketsDaily',friend_code:'BUCK44',build_name:'Jalen Brooks',archetype:'Slashing Floor General',mult:1.05,base:thr.silver,attempts:2,
        equipped_frame:'foil',equipped_title:'clutch',equipped_cosmetics:['patch'],
        avatar_look:{skin:3,hair:2,hc:0,fh:0,face:1,head:0,arms:0,jew:0,guard:0,jer:1,trim:0,js:0,num:7}},
      {player_id:'wk_demo_5',display_name:'HoopDreamer',friend_code:'GOAT77',build_name:'Andre Mercer',archetype:'Lockdown Wing',mult:0.92,base:thr.silver,attempts:3,
        equipped_frame:'allstar',equipped_title:'floor',equipped_cosmetics:['recspecs'],
        avatar_look:{skin:4,hair:4,hc:0,fh:4,face:0,head:0,arms:0,jew:1,guard:0,jer:3,trim:1,js:0,num:1}},
      {player_id:'wk_demo_6',display_name:'BlacktopAce',friend_code:'ACE101',build_name:'Kevon Cole',archetype:'Athletic Finisher',mult:1.04,base:thr.bronze,attempts:2,
        equipped_frame:'varsity',equipped_title:'gym',equipped_cosmetics:['tape'],
        avatar_look:{skin:1,hair:5,hc:2,fh:0,face:0,head:0,arms:1,jew:0,guard:0,jer:5,trim:0,js:0,num:11}}
    ];

    const rows=seeds.map((sp,idx)=>{
      const jitter=(seedFrom(wk+'|'+sp.player_id)%37)-18;
      const sc=Math.max(10,Math.round(sp.base*sp.mult+jitter));
      return{
        player_id:sp.player_id,
        display_name:sp.display_name,
        friend_code:sp.friend_code,
        equipped_frame:sp.equipped_frame,
        equipped_title:sp.equipped_title,
        equipped_cosmetics:sp.equipped_cosmetics.slice(),
        challenge_id:ch.id,
        score:sc,
        best_score:sc,
        attempts:sp.attempts,
        medal:medalForScore(ch,sc),
        build_name:sp.build_name,
        archetype:sp.archetype,
        avatar_look:sp.avatar_look,
        submitted_at:new Date(Date.now()-(idx+1)*3600000*3).toISOString()
      };
    });

    const m=loadMock();
    const saved=m.entries[wk];
    const localRec=typeof weeklyRecord==='function'?weeklyRecord(wk):null;
    const myBest=saved||(localRec&&localRec.bestScore>0?{
      best_score:localRec.bestScore,
      attempts:Math.max(1,localRec.attempts||1),
      medal:localRec.bestMedal||medalForScore(ch,localRec.bestScore),
      build_name:(typeof S!=='undefined'&&S&&S.name)||'Your Build',
      archetype:typeof archName==='function'?archName():'',
      avatar_look:bestLook(),
      submitted_at:new Date(localRec.submittedAt||Date.now()).toISOString()
    }:null);

    if(myBest&&me){
      const cos=myCosmetics();
      rows.push({
        player_id:me.player_id,
        display_name:me.display_name,
        friend_code:me.friend_code,
        ...cos,
        challenge_id:ch.id,
        score:myBest.best_score,
        best_score:myBest.best_score,
        attempts:myBest.attempts||1,
        medal:myBest.medal||'',
        build_name:myBest.build_name||'Your Build',
        archetype:myBest.archetype||'',
        avatar_look:myBest.avatar_look||bestLook(),
        submitted_at:myBest.submitted_at||new Date().toISOString()
      });
    }

    rows.sort((a,b)=>(b.best_score-a.best_score)||(a.attempts-b.attempts)||String(a.submitted_at).localeCompare(String(b.submitted_at)));
    return rows.map((r,i)=>({rank:i+1,...r}));
  }

  function normRow(r){
    if(!r||typeof r!=='object')return r;
    const sc=r.best_score!=null?r.best_score:(r.score!=null?r.score:0);
    return{
      ...r,
      score:sc,
      best_score:sc,
      equipped_frame:r.equipped_frame||'',
      equipped_title:r.equipped_title||'',
      equipped_cosmetics:Array.isArray(r.equipped_cosmetics)?r.equipped_cosmetics.slice():[]
    };
  }

  async function refresh(weekId){
    const cur=currentWeekly();
    const wk=weekId||cur.weekId;
    state.weekId=wk;
    state.err='';state.loading=true;safeRender();
    try{
      const me=await safeProfile();
      if(!isMock()){
        try{
          const res=await rpc('get_weekly_leaderboard',{p_week_id:wk,p_limit:50,p_player_id:me.player_id});
          const entries=Array.isArray(res&&res.entries)?res.entries.map(normRow):[];
          state.board=entries;
          state.me=res&&res.me?normRow(res.me):null;
          state.total=(res&&res.total)||entries.length;
          return{entries:state.board,me:state.me,total:state.total};
        }catch(e){
          // Offline / cold-start fallback below
        }
      }
      const entries=mockEntriesForWeek(wk,me);
      state.board=entries;
      state.me=me?entries.find(x=>x.player_id===me.player_id)||null:null;
      state.total=entries.length;
      return{entries:state.board,me:state.me,total:state.total};
    }catch(e){
      state.err=String(e&&e.message||e);
      state.board=[];state.me=null;state.total=0;
      return{entries:[],me:null,total:0};
    }finally{
      state.loading=false;
      safeRender();
    }
  }

  async function submitResult(rec){
    if(blocked())return{ok:false,skipped:true};
    const r=rec||(typeof S!=='undefined'&&S&&S.weeklyResult)||null;
    if(!r||r.practice)return{ok:false,skipped:true};
    const score=Math.max(0,Math.round(r.score!=null?r.score:(r.bestScore||0)));
    const cur=currentWeekly();
    const wk=r.weekId||cur.weekId;
    const cid=r.challengeId||r.id||cur.id;
    const medal=r.medal||r.bestMedal||'';
    const buildName=r.build_name||((typeof S!=='undefined'&&S&&S.name)||'Prospect');
    const arch=r.archetype||(typeof archName==='function'&&typeof S!=='undefined'&&S?archName():'');
    const look=r.avatar_look||(typeof S!=='undefined'&&S&&S.look
      ?(typeof teamLook==='function'&&Array.isArray(S.nba)&&S.nba.length?teamLook(S.look,mainTeam()):S.look)
      :bestLook());

    const me=await safeProfile();
    if(!isMock()){
      try{
        const res=await rpc('submit_weekly_entry',{
          p_player_id:me.player_id,
          p_display_name:me.display_name,
          p_week_id:wk,
          p_challenge_id:cid,
          p_score:score,
          p_medal:medal,
          p_build_name:buildName,
          p_archetype:arch,
          p_avatar_look:look
        });
        if(res&&res.ok){
          if(typeof S!=='undefined'&&S&&S.weeklyResult===r){S.weeklyRank=res.rank;S.weeklySynced=1;}
          await refresh(wk);
          return res;
        }
        return res||{ok:false};
      }catch(e){
        // Fall through to local mock cache so result is still visible offline
      }
    }

    const m=loadMock();
    const prev=m.entries[wk];
    const nextAttempts=Math.min(WEEKLY_ATTEMPTS_MAX,(prev?prev.attempts:0)+1);
    const better=!prev||score>=prev.best_score;
    m.entries[wk]={
      best_score:prev?Math.max(prev.best_score,score):score,
      attempts:nextAttempts,
      medal:better?medal:(prev.medal||medal),
      build_name:better?buildName:(prev.build_name||buildName),
      archetype:better?arch:(prev.archetype||arch),
      avatar_look:better?look:(prev.avatar_look||look),
      submitted_at:new Date().toISOString()
    };
    saveMock(m);
    const entries=mockEntriesForWeek(wk,me);
    const mine=entries.find(x=>x.player_id===me.player_id)||null;
    state.weekId=wk;
    state.board=entries;
    state.me=mine;
    state.total=entries.length;
    if(typeof S!=='undefined'&&S&&S.weeklyResult===r&&mine){S.weeklyRank=mine.rank;S.weeklySynced=1;}
    safeRender();
    return{ok:true,mock:true,rank:mine?mine.rank:null,total:entries.length};
  }

  function open(tab){
    if(tab)state.tab=tab;
    state.err='';state.notice='';
    return refresh();
  }

  function boot(){
    if(blocked())return;
    state.weekId=currentWeekly().weekId;
  }

  return{state,configured,isMock,boot,open,refresh,submitResult};
})();
