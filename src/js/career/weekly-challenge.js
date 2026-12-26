// ---------- Weekly Featured Challenges: rotation, validation, scoring & trophy case ----------
// Pure rules over Store (`bag_weekly`, `bag_trophies`). Never touches DOM, UI or global RNG in normal runs.
const WEEKLY_KEY='bag_weekly';
const TROPHIES_KEY='bag_trophies';
const WEEKLY_EPOCH='2026-01-05';

function weeklyChallengeById(id){
  return WEEKLY_CHALLENGES.find(c=>c.id===id)||WEEKLY_CHALLENGES[0];
}

function currentWeekly(day){
  const weekId=utcWeekKey(day);
  const diffWeeks=Math.floor(utcDayDiff(WEEKLY_EPOCH,weekId)/7);
  const idx=((diffWeeks%WEEKLY_CHALLENGES.length)+WEEKLY_CHALLENGES.length)%WEEKLY_CHALLENGES.length;
  const challenge=WEEKLY_CHALLENGES[idx];
  const seed=seedFrom('weekly:v1|'+weekId+'|'+challenge.id);
  return{weekId,id:challenge.id,challengeId:challenge.id,challenge,seed,rulesVersion:1};
}

function weeklyAll(){return Store.obj(WEEKLY_KEY);}

function weeklyRecord(weekId){
  const wk=weekId||currentWeekly().weekId;
  const cur=weeklyAll()[wk];
  if(cur&&typeof cur==='object')return{
    weekId:wk,
    challengeId:cur.challengeId||currentWeekly(wk).id,
    attempts:Math.max(0,parseInt(cur.attempts,10)||0),
    bestScore:Math.max(0,parseInt(cur.bestScore,10)||0),
    bestMedal:cur.bestMedal||null,
    paidQualify:!!cur.paidQualify,
    paidTierGems:Math.max(0,parseInt(cur.paidTierGems,10)||0),
    paidToken:!!cur.paidToken,
    submittedAt:cur.submittedAt||null
  };
  return{
    weekId:wk,
    challengeId:currentWeekly(wk).id,
    attempts:0,
    bestScore:0,
    bestMedal:null,
    paidQualify:false,
    paidTierGems:0,
    paidToken:false,
    submittedAt:null
  };
}

function saveWeeklyRecord(rec){
  const all=weeklyAll();
  all[rec.weekId]=rec;
  const keys=Object.keys(all).sort();
  if(keys.length>16){
    const trimmed={};
    for(const k of keys.slice(-16))trimmed[k]=all[k];
    Store.setJson(WEEKLY_KEY,trimmed);
    return;
  }
  Store.setJson(WEEKLY_KEY,all);
}

function trophyCase(){
  return Store.list(TROPHIES_KEY);
}

function saveTrophy(entry){
  const list=trophyCase();
  const rank=m=>WEEKLY_MEDAL_ORDER.indexOf(m);
  const idx=list.findIndex(x=>x&&x.weekId===entry.weekId);
  if(idx>=0){
    const prev=list[idx];
    if(rank(entry.medal)>rank(prev.medal)||(rank(entry.medal)===rank(prev.medal)&&entry.score>(prev.score||0))){
      list[idx]={...prev,...entry};
    }
  }else{
    list.unshift(entry);
  }
  Store.setJson(TROPHIES_KEY,list.slice(0,52));
}

function weeklyMedalRank(m){return WEEKLY_MEDAL_ORDER.indexOf(m);}
function weeklyBestMedal(a,b){return weeklyMedalRank(b)>weeklyMedalRank(a)?b:a;}

function validateWeeklyBuild(ch,state){
  const st=state||S;
  const c=typeof ch==='string'?weeklyChallengeById(ch):ch;
  if(!c||!st)return{ok:false,errors:['Invalid challenge or player state']};
  const errors=[];
  if(c.fixedHeight!=null&&st.height!==c.fixedHeight)errors.push(`Height must be ${ht(c.fixedHeight)}`);
  if(c.heightMin!=null&&st.height<c.heightMin)errors.push(`Height must be at least ${ht(c.heightMin)}`);
  if(c.heightMax!=null&&st.height>c.heightMax)errors.push(`Height must be at most ${ht(c.heightMax)}`);
  if(c.frame&&st.frame!==c.frame)errors.push(`Frame must be ${c.frame}`);
  if(c.era&&st.era!==c.era)errors.push(`Era must be ${c.era}`);
  if(c.maxStartAttrs){
    for(const[k,mx]of Object.entries(c.maxStartAttrs)){
      if(((st.attrs&&st.attrs[k])||START_A)>mx)errors.push(`Starting ${k} must be <= ${mx}`);
    }
  }
  if(c.maxStartOffense!=null){
    for(const k of WEEKLY_OFFENSE_KEYS){
      if(((st.attrs&&st.attrs[k])||START_A)>c.maxStartOffense){
        errors.push(`No starting offensive skill above ${c.maxStartOffense} (${k}=${st.attrs[k]})`);
        break;
      }
    }
  }
  if(c.lockedTraits){
    const picked=Array.isArray(st.picked)?st.picked:[];
    for(const tr of c.lockedTraits){
      if(!picked.includes(tr))errors.push(`Trait "${tr}" must be locked`);
    }
  }
  return{ok:errors.length===0,errors};
}

function startWeeklyBuild(practice,day){
  const cur=currentWeekly(day);
  const ch=cur.challenge;
  const rec=weeklyRecord(cur.weekId);
  const isPrac=!!practice;
  if(!isPrac&&rec.attempts>=WEEKLY_ATTEMPTS_MAX){
    return{ok:false,reason:'limit',attemptsLeft:0,weekId:cur.weekId,challenge:ch};
  }
  S=newPlayer();
  S.diff='pro';
  S.daily=false;
  S.perks={};
  S.spins=0;
  if(ch.fixedHeight!=null)S.height=ch.fixedHeight;
  else if(ch.heightMin!=null||ch.heightMax!=null)S.height=clamp(S.height,ch.heightMin??H_MIN,ch.heightMax??H_MAX);
  if(ch.frame)S.frame=ch.frame;
  if(ch.era){S.era=ch.era;S.eraStart=ch.era;}
  if(ch.lockedTraits){
    S.picked=ch.lockedTraits.slice(0,traitLimit());
  }
  const pracSeed=seedFrom('weekly:practice|'+cur.weekId+'|'+ch.id+'|'+Math.floor(Math.random()*1e9));
  S.weekly={
    weekId:cur.weekId,
    id:ch.id,
    challengeId:ch.id,
    practice:isPrac,
    attempt:isPrac?0:rec.attempts+1,
    rulesVersion:cur.rulesVersion,
    seed:isPrac?pracSeed:cur.seed
  };
  return{
    ok:true,
    weekly:S.weekly,
    challenge:ch,
    attemptsLeft:Math.max(0,WEEKLY_ATTEMPTS_MAX-rec.attempts)
  };
}

function scoreWeeklyCareer(ch,c,sc,state){
  const st=state||S;
  const cfg=typeof ch==='string'?weeklyChallengeById(ch):ch;
  const nba=Array.isArray(st.nba)?st.nba:[];
  const col=Array.isArray(st.col)?st.col:[];
  const car=c||career();
  const cnt=car.cnt||{};
  const g=k=>cnt[k]||0;
  const qual=nba.filter(s=>s&&s.gp>=65);
  let raw=0,details={},overrideMedal=null;
  if(cfg.id==='short_king'){
    const bestPpg=qual.reduce((m,s)=>Math.max(m,s.ppg||0),0);
    const stitles=g('Scoring Title'),mvps=g('MVP');
    raw=100*bestPpg+500*stitles+100*mvps;
    details={bestPpg,scoringTitles:stitles,mvps};
  }else if(cfg.id==='cinderella'){
    let bestWins=0,bestPpg=0,hasMop=false;
    for(const yr of col){
      const mm=yr&&yr.mm;
      if(!mm)continue;
      const w=mm.wins||0,p=mm.avgPpg||0;
      if(w>bestWins||(w===bestWins&&p>bestPpg)){bestWins=w;bestPpg=p;}
      if(mm.mop)hasMop=true;
    }
    raw=300*bestWins+5*bestPpg+1000*(hasMop?1:0);
    details={bestWins,bestTourneyPpg:bestPpg,mop:hasMop};
    if(hasMop)overrideMedal='gold';
    else if(bestWins>=4)overrideMedal='silver';
    else if(bestWins>=2)overrideMedal='bronze';
  }else if(cfg.id==='paint_90s'){
    const bestRpg=qual.reduce((m,s)=>Math.max(m,s.rpg||0),0);
    const bestBpg=qual.reduce((m,s)=>Math.max(m,s.bpg||0),0);
    const dpoys=g('DPOY'),rings=g('Champion');
    raw=100*bestRpg+180*bestBpg+400*dpoys+200*rings;
    details={bestRpg,bestBpg,dpoys,rings};
  }else if(cfg.id==='point_god'){
    const bestApg=qual.reduce((m,s)=>Math.max(m,s.apg||0),0);
    const carApg=car.gp?car.ast/car.gp:0;
    const rings=g('Champion');
    raw=150*bestApg+20*carApg+200*rings;
    details={bestApg,careerApg:carApg,rings};
  }else if(cfg.id==='sixth_man'){
    const smoy=g('6MOY'),rings=g('Champion');
    const bestBench=nba.filter(s=>s&&s.gp>=40&&(s.bench||(s.mins||0)<26)).reduce((m,s)=>Math.max(m,s.ppg||0),0);
    raw=500*smoy+100*rings+20*bestBench;
    details={smoy,rings,bestBenchPpg:bestBench};
  }else if(cfg.id==='def_dynasty'){
    const dpoys=g('DPOY'),rings=g('Champion');
    const bestStocks=qual.reduce((m,s)=>Math.max(m,(s.spg||0)+(s.bpg||0)),0);
    raw=550*dpoys+200*rings+100*bestStocks;
    details={dpoys,rings,bestStocks};
  }else if(cfg.id==='one_and_done'){
    const roys=g('ROY'),pickVal=clamp(st.pick||61,1,61);
    const goat=sc!=null?sc:goatScore(car);
    raw=goat+100*roys+2*(61-pickVal);
    details={goatScore:goat,roys,pick:pickVal};
  }else if(cfg.id==='last_dance'){
    const after35=nba.filter(s=>s&&(s.age||0)>35);
    const seasonsAfter35=after35.length;
    const ringsAfter35=after35.filter(s=>Array.isArray(s.aw)&&s.aw.includes('Champion')).length;
    raw=100*seasonsAfter35+500*ringsAfter35;
    details={seasonsAfter35,ringsAfter35};
  }
  const score=Math.max(0,Math.round(raw));
  const thr=cfg.medals||{bronze:500,silver:1000,gold:2000,champion:3000};
  let medal=null;
  if(score>=thr.champion)medal='champion';
  else if(score>=thr.gold)medal='gold';
  else if(score>=thr.silver)medal='silver';
  else if(score>=thr.bronze)medal='bronze';
  if(overrideMedal)medal=weeklyBestMedal(medal,overrideMedal);
  return{score,medal,details};
}

function settleWeeklyCareer(c,sc,day){
  if(!S||!S.weekly)return null;
  const w=S.weekly;
  const ch=weeklyChallengeById(w.id||w.challengeId);
  const today=todayKey();
  const d=String(day||(utcWeekKey(today)===w.weekId?today:w.weekId)).slice(0,10);
  const res=scoreWeeklyCareer(ch,c,sc,S);
  if(w.practice){
    S.weeklyResult={
      practice:true,
      weekId:w.weekId,
      challengeId:ch.id,
      name:ch.name,
      score:res.score,
      medal:res.medal,
      details:res.details,
      gemsAwarded:0,
      tokenAwarded:0,
      overflowGems:0
    };
    return S.weeklyResult;
  }
  const rec=weeklyRecord(w.weekId);
  rec.challengeId=ch.id;
  if(rec.attempts<WEEKLY_ATTEMPTS_MAX)rec.attempts++;
  if(res.score>rec.bestScore){rec.bestScore=res.score;rec.submittedAt=Date.now();}
  rec.bestMedal=weeklyBestMedal(rec.bestMedal,res.medal);
  let gemsAwarded=0,tokenAwarded=0,overflowGems=0;
  if(!rec.paidQualify){
    rec.paidQualify=true;
    gemsAwarded+=WEEKLY_MEDAL_GEMS.qualify;
  }
  const targetTierGems=rec.bestMedal?(WEEKLY_MEDAL_GEMS[rec.bestMedal]||0):0;
  if(targetTierGems>rec.paidTierGems){
    gemsAwarded+=targetTierGems-rec.paidTierGems;
    rec.paidTierGems=targetTierGems;
  }
  if(gemsAwarded>0)addGems(gemsAwarded);
  if((res.medal==='gold'||res.medal==='champion')&&!rec.paidToken){
    rec.paidToken=true;
    const tok=grantToken('weekly',w.weekId,d);
    if(tok&&tok.ok){tokenAwarded=tok.tokens||0;overflowGems=tok.overflowGems||0;}
  }
  saveWeeklyRecord(rec);
  if(res.medal){
    saveTrophy({
      weekId:w.weekId,
      challengeId:ch.id,
      name:ch.name,
      icon:ch.icon,
      medal:rec.bestMedal,
      score:rec.bestScore,
      date:d
    });
  }
  S.weeklyResult={
    practice:false,
    weekId:w.weekId,
    challengeId:ch.id,
    name:ch.name,
    score:res.score,
    medal:res.medal,
    details:res.details,
    bestScore:rec.bestScore,
    bestMedal:rec.bestMedal,
    gemsAwarded,
    tokenAwarded,
    overflowGems,
    attemptsUsed:rec.attempts,
    attemptsLeft:Math.max(0,WEEKLY_ATTEMPTS_MAX-rec.attempts)
  };
  if(!globalThis.__io&&typeof recordMilestoneProgress==='function'){
    recordMilestoneProgress({
      type:'weekly',
      challengeId:ch.id,
      medal:res.medal,
      details:res.details,
      weekId:w.weekId
    });
  }
  return S.weeklyResult;
}
