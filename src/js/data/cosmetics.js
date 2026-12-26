// ---------- Prestige Cosmetics: 30-Item 100% Milestone-Only Catalog ----------
// Zero Gem purchase bypass, zero pay-to-win stats. Pure data definitions.
const COSMETICS=[
  // 10 Player Card & Leaderboard Frames
  {id:'hardwood',cat:'frame',tier:'Common',name:'Hardwood Classic',req:'Complete your first career'},
  {id:'varsity',cat:'frame',tier:'Common',name:'Varsity Stitch',req:'Complete 3 Pro or Hall of Fame careers'},
  {id:'founder',cat:'frame',tier:'Uncommon',name:'Founder Edition',req:'Existing Hall of Fame Hall entry (or 25 HOF careers)'},
  {id:'court',cat:'frame',tier:'Uncommon',name:'Blacktop Chrome',req:'Claim 7 Daily Streak chests'},
  {id:'allstar',cat:'frame',tier:'Rare',name:'All-Star Blue Enamel',req:'Earn 5 All-Star selections in one HOF career'},
  {id:'foil',cat:'frame',tier:'Rare',name:'Metallic Gold Foil',req:'Win your first Hall of Fame championship'},
  {id:'dynasty',cat:'frame',tier:'Epic',name:'Dynasty Diamond',req:'Win 5 championships in one HOF career'},
  {id:'prism',cat:'frame',tier:'Epic',name:'Prismatic Holo Shimmer',req:'Reach Diamond in Ranked with 10 human series'},
  {id:'obsidian',cat:'frame',tier:'Legendary',name:'Championship Obsidian Flame',req:'Finish 2 weeks in Legend and earn 1 HOF GOAT'},
  {id:'crown',cat:'frame',tier:'Mythic',name:'Animated Mythic GOAT Crown',req:'Finish a week in GOAT Tier, earn 3 HOF GOATs & 3 Weekly Gold trophies'},

  // 10 Avatar Unlocks
  {id:'recspecs',cat:'avatar',tier:'Common',name:'Vintage Rec Specs',req:'Complete your first college tournament'},
  {id:'patch',cat:'avatar',tier:'Common',name:'Varsity Jersey Patch',req:'Complete 3 Pro or Hall of Fame careers'},
  {id:'tape',cat:'avatar',tier:'Uncommon',name:'Classic Finger Tape',req:'Complete 10 Daily Arcade days'},
  {id:'captain',cat:'avatar',tier:'Uncommon',name:'Captain\'s Jersey Emblem',req:'Play 5 HOF seasons with Leadership >= 4'},
  {id:'pendant',cat:'avatar',tier:'Rare',name:'Championship Ring Pendant',req:'Win a championship on Hall of Fame'},
  {id:'goldband',cat:'avatar',tier:'Rare',name:'Gold Headband',req:'Earn a Scoring Title on Hall of Fame'},
  {id:'visor',cat:'avatar',tier:'Rare',name:'Midnight Chrome Goggles',req:'Earn DPOY on Hall of Fame'},
  {id:'iced',cat:'avatar',tier:'Epic',name:'Diamond Iced Chain',req:'Earn 3 Finals MVP awards on Hall of Fame'},
  {id:'aura',cat:'avatar',tier:'Legendary',name:'Finals MVP Spotlight',req:'Earn 5 HOF Finals MVPs and reach Diamond in Ranked'},
  {id:'immortal',cat:'avatar',tier:'Mythic',name:'Immortal Gold Silhouette',req:'Earn 5 HOF GOAT careers and 90 claimed sign-in days'},

  // 10 Prestige Titles & Nameplates
  {id:'rook',cat:'title',tier:'Common',name:'The Prospect',req:'Complete your first career'},
  {id:'gym',cat:'title',tier:'Common',name:'Gym Rat',req:'Reach a 7-day consecutive sign-in streak'},
  {id:'sixth',cat:'title',tier:'Uncommon',name:'The Sixth Man',req:'Win 6MOY on Pro or Hall of Fame'},
  {id:'floor',cat:'title',tier:'Uncommon',name:'Floor General',req:'Average 10+ APG over 65+ games in a season'},
  {id:'paint_owner',cat:'title',tier:'Rare',name:'Owner of the Paint',req:'Win 3 DPOYs in one HOF career'},
  {id:'clutch',cat:'title',tier:'Rare',name:'Ice in My Veins',req:'Hit 5 playoff game-winners in one HOF career'},
  {id:'underdog',cat:'title',tier:'Epic',name:'Cinderella King',req:'Win Tournament MOP in the Mid-Major Cinderella challenge'},
  {id:'champ',cat:'title',tier:'Epic',name:'Dynasty Architect',req:'Win 50 rated human Ranked series'},
  {id:'untouchable',cat:'title',tier:'Legendary',name:'Untouchable',req:'Win 10 consecutive rated human Ranked series'},
  {id:'immortal_title',cat:'title',tier:'Mythic',name:'THE IMMORTAL',req:'Finish 3 weeks in GOAT Tier and earn 5 Weekly Gold trophies'}
];
const COSMETIC_BY_ID=Object.fromEntries(COSMETICS.map(c=>[c.id,c]));
