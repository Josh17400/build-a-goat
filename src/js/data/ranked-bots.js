// ---------- Ranked Starting 5: 18 curated AI GOAT squads (6 tactical identities x 3 MMR bands) ----------
// Every bot card is a legal GOAT peak snapshot (all 25 skills in 35..99, legal height/frame/badges/traits, diff:'goat', isAi:true).
// Covers all 6 specialized Engine v2 playstyles: showtime, space, grind, motion, towers, iso.
const RANKED_BOTS=(()=>{
  const BANDS=[
    {key:'c',label:'Contender',mmr:920,delta:-4,bdgCap:3,parallel:0},
    {key:'a',label:'All-Star',mmr:1060,delta:0,bdgCap:4,parallel:1},
    {key:'l',label:'Legend',mmr:1180,delta:4,bdgCap:4,parallel:2}
  ];
  const ARCH_BASE={
    floor:  {close:76,mid:82,three:82,ft:84,fade:66,layup:82,dunk:62,post:52,hook:48,pass:94,handle:93,perD:78,intD:54,stl:80,blk:44,lat:82,oreb:46,dreb:62,speed:86,vert:74,str:66,stam:88,iq:93,cons:82,offb:88},
    creator:{close:80,mid:94,three:80,ft:84,fade:92,layup:82,dunk:72,post:64,hook:54,pass:78,handle:94,perD:74,intD:56,stl:74,blk:48,lat:78,oreb:50,dreb:66,speed:82,vert:76,str:70,stam:86,iq:82,cons:93,offb:74},
    sniper: {close:76,mid:90,three:95,ft:94,fade:70,layup:74,dunk:62,post:50,hook:46,pass:74,handle:74,perD:76,intD:58,stl:72,blk:50,lat:78,oreb:48,dreb:68,speed:80,vert:70,str:68,stam:86,iq:82,cons:84,offb:94},
    slasher:{close:86,mid:74,three:72,ft:78,fade:64,layup:94,dunk:94,post:62,hook:54,pass:76,handle:82,perD:78,intD:62,stl:78,blk:58,lat:80,oreb:60,dreb:70,speed:94,vert:94,str:78,stam:88,iq:78,cons:78,offb:78},
    lock:   {close:74,mid:74,three:76,ft:76,fade:60,layup:76,dunk:74,post:56,hook:50,pass:72,handle:72,perD:95,intD:86,stl:93,blk:76,lat:95,oreb:62,dreb:76,speed:84,vert:80,str:84,stam:90,iq:82,cons:80,offb:74},
    threeD: {close:76,mid:78,three:84,ft:80,fade:64,layup:76,dunk:74,post:56,hook:50,pass:72,handle:72,perD:94,intD:84,stl:90,blk:74,lat:92,oreb:60,dreb:76,speed:82,vert:78,str:82,stam:88,iq:82,cons:80,offb:80},
    twoway: {close:82,mid:84,three:82,ft:82,fade:76,layup:84,dunk:82,post:72,hook:64,pass:78,handle:80,perD:86,intD:76,stl:82,blk:72,lat:84,oreb:66,dreb:78,speed:84,vert:82,str:80,stam:86,iq:84,cons:84,offb:82},
    pointF: {close:80,mid:82,three:78,ft:80,fade:74,layup:82,dunk:76,post:72,hook:64,pass:93,handle:90,perD:80,intD:72,stl:76,blk:66,lat:78,oreb:64,dreb:80,speed:78,vert:74,str:82,stam:86,iq:93,cons:82,offb:90},
    runner: {close:86,mid:70,three:66,ft:74,fade:60,layup:92,dunk:95,post:70,hook:66,pass:66,handle:70,perD:74,intD:80,stl:72,blk:82,lat:76,oreb:82,dreb:82,speed:90,vert:95,str:82,stam:88,iq:76,cons:78,offb:78},
    stretch:{close:80,mid:88,three:93,ft:91,fade:74,layup:76,dunk:72,post:70,hook:66,pass:70,handle:68,perD:72,intD:80,stl:68,blk:80,lat:72,oreb:68,dreb:84,speed:74,vert:74,str:80,stam:84,iq:82,cons:82,offb:90},
    post:   {close:90,mid:78,three:60,ft:76,fade:84,layup:80,dunk:80,post:95,hook:94,pass:72,handle:62,perD:64,intD:84,stl:62,blk:80,lat:64,oreb:90,dreb:92,speed:68,vert:72,str:92,stam:84,iq:82,cons:80,offb:72},
    glass:  {close:84,mid:66,three:54,ft:70,fade:62,layup:76,dunk:82,post:86,hook:86,pass:64,handle:58,perD:66,intD:86,stl:64,blk:84,lat:66,oreb:95,dreb:95,speed:70,vert:82,str:92,stam:88,iq:78,cons:78,offb:72},
    rim:    {close:82,mid:64,three:52,ft:70,fade:60,layup:74,dunk:84,post:86,hook:88,pass:62,handle:54,perD:66,intD:94,stl:64,blk:94,lat:66,oreb:92,dreb:94,speed:68,vert:84,str:92,stam:86,iq:80,cons:78,offb:70}
  };
  const ARCH_NAMES={
    floor:'Floor General',creator:'Shot Creator',sniper:'Sharpshooter',slasher:'Slasher',
    lock:'Lockdown Defender',threeD:'3-and-D Wing',twoway:'Two-Way Wing',pointF:'Point Forward',
    runner:'Athletic Finisher',stretch:'Stretch Big',post:'Post Scorer',glass:'Glass Cleaner',rim:'Rim Protector'
  };
  const ARCH_BDG={
    floor:['table','yoyo','film'],creator:['elbow','yoyo','silk'],sniper:['rain','cash','money'],
    slasher:['contort','air','coast'],lock:['velcro','pirate','tank'],threeD:['cash','velcro','switch'],
    twoway:['switch','bandit','extra'],pointF:['grab','table','silk'],runner:['air','coast','second'],
    stretch:['sky','silk','vacuum'],post:['surgeon','hook','foul'],glass:['vacuum','second','mgoat'],
    rim:['nofly','swat','bouncer']
  };
  const IDENTITIES=[
    {id:'asphalt',name:'Asphalt Kings',styleKey:'showtime',style:'Showtime · Athletic slashers & rim pressure',team:'New York Skyliners',roster:[
      ['Dante Vega','PG',74,'Lean','slasher',{pass:82,handle:84,speed:94,vert:92,layup:94,dunk:92},3],
      ['Malik Sparks','SG',77,'Lean','slasher',{three:76,dunk:95,speed:94,vert:94},4],
      ['Kobe Brooks','SF',79,'Lean','slasher',{dunk:94,layup:92,speed:92,vert:92},4],
      ['Trey Knox','PF',81,'Lean','runner',{dunk:95,vert:95,speed:90,layup:92},3],
      ['DeAndre Cole','C',83,'Strong','runner',{blk:86,dreb:86,dunk:95,vert:94,speed:88},3]
    ]},
    {id:'fiveout',name:'Five Out',styleKey:'space',style:'Pace & Space · Elite 5-out shooting & spacing',team:'Golden State Gladiators',roster:[
      ['Soren Price','PG',74,'Lean','sniper',{pass:86,handle:84,three:94,offb:94,mid:90,ft:92},4],
      ['Raylan Ward','SG',77,'Balanced','sniper',{three:96,mid:92,offb:95,ft:94},4],
      ['Luka Hayes','SF',79,'Balanced','sniper',{three:94,perD:84,offb:94,ft:92},3],
      ['Niko Bauer','PF',81,'Balanced','stretch',{three:94,dreb:84,offb:92,ft:92},3],
      ['Myles Grant','C',83,'Balanced','stretch',{three:92,blk:86,intD:84,offb:90,ft:90},3]
    ]},
    {id:'motor',name:'Motor City Walls',styleKey:'grind',style:'Grit & Grind · Relentless defense & physicality',team:'Detroit Motors',roster:[
      ['Marcus Bell','PG',74,'Strong','lock',{pass:82,perD:95,stl:94,lat:94,intD:86},4],
      ['Jrue Thornton','SG',77,'Strong','lock',{three:78,perD:95,lat:95,stl:92,intD:86},4],
      ['Kawhi Vance','SF',79,'Strong','threeD',{perD:95,stl:92,lat:94,intD:88,three:82},4],
      ['Ben Wallace-Jr','PF',81,'Strong','lock',{perD:92,intD:94,stl:90,lat:92,blk:90,dreb:90},3],
      ['Rudy Sterling','C',84,'Strong','threeD',{perD:88,intD:96,stl:88,lat:90,blk:95,dreb:92},3]
    ]},
    {id:'orchestra',name:'The Orchestra',styleKey:'motion',style:'Motion Offense · High-IQ ball movement & passing',team:'San Antonio Rustlers',roster:[
      ['Chris Nash','PG',74,'Balanced','floor',{pass:96,handle:94,iq:96,offb:92},4],
      ['Manu Ortiz','SG',77,'Balanced','floor',{pass:92,handle:90,iq:94,offb:92,three:84},4],
      ['Grant Mercer','SF',80,'Balanced','pointF',{pass:94,iq:94,offb:92,handle:90,perD:84},4],
      ['Boris Petrov','PF',81,'Balanced','pointF',{pass:93,iq:94,offb:90,handle:88,dreb:84},3],
      ['Nikola Novak','C',83,'Strong','pointF',{pass:94,iq:95,offb:88,handle:86,post:88,dreb:88},4]
    ]},
    {id:'towers',name:'Twin Towers',styleKey:'towers',style:'Twin Towers · Rebounding & twin-big rim protection',team:'Los Angeles Lagoons',roster:[
      ['Isaiah Ford','PG',75,'Strong','twoway',{pass:84,three:78,perD:82,post:82,hook:78,oreb:78,dreb:84},3],
      ['Klayton Pierce','SG',78,'Strong','twoway',{three:80,perD:82,post:84,hook:80,oreb:80,dreb:86},4],
      ['Scottie Lane','SF',80,'Strong','post',{post:92,hook:90,oreb:88,dreb:90,perD:84},4],
      ['Timmy Duncan-II','PF',83,'Strong','rim',{intD:94,blk:92,oreb:92,dreb:94,post:92,hook:90},4],
      ['Hakeem Okafor','C',85,'Strong','rim',{intD:96,blk:96,oreb:94,dreb:95,post:94,hook:94},4]
    ]},
    {id:'clutch',name:'Last Shot Club',styleKey:'iso',style:'Isolation · Shot-creating closers & crunch time',team:'Chicago Bison',roster:[
      ['Kyrie Monroe','PG',74,'Lean','creator',{handle:96,mid:94,fade:92,cons:94,ft:90},5],
      ['Damian Cross','SG',77,'Balanced','creator',{handle:94,mid:94,fade:92,cons:94,three:86},5],
      ['Kevon Durant-Jr','SF',80,'Lean','creator',{handle:92,mid:96,fade:95,cons:94,three:86},5],
      ['Dirk Richter','PF',82,'Balanced','creator',{handle:88,mid:95,fade:95,cons:94,dreb:84},5],
      ['Joel King','C',84,'Strong','creator',{handle:86,mid:94,fade:94,cons:92,post:88,intD:88,blk:86,dreb:86},5]
    ]}
  ];

  function makeBotCard(ident,band,r,idx,seedIdx){
    const[name,pos,height,frame,archId,bump,clutchTr]=r;
    const base=ARCH_BASE[archId]||ARCH_BASE.twoway;
    const attrs={};
    for(const k of SUBKEYS){
      const raw=(bump&&bump[k]!=null?bump[k]:base[k])+band.delta;
      attrs[k]=clamp(Math.round(raw),35,99);
    }
    const bdg={};
    for(const bid of ARCH_BDG[archId]||[])bdg[bid]=clamp(band.bdgCap,1,4);
    const traits={work:4,dur:4,clutch:clutchTr,coach:4,star:4,motor:4,lead:4,killer:3,late:3,lock:archId==='lock'||archId==='rim'||archId==='threeD'?5:3,touch:archId==='sniper'||archId==='stretch'?5:4,ageless:3,lucky:3};
    const archName=ARCH_NAMES[archId]||'Two-Way Wing';
    const ovrDisplay=clamp(88+band.delta+Math.round((clutchTr-3)*.5),82,97);
    return{
      v:1,
      id:`bot_${ident.id}_${band.key}_${idx}`,
      isAi:true,
      diff:'goat',
      name,
      retired:'Retires',
      pick:clamp(1+((seedIdx*3+idx*2)%18),1,30),
      eraStart:'20s',
      clean:true,
      parallel:band.parallel,
      rankedWins:band.key==='l'?12:band.key==='a'?4:0,
      peak:{
        year:7+(idx%4),age:27+(idx%3),gp:76+(idx%5),team:ident.team,
        height,frame,pos,archId,archName,
        ovrRaw:ovrDisplay-6,ovrDisplay,
        attrs,bdg,traits,storyBadges:clutchTr>=5?['Big Shot Maker']:[]
      },
      legacy:{score:160+band.delta*18,tier:band.key==='l'?'Top 10 All-Time':'Hall of Famer',seasons:15,gp:1140,pts:21000+band.delta*1200,reb:6800,ast:4800,cnt:{Champion:band.key==='l'?3:1,'All-Star':8+band.delta}},
      look:{num:[1,3,7,11,13,21,23,24,30,34][(seedIdx+idx)%10],skin:(seedIdx+idx*2)%7,hair:(seedIdx*3+idx)%10,hc:(idx===3?1:0),jer:(seedIdx%9)+1,fh:(idx%4)}
    };
  }

  const out=[];
  IDENTITIES.forEach((ident,si)=>{
    BANDS.forEach((band,bi)=>{
      out.push({
        id:`bot_${ident.id}_${band.key}`,
        name:`${ident.name} · ${band.label}`,
        identity:ident.name,
        styleKey:ident.styleKey,
        style:ident.style,
        band:band.key,
        mmr:band.mmr,
        isAi:true,
        cards:ident.roster.map((r,idx)=>makeBotCard(ident,band,r,idx,si*3+bi))
      });
    });
  });
  return out;
})();

function pickRankedBot(targetMmr,recentIds){
  const m=+targetMmr||1000;
  const rec=new Set(Array.isArray(recentIds)?recentIds:[]);
  const pool=RANKED_BOTS.filter(b=>!rec.has(b.id));
  const list=pool.length?pool:RANKED_BOTS;
  const ranked=list.slice().sort((a,b)=>Math.abs(a.mmr-m)-Math.abs(b.mmr-m)||a.id.localeCompare(b.id));
  return ranked[0];
}
