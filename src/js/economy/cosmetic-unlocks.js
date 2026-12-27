// ---------- Prestige Cosmetic Unlocks & Loadout (100% milestone-only over Store) ----------
// Keys: `bag_cosmetics`, `bag_loadout`, `bag_milestones`. Pure rules over Store.
const COSMETICS_KEY='bag_cosmetics';
const LOADOUT_KEY='bag_loadout';
const MILESTONES_KEY='bag_milestones';

function milestoneProgress(){
  const raw=Store.obj(MILESTONES_KEY);
  return{
    careers:raw.careers||0,
    proHofCareers:raw.proHofCareers||0,
    hofCareers:raw.hofCareers||0,
    hofGoats:raw.hofGoats||0,
    collegeTourneys:raw.collegeTourneys||0,
    cinderellaMop:raw.cinderellaMop||0,
    arcadeDays:raw.arcadeDays||0,
    weeklyGolds:raw.weeklyGolds||0,
    rankedHumanSeries:raw.rankedHumanSeries||0,
    rankedHumanWins:raw.rankedHumanWins||0,
    rankedWinStreak:raw.rankedWinStreak||0,
    rankedBestWinStreak:raw.rankedBestWinStreak||0,
    rankedDiamond:!!raw.rankedDiamond,
    rankedLegendWeeks:raw.rankedLegendWeeks||0,
    rankedGoatWeeks:raw.rankedGoatWeeks||0,
    hofChampsSingle:raw.hofChampsSingle||0,
    hofAllStarsSingle:raw.hofAllStarsSingle||0,
    hofDpoySingle:raw.hofDpoySingle||0,
    hofScoring:!!raw.hofScoring,
    hofDpoy:!!raw.hofDpoy,
    hofFmvps:raw.hofFmvps||0,
    hofGwSingle:raw.hofGwSingle||0,
    hofCaptain5:!!raw.hofCaptain5,
    proHofSixMoy:!!raw.proHofSixMoy,
    floor10Apg:!!raw.floor10Apg
  };
}

function hasLegacyHofEntry(){
  if(typeof hallList!=='function')return false;
  return hallList().some(x=>x&&(x.diff==='hof'||x.diff==='goat'));
}

function cosmeticHave(){
  const raw=Store.obj(COSMETICS_KEY);
  if(!raw.founder&&!globalThis.__io&&hasLegacyHofEntry()){
    raw.founder=Date.now();
    Store.setJson(COSMETICS_KEY,raw);
  }
  return raw;
}

function cosmeticLoadout(){
  const have=cosmeticHave();
  const raw=Store.obj(LOADOUT_KEY);
  const frame=raw.frame&&have[raw.frame]&&COSMETIC_BY_ID[raw.frame]?.cat==='frame'?raw.frame:null;
  const title=raw.title&&have[raw.title]&&COSMETIC_BY_ID[raw.title]?.cat==='title'?raw.title:null;
  const avatar=Array.isArray(raw.avatar)?raw.avatar.filter(id=>have[id]&&COSMETIC_BY_ID[id]?.cat==='avatar'):[];
  return{frame,title,avatar};
}

function equipCosmetic(cat,id,on){
  if(!['frame','title','avatar'].includes(cat))return{ok:false,reason:'invalid_cat'};
  const have=cosmeticHave();
  const cur=cosmeticLoadout();
  if(!id){
    if(cat==='avatar')cur.avatar=[];
    else cur[cat]=null;
    Store.setJson(LOADOUT_KEY,cur);
    return{ok:true,loadout:cur};
  }
  const item=COSMETIC_BY_ID[id];
  if(!item||item.cat!==cat)return{ok:false,reason:'invalid_id'};
  if(!have[id])return{ok:false,reason:'locked'};
  if(cat==='avatar'){
    const has=cur.avatar.includes(id);
    const want=on==null?!has:!!on;
    if(want&&!has)cur.avatar.push(id);
    else if(!want&&has)cur.avatar=cur.avatar.filter(x=>x!==id);
  }else{
    cur[cat]=id;
  }
  Store.setJson(LOADOUT_KEY,cur);
  return{ok:true,loadout:cur};
}

function recordMilestoneProgress(event){
  const m=milestoneProgress();
  if(event&&typeof event==='object'){
    if(event.type==='career_end'){
      const st=event.state||S;
      const c=event.career||(typeof career==='function'?career():{cnt:{},seasons:0});
      const cnt=c.cnt||{};
      const diffKey=event.diff||(st&&st.diff)||'pro';
      const tier=event.tier||'';
      const isProHof=diffKey==='pro'||diffKey==='hof'||diffKey==='goat';
      const isHof=diffKey==='hof'||diffKey==='goat';
      m.careers++;
      if(isProHof)m.proHofCareers++;
      if(isHof)m.hofCareers++;
      if(isHof&&String(tier).includes('GOAT'))m.hofGoats++;
      if(diffKey==='goat'){
        m.goatCareers=(m.goatCareers||0)+1;
        if(String(tier).includes('GOAT'))m.goatVerdicts=(m.goatVerdicts||0)+1;
      }
      if(isProHof&&(cnt['6MOY']||0)>=1)m.proHofSixMoy=true;
      const nba=Array.isArray(st&&st.nba)?st.nba:[];
      if(nba.some(s=>s&&(s.gp||0)>=65&&(s.apg||0)>=10))m.floor10Apg=true;
      if(isHof){
        const rings=cnt['Champion']||0,allStars=cnt['All-Star']||0,dpoys=cnt['DPOY']||0,fmvps=cnt['Finals MVP']||0;
        if(rings>m.hofChampsSingle)m.hofChampsSingle=rings;
        if(allStars>m.hofAllStarsSingle)m.hofAllStarsSingle=allStars;
        if(dpoys>m.hofDpoySingle)m.hofDpoySingle=dpoys;
        if((cnt['Scoring Title']||0)>=1)m.hofScoring=true;
        if(dpoys>=1)m.hofDpoy=true;
        if(fmvps>m.hofFmvps)m.hofFmvps=fmvps;
        const gw=(st&&st.gw)||0;
        if(gw>m.hofGwSingle)m.hofGwSingle=gw;
        if(nba.length>=5&&st&&st.traits&&(st.traits.lead||0)>=4)m.hofCaptain5=true;
      }
    }else if(event.type==='college_tourney'){
      m.collegeTourneys++;
      if(event.mop&&event.weekly&&event.weekly.id==='cinderella')m.cinderellaMop++;
    }else if(event.type==='arcade'){
      const days=event.daysPlayed||0;
      if(days>m.arcadeDays)m.arcadeDays=days;
    }else if(event.type==='weekly'){
      if(event.medal==='gold'||event.medal==='champion')m.weeklyGolds++;
      if(event.challengeId==='cinderella'&&event.details&&event.details.mop)m.cinderellaMop++;
    }else if(event.type==='ranked_match'){
      if(!event.isAi){
        m.rankedHumanSeries++;
        if(event.won){
          m.rankedHumanWins++;
          m.rankedWinStreak++;
          if(m.rankedWinStreak>m.rankedBestWinStreak)m.rankedBestWinStreak=m.rankedWinStreak;
        }else{
          m.rankedWinStreak=0;
        }
        if(event.mmr>=1350&&m.rankedHumanSeries>=10)m.rankedDiamond=true;
      }
    }else if(event.type==='ranked_week'){
      const div=String(event.division||'').toLowerCase();
      if(div==='diamond'||div==='legend'||div==='goat')m.rankedDiamond=true;
      if(div==='legend'||div==='goat')m.rankedLegendWeeks++;
      if(div==='goat')m.rankedGoatWeeks++;
    }
    Store.setJson(MILESTONES_KEY,m);
  }
  return evaluateCosmetics();
}

function evaluateCosmetics(ctx){
  if(ctx&&typeof ctx==='object')return recordMilestoneProgress(ctx);
  const m=milestoneProgress();
  const have=Store.obj(COSMETICS_KEY);
  const st=typeof streakInfo==='function'?streakInfo():{totalDays:0,bestStreak:0};
  const arc=typeof arcadeStatus==='function'?arcadeStatus():{daysPlayed:0};
  const tr=typeof trophyCase==='function'?trophyCase():[];
  const totalSignIns=st.totalDays||0;
  const bestSignStreak=Math.max(st.bestStreak||0,st.streak||0);
  const arcadeDays=Math.max(m.arcadeDays||0,arc.daysPlayed||0);
  const weeklyGolds=Math.max(m.weeklyGolds||0,tr.filter(x=>x&&(x.medal==='gold'||x.medal==='champion')).length);
  const hofLegacy=hasLegacyHofEntry();

  const checks={
    // 10 Frames
    hardwood:m.careers>=1,
    varsity:m.proHofCareers>=3,
    founder:hofLegacy||m.hofCareers>=25,
    court:totalSignIns>=7,
    allstar:m.hofAllStarsSingle>=5,
    foil:m.hofChampsSingle>=1,
    dynasty:m.hofChampsSingle>=5,
    prism:m.rankedDiamond&&m.rankedHumanSeries>=10,
    obsidian:m.rankedLegendWeeks>=2&&m.hofGoats>=1,
    crown:m.rankedGoatWeeks>=1&&m.hofGoats>=3&&weeklyGolds>=3,
    // 10 Avatar unlocks
    recspecs:m.collegeTourneys>=1,
    patch:m.proHofCareers>=3,
    tape:arcadeDays>=10,
    captain:m.hofCaptain5,
    pendant:m.hofChampsSingle>=1,
    goldband:m.hofScoring,
    visor:m.hofDpoy,
    iced:m.hofFmvps>=3,
    aura:m.hofFmvps>=5&&m.rankedDiamond,
    immortal:m.hofGoats>=5&&totalSignIns>=90,
    // 10 Prestige titles
    rook:m.careers>=1,
    gym:bestSignStreak>=7,
    sixth:m.proHofSixMoy,
    floor:m.floor10Apg,
    paint_owner:m.hofDpoySingle>=3,
    clutch:m.hofGwSingle>=5,
    underdog:m.cinderellaMop>=1,
    champ:m.rankedHumanWins>=50,
    untouchable:m.rankedBestWinStreak>=10,
    immortal_title:m.rankedGoatWeeks>=3&&weeklyGolds>=5
  };

  const newlyUnlocked=[];
  const now=Date.now();
  for(const item of COSMETICS){
    if(checks[item.id]&&!have[item.id]){
      have[item.id]=now;
      newlyUnlocked.push(item.id);
    }
  }
  if(newlyUnlocked.length)Store.setJson(COSMETICS_KEY,have);
  return{newlyUnlocked,have,milestones:m};
}
