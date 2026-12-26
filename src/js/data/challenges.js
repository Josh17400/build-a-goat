// ---------- Weekly Featured Challenges (8-week launch rotation) ----------
// Pure data definitions. Never touches DOM, UI, storage or global RNG.
const WEEKLY_ATTEMPTS_MAX=3;
const WEEKLY_MEDAL_ORDER=['bronze','silver','gold','champion'];
const WEEKLY_MEDAL_GEMS={qualify:3,bronze:5,silver:9,gold:15,champion:25};
const WEEKLY_OFFENSE_KEYS=['close','mid','three','ft','fade','layup','dunk','post','hook','pass','handle'];

const WEEKLY_CHALLENGES=[
  {
    id:'short_king',
    name:'5\'9" Scoring Champ',
    icon:'crown',
    desc:'Lead the league in scoring at 5\'9" with a Lean frame in the 2020s Era. Growth spurts disabled.',
    rulesText:'Fixed 5\'9" (69") · Lean frame · 2020s Era · No growth spurt',
    era:'20s',
    frame:'Lean',
    heightMin:69,
    heightMax:69,
    fixedHeight:69,
    noGrowthSpurt:true,
    medals:{bronze:2200,silver:3000,gold:4000,champion:5000}
  },
  {
    id:'cinderella',
    name:'Mid-Major Cinderella',
    icon:'trophy',
    desc:'Guide a loaded Mid-Major squad on a historic four-year March Madness run. No transfers.',
    rulesText:'Mid-Major only · No transfers · 4 college years · Loaded Mid-Major squad',
    era:null,
    midMajorOnly:true,
    noTransfer:true,
    collegeYears:4,
    midRegStr:68,
    midTourneyStr:76,
    medals:{bronze:650,silver:1250,gold:2800,champion:3050}
  },
  {
    id:'paint_90s',
    name:'90s Paint Monster',
    icon:'shield',
    desc:'Dominate the glass and the paint in the Physical 90s. Big Strong frame, starting Three-Point <= 45.',
    rulesText:'6\'10"–7\'1" (82–85") · Strong frame · 90s Era · Starting Three <= 45',
    era:'90s',
    frame:'Strong',
    heightMin:82,
    heightMax:85,
    maxStartAttrs:{three:45},
    medals:{bronze:1400,silver:2100,gold:3000,champion:3900}
  },
  {
    id:'point_god',
    name:'Point God',
    icon:'target',
    desc:'Run the entire offense at guard size in The Floor General Era.',
    rulesText:'5\'10"–6\'4" (70–76") · Floor General Era',
    era:'pg',
    heightMin:70,
    heightMax:76,
    medals:{bronze:1500,silver:2200,gold:3100,champion:4000}
  },
  {
    id:'sixth_man',
    name:'The Sixth Man',
    icon:'medal',
    desc:'Thrive as an electric spark plug off the bench with zero starter-role demands.',
    rulesText:'No starter-role demands · Chase 6MOY awards & bench scoring',
    era:null,
    noStarterDemand:true,
    medals:{bronze:700,silver:1400,gold:2400,champion:3300}
  },
  {
    id:'def_dynasty',
    name:'Defensive Dynasty',
    icon:'shield',
    desc:'Build a lockdown defensive dynasty with no starting offensive skill above 65.',
    rulesText:'No starting offensive skill (Shooting, Finishing, Playmaking) > 65',
    era:null,
    maxStartOffense:65,
    medals:{bronze:900,silver:1700,gold:2800,champion:3800}
  },
  {
    id:'one_and_done',
    name:'One and Done',
    icon:'bolt',
    desc:'Declare for the draft right after freshman year and build an iconic pro legacy.',
    rulesText:'Must declare for the Draft after 1st college year',
    era:null,
    oneAndDone:true,
    medals:{bronze:140,silver:240,gold:360,champion:460}
  },
  {
    id:'last_dance',
    name:'Last Dance',
    icon:'flame',
    desc:'Ageless is locked in — defy Father Time and collect championships past age 35.',
    rulesText:'Ageless trait locked · No early retirement · Score after age 35',
    era:null,
    lockedTraits:['ageless'],
    noEarlyRetire:true,
    medals:{bronze:300,silver:800,gold:1600,champion:2400}
  }
];
