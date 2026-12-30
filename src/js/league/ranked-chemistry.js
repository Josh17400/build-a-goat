// ---------- Ranked Starting 5 Engine v2: Dynamic Locker-Room Chemistry ----------
// Pure rules over Store (`bag_rank_squad` & `bag_rank_season`). Pure logic only.
const CHEM_MIN=0;
const CHEM_MAX=100;
const CHEM_START=50;

function chemStateLabel(val){
  const v=Math.round(val==null?CHEM_START:+val);
  if(v>=85)return'Unstoppable';
  if(v>=65)return'Clicking';
  if(v>=36)return'Stable';
  if(v>=16)return'Frustrated';
  return'In Crisis';
}

function chemistryBonus(val){
  const v=clamp(Math.round(val==null?CHEM_START:+val),CHEM_MIN,CHEM_MAX);
  return+(0.006*(v-CHEM_START)).toFixed(4);
}

function squadChemistry(day){
  const wk=utcWeekKey(day);
  const sqRaw=Store.obj(RANK_SQUAD_KEY);
  const seaRaw=Store.obj(RANK_SEASON_KEY);
  const hasStored=seaRaw.chem!=null||sqRaw.chem!=null;
  const isV2=seaRaw.chemScale===2||sqRaw.chemScale===2;
  let value=CHEM_START;
  let migrated=false;
  if(hasStored){
    const rawNum=parseInt(seaRaw.chem!=null?seaRaw.chem:sqRaw.chem,10);
    if(!isV2&&isFinite(rawNum)&&rawNum>=-10&&rawNum<=10){
      value=clamp(Math.round(CHEM_START+rawNum*5),CHEM_MIN,CHEM_MAX);
      migrated=true;
    }else{
      value=clamp(isFinite(rawNum)?rawNum:CHEM_START,CHEM_MIN,CHEM_MAX);
    }
  }
  let streak=seaRaw.chemStreak!=null?(parseInt(seaRaw.chemStreak,10)||0)
    :sqRaw.chemStreak!=null?(parseInt(sqRaw.chemStreak,10)||0):0;
  let history=Array.isArray(seaRaw.chemHistory)?seaRaw.chemHistory.slice(-24):[];
  let recoveries=Math.max(0,parseInt(seaRaw.chemRecoveries,10)||0);
  const prevWeek=seaRaw.chemWeek||seaRaw.week||null;

  // Weekly UTC season boundary: gently pull chemistry 25% toward 50 and clear signed momentum streak
  if(prevWeek&&prevWeek!==wk&&value!==CHEM_START){
    value=clamp(Math.round(CHEM_START+(value-CHEM_START)*0.75),CHEM_MIN,CHEM_MAX);
    streak=0;
    Store.setJson(RANK_SEASON_KEY,{...seaRaw,chem:value,chemScale:2,chemStreak:0,chemWeek:wk,chemHistory:history,chemRecoveries:recoveries});
    if(Array.isArray(sqRaw.ids))Store.setJson(RANK_SQUAD_KEY,{...sqRaw,chem:value,chemScale:2,chemStreak:0});
  }else if(migrated){
    Store.setJson(RANK_SEASON_KEY,{...seaRaw,chem:value,chemScale:2,chemStreak:streak,chemWeek:prevWeek||wk,chemHistory:history,chemRecoveries:recoveries});
    if(Array.isArray(sqRaw.ids))Store.setJson(RANK_SQUAD_KEY,{...sqRaw,chem:value,chemScale:2,chemStreak:streak});
  }

  return{
    value,
    label:chemStateLabel(value),
    streak,
    bonus:chemistryBonus(value),
    week:wk,
    history,
    recoveries
  };
}

function chemStepOne(curChem,curStreak,won,dominant){
  const cur=clamp(Math.round(curChem==null?CHEM_START:+curChem),CHEM_MIN,CHEM_MAX);
  const w=!!won;
  const nextStreak=w?(curStreak>0?curStreak+1:1):(curStreak<0?curStreak-1:-1);
  const len=Math.abs(nextStreak);
  let mag=len>=3?3:len===2?2:1;
  if(dominant)mag=Math.min(3,mag+1);
  if(w&&cur<CHEM_START)mag=Math.min(3,mag+1);
  const delta=(w?1:-1)*clamp(mag,1,3);
  const nextChem=clamp(cur+delta,CHEM_MIN,CHEM_MAX);
  return{chem:nextChem,streak:nextStreak,delta:nextChem-cur,recovered:cur<CHEM_START&&nextChem>=CHEM_START};
}

function applySeriesChemistry(won,gameResults,matchId,opts){
  opts=opts||{};
  const day=opts.day;
  const before=squadChemistry(day);
  if(opts.exhibition||opts.defense){
    return{ok:true,skipped:true,before:before.value,after:before.value,delta:0,streak:before.streak,label:before.label,bonus:before.bonus};
  }
  const mid=matchId!=null?String(matchId):'';
  const seaRaw=Store.obj(RANK_SEASON_KEY);
  const seen=Array.isArray(seaRaw.chemMatchIds)?seaRaw.chemMatchIds.slice():[];
  if(mid&&seen.includes(mid)){
    return{ok:true,duplicate:true,before:before.value,after:before.value,delta:0,streak:before.streak,label:before.label,bonus:before.bonus};
  }

  let wA=0,wB=0;
  if(Array.isArray(gameResults)&&gameResults.length){
    for(const g of gameResults){
      let isWin=null;
      if(typeof g==='boolean')isWin=g;
      else if(typeof g==='number')isWin=g>0;
      else if(g&&typeof g==='object'){
        if(g.won!=null)isWin=!!g.won;
        else if(g.winner!=null)isWin=g.winner===0;
      }
      if(isWin===true)wA++;
      else if(isWin===false)wB++;
    }
  }
  const w=!!won;
  const dominant=(w&&wB<=1&&wA>=4)||(!w&&wA<=1&&wB>=4);
  const st=chemStepOne(before.value,before.streak,w,dominant);
  const chem=st.chem;
  const streak=st.streak;
  const recoveries=before.recoveries+(st.recovered?1:0);
  const steps=[st];

  const wk=before.week;
  const history=before.history.concat([{matchId:mid||null,won:!!won,before:before.value,after:chem,delta:chem-before.value,week:wk}]).slice(-24);
  if(mid)seen.push(mid);
  const trimmedIds=seen.slice(-40);

  // Preserve every existing field in both bag_rank_season and bag_rank_squad
  Store.setJson(RANK_SEASON_KEY,{
    ...seaRaw,
    week:seaRaw.week||wk,
    chem,
    chemScale:2,
    chemStreak:streak,
    chemWeek:wk,
    chemHistory:history,
    chemRecoveries:recoveries,
    chemMatchIds:trimmedIds
  });

  const sqRaw=Store.obj(RANK_SQUAD_KEY);
  const lineupSig=Array.isArray(sqRaw.ids)?sqRaw.ids.join('|'):'';
  Store.setJson(RANK_SQUAD_KEY,{
    ...sqRaw,
    chem,
    chemScale:2,
    chemStreak:streak,
    chemLineup:lineupSig
  });

  return{
    ok:true,
    before:before.value,
    after:chem,
    delta:chem-before.value,
    streak,
    label:chemStateLabel(chem),
    bonus:chemistryBonus(chem),
    recoveries,
    steps
  };
}
