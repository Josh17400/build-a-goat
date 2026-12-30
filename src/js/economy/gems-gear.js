// ---------- settings ----------
// ---------- gems and equipment: permanent gear that every future player wears ----------
const GEAR=[['band','Headband','flame','Stay locked in',['cons','ft','offb']],['shoes','Signature shoes','shoe','Lighter and bouncier',['speed','vert']],
  ['socks','Grip socks','pulse','Cut on a dime',['handle','layup','lat']],['sleeve','Shooting sleeve','target','Same release every time',['three','mid','fade']],
  ['arm','Arm band','dumbbell','Play through contact',['str','post','hook']],['wrist','Wristbands','swirl','Quick hands',['stl','pass']],
  ['chip','Player tracking chip','bars','Data on every rep',['iq','stam']],['shirt','Compression undershirt','shirt','Win the glass',['dreb','oreb']],
  ['legs','Leg sleeves','bolt','Explode at the rim',['dunk','close']],['shorts','Compression shorts','shield','Stay low and protect the rim',['perD','intD','blk']]];
const GEAR_BOOST=[0,2,4,6],GEAR_COST=[20,50,100],GEAR_LV=['Bronze','Silver','Gold'],GEM_TIER={'🐐 THE GOAT':60,'Top 10 All-Time':45,'Hall of Famer':35,'Perennial All-Star':25,'All-Star':20,'Champion Role Player':18,'Solid Starter':15,'Role Player':10,'Bust':5,'Journeyman':5},GEM_MULT={rookie:0,pro:1,hof:1.5,goat:3};
const gems=()=>+Store.get('bag_gems')||0;
const setGems=n=>Store.set('bag_gems',n),addGems=n=>setGems(gems()+n);
const gear=()=>Store.obj('bag_gear');
function upgradeGear(k){const g=gear(),lv=g[k]||0;if(lv>=3||gems()<GEAR_COST[lv])return false;if(!setGems(gems()-GEAR_COST[lv]))return false;g[k]=lv+1;Store.setJson('bag_gear',g);return true;}
const gearNames=ks=>ks.length>2?ks.slice(0,-1).join(', ')+' & '+ks[ks.length-1]:ks.join(' & ');
function gearNote(){if(S.daily)return null;const g=gear(),on=GEAR.filter(x=>g[x[0]]).map(x=>`${x[1]} +${GEAR_BOOST[g[x[0]]]} ${gearNames(x[4].map(k=>SKN[k]))}`);if(!on.length)return null;const tail=S.diff==='goat'?' (active in career; not counted on 5v5 Ranked cards)':'';return{ok:true,n:1,text:`🎽 Your equipment is on: ${on.join(' · ')}${tail}`};}
function wearGear(){if(S.gearApplied)delete S.gearApplied;if(S.daily)return;const g=gear(),applied={};for(const[k,,,,ks]of GEAR){const boost=GEAR_BOOST[g[k]||0];if(!boost)continue;for(const a of ks){const before=S.attrs[a];const after=Math.min(99,before+boost);const actual=after-before;S.attrs[a]=after;if(actual>0)applied[a]=(applied[a]||0)+actual;}}if(Object.keys(applied).length)S.gearApplied=applied;}
