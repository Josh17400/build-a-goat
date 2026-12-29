// ---------- Prism Points (PP), 10-Tier Trading Card Parallels, Starting 5 Squad & Ranked Economy ----------
// Pure rules over Store (never touches DOM/UI/Plat/SND).
const PP_KEY='bag_pp';
const PP_WEEK_KEY='bag_pp_week';
const RANK_SQUAD_KEY='bag_rank_squad';
const RANK_LOADOUTS_KEY='bag_rank_loadouts';
const RANK_LOADOUT_COUNT=4;
const RANK_ENERGY_KEY='bag_rank_energy';
const RANK_SEASON_KEY='bag_rank_season';

const CARD_PARALLELS=[
  {tier:0,id:'base',name:'Base Hardwood',serial:'BASE',cost:0,cum:0,winGate:0},
  {tier:1,id:'chrome',name:'Silver Chrome',serial:'CHROME',cost:40,cum:40,winGate:0},
  {tier:2,id:'rwb',name:'Hyper Wave (RWB)',serial:'/299',cost:75,cum:115,winGate:0},
  {tier:3,id:'velocity',name:'Team Color Velocity',serial:'/199',cost:120,cum:235,winGate:0},
  {tier:4,id:'mojo',name:'Purple Mojo',serial:'/99',cost:180,cum:415,winGate:0},
  {tier:5,id:'silver_ice',name:'Silver Cracked Ice',serial:'/49',cost:260,cum:675,winGate:0},
  {tier:6,id:'shimmer',name:'Team Color Shimmer',serial:'/25',cost:380,cum:1055,winGate:0},
  {tier:7,id:'gold_ice',name:'Gold Cracked Ice',serial:'/10',cost:550,cum:1605,winGate:5},
  {tier:8,id:'nebula',name:'Chromatic Nebula',serial:'/05',cost:800,cum:2405,winGate:12},
  {tier:9,id:'finite',name:'1-of-1 Black Finite · GOAT 10 Slab',serial:'1/1',cost:1200,cum:3605,winGate:25}
];
const PARALLEL_TOP3=[0,1,2,2,3,3,4,4,5,5];
const PARALLEL_NEXT4=[0,1,1,2,2,3,3,4,4,5];

const PRISM_PRESS_BUNDLES=[
  {id:'silver',name:'Silver Press',gems:150,pp:25},
  {id:'refractor',name:'Refractor Press',gems:550,pp:100},
  {id:'hobby',name:'Hobby Box Press',gems:1500,pp:300}
];
const PRISM_PRESS_WEEK_CAP=300;

const RANKED_DIVISIONS=[
  {key:'bronze',name:'Bronze',min:0,max:1049,gems:4,gtp:2,ppWinMult:1.00,ppWeekly:10,minHuman:10},
  {key:'silver',name:'Silver',min:1050,max:1149,gems:7,gtp:3,ppWinMult:1.05,ppWeekly:18,minHuman:10},
  {key:'gold',name:'Gold',min:1150,max:1249,gems:10,gtp:4,ppWinMult:1.15,ppWeekly:28,minHuman:10},
  {key:'platinum',name:'Platinum',min:1250,max:1349,gems:14,gtp:6,ppWinMult:1.25,ppWeekly:40,minHuman:10},
  {key:'diamond',name:'Diamond',min:1350,max:1449,gems:20,gtp:8,ppWinMult:1.40,ppWeekly:58,minHuman:10},
  {key:'legend',name:'Legend',min:1450,max:1549,gems:26,gtp:10,ppWinMult:1.55,ppWeekly:78,minHuman:10},
  {key:'goat',name:'GOAT Tier',min:1550,max:99999,gems:35,gtp:13,ppWinMult:1.75,ppWeekly:105,minHuman:20}
];
const RANKED_FREE_DAY=5;
const RANKED_BONUS_DAY=1;
const RANKED_WEEK_CAP=35;
const RANKED_AI_DAY=5;

const prismPoints=()=>Math.max(0,parseInt(Store.get(PP_KEY)||'0',10)||0);
function setPrismPoints(n){const v=Math.max(0,Math.round(+n||0));Store.set(PP_KEY,String(v));return v;}
function addPrismPoints(n){return setPrismPoints(prismPoints()+Math.round(+n||0));}

function salvagePrismRefund(tier){
  const t=clamp(tier|0,0,CARD_PARALLELS.length-1);
  if(t<=0)return 5;
  return Math.ceil(CARD_PARALLELS[t].cum*0.5);
}

function rankedCardEligible(card){
  if(typeof isCardRankedEligible==='function')return isCardRankedEligible(card);
  return!!(card&&card.diff==='goat'&&!card.legacyHof);
}

function rankedSquad(){
  const raw=Store.obj(RANK_SQUAD_KEY);
  const eligible=new Set(rankCardList().filter(rankedCardEligible).map(c=>c&&c.id).filter(Boolean));
  const seen=new Set(),ids=[];
  if(Array.isArray(raw.ids)){
    for(const id of raw.ids){
      if(id&&eligible.has(id)&&!seen.has(id)&&ids.length<5){seen.add(id);ids.push(id);}
    }
  }
  return{ids,rev:Math.max(0,parseInt(raw.rev,10)||0)};
}

function saveRankedSquad(ids){
  if(!Array.isArray(ids)||ids.length!==5)return{ok:false,error:'Starting 5 requires exactly 5 cards'};
  const uniq=new Set(ids);
  if(uniq.size!==5)return{ok:false,error:'All 5 Starting 5 cards must be distinct'};
  const byId=new Map(rankCardList().map(c=>[c&&c.id,c]));
  for(const id of ids){
    const c=byId.get(id);
    if(!c)return{ok:false,error:'Every slotted card must be in your Vault collection'};
    if(!rankedCardEligible(c))return{ok:false,error:'Rated Starting 5 requires 5 GOAT-difficulty cards (Legacy HOF cards can be played in Exhibition or salvaged)'};
  }
  const raw=Store.obj(RANK_SQUAD_KEY);
  const rev=Math.max(0,parseInt(raw.rev,10)||0)+1;
  Store.setJson(RANK_SQUAD_KEY,{...raw,ids:ids.slice(),rev});
  return{ok:true,ids:ids.slice(),rev};
}

const hasFullStarting5=()=>rankedSquad().ids.length===5;

function rankedSquadCards(){
  const sq=rankedSquad();
  if(sq.ids.length!==5)return[];
  const byId=new Map(rankCardList().filter(rankedCardEligible).map(c=>[c.id,c]));
  const cards=sq.ids.map(id=>byId.get(id)).filter(Boolean);
  return cards.length===5?cards:[];
}

function defaultLoadoutName(i){return i===0?'Main 5':'Loadout '+(i+1);}

function cleanLoadoutName(name,i,useGenericFallback){
  const s=String(name==null?'':name).trim().slice(0,18);
  return s||(useGenericFallback?'Loadout '+(i+1):defaultLoadoutName(i));
}

function rankedLoadouts(){
  const raw=Store.obj(RANK_LOADOUTS_KEY);
  const rawSlots=Array.isArray(raw.slots)?raw.slots:[];
  const eligible=new Set(rankCardList().filter(rankedCardEligible).map(c=>c&&c.id).filter(Boolean));
  const out=[];
  for(let i=0;i<RANK_LOADOUT_COUNT;i++){
    const s=rawSlots[i]&&typeof rawSlots[i]==='object'?rawSlots[i]:{};
    const seen=new Set(),ids=[];
    if(Array.isArray(s.ids)){
      for(const id of s.ids){
        if(id&&eligible.has(id)&&!seen.has(id)&&ids.length<5){seen.add(id);ids.push(id);}
      }
    }
    const name=cleanLoadoutName(s.name,i,false);
    out.push({index:i,name,ids,valid:ids.length===5});
  }
  return out;
}

function activeLoadoutIndex(){
  const cur=rankedSquad().ids;
  if(cur.length!==5)return -1;
  const loadouts=rankedLoadouts();
  const same=(a,b)=>a.length===5&&b.length===5&&a.every((id,idx)=>id===b[idx]);
  const rawSq=Store.obj(RANK_SQUAD_KEY);
  const pref=rawSq&&typeof rawSq.activeLoadout==='number'?rawSq.activeLoadout|0:-1;
  if(pref>=0&&pref<RANK_LOADOUT_COUNT&&loadouts[pref].valid&&same(loadouts[pref].ids,cur))return pref;
  const hit=loadouts.find(lo=>lo.valid&&same(lo.ids,cur));
  return hit?hit.index:-1;
}

function saveRankedLoadout(slotIdx,name,ids){
  const idx=slotIdx|0;
  if(idx<0||idx>=RANK_LOADOUT_COUNT)return{ok:false,error:'Invalid loadout slot'};
  const targetIds=Array.isArray(ids)?ids.slice():rankedSquad().ids;
  if(targetIds.length!==5)return{ok:false,error:'Loadout requires exactly 5 cards'};
  if(new Set(targetIds).size!==5)return{ok:false,error:'All 5 loadout cards must be distinct'};
  const byId=new Map(rankCardList().map(c=>[c&&c.id,c]));
  for(const id of targetIds){
    const c=byId.get(id);
    if(!c)return{ok:false,error:'Every loadout card must be in your Vault collection'};
    if(!rankedCardEligible(c))return{ok:false,error:'Loadouts require 5 eligible GOAT-difficulty cards'};
  }
  const cur=rankedLoadouts();
  const slotName=(name!=null&&String(name).trim())?cleanLoadoutName(name,idx,false):cur[idx].name;
  const slots=cur.map(lo=>({name:lo.name,ids:lo.ids.slice()}));
  slots[idx]={name:slotName,ids:targetIds.slice()};
  Store.setJson(RANK_LOADOUTS_KEY,{slots});
  const sqRaw=Store.obj(RANK_SQUAD_KEY);
  Store.setJson(RANK_SQUAD_KEY,{...sqRaw,activeLoadout:idx});
  const next=rankedLoadouts();
  return{ok:true,slot:next[idx],loadouts:next};
}

function loadRankedLoadout(slotIdx){
  const idx=slotIdx|0;
  if(idx<0||idx>=RANK_LOADOUT_COUNT)return{ok:false,error:'Invalid loadout slot'};
  const slot=rankedLoadouts()[idx];
  if(!slot||!slot.valid)return{ok:false,error:'Loadout slot is empty or missing eligible GOAT cards'};
  const res=saveRankedSquad(slot.ids);
  if(!res||!res.ok)return res||{ok:false,error:'Could not activate loadout'};
  const sqRaw=Store.obj(RANK_SQUAD_KEY);
  Store.setJson(RANK_SQUAD_KEY,{...sqRaw,activeLoadout:idx});
  return{ok:true,ids:res.ids,name:slot.name,rev:res.rev,index:idx};
}

function renameRankedLoadout(slotIdx,name){
  const idx=slotIdx|0;
  if(idx<0||idx>=RANK_LOADOUT_COUNT)return{ok:false,error:'Invalid loadout slot'};
  const cur=rankedLoadouts();
  const nextName=cleanLoadoutName(name,idx,true);
  const slots=cur.map(lo=>({name:lo.name,ids:lo.ids.slice()}));
  slots[idx].name=nextName;
  Store.setJson(RANK_LOADOUTS_KEY,{slots});
  const next=rankedLoadouts();
  return{ok:true,index:idx,name:nextName,loadouts:next};
}

function clearRankedLoadout(slotIdx){
  const idx=slotIdx|0;
  if(idx<0||idx>=RANK_LOADOUT_COUNT)return{ok:false,error:'Invalid loadout slot'};
  const cur=rankedLoadouts();
  const slots=cur.map(lo=>({name:lo.name,ids:lo.ids.slice()}));
  slots[idx].ids=[];
  Store.setJson(RANK_LOADOUTS_KEY,{slots});
  const sqRaw=Store.obj(RANK_SQUAD_KEY);
  if(sqRaw&&sqRaw.activeLoadout===idx)Store.setJson(RANK_SQUAD_KEY,{...sqRaw,activeLoadout:-1});
  return{ok:true,index:idx,loadouts:rankedLoadouts()};
}

function upgradeCardParallel(cardId){
  const list=rankCardList();
  const idx=list.findIndex(c=>c&&c.id===cardId);
  if(idx<0)return{ok:false,error:'Card not found'};
  const card=list[idx];
  const cur=clamp(card.parallel|0,0,CARD_PARALLELS.length-1);
  if(cur>=CARD_PARALLELS.length-1)return{ok:false,error:'Card is already at max parallel'};
  const next=CARD_PARALLELS[cur+1];
  const wins=Math.max(0,card.rankedWins|0);
  if(wins<next.winGate)return{ok:false,error:`Requires ${next.winGate} human Ranked wins (${wins}/${next.winGate})`,winGate:next.winGate,haveWins:wins};
  const bal=prismPoints();
  if(bal<next.cost)return{ok:false,error:`Requires ${next.cost} PP (have ${bal})`,need:next.cost,have:bal};
  addPrismPoints(-next.cost);
  card.parallel=next.tier;
  Store.setJson(RANK_CARDS_KEY,list);
  return{ok:true,card,tier:next,spent:next.cost,balance:prismPoints()};
}

function salvageRankCard(cardId){
  if(rankedSquad().ids.includes(cardId))return{ok:false,error:'Remove card from your active Starting 5 before salvaging'};
  const list=rankCardList();
  const idx=list.findIndex(c=>c&&c.id===cardId);
  if(idx<0)return{ok:false,error:'Card not found'};
  const card=list[idx];
  const refund=salvagePrismRefund(card.parallel||0);
  list.splice(idx,1);
  Store.setJson(RANK_CARDS_KEY,list);
  const balance=addPrismPoints(refund);
  return{ok:true,cardId,refund,balance};
}

function recordCardRankedWins(cardIds){
  if(!Array.isArray(cardIds)||!cardIds.length)return 0;
  const set=new Set(cardIds);
  const list=rankCardList();
  let updated=0;
  for(const c of list){
    if(c&&set.has(c.id)){c.rankedWins=(c.rankedWins|0)+1;updated++;}
  }
  if(updated)Store.setJson(RANK_CARDS_KEY,list);
  return updated;
}

function prismPressInfo(day){
  const wk=utcWeekKey(day);
  const raw=Store.obj(PP_WEEK_KEY);
  const converted=raw.week===wk?Math.max(0,parseInt(raw.converted,10)||0):0;
  const remaining=Math.max(0,PRISM_PRESS_WEEK_CAP-converted);
  return{
    unlocked:hasFullStarting5(),
    week:wk,
    converted,
    cap:PRISM_PRESS_WEEK_CAP,
    remaining,
    bundles:PRISM_PRESS_BUNDLES
  };
}

function convertGemsToPrism(tierIdx,day){
  const info=prismPressInfo(day);
  if(!info.unlocked)return{ok:false,error:'Complete your 5-man GOAT Starting 5 to unlock the Prism Press'};
  const b=PRISM_PRESS_BUNDLES[tierIdx];
  if(!b)return{ok:false,error:'Invalid Prism Press bundle'};
  if(b.pp>info.remaining)return{ok:false,error:`Exceeds weekly Prism Press cap (${info.remaining} PP left this week)`,remaining:info.remaining};
  if(gems()<b.gems)return{ok:false,error:`Not enough Gems (need ${b.gems})`};
  addGems(-b.gems);
  const balance=addPrismPoints(b.pp);
  Store.setJson(PP_WEEK_KEY,{week:info.week,converted:info.converted+b.pp});
  return{ok:true,bundle:b,gemsSpent:b.gems,ppGranted:b.pp,balance,remaining:info.remaining-b.pp};
}

function rankedEnergyRaw(day){
  const d=String(day||todayKey()).slice(0,10);
  const wk=utcWeekKey(d);
  const raw=Store.obj(RANK_ENERGY_KEY);
  const sameDay=raw.day===d;
  const sameWeek=raw.week===wk;
  return{
    day:d,
    week:wk,
    freeUsed:sameDay?clamp(parseInt(raw.freeUsed,10)||0,0,RANKED_FREE_DAY):0,
    bonusUsed:sameDay?clamp(parseInt(raw.bonusUsed,10)||0,0,RANKED_BONUS_DAY):0,
    bonusTickets:sameDay?clamp(parseInt(raw.bonusTickets,10)||0,0,RANKED_BONUS_DAY):0,
    aiUsed:sameDay?clamp(parseInt(raw.aiUsed,10)||0,0,RANKED_AI_DAY):0,
    firstWinDay:raw.firstWinDay||null,
    weekUsed:sameWeek?clamp(parseInt(raw.weekUsed,10)||0,0,RANKED_WEEK_CAP):0
  };
}

function rankedEnergyInfo(day){
  const st=rankedEnergyRaw(day);
  const freeLeft=Math.max(0,RANKED_FREE_DAY-st.freeUsed);
  const weekLeft=Math.max(0,RANKED_WEEK_CAP-st.weekUsed);
  const aiLeft=Math.max(0,RANKED_AI_DAY-st.aiUsed);
  const canGrantBonus=(st.bonusUsed+st.bonusTickets)<RANKED_BONUS_DAY&&weekLeft>0;
  return{
    ...st,
    freeLeft,
    freeCap:RANKED_FREE_DAY,
    weekLeft,
    weekCap:RANKED_WEEK_CAP,
    aiLeft,
    aiCap:RANKED_AI_DAY,
    canGrantBonus,
    firstWinDone:st.firstWinDay===st.day,
    totalAvailable:Math.min(weekLeft,freeLeft+st.bonusTickets)
  };
}

function grantRankedBonusTicket(day){
  const st=rankedEnergyRaw(day);
  if(st.weekUsed>=RANKED_WEEK_CAP)return{ok:false,error:'Weekly 35-series Ranked cap reached'};
  if(st.bonusUsed+st.bonusTickets>=RANKED_BONUS_DAY)return{ok:false,error:'Daily bonus ticket already claimed'};
  st.bonusTickets++;
  Store.setJson(RANK_ENERGY_KEY,st);
  return{ok:true,info:rankedEnergyInfo(st.day)};
}

function consumeRankedEnergy(isBonus,day){
  const st=rankedEnergyRaw(day);
  if(st.weekUsed>=RANKED_WEEK_CAP)return{ok:false,error:'Weekly 35-series Ranked cap reached'};
  if(isBonus){
    if(st.bonusTickets<=0||st.bonusUsed>=RANKED_BONUS_DAY)return{ok:false,error:'No bonus ticket available'};
    st.bonusTickets--;st.bonusUsed++;st.weekUsed++;
    Store.setJson(RANK_ENERGY_KEY,st);
    return{ok:true,usedBonus:true,info:rankedEnergyInfo(st.day)};
  }
  if(st.freeUsed<RANKED_FREE_DAY){
    st.freeUsed++;st.weekUsed++;
    Store.setJson(RANK_ENERGY_KEY,st);
    return{ok:true,usedBonus:false,info:rankedEnergyInfo(st.day)};
  }
  if(st.bonusTickets>0&&st.bonusUsed<RANKED_BONUS_DAY){
    st.bonusTickets--;st.bonusUsed++;st.weekUsed++;
    Store.setJson(RANK_ENERGY_KEY,st);
    return{ok:true,usedBonus:true,info:rankedEnergyInfo(st.day)};
  }
  return{ok:false,error:'No Ranked games remaining today'};
}

function divisionOf(mmr){
  const m=+mmr||0;
  for(let i=RANKED_DIVISIONS.length-1;i>=0;i--)if(m>=RANKED_DIVISIONS[i].min)return RANKED_DIVISIONS[i];
  return RANKED_DIVISIONS[0];
}

function calcRankedElo(myMmr,oppMmr,won,humanGames,isAi){
  const cur=Math.max(100,Math.round(+myMmr||1000));
  const opp=Math.max(100,Math.round(+oppMmr||1000));
  const expected=1/(1+Math.pow(10,(opp-cur)/400));
  const hg=Math.max(0,humanGames|0);
  const K=isAi?12:(hg<10?40:cur>1450?20:28);
  let delta=Math.round(K*((won?1:0)-expected));
  // AI cap: no AI rating gains beyond 1,150 MMR
  if(isAi&&won){
    if(cur>=1150)delta=0;
    else delta=Math.min(delta,1150-cur);
  }
  const nextMmr=Math.max(100,cur+delta);
  return{delta:nextMmr-cur,nextMmr,expected:+expected.toFixed(4),K};
}

function awardRankedSeriesPP(won,divKey,isAi,firstWinToday){
  let base;
  if(isAi){
    base=won?4:1;
  }else{
    const div=RANKED_DIVISIONS.find(d=>d.key===divKey)||RANKED_DIVISIONS[0];
    base=won?Math.round(8*div.ppWinMult):2;
  }
  const firstWinBonus=won&&firstWinToday?6:0;
  const total=base+firstWinBonus;
  const balance=addPrismPoints(total);
  return{base,firstWinBonus,total,balance};
}

function rankedSeasonInfo(day){
  const wk=utcWeekKey(day);
  const raw=Store.obj(RANK_SEASON_KEY);
  let mmr=Math.max(100,parseInt(raw.mmr,10)||1000);
  let peakMmr=Math.max(mmr,parseInt(raw.peakMmr,10)||mmr);
  let wins=Math.max(0,parseInt(raw.wins,10)||0);
  let losses=Math.max(0,parseInt(raw.losses,10)||0);
  let humanGames=Math.max(0,parseInt(raw.humanGames,10)||0);
  let streak=Math.max(0,parseInt(raw.streak,10)||0);
  let bestStreak=Math.max(0,parseInt(raw.bestStreak,10)||0);
  if(raw.week&&raw.week!==wk){
    // Weekly Monday UTC soft reset: round(1000 + 0.85 * (old - 1000))
    mmr=Math.max(100,Math.round(1000+0.85*(mmr-1000)));
    peakMmr=mmr;wins=0;losses=0;humanGames=0;streak=0;
    Store.setJson(RANK_SEASON_KEY,{...raw,week:wk,mmr,peakMmr,wins,losses,humanGames,streak,bestStreak});
  }else if(!raw.week){
    Store.setJson(RANK_SEASON_KEY,{week:wk,mmr,peakMmr,wins,losses,humanGames,streak,bestStreak,totalHumanWins:0});
  }
  const div=divisionOf(mmr);
  return{week:wk,mmr,peakMmr,wins,losses,humanGames,streak,bestStreak,totalHumanWins:Math.max(0,parseInt(raw.totalHumanWins,10)||0),division:div,provisional:humanGames<5};
}
