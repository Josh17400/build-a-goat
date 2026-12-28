// ---------- Arcade Mini-Games: Three-Point Shootout & Draft Combine (Read & React) ----------
// 100% pure deterministic physics, timing grades, scoring & anti-grind rewards over Store (`bag_arcade`).
// Never touches DOM, Canvas, UI, Plat, SND or global career RNG (`R`/`S`).
const ARCADE_KEY='bag_arcade';
const ARCADE_DAILY_TRIES=3;

const SHOOTOUT_COURT={
  w:360,h:420,
  rimX:180,rimY:112,rimR:11,postR:3.5,ballR:9,
  gravity:1050,restitution:0.58,friction:0.82,stepHz:120
};
const SHOOTOUT_RACKS=[
  {x:44,y:205,lbl:'Left Corner'},
  {x:76,y:306,lbl:'Left Wing'},
  {x:180,y:344,lbl:'Top of Key'},
  {x:284,y:306,lbl:'Right Wing'},
  {x:316,y:205,lbl:'Right Corner'}
];

const COMBINE_CUES=['left','right','sag','closeout','double'];
const COMBINE_ANSWERS={left:'right',right:'left',sag:'up',closeout:'down',double:'pass'};

function arcadeStore(){
  const raw=Store.obj(ARCADE_KEY);
  return{
    day:raw.day||null,
    shootout:raw.shootout&&typeof raw.shootout==='object'?raw.shootout:{used:0,todayBest:0,paidComplete:false,paidSkilled:false},
    combine:raw.combine&&typeof raw.combine==='object'?raw.combine:{used:0,todayBest:0,paidComplete:false,paidSkilled:false},
    bestShootout:Math.max(0,parseInt(raw.bestShootout,10)||0),
    bestCombine:Math.max(0,parseInt(raw.bestCombine,10)||0),
    daysPlayed:Array.isArray(raw.daysPlayed)?raw.daysPlayed.slice(-120):[]
  };
}

function arcadeForDay(day){
  const d=String(day||todayKey()).slice(0,10);
  const st=arcadeStore();
  if(st.day!==d){
    st.day=d;
    st.shootout={used:0,todayBest:0,paidComplete:false,paidSkilled:false};
    st.combine={used:0,todayBest:0,paidComplete:false,paidSkilled:false};
  }
  return st;
}

function arcadeStatus(day){
  const st=arcadeForDay(day);
  return{
    day:st.day,
    triesMax:ARCADE_DAILY_TRIES,
    daysPlayed:st.daysPlayed.length,
    shootout:{
      used:st.shootout.used||0,
      left:Math.max(0,ARCADE_DAILY_TRIES-(st.shootout.used||0)),
      todayBest:st.shootout.todayBest||0,
      best:st.bestShootout||0,
      paidComplete:!!st.shootout.paidComplete,
      paidSkilled:!!st.shootout.paidSkilled
    },
    combine:{
      used:st.combine.used||0,
      left:Math.max(0,ARCADE_DAILY_TRIES-(st.combine.used||0)),
      todayBest:st.combine.todayBest||0,
      best:st.bestCombine||0,
      paidComplete:!!st.combine.paidComplete,
      paidSkilled:!!st.combine.paidSkilled
    }
  };
}

// ---------- Three-Point Shootout ----------
function shootoutCreate(seed){
  const s=(seed==null?seedFrom('shootout|'+todayKey()):seed)>>>0;
  const r=makeRng(s);
  const shots=[];
  for(let rack=0;rack<5;rack++){
    const o=SHOOTOUT_RACKS[rack];
    const dist=Math.hypot(o.x-SHOOTOUT_COURT.rimX,o.y-SHOOTOUT_COURT.rimY);
    const normDist=clamp((dist-140)/110,0,1);
    const T=+(0.66+0.10*normDist).toFixed(4);
    const H=+(82+36*normDist).toFixed(2);
    for(let ball=0;ball<3;ball++){
      const offset=Math.round(r()*90-45);
      const money=ball===2;
      shots.push({
        index:rack*3+ball,
        rack,
        ball,
        rackLbl:o.lbl,
        money,
        pts:money?2:1,
        x:o.x,
        y:o.y,
        targetMs:580+35*rack+offset,
        perfectWin:rack===4?26:32,
        T,
        H
      });
    }
  }
  return{seed:s,durationMs:36000,slotMs:2400,maxScore:20,court:SHOOTOUT_COURT,shots};
}

function shootoutGrade(shot,releaseMs){
  const target=shot.targetMs;
  const signedErr=(+releaseMs||0)-target;
  const err=Math.abs(signedErr);
  const pWin=shot.perfectWin??(shot.rack===4?26:32);
  const dir=signedErr<0?-1:1;
  if(err<=pWin)return{grade:'perfect',made:true,pts:shot.pts,swish:true,rimHit:false,err,signedErr,targetOffsetX:0};
  if(err<=64)return{grade:'clean',made:true,pts:shot.pts,swish:true,rimHit:false,err,signedErr,targetOffsetX:+(signedErr*0.04).toFixed(2)};
  if(err<=92)return{grade:'rim_in',made:true,pts:shot.pts,swish:false,rimHit:true,err,signedErr,targetOffsetX:+(dir*7.5).toFixed(2)};
  if(err<=125)return{grade:'rim_out',made:false,pts:0,swish:false,rimHit:true,err,signedErr,targetOffsetX:+(dir*11.5).toFixed(2)};
  return{grade:'miss',made:false,pts:0,swish:false,rimHit:false,err,signedErr,targetOffsetX:+(dir*26).toFixed(2)};
}

function shootoutArcPoint(shot,u,targetOffsetX){
  const t=clamp(+u||0,0,1);
  const x0=shot.x,y0=shot.y;
  const x1=SHOOTOUT_COURT.rimX+(+targetOffsetX||0),y1=SHOOTOUT_COURT.rimY;
  const x=(1-t)*x0+t*x1;
  const y=(1-t)*y0+t*y1-4*shot.H*t*(1-t);
  const scale=1-0.28*t+0.14*4*t*(1-t);
  return{x,y,scale,u:t};
}

function shootoutStepBounce(ball,dt){
  const step=dt>0?dt:(1/SHOOTOUT_COURT.stepHz);
  let x=ball.x,y=ball.y,vx=ball.vx,vy=ball.vy,bounces=ball.bounces||0,hit=false;
  vy+=SHOOTOUT_COURT.gravity*step;
  x+=vx*step;
  y+=vy*step;
  const posts=[[SHOOTOUT_COURT.rimX-SHOOTOUT_COURT.rimR,SHOOTOUT_COURT.rimY],[SHOOTOUT_COURT.rimX+SHOOTOUT_COURT.rimR,SHOOTOUT_COURT.rimY]];
  const hitR=SHOOTOUT_COURT.ballR+SHOOTOUT_COURT.postR;
  for(const[px,py]of posts){
    const dx=x-px,dy=y-py,dist=Math.hypot(dx,dy);
    if(dist>0&&dist<hitR){
      const nx=dx/dist,ny=dy/dist;
      const vn=vx*nx+vy*ny;
      if(vn<0){
        const tx=-ny,ty=nx;
        const vt=vx*tx+vy*ty;
        const e=SHOOTOUT_COURT.restitution,f=SHOOTOUT_COURT.friction;
        const vn2=vn-(1+e)*vn;
        const vt2=vt*f;
        vx=vn2*nx+vt2*tx;
        vy=vn2*ny+vt2*ty;
        x=px+nx*hitR;
        y=py+ny*hitR;
        bounces++;
        hit=true;
      }
    }
  }
  return{x,y,vx,vy,bounces,hit};
}

function shootoutEvalSequence(game,releases){
  let score=0,makes=0,perfects=0,streak=0,maxStreak=0;
  const results=[];
  const shots=game.shots||[];
  for(let i=0;i<shots.length;i++){
    const s=shots[i];
    const rel=releases[i];
    const g=rel==null?{grade:'miss',made:false,pts:0,swish:false,rimHit:false,err:999,signedErr:999,targetOffsetX:26}:shootoutGrade(s,rel);
    if(g.made){
      score+=g.pts;makes++;streak++;
      if(streak>maxStreak)maxStreak=streak;
      if(g.grade==='perfect')perfects++;
    }else{
      streak=0;
    }
    results.push({...g,index:i,rack:s.rack,money:s.money,streak,fire:streak>=3,trail:streak>=5});
  }
  return{score:clamp(score,0,20),makes,perfects,maxStreak,heatLevel:maxStreak>=5?2:maxStreak>=3?1:0,results};
}

function shootoutFinish(shots,scored,day){
  const d=String(day||todayKey()).slice(0,10);
  let score=0,perfects=0,makes=0,maxStreak=0;
  if(Array.isArray(shots)){
    let streak=0;
    for(const s of shots){
      if(!s)continue;
      if(s.made){
        score+=(s.pts||0);makes++;streak++;
        if(streak>maxStreak)maxStreak=streak;
        if(s.grade==='perfect')perfects++;
      }else{
        streak=0;
      }
    }
  }else if(shots&&typeof shots==='object'){
    score=shots.score||0;
    perfects=shots.perfects||0;
    makes=shots.makes||0;
    maxStreak=shots.maxStreak||0;
  }
  score=clamp(Math.round(score),0,20);
  const heatLevel=maxStreak>=5?2:maxStreak>=3?1:0;
  if(!scored){
    return{ok:true,practice:true,score,perfects,makes,maxStreak,heatLevel,gems:0,gtp:0,tokens:0,overflowGems:0};
  }
  const st=arcadeForDay(d);
  if((st.shootout.used||0)>=ARCADE_DAILY_TRIES){
    return{ok:false,reason:'limit',attemptsLeft:0,score,perfects,makes,maxStreak,heatLevel};
  }
  st.shootout.used=(st.shootout.used||0)+1;
  if(score>(st.shootout.todayBest||0))st.shootout.todayBest=score;
  if(score>(st.bestShootout||0))st.bestShootout=score;
  if(!st.daysPlayed.includes(d))st.daysPlayed.push(d);
  let gemsEarned=0,gtpEarned=0,tokensEarned=0,overflowGems=0;
  if(!st.shootout.paidComplete){
    st.shootout.paidComplete=true;
    gemsEarned+=1;addGems(1);
  }
  if(score>=14&&!st.shootout.paidSkilled){
    st.shootout.paidSkilled=true;
    gtpEarned+=1;setGtp(gtpBank()+1);
  }
  if(score>=19&&perfects>=10){
    const tok=grantToken('arcade',utcWeekKey(d),d);
    if(tok&&tok.ok){tokensEarned=tok.tokens||0;overflowGems=tok.overflowGems||0;}
  }
  Store.setJson(ARCADE_KEY,st);
  if(!globalThis.__io&&typeof recordMilestoneProgress==='function'){
    recordMilestoneProgress({type:'arcade',game:'shootout',day:d,daysPlayed:st.daysPlayed.length,score,perfects});
  }
  return{
    ok:true,
    practice:false,
    score,
    perfects,
    makes,
    maxStreak,
    heatLevel,
    gems:gemsEarned,
    gtp:gtpEarned,
    tokens:tokensEarned,
    overflowGems,
    attemptsLeft:Math.max(0,ARCADE_DAILY_TRIES-st.shootout.used),
    best:st.bestShootout
  };
}

// ---------- Draft Combine — Read & React ----------
function combineCreate(seed){
  const s=(seed==null?seedFrom('combine|'+todayKey()):seed)>>>0;
  const r=makeRng(s);
  const reads=[];
  const slotMs=2100;
  for(let i=0;i<24;i++){
    const cue=COMBINE_CUES[Math.floor(r()*COMBINE_CUES.length)];
    const jitter=Math.floor(r()*280);
    const cueDelayMs=i===0?900:400+jitter;
    reads.push({
      index:i,
      cue,
      answer:COMBINE_ANSWERS[cue],
      cueDelayMs,
      windowMs:1150-15*i,
      slotMs,
      spotlight:(i+1)%6===0
    });
  }
  return{seed:s,durationMs:24*slotMs,count:24,reads};
}

function combineClassifySwipe(dx,dy){
  const ax=Math.abs(+dx||0),ay=Math.abs(+dy||0);
  if(Math.hypot(ax,ay)<22)return null;
  return ax>=ay?(dx>0?'right':'left'):(dy>0?'down':'up');
}

function combineScoreRead(read,action,reactionMs,streak){
  const st=Math.max(0,parseInt(streak,10)||0);
  if(action==='false_start'||(+reactionMs)<0){
    return{correct:false,falseStart:true,delta:-20,nextStreak:0,speed:0};
  }
  const rt=+reactionMs;
  const win=read.windowMs||660;
  if(action===read.answer&&rt>=0&&rt<=win){
    const speed=clamp(1-rt/win,0,1);
    const delta=Math.round(60+40*speed)+5*Math.min(st,4);
    return{correct:true,falseStart:false,delta,nextStreak:st+1,speed};
  }
  return{correct:false,falseStart:false,delta:0,nextStreak:0,speed:0};
}

function combineFinish(results,scored,day){
  const d=String(day||todayKey()).slice(0,10);
  let score=0,mistakes=0,falseStarts=0,correct=0,maxStreak=0;
  if(Array.isArray(results)){
    let streak=0;
    for(const r of results){
      if(!r)continue;
      score=Math.max(0,score+(r.delta||0));
      if(r.correct){
        correct++;streak++;
        if(streak>maxStreak)maxStreak=streak;
      }else{
        streak=0;mistakes++;
        if(r.falseStart)falseStarts++;
      }
    }
  }else if(results&&typeof results==='object'){
    score=Math.max(0,Math.round(results.score||0));
    mistakes=Math.max(0,parseInt(results.mistakes,10)||0);
    falseStarts=Math.max(0,parseInt(results.falseStarts,10)||0);
    correct=Math.max(0,parseInt(results.correct,10)||0);
    maxStreak=Math.max(0,parseInt(results.maxStreak,10)||0);
  }
  if(!scored){
    return{ok:true,practice:true,score,mistakes,falseStarts,correct,maxStreak,gems:0,gtp:0,tokens:0,overflowGems:0};
  }
  const st=arcadeForDay(d);
  if((st.combine.used||0)>=ARCADE_DAILY_TRIES){
    return{ok:false,reason:'limit',attemptsLeft:0,score,mistakes,falseStarts,correct,maxStreak};
  }
  st.combine.used=(st.combine.used||0)+1;
  if(score>(st.combine.todayBest||0))st.combine.todayBest=score;
  if(score>(st.bestCombine||0))st.bestCombine=score;
  if(!st.daysPlayed.includes(d))st.daysPlayed.push(d);
  let gemsEarned=0,gtpEarned=0,tokensEarned=0,overflowGems=0;
  if(!st.combine.paidComplete){
    st.combine.paidComplete=true;
    gemsEarned+=1;addGems(1);
  }
  if(score>=1850&&!st.combine.paidSkilled){
    st.combine.paidSkilled=true;
    gtpEarned+=1;setGtp(gtpBank()+1);
  }
  if(score>=2350&&mistakes===0){
    const tok=grantToken('arcade',utcWeekKey(d),d);
    if(tok&&tok.ok){tokensEarned=tok.tokens||0;overflowGems=tok.overflowGems||0;}
  }
  Store.setJson(ARCADE_KEY,st);
  if(!globalThis.__io&&typeof recordMilestoneProgress==='function'){
    recordMilestoneProgress({type:'arcade',game:'combine',day:d,daysPlayed:st.daysPlayed.length,score,mistakes});
  }
  return{
    ok:true,
    practice:false,
    score,
    mistakes,
    falseStarts,
    correct,
    maxStreak,
    gems:gemsEarned,
    gtp:gtpEarned,
    tokens:tokensEarned,
    overflowGems,
    attemptsLeft:Math.max(0,ARCADE_DAILY_TRIES-st.combine.used),
    best:st.bestCombine
  };
}
