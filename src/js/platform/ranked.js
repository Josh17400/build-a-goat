// ================= RANKED STARTING 5 PLATFORM CLIENT (RANKED) =================
// Live Supabase RPC client + ?dev=1 / offline mock + 18 handcrafted RANKED_BOTS fallback.
// Never makes network calls under Witness / REPLAY / SAVE_OFF. All local storage goes through Store.
const RANKED=(()=>{
  const MOCK_KEY='bag_ranked_mock';
  const DEF_SEEN_KEY='bag_rk_def_seen';
  let lastDefCheckAt=0;
  let defCheckPending=false;
  const state={
    tab:'squad', // 'squad'|'vault'|'match'|'ladder'|'defense'
    loading:false,
    busy:false,
    err:'',
    notice:'',
    rating:null,
    season:null,
    opponent:null,
    activeMatch:null,
    matchBox:null,
    gameIdx:0,
    eventIdx:0,
    speed:1,
    paused:false,
    autoCrunch:true,
    revealAll:false,
    scoutFlipped:false,
    matchup:null,
    chemResult:null,
    ladder:[],
    ladderMe:null,
    ladderTotal:0,
    defenseLog:[],
    unreadDefenses:{total:0,losses:0,latest:null},
    defenseShieldUntil:null,
    exhibitionMySquad:null,
    recentOppIds:[],
    vaultFilter:'all',
    inspectCardId:null,
    pressMsg:'',
    draftIds:null,
    slotPickIdx:null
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

  function cloneCards(cards,markHuman){
    return(Array.isArray(cards)?cards:[]).map((c,i)=>{
      const cp=JSON.parse(JSON.stringify(c));
      if(markHuman){cp.isAi=false;cp.id='hum_'+(cp.id||i);}
      return cp;
    });
  }

  function teamOvrOf(cards){
    if(!Array.isArray(cards)||!cards.length)return 85;
    const avg=cards.reduce((sum,c)=>{
      if(typeof cardDisplayedOvr==='function')return sum+cardDisplayedOvr(c);
      const pk=cardPeak(c)||{};
      const ov=pk.ovrDisplay!=null?pk.ovrDisplay:(typeof dsp==='function'?Math.round(dsp(pk.ovrRaw||75)):85);
      return sum+ov;
    },0)/cards.length;
    return clamp(Math.round(avg),40,104);
  }

  function refreshLocalRating(){
    const r=rankedSeasonInfo();
    state.rating=r;
    state.season=r;
    return r;
  }

  function normChem(v){
    const def=typeof CHEM_START==='number'?CHEM_START:50;
    if(v==null||v==='')return def;
    const n=parseInt(v,10);
    if(!isFinite(n))return def;
    if(n<0)return clamp(Math.round(50+n*5),0,100);
    return clamp(n,0,100);
  }

  // ---------- ?dev=1 / offline mock human rivals & defense log ----------
  function buildSeedRivals(){
    const bots=typeof RANKED_BOTS!=='undefined'&&Array.isArray(RANKED_BOTS)?RANKED_BOTS:[];
    const pickBot=(id,fb)=>bots.find(b=>b.id===id)||bots[fb]||bots[0];
    const specs=[
      {player_id:'rk_demo_1',display_name:'CoachK23',friend_code:'HOOP23',mmr:1585,peak_mmr:1610,wins:28,losses:6,human_games:34,botId:'bot_clutch_l',fb:17,chemistry:80,style_id:'iso',
        equipped_frame:'crown',equipped_title:'immortal_title',equipped_cosmetics:['aura','iced'],
        avatar_look:{skin:5,hair:1,hc:0,fh:3,face:0,head:1,arms:0,jew:1,guard:0,jer:0,trim:0,js:0,num:23}},
      {player_id:'rk_demo_2',display_name:'SplashBro99',friend_code:'SPLS99',mmr:1470,peak_mmr:1495,wins:22,losses:8,human_games:30,botId:'bot_fiveout_l',fb:5,chemistry:70,style_id:'space',
        equipped_frame:'obsidian',equipped_title:'untouchable',equipped_cosmetics:['goldband','pendant'],
        avatar_look:{skin:2,hair:3,hc:1,fh:2,face:0,head:0,arms:1,jew:0,guard:0,jer:2,trim:1,js:0,num:30}},
      {player_id:'rk_demo_3',display_name:'RimRunner88',friend_code:'DUNK88',mmr:1365,peak_mmr:1390,wins:17,losses:9,human_games:26,botId:'bot_towers_l',fb:14,chemistry:60,style_id:'towers',
        equipped_frame:'prism',equipped_title:'paint_owner',equipped_cosmetics:['visor','captain'],
        avatar_look:{skin:6,hair:6,hc:0,fh:1,face:0,head:0,arms:2,jew:0,guard:0,jer:4,trim:2,js:1,num:34}},
      {player_id:'rk_demo_4',display_name:'BucketsDaily',friend_code:'BUCK44',mmr:1215,peak_mmr:1240,wins:12,losses:8,human_games:20,botId:'bot_orchestra_a',fb:10,chemistry:50,style_id:'motion',
        equipped_frame:'foil',equipped_title:'clutch',equipped_cosmetics:['patch'],
        avatar_look:{skin:3,hair:2,hc:0,fh:0,face:1,head:0,arms:0,jew:0,guard:0,jer:1,trim:0,js:0,num:7}},
      {player_id:'rk_demo_5',display_name:'MotorCityGM',friend_code:'WALL90',mmr:1085,peak_mmr:1110,wins:9,losses:7,human_games:16,botId:'bot_motor_a',fb:7,chemistry:40,style_id:'grind',
        equipped_frame:'allstar',equipped_title:'floor',equipped_cosmetics:['recspecs'],
        avatar_look:{skin:4,hair:4,hc:0,fh:4,face:0,head:0,arms:0,jew:1,guard:0,jer:3,trim:1,js:0,num:1}},
      {player_id:'rk_demo_6',display_name:'BlacktopAce',friend_code:'ACE101',mmr:965,peak_mmr:1010,wins:6,losses:8,human_games:14,botId:'bot_asphalt_c',fb:0,chemistry:30,style_id:'showtime',
        equipped_frame:'varsity',equipped_title:'gym',equipped_cosmetics:['tape'],
        avatar_look:{skin:1,hair:5,hc:2,fh:0,face:0,head:0,arms:1,jew:0,guard:0,jer:5,trim:0,js:0,num:11}}
    ];
    return specs.map(sp=>{
      const b=pickBot(sp.botId,sp.fb);
      const squad=b?cloneCards(b.cards,true):[];
      return{
        ...sp,
        style:b?b.style:'All-Time Starting 5',
        squad,
        team_ovr:teamOvrOf(squad)
      };
    });
  }

  function normDefenseRow(d){
    if(!d||typeof d!=='object')return d;
    const defended=d.defended!=null?!!d.defended:(d.defense_won!=null?!!d.defense_won:!d.challenger_won);
    const defWins=d.defWins!=null?d.defWins:(d.wins_b!=null?d.wins_b:(defended?4:2));
    const attWins=d.attWins!=null?d.attWins:(d.wins_a!=null?d.wins_a:(defended?2:4));
    return{
      ...d,
      defended,
      defense_won:defended,
      challenger_won:!defended,
      defWins,
      attWins,
      wins_a:attWins,
      wins_b:defWins,
      score:d.score||`${defWins}-${attWins}`,
      equipped_frame:d.equipped_frame||d.challenger_frame||'',
      equipped_title:d.equipped_title||d.challenger_title||'',
      equipped_cosmetics:Array.isArray(d.equipped_cosmetics)?d.equipped_cosmetics.slice():(Array.isArray(d.challenger_cosmetics)?d.challenger_cosmetics.slice():[]),
      avatar_look:d.avatar_look||bestLook()
    };
  }

  function loadMock(){
    const m=Store.obj(MOCK_KEY);
    if(!Array.isArray(m.matches))m.matches=[];
    if(!Array.isArray(m.defense)){
      const rivals=buildSeedRivals();
      const now=Date.now();
      m.defense=[
        normDefenseRow({id:'def_demo_1',season_id:utcWeekKey(),challenger_id:rivals[4].player_id,challenger_name:rivals[4].display_name,challenger_frame:rivals[4].equipped_frame,challenger_title:rivals[4].equipped_title,equipped_cosmetics:rivals[4].equipped_cosmetics,avatar_look:rivals[4].avatar_look,challenger_mmr:rivals[4].mmr,challenger_won:false,defense_won:true,wins_a:2,wins_b:4,summary:{mvp:{name:'Your Starting 5',ppg:26.4}},created_at:new Date(now-3600000*4).toISOString()}),
        normDefenseRow({id:'def_demo_2',season_id:utcWeekKey(),challenger_id:rivals[3].player_id,challenger_name:rivals[3].display_name,challenger_frame:rivals[3].equipped_frame,challenger_title:rivals[3].equipped_title,equipped_cosmetics:rivals[3].equipped_cosmetics,avatar_look:rivals[3].avatar_look,challenger_mmr:rivals[3].mmr,challenger_won:true,defense_won:false,wins_a:4,wins_b:3,summary:{mvp:{name:'Chris Nash',ppg:24.8}},created_at:new Date(now-3600000*14).toISOString()}),
        normDefenseRow({id:'def_demo_3',season_id:utcWeekKey(),challenger_id:rivals[5].player_id,challenger_name:rivals[5].display_name,challenger_frame:rivals[5].equipped_frame,challenger_title:rivals[5].equipped_title,equipped_cosmetics:rivals[5].equipped_cosmetics,avatar_look:rivals[5].avatar_look,challenger_mmr:rivals[5].mmr,challenger_won:false,defense_won:true,wins_a:1,wins_b:4,summary:{mvp:{name:'Your Starting 5',ppg:29.1}},created_at:new Date(now-3600000*28).toISOString()})
      ];
    }
    return m;
  }
  function saveMock(m){Store.setJson(MOCK_KEY,m);}

  function formatBotOpponent(bot){
    const squad=cloneCards(bot.cards,false);
    const mmr=bot.mmr||1000;
    const styleId=bot.styleKey||(squad.length===5&&typeof rateRankedSquad==='function'?rateRankedSquad(squad).style:'hybrid');
    const chem=bot.chem!=null?normChem(bot.chem):(bot.band==='l'?78:bot.band==='a'?68:bot.band==='c'?60:50);
    return{
      player_id:null,
      bot_id:bot.id,
      display_name:bot.name,
      identity:bot.identity||bot.name,
      style:bot.style||'Curated AI Starting 5',
      style_id:styleId,
      chemistry:chem,
      mmr,
      division:divisionOf(mmr),
      isAi:true,
      squad,
      team_ovr:bot.teamOvr!=null?bot.teamOvr:teamOvrOf(squad),
      equipped_frame:bot.band==='l'?'foil':bot.band==='a'?'allstar':bot.band==='c'?'varsity':'hardwood',
      equipped_title:bot.band==='l'?'champ':bot.band==='a'?'floor':'',
      equipped_cosmetics:[]
    };
  }

  function formatHumanOpponent(o){
    const squad=Array.isArray(o.squad)?cloneCards(o.squad,false):[];
    const mmr=Math.max(100,parseInt(o.mmr,10)||1000);
    const styleId=o.style_id||(squad.length===5&&typeof rateRankedSquad==='function'?rateRankedSquad(squad).style:'hybrid');
    const chemistry=normChem(o.chemistry);
    return{
      player_id:o.player_id,
      bot_id:null,
      display_name:o.display_name||'Challenger',
      friend_code:o.friend_code||'',
      style:o.style||'Human Starting 5',
      style_id:styleId,
      chemistry,
      mmr,
      division:divisionOf(mmr),
      isAi:false,
      squad,
      team_ovr:o.team_ovr||teamOvrOf(squad),
      equipped_frame:o.equipped_frame||'',
      equipped_title:o.equipped_title||'',
      equipped_cosmetics:Array.isArray(o.equipped_cosmetics)?o.equipped_cosmetics.slice():[]
    };
  }

  function rememberOpp(id){
    if(!id)return;
    state.recentOppIds=[id,...state.recentOppIds.filter(x=>x!==id)].slice(0,12);
  }

  // Builds a legal 5-man Exhibition squad from owned cards + loaner starters from RANKED_BOTS
  function exhibitionSquad(){
    const active=rankedSquadCards();
    if(active.length===5)return active;
    const all=rankCardList();
    const chosen=[];
    const seen=new Set();
    const sq=rankedSquad();
    for(const id of sq.ids){
      const c=all.find(x=>x&&x.id===id);
      if(c&&!seen.has(c.id)&&chosen.length<5){seen.add(c.id);chosen.push(c);}
    }
    for(const c of all){
      if(c&&c.id&&!seen.has(c.id)&&chosen.length<5){seen.add(c.id);chosen.push(c);}
    }
    if(chosen.length<5&&typeof RANKED_BOTS!=='undefined'&&RANKED_BOTS.length){
      const usedPos=new Set(chosen.map(c=>(cardPeak(c)&&cardPeak(c).pos)||''));
      const pool=RANKED_BOTS[0].cards.slice();
      const ordered=[...pool.filter(c=>!usedPos.has(cardPeak(c).pos)),...pool.filter(c=>usedPos.has(cardPeak(c).pos))];
      for(const loan of ordered){
        if(chosen.length>=5)break;
        const cp=JSON.parse(JSON.stringify(loan));
        cp.id='loaner_'+cp.id;
        cp.isLoaner=true;
        chosen.push(cp);
      }
    }
    if(chosen.length===5)return autoFitSquad(chosen).cards;
    return chosen;
  }

  function mockBuildLadder(me){
    const r=refreshLocalRating();
    const rivals=buildSeedRivals();
    const rows=rivals.map(rv=>({
      player_id:rv.player_id,
      display_name:rv.display_name,
      friend_code:rv.friend_code,
      avatar_look:rv.avatar_look,
      equipped_frame:rv.equipped_frame,
      equipped_title:rv.equipped_title,
      equipped_cosmetics:rv.equipped_cosmetics,
      mmr:rv.mmr,
      peak_mmr:rv.peak_mmr,
      wins:rv.wins,
      losses:rv.losses,
      human_games:rv.human_games,
      team_ovr:rv.team_ovr,
      division:divisionOf(rv.mmr)
    }));
    if(me){
      const cos=myCosmetics();
      const myCards=rankedSquadCards();
      rows.push({
        player_id:me.player_id,
        display_name:me.display_name,
        friend_code:me.friend_code,
        avatar_look:bestLook(),
        ...cos,
        mmr:r.mmr,
        peak_mmr:r.peakMmr,
        wins:r.wins,
        losses:r.losses,
        human_games:r.humanGames,
        team_ovr:myCards.length===5?teamOvrOf(myCards):null,
        division:r.division
      });
    }
    rows.sort((a,b)=>(b.mmr-a.mmr)||(b.human_games-a.human_games)||String(a.player_id).localeCompare(String(b.player_id)));
    const entries=rows.map((x,i)=>({rank:i+1,...x}));
    return{entries,me:me?entries.find(x=>x.player_id===me.player_id)||null:null,total:entries.length};
  }

  // ---------- public methods ----------
  async function syncSquad(){
    const cards=rankedSquadCards();
    if(cards.length!==5){
      state.err='Assign 5 eligible GOAT-difficulty cards to your Starting 5 first.';
      safeRender();
      return{ok:false,error:state.err};
    }
    if(typeof isCardRankedEligible==='function'&&!cards.every(isCardRankedEligible)){
      state.err='All 5 Rated starters must be GOAT-difficulty cards (Legacy HOF cards are Exhibition-only).';
      safeRender();
      return{ok:false,error:state.err};
    }
    const chemVal=typeof squadChemistry==='function'?squadChemistry().value:50;
    const rated=typeof rateRankedSquad==='function'?rateRankedSquad(cards,{chemistry:chemVal}):null;
    const styleId=(rated&&rated.style)||'hybrid';
    const engineV=typeof RANKED_ENGINE_V!=='undefined'?RANKED_ENGINE_V:2;
    const teamOvr=teamOvrOf(cards);
    refreshLocalRating();
    if(isMock()){
      const m=loadMock();
      m.squad={ids:cards.map(c=>c.id),team_ovr:teamOvr,engine_version:engineV,style_id:styleId,chemistry:chemVal,updated_at:new Date().toISOString()};
      saveMock(m);
      return{ok:true,mock:true,teamOvr,engineV,styleId,chemistry:chemVal,count:5};
    }
    try{
      const me=await safeProfile();
      const res=await rpc('save_ranked_squad',{
        p_player_id:me.player_id,
        p_squad:cards,
        p_team_ovr:teamOvr,
        p_engine_version:engineV,
        p_style_id:styleId,
        p_chemistry:chemVal
      });
      return res||{ok:true,teamOvr,engineV,styleId,chemistry:chemVal,count:5};
    }catch(e){
      const m=loadMock();
      m.squad={ids:cards.map(c=>c.id),team_ovr:teamOvr,engine_version:engineV,style_id:styleId,chemistry:chemVal,updated_at:new Date().toISOString()};
      saveMock(m);
      return{ok:true,offline:true,teamOvr,engineV,styleId,chemistry:chemVal,count:5,error:String(e&&e.message||e)};
    }
  }

  async function findOpponent(isExhibition){
    if(state.busy)return state.opponent;
    state.busy=true;state.err='';state.notice='';
    const r=refreshLocalRating();
    safeRender();
    try{
      const me=await safeProfile();
      const myCards=isExhibition?exhibitionSquad():rankedSquadCards();
      const myOvr=myCards.length===5?teamOvrOf(myCards):null;
      const engineV=typeof RANKED_ENGINE_V!=='undefined'?RANKED_ENGINE_V:2;
      let opp=null;
      if(isExhibition){
        opp=formatBotOpponent(pickRankedBot(r.mmr,state.recentOppIds,myOvr));
      }else if(!isMock()){
        try{
          const res=await rpc('find_ranked_opponent',{
            p_player_id:me.player_id,
            p_season_id:r.week,
            p_mmr:r.mmr,
            p_exclude_ids:state.recentOppIds,
            p_team_ovr:myOvr,
            p_engine_version:engineV
          });
          if(res&&res.found&&res.opponent&&Array.isArray(res.opponent.squad)&&res.opponent.squad.length===5){
            const cand=formatHumanOpponent(res.opponent);
            if(myOvr==null||Math.abs((cand.team_ovr||85)-myOvr)<=12)opp=cand;
          }
        }catch(e){
          // Offline / cold-start fallback below
        }
        if(!opp)opp=formatBotOpponent(pickRankedBot(r.mmr,state.recentOppIds,myOvr));
      }else{
        const rivals=buildSeedRivals();
        const rec=new Set(state.recentOppIds);
        const candidates=rivals
          .filter(rv=>!rec.has(rv.player_id)&&Math.abs(rv.mmr-r.mmr)<=260&&(myOvr==null||Math.abs((rv.team_ovr||85)-myOvr)<=12))
          .sort((a,b)=>Math.abs(a.mmr-r.mmr)-Math.abs(b.mmr-r.mmr));
        if(candidates.length){
          opp=formatHumanOpponent(candidates[0]);
        }else{
          opp=formatBotOpponent(pickRankedBot(r.mmr,state.recentOppIds,myOvr));
        }
      }
      rememberOpp(opp.player_id||opp.bot_id);
      opp.isExhibition=!!isExhibition;
      opp.isRevenge=false;
      state.opponent=opp;
      state.exhibitionMySquad=isExhibition?myCards:null;
      state.matchup=myCards.length===5&&typeof rateRankedSquad==='function'&&typeof matchupSummary==='function'
        ?matchupSummary(rateRankedSquad(myCards).style,opp.style_id||rateRankedSquad(opp.squad).style)
        :null;
      state.activeMatch=null;
      state.matchBox=null;
      state.gameIdx=0;
      state.eventIdx=0;
      state.speed=1;
      state.paused=false;
      state.revealAll=false;
      state.scoutFlipped=false;
      state.chemResult=null;
      state.tab='match';
      return opp;
    }catch(e){
      state.err=String(e&&e.message||e||'Could not find opponent');
      return null;
    }finally{
      state.busy=false;
      safeRender();
    }
  }

  function resolveRevengeOpponent(revengeRow){
    let row=revengeRow;
    if(typeof row==='string'&&Array.isArray(state.defenseLog)){
      row=state.defenseLog.find(x=>x&&(x.id===row||x.challenger_id===row))||null;
    }
    if(!row&&state.opponent)return state.opponent;
    if(!row)return null;
    const rivals=buildSeedRivals();
    const matchedRival=rivals.find(rv=>rv.player_id===row.challenger_id);
    if(Array.isArray(row.challenger_squad)&&row.challenger_squad.length===5){
      const o=formatHumanOpponent({
        player_id:row.challenger_id,
        display_name:row.challenger_name||'Challenger',
        mmr:row.challenger_mmr||1050,
        squad:row.challenger_squad,
        equipped_frame:row.challenger_frame||row.equipped_frame||'',
        equipped_title:row.challenger_title||row.equipped_title||'',
        equipped_cosmetics:row.challenger_cosmetics||row.equipped_cosmetics||[]
      });
      o.isRevenge=true;
      return o;
    }
    if(matchedRival){
      const o=formatHumanOpponent(matchedRival);
      o.isRevenge=true;
      return o;
    }
    const mmr=row.challenger_mmr||(state.rating?state.rating.mmr:1000);
    const bot=pickRankedBot(mmr,[]);
    return{
      player_id:row.challenger_id||null,
      bot_id:row.challenger_id?null:bot.id,
      display_name:row.challenger_name||bot.name,
      style:'Revenge Matchup',
      mmr,
      division:divisionOf(mmr),
      isAi:!row.challenger_id,
      isRevenge:true,
      squad:cloneCards(bot.cards,!!row.challenger_id),
      team_ovr:teamOvrOf(bot.cards),
      equipped_frame:row.challenger_frame||row.equipped_frame||'',
      equipped_title:row.challenger_title||row.equipped_title||'',
      equipped_cosmetics:Array.isArray(row.equipped_cosmetics)?row.equipped_cosmetics.slice():[]
    };
  }

  async function startSeries(mode,revengeRow){
    mode=mode||'rated';
    if(state.busy)return{ok:false,error:'Match in progress'};
    state.busy=true;state.err='';state.notice='';
    const seasonInfo=refreshLocalRating();
    safeRender();
    try{
      let mySquad=[];
      if(mode==='exhibition'){
        mySquad=exhibitionSquad();
        if(mySquad.length!==5){
          state.err='Unable to assemble an Exhibition Starting 5.';
          return{ok:false,error:state.err};
        }
      }else{
        if(typeof isRankedUnlocked==='function'&&!isRankedUnlocked()){
          state.err='Retire 5 GOAT-difficulty builds to unlock Rated Ranked Starting 5 (Exhibition Practice is open!).';
          return{ok:false,error:state.err};
        }
        mySquad=rankedSquadCards();
        if(mySquad.length!==5||(typeof isCardRankedEligible==='function'&&!mySquad.every(isCardRankedEligible))){
          state.err='Build a full 5-man GOAT-difficulty Starting 5 to play Rated series (Legacy HOF cards work in Exhibition Practice).';
          return{ok:false,error:state.err};
        }
      }

      let opp=null;
      if(mode==='revenge'){
        opp=resolveRevengeOpponent(revengeRow);
        if(opp)state.opponent=opp;
      }else{
        opp=state.opponent;
      }
      if(!opp||!Array.isArray(opp.squad)||opp.squad.length!==5){
        state.busy=false;
        opp=await findOpponent(mode==='exhibition');
        state.busy=true;
      }
      if(!opp||!Array.isArray(opp.squad)||opp.squad.length!==5){
        state.err='No opponent ready. Scout an opponent first.';
        return{ok:false,error:state.err};
      }

      if(mode!=='exhibition'){
        const eInfo=rankedEnergyInfo();
        if(eInfo.totalAvailable<=0){
          state.err=eInfo.weekLeft<=0
            ?'Weekly 35-series Ranked cap reached.'
            :'No Ranked games left today. Claim a bonus ticket or play Exhibition Practice!';
          return{ok:false,error:state.err};
        }
        const spent=consumeRankedEnergy(false);
        if(!spent||!spent.ok){
          state.err=(spent&&spent.error)||'No Ranked energy available.';
          return{ok:false,error:state.err};
        }
      }

      const me=await safeProfile();
      const salt=Date.now().toString(36)+'_'+Math.floor(Math.random()*1e6).toString(36);
      const matchId='rk_'+seedFrom(`${me.player_id}|${opp.player_id||opp.bot_id||'opp'}|${seasonInfo.week}|${salt}`).toString(36);
      const chemA=typeof squadChemistry==='function'?squadChemistry().value:50;
      const chemB=normChem(opp.chemistry);
      const series=simRankedSeries(matchId,mySquad,opp.squad,{chemA,chemB});
      const box=buildRankedSeriesBox(matchId,series,mySquad,opp.squad);
      const won=series.winner===0;
      const engineV=typeof RANKED_ENGINE_V!=='undefined'?RANKED_ENGINE_V:2;
      const resultDigest='v'+engineV+'_'+seedFrom(matchId+'|'+series.winsA+'-'+series.winsB+'|'+box.games.map(g=>g.scoreA+':'+g.scoreB).join(',')).toString(36);

      let elo=null,pp=null,newCosmetics=[],synced=false,chemResult=null;
      if(mode!=='exhibition'){
        const isAi=!!opp.isAi;
        const preEnergy=rankedEnergyInfo();
        const firstWinToday=won&&!preEnergy.firstWinDone;
        elo=calcRankedElo(seasonInfo.mmr,opp.mmr||1000,won,seasonInfo.humanGames,isAi);

        // Persist updated season stats via Store (RANK_SEASON_KEY), preserving chemistry fields
        const seaRaw=Store.obj(RANK_SEASON_KEY);
        const nextWins=seasonInfo.wins+(won?1:0);
        const nextLosses=seasonInfo.losses+(won?0:1);
        const nextHumanGames=seasonInfo.humanGames+(isAi?0:1);
        const nextStreak=won?seasonInfo.streak+1:0;
        const nextBestStreak=Math.max(seasonInfo.bestStreak,nextStreak);
        const nextTotalHumanWins=seasonInfo.totalHumanWins+(!isAi&&won?1:0);
        Store.setJson(RANK_SEASON_KEY,{
          ...seaRaw,
          week:seasonInfo.week,
          mmr:elo.nextMmr,
          peakMmr:Math.max(seasonInfo.peakMmr,elo.nextMmr),
          wins:nextWins,
          losses:nextLosses,
          humanGames:nextHumanGames,
          streak:nextStreak,
          bestStreak:nextBestStreak,
          totalHumanWins:nextTotalHumanWins
        });

        // Update dynamic locker-room chemistry (never farmed in Exhibition or hurt by offline defense)
        if(typeof applySeriesChemistry==='function'){
          chemResult=applySeriesChemistry(won,series.games,matchId);
        }

        // Mark first-win-of-day and daily AI counter in RANK_ENERGY_KEY
        const eRaw=rankedEnergyRaw();
        let eDirty=false;
        if(won&&eRaw.firstWinDay!==eRaw.day){eRaw.firstWinDay=eRaw.day;eDirty=true;}
        if(isAi){eRaw.aiUsed=Math.min(RANKED_AI_DAY,(eRaw.aiUsed||0)+1);eDirty=true;}
        if(eDirty)Store.setJson(RANK_ENERGY_KEY,eRaw);

        // Award Prism Points
        const nextDiv=divisionOf(elo.nextMmr);
        pp=awardRankedSeriesPP(won,nextDiv.key,isAi,firstWinToday);

        // Increment per-card human Ranked win counter (for Tiers 7-9 win gates)
        if(!isAi&&won){
          recordCardRankedWins(mySquad.map(c=>c.id));
        }

        // Record prestige milestone progress & evaluate cosmetic unlocks
        if(!globalThis.__io&&typeof evaluateCosmetics==='function'){
          const cosRes=evaluateCosmetics({
            type:'ranked_match',
            isAi,
            won,
            mmr:elo.nextMmr,
            division:nextDiv.key
          });
          if(cosRes&&Array.isArray(cosRes.newlyUnlocked))newCosmetics=cosRes.newlyUnlocked;
        }

        const summary={
          mode,
          engineV,
          styleA:series.teamA?series.teamA.style:'hybrid',
          styleB:series.teamB?series.teamB.style:'hybrid',
          mvp:box.mvp?{name:box.mvp.name,slot:box.mvp.slot,ppg:box.mvp.ppg,rpg:box.mvp.rpg,apg:box.mvp.apg}:null,
          games:box.games.map(g=>[g.scoreA,g.scoreB])
        };

        if(!isMock()){
          try{
            const res=await rpc('submit_ranked_match',{
              p_player_id:me.player_id,
              p_season_id:seasonInfo.week,
              p_opponent_id:isAi?null:opp.player_id,
              p_bot_id:isAi?(opp.bot_id||'bot_asphalt_a'):null,
              p_challenger_won:won,
              p_wins_a:series.winsA,
              p_wins_b:series.winsB,
              p_mmr_delta:elo.delta,
              p_summary:summary,
              p_engine_version:engineV,
              p_match_seed:matchId,
              p_chem_a:chemA,
              p_chem_b:chemB,
              p_result_digest:resultDigest
            });
            if(res&&res.ok)synced=true;
          }catch(e){
            // Keep local progression intact if offline
          }
        }else{
          const m=loadMock();
          m.matches.unshift({
            id:matchId,season_id:seasonInfo.week,opponent_name:opp.display_name,is_ai:isAi,
            won,wins_a:series.winsA,wins_b:series.winsB,mmr_delta:elo.delta,mmr_after:elo.nextMmr,
            pp:pp.total,engine_version:engineV,chem_a:chemA,chem_b:chemB,result_digest:resultDigest,
            created_at:new Date().toISOString()
          });
          m.matches=m.matches.slice(0,30);
          saveMock(m);
          synced=true;
        }
        refreshLocalRating();
        state.ladder=[];
      }

      state.activeMatch={
        matchId,
        engineV,
        mode,
        isAi:!!opp.isAi,
        opponent:opp,
        mySquad,
        oppSquad:opp.squad,
        series,
        matchup:series.matchup||null,
        chemA,
        chemB,
        chemResult,
        resultDigest,
        elo,
        pp,
        won,
        winsA:series.winsA,
        winsB:series.winsB,
        newCosmetics,
        synced
      };
      state.matchBox=box;
      state.matchup=series.matchup||null;
      state.chemResult=chemResult;
      state.gameIdx=0;
      state.eventIdx=0;
      state.speed=1;
      state.paused=false;
      state.revealAll=false;
      state.tab='match';
      return{ok:true,match:state.activeMatch,box};
    }catch(e){
      state.err=String(e&&e.message||e||'Could not run series');
      return{ok:false,error:state.err};
    }finally{
      state.busy=false;
      safeRender();
    }
  }

  async function loadLadder(){
    const r=refreshLocalRating();
    state.err='';state.loading=true;safeRender();
    try{
      const me=await safeProfile();
      if(!isMock()){
        try{
          const res=await rpc('get_ranked_leaderboard',{p_season_id:r.week,p_limit:50,p_player_id:me.player_id});
          const entries=Array.isArray(res&&res.entries)?res.entries.map(x=>({
            ...x,
            equipped_frame:x.equipped_frame||'',
            equipped_title:x.equipped_title||'',
            equipped_cosmetics:Array.isArray(x.equipped_cosmetics)?x.equipped_cosmetics:[],
            division:divisionOf(x.mmr)
          })):[];
          const myRow=res&&res.me?{...res.me,division:divisionOf(res.me.mmr)}:null;
          state.ladder=entries;
          state.ladderMe=myRow;
          state.ladderTotal=(res&&res.total)||entries.length;
          return entries;
        }catch(e){
          // Fall back to mock ladder if offline or RPC not yet deployed
        }
      }
      const mk=mockBuildLadder(me);
      state.ladder=mk.entries;
      state.ladderMe=mk.me;
      state.ladderTotal=mk.total;
      return state.ladder;
    }catch(e){
      state.err=String(e&&e.message||e);
      state.ladder=[];state.ladderMe=null;state.ladderTotal=0;
      return state.ladder;
    }finally{
      state.loading=false;
      safeRender();
    }
  }

  function readDefenseSeen(){
    const raw=Store.obj(DEF_SEEN_KEY);
    const seenAt=typeof raw.seenAt==='number'&&isFinite(raw.seenAt)?raw.seenAt:0;
    const seenIds=Array.isArray(raw.seenIds)?raw.seenIds.map(x=>String(x||'')).filter(Boolean):[];
    return{seenAt,seenIds};
  }

  function computeUnreadDefenses(rows){
    const list=Array.isArray(rows)?rows:[];
    const{seenAt,seenIds}=readDefenseSeen();
    const seenSet=new Set(seenIds);
    let total=0,losses=0,latest=null,latestTs=-1;
    for(const r of list){
      if(!r||typeof r!=='object')continue;
      const id=r.id!=null?String(r.id):'';
      if(id&&seenSet.has(id))continue;
      const ts=r.created_at?Date.parse(r.created_at):NaN;
      if(seenAt&&(!isFinite(ts)||ts<=seenAt))continue;
      total++;
      if(!r.defended)losses++;
      const cmp=isFinite(ts)?ts:0;
      if(!latest||cmp>latestTs){latest=r;latestTs=cmp;}
    }
    return{total,losses,latest};
  }

  function persistDefensesSeen(rows){
    const prev=readDefenseSeen();
    const list=Array.isArray(rows)?rows:[];
    const idSet=new Set(prev.seenIds);
    let maxTs=prev.seenAt||0;
    for(const r of list){
      if(!r||typeof r!=='object')continue;
      if(r.id!=null)idSet.add(String(r.id));
      const ts=r.created_at?Date.parse(r.created_at):NaN;
      if(isFinite(ts)&&ts>maxTs)maxTs=ts;
    }
    const latest=state.unreadDefenses&&state.unreadDefenses.latest;
    if(latest&&latest.id!=null){
      idSet.add(String(latest.id));
      const lts=latest.created_at?Date.parse(latest.created_at):NaN;
      if(isFinite(lts)&&lts>maxTs)maxTs=lts;
    }
    const seenAt=maxTs>0?maxTs:Date.now();
    const seenIds=Array.from(idSet).slice(-50);
    Store.setJson(DEF_SEEN_KEY,{seenAt,seenIds});
  }

  function mockDefenseShieldUntil(rows,mockObj){
    const now=Date.now();
    if(mockObj&&mockObj.defenseShieldUntil){
      const ts=Date.parse(mockObj.defenseShieldUntil);
      if(isFinite(ts)&&ts>now)return new Date(ts).toISOString();
    }
    if(!Array.isArray(rows)||!rows.length)return null;
    let best=0;
    for(const r of rows){
      if(!r||!r.created_at)continue;
      const ts=Date.parse(r.created_at);
      if(!isFinite(ts))continue;
      const dur=r.defended?30*60*1000:4*60*60*1000;
      const until=ts+dur;
      if(until>now&&until>best)best=until;
    }
    return best>now?new Date(best).toISOString():null;
  }

  function parseShieldUntil(status){
    const s=Array.isArray(status)?status[0]:status;
    if(!s||typeof s!=='object')return null;
    const raw=s.defense_shield_until||s.shield_until||s.until||null;
    if(raw){
      const ts=Date.parse(raw);
      if(isFinite(ts))return new Date(ts).toISOString();
    }
    const rem=Number(s.shield_remaining_seconds||s.remaining_seconds||0);
    if(isFinite(rem)&&rem>0)return new Date(Date.now()+rem*1000).toISOString();
    return null;
  }

  function formatShieldLabel(ms){
    const mins=Math.max(1,Math.ceil(ms/60000));
    const h=Math.floor(mins/60),m=mins%60;
    if(h>0)return m>0?`${h}h ${m}m`:`${h}h`;
    return`${m}m`;
  }

  function defenseAlert(){
    return state.unreadDefenses||{total:0,losses:0,latest:null};
  }

  function shieldInfo(){
    const until=state.defenseShieldUntil||null;
    if(!until)return{active:false,until:null,label:''};
    const ms=Date.parse(until)-Date.now();
    if(!isFinite(ms)||ms<=0)return{active:false,until:null,label:''};
    return{active:true,until,label:formatShieldLabel(ms)};
  }

  function markDefensesSeen(){
    persistDefensesSeen(state.defenseLog);
    state.unreadDefenses={total:0,losses:0,latest:null};
    safeRender();
    return state.unreadDefenses;
  }

  async function fetchDefenseData(me){
    if(!isMock()){
      try{
        const[logRes,statRes]=await Promise.allSettled([
          rpc('get_ranked_defense_log',{p_player_id:me.player_id,p_limit:20}),
          rpc('get_ranked_defense_status',{p_player_id:me.player_id})
        ]);
        if(logRes.status==='fulfilled'&&Array.isArray(logRes.value)){
          const rows=logRes.value.map(normDefenseRow);
          const shieldUntil=statRes.status==='fulfilled'?parseShieldUntil(statRes.value):state.defenseShieldUntil;
          return{rows,shieldUntil};
        }
      }catch(e){
        // Fall back to mock defense log if offline
      }
    }
    const m=loadMock();
    const rows=m.defense.map(normDefenseRow);
    return{rows,shieldUntil:mockDefenseShieldUntil(rows,m)};
  }

  async function checkDefenses(force){
    if(blocked())return state.unreadDefenses;
    const now=Date.now();
    if(!force&&(defCheckPending||(lastDefCheckAt&&now-lastDefCheckAt<60000))){
      return state.unreadDefenses;
    }
    defCheckPending=true;
    lastDefCheckAt=now;
    try{
      const me=await safeProfile();
      const{rows,shieldUntil}=await fetchDefenseData(me);
      const prevUnread=state.unreadDefenses||{total:0,losses:0,latest:null};
      const prevLatestId=prevUnread.latest&&prevUnread.latest.id!=null?String(prevUnread.latest.id):'';
      const prevShield=state.defenseShieldUntil||null;
      state.defenseLog=rows;
      state.defenseShieldUntil=shieldUntil||null;
      const nextUnread=state.tab==='defense'?{total:0,losses:0,latest:null}:computeUnreadDefenses(rows);
      if(state.tab==='defense')persistDefensesSeen(rows);
      state.unreadDefenses=nextUnread;
      const nextLatestId=nextUnread.latest&&nextUnread.latest.id!=null?String(nextUnread.latest.id):'';
      const changed=
        prevUnread.total!==nextUnread.total||
        prevUnread.losses!==nextUnread.losses||
        prevLatestId!==nextLatestId||
        prevShield!==state.defenseShieldUntil;
      if(changed)safeRender();
      return state.unreadDefenses;
    }catch(e){
      return state.unreadDefenses;
    }finally{
      defCheckPending=false;
    }
  }

  async function loadDefenseLog(){
    refreshLocalRating();
    state.err='';state.loading=true;safeRender();
    try{
      const me=await safeProfile();
      lastDefCheckAt=Date.now();
      const{rows,shieldUntil}=await fetchDefenseData(me);
      state.defenseLog=rows;
      state.defenseShieldUntil=shieldUntil||null;
      if(state.tab==='defense'){
        persistDefensesSeen(rows);
        state.unreadDefenses={total:0,losses:0,latest:null};
      }else{
        state.unreadDefenses=computeUnreadDefenses(rows);
      }
      return state.defenseLog;
    }catch(e){
      state.err=String(e&&e.message||e);
      state.defenseLog=[];
      return state.defenseLog;
    }finally{
      state.loading=false;
      safeRender();
    }
  }

  async function applyLoadout(slotIdx){
    if(typeof loadRankedLoadout!=='function')return{ok:false,error:'Loadouts unavailable'};
    const res=loadRankedLoadout(slotIdx);
    if(!res||!res.ok){
      state.err=(res&&res.error)||'Could not load Starting 5 preset.';
      safeRender();
      return res||{ok:false,error:state.err};
    }
    state.err='';
    state.draftIds=res.ids.slice();
    state.slotPickIdx=null;
    const myCards=rankedSquadCards();
    if(state.opponent&&myCards.length===5&&typeof rateRankedSquad==='function'&&typeof matchupSummary==='function'){
      state.matchup=matchupSummary(
        rateRankedSquad(myCards).style,
        state.opponent.style_id||rateRankedSquad(state.opponent.squad).style
      );
    }
    state.notice=`Loaded "${res.name}" Starting 5!`;
    safeRender();
    try{await syncSquad();}catch(e){}
    return{...res,matchup:state.matchup};
  }

  function doubleActiveMatchPP(){
    const m=state.activeMatch;
    if(!m||m.mode==='exhibition'||m.ppDoubled)return{ok:false};
    const amt=(m.pp&&typeof m.pp.total==='number')?m.pp.total:(typeof m.ppEarned==='number'?m.ppEarned:0);
    if(amt<=0)return{ok:false};
    addPrismPoints(amt);
    m.ppDoubled=true;
    m.ppDoubledBonus=amt;
    state.notice='Doubled Ranked Prism Points (+'+amt+' PP)!';
    safeRender();
    return{ok:true,added:amt,total:amt*2};
  }

  function refresh(){
    refreshLocalRating();
    if(state.tab==='ladder')return loadLadder();
    if(state.tab==='defense')return loadDefenseLog();
    safeRender();
    return Promise.resolve(state.rating);
  }

  function open(tab){
    if(tab)state.tab=tab;
    state.err='';state.notice='';
    refreshLocalRating();
    return refresh();
  }

  function boot(){
    if(blocked())return;
    refreshLocalRating();
  }

  return{
    state,configured,isMock,boot,open,refresh,
    syncSquad,findOpponent,startSeries,loadLadder,loadDefenseLog,exhibitionSquad,
    checkDefenses,markDefensesSeen,defenseAlert,shieldInfo,doubleActiveMatchPP,applyLoadout
  };
})();
