// ---------- TestFlight Sandbox Seeder v2 (Test Builds Only — strictly disabled on App Store release builds) ----------
// All persistence goes strictly through Store and the canonical economy/ranked owners.
function tfSandboxAllowed(){
  return typeof Plat!=='undefined'&&typeof Plat.testBuild==='function'&&Plat.testBuild();
}

function tfBuildAttrs(base,overrides){
  const out={};
  for(const k of SUBKEYS){
    const raw=overrides&&overrides[k]!=null?overrides[k]:base[k];
    out[k]=clamp(Math.round(raw!=null?raw:70),35,99);
  }
  return out;
}

function tfMakeCard(spec,idx){
  const now=Date.now()-(idx+1)*86400000;
  const arch=ARCHS[spec.archId]||ARCHS.twoway;
  const traits={work:5,dur:4,clutch:4,coach:4,star:5,motor:4,lead:4,killer:4,late:3,lock:4,touch:4,ageless:4,lucky:3,...(spec.traits||{})};
  const card={
    v:1,
    id:spec.id,
    date:now,
    diff:spec.diff||'goat',
    name:spec.name,
    retired:'Retires',
    pick:spec.pick,
    eraStart:spec.eraStart||'20s',
    clean:true,
    parallel:spec.parallel,
    rankedWins:spec.rankedWins,
    peak:{
      year:spec.year||8,
      age:spec.age||28,
      gp:spec.gp||79,
      team:spec.team,
      height:spec.height,
      frame:spec.frame,
      pos:spec.pos,
      archId:spec.archId,
      archName:spec.archName||arch.n,
      ovrRaw:spec.ovrRaw,
      ovrDisplay:spec.ovrDisplay,
      attrs:tfBuildAttrs(spec.base,spec.attrs),
      bdg:{...spec.bdg},
      traits,
      storyBadges:(spec.storyBadges||[]).slice()
    },
    legacy:{
      score:spec.score,
      tier:spec.tier,
      seasons:spec.seasons,
      gp:spec.careerGp,
      pts:spec.pts,
      reb:spec.reb,
      ast:spec.ast,
      cnt:{...spec.cnt}
    },
    look:{fs:0,ey:0,ec:0,br:0,no:0,mk:0,bc:0,face:0,head:0,arms:0,jew:0,guard:0,trim:0,js:0,...spec.look}
  };
  if(spec.legacyHof)card.legacyHof=true;
  return card;
}

function tfSandboxCards(){
  const defs=[
    // 7 Legal GOAT-Difficulty Cards (5 Starters + 2 Bench)
    {
      id:'tf_goat_1',diff:'goat',name:'Dante Okafor',pos:'PG',height:74,frame:'Lean',archId:'floor',archName:'Floor General',
      team:'Atlanta Talons',parallel:2,rankedWins:6,pick:2,eraStart:'pg',year:7,age:27,gp:80,ovrRaw:87.8,ovrDisplay:94,
      base:{close:78,mid:86,three:88,ft:91,fade:72,layup:86,dunk:66,post:54,hook:50,pass:96,handle:95,perD:82,intD:56,stl:86,blk:46,lat:88,oreb:48,dreb:64,speed:92,vert:78,str:66,stam:91,iq:95,cons:89,offb:84},
      bdg:{table:4,yoyo:4,film:4,rain:3,money:3,pirate:2},
      traits:{clutch:4,lead:5,touch:4,lock:4},
      storyBadges:['Floor Commander','Clutch Dime'],
      score:246,tier:'Hall of Famer',seasons:16,careerGp:1224,pts:23840,reb:5120,ast:12480,
      cnt:{Champion:2,'All-Star':10,'All-NBA 1st':5,MVP:1},
      look:{skin:5,hair:2,hc:0,fh:1,head:1,arms:1,jer:1,trim:1,num:3}
    },
    {
      id:'tf_goat_2',diff:'goat',name:'Marcus Vance',pos:'SG',height:78,frame:'Balanced',archId:'twoway',archName:'Two-Way Wing',
      team:'Chicago Bison',parallel:8,rankedWins:26,pick:1,eraStart:'90s',year:9,age:28,gp:81,ovrRaw:92.6,ovrDisplay:98,
      base:{close:90,mid:94,three:89,ft:91,fade:92,layup:93,dunk:91,post:82,hook:68,pass:84,handle:90,perD:94,intD:80,stl:92,blk:76,lat:93,oreb:68,dreb:82,speed:91,vert:92,str:84,stam:94,iq:94,cons:95,offb:89},
      bdg:{switch:4,velcro:4,elbow:4,silk:4,air:4,bandit:3,extra:3,metro:4},
      traits:{clutch:5,killer:5,lock:5,lead:5,ageless:5},
      storyBadges:['Big Shot Maker','Dynasty Pillar'],
      score:412,tier:'🐐 THE GOAT',seasons:19,careerGp:1468,pts:39420,reb:9860,ast:8140,
      cnt:{Champion:6,MVP:5,'Finals MVP':5,'All-Star':16,'All-NBA 1st':12,DPOY:2,'Scoring Title':4},
      look:{skin:4,hair:1,hc:0,fh:3,head:0,arms:2,jew:1,jer:0,trim:0,num:23}
    },
    {
      id:'tf_goat_3',diff:'goat',name:'Isaiah Prescott',pos:'SF',height:80,frame:'Balanced',archId:'threeD',archName:'3-and-D Wing',
      team:'Golden State Gladiators',parallel:6,rankedWins:8,pick:4,eraStart:'20s',year:8,age:28,gp:78,ovrRaw:89.1,ovrDisplay:95,
      base:{close:82,mid:86,three:95,ft:89,fade:74,layup:84,dunk:82,post:64,hook:54,pass:78,handle:80,perD:95,intD:80,stl:91,blk:76,lat:94,oreb:62,dreb:80,speed:88,vert:84,str:82,stam:92,iq:90,cons:91,offb:93},
      bdg:{cash:4,rain:4,velcro:4,switch:4,pirate:3,tank:3},
      traits:{clutch:4,lock:5,touch:5,motor:5},
      storyBadges:['Perimeter Lock','Lights Out'],
      score:298,tier:'Top 10 All-Time',seasons:17,careerGp:1310,pts:28950,reb:8420,ast:4890,
      cnt:{Champion:4,'Finals MVP':2,'All-Star':12,'All-NBA 1st':6,DPOY:3},
      look:{skin:3,hair:4,hc:0,fh:2,head:1,arms:1,jer:2,trim:1,num:11}
    },
    {
      id:'tf_goat_4',diff:'goat',name:'Jalen Mercer',pos:'PF',height:82,frame:'Lean',archId:'stretch',archName:'Stretch Big',
      team:'Boston Clovers',parallel:3,rankedWins:4,pick:5,eraStart:'20s',year:7,age:27,gp:79,ovrRaw:88.2,ovrDisplay:94,
      base:{close:86,mid:91,three:93,ft:90,fade:86,layup:82,dunk:80,post:78,hook:74,pass:76,handle:74,perD:78,intD:85,stl:72,blk:84,lat:78,oreb:74,dreb:89,speed:80,vert:82,str:82,stam:89,iq:90,cons:91,offb:88},
      bdg:{sky:4,silk:4,vacuum:3,cash:3,nofly:3,metro:3},
      traits:{clutch:4,touch:5,coach:5,work:5},
      storyBadges:['Pick-and-Pop Threat'],
      score:234,tier:'Hall of Famer',seasons:16,careerGp:1205,pts:26410,reb:11240,ast:3920,
      cnt:{Champion:2,'All-Star':9,'All-NBA 1st':4,'All-NBA 2nd':4},
      look:{skin:2,hair:3,hc:1,fh:2,head:0,arms:0,jer:3,trim:0,num:33}
    },
    {
      id:'tf_goat_5',diff:'goat',name:'Darius Stroud',pos:'C',height:84,frame:'Strong',archId:'rim',archName:'Rim Protector',
      team:'Los Angeles Lagoons',parallel:5,rankedWins:14,pick:1,eraStart:'00s',year:8,age:27,gp:80,ovrRaw:90.3,ovrDisplay:96,
      base:{close:89,mid:72,three:58,ft:78,fade:70,layup:84,dunk:92,post:84,hook:86,pass:70,handle:62,perD:72,intD:96,stl:72,blk:96,lat:74,oreb:92,dreb:95,speed:76,vert:88,str:96,stam:91,iq:88,cons:88,offb:76},
      bdg:{nofly:4,swat:4,bouncer:4,vacuum:4,mgoat:3,second:3},
      traits:{lock:5,motor:5,dur:5,lead:4},
      storyBadges:['Paint Fortress','Glass Boss'],
      score:328,tier:'Top 10 All-Time',seasons:17,careerGp:1322,pts:25890,reb:16450,ast:3180,
      cnt:{Champion:4,MVP:2,'Finals MVP':2,'All-Star':13,'All-NBA 1st':8,DPOY:4},
      look:{skin:6,hair:6,hc:0,fh:4,head:0,arms:2,jew:1,jer:4,trim:2,num:34}
    },
    {
      id:'tf_goat_6',diff:'goat',name:'Devin Calloway',pos:'SG',height:77,frame:'Lean',archId:'slasher',archName:'Slasher',
      team:'Phoenix Scorch',parallel:0,rankedWins:0,pick:9,eraStart:'10s',year:6,age:26,gp:77,ovrRaw:84.6,ovrDisplay:91,
      base:{close:90,mid:80,three:78,ft:84,fade:72,layup:95,dunk:95,post:66,hook:56,pass:78,handle:89,perD:82,intD:66,stl:84,blk:62,lat:86,oreb:64,dreb:74,speed:95,vert:96,str:78,stam:90,iq:82,cons:84,offb:82},
      bdg:{contort:4,air:4,coast:4,foul:3,yoyo:3},
      traits:{star:5,killer:4,motor:5,clutch:4},
      storyBadges:['Human Highlight'],
      score:176,tier:'Hall of Famer',seasons:14,careerGp:1048,pts:22910,reb:5410,ast:4620,
      cnt:{Champion:1,'All-Star':7,'All-NBA 2nd':4},
      look:{skin:4,hair:5,hc:0,fh:0,head:1,arms:1,jer:5,trim:1,num:1}
    },
    {
      id:'tf_goat_7',diff:'goat',name:'Cameron Lockhart',pos:'C',height:83,frame:'Strong',archId:'post',archName:'Post Scorer',
      team:'Miami Blaze',parallel:1,rankedWins:2,pick:3,eraStart:'90s',year:7,age:27,gp:78,ovrRaw:85.8,ovrDisplay:92,
      base:{close:93,mid:84,three:64,ft:82,fade:91,layup:86,dunk:86,post:96,hook:94,pass:78,handle:68,perD:68,intD:88,stl:68,blk:84,lat:70,oreb:88,dreb:90,speed:72,vert:78,str:95,stam:87,iq:86,cons:87,offb:78},
      bdg:{surgeon:4,hook:4,foul:4,vacuum:3,bouncer:3},
      traits:{killer:5,work:5,dur:4,touch:4},
      storyBadges:['Low-Post Maestro'],
      score:194,tier:'Hall of Famer',seasons:15,careerGp:1132,pts:25120,reb:12680,ast:3490,
      cnt:{Champion:2,'All-Star':8,'All-NBA 1st':3,'All-NBA 2nd':4},
      look:{skin:5,hair:1,hc:0,fh:5,head:0,arms:0,jew:0,jer:6,trim:0,num:42}
    },
    // 2 Legacy HOF Collectible Souvenir Cards (Vault / Exhibition / 50% Salvage)
    {
      id:'tf_hof_legacy_1',diff:'hof',legacyHof:true,name:'Devon Sterling',pos:'SG',height:77,frame:'Balanced',archId:'sniper',archName:'Sharpshooter',
      team:'New York Skyliners',parallel:4,rankedWins:9,pick:6,eraStart:'10s',year:8,age:28,gp:79,ovrRaw:88.4,ovrDisplay:95,
      base:{close:78,mid:90,three:96,ft:94,fade:74,layup:78,dunk:66,post:54,hook:48,pass:76,handle:80,perD:78,intD:58,stl:76,blk:50,lat:80,oreb:48,dreb:68,speed:84,vert:74,str:68,stam:88,iq:86,cons:90,offb:94},
      bdg:{rain:4,cash:4,money:4,elbow:3},
      traits:{touch:5,clutch:4,work:4,star:4},
      storyBadges:['v1.1 Legacy HOF'],
      score:286,tier:'Top 10 All-Time',seasons:17,careerGp:1290,pts:30420,reb:5410,ast:5190,
      cnt:{Champion:3,'All-Star':11,'All-NBA 1st':5},
      look:{skin:2,hair:3,hc:0,fh:1,head:0,arms:1,jer:7,trim:1,num:30}
    },
    {
      id:'tf_hof_legacy_2',diff:'hof',legacyHof:true,name:'Malik Thorne',pos:'PF',height:82,frame:'Strong',archId:'glass',archName:'Glass Cleaner',
      team:'Detroit Motors',parallel:2,rankedWins:3,pick:8,eraStart:'90s',year:7,age:27,gp:78,ovrRaw:85.2,ovrDisplay:92,
      base:{close:86,mid:70,three:56,ft:74,fade:66,layup:80,dunk:86,post:82,hook:80,pass:66,handle:60,perD:68,intD:90,stl:68,blk:88,lat:70,oreb:95,dreb:95,speed:74,vert:86,str:93,stam:89,iq:82,cons:84,offb:74},
      bdg:{vacuum:4,second:4,mgoat:4,bouncer:3},
      traits:{motor:5,dur:5,lock:4,work:4},
      storyBadges:['v1.1 Legacy HOF'],
      score:214,tier:'Hall of Famer',seasons:15,careerGp:1150,pts:18920,reb:15840,ast:2610,
      cnt:{Champion:2,'All-Star':8,DPOY:2},
      look:{skin:6,hair:2,hc:0,fh:3,head:1,arms:0,jer:8,trim:0,num:10}
    }
  ];
  return defs.map((d,i)=>tfMakeCard(d,i));
}

function seedTestFlightGoatProgress(n,silent){
  if(!tfSandboxAllowed())return{ok:false,blocked:true};
  const count=clamp(Math.floor(+n||0),0,5);
  const ids=[];
  for(let i=1;i<=count;i++)ids.push('tf_prog_'+i);
  const prog={
    v:2,
    qualifyingRetirements:count,
    retirementIds:ids,
    unlocked:count>=5,
    celebrated:false
  };
  Store.setJson(typeof RANK_PROGRESS_KEY!=='undefined'?RANK_PROGRESS_KEY:'bag_rank_progress',prog);
  if(!silent){
    if(typeof platToast==='function')platToast(`TestFlight Sandbox: GOAT Ranked unlock set to ${count}/5 (${prog.unlocked?'Unlocked':'Locked'})`);
    if(typeof render==='function')render();
  }
  return{ok:true,progress:prog};
}

function seedTestFlightSave(){
  if(!tfSandboxAllowed())return{ok:false,blocked:true};
  const cards=tfSandboxCards();
  const isSeedId=id=>/^tf_(goat|hof)_/.test(String(id||''));
  const existing=typeof rankCardList==='function'?rankCardList():[];
  const merged=[...cards,...existing.filter(c=>c&&!isSeedId(c.id))].slice(0,RANK_CARDS_MAX);
  Store.setJson(RANK_CARDS_KEY,merged);

  // Unlock Ranked (5/5) so the 5 GOAT starters are immediately playable
  seedTestFlightGoatProgress(5,true);

  const sqRes=saveRankedSquad(cards.slice(0,5).map(c=>c.id));
  const pp=addPrismPoints(2500);
  addGems(500);
  setGtp(gtpBank()+150);
  const tok=setTokens(Math.max(tokens(),3));
  Store.remove(RANK_ENERGY_KEY);

  if(typeof RANKED!=='undefined'){
    if(RANKED.state){
      RANKED.state.err='';
      RANKED.state.notice='';
      RANKED.state.draftIds=null;
      RANKED.state.rating=rankedSeasonInfo();
      RANKED.state.season=RANKED.state.rating;
    }
    if(typeof RANKED.syncSquad==='function')RANKED.syncSquad();
  }
  if(typeof platToast==='function')platToast('TestFlight Sandbox loaded: 7 GOAT cards + 2 Legacy HOF, 2,500 PP, 500 Gems, 3 Tokens!');
  if(typeof render==='function')render();
  return{ok:true,squadOk:!!(sqRes&&sqRes.ok),goatCards:7,legacyCards:2,cards:cards.length,pp,gems:gems(),gtp:gtpBank(),tokens:tok};
}

function seedTestFlightCosmetics(){
  if(!tfSandboxAllowed())return{ok:false,blocked:true};
  const have=Store.obj(COSMETICS_KEY);
  const now=Date.now();
  for(const item of COSMETICS)have[item.id]=have[item.id]||now;
  Store.setJson(COSMETICS_KEY,have);
  if(typeof platToast==='function')platToast('TestFlight Sandbox: All 30 Prestige Cosmetics unlocked!');
  if(typeof render==='function')render();
  return{ok:true,unlocked:COSMETICS.length};
}

function clearTestFlightSeed(){
  if(!tfSandboxAllowed())return{ok:false,blocked:true};
  const progKey=typeof RANK_PROGRESS_KEY!=='undefined'?RANK_PROGRESS_KEY:'bag_rank_progress';
  for(const k of[RANK_CARDS_KEY,RANK_SQUAD_KEY,progKey,PP_KEY,RANK_ENERGY_KEY,RANK_SEASON_KEY,COSMETICS_KEY,LOADOUT_KEY]){
    Store.remove(k);
  }
  if(typeof RANKED!=='undefined'&&RANKED.state){
    RANKED.state.opponent=null;
    RANKED.state.activeMatch=null;
    RANKED.state.matchBox=null;
    RANKED.state.draftIds=null;
    RANKED.state.err='';
    RANKED.state.notice='';
    RANKED.state.rating=rankedSeasonInfo();
    RANKED.state.season=RANKED.state.rating;
  }
  if(typeof platToast==='function')platToast('TestFlight Sandbox Ranked & Cosmetics cleared.');
  if(typeof render==='function')render();
  return{ok:true};
}
