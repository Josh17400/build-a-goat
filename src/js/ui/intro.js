// ---------- the intro: what the game is and how to play ----------
const INTRO=[['ball','This is Build a GOAT','Create a basketball player from scratch and live their whole career: high school, college, the draft and the NBA. Your goal is to retire as the Greatest Of All Time.'],
  ['user','Build your player','Pick your height and frame, spend your skill points and lock in two traits. The game tells you what kind of player you are becoming. Every choice has a tradeoff, and there is no perfect build.'],
  ['calendar','Play your career','Play it season by season. Make summer decisions, choose a college, decide when to declare, pick teams in free agency and take the last shot in Game 7. Spend your bonus points as you grow.'],
  ['goat','Becoming THE GOAT','Rings, MVPs, All-Star picks and big numbers build your GOAT score. Reach 350 and be #1 all-time to be crowned. Every GOAT you make becomes a legend the next one has to beat.'],
  ['refresh','If your first build doesn’t make it, don’t fear!','Almost nobody becomes the GOAT on the first try. Every Pro or Hall of Fame career earns GTP for one-time perks on your next player, and gems for permanent equipment (Rookie is for practice and earns neither). Every run makes the next one stronger.']];
function introHTML(){const i=UI().intro,[ic,t,d]=INTRO[i],last=i===INTRO.length-1;
  return`<div class="intro"><div class="row" style="justify-content:space-between"><div class="dots">${INTRO.map((x,j)=>`<i class="${j===i?'on':j<i?'done':''}"></i>`).join('')}</div>${last?'':'<button class="ghost sm" onclick="endIntro()">Skip</button>'}</div>
  <div class="introbig">${icon(ic)}</div><h1 style="text-align:center">${t}</h1><div class="sub" style="text-align:center;font-size:1rem">${d}</div></div>`+dock(`${i?'<div class="two"><button class="ghost" onclick="UI().intro--;render()">Back</button>':''}<button onclick="${last?'endIntro()':'UI().intro++;render()'}">${last?(S.stage==='build'?'Let’s build':'Back to your career'):'Next'}</button>${i?'</div>':''}`);}
const introSeen=()=>!!Store.get('bag_intro'),markIntroSeen=()=>Store.set('bag_intro','1');
const WHATS_NEW_V='1.1.0';
const WHATS_NEW_ITEMS=[
  ['trophy','All-Time Starting 5 & Trading Cards','Immortalize retired Hall of Fame builds as 10-tier Team Color Match trading cards (Base Hardwood → 1-of-1 Black Finite GOAT 10 Slab), flip any card in 3D to scout stats, earn Prism Points in Ranked 7-game series, and build your dynasty!'],
  ['crown','30 Milestone-Only Prestige Cosmetics','Unlock 10 collector frames (up to Obsidian Flame & Animated Mythic GOAT Crown), 10 avatar unlocks, and 10 titles earned strictly by skill and displayed across Leaderboards!'],
  ['gift','7-Day Daily Streak & GOAT Tokens','Claim escalating daily chests with a Day 7 GOAT Token jackpot, plus voluntary Token-or-Ad perks (Injury Rehab Clinic, Extra Era Spin, Secret Workout, Portal Refresh, Daily 2×).'],
  ['target','Weekly Challenges & Basketball Arcade','Compete in 8 rotating Weekly Challenges for bespoke Trophy Case medals, and play Three-Point Shootout & Draft Combine: Read & React daily!'],
  ['ball','The Floor General Era','A brand-new playmaking-first era where elite point guards, tight handles, and dime-droppers rule.'],
  ['pen','Creator Polish & Beard Color','“Build my own” now cleanly resets points (plus a new Reset Points button), and Beard Color is now independent of Hair Color!']];
const whatsNewSeen=()=>Store.get('bag_whatsnew')===WHATS_NEW_V;
const markWhatsNewSeen=()=>Store.set('bag_whatsnew',WHATS_NEW_V);
function closeWhatsNew(openLb){markWhatsNewSeen();UI().whatsNew=false;if(openLb){openMenu('lb');if(typeof LB!=='undefined')LB.open('global');return;}render();scrollTo(0,0);}
function whatsNewHTML(){return`<div class="intro">
  <div style="text-align:center;margin:10px 0 4px"><span class="pill gold">✨ Update ${WHATS_NEW_V}</span></div>
  <h1 style="text-align:center;margin-top:4px">What’s New in <span>Build a GOAT</span></h1>
  <div class="sub" style="text-align:center;margin-bottom:12px">Here’s what just landed in this update:</div>
  ${WHATS_NEW_ITEMS.map(([ic,t,d])=>`<div class="card"><div class="sh">${icon(ic)} <span class="grow">${t}</span></div><div class="sub">${d}</div></div>`).join('')}
  </div>`+dock(`<div class="two"><button class="ghost" onclick="closeWhatsNew(true)">🏆 Leaderboards</button><button onclick="closeWhatsNew(false)">Got It · Let’s Play</button></div>`);}
function endIntro(){markIntroSeen();markWhatsNewSeen();UI().intro=null;render();scrollTo(0,0);}
