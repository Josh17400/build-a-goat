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
const WHATS_NEW_V='1.0.4';
const WHATS_NEW_ITEMS=[
  ['trophy','March Madness 64-Team Bracket & Transfer Portal','Qualify for the 64-team Big Dance across 4 regions, play game-by-game with live box scores (or skip anytime), and enter the Transfer Portal between college seasons to jump to a new program.'],
  ['ball','Interactive NABL Playoffs & Career Playoff Stats','Play every Best-of-7 series game-by-game, Sim Series, or Skip Playoffs with a full East & West visual bracket — plus Career Playoff Totals tracked on your Profile and GOAT Plaque.'],
  ['globe','Global, Friends & Private Leaderboards','Compete worldwide with your Apple Game Center profile, find friends by name or Friend Code, and create private leagues to battle your squad on Pro and Hall of Fame.'],
  ['clock','New Ageless Trait & Natural Veteran Aging','No more forced retirements on high-OVR stars — Father Time ramps up naturally after 38, and the new Ageless trait delays decline into your late 30s without boosting ceiling.'],
  ['star','60+ New Random Events & Dating Arc','Over 60 brand-new good and bad random events across HS, College, and NABL — including a funny Girlfriend / Dating arc — with much stronger anti-repeat protection.'],
  ['sliders','Rebalanced Offseasons, GTP Store & Whole Career Sim','High-risk summer gambles now pay real jackpots above safe options, Whole Career sims straight to your recap in one tap, the GTP Store is fixed & rebalanced, and the creator steps cleanly Back / Next.']];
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
