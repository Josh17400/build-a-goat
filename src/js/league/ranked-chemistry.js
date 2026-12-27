// ---------- Ranked Starting 5 Engine v2: Dynamic Locker-Room Chemistry ----------
// Pure rules over Store (`bag_rank_squad` & `bag_rank_season`). Pure logic only.
const CHEM_MIN=-10;
const CHEM_MAX=10;

function chemStateLabel(val){
  const v=Math.round(+val||0);
  if(v>=8)return'Unstoppable';
  if(v>=4)return'Clicking';
  if(v>=-3)return'Stable';
  if(v>=-7)return'Frustrated';
  return'In Crisis';
}

function chemistryBonus(val){
  const v=clamp(Math.round(+val||0),CHEM_MIN,CHEM_MAX);
  return+(0.03*v).toFixed(4);
}

function squadChemistry(day){
  const wk=utcWeekKey(day);
  const sqRaw=Store.obj(RANK_SQUAD_KEY);
  const seaRaw=Store.obj(RANK_SEASON_KEY);
  let value=seaRaw.chem!=null?clamp(parseInt(seaRaw.chem,10)||0,CHEM_MIN,CHEM_MAX)
    :sqRaw.chem!=null?clamp(parseInt(sqRaw.chem,10)||0,CHEM_MIN,CHEM_MAX):0;
  let streak=seaRaw.chemStreak!=null?(parseInt(seaRaw.chemStreak,10)||0)
    :sqRaw.chemStreak!=null?(parseInt(sqRaw.chemStreak,10)||0):0;
  let history=Array.isArray(seaRaw.chemHistory)?seaRaw.chemHistory.slice(-24):[];
  let recoveries=Math.max(0,parseInt(seaRaw.chemRecoveries,10)||0);
  const prevWeek=seaRaw.chemWeek||seaRaw.week||null;

  // Weekly UTC season boundary: soft-reset chemistry halfway toward 0 and clear signed momentum streak
  if(prevWeek&&prevWeek!==wk&&value!==0){
    value=value>0?Math.floor(value*0.5):Math.ceil(value*0.5);
    streak=0;
    Store.setJson(RANK_SEASON_KEY,{...seaRaw,chem:value,chemStreak:0,chemWeek:wk,chemHistory:history,chemRecoveries:recoveries});
    if(Array.isArray(sqRaw.ids))Store.setJson(RANK_SQUAD_KEY,{...sqRaw,chem:value,chemStreak:0});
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

function chemStepOne(curChem,curStreak,won){
  const w=!!won;
  const nextStreak=w?(curStreak>0?curStreak+1:1):(curStreak<0?curStreak-1:-1);
  const dir=w?1:-1;
  const len=Math.abs(nextStreak);
  let delta=dir*(1+Math.min(3,len));
  if(w&&curChem<0)delta+=3;
  const nextChem=clamp(curChem+delta,CHEM_MIN,CHEM_MAX);
  return{chem:nextChem,streak:nextStreak,delta:nextChem-curChem,recovered:curChem<0&&nextChem>=0};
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

  const outcomes=[];
  if(Array.isArray(gameResults)&&gameResults.length){
    for(const g of gameResults){
      if(typeof g==='boolean')outcomes.push(g);
      else if(typeof g==='number')outcomes.push(g>0);
      else if(g&&typeof g==='object'){
        if(g.won!=null)outcomes.push(!!g.won);
        else if(g.winner!=null)outcomes.push(g.winner===0);
      }
    }
  }
  if(!outcomes.length)outcomes.push(!!won);

  let chem=before.value;
  let streak=before.streak;
  let recoveries=before.recoveries;
  const steps=[];
  for(const o of outcomes){
    const st=chemStepOne(chem,streak,o);
    chem=st.chem;
    streak=st.streak;
    if(st.recovered)recoveries++;
    steps.push(st);
  }

  const wk=before.week;
  const history=before.history.concat([{matchId:mid||null,won:!!won,before:before.value,after:chem,delta:chem-before.value,week:wk}]).slice(-24);
  if(mid)seen.push(mid);
  const trimmedIds=seen.slice(-40);

  // Preserve every existing field in both bag_rank_season and bag_rank_squad
  Store.setJson(RANK_SEASON_KEY,{
    ...seaRaw,
    week:seaRaw.week||wk,
    chem,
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
