// ---------- college ----------
function enroll(i){const o=S.offers[i];o.perk[2]();S.school=o.name;S.tier=o.tier;S.teamStr=TIER[o.tier].str;S.stage='college';}
function draftAge(){return 18+S.col.length;}
function scoutGrade(){const ab={18:9,19:7,20:4,21:1,22:-2,23:-5,24:-7}[draftAge()]??-7;
  return ovr()+ab+(eff('ath')-60)*.08+(S.height-ARCHS[archetype().id].h)*.6+clamp(S.hype,-20,60)*.12+(S.traits.star-3)*.6+clamp(eraValue()*.15,-2,2);}
const pickFor=g=>clamp(Math.round(1+(83-g)*2.4),1,61);
function projRange(){const p=pickFor(scoutGrade());return[clamp(p-6,1,61),clamp(p+6,1,61)];}
const pickTxt=p=>p>=61?'Undrafted':p<=30?`1st Rd (#${p})`:`2nd Rd (#${p})`;
function simCol(){syncPos();S.clsStart=clsSnap();S.colNext=false;S.lastResult=null;const y=S.col.length,T=TIER[S.tier];S.age=18+y;const o0=OV();
  develop((.30+(FRAMES[S.frame].dev||0)*.6)*T.dev*(1+(S.traits.coach-3)*.1)*(1+(S.traits.work-3)*.15)*(1-(S.traits.late-3)*.16),COL_FL*(1+(S.traits.work-3)*.1));const bch=updBadges('season'),bfx=badgeFx();
  S.hype+=T.hype*(1+(S.traits.star-3)*.2);
  S.lastTag=null;const ev=[roll(colEvents(y+1),null,'col')];if(R()<.3)ev.push(roll(colEvents(y+1),S.lastTag,'col'));if(S.summerNote){ev.unshift(S.summerNote);S.summerNote=null;}
  {const cp=Math.round(10*T.dev*(1+(S.traits.coach-3)*.15)*(S.hurt?.6:1));S.bank+=cp;ev.push([1,`🏫 ${T.lbl} program: +${cp} pt${cp===1?'':'s'} from practice and coaching`]);}ev.push(growWhy(o0,'college',{hurt:S.hurt}));for(const x of badgeLines(bch))ev.push([x.startsWith('📉')?-1:1,x]);const o=ovr(),mins=clamp(16+(o-50)*1.0+T.min+y*2,8,36),mf=mins/36*(S.tier==='mid'?1.12:1);
  const ppg=clamp((6+(o-50)*.6+(eff('sho')+eff('fin')-120)*.08+(es('offb')-50)*.02+bfx.pts/1.4)*mf*1.4+gauss()*1.5,1,35),rpg=clamp((2.5+(eff('reb')-40)*.17+Math.max(0,S.height-73)*.3)*mf*(1+bfx.reb)+gauss()*.6,1,16),apg=clamp((1+(eff('pla')-40)*.14)*mf*(1+bfx.ast)+gauss()*.5,.2,10),spg=clamp((.45+(es('stl')-40)*.05+(es('speed')-50)*.01)*mf*(1+(S.traits.motor-3)*.05+(S.traits.lock-3)*.05)*(1+bfx.stl)+gauss()*.2,.1,4),bpg=clamp((.1+(es('blk')-40)*.05+(S.height-80)*.03)*mf*(1+(S.traits.lock-3)*.05)*(1+bfx.blk)+gauss()*.2,.1,5);
  const wins=clamp(Math.round(17+(S.teamStr-60)*.25+(o-60)*.35+gauss()*4),6,34),losses=35-wins;
  const acc=[];const aa=o+S.hype*.12+gauss()*2+(S.tier==='mid'?-3:0);
  if(!S.hurt&&aa>=80)acc.push('🏅 National Player of the Year');if(!S.hurt&&aa>=74)acc.push('🎖️ All-American');
  // Qualified for the Big Dance: pause for interactive March Madness (or Skip Big Dance)
  if(!S.banned&&(wins>=23||(S.tier!=='mid'&&wins>=20))){
    mmStart({y,o,bch,ev,acc,wins,losses,ppg,rpg,apg,spg,bpg,hurt:!!S.hurt});
    return;
  }
  const mm=S.banned?'🚫 Postseason ban':'Missed the tournament';
  {const cg=earnGtp((acc.includes('🏅 National Player of the Year')?3:0)+(acc.includes('🎖️ All-American')?1:0),'College');if(cg>0)acc.push(`🪙 +${cg} GTP`);}
  S.hype=Math.max(0,S.hype);const hm=S.hurt?.6:1,hurtTxt=S.hurt?` · ${ri(3,8)} games (injured)`:'';S.hurt=0;
  S.banned=false;S.col.push({school:S.school,bdg:bch,st:{ppg:ppg*hm,rpg:rpg*hm,apg:apg*hm,spg:spg*hm,bpg:bpg*hm},title:`${YR[y]} at ${S.school} · age ${S.age}`,line:`${f1(ppg*hm)} PPG · ${f1(rpg*hm)} RPG · ${f1(apg*hm)} APG · ${f1(spg*hm)} SPG · ${f1(bpg*hm)} BPG · ${wins}-${losses} · ${mm}${hurtTxt}`,ev,acc,proj:projRange()});
  const maxY=S.redshirt?5:4;if(S.col.length>=maxY)S.mustDeclare=true;}
function enterDraft(){S.portal=null;S.lastResult=null;S.summerNote=null;S.projD=projRange();S.combine=runCombine();const miss=gauss()*2.5,g=scoutGrade()+miss+S.combine.adj;S.scoutMiss=gauss()*5;S.ceiling+=gauss()*4-S.scoutMiss*.5;S.scoutAtDraft=g;S.pick=pickFor(g);S.ovrAtDraft=OV();
  S.age=draftAge();leagueDraft();S.stage='draft';}
function turnPro(){S.stage='nba';makeGoals();}
function stayInSchool(){S.portal=null;S.summerPend=summerCol();S.colNext=true;}
// ---------- college transfer portal ----------
function makePortalOffers(){
  const o=ovr(),last=S.col[S.col.length-1],ppg=last&&last.st?last.st.ppg:10;
  // Strong college play opens Blue Blood doors; anyone can find Power or featured Mid-Major landing spots
  const tiers=o>=68||ppg>=17?['blue','blue','power','power','mid']:o>=60||ppg>=12?['blue','power','power','mid']:['power','power','mid','mid'];
  const used=new Set([S.school]);
  const perks=PERKS0.slice();
  return tiers.map(t=>{
    const pool=(SCHOOLS[t]||[]).filter(n=>!used.has(n));
    const fallback=[...SCHOOLS.blue,...SCHOOLS.power,...SCHOOLS.mid].filter(n=>!used.has(n));
    const name=pick(pool.length?pool:fallback);used.add(name);
    const perk=(perks.length?perks:PERKS0.slice()).splice(ri(0,Math.max(0,perks.length-1)),1)[0];
    return{name,tier:t,perk};
  });
}
function enterPortal(){if(S.stage!=='college'||S.mustDeclare||!S.col.length||S.colNext||S.summerPend)return false;S.portal=makePortalOffers();return true;}
function transferTo(i){if(!S.portal||!S.portal[i])return false;const old=S.school,o=S.portal[i];o.perk[2]();S.school=o.name;S.tier=o.tier;S.teamStr=TIER[o.tier].str;S.hype+=o.tier==='blue'?4:o.tier==='power'?2:1;S.portal=null;S.lastResult={ok:true,n:1,text:`🔄 You entered the Transfer Portal and committed to ${o.name} (${TIER[o.tier].lbl})! ${o.perk[0]}: ${o.perk[1]}`};S.summerPend=summerCol();S.colNext=true;return true;}
function leavePortal(){if(!S.portal)return false;S.portal=null;return true;}

