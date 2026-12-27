// ---------- Ranked Starting 5 Engine v2: 7 Playstyle Archetypes & 12 Tactical Counters ----------
// Pure data & classification functions. Never touches DOM, UI, Store, or global S/R.
const RANKED_STYLES={
  space:{
    id:'space',name:'Pace & Space',short:'Space',icon:'target',
    skills:['three','offb','mid','ft'],archs:['sniper','stretch'],
    recArch:'Stretch Big or Sharpshooter',
    desc:'Spread the floor with 5-out spacing and knock-down perimeter shooting.'
  },
  grind:{
    id:'grind',name:'Grit & Grind',short:'Grind',icon:'shield',
    skills:['perD','lat','stl','intD'],archs:['lock','threeD'],
    recArch:'Lockdown Defender or 3-and-D Wing',
    desc:'Switch everything, smother ballhandlers, and contest every catch.'
  },
  showtime:{
    id:'showtime',name:'Showtime',short:'Showtime',icon:'bolt',
    skills:['speed','vert','layup','dunk'],archs:['slasher','runner'],
    recArch:'Slasher or Athletic Finisher',
    desc:'Push the pace, attack the rim in transition, and punish slow recoveries.'
  },
  towers:{
    id:'towers',name:'Twin Towers',short:'Towers',icon:'trophy',
    skills:['post','hook','oreb','dreb'],archs:['post','rim','glass'],
    recArch:'Rim Protector, Post Scorer, or Glass Cleaner',
    desc:'Dominate the paint, own the glass, and wall off the restricted area.'
  },
  motion:{
    id:'motion',name:'Motion Offense',short:'Motion',icon:'sparkle',
    skills:['pass','iq','offb','handle'],archs:['floor','pointF'],
    recArch:'Floor General or Point Forward',
    desc:'Relentless ball movement, off-ball cuts, and high-IQ extra passes.'
  },
  iso:{
    id:'iso',name:'Isolation',short:'Iso',icon:'flame',
    skills:['handle','mid','fade','cons'],archs:['creator'],
    recArch:'Shot Creator',
    desc:'Control tempo, hunt individual mismatches, and close in the half-court.'
  },
  hybrid:{
    id:'hybrid',name:'Balanced Hybrid',short:'Hybrid',icon:'star',
    skills:[],archs:[],
    recArch:'Two-Way Wing',
    desc:'Adaptable five-man lineup with no exploitable stylistic extreme.'
  }
};

const RANKED_STYLE_KEYS=['space','grind','showtime','towers','motion','iso'];
const RANKED_ALL_STYLES=['space','grind','showtime','towers','motion','iso','hybrid'];

// Exact antisymmetric 7x7 tactical matchup matrix (positive favors row team)
const STYLE_MATCHUP={
  space:   {space:0,    grind:-.57,showtime:-.63,towers: 1.00,motion:0,    iso: .57,hybrid:0},
  grind:   {space: .57, grind:0,   showtime:0,   towers:-.18,motion:-.57, iso: .57,hybrid:0},
  showtime:{space: .63, grind:0,   showtime:0,   towers: 1.00,motion:-.52, iso:-.52,hybrid:0},
  towers:  {space:-1.00,grind: .18,showtime:-1.00,towers:0,  motion: .18, iso:0,   hybrid:0},
  motion:  {space:0,    grind: .57,showtime: .52,towers:-.18,motion:0,    iso:-.57,hybrid:0},
  iso:     {space:-.57, grind:-.57,showtime: .52,towers:0,   motion: .57, iso:0,   hybrid:0},
  hybrid:  {space:0,    grind:0,   showtime:0,   towers:0,   motion:0,    iso:0,   hybrid:0}
};

const STYLE_MATCHUP_REASONS={
  'space>towers':'5-out shooting pulls opposing bigs away from the basket.',
  'space>iso':'Perimeter spacing creates higher-efficiency looks than heavy isolation.',
  'grind>space':'Switching, closeouts, and ball pressure deny clean catch-and-shoot looks.',
  'grind>iso':'Elite on-ball defenders disrupt isolation creation and force tough pull-ups.',
  'showtime>space':'Explosive athletes turn long rebounds into fast-break dunks.',
  'showtime>towers':'Relentless pace attacks the rim before slower interior bigs can set.',
  'towers>grind':'Size and interior physicality punish smaller defenders and dominate the glass.',
  'towers>motion':'Twin rim protectors seal off cutting lanes and finish-at-the-rim actions.',
  'motion>grind':'Constant screening, cutting, and extra passes break aggressive perimeter traps.',
  'motion>showtime':'High-IQ ball security limits live-ball turnovers and controls transition tempo.',
  'iso>showtime':'Deliberate half-court shot creation slows the pace and hunts individual mismatches.',
  'iso>motion':'Tough shot-makers exploit individual defenders in late-clock half-court battles.'
};

function styleMatchupEdge(styleA,styleB){
  const a=STYLE_MATCHUP[styleA]?styleA:'hybrid';
  const b=STYLE_MATCHUP[styleB]?styleB:'hybrid';
  return STYLE_MATCHUP[a][b]||0;
}

function matchupSummary(styleA,styleB){
  const a=RANKED_STYLES[styleA]?styleA:'hybrid';
  const b=RANKED_STYLES[styleB]?styleB:'hybrid';
  const edge=styleMatchupEdge(a,b);
  const nameA=RANKED_STYLES[a].name;
  const nameB=RANKED_STYLES[b].name;
  if(edge>0){
    const reason=STYLE_MATCHUP_REASONS[a+'>'+b]||`${nameA} holds a tactical edge over ${nameB}.`;
    return{edge,favor:'A',styleA:a,styleB:b,nameA,nameB,headline:`Tactical Edge: ${nameA} vs ${nameB}`,reason};
  }
  if(edge<0){
    const reason=STYLE_MATCHUP_REASONS[b+'>'+a]||`${nameB} holds a tactical edge over ${nameA}.`;
    return{edge,favor:'B',styleA:a,styleB:b,nameA,nameB,headline:`Tough Matchup: ${nameB} counters ${nameA}`,reason};
  }
  return{
    edge:0,favor:'even',styleA:a,styleB:b,nameA,nameB,
    headline:`Even Matchup: ${nameA} vs ${nameB}`,
    reason:'No stylistic counter — talent, positional fit, and locker-room chemistry decide the series.'
  };
}

function classifyPlayerStyle(cardOrRated){
  let sk=cardOrRated&&cardOrRated.sk;
  let archId=cardOrRated&&cardOrRated.archId;
  if(!sk){
    const pk=typeof cardPeak==='function'?cardPeak(cardOrRated):(cardOrRated&&cardOrRated.peak?cardOrRated.peak:cardOrRated);
    archId=(pk&&pk.archId)||'twoway';
    sk={};
    for(const k of SUBKEYS){
      sk[k]=typeof esDPlayer==='function'?Math.round(esDPlayer(cardOrRated,k)):Math.round((pk&&pk.attrs&&pk.attrs[k])||START_A);
    }
  }
  const affinities={};
  let sum=0,bestStyle=RANKED_STYLE_KEYS[0],bestAffinity=-Infinity;
  for(const sid of RANKED_STYLE_KEYS){
    const st=RANKED_STYLES[sid];
    const mean4=(sk[st.skills[0]]+sk[st.skills[1]]+sk[st.skills[2]]+sk[st.skills[3]])/4;
    const aff=mean4+(st.archs.includes(archId)?4:0);
    affinities[sid]=+aff.toFixed(3);
    sum+=aff;
    if(aff>bestAffinity){bestAffinity=aff;bestStyle=sid;}
  }
  const avgAffinity=sum/RANKED_STYLE_KEYS.length;
  const style=bestAffinity>=avgAffinity+4?bestStyle:'hybrid';
  return{
    style,
    styleName:RANKED_STYLES[style].name,
    bestStyle,
    bestAffinity:+bestAffinity.toFixed(3),
    avgAffinity:+avgAffinity.toFixed(3),
    affinities
  };
}

function classifyTeamStyle(ratedPlayers){
  const list=Array.isArray(ratedPlayers)?ratedPlayers:[];
  const counts={};
  const sums={};
  for(const sid of RANKED_STYLE_KEYS){counts[sid]=0;sums[sid]=0;}
  const enriched=list.map(p=>{
    const cls=p&&p.affinities&&p.style?p:classifyPlayerStyle(p);
    if(cls.style!=='hybrid'&&counts[cls.style]!=null)counts[cls.style]++;
    for(const sid of RANKED_STYLE_KEYS)sums[sid]+=cls.affinities[sid]||0;
    return{p,cls};
  });

  let teamStyle='hybrid',matchCount=0;
  for(const sid of RANKED_STYLE_KEYS){
    if(counts[sid]>=3&&(counts[sid]>matchCount||(counts[sid]===matchCount&&sums[sid]>(sums[teamStyle]||0)))){
      teamStyle=sid;
      matchCount=counts[sid];
    }
  }

  const majorityBonus=matchCount>=5?1.55:matchCount===4?1.05:matchCount===3?0.55:0;
  const misfits=[];
  if(teamStyle!=='hybrid'){
    const tInfo=RANKED_STYLES[teamStyle];
    for(const{p,cls}of enriched){
      if(cls.style===teamStyle)continue;
      const gap=(cls.bestAffinity||0)-(cls.affinities[teamStyle]||0);
      if(gap>=14){
        const pName=(p&&p.name)||'Starter';
        const pStyleName=RANKED_STYLES[cls.bestStyle]?RANKED_STYLES[cls.bestStyle].name:'another style';
        misfits.push({
          playerId:(p&&p.id)||'',
          playerName:pName,
          slot:(p&&p.slot)||'',
          playerStyle:cls.bestStyle,
          playerStyleName:pStyleName,
          teamStyle,
          teamStyleName:tInfo.name,
          gap:+gap.toFixed(1),
          penalty:-0.80,
          recommended:tInfo.recArch,
          text:`Poor fit — ${pName}: strongest skills favor ${pStyleName} over ${tInfo.name} (-0.80 fit). Recommended: ${tInfo.recArch}.`
        });
      }
    }
  }
  const styleFit=+(majorityBonus-0.80*misfits.length).toFixed(4);
  const info=RANKED_STYLES[teamStyle];
  return{
    style:teamStyle,
    name:info.name,
    short:info.short,
    icon:info.icon,
    matchCount,
    majorityBonus,
    misfitCount:misfits.length,
    misfits,
    styleFit,
    counts
  };
}
