// ---------- Ranked Starting 5: 18 curated AI HOF squads (6 basketball identities x 3 MMR bands) ----------
// Every bot card is a legal HOF peak snapshot (all 25 skills in 35..99, legal height/frame/badges/traits, isAi:true).
const RANKED_BOTS=(()=>{
  const BANDS=[
    {key:'c',label:'Contender',mmr:920,delta:-4,bdgCap:3,parallel:0},
    {key:'a',label:'All-Star',mmr:1060,delta:0,bdgCap:4,parallel:1},
    {key:'l',label:'Legend',mmr:1180,delta:4,bdgCap:4,parallel:2}
  ];
  const ARCH_BASE={
    floor:  {close:76,mid:82,three:82,ft:86,fade:68,layup:82,dunk:62,post:52,hook:48,pass:92,handle:92,perD:78,intD:54,stl:82,blk:44,lat:84,oreb:46,dreb:62,speed:88,vert:74,str:66,stam:88,iq:90,cons:84,offb:80},
    creator:{close:82,mid:90,three:84,ft:86,fade:84,layup:86,dunk:76,post:64,hook:54,pass:80,handle:90,perD:76,intD:56,stl:76,blk:48,lat:80,oreb:50,dreb:66,speed:86,vert:80,str:70,stam:86,iq:84,cons:86,offb:80},
    sniper: {close:78,mid:88,three:94,ft:92,fade:74,layup:76,dunk:64,post:52,hook:48,pass:74,handle:76,perD:78,intD:58,stl:74,blk:50,lat:80,oreb:48,dreb:68,speed:82,vert:72,str:68,stam:86,iq:84,cons:88,offb:92},
    slasher:{close:88,mid:76,three:74,ft:82,fade:68,layup:92,dunk:92,post:66,hook:58,pass:76,handle:86,perD:80,intD:64,stl:80,blk:60,lat:82,oreb:62,dreb:72,speed:92,vert:92,str:80,stam:88,iq:80,cons:82,offb:80},
    lock:   {close:74,mid:74,three:78,ft:78,fade:60,layup:78,dunk:76,post:58,hook:52,pass:72,handle:74,perD:94,intD:78,stl:92,blk:74,lat:94,oreb:62,dreb:76,speed:88,vert:84,str:84,stam:90,iq:86,cons:82,offb:76},
    threeD: {close:76,mid:80,three:88,ft:84,fade:66,layup:78,dunk:76,post:58,hook:52,pass:72,handle:72,perD:90,intD:74,stl:86,blk:70,lat:88,oreb:60,dreb:76,speed:84,vert:80,str:80,stam:88,iq:84,cons:84,offb:86},
    twoway: {close:82,mid:84,three:82,ft:82,fade:76,layup:84,dunk:82,post:72,hook:64,pass:78,handle:80,perD:86,intD:76,stl:82,blk:72,lat:84,oreb:66,dreb:78,speed:84,vert:82,str:80,stam:86,iq:84,cons:84,offb:82},
    pointF: {close:82,mid:84,three:80,ft:82,fade:78,layup:84,dunk:80,post:76,hook:68,pass:90,handle:86,perD:82,intD:74,stl:78,blk:68,lat:80,oreb:68,dreb:84,speed:80,vert:78,str:84,stam:86,iq:90,cons:84,offb:82},
    runner: {close:88,mid:72,three:68,ft:76,fade:64,layup:88,dunk:94,post:74,hook:70,pass:66,handle:72,perD:76,intD:82,stl:74,blk:84,lat:78,oreb:86,dreb:84,speed:86,vert:94,str:84,stam:88,iq:78,cons:80,offb:82},
    stretch:{close:82,mid:86,three:90,ft:86,fade:80,layup:78,dunk:76,post:74,hook:72,pass:70,handle:68,perD:72,intD:82,stl:68,blk:82,lat:72,oreb:72,dreb:86,speed:74,vert:76,str:82,stam:84,iq:84,cons:86,offb:84},
    post:   {close:90,mid:80,three:64,ft:80,fade:88,layup:82,dunk:82,post:94,hook:92,pass:74,handle:64,perD:66,intD:84,stl:64,blk:80,lat:66,oreb:84,dreb:86,speed:70,vert:74,str:92,stam:84,iq:84,cons:84,offb:76},
    glass:  {close:84,mid:68,three:56,ft:72,fade:64,layup:78,dunk:84,post:76,hook:76,pass:64,handle:58,perD:66,intD:86,stl:66,blk:84,lat:68,oreb:94,dreb:94,speed:72,vert:86,str:92,stam:88,iq:80,cons:82,offb:74},
    rim:    {close:82,mid:64,three:52,ft:72,fade:60,layup:76,dunk:86,post:74,hook:78,pass:62,handle:54,perD:66,intD:94,stl:66,blk:94,lat:68,oreb:86,dreb:90,speed:70,vert:86,str:92,stam:86,iq:82,cons:82,offb:72}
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
    {id:'asphalt',name:'Asphalt Kings',style:'Athletic slashers & rim pressure',team:'New York Skyliners',roster:[
      ['Dante Vega','PG',74,'Lean','slasher',{pass:84,handle:88},3],
      ['Malik Sparks','SG',77,'Lean','slasher',{three:80,dunk:94},4],
      ['Kobe Brooks','SF',79,'Balanced','twoway',{dunk:88,speed:88},4],
      ['Trey Knox','PF',81,'Lean','runner',{dunk:94,vert:94},3],
      ['DeAndre Cole','C',83,'Strong','runner',{blk:88,dreb:88},3]
    ]},
    {id:'fiveout',name:'Five Out',style:'Elite 5-out shooting & spacing',team:'Golden State Gladiators',roster:[
      ['Soren Price','PG',74,'Lean','floor',{three:92,offb:88},4],
      ['Raylan Ward','SG',77,'Balanced','sniper',{three:96,mid:90},4],
      ['Luka Hayes','SF',79,'Balanced','threeD',{three:92,perD:88},3],
      ['Niko Bauer','PF',81,'Balanced','stretch',{three:92,dreb:84},3],
      ['Myles Grant','C',83,'Balanced','stretch',{three:88,blk:86,intD:86},3]
    ]},
    {id:'motor',name:'Motor City Walls',style:'Relentless defense & physicality',team:'Detroit Motors',roster:[
      ['Marcus Bell','PG',74,'Strong','lock',{pass:82,perD:94,stl:92},4],
      ['Jrue Thornton','SG',77,'Strong','lock',{three:82,perD:94,lat:94},4],
      ['Kawhi Vance','SF',79,'Strong','threeD',{perD:94,stl:90,three:86},4],
      ['Ben Wallace-Jr','PF',82,'Strong','glass',{intD:92,blk:90,dreb:92},3],
      ['Rudy Sterling','C',85,'Strong','rim',{intD:96,blk:96,str:94},3]
    ]},
    {id:'orchestra',name:'The Orchestra',style:'High-IQ ball movement & passing',team:'San Antonio Rustlers',roster:[
      ['Chris Nash','PG',74,'Balanced','floor',{pass:96,handle:94,iq:96},4],
      ['Manu Ortiz','SG',77,'Balanced','creator',{pass:88,iq:92,three:86},4],
      ['Grant Mercer','SF',80,'Balanced','pointF',{pass:92,iq:92,perD:86},4],
      ['Boris Petrov','PF',81,'Balanced','pointF',{pass:90,three:84,dreb:86},3],
      ['Nikola Novak','C',83,'Strong','post',{pass:90,iq:94,post:92},4]
    ]},
    {id:'towers',name:'Twin Towers',style:'Rebounding & twin-big rim protection',team:'Los Angeles Lagoons',roster:[
      ['Isaiah Ford','PG',74,'Balanced','floor',{pass:90,three:84,perD:82},3],
      ['Klayton Pierce','SG',77,'Balanced','threeD',{three:90,perD:88},4],
      ['Scottie Lane','SF',79,'Balanced','twoway',{perD:88,pass:82,dreb:82},4],
      ['Timmy Duncan-II','PF',83,'Strong','rim',{intD:94,blk:92,dreb:94,post:88},4],
      ['Hakeem Okafor','C',85,'Strong','rim',{intD:96,blk:96,oreb:92,dreb:94},4]
    ]},
    {id:'clutch',name:'Last Shot Club',style:'Shot-creating closers & crunch time',team:'Chicago Bison',roster:[
      ['Kyrie Monroe','PG',74,'Lean','creator',{handle:96,mid:92,ft:92},5],
      ['Damian Cross','SG',77,'Balanced','creator',{three:92,mid:92,cons:92},5],
      ['Kevon Durant-Jr','SF',81,'Lean','sniper',{three:92,mid:96,fade:92},5],
      ['Dirk Richter','PF',83,'Balanced','stretch',{mid:94,fade:94,ft:94},5],
      ['Joel King','C',84,'Strong','post',{post:94,ft:88,intD:88,blk:88},5]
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
    const traits={work:4,dur:4,clutch:clutchTr,coach:4,star:4,motor:4,lead:4,killer:3,late:3,lock:archId==='lock'||archId==='rim'||archId==='threeD'?5:3,touch:archId==='sniper'||archId==='stretch'?5:4,ageless:3};
    const archName=ARCH_NAMES[archId]||'Two-Way Wing';
    const ovrDisplay=clamp(88+band.delta+Math.round((clutchTr-3)*.5),82,97);
    return{
      v:1,
      id:`bot_${ident.id}_${band.key}_${idx}`,
      isAi:true,
      diff:'hof',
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
