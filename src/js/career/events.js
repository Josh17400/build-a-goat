// ---------- events ----------
const luckLvl=()=>(S&&S.traits&&S.traits.lucky!=null)?S.traits.lucky:3;
function hsEvents(){const t=S.traits,coin=()=>clamp(.5+(luckLvl()-3)*.06,.2,.8);return[
  {pos:1,w:/mixtape|highlight tape/i.test((S.summerNote||[])[1]||'')?0:8+t.star*2,f:()=>{S.hype+=8;addBank(2);return[1,onlineEra()?'📹 Your highlight reel goes viral, 4 million views overnight. +12 pts':'📹 Your dunk leads every sports show in the country for a week. +12 pts']}},
  {pos:1,tag:'perf',w:9,f:()=>{S.hype+=5;addBank(3);return[1,'📈 Breakout season — coaches across the state take notice. +18 pts']}},
  {pos:1,w:S.summerNote?0:4+t.work*2,f:()=>{addBank(2);S.ceiling+=1;return[1,'💪 You live in the gym all summer. +12 pts, ceiling up']}},
  {pos:1,w:6,f:()=>{S.hype+=7;addBank(1);return[1,'⭐ You torch an elite national camp. +6 pts, big hype']}},
  {w:7,f:()=>{const g=ri(1,3);S.height+=g;let m=`📏 Growth spurt! You shoot up ${g}" (now ${ht(S.height)})`;if(R()<1-coin()){S.attrs.handle=Math.max(MIN_A,S.attrs.handle-4);S.attrs.three=Math.max(MIN_A,S.attrs.three-3);up('oreb',2);up('blk',2);m+=' — but your handle and jumper get clunky';return[0,m];}return[1,m+' and keep your coordination']}},
  {neg:1,w:9-t.dur,repeatable:true,f:()=>injuryHS()},
  {neg:1,w:4,f:()=>{S.hype-=6;addBank(-1);return[-1,'📚 Your grades slip and you sit out three games. -3 pts']}},
  {neg:1,w:3+(5-t.coach),f:()=>{S.hype-=3;addBank(-1);return[-1,'😤 You clash with your coach, and your minutes get cut. -3 pts']}},
  {tag:'perf',w:8,f:()=>{addBank(1);return[0,'🏀 Quiet, steady year. +6 pts']}},
  {tag:'perf',w:4,f:()=>{if(ovr()+S.hype*.2>58){S.hype+=6;addBank(2);return[1,'🏆 You lead your school to a state championship! +12 pts']}addBank(1);return[0,'🏀 Your team falls short in the playoffs. +6 pts']}},
  {pos:1,tag:'perf',w:ovr()>=55?5:0,f:()=>{S.hype+=6;addBank(2);return[1,'🔥 You drop 50 in the rivalry game. The whole town is talking. +12 pts']}},
  {neg:1,w:S.summerNote?0:6-t.work,f:()=>{addBank(-1);return[-1,'🎮 You spend the whole summer playing video games. -3 pts']}},
  {w:4,f:()=>{if(R()<coin()){S.hype+=5;addBank(1);return[1,'🏫 You transfer to a hoops powerhouse and start right away. +6 pts']}S.hype-=2;return[0,'🏫 You transfer to a powerhouse and split time with a senior star']}},
  {pos:1,w:ovr()>58?4:1,f:()=>{S.hype+=9;addBank(2);return[1,'🌎 You make the U17 national team and win gold. +12 pts']}},
  {pos:1,w:5,f:()=>{up('iq',2);addBank(1);return[1,'👨‍👦 Your dad rebounds for you every morning at 5 AM. +2 IQ, +6 pts']}},
  {neg:1,tag:'perf',w:S.hs.length===1?7:0,f:()=>{S.hype-=4;return[-1,'📉 A sophomore slump. The hype train slows down']}},
  {pos:1,w:3,f:()=>{S.ceiling+=1.5;S.hype+=2;return[1,'👟 Your shoe size jumps three sizes. Doctors expect more growth. Ceiling up']}},
  {neg:1,w:4,f:()=>{S.hype-=3;return[-1,onlineEra()?'📹 You get posterized in a clip with 10 million views. Brutal':'📹 You get posterized, and it runs on every highlight show for a month. Brutal']}},
  {pos:1,w:S.summerNote?0:5,f:()=>{S.hype+=5;addBank(1);return[1,'🏆 You win the summer AAU circuit. +6 pts']}},
  {w:4,f:()=>{if(R()<coin()){up('three',4);return[1,'🧪 You rebuild your jump shot form, and it works! +4 Three-Point']}S.attrs.three=Math.max(MIN_A,S.attrs.three-3);return[-1,'🧪 You try a new jump shot form. It is a disaster. -3 Three-Point']}},
  {pos:1,w:3,f:()=>{S.hype+=4;return[1,'📰 You land on the cover of a national high school magazine']}},
  {w:3,f:()=>{up('str',3);S.attrs.speed=Math.max(MIN_A,S.attrs.speed-1);return[0,'🏈 You play football in the fall. +3 Strength, -1 Speed']}},
  {pos:1,tag:'perf',w:4,f:()=>{S.hype+=5;addBank(1);return[1,'🚨 You hit a buzzer-beater to win the regional final. +6 pts']}},
  {neg:1,w:3,f:()=>{addBank(-1);S.hype-=2;return[-1,'🤒 Mono knocks you out for six weeks. -3 pts']}},
  {pos:1,w:3,f:()=>{up('iq',3);return[1,'🧠 A retired college coach starts mentoring you. +3 IQ']}},
  {neg:1,w:3,f:()=>{addBank(-1);return[-1,'🏫 Your school cuts the basketball budget. No trainer, no film. -3 pts']}},
  {pos:1,w:ovr()>=60?4:0,f:()=>{S.hype+=8;return[1,'🌟 You get invited to the national high school all-star game']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.hype-=4;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-1);return[-1,'😬 You get ejected from the state semifinal for taunting. -1 Consistency']}},
  {pos:1,w:4,f:()=>{up('str',3);return[1,'🏋️ You bench 225 for the first time. +3 Strength']}},
  {w:3,f:()=>{S.hype-=1;addBank(1);return[0,'🏠 Your family moves across the country. New school, fresh start. +6 pts']}},
  {neg:1,w:2+(5-t.work),f:()=>{S.hype-=2;addBank(-1);return[-1,'📵 You get benched for skipping practice. -3 pts']}},
  {pos:1,w:3,f:()=>{S.hype+=4;return[1,'🎤 The local news runs a feature on you']}},
  {neg:1,w:3,f:()=>{S.attrs.speed=Math.max(MIN_A,S.attrs.speed-2);return[-1,'🦵 You get shin splints from overtraining. -2 Speed']}},
  {pos:1,tag:'perf',w:4,f:()=>{S.hype+=2;addBank(1);return[1,'🤝 You team up with a future D1 point guard. Easy buckets all year. +6 pts']}},
  {pos:1,w:es('three')>=55?4:1,f:()=>{up('three',3);S.hype+=2;return[1,'🎯 You win the state 3-point contest. +3 Three-Point']}},
  // 10 new HS good events
  {pos:1,w:4,f:()=>{up('three',4);up('cons',3);return[1,'🔑 The janitor gives you a gym key — 6 AM shooting sessions every day. +4 Three-Point, +3 Consistency']}},
  {pos:1,tag:'perf',w:ovr()>=54?4:1,f:()=>{S.hype+=8;S.bank+=9;return[1,'🎥 A pro scout sits courtside for your 35-point triple-double. +9 pts, big hype']}},
  {pos:1,tag:'perf',w:4,f:()=>{S.hype+=7;S.bank+=6;return[1,'🔥 You erupt for 24 points in a single quarter against the #1 team in the state. +6 pts']}},
  {pos:1,w:4,f:()=>{S.hype+=6;S.bank+=6;return[1,'👟 A shoe brand invites you to their exclusive high school elite showcase. +6 pts']}},
  {pos:1,w:4,f:()=>{up('iq',4);up('pass',3);return[1,'🧠 You memorize the varsity playbook in two days — coach puts the ball in your hands. +4 IQ, +3 Passing']}},
  {pos:1,tag:'perf',w:4,f:()=>{up('perD',4);up('lat',4);S.hype+=5;return[1,'🛡️ You lock up the #1 recruit in the state to 2-for-14 shooting. +4 Perimeter D, +4 Lateral Quickness']}},
  {pos:1,w:4,f:()=>{up('vert',4);S.hype+=5;return[1,'🛫 You throw down a windmill dunk in warmups that shuts the whole gym down. +4 Vertical']}},
  {pos:1,tag:'perf',w:4,f:()=>{up('stl',3);S.bank+=6;S.hype+=5;return[1,'🥇 You win MVP of the holiday classic on a game-winning steal. +3 Steal, +6 pts']}},
  {pos:1,w:4,f:()=>{up('speed',4);up('stam',3);return[1,'⚡ You work with the track sprint coach on footwork all spring. +4 Speed, +3 Stamina']}},
  {pos:1,w:3,f:()=>{S.ceiling+=1;S.bank+=6;return[1,'🏀 A former pro from your hometown runs private 1-on-1 sessions with you. +6 pts, ceiling up']}},
  // 10 new HS bad events
  {neg:1,w:3,f:()=>{S.attrs.speed=Math.max(MIN_A,S.attrs.speed-2);S.hype-=2;return[-1,'👟 Your shoe blows out mid-drive on TV and you tweak your ankle. -2 Speed']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);S.hype-=4;return[-1,'😤 Two quick technicals in the district final send you to the locker room early. -2 Consistency']}},
  {neg:1,w:3,f:()=>{S.hype-=4;S.attrs.perD=Math.max(MIN_A,S.attrs.perD-2);return[-1,'📉 A scouting blog labels you "all flash, no defense" — your stock dips. -2 Perimeter D']}},
  {neg:1,w:3,f:()=>{S.hype-=3;addBank(-1);return[-1,'🚌 A blizzard strands your team bus before the holiday showcase and you miss the scouts. -3 pts']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.hype-=5;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'🥶 You go 0-for-11 in front of three Blue Blood head coaches. -2 Consistency']}},
  {neg:1,w:3,f:()=>{S.attrs.stam=Math.max(MIN_A,S.attrs.stam-2);addBank(-1);return[-1,'🤒 A bad flu rips through the locker room right before playoffs. -2 Stamina, -3 pts']}},
  {neg:1,w:3,f:()=>{S.attrs.cons=Math.max(MIN_A,S.attrs.cons-3);S.hype-=2;return[-1,'💔 A brutal breakup right before conference play has your head out of the game. -3 Consistency']}},
  {neg:1,w:3,f:()=>{S.hype-=3;addBank(-1);return[-1,'🪑 Your coach installs a slow-down offense that cuts your touches in half. -3 pts']}},
  {neg:1,w:3,f:()=>{S.attrs.vert=Math.max(MIN_A,S.attrs.vert-2);S.attrs.str=Math.max(MIN_A,S.attrs.str-2);return[-1,'🏋️ Bad lifting form tweaks your lower back for a month. -2 Vertical, -2 Strength']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.hype-=5;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'🗣️ Trash talk before the rivalry game backfires when they beat you by 30. -2 Consistency']}},
  // funny girlfriend arc (HS)
  {pos:1,w:!S.gf?4:0,f:()=>{S.gf=1;up('cons',3);S.hype+=4;return[1,'💘 You drain the homecoming game-winner and the cheer captain asks for your number — you’ve got a girlfriend! +3 Consistency']}},
  {pos:1,w:!S.gf?4:0,f:()=>{S.gf=1;up('iq',3);up('cons',3);return[1,'💘 You tutor a classmate before finals and end up dating — she keeps you locked in and on time to every practice. +3 IQ, +3 Consistency']}},
  {pos:1,w:!S.gf?4:0,f:()=>{S.gf=1;up('stam',3);S.hype+=4;return[1,'💘 Your pep-rally dunk steals the show and your crush slides into your DMs — official! +3 Stamina']}},
  {pos:1,w:S.gf?4:0,f:()=>{up('ft',4);up('cons',3);return[1,'❤️ Your girlfriend brings a giant cutout of your face to every home game — you don’t miss a free throw all month. +4 Free Throw, +3 Consistency']}},
  {neg:1,w:S.gf?4:0,f:()=>{S.gf=0;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-3);S.hype-=3;return[-1,'💔 You forget your girlfriend’s birthday during a 6-hour pickup run — she dumps you on the spot. -3 Consistency']}},
  {neg:1,w:S.gf?4:0,f:()=>{S.gf=0;S.attrs.ft=Math.max(MIN_A,S.attrs.ft-3);S.attrs.cons=Math.max(MIN_A,S.attrs.cons-3);return[-1,'💔 You air-ball two free throws in front of your girlfriend’s whole family and she ghosts you the next morning. -3 Free Throw, -3 Consistency']}},
  {neg:1,w:!S.gf?3:0,f:()=>{S.attrs.vert=Math.max(MIN_A,S.attrs.vert-2);S.hype-=3;return[-1,'😬 You try a flashy 360 dunk to impress your crush in the bleachers and get rim-stuffed into next week. -2 Vertical']}},
];}
function injuryHS(){const r=R()*(1+(3-S.traits.dur)*.15);
  if(r>.92){S.injuryProne=true;S.ceiling-=3;S.attrs.speed=Math.max(MIN_A,S.attrs.speed-5);S.attrs.vert=Math.max(MIN_A,S.attrs.vert-5);S.hype-=8;S.hurt=1;addBank(-2);return[-1,`🚑 ${capF(pick(INJ.major))} — you miss most of the season. Your ceiling drops, -6 pts`];}
  S.hype-=3;addBank(-1);return[-1,`🤕 ${capF(pick(INJ.minor))} costs you a few weeks. -3 pts`];}
function colEvents(y){const t=S.traits;return[
  {pos:1,w:onlineEra()?7+t.star:0,f:()=>{S.hype+=6;addBank(1);return[1,'💰 You land a huge NIL deal — your face is on billboards. +6 pts']}},
  {pos:1,tag:'perf',w:ovr()>=62?8:0,f:()=>{S.hype+=6;addBank(3);return[1,'📈 You put up a 40-point game on national TV. +18 pts']}},
  {pos:1,w:4+t.work*2,f:()=>{addBank(2);S.ceiling+=1.5;return[1,'💪 You rebuild your jumper over the summer. +12 pts, ceiling up']}},
  {pos:1,w:4+t.coach,f:()=>{up('iq',4);addBank(1);return[1,'🧠 Coach turns you into a film junkie. +4 IQ, +6 pts']}},
  {neg:1,w:9-t.dur,repeatable:true,f:()=>injuryCol()},
  {neg:1,w:3+(5-t.coach),f:()=>{S.hype-=4;addBank(-1);return[-1,'😤 You get benched for two games after a blowup with the staff. -3 pts']}},
  {neg:1,w:y>=3?8:1,f:()=>{S.hype-=6;return[-1,'🧓 Scouts start whispering: "What more is there to develop?"']}},
  {tag:'perf',w:6,f:()=>{addBank(1);return[0,'🏀 Steady, efficient year. +6 pts']}},
  {pos:1,w:4,f:()=>{S.hype+=4;return[1,'🎤 Your press conference goes viral for all the right reasons']}},
  {pos:1,tag:'perf',w:5,f:()=>{S.hype+=6;up('cons',2);addBank(1);return[1,'🧊 You hit a buzzer-beater against the rival school! +2 Consistency, +6 pts']}},
  {pos:1,tag:'perf',w:ovr()>=60?5:0,f:()=>{S.hype+=5;addBank(1);return[1,'🌴 You win MVP of a big holiday tournament. +6 pts']}},
  {neg:1,tag:'perf',w:4,f:()=>{S.attrs.three=Math.max(MIN_A,S.attrs.three-2);S.hype-=3;return[-1,'🥶 You hit a shooting slump all of January. -2 Three-Point']}},
  {pos:1,w:3,f:()=>{up('iq',2);S.hype+=1;return[1,'📚 You are named Academic All-American. +2 IQ']}},
  {w:4,f:()=>{up('str',4);S.attrs.speed=Math.max(MIN_A,S.attrs.speed-1);return[0,'🏋️ The strength coach adds 15 pounds of muscle. +4 Strength, -1 Speed']}},
  {neg:1,tag:'perf',w:S.col.length>=1?4:0,f:()=>{S.hype-=3;return[-1,'🧑‍🤝‍🧑 A five-star freshman joins the team and takes your shots']}},
  {pos:1,tag:'perf',w:es('three')>=60&&ovr()>=56?5:0,f:()=>{up('three',3);S.hype+=2;return[1,'🎯 You lead the conference in 3-point percentage. +3 Three-Point']}},
  {neg:1,w:2,f:()=>{S.banned=true;S.hype-=4;return[-1,'🚨 NCAA sanctions hit the program. No postseason this year']}},
  {pos:1,w:3,f:()=>{addBank(2);S.hype+=3;return[1,'🎥 You spend the summer working out with NBA pros. +12 pts']}},
  {neg:1,w:3,f:()=>{S.hype-=2;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'📱 You get into an online beef with a rival fan base. -2 Consistency']}},
  {pos:1,tag:'perf',w:4,f:()=>{S.hype+=6;addBank(1);return[1,'📺 You hit a game-winner on Saturday-night national TV. +6 pts']}},
  {neg:1,w:3,f:()=>{S.attrs.cons=Math.max(MIN_A,S.attrs.cons-1);return[-1,'🤕 You break your nose and play in a mask for a month. -1 Consistency']}},
  {pos:1,w:4,f:()=>{up('post',3);return[1,'🧑‍🏫 An assistant coach rebuilds your footwork. +3 Post Moves']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.hype-=4;return[-1,'📉 You get benched for three games during conference play']}},
  {pos:1,tag:'perf',w:ovr()>=60?4:0,f:()=>{S.hype+=6;addBank(1);return[1,'🏆 You are named first-team all-conference. +6 pts']}},
  {neg:1,w:2+(5-t.work)*.5,f:()=>{S.hype-=3;addBank(-1);return[-1,'🎓 You land on academic probation and miss three games. -3 pts']}},
  {pos:1,w:3,f:()=>{S.hype+=4;S.traits.lead=Math.min(5,S.traits.lead+1);return[1,'🎤 Your locker-room speech after a tough loss goes viral. +1 Leadership']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.hype-=3;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'🧊 You miss two free throws that would have won the rivalry game. -2 Consistency']}},
  {pos:1,w:4,f:()=>{up('vert',3);return[1,'🦘 You add two inches to your vertical in the weight room. +3 Vertical']}},
  {neg:1,w:3,f:()=>{S.hype-=2;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'🔄 Your head coach leaves for the NBA. New system, rough adjustment. -2 Consistency']}},
  {pos:1,w:y>=2?4:0,f:()=>{S.hype+=5;addBank(1);return[1,'📋 NBA scouts pack the gym every night. Draft buzz grows. +6 pts']}},
  {neg:1,w:3,f:()=>{S.hype-=2;return[-1,'😷 You get food poisoning the night before the big tournament game']}},
  {w:3,f:()=>{S.hype+=5;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-1);return[0,'🎮 You become the cover athlete of a college hoops video game. Big hype, more distractions']}},
  // 10 new College good events
  {pos:1,tag:'perf',w:4,f:()=>{S.hype+=7;S.bank+=9;return[1,'🏟️ You silence a hostile 20,000-seat rival arena with a 35-point masterpiece. +9 pts']}},
  {pos:1,tag:'perf',w:4,f:()=>{up('perD',4);up('stl',3);S.hype+=5;return[1,'🛡️ You hold the conference’s leading scorer to 4 points — scouts rave. +4 Perimeter D, +3 Steal']}},
  {pos:1,tag:'perf',w:4,f:()=>{up('dreb',4);up('oreb',3);S.hype+=5;return[1,'🔥 You drop a 20-point, 15-rebound monster game on Senior Night. +4 Def. Rebound, +3 Off. Rebound']}},
  {pos:1,tag:'perf',w:es('three')>=55?4:2,f:()=>{up('three',5);S.hype+=6;return[1,'🎯 You drill 9 threes in a single half to tie the school record. +5 Three-Point']}},
  {pos:1,w:4,f:()=>{up('iq',4);up('pass',3);S.traits.lead=Math.min(5,S.traits.lead+1);return[1,'🧠 You lead players-only film sessions and become a coach on the floor. +4 IQ, +3 Passing, +1 Leadership']}},
  {pos:1,tag:'perf',w:4,f:()=>{up('intD',4);up('blk',3);S.hype+=6;return[1,'🏆 You are named Conference Defensive Player of the Year. +4 Interior D, +3 Block']}},
  {pos:1,w:4,f:()=>{S.hype+=8;S.bank+=6;return[1,'📺 A Hall of Fame analyst calls you "the most pro-ready player in college hoops." +6 pts']}},
  {pos:1,w:4,f:()=>{up('stam',4);up('str',3);if(S.traits.work<5)S.traits.work++;return[1,'💪 You finish first in every conditioning test — coaches love your motor. +4 Stamina, +3 Strength']}},
  {pos:1,tag:'perf',w:4,f:()=>{up('vert',4);up('dunk',3);S.hype+=6;return[1,'🛫 Your putback dunk over a 7-footer wins College Play of the Year. +4 Vertical, +3 Dunk']}},
  {pos:1,w:4,f:()=>{S.bank+=6;S.hype+=4;up('cons',3);return[1,'🎓 You organize an off-campus workout week that bonds the whole roster. +6 pts, +3 Consistency']}},
  // 10 new College bad events
  {neg:1,w:3,f:()=>{S.hype-=5;S.attrs.lat=Math.max(MIN_A,S.attrs.lat-2);return[-1,'📰 A leaked scouting report questions your lateral quickness. -2 Lateral Quickness']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.hype-=4;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'😬 You commit a costly flagrant foul on national TV and sit two games. -2 Consistency']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.attrs.mid=Math.max(MIN_A,S.attrs.mid-3);S.hype-=3;return[-1,'🥶 You shoot 28% from the field over a brutal three-week road trip. -3 Mid-Range']}},
  {neg:1,w:3,f:()=>{S.hype-=4;S.attrs.pass=Math.max(MIN_A,S.attrs.pass-2);return[-1,'🗣️ A locker-room argument with the starting guard leaks to the campus paper. -2 Passing']}},
  {neg:1,w:3,f:()=>{S.attrs.vert=Math.max(MIN_A,S.attrs.vert-3);S.attrs.speed=Math.max(MIN_A,S.attrs.speed-2);return[-1,'🤕 Nagging knee tendonitis saps your bounce down the stretch. -3 Vertical, -2 Speed']}},
  {neg:1,w:3,f:()=>{S.hype-=5;S.attrs.perD=Math.max(MIN_A,S.attrs.perD-2);return[-1,'📉 A viral lowlight reel of your defensive lapses circulates among pro scouts. -2 Perimeter D']}},
  {neg:1,w:3,f:()=>{S.attrs.stam=Math.max(MIN_A,S.attrs.stam-2);S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'🎓 Brutal midterms week leaves you playing on three hours of sleep. -2 Stamina, -2 Consistency']}},
  {neg:1,tag:'perf',w:3,f:()=>{S.hype-=3;S.attrs.iq=Math.max(MIN_A,S.attrs.iq-2);return[-1,'🪑 Foul trouble sends you to the bench early in three straight marquee games. -2 IQ']}},
  {neg:1,w:3,f:()=>{addBank(-1);S.hype-=2;return[-1,'🚫 Your co-star transfers mid-year, leaving you facing double-teams every trip. -3 pts']}},
  {neg:1,w:3,f:()=>{S.attrs.stam=Math.max(MIN_A,S.attrs.stam-3);S.attrs.cons=Math.max(MIN_A,S.attrs.cons-2);return[-1,'✈️ A brutal cross-country travel stretch wears down your legs in February. -3 Stamina, -2 Consistency']}},
  // funny girlfriend arc (College)
  {pos:1,w:!S.gf?4:0,f:()=>{S.gf=1;up('speed',4);up('stam',3);S.hype+=4;return[1,'💘 You hit a clutch three on TV and start dating the school’s star track sprinter — she drags you to sprint drills! +4 Speed, +3 Stamina']}},
  {pos:1,w:!S.gf?4:0,f:()=>{S.gf=1;up('str',3);up('cons',3);return[1,'💘 You meet your girlfriend at a campus charity game — she gets you eating real food instead of midnight dorm pizza. +3 Strength, +3 Consistency']}},
  {pos:1,w:!S.gf?4:0,f:()=>{S.gf=1;up('iq',3);S.hype+=5;return[1,'💘 Your postgame interview charm wins over the student section and a campus reporter asks you out — power couple! +3 IQ']}},
  {pos:1,w:S.gf?4:0,f:()=>{up('three',4);up('cons',3);return[1,'❤️ Your girlfriend rebounds for you at midnight before rivalry week — unstoppable chemistry! +4 Three-Point, +3 Consistency']}},
  {neg:1,w:S.gf?4:0,f:()=>{S.gf=0;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-4);S.hype-=5;return[-1,'💔 You get caught liking a rival cheerleader’s photos at 2 AM — your girlfriend dumps you and campus social media roasts you all week. -4 Consistency']}},
  {neg:1,w:S.gf?4:0,f:()=>{S.gf=0;S.attrs.cons=Math.max(MIN_A,S.attrs.cons-3);S.attrs.iq=Math.max(MIN_A,S.attrs.iq-2);return[-1,'💔 You skip your anniversary dinner to play video games with the bench squad — she packs up before halftime. -3 Consistency, -2 IQ']}},
  {neg:1,w:!S.gf?3:0,f:()=>{S.attrs.pass=Math.max(MIN_A,S.attrs.pass-2);S.hype-=3;return[-1,'😬 You flex at your crush courtside right before firing a no-look pass straight into the third row. -2 Passing']}},
];}
function injuryCol(){const r=R()*(1+(3-S.traits.dur)*.15);
  if(r>.9){S.injuryProne=true;S.ceiling-=3;S.attrs.speed=Math.max(MIN_A,S.attrs.speed-5);S.attrs.vert=Math.max(MIN_A,S.attrs.vert-5);S.hype-=8;S.hurt=1;S.redshirt=true;return[-1,`🚑 ${capF(pick(INJ.major))} — you are out for most of the year. You get a medical redshirt (extra year of eligibility)`];}
  S.hype-=3;addBank(-1);return[-1,`🤕 ${capF(pick(INJ.mod))} — you miss a month. -3 pts`];}
function shortNote(t){if(!S.bankShort)return t;const lost=(+((t.match(/-(\d+) pts/)||[0,0])[1]))-S.bankShort;S.bankShort=0;return t+(lost>0?` (you only had ${lost} pts left, the rest came out of your skills)`:' (no bonus points left, so it cost you skill instead)');}
const RECENT=()=>Store.list('bag_recent');
// after a career: remember which events and moments it showed, so the next careers lead with fresh ones
function rememberSeen(){try{const rec=[...Object.keys(S.seenE||{}),...(S.seenF||[]),...(S.seenT||[]),...RECENT()];Store.setJson('bag_recent',[...new Set(rec)].slice(0,200));}catch{}}
function roll(list,avoid,ns){S.seenE=S.seenE||{};S.recent=S.recent||new Set(RECENT());const pfx=ns||String(list.length),key=i=>pfx+':'+i;
  // Strictly avoid repeating any event already seen in this career (except repeatable injuries if needed),
  // and strongly suppress events seen in recent careers (12x penalty) so runs feel fresh.
  const lk=luckLvl()-3;
  const lkMult=e=>e.pos?(1+lk*.12):e.neg?(1-lk*.12):1;
  const can=(e,i,strict)=>e.w>0&&S.lastEv!==key(i)&&!(avoid&&e.tag===avoid)&&(!strict||!S.seenE[key(i)]||e.repeatable);
  const hasStrict=list.some((e,i)=>can(e,i,true));
  const wt=(e,i)=>!can(e,i,hasStrict)?0:Math.max(.5,e.w)*lkMult(e)/(S.seenE[key(i)]?120:1)/(S.recent.has(key(i))?12:1);
  const tot=list.reduce((s,e,i)=>s+wt(e,i),0);let r=R()*tot;for(const[i,e]of list.entries()){const w=wt(e,i);if(!w)continue;r-=w;if(r<=0){S.lastEv=key(i);S.lastTag=e.tag;S.seenE[key(i)]=(S.seenE[key(i)]||0)+1;S.bankShort=0;const out=e.f();out[1]=shortNote(out[1]);return out;}}const fb=list.find(e=>e.w>0)||list[0];S.bankShort=0;const out=fb.f();out[1]=shortNote(out[1]);return out;}

