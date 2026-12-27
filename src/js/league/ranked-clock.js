// ---------- Ranked Starting 5 Engine v2: Bounded Zero-Drift Decisecond Clock Allocator ----------
// Pure math: 7200 ds (12:00) per regulation quarter, 3000 ds (5:00) per OT.
// Initial actions: 50..240 ds (5..24s). ORB continuations: 20..140 ds (2..14s). Free throws freeze clock.
// Guarantees monotonic non-increasing timestamps and exact 0:00 end on every period.
const RANKED_REG_PERIOD_DS=7200;
const RANKED_OT_PERIOD_DS=3000;
const RANKED_INIT_MIN_DS=50;
const RANKED_INIT_MAX_DS=240;
const RANKED_ORB_MIN_DS=20;
const RANKED_ORB_MAX_DS=140;

function formatClockDs(ds){
  const v=Math.max(0,Math.round(+ds||0));
  if(v<=0)return'0:00';
  if(v<600){
    const sec=Math.floor(v/10);
    const tenths=v%10;
    return`0:${String(sec).padStart(2,'0')}.${tenths}`;
  }
  const totalSec=Math.floor(v/10);
  const min=Math.floor(totalSec/60);
  const sec=totalSec%60;
  return`${min}:${String(sec).padStart(2,'0')}`;
}

function allocatePeriodClocks(actions,periodNum,rng){
  const list=Array.isArray(actions)?actions:[];
  const n=list.length;
  const total=periodNum<=4?RANKED_REG_PERIOD_DS:RANKED_OT_PERIOD_DS;
  if(!n)return[];
  const draw=typeof rng==='function'?rng:()=>0.5;

  const minD=new Array(n);
  const maxD=new Array(n);
  let sumMin=0,sumMax=0;
  for(let i=0;i<n;i++){
    const a=list[i]||{};
    if(a.freeze){
      minD[i]=0;maxD[i]=0;
    }else if(a.isOrb){
      minD[i]=RANKED_ORB_MIN_DS;maxD[i]=RANKED_ORB_MAX_DS;
    }else{
      minD[i]=RANKED_INIT_MIN_DS;maxD[i]=RANKED_INIT_MAX_DS;
    }
    sumMin+=minD[i];
    sumMax+=maxD[i];
  }

  // Degenerate safety scaling only if synthetic caller passes extreme action counts
  if(sumMin>total&&sumMin>0){
    const scale=total/sumMin;
    for(let i=0;i<n;i++){
      if(minD[i]>0){
        minD[i]=Math.floor(minD[i]*scale);
        maxD[i]=Math.max(minD[i],Math.floor(maxD[i]*scale));
      }
    }
  }else if(sumMax<total&&sumMax>0){
    const scale=Math.ceil((total/sumMax)*1000)/1000;
    for(let i=0;i<n;i++){
      if(maxD[i]>0)maxD[i]=Math.ceil(maxD[i]*scale);
    }
  }

  // Suffix sums of remaining [min, max] durations after action i
  const remMin=new Array(n);
  const remMax=new Array(n);
  let accMin=0,accMax=0;
  for(let i=n-1;i>=0;i--){
    remMin[i]=accMin;
    remMax[i]=accMax;
    accMin+=minD[i];
    accMax+=maxD[i];
  }

  const out=new Array(n);
  let rem=total;
  let lastActive=-1;
  for(let i=n-1;i>=0;i--)if(maxD[i]>0){lastActive=i;break;}

  for(let i=0;i<n;i++){
    if(maxD[i]===0){
      out[i]={clockStart:rem,clockEnd:rem,duration:0};
      continue;
    }
    if(i===lastActive){
      const dur=rem;
      out[i]={clockStart:rem,clockEnd:0,duration:dur};
      rem=0;
      continue;
    }
    const lo=Math.max(minD[i],rem-remMax[i]);
    const hi=Math.min(maxD[i],rem-remMin[i]);
    let dur;
    if(lo>=hi){
      dur=Math.max(0,Math.min(rem,lo));
    }else{
      // Triangular mean-centered sample inside [lo, hi] for natural quarter pacing
      const u=(draw()+draw())*0.5;
      dur=lo+Math.floor(u*(hi-lo+1));
      if(dur>hi)dur=hi;
    }
    const end=Math.max(0,rem-dur);
    out[i]={clockStart:rem,clockEnd:end,duration:rem-end};
    rem=end;
  }
  return out;
}
