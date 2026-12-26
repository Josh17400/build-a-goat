// ---------- daily build (same dice for everyone today) ----------
// seeded PRNG whose state can be read and restored (saves, replays, playoff moments)
function makeRng(a){a>>>=0;const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};f.get=()=>a>>>0;f.set=v=>{a=v>>>0;};return f;}
const todayKey=()=>new Date().toISOString().slice(0,10);
function seedFrom(s){let h=1779033703;for(const c of s){h=Math.imul(h^c.charCodeAt(0),3432918353);h=h<<13|h>>>19;}return h>>>0;}
const dailyEra=(k=todayKey())=>ERAS[seedFrom('era'+k)%ERAS.length];
function flipDaily(){S.daily=!S.daily;if(!S.daily){if(S.perksHeld){S.perks=S.perksHeld;S.perksHeld=null;}if(S.spinsHeld!=null){S.spins=S.spinsHeld;S.spinsHeld=null;}trimToBudget();return;}
  S.diff='pro';S.perksHeld=Object.keys(S.perks||{}).length?{...S.perks}:null;S.spinsHeld=S.spins;S.perks={};if(S.picked.length>2)S.picked.length=2;S.height=Math.min(S.height,H_MAX);trimToBudget();S.era=dailyEra().id;}
const dailyBest=()=>{const d=Store.obj('bag_daily');return d.date===todayKey()?d.runs||[]:[];};

