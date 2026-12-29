// Ranked Starting 5 · two-sided HOF trading cards. All coordinates are in card units.
const CARD_RENDER = (() => {
  let inst=0;
  const fullMatch=t=>t===3||t===6;
  const NAMES=['Base Hardwood','Silver Chrome','Hyper Wave (RWB)','Team Color Velocity','Purple Mojo','Silver Cracked Ice','Team Color Shimmer','Gold Cracked Ice','Chromatic Nebula','1-of-1 Black Finite · GOAT 10 Slab'];
  const serials=['BASE','CHROME','/299','/199','/99','/49','/25','/10','/05','1/1'];
  const gates=[0,0,0,0,0,0,0,5,12,25];
  const top3=[0,1,2,2,3,3,4,4,5,5],next4=[0,1,1,2,2,3,3,4,4,5];

  // Artwork has its own deterministic sequence, independent of gameplay.
  function artRng(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
  const clean=(value,fallback='--')=>String(value??'').trim()||fallback;
  const finite=value=>value!=null&&value!==''&&Number.isFinite(+value);
  const count=value=>finite(value)?Math.max(0,Math.round(+value)):0;
  const stat=value=>finite(value)?count(value):'--';
  const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function teamHash(name){
   let h=0;
   for(const ch of name)h=(h*31+ch.charCodeAt(0))>>>0;
   return h;
  }

  // An empty franchise must never fall through to the current career in teamLook.
  function uniform(look,name){
   if(!name)return {...look,jer:0,trim:2};
   if(typeof teamLook==='function')return teamLook(look,name);
   const h=teamHash(name);
   const jerseys=JERSEYS.map((_,i)=>i).filter(i=>JERSEYS[i][0]!=='White');
   const jer=jerseys[h%jerseys.length],dark=['Black','Navy'].includes(JERSEYS[jer][0]);
   return {...look,jer,trim:dark?((h>>4)%2?2:0):((h>>4)%2?0:1)};
  }

  function palette(teamName){
   const name=clean(teamName,'');
   const {jer:jerseyIdx,trim:trimIdx}=uniform({jer:0,trim:0},name);
   const primary=name?JERSEYS[jerseyIdx][1]:'#ff8a1f',trim=name?TRIMS[trimIdx][1]:'#f2c14e';
   const dark=portraitMix(primary,'#070910',.72);
   const deep=portraitLight(primary)<.22;
   const highlight=trim==='#f2c14e'?'#ffd467':'#c2e1ff';
   const light=deep?shade(highlight,.32):shade(primary,.42);
   const glow=deep?highlight:shade(primary,.58);
   return {primary,trim,secondary:trim,dark,light,glow,jerseyIdx,trimIdx};
  }

  // Keep the exact black uniform while lifting the metal between specular highlights.
  function midtone(team){
   return team.primary==='#1f1f1f'?portraitMix(team.primary,team.trim,.36):team.primary;
  }

  function serialOf(card,stock){
   if(!stock.startsWith('/'))return stock;
   const key=String(card.id||card.name||'NABL'),limit=stock.slice(1);
   const seed=typeof seedFrom==='function'?seedFrom(key):teamHash(key);
   return String(1+(seed>>>0)%Number(limit)).padStart(limit.length,'0')+stock;
  }

  function strongest(values,n){
   return Object.entries(values||{}).filter(([,v])=>finite(v)&&v>0).sort((a,b)=>b[1]-a[1]).slice(0,n);
  }

  let skillLabels;
  function coreRows(pk,arch,first,rest){
   if(!skillLabels&&typeof SUBS!=='undefined')skillLabels=Object.fromEntries(Object.values(SUBS).flat());
   // Attribute insertion order is unrelated to role weights. Leave unknown cores blank.
   const attrs=pk.attrs||{},core=arch?.core||[];
   return Array.from({length:7},(_,i)=>{
    const entry=core[i],key=Array.isArray(entry)?entry[0]:entry;
    const label=clean(skillLabels?.[key]||key);
    if(!key||!finite(attrs[key]))return {label,base:'--',gain:null,ranked:'--'};
    const base=Math.min(99,count(attrs[key])),ranked=Math.min(104,base+(i<3?first:rest));
    return {label,base,gain:ranked-base,ranked};
   });
  }

  // The collector panel and the printed card must use the same serial and boosts.
  function parallelInfo(card,t){
   const parallel=typeof CARD_PARALLELS!=='undefined'&&CARD_PARALLELS[t];
   const first=typeof PARALLEL_TOP3==='undefined'?top3[t]:PARALLEL_TOP3[t]??top3[t];
   const rest=typeof PARALLEL_NEXT4==='undefined'?next4[t]:PARALLEL_NEXT4[t]??next4[t];
   const stock=parallel?.serial||serials[t];
   return {first,rest,gate:parallel?.winGate??gates[t],tierName:parallel?.name||NAMES[t],serial:serialOf(card,stock)};
  }

  function playerData(card,t,prefix){
   const pk=card.peak||card,legacy=card.legacy||{},cnt=legacy.cnt||{};
   const parallel=parallelInfo(card,t);
   const team=clean(pk.team,''),colors=palette(team);
   const name=clean(card.name,'Prospect');
   const num=clamp(count(card.look?.num),0,99)||1+teamHash(name)%99;
   const look={...(team?uniform(card.look||{},team):card.look),num};
   const arch=typeof ARCHS!=='undefined'&&ARCHS[pk.archId];
   const eraId=card.eraStart||card.era;
   const era=typeof ERAS!=='undefined'&&ERAS.find(e=>e.id===eraId);
   const baseOvr=count(pk.ovrDisplay)||count(pk.ovrRaw)||85;
   const ovr=typeof cardDisplayedOvr==='function'?cardDisplayedOvr({...card,parallel:t})
    :clamp(baseOvr+(t>0?Math.round((parallel.first*3+parallel.rest*4)/7):0),35,104);
   const ovrGain=Math.max(0,ovr-baseOvr);
   const avgs=['pts','reb','ast'].map(k=>finite(legacy.gp)&&legacy.gp>0&&finite(legacy[k])?(legacy[k]/legacy.gp).toFixed(1):'--');
   const honors=[['Champion','RING'],['MVP','MVP'],['DPOY','DPOY'],['All-Star','AS'],['Finals MVP','FMVP']]
    .filter(([id])=>count(cnt[id])).slice(0,3).map(([id,label])=>`${count(cnt[id])}× ${label}`);
   const badges=strongest(pk.bdg,4).map(([id])=>clean((typeof BADGE!=='undefined'&&BADGE[id]?.n)||id));
   const traits=strongest(pk.traits,3).map(([id,level])=>{
    const trait=typeof TRAITS!=='undefined'&&TRAITS.find(([key])=>id===key);
    return `${trait?.[1]||id} ${count(level)}/5`;
   });
   const rings=count(cnt.Champion),mvps=count(cnt.MVP);
   const tier=clean(legacy.tier).replace(/^🐐\s*/,'');
   const wins=count(card.rankedWins),losses=card.rankedLosses;
   const draft=count(card.pick);
   return {
    prefix,team:team||'NABL',colors,look,age:count(pk.age)||28,frame:clean(pk.frame,'Balanced'),
    isGoat:card.diff==='goat'&&!card.legacyHof,
    name,archId:pk.archId,pos:clean(pk.pos),height:count(pk.height),baseOvr,ovr,ovrGain,
    archName:clean(pk.archName||arch?.n),core:coreRows(pk,arch,parallel.first,parallel.rest),...parallel,
    line:avgs.map((n,i)=>n+' '+['PPG','RPG','APG'][i]),honors,badges,rankedWins:wins,
    record:{
     draft:draft>=61?'Undrafted':draft?`#${draft} Overall`:'--',
     era:era?.name?.replace(/^\S+\s+/,'')||clean(eraId),
     career:[stat(legacy.seasons),stat(legacy.gp),...avgs,ovr,t],
     legacy:`HOF ${stat(legacy.score)} · ${tier} · ${rings} RING${rings===1?'':'S'} / ${mvps} MVP${mvps===1?'':'s'}`,
     traits:traits.join(' · ')||'--',
     ranked:finite(losses)?`${wins}W–${count(losses)}L`:`${wins}W`
    }
   };
  }

  const GOLD=['#604019','#CA8B28','#FFF0A1','#B97616','#FFF2B4','#D29B35','#704210'];
  const SILVER=['#5e6674','#eef4fb','#8d97a8','#ffffff','#525a68'];
  const HOLO=['#79e8ff','#a88cff','#ff78c6','#ffe49a','#71ffd5','#79e8ff'];
  const FROST=['#222c3c','#c6d4e6','#f4f9ff','#6c7f99','#ffffff','#9ebadd','#30455d'];
  function anodized(team){
   const {primary,secondary,dark,glow}=team;
   const mid=midtone(team);
   return [dark,primary,glow,'#fffdf1',mid,secondary,primary,dark];
  }
  const palettes=[
   ['#e5d6bd','#c9b391'],SILVER,
   ['#d92638','#d92638','#f5f8ff','#f5f8ff','#1b5be0','#1b5be0'],
   null,
   ['#260947','#8b3dff','#deb3ff','#5e22cd','#fbdeff','#842fed','#260947'],
   FROST,null,GOLD,HOLO,
   ['#08090d','#282834','#08090c','#3a3838','#07080e']
  ];
  const tones=['#dfba85','#c6d7eb','#77aaff','#52efa8','#c097ff','#b6dcff','#cb96ff','#ffc345','#84e9ff','#ffce66'];
  const inks=['#482814','#141f31','#081c43','#03291f','#1c0939','#102236','#200946','#291702','#100b2b','#08080d'];
  const gleams=['#ffe6b9','#f7ffff','#edfaff','#91ffca','#eed6ff','#ddf6ff','#fff2bf','#fff1b5','#96fbff','#ffe085'];
  const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const heightOf=p=>!p.height?'--':Math.floor(p.height/12)+"'"+p.height%12+'"';
  const path=(d,fill='none',stroke='none',w=1,attrs='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${attrs}/>`;
  const polygon=(points,fill,stroke='none',w=.5,opacity=1)=>`<polygon points="${points}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" opacity="${opacity}"/>`;
  const group=(transform,inner,attrs='')=>`<g transform="${transform}" ${attrs}>${inner}</g>`;
  const both=art=>art+group('translate(252 0) scale(-1 1)',art);
  const rect=(x,y,width,height,fill,attrs='')=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" ${attrs}/>`;
  const field=(fill,attrs)=>rect(0,0,252,364,fill,attrs);
  const circle=(x,y,r,fill,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`;
  const oval=(x,y,rx,ry,fill,attrs='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`;
  const fivePoint=(x,y,r,fill,stroke='none')=>group(`translate(${x} ${y}) scale(${r})`,
   path('M0 -1L.24 -.32 .95 -.31 .38 .12 .59 .81 0 .46 -.59 .81 -.38 .12 -.95 -.31 -.24 -.32Z',fill,stroke,.09));
  const letters=(x,y,value,size,fill,width=0,attrs='',headline=false)=>{
   const font=headline?'font-family:var(--fd);font-weight:400':"font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:700";
   return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" style="${font}" ${width?'textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':''} ${attrs}>${escapeHTML(value)}</text>`;
  };
  const display=(x,y,value,size,fill,width,attrs='')=>letters(x,y,value,size,fill,width,attrs,true);

  // Each face, casing and crown owns its definitions under the card instance prefix.
  function paints(id,t,team){
   const defs=[];
   const add=(name,content)=>{defs.push(content.replace('ID',id+name));return 'url(#'+id+name+')'};
   const grad=(key,colors,dir='x1="0" y1="0" x2=".78" y2="1"')=>add(key,`<linearGradient id="ID" ${dir}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
   const pattern=(key,w,h,art,transform='')=>add(key,`<pattern id="ID" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="${transform}">${art}</pattern>`);
   const clip=(key,d)=>add(key,`<clipPath id="ID">${path(d,'white')}</clipPath>`);
   const glow=(key,color,opacity=1)=>add(key,`<radialGradient id="ID"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
   const v='x2="0" y2="1"',h='x2="1" y2="0"';
   const gold=grad('aureate',GOLD);
   const brush=pattern('brush',5,32,path('M.5 0v32M3 8v22','none','#ffffff',.34,'opacity=".5"')+path('M2 1v23M4 8v24','none','#10172c',.32,'opacity=".38"'));
   if(t==null)return {defs,grad,gold,brush,v,h};
   const ink=fullMatch(t)?team.dark:inks[t],lit=fullMatch(t)?shade(team.glow,.72):gleams[t],tone=fullMatch(t)?team.glow:tones[t];
   const stock=grad('stock',fullMatch(t)?anodized(team):palettes[t]),silver=grad('steel',SILVER);
   const metal=t===0?grad('brass',['#693711','#e6b668','#fff0b5','#895121','#d6a754','#6f4019']):t===9?gold:t===2?silver:stock;
   const enamel=grad('enamel',[shade(ink,.16),ink,shade(ink,-.37),ink],v);
   const halo=glow('halo',lit,.86);
   return {team,add,defs,grad,pattern,clip,glow,v,h,ink,lit,tone,stock,silver,gold,metal,enamel,brush,halo};
  }

  function star(x,y,s,color='#fff',animated=false,delay=0){
   return group(`translate(${x} ${y}) scale(${s})`,`<g ${animated?'class="tc-spark" style="animation-delay:-'+delay+'s"':''}>${path('M0 -1L.135 -.15L.75 0L.135 .15L0 1L-.135 .15L-.75 0L-.135 -.15Z',color)}${circle(0,0,.085,'white')}</g>`);
  }
  function rays(n,colors,y=136,amount=.5){
   return times(n,i=>{
    const a=6.283185*i/n,b=a+amount*6.283185/n;
    const point=angle=>[Math.round(126+450*Math.cos(angle)),Math.round(y+450*Math.sin(angle))];
    return polygon(`126,${y} ${point(a)} ${point(b)}`,colors[i%colors.length],'none',0,.55);
   });
  }
  // Cut each crystal against the bisectors with its neighbors. Shared edges stay crisp at every scale.
  function crackedIce(gold){
   const rng=artRng(gold?7421:5541);
   const colors=gold?['#fff7c7','#e9a22b','#8b5312','#ffdf80','#fffdf2','#ffd35c','#b87313','#734510','#fff1af','#f5b127']:
    ['#f4f9ff','#c6d4e6','#6c7f99','#222c3c','#d9efff','#8ba6c3','#ecf5ff','#aec3de','#53677d'];
   const sites=Array.from({length:90},(_,i)=>[(i%9+.12+.76*rng())*28,(Math.floor(i/9)+.12+.76*rng())*36.4]);
   const str=pts=>pts.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
   return sites.map(([x,y],i)=>{
    let cell=[[0,0],[252,0],[252,364],[0,364]];
    for(const [u,v] of sites){
     const dx=u-x,dy=v-y;
     if((!dx&&!dy)||Math.abs(dx)>100||Math.abs(dy)>110)continue;
     const dist=([a,b])=>dx*(a-(x+u)/2)+dy*(b-(y+v)/2);
     const inside=[];
     for(let j=0;j<cell.length;j++){
      const a=cell[j],b=cell[(j+1)%cell.length],da=dist(a),db=dist(b);
      if(da<=0)inside.push(a);
      if((da<=0)!==(db<=0)){
       const f=da/(da-db);
       inside.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
      }
     }
     cell=inside;
    }
    const n=cell.length,k=Math.floor(rng()*n),at=d=>cell[(k+d)%n];
    const c=colors[Math.floor(rng()*colors.length)];
    return polygon(str(cell),c,'#ffffff',gold?.75:.95)
     +polygon(str([at(0),at(1),at(2)]),colors[(i+3)%colors.length],'#ffffff',.52,.96)
     +polygon(str([at(0),at(2),at(n-1)]),i%3?'#ffffff':gold?'#5b3000':'#173453','#ffffff',.56,i%3?.42:.38);
   }).join('');
  }
  // Only cache deterministic geometry without IDs, and only after the first render.
  let silverIce,goldIce,blackGlass;
  function obsidian(){
   const r=artRng(908),cols=5,rows=7;
   const points=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>[
    Math.round((i+(i===0||i===cols?0:r()*.86-.43))*252/cols),
    Math.round((j+(j===0||j===rows?0:r()*.86-.43))*364/rows)
   ]));
   const colors=['#07080e','#101017','#23232e','#06070a','#1b1b26','#0c0e16','#33313a'];
   let mesh='';
   function triangle(a,b,c){
    const color=colors[Math.floor(r()*colors.length)];
    mesh+=polygon([a,b,c].join(' '),color,'#35323c',.34);
    if(r()<.65){
     const mid=[Math.round(b[0]*.66+c[0]*.34),Math.round(b[1]*.66+c[1]*.34)];
     mesh+=polygon([a,mid,c].join(' '),r()>.5?'#fff':'#130d06','none',0,.04);
    }
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const [a,b]=points[j].slice(i,i+2),[d,c]=points[j+1].slice(i,i+2);
    if(r()<.5){triangle(a,b,c);triangle(a,c,d)}
    else{triangle(a,b,d);triangle(b,c,d)}
   }
   return mesh;
  }
  function shimmer(g){
   const {primary,secondary,dark,glow}=g.team;
   const mid=midtone(g.team);
   const luster=g.grad('luster',[dark,primary,glow,'#fffaf3',mid,secondary,mid,dark,glow],g.h);
   const thread=g.grad('weft',[secondary,shade(secondary,.65),secondary,dark,primary,glow,secondary],g.h);
   const scallop=g.pattern('scallop',12,8,path('M0 0Q6 6 12 0M-6 4Q0 10 6 4T18 4','none','#ffffff',.66,'opacity=".49"')
    +path('M0 1Q6 7 12 1M-6 5Q0 11 6 5T18 5','none',dark,.68,'opacity=".53"'));
   const ribbons=times(25,i=>{
    const y=i*16-10,x=-105+Math.round(23*Math.sin(i*.56));
    const wave=`M${x} ${y}q27 -15 54 0t54 0t54 0t54 0t54 0t54 0t54 0t54 0`;
    return path(wave,'none',dark,15)+path(wave,'none',luster,12)
     +group('translate(0 -4)',path(wave,'none',glow,2.1))
     +group('translate(0 -5)',path(wave,'none','#fff',.65,'opacity=".85"'))
     +group('translate(0 4)',path(wave,'none',thread,i%3?1.7:3.7))
     +path(wave,'none',mid,2.4,'opacity=".7"');
   });
   return field(primary)+ribbons+field(scallop)+field(g.grad('shimmerLight',[dark+'44',primary+'22',glow+'33',primary+'55',dark+'33']))
    +star(39,80,5)+star(214,99,7)+star(58,142,4)+star(198,32,4);
  }
  function surface(t,g){
   const {pattern,grad,v,h,lit,stock,brush,glow}=g;
   switch(t){
   case 0:{
    const r=artRng(301);
    const parchment=g.add('parchment',`<radialGradient id="ID" cx=".5" cy=".22" r=".64">
     <stop stop-color="#fff6dd"/><stop offset=".37" stop-color="#f3e5cb"/>
     <stop offset=".72" stop-color="#e5d0af"/><stop offset="1" stop-color="#d7ba92"/></radialGradient>`);
    const grain=rect(0,0,13,112,'#4c2f1a')+rect(.6,0,6,112,'#bd7b43')+rect(7,0,5.5,112,'#663718')
     +path('M2 0C1 18 6 27 3 43S1 70 2 112M5 0Q7 24 5 52T5 112M9 0Q7 32 10 55T9 112M11.5 0Q13 43 11 68T11.5 112','none','#301708',.86)
     +path('M1 0Q4 17 2 33T1 112M4 0C6 38 2 43 4 66L4 112M8 0Q7 58 9 71L8 112M12 0L11 52','none','#c28852',.55)
     +path('M3 23Q.5 33 3 45Q6 32 3 23ZM10 57Q7 68 10 84Q13 68 10 57Z','#40220e','#b97c47',.55)
     +path('M0 80H6.6M7 37H13M.4 0V112','none','#2b150b',1);
    const walnut=pattern('walnut',13,112,grain,'translate(4 0)');
    const crossgrain=pattern('walnut-end',13,112,grain,'translate(0 4) rotate(90)');
    const cardstock=pattern('paper',40,40,times(78,()=>circle(+(r()*40).toFixed(1),+(r()*40).toFixed(1),.4,r()<.5?'#74492f':'#ffffed','opacity=".42"')));
    return field(stock)+rect(4,4,244,356,walnut)
      +path('M4 4H248L235 17H17Z M4 360H248L235 347H17Z',crossgrain,'#351909',.55)
      +rect(17,17,218,330,parchment)
      +field(cardstock)+path('M17 32H235M84 32V113H168V32M17 46V86C17 229 235 229 235 86V46M17 205H235M109 54H143M126 55V61','none','#794831',2,'opacity=".36"')
      +circle(126,113,39,'none','stroke="#75432b" stroke-width="2" opacity=".38"')+circle(126,66,8,'none','stroke="#75432b" stroke-width="2" opacity=".38"')
      +path('M5.5 5.5H246.5V358.5H5.5Z M15.5 15.5H236.5V348.5H15.5Z','none','#f6e8c9',.9)
      +path('M11 11H241V353H11Z','none','#efd0a1',1.35,'stroke-dasharray="4 3"');
   }
   case 1:{
    const slate=grad('slate',['#172949','#829ab8','#d8e6f1','#7189a6','#223759'],v);
    const chevron=times(11,i=>group(`translate(0 ${i*22-95})`,path('M0 0L126 93 252 0V9L126 100 0 9Z','#e9f9ff','none',0,'opacity=".22"')+path('M0 14L126 106 252 14','none','#141e3a',1.4,'opacity=".25"')));
    const mirror=grad('mirror',['#7998ff00','#ffffff11','#fff9c855','#dbffffcf','#fff8f814','#cf9aff55','#ffffff00'],'x2=".9" y2=".42"');
    return field(stock)+rect(12,10,228,325,slate)+rays(32,['#ffffff29','#10204723'],139,.65)+chevron+field(brush)
     +path('M183 0H269L10 255H-89Z M150 0H167L-35 197H-54Z',mirror);
   }
   case 2:{
    const wave=['#d92638','#f5f8ff','#1b5be0'];
    const ribbons=times(5,i=>{
     const f=wave[(i+2)%3],y=i*14-7;
     const d=`M-32 ${y}q16 -15 32 0t32 0t32 0t32 0t32 0`;
     return path(d,'none',f,15)+times(5,j=>group(`translate(0 ${j*2.6-5.8})`,path(d,'none',j===0?'#172b58':'#fff',j===0?1:.65,`opacity="${j===1?.7:.28}"`)));
    });
    const weave=pattern('wave',64,42,ribbons,'rotate(-37)');
    const flick=grad('weaveLight',['#07123e77','#ffffff18','#01072866','#ffffff55','#18235444'],h);
    return field('#1b5be0')+field(weave)+field(flick);
   }
   case 3:{
    const {dark,primary,secondary,glow:shine}=g.team;
    const mid=midtone(g.team);
    const streaks=times(28,i=>{
     const y=1+i*9;
     return path(`M-12 ${y+92}L265 ${y-76}l-127 86Z`,[mid,shine,primary,dark,secondary,lit][i%6],'none',0,`opacity="${i%4?.62:.92}"`);
    });
    const sonic=times(7,i=>group(`translate(${i*11} ${-i*7})`,
     path('M-24 255L67 154 32 153 210 -16 67 142 91 137Z',i%3?shine:secondary,dark,.7,'opacity=".78"')));
    return field(grad('velocity',[dark,primary,shine,mid,dark]))+streaks+sonic
     +field(grad('speedLight',[dark+'66',shine+'11',primary+'42',dark+'55',secondary+'40'],v));
   }
   case 4:{
    const violet=g.add('violet',`<radialGradient id="ID"><stop stop-color="#1a0634" stop-opacity=".58"/>
     <stop offset=".63" stop-color="#1a0634" stop-opacity=".58"/><stop offset="1" stop-color="#1a0634" stop-opacity="0"/></radialGradient>`);
    const facet=(x,y,flip)=>group(`translate(${x} ${y})`,polygon('-19,0 0,-24 19,0 0,24',flip?'#260947':'#8b3dff')
      +polygon('-19,0 0,-24 -4,3',flip?'#ad6fff':'#5313a0')
      +polygon('0,-24 19,0 -4,3',flip?'#5e25c2':'#deb3ff')
      +polygon('19,0 0,24 -4,3',flip?'#2d0b61':'#7831de')
      +polygon('0,24 -19,0 -4,3',flip?'#853eff':'#3f0d80')
      +polygon('-4,3 0,-24 2,-9',flip?'#ce90ff':'#fffaff','none',0,.64)
      +path('M-19 0L0 -24 19 0 0 24Z','none','#f5d8ff',.48,'opacity=".7"'));
    const mojo=pattern('mojo',38,48,facet(19,24,true)+facet(0,0,false)+facet(38,0,false)+facet(0,48,false)+facet(38,48,false));
    return field('#260947')+field(mojo)+field(grad('amethyst',['#23033d88','#ffffff00','#b636ff22','#1e053b66']))
     +rect(16,-20,220,298,violet);
   }
   case 5:return field(stock)+(silverIce??=crackedIce(false))+field(grad('frost',['#e5f8ff44','#ffffff00','#1c3c5711','#c3e5ff55']));
   case 6:return shimmer(g);
   case 7:return field(stock)+(goldIce??=crackedIce(true))+field(grad('honey',['#ffca4444','#fff8e600','#ffb00522','#60310066']));
   case 8:{
    const r=artRng(523);
    const space=g.add('indigo',`<radialGradient id="ID" cx=".5" cy=".32" r=".5">
     <stop stop-color="#321070" stop-opacity=".8"/><stop offset=".65" stop-color="#0d0833" stop-opacity=".96"/>
     <stop offset="1" stop-color="#050319" stop-opacity=".985"/></radialGradient>`);
    const sky=times(95,i=>circle(252*r(),235*r(),r()*.66+.17,i%3?'#fff':'#f8c8ff'));
    const constellations=[[34,68,2.5],[62,75,3.7],[47,86,1.9],[78,47,2.8],[29,116,3.2],[60,125,2.7],
     [38,155,3.5],[54,150,1.8],[34,181,2.4],[171,33,2.3],[210,76,3.4],[185,94,2.8],[219,100,1.9],
     [197,118,2.6],[206,146,3.6],[221,163,2.7],[212,182,2.1]]
     .map(([x,y,size],i)=>star(x,y,size,i%3===1?'#ffdc82':'#fff')).join('');
    const mist=['#245aff','#a036ff','#ff359f','#ffad3e','#12eeff'].map((c,i)=>glow('mist'+i,c,.58));
    const clouds=times(26,i=>{
     const x=Math.round(255*r()),y=Math.round(184-.47*x+66*(r()-.5));
     return oval(x,y,Math.round(20+r()*60),Math.round(12+r()*40),mist[i%5],`transform="rotate(-33 ${x} ${y})"`);
    });
    const bolts=times(8,i=>group(`rotate(${i*45+12} 126 114)`,
     path('M132 78L120 37 132 41 110 -19 140 53 126 48Z',HOLO[i%5],'#180f32',1)
     +path('M132 78L123 41 136 47 110 -19','none','#fff',1.1)));
    const rings=group('rotate(-26 126 111)',times(3,i=>
     oval(126,111,112+i*6,42+i*4,'none',`stroke="${i===1?'white':stock}" stroke-width="${i===0?3.4:.84}" ${i===2?'stroke-dasharray="2 5 12 8"':''}`)));
    return rect(5,5,242,354,space)+clouds+sky+bolts+rings+constellations
     +[[39,102],[181,62],[219,131],[63,32],[46,146],[196,104],[200,165],[74,72]].map(([x,y],i)=>star(x,y,i%2?5:8,HOLO[i%5],true,i*.58)).join('');
   }
   case 9:{
    const veins=['M0 82L25 69 34 73 56 51 71 48 92 0M31 71L30 93 47 109 45 129 70 147M0 190L27 157 26 141 53 110M27 157L52 168 61 196 97 222',
     'M252 35L215 60 217 82 176 110 183 127 170 142M218 82L232 86 252 118M252 201L227 171 213 166 203 129 185 116M228 171L212 186 188 201 179 223',
     'M156 0L169 24 202 42 213 63M0 322L23 310 44 315 69 341 77 364M252 288L230 322 213 334 194 364'];
    return field('#07080e')+(blackGlass??=obsidian())+veins.map((d,i)=>path(d,'none','#ff7a18',5,'opacity=".16"')+path(d,'none','#ff7a18',2.25,'opacity=".66"')+path(d,'none','#ffba3b',i===2?.75:1.1)+path(d,'none','#fff1ab',.7,'stroke-dasharray="15 12 3 8"')).join('')+
     star(32,71,5,'#ffcf68')+star(215,83,4,'#ffcf68')+star(228,172,6,'#ffcf68');
   }
   }
  }

  // The die is shared by the portrait clip and the inside lip of its own frame.
  const apertures=[
   'M18 51Q18 45 22 41L40 23Q44 19 50 19H202Q208 19 212 23L230 41Q234 45 234 51V201Q234 223 212 223H40Q18 223 18 201Z',
   'M49 14H203L234 45V180L224 190V208L210 222H42L28 208V190L18 180V45Z',
   'M14 60L89 10H236V108L229 140 240 130V184L190 223H11L23 141 12 149Z',
   'M11 93L65 12H233L214 44 244 31 225 124 244 99 226 202 202 222H11L23 167 9 182 33 74Z',
   'M22 69H32V42H55V28H86L99 15H153L166 28H197V42H220V69H230V167H219V194L192 223H60L33 194V167H22Z',
   'M17 47Q71 36 94 12L126 21 158 12Q181 36 235 47L225 131 237 108Q230 183 205 221H47Q22 183 15 108L27 131Z',
   'M19 56Q50 56 50 24H85Q92 15 105 15H147Q160 15 167 24H202Q202 56 233 56V183Q208 183 208 222H44Q44 183 19 183Z',
   'M23 119C23 65 58 41 91 28L126 10 161 28C194 41 229 65 229 119V193L210 222H42L23 193Z',
   'M7 111L25 51 79 14 124 11 170 19 217 14 243 70 230 100 244 136 217 200 185 225H72L32 204 9 161 24 132Z',
   'M25 49H56L74 31H98L108 23H144L154 31H178L196 49H227V185H215L203 221H49L37 185H25Z'
  ];
  const apertureOf=t=>apertures[t];
  function screw(x,y,metal){
   return circle(x,y,3.1,metal,'stroke="#150e09" stroke-width=".75"')
    +path(`M${x-1.6} ${y+1.45}l3.2 -2.9`,'none','#24180d',.96)
    +path(`M${x-2} ${y+.9}l3.2 -2.9`,'none','#fff8c3',.45);
  }
  function frameArt(t,g){
   const {ink,metal,lit,stock,brush,gold,silver,team}=g;
   const die=apertureOf(t);
   const lip=(color,w,shine=lit)=>path(die,'none',ink,w+2.2)+path(die,'none',color,w)+path(die,'none',shine,.84);
   const edge=path('M3 3H249V361H3Z','none',ink,5)+path('M3 3H249V361H3Z','none',metal,2.3)
    +path('M1 362V1H251','none',lit,1.1);
   switch(t){
   case 0:{
    const bracket=path('M4 4H43L37 11H17L11 17V42L4 48Z',metal,'#4c230d',1.2)
     +path('M6 43V6H38','none','#fff2af',.8)+screw(8,8,metal)+screw(8,33,metal)+screw(30,8,metal);
    return lip('#f3e5cb',6,'#a05027')+both(bracket+group('translate(0 364) scale(1 -1)',bracket))
     +both(path('M9 72V174M14 68V170','none','#f4c47a',.8));
   }
   case 1:{
    const rail='M5 36L37 5H92L78 13H47L16 44V178L28 190V216L5 195Z';
    return edge+lip(silver,9,team.dark)+path(die,'none',g.grad('spectrum',HOLO),1.6)
     +both(path(rail,metal,ink,1)+path(rail,brush)
      +path('M9 180V38L40 8H73M12 180V40L43 10H68','none',team.primary,2)
      +path('M7 183L23 198V209L7 193Z',ink,lit,.8)
      +times(5,i=>path(`M7 ${126+i*7}l7 5`,'none',ink,1.2))
      +path('M6 211L19 226V311L6 328Z',metal,ink,.9)+screw(11,305,silver));
   }
   case 2:{
    const rail=path('M3 26L41 4H96L23 54L12 153 3 168Z','#123887',silver,3)
     +path('M5 32L44 6H72L15 44 5 137Z','#da203b','#fff',1.35)
     +times(5,i=>fivePoint(16-i*1.15,61+i*16,4.2,'#fff'))
     +path('M6 167L25 145 10 209H5Z','#cf1838',silver,2);
    return edge+lip(silver,5,'#fff')+rail+group('translate(252 232) rotate(180)',rail)
     +path('M9 192L26 160M178 221L240 173M89 9H192','none','#fff',2.2)
     +both(path('M5 255L21 271 5 319Z','#153d93','#fff',1));
   }
   case 3:{
    const fin=path('M5 212L12 141 48 82 23 151 41 134Z',metal,ink,1.4)
     +path('M6 208L14 143 43 93 18 158Z',team.primary)
     +path('M5 203L18 158 39 136Z',team.trim)+path('M14 142L44 92M18 157L29 145','none',lit,1.6);
    return edge+lip(metal,6,team.trim)+fin+group('translate(252 232) rotate(180)',fin)
     +path('M5 123V86L56 6H80Z M247 107V158L210 220H177Z',metal,ink,1.5)
     +path('M8 108L63 9M244 123L194 215','none',team.trim,3)
     +both(times(3,i=>path(`M6 ${270+i*13}l11 -10v8l-11 11Z`,team.trim,ink,.7)));
   }
   case 4:{
    const clasp=group('translate(19 72)',
     path('M0 -23L14 0 0 23 -14 0Z',stock,'#260747',1.3)
     +path('M-10 0L0 -16 10 0 0 16Z','#590fb1','#f2cfff',.8)
     +path('M-10 0L0 -16 3 -3Z','#fbdeff')+path('M0 16L3 -3 10 0Z','#aa55ff')
     +path('M-10 0L3 -3 0 16Z','#6923f9')+star(-4,-7,6));
    return edge+lip(stock,10)+path(die,'none','#330951',4)+path(die,'none','#efbaff',1.35)
     +both(path('M6 43H19V282L6 316Z',stock,ink,1.35)
      +path('M9 55V265M13 81V275M16 92V206','none','#df98ff',.83)
      +clasp+group('translate(0 242) scale(1 -1)',clasp))
     +path('M99 14L126 5 153 14 126 21Z',stock,lit,.85)+star(126,12,6);
   }
   case 5:{
    const blades=times(4,i=>group(`translate(${i*1.7} ${i*19})`,
     path('M5 64Q18 104 49 124L25 120 37 137Q8 120 5 64Z',stock,ink,1)
     +path('M7 75Q17 106 45 122L22 114Z','#f1feff')
     +path('M7 75L22 114 32 132Q12 116 7 75Z','#355976')
     +path('M10 91Q17 115 31 126','none','#a4e6ff',1.4)));
    return edge+lip(stock,6)+both(blades+star(24,112,6)+path('M5 214L27 230 6 302Z',stock,ink));
   }
   case 6:{
    const braid=g.pattern('braid',10,16,rect(0,0,10,16,team.dark)
     +path('M0 0Q16 8 0 16M10 0Q-6 8 10 16','none',gold,2.5)+circle(5,8,1.15,'#fffac5'),'translate(4 0)');
    const scroll='M7 111V72C7 41 45 66 46 34C49 10 88 36 89 7M10 77Q16 52 35 65Q47 80 32 84C20 85 21 67 31 72';
    return edge+lip(gold,10)+path(die,'none',stock,5)
     +both(rect(4,65,10,262,braid,`stroke="${gold}" stroke-width="1.1"`)
      +path(scroll,'none',ink,5)+path(scroll,'none',gold,3.5)+circle(31,73,3,gold)
      +path('M5 213Q31 209 28 181Q14 194 17 166Q6 186 5 213Z',gold,ink)+star(18,61,6));
   }
   case 7:{
    const arch='M10 185V119Q10 48 85 20L126 4 167 20Q242 48 242 119V185';
    const vine='M9 164C30 131 0 118 18 90C29 74 49 91 38 100C31 106 23 98 31 92M8 166Q32 155 34 135Q37 112 23 117Q16 122 26 129';
    const leaves=path(vine,'none','#502300',5)+path(vine,'none',gold,3.3)
     +path('M10 163Q39 119 48 149Q38 142 29 155L12 168Q39 157 33 176Q22 166 10 181Z',gold,'#673410',.8)
     +circle(31,92,3,gold)+star(36,89,6);
    return edge+path(arch,'none',ink,11)+path(arch,'none',gold,9)+path(arch,'none','#fff7bf',1)
     +lip(gold,9,'#784005')+both(leaves+group('translate(0 354) scale(1 -1)',leaves))
     +path('M102 6H150L138 23 126 32 114 23Z',gold,ink,1.2)
     +path('M126 7L135 16 126 26 117 16Z','#8a061e','#ffffbb',1.4)
     +path('M126 8L117 16 129 14Z','#ff7773')+star(122,13,5.3);
   }
   case 8:{
    const facets=both(path('M4 8L46 5 9 111 28 132 5 173Z M5 174L37 207 7 313Z',stock,ink,1.2)
     +path('M4 8L15 54 46 5 9 111Z M5 174L29 213 7 299Z','#0e0b3a')
     +path('M9 111L24 132 5 173 15 133Z M5 174L37 207 29 213Z','#f8feff')
     +star(19,128,5,'#fff',true,1.2));
    return edge+lip(stock,7,'#fff')+facets
     +path('M58 13L126 4 182 18 132 13Z',stock,'#fff',.6);
   }
   case 9:{
    const pillar=g.grad('pillar',['#6e4106','#fff1a4','#b47b11','#2e2630','#05050b','#392f2c','#d99719','#fff4af','#653200'],g.h);
    const column=rect(6,58,19,270,pillar,'stroke="#110f0b" stroke-width="1.8"')
     +path('M15 73V314M12 73V314M19 73V314','none','#ffdc83',.68,'opacity=".7"')
     +path('M4 43H38L26 63H6Z M4 188H30L23 172H8Z M4 321H29L23 304H8Z',gold,ink)
     +path('M6 54H32M6 58H29M7 181H27M6 315H27','none',ink,2)
     +path('M15 77L23 116 15 157 8 116Z',stock,gold,1.7)
     +path('M15 98L20 116 15 133 11 116Z',gold)+star(14,113,6);
    return edge+lip(gold,6,'#fff2bf')+both(column)
     +path('M46 36L69 13H183L206 36 177 24H75Z',gold,ink,1.5)
     +path('M53 32L71 17H180L199 32','none','#fff2ae',.84);
   }
   }
  }
  // Keep the type on consistent baselines while casting a different badge for every issue.
  function headerArt(t,p,g){
   const {ink,metal,gold,lit,enamel,team,stock}=g;
   const labels=['HARDWOOD','CHROME','HYPER WAVE','VELOCITY','MOJO','PLATINUM','SHIMMER','IMPERIAL','NEBULA','FINITE'];
   const cast=(d,fill,edge=metal)=>path(d,fill,ink,5)+path(d,fill,edge,3)+path(d,'none',lit,.65);
   const crest=()=>{
    switch(t){
    case 0:return cast('M189 16H236V44Q236 57 212.5 67Q189 57 189 44Z','#823721')
     +path('M194 21H231M196 50Q200 56 212 61Q225 56 229 50','none','#f3e5cb',.8);
    case 1:return cast('M198 8H230L242 20V48L230 61H198L186 48V20Z',enamel)
     +[[193,21],[235,21],[193,47],[235,47]].map(([x,y])=>screw(x,y,metal)).join('');
    case 2:return cast('M182 8H243L237 53 180 66 187 32Z',enamel)
     +path('M185 61L238 49 237 53 183 65Z','#eb1634')+fivePoint(212,15,4,'white');
    case 3:return group('rotate(-8 212 35)',cast('M192 7H242L230 62H180Z',team.dark,team.trim)
     +path('M194 11H226L220 15H193Z M194 56H227L226 59H190Z',stock));
    case 4:return cast('M186 19L213 5 240 19V50L213 68 186 50Z',enamel)
     +path('M190 21L213 10 236 21M190 49L213 63 236 49','none','#ebbcff',1.1)+star(213,11,4);
    case 5:return cast('M182 6L212 12 243 6 235 47 212 65 189 47Z',enamel)
     +path('M182 7L200 14 189 22Z M243 7L225 14 236 22Z',stock,ink,.7);
    case 6:return circle(213,35,29,gold,`stroke="${ink}" stroke-width="1.4"`)
     +circle(213,35,26,enamel,`stroke="${lit}" stroke-width="1"`)
     +circle(213,35,27.5,'none','stroke="#593611" stroke-dasharray="1 2"');
    case 7:return cast('M186 25Q186 13 212 5Q239 13 239 25V55L212 63 186 55Z','#540a16')
     +path('M192 22Q213 1 234 22','none','#ffcd68',.95)+fivePoint(212,15,4,'#ffe6a3');
    case 8:return cast('M180 24L203 6 235 12 245 41 226 64 190 56Z','#0d0925')
     +path('M181 24L202 7 192 28Z M224 63L242 43 235 43Z',metal)+star(197,14,6);
    case 9:return cast('M185 8H241V50L228 61H198L185 50Z',stock)
     +path('M189 12H237V48L226 57H200L189 48Z',ink,gold,1)+star(213,14,4,'#ffdf77');
    }
   };
   const tabs=[
    'M16 15H80V43H16Z','M10 18L20 8H83L72 40H10Z','M10 9H87L68 42H8Z',
    'M18 7H92L68 40H7Z','M10 14H26L31 8H64L70 14H82V36L68 42H22L10 36Z',
    'M6 6L78 12 73 35 42 44 13 35Z','M10 15Q44 -1 80 15V36Q44 47 10 36Z',
    'M12 13H21L28 8H66L73 13H82V40H12Z','M6 22L28 7 84 12 72 38 15 43Z','M11 8H80V35L70 42H21L11 35Z'
   ];
   const accent=t===0?'#fff0d6':t===9?'#ffe494':'#fff';
   const brand=t===0||t===6||t===7||t===9?'GOAT':'NABL';
   const x=t===0?48:45,dy=t===0?4:0;
   const cap=cast(tabs[t],t===0?'#682815':enamel,t===6?gold:metal)
    +group(`translate(${x} ${dy}) skewX(${[1,2,3,5,8].includes(t)?-10:0})`,
     display(3,28,brand,21,accent,43)+letters(4,37,labels[t],8.5,lit,42,'letter-spacing=".95"'))
    +rect(x-29,44+dy,58,16,ink,`rx="${[0,4,6,7].includes(t)?8:1}" stroke="${lit}" stroke-width="1"`)
    +letters(x,56+dy,p.pos+' · '+heightOf(p),12.3,'#fff9ea',46);
   const hot=t===9||t===7,beyond=p.ovr>=100;
   const ovrTag=p.ovrGain>0?'OVR +'+p.ovrGain:'OVR';
   const ovrTagColor=beyond?'#fff6c4':p.ovrGain>0?(hot?'#fff4be':'#ffe27a'):lit;
   const beyondGlow=beyond?oval(213,34,21,17,g.glow('beyond-ovr','#fff1a6',.34))
    +star(194,18,3.2,'#fff6c4')+star(232,18,3.2,'#fff6c4'):'';
   const ovrFill=beyond?'#fff8cf':hot?'#ffdf82':'#fff';
   const ovrAttrs=beyond?'stroke="#d98b16" stroke-width=".9" paint-order="stroke"':'';
   const value=beyondGlow+display(213,beyond?43:44,p.ovr,beyond?27:32,ovrFill,beyond?37:34,ovrAttrs)
    +letters(213,54.5,ovrTag,p.ovrGain>0?8.4:9.2,ovrTagColor,p.ovrGain>0?28:18,p.ovrGain>0?'letter-spacing=".25"':'letter-spacing=".6"');
   return cap+crest()+(t===3?group('rotate(-8 212 35)',value):value);
  }
  function serial(t,g,stampText){
   const {ink,lit,silver,gold}=g,hot=t===7,holo=t===8;
   const finish=holo?g.grad('spectral-stamp',['#78faff','#7aa0ff','#ec87ff','#ff70ba','#ffec91','#7dffdf','#67eaff'],'x2="1" y2=".38"')
    :t===0?'#e5d6bd':t===6?g.metal:t===4||t>=7?gold:silver;
   const stamp='M17 192H81L86 197V212L81 217H17L13 213V196Z';
   return path(stamp,ink,ink,3)+path(stamp,finish,lit,.85)
    +path('M18 195H80L83 198V211L80 214H18L16 212V197Z',hot?'#840815':holo?'#06051d':ink,t?'#140e0a':'#fff2db',.7)
    +letters(49.5,211,stampText,16.8,'#05040a',t>6?45:57)
    +letters(49.5,210,stampText,16.8,holo?'#c9ffff':t===0?'#f3dec0':t===4||t>=7?'#ffe491':'#fff',t>6?45:57,'letter-spacing=".6"')
    +(holo?rect(16,191,67,27,g.glow('ion','#80faff',.25))+star(77,193,4.5):'');
  }
  function awardIcon(type,c){
   if(type==='RING')return oval(5,6.5,3.7,3.6,'none',`stroke="${c}" stroke-width="1.45"`)
    +path('M0 2L2 0H8L10 2 5 6Z',c)
    +path('M1 2H9M3 2L5 0 7 2 5 5Z','none','#fff5c1',.55);
   if(type==='DPOY')return path('M0 1L5 0 10 1V5Q10 8 5 11Q0 8 0 5Z',c)
    +path('M2 3L5 5 8 3M2 5L5 7 8 5','none','#fff4ba',.8);
   if(type==='AS')return fivePoint(5,5.4,5.7,c)+fivePoint(5,5.4,2.1,'#fff4ba');
   const cup=path('M1.6 0H8.4V3Q8 6 5.7 7V9H8V10.5H2V9H4.3V7Q2 6 1.6 3Z',c)
    +path('M2 1H0Q0 5 3 5M8 1H10Q10 5 7 5','none',c,1);
   return cup+(type==='FMVP'?fivePoint(5,3.1,2.8,'#fff4ba'):path('M3 1Q3 4 4 5','none','#fff4ba',.7));
  }

  function nameplate(t,p,g){
   const {ink,metal,lit,silver,gold,enamel,stock,team}=g;
   const base=!t,main=base?'#402314':t===9?'#ffe396':'#fffdf8';
   const light=base?'#74341b':lit;
   const cast=(d,fill,border=metal)=>path(d,ink,ink,6)+path(d,fill,border,4)+path(d,'none',lit,.75);
   // Leave a level line of type inside the relief, even on the swept die cuts.
   const cartouche=()=>{
    switch(t){
    case 0:{
     const leather=g.grad('leather',['#592311','#ad5027','#702507','#481b0b'],g.v);
     const pebble=g.pattern('pebble',4,3,circle(1,1,.8,'#2c0f05')+circle(3,2,.8,'#ffb354'));
     const tab='M10 228Q10 220 18 220H234Q242 220 242 228V251Q242 259 234 259H18Q10 259 10 251Z';
     return cast(tab,leather)+path(tab,pebble,'none',0,'opacity=".22"')
      +rect(14,224,224,31,'none','stroke="#ffd29d" stroke-width="1.25" stroke-dasharray="3 2" rx="4"')
      +both(screw(20,239,metal));
    }
    case 1:{
     const inset='M9 229L20 219H232L243 229V248L232 259H20L9 248Z';
     return cast(inset,g.grad('machined',['#8694a9','#eef7ff','#c0d1dc','#8297ac'],g.v))
      +path(inset,g.brush,ink,.8,'opacity=".6"')
      +both(path('M16 229V248M19 226V251M22 224V253','none',ink,.92));
    }
    case 2:return cast('M7 219H218L246 211 236 259H31L7 251Z',enamel)
     +both(path('M9 222L23 240 9 257H16L30 240 16 222Z','#ec203b','#fff',1.15));
    case 3:return cast('M20 220H221L247 211 232 259H32L5 266Z',team.dark)
     +path('M14 247L23 222H164L115 226H28Z M237 227L229 256H103L209 252Z',stock)
     +path('M9 259L30 253M244 217L223 224','none',team.trim,3);
    case 4:return cast('M6 239L25 219H85L94 223H158L167 219H227L246 239 227 260H25Z',enamel)
     +both(path('M8 239L20 228 27 239 20 250Z',stock,lit,1)+star(19,236,4));
    case 5:return cast('M5 211L50 222H202L247 211 229 258H23Z',g.grad('glacier',['#e7ffff','#90b8dd','#f8fdff'],g.v))
     +both(path('M8 215L36 226 22 229 27 247Z',stock,ink,.7));
    case 6:return cast('M8 231Q22 231 22 219H230Q230 231 244 231V248Q230 248 230 260H22Q22 248 8 248Z',enamel,gold)
     +both(path('M14 239Q29 237 29 224Q32 239 19 239Q32 239 29 254Q29 241 14 239Z',gold));
    case 7:return cast('M9 223L25 217Q126 226 227 217L243 223V255L227 261H25L9 255Z','#500917')
     +both(path('M16 250C33 239 11 225 25 226Q31 227 25 232M25 245Q25 251 17 253','none',gold,2)+star(16,239,4));
    case 8:return cast('M7 232L42 218 104 222 212 216 244 229 235 253 211 262H23Z',ink)
     +both(path('M8 232L33 224 20 250 22 235Z',stock)+star(27,232,5));
    case 9:return cast('M7 218H245V253H231L225 260H27L21 253H7Z',stock)
     +rect(15,224,222,30,ink,`stroke="${gold}" stroke-width="1"`)
     +both(path('M19 239L24 230 29 239 24 248Z',gold)+star(24,238,3));
    }
   };
   const titleColor=t===1||t===5?ink:base?'#fff1cc':main;
   const panel=rect(14,240,224,101,base?'#f3e5cb':enamel,`stroke="${t===6?gold:metal}" stroke-width="3" rx="5"`);
   const label=panel+cartouche()
    +display(126,250,p.name.toUpperCase(),29,titleColor,Math.min(188,p.name.length*13.6),'letter-spacing=".55"')
    +path('M15 260H237L231 279H21Z',base?'#742f19':ink,metal,1.2)
    +both(path('M18 262L23 277H34L28 262Z',team.primary,team.trim,.72))
    +letters(126,274,(p.team+' · '+p.archName).toUpperCase(),12.6,lit,Math.min(176,(p.team.length+p.archName.length+3)*5.5),'letter-spacing=".2"');
   const stats=p.line.map((stat,i)=>{
    const [num,key]=stat.split(' '),x=54+i*72;
    return display(x-13,301,num,22.5,main,Math.min(36,num.length*9))+letters(x+19,300,key,14.2,light,24);
   }).join('')+path('M90 283V301M162 283V301M26 305H226','none',light,.7,'opacity=".53"');
   const chips=p.honors.map((name,i)=>{
    const fill=base?'#e6c18b':i===2?silver:gold;
    return group(`translate(${128-p.honors.length*34+i*68} 309)`,
     rect(0,0,64,15,fill,`stroke="${ink}" stroke-width=".75" rx="3"`)
     +path('M4 1H60','none','#fff8c4',.6)+group('translate(5 2.1)',awardIcon(name.split(' ').pop(),'#231507'))
     +letters(39,11.6,name,11.4,'#1b1108',name.endsWith('AS')?32:40));
   }).join('')||letters(126,321,p.tierName.toUpperCase(),11,light,Math.min(190,p.tierName.length*6),'letter-spacing="1"');
   const bonus='+'+p.first+(p.first!==p.rest?' / +'+p.rest:'')+' CORE';
   const tierFoil=base?'#eccb96':t===8?stock:t===7||t===9?'#ffe08a':'#dae9f9';
   const strip=path('M9 329H243L232 355H20Z',ink,metal,2.2)
    +path('M12 331H88L77 353H21Z',tierFoil)
    +letters(48,348,'TIER '+t,15.6,'#140f0d',46,'letter-spacing=".5"')
    +path('M92 332L82 352M97 332L87 352','none',metal,2)
    +letters(p.gate?139:159,348,bonus,15.5,lit,p.first!==p.rest?79:66,'letter-spacing=".4"')
    +(p.gate?path('M191 331H239L230 353H182Z',gold)+letters(208,347.5,p.gate+'W+',13.2,'#211300',32):
      path('M214 335l6 7-6 7-6-7Z M225 338l4 4-4 5-4-5Z',metal));
   return label+stats+chips+strip;
  }
  const motifs=[
   [['sniper','stretch'],/sniper|sharp|stretch|spacing/i],
   [['slasher','runner'],/slash|runner|athletic|finisher|high.flying/i],
   [['lock','threeD'],/lock|3.and.d|three.and.d/i],
   [['floor','pointF'],/floor general|point forward|playmak/i],
   [['creator','twoway'],/creat|two.way/i],
   [['post','glass','rim'],/post|glass|rebound|rim/i]
  ];
  function archetypeArt(t,p,g){
   const byId=motifs.findIndex(([ids])=>ids.includes(p.archId));
   const kind=byId<0?motifs.findIndex(([,match])=>match.test(p.archName)):byId;
   // A narrow contrasting keyline keeps the marks legible across light and dark facets.
   const c=t===0?'#87370d':kind===3?'#ffdf72':'#f8fcff';
   const key=t===0?'#fff5d0':g.ink;
   const line=(d,w=1.45)=>path(d,'none',key,w+1.7,'opacity=".65"')+path(d,'none',c,w);
   switch(kind){
   case 0:return line('M29 32V95A97 97 0 0 0 223 95V32',2.2)
     +circle(126,111,81,'none',`stroke="${c}" stroke-width="4" stroke-dasharray="1 6"`)
     +both(line('M31 111H73M52 90V132M37 111a15 15 0 1 0 30 0a15 15 0 1 0 -30 0')
      +circle(52,111,7,'none',`stroke="${c}" stroke-width="1.6"`)+circle(52,111,2.8,c));
   case 1:return times(12,i=>group(`rotate(${i*30} 126 126)`,
     path('M126 85L114 15 125 47 140 -10Z',c,key,.85)))
     +times(4,i=>line(`M0 ${120+i*24}l252 -157`,i%2?2.8:1.1));
   case 2:return circle(126,111,87,'none',`stroke="${c}" stroke-width="2.6" stroke-dasharray="21 5"`)
     +both(line('M52 72L73 80V105Q73 123 52 136Q31 123 31 105V80Z',2)
      +line('M37 88L52 97 67 88M37 99L52 108 67 99M41 112L52 119 63 112',2.3));
   case 3:return line('M37 145Q42 26 178 41L206 107 188 154 50 77 37 145Q142 2 206 107Q100 195 50 77',1.8)
     +[[37,145],[178,41],[206,107],[188,154],[50,77]].map(([x,y])=>
      circle(x,y,7.5,key,`stroke="${c}" stroke-width="1.6"`)+circle(x,y,3.8,c)).join('');
   case 4:return both(path('M42 79L64 70 190 192 54 182Z',g.grad('spotlight',[c,c+'55',c+'00'],g.v))
      +line('M42 79L49 139M64 70L98 103',1)
      +group('translate(53 74) rotate(-22)',rect(-14,-4.5,28,9,key,`rx="2" stroke="${c}" stroke-width=".8"`)
       +times(4,i=>circle(i*6.5-9.75,0,2.45,c))))
     +line('M126 110C3 -32 -17 251 126 110S269 252 126 110Z',2.3)
     +line('M126 119C3 -24 -17 261 126 119S269 262 126 119Z',1);
   case 5:return both(line('M44 62V182H71V62M52 62V176M63 62V176M39 62H76M39 68H76',1.7)
     +line('M35 82H51M35 100H51M35 118H51M35 136H51M35 154H51',2.8)
     +path('M26 46L66 89 32 78Z M62 71L82 38 74 109Z M30 177L61 117 43 174Z',c,key,.7,'opacity=".7"'));
   default:return '';
   }
  }

  // Calligraphic script numerals in a 42 x 64 pen box for the Nebula backdrop.
  const scriptDigits={
   '0':'M29 10C13 6 4 28 8 49C12 64 33 61 38 39C42 18 33 4 19 12',
   '1':'M11 20C18 14 25 8 28 4L18 57M8 58Q20 55 32 58',
   '2':'M10 19C13 4 38 2 36 19C34 34 12 44 6 57C16 54 27 59 38 54',
   '3':'M10 15C16 3 38 4 34 19C31 28 21 31 15 31C30 30 41 42 32 54C24 63 9 61 6 50',
   '4':'M31 6L7 38Q21 36 39 35M32 6L22 59',
   '5':'M36 8Q23 9 14 8L10 29C22 21 39 27 36 44C33 59 14 63 6 52',
   '6':'M34 9C21 4 8 22 7 42C6 60 28 63 35 48C40 34 22 25 9 37',
   '7':'M8 11C18 8 29 11 39 7C29 24 21 41 16 59M13 33Q23 31 32 32',
   '8':'M26 29C38 22 36 5 22 6C10 7 9 22 21 29C37 36 39 58 21 59C6 60 4 41 21 29',
   '9':'M34 23C36 7 15 4 9 18C4 31 20 38 33 25C30 41 22 57 9 59',
   '#':'M13 14L6 50M27 14L20 50M5 26L33 24M3 39L31 37'
  };

  function nebulaScriptNumber(number,g){
   const holo=g.grad('nebula-script',['#69faff','#a88cff','#ff78c6','#ffe49a','#71ffd5'],'x1="0" y1="0" x2="1" y2="1"');
   const stroke=(d,scale=1.22)=>
     path(d,'none','#ff66d4',6.6/scale,'opacity=".18" stroke-linecap="round" stroke-linejoin="round"')
    +path(d,'none',holo,3.1/scale,'opacity=".78" stroke-linecap="round" stroke-linejoin="round"')
    +path(d,'none','#ffffff',1/scale,'opacity=".58" stroke-linecap="round" stroke-linejoin="round"');
   const glyph=(ch,x,y,s=1.22)=>scriptDigits[ch]?group(`translate(${x} ${y}) skewX(-11) scale(${s})`,stroke(scriptDigits[ch],s)):'';
   if(number.length===2){
    const swoosh='M24 156C72 170 180 170 228 152';
    return `<g class="tc-nebula-num" opacity=".82">${glyph(number[0],33,78,1.22)}${glyph(number[1],180,78,1.22)}
     ${path(swoosh,'none','#79e8ff',4.4,'opacity=".16" stroke-linecap="round"')}
     ${path(swoosh,'none',holo,1.7,'opacity=".62" stroke-linecap="round"')}
     ${star(26,156,3.6,'#84f5ff')}${star(227,151,4.2,'#ffe49a')}</g>`;
   }
   const swoosh='M148 156Q188 164 228 148';
   return `<g class="tc-nebula-num" opacity=".82">${glyph('#',156,92,.72)}${glyph(number[0],181,78,1.24)}
    ${path(swoosh,'none','#79e8ff',4,'opacity=".16" stroke-linecap="round"')}
    ${path(swoosh,'none',holo,1.6,'opacity=".62" stroke-linecap="round"')}
    ${star(227,148,4,'#ffe49a')}</g>`;
  }

  function studioArt(t,p,g,top,bottom,scale){
   const {lit,ink,metal,halo}=g;
   const print=t===0,number=String(p.look.num);
   // Keep vintage ghost numbers on Base Hardwood (T0) and flowing holographic script on Nebula (T8) only.
   const digit=(x,n)=>display(x,159,n,n.length===1?118:104,'#8a4521',62,
    'stroke="#633118" stroke-width="2.8" fill-opacity=".19" stroke-opacity=".72"');
   const ghost=print
    ?`<g opacity=".8">${number.length===2?digit(59,number[0])+digit(193,number[1]):digit(188,'#'+number)}</g>`
    :t===8?nebulaScriptNumber(number,g):'';
   const light=t===4?'#df7fff':t===9?'#ffab27':g.team.glow;
   const cone=g.grad('overhead',['#fff9e6aa','#fffde62a','#ffffff00'],g.v);
   const shadow=g.glow('soft-shadow','#060510',.75);
   const dots=print?g.pattern('halftone',4,4,circle(1,1,.74,'#852f10')+circle(3,3,.74,'#852f10')):'';
   const rim=g.add('rim-light',`<radialGradient id="ID">
    <stop offset=".44" stop-color="${lit}" stop-opacity=".73"/>
    <stop offset=".68" stop-color="${light}" stop-opacity=".34"/>
    <stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>`);
   return rect(0,0,252,225,ink,`opacity="${print?.03:t>=8?.07:.29}"`)
    +oval(126,100,109,117,g.glow('key',light,t===4?.95:t>=8?.32:.54))
    +path('M111 7H141L214 189H41Z',cone)+oval(126,108,79,96,halo,`opacity="${t>=8?.34:.63}"`)
    +(print?rect(0,0,252,225,dots,'opacity=".32"'):'')
    +ghost
    +oval(133,113,76,97,shadow,'opacity=".72"')+oval(133,184,110,60,shadow,'opacity=".82"')
    +oval(126,top+24*scale,46*scale,39*scale,rim)
    +both(oval(126-28*scale,bottom-36*scale,27*scale,17*scale,rim,'opacity=".68"'))
    +`<g opacity="${t>=8 ? .34 : .37}">${archetypeArt(t,p,g)}</g>`;
  }

  function velvetFade(g,signed){
   // The signed jersey stops at 187. Hide its hem before rolling off to the
   // darker autograph bed at 208. Unsigned jerseys run down to the nameplate.
   const {ink}=g,deep=shade(ink,-.46);
   const fade=g.add('fade',`<linearGradient id="ID" gradientUnits="userSpaceOnUse" x1="0" y1="168" x2="0" y2="${signed?208:222}">
    <stop stop-color="${ink}" stop-opacity="0"/>
    <stop offset="${signed ? .14 : .69}" stop-color="${ink}" stop-opacity=".08"/>
    <stop offset="${signed ? .28 : .86}" stop-color="${ink}" stop-opacity=".4"/>
    <stop offset="${signed ? .39 : .95}" stop-color="${ink}" stop-opacity=".84"/>
    ${signed?`<stop offset=".475" stop-color="${ink}"/>`:''}
    <stop offset="1" stop-color="${signed?deep:ink}"/></linearGradient>`);
   return rect(0,168,252,57,fade);
  }

  // Single-line capitals, in a 24 x 22 pen space. The joins and terminal strokes
  // are generated separately so that even matching initials have different hands.
  const capitals={
   A:'M-2 21Q4 24 19 0Q9 30 25 15M1 14Q8 11 22 11',
   B:'M4 4Q10 -2 6 11L2 22M1 6C22 -7 31 4 9 11C34 7 14 27 4 20',
   C:'M17 8C33 -10 2 3 2 16Q2 29 25 13',
   D:'M4 20L10 2M0 6C21 -11 35 13 11 20Q-4 24 3 16',
   E:'M17 6C28 -4 3 0 6 9Q7 12 14 9C-2 9 -6 32 24 14',
   F:'M1 7Q4 0 27 1M15 3L4 22M2 13L19 9',
   G:'M18 7C29 -10 2 3 2 15S18 14 20 10C11 39 -1 25 24 15',
   H:'M0 9Q15 -9 9 5L1 22M-1 16L23 9M25 1Q5 34 26 14',
   I:'M1 7Q14 -2 23 1M16 2L6 20M0 22Q6 18 21 16',
   J:'M4 6L24 0M18 2C16 29 -12 33 1 18Q8 13 23 12',
   K:'M1 8Q15 -9 10 4L2 22M25 0L7 13Q18 12 24 22',
   L:'M0 21C13 14 25 -5 14 1S0 20 9 20Q19 20 26 15',
   M:'M-2 21Q18 -16 9 13L7 18Q26 -12 17 11T28 13',
   N:'M-1 22C17 -17 8 9 14 21Q22 -5 27 1',
   O:'M15 6C-1 3 -4 29 13 20S26 -8 9 5Q1 14 26 12',
   P:'M1 22L12 1M1 7C19 -7 35 6 13 12Q3 15 7 10',
   Q:'M15 6C-1 3 -4 29 13 20S26 -8 9 5M8 16L25 23',
   R:'M1 22L11 1M0 7C23 -10 31 8 8 12Q16 14 26 22',
   S:'M17 6C31 -8 -5 4 9 10C35 19 -6 27 2 16',
   T:'M-2 8C5 -2 12 6 27 0M18 1Q14 2 4 22',
   U:'M0 8Q15 -8 7 7C-7 38 20 14 23 1Q12 29 27 13',
   V:'M-2 8Q8 -8 5 9T9 20L26 0',
   W:'M1 3Q7 -6 5 11T16 5Q11 36 29 0',
   X:'M2 4Q8 -4 14 12T25 17M0 22L26 0',
   Y:'M1 5Q7 -5 6 9T22 1C10 39 -9 24 25 13',
   Z:'M1 6Q12 2 24 2L1 21Q13 15 25 18M5 13L19 10'
  };
  function signatureArt(t,p,g){
   if(t<5)return '';
   const rng=artRng(teamHash(p.name));
   const words=p.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().match(/[A-Z]+/g)||['G','A'];
   if(words.length>2&&/^(JR|SR|II|III|IV)$/.test(words[words.length-1]))words.pop();
   const first=words[0][0],last=words.length>1?words[words.length-1][0]:words[0].slice(-1);
   const metallic=t===8?g.stock:g.grad('nib',t===5?['#93bcde','#f4fbff','#cceaff','#fff','#aac7ed']
    :t===6?[p.colors.glow,'#fff',p.colors.light,'#ffe798',p.colors.glow]
    :['#e3a238','#ffe68a','#fffbe1','#ffc243','#ffe68a'],g.h);
   const nib=(d,w)=>path(d,'none','#03040a',w+1.65,'opacity=".78" transform="translate(0 .85)"')
    +path(d,'none',metallic,w);
   function joins(x,y,n){
    let d=`M${x} ${y}`;
    for(let i=0;i<n;i++){
     const h=4+Math.round(rng()*9);
     const stroke=Math.floor(rng()*4);
     if(stroke===0)d+=`c7 -${h} 0 5 7 -1`;
     if(stroke===1)d+=`q6 -${h} 3 -1q-2 3 4 0`;
     if(stroke===2)d+=`c6 -4 -3 11 2 2l5 -3`;
     if(stroke===3)d+=`c8 -${h} -5 -${h} 1 0q1 2 6 -1`;
    }
    return d;
   }
   const tilt=Math.round(rng()*9);
   const hand=group(`translate(5 3) skewX(-${tilt})`,nib(capitals[first],2.05))
    +nib(joins(24,21,3),1.36)
    +group(`translate(45 1) skewX(-${9-tilt})`,nib(capitals[last],2))
    +nib(joins(64,19,4)+'q6 -4 13 -6',1.35)
    +nib(`M11 28C36 ${19+Math.floor(6*rng())} 70 27 109 18Q80 25 43 27`,1.14)
    +group('translate(108 0) skewX(-17)',letters(11,15,'#'+p.look.num,11,t===8?g.stock:g.lit,18));
   return `<g class="tc-autograph" stroke-linecap="round" stroke-linejoin="round">
    ${path('M89 202L96 189H213L228 202 214 217H89Z',g.enamel,'none',0,'opacity=".92"')}
    ${group('translate(91 189) scale(1 .92)',hand)}</g>`;
  }

  function jerseyPatchArt(t,p,g){
   if(t!==6&&t!==9)return '';
   const {primary,trim,dark}=p.colors,edge=t===9?g.gold:g.silver;
   const mesh=g.pattern('mesh',3.4,3.4,
    path('M0 1H3.4M0 2.7H3.4M1 0V3.4M2.7 0V3.4','none','#fff',.33,'opacity=".48"')
    +[.85,2.55].map(n=>oval(n,n,.57,.78,'#050817','opacity=".84" stroke="#ffffff80" stroke-width=".24"')).join(''),'rotate(17)');
   const window='M4.5 7.5L7.5 4.5H38.5L41.5 7.5V32.5L38.5 35.5H7.5L4.5 32.5Z';
   const cut=g.clip('swatch',window);
   // Separate white trim from the cream twill with the primary stripe.
   const whiteTrim=portraitLight(trim)>.8,cream='#f7f4eb';
   const seams='M0 34L40 2M5 40L45 8';
   const cloth=rect(4,4,38,32,whiteTrim?cream:primary)
    +path('M0 34L40 2H45V40H0Z',whiteTrim?primary:cream)
    +path('M5 40L45 8V40Z',trim)
    +rect(4,4,38,32,mesh,'opacity=".34"')
    +path(seams,'none',dark,1.8,'opacity=".8"')
    +path(seams,'none','#fff',1.15,'stroke-dasharray="1.3 .65"')
    +(t===9?path('M12.5 40L45 14','none','#542b06',5)
      +path('M12.5 40L45 14','none',g.grad('ribbon',GOLD,g.h),4)
      +path('M12.5 39L45 13','none','#fff1a5',.8,'stroke-dasharray="1.5 .55"'):'')
    +path('M4.5 36V4.5H42V7.5H7.5V36Z','#06091c','none',0,'opacity=".26"')
    +path('M5 33V5H40','none','#020415',1.8,'opacity=".45"');
   return `<g class="tc-relic" transform="translate(188 142)">
    ${rect(-1,0,48,42,'#07050d','rx="6" opacity=".69"')}
    ${rect(0,0,46,40,dark,`rx="5" stroke="${edge}" stroke-width="2.5"`)}
    ${rect(2.6,2.6,40.8,34.8,'none',`rx="3" stroke="${t===9?'#ffdf70':'#fff'}" stroke-dasharray="2 1.2" stroke-width="1.2"`)}
    ${path(window,'#08060d',edge,1.6)}<g clip-path="${cut}">${cloth}</g>
    ${path('M6 30V9L9 6H37M9 34H37L40 31','none',t===9?g.gold:'#fff',.8,'stroke-dasharray="1.3 1"')}
    ${star(43,2,4)}</g>`;
  }

  function cardFace(t,p){
   const team=p.colors,g=paints(p.prefix+'front-',t,team),bg=surface(t,g),frame=frameArt(t,g);
   const st=HAIRS[Math.max(0,p.look.hair|0)%HAIRS.length];
   // Fit the actual hairline and anchor the jersey hem above the signed area.
   const signed=t>=5,bottom=signed?187:222,top=[25,18,16,16,26,24,20,36,18,35][t];
   const scale=Math.min(1.8,(bottom-top)/(140-(HAIR_TOP[st]||0)));
   const portrait=drawPortrait(p.look,p.age,120,false,[0,0,120,140],{frame:p.frame})
    .replace(/\bav\d+-/g,p.prefix+'portrait-');
   const hero=studioArt(t,p,g,top,bottom,scale)
    +group(`translate(126 ${bottom}) scale(${scale}) translate(-60 -140)`,portrait)
    +velvetFade(g,signed);
   const glass=g.clip('window',apertureOf(t));
   const details=headerArt(t,p,g)+jerseyPatchArt(t,p,g)+signatureArt(t,p,g)+serial(t,g,p.serial)+nameplate(t,p,g);
   const ice=t===5||t===7;
   const flares=ice?[[29,70,9],[81,28,7],[209,93,13],[226,177,10],[44,163,12],[13,285,6],[177,328,7]].map(([x,y,s],i)=>star(x,y,s,t===5?'#eeffff':'#fff7c3',true,i*.61)).join(''):'';
   const seconds=[0,6.5,5.8,5.5,5.2,4.8,4.6,4.5,11,7][t];
   const flash=portraitLight(team.trim)<.22?team.light:team.trim;
   const light=t===2?'#ff4559aa 25%, #fff 36%, #5187ffbb 46%':fullMatch(t)?team.glow+'99 25%, '+flash+' 42%':g.lit+'b3 42%';
   const beam=t&&!ice&&t!==8?`<i class="tc-beam" style="--tc-sec:${seconds}s;--tc-light:${light};animation-delay:-${(t*.73).toFixed(2)}s"></i>`:'';
   const dust=t===9?[[14,25],[76,21],[19,40],[86,48],[67,14],[33,34]].map(([x,y],i)=>`<i class="tc-mote" style="left:${x}%;top:${y}%;animation-delay:-${i*1.23}s"></i>`).join(''):'';
   return `<div class="tc-plate tc-stock-${t}">${t===8?'<div class="tc-cosmos"></div>':''}
   <svg class="tc-deck" viewBox="0 0 252 364" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
   <defs>${g.defs.join('')}</defs>${bg}<g clip-path="${glass}">${hero}</g>${frame}${details}${flares}</svg>
   <div class="tc-effects">${beam}${dust}</div></div>`;
  }

  // Code 128 C. Start C, the four digit pairs in 00000001, checksum 6, stop.
  function certificate(){
   const codes=['211232','212222','212222','212222','222122','122213','2331112'];
   let x=0,bars='';
   for(const code of codes)for(const [i,w] of [...code].entries()){
    if(i%2===0)bars+=rect(x,0,+w,6,'#f5df9e');
    x+=+w;
   }
   return group('translate(66 43) scale(1.38 1)',bars);
  }
  function goatSeal(fill){
   const half=`<path d="M30 18 22 14Q10 10 7 4Q4 17 17 24L9 24Q-2 14 5 0Q10 6 23 9L29 12Z"/>
       <path d="M26 20Q12 17 10 11L20 16Z M31 22L26 25 20 23 26 29 29 44 22 38 16 28 9 28 4 25 11 34 17 34 22 43 29 48 29 53 24 50 32 64V55L30 52 32 50V46L29 32 32 27Z"/>
       <path d="M22 31 26 33 27 36 23 34Z" fill="#fff7e9"/>`;
   return `<g fill="${fill}">${half+group('translate(64) scale(-1 1)',half)}</g>`;
  }
  function slabShell(p,rear=false){
   const g=paints(p.prefix+(rear?'case-back-':'case-front-')),{grad,gold,brush,v,h}=g;
   const glass=grad('glass',['#fcffffbb','#bde5ff42','#e3f6ff80','#798fa327','#d0efff81','#aabbc077'],h);
   const wall=grad('wall',['#ffffffee','#8bafc05e','#e7f4ffa3','#445462cd','#697987a6','#f1fcffea']);
   const plate=grad('label',['#050506','#242427','#111112','#040405'],v);
   const seam=path('M1.6 417V12Q1.6 1.6 12 1.6H255Q263 2 264 9 M4 413V14Q4 4 15 4H245','none','#f8ffff',1.15,'opacity=".8"')
    +path('M6 419V63H260V420L255 423H11Z','none','#11232ebb',2);
   const holo=grad('auth-prism',HOLO);
   const grip=path('M4 70V408M262 70V408','none','#efffff',4,'opacity=".78" stroke-dasharray=".86 2.94"')
    +path('M8 67V412M258 67V412','none',wall,3.5)
    +[72,210,390].map(y=>path(`M6 ${y}h6v16l-6 4Z M260 ${y}h-6v16l6 4Z`,glass,'#e5fbffab',.72)).join('')
    +path('M15 422H251M20 60H246','none','#f3ffff',.85,'stroke-dasharray="2 2" opacity=".68"');
   const weld=[[6,6],[260,6],[6,422],[260,422]].map(([x,y])=>
    circle(x,y,4.1,wall,'stroke="#effaff" stroke-width=".65"')
     +circle(x,y,3,'none','stroke="white" stroke-width=".9" stroke-dasharray=".65 .7"')
     +circle(x,y,1.9,'#4a5057')+circle(x-.55,y-.55,.93,'#f8feff')).join('');
   const seal=circle(30,30.5,17.7,'#090909',`stroke="${holo}" stroke-width="1.8"`)
    +circle(30,30.5,15.6,'none',`stroke="${holo}" stroke-width="1.3" stroke-dasharray=".9 1.2"`)
    +group('translate(21.8 21.8) scale(.257)',goatSeal(holo))
    +letters(30,42,'AUTH',5.2,holo,14,'letter-spacing=".9"')
    +letters(30,21,'BUILD A GOAT',4.2,holo,20);
   const frontLabel=rect(8,6,250,49,plate,'rx="2"')+rect(8,6,250,49,brush,'opacity=".4"')
    +path('M9 7H257V54H9ZM11 9H255V52H11Z','none',gold,1)+seal
    +letters(124,19,'GOAT 10 GEM MINT · BLACK LABEL',8.8,holo,138,'letter-spacing=".8"')
    +display(124,32,p.name.toUpperCase()+' · #'+p.look.num,14,'#fff7dd',Math.min(139,(p.name.length+5)*6.6))
    +letters(124,40,'1 OF 1 · BLACK FINITE · CERT #00000001',7.3,'#fbd671',139,'letter-spacing=".85"')
    +certificate()
    +rect(201,10,52,41,'#060607',`stroke="${gold}" stroke-width="1"`)
    +letters(227,17,'GOAT',6.8,'#ffdb86',22,'letter-spacing="1.2"')
    +display(227,36.7,'10',21.5,'#ffdc71',27,'stroke="#ffeaab" stroke-width=".45"')
    +letters(227,43.5,'GEM MINT',6.7,'#ffe393',32,'letter-spacing=".8"')
    +letters(227,49.2,'10·10·10·10',5.3,'#f6d383',29);
   let label=frontLabel;
   if(rear){
    const seal=circle(34,30,18.2,holo,`stroke="${gold}" stroke-width="1.5"`)
     +circle(34,30,15,'#090811','stroke="#080808" stroke-width="1"')
     +circle(34,30,13.5,'none',`stroke="${holo}" stroke-dasharray="1 1.3"`)
     +group('translate(23 19) scale(.345)',goatSeal(holo));
    label=rect(8,6,250,49,plate,'rx="2"')+rect(8,6,250,49,brush,'opacity=".32"')
     +path('M9 7H257V54H9ZM11 9H255V52H11Z','none',gold,1)+seal
     +letters(121,20,'BUILD A GOAT · AUTHENTICATED',8.6,'#ffe79c',121,'letter-spacing=".5"')
     +display(121,34,'CERT #00000001',16,'#fff7cf',98)
     +letters(121,45,'AUTH VERIFIED · HOLO SEAL',8.2,holo,108,'letter-spacing=".55"')
     +rect(189,12,62,37,'#08080a',`stroke="${gold}" stroke-width=".9"`)
     +display(220,30,'GOAT 10',18,gold,48)
     +letters(220,41,'BLACK LABEL',8.5,'#ffdf89',47,'letter-spacing=".6"');
   }
   return `<svg class="tc-case" aria-label="GOAT 10 Gem Mint. Black Label, 1 of 1. Build a GOAT · Auth." viewBox="0 0 266 428">
   <defs>${g.defs.join('')}</defs>
   ${rect(1,1,264,426,glass,`rx="9" stroke="${wall}" stroke-width="2"`)}
   ${rect(5,4,256,419,'#19222d94',`rx="5" stroke="${wall}" stroke-width="2"`)}
   ${rect(9,63,248,357,'#030306',`rx="4" stroke="${wall}" stroke-width="3"`)}
   ${rect(10,66,246,352,'#05050a','rx="3" stroke="#0c0d13" stroke-width="2"')}
   ${path('M3 57H263L258 62H8Z',wall)}
   ${grip+seam+label+weld}
   </svg>`;
  }
  function crown(p){
   const {gold,grad,defs,h,v}=paints(p.prefix+'crown-');
   const plate=grad('rim',['#fffcbb','#d69620','#783109','#ffe379','#fbb42e'],v);
   const jewels=[['#398cff','#051f90','#bcf3ff'],['#ff244d','#760027','#fff1e3'],['#27f49e','#035543','#c8ffed']];
   const base='M7 10L20 19L22 5L32 18L40 1L48 18L58 5L60 19L73 10L66 32Q40 27 14 32Z';
   const spires=[[7,10,16],[22,5,26],[40,1,40],[58,5,54],[73,10,64]].map(([x,y,u],i)=>
    polygon(`${x},${y} ${u},26 ${u+5},22`,'#ffec93','#854009',.45)+polygon(`${x},${y} ${u},26 ${u-5},22`,'#a85509')
    +circle(x,y+1,i===2?1.95:1.6,plate,'stroke="#fff089" stroke-width=".6"')).join('');
   // A pair of ribbed horns sweeps out from behind the lower crown band.
   const hornGold=grad('horn-gold',['#ffef93','#ae6011','#ffe782','#ffba36','#8a410b','#ffdf71'],h);
   const hornShape='M17 22C2 21 -9 16 -15 3C-15 18 -3 29 17 32Z';
   const grooves='M-11 10Q-12 12 -12 14M-8 13Q-10 16 -9 18M-4 16Q-7 19 -6 21M0 18Q-3 21 -2 24M5 20Q1 24 3 27M10 21Q6 25 8 29M14 22Q11 26 12 30';
   const horn=path(hornShape,hornGold,'#100a09',1.6,'stroke-linejoin="round"')
    +path('M-14 7Q-9 22 16 26L16 31Q-9 26 -14 7Z','#732e05','none',0,'opacity=".64"')
    +path(grooves,'none','#693205',.92)
    +group('translate(.8 .1)',path(grooves,'none','#fff4a2',.65))
    +path('M-14.5 6C-8 18 3 21 16 23M-12 12Q-5 25 15 27','none','#fff5b1',.92)
    +path('M-14 9Q-8 26 15 31','none','#f8b040',.9);
   const band='M12 25Q40 19 68 25L66 34Q40 29 14 34Z';
   const gems=jewels.map(([bright,deep,flash],i)=>group(`translate(${22+i*18} ${i===1?21:23}) scale(${i===1?1.17:.84})`,
    polygon('-6,0 0,-6 6,0 0,6',deep,'#ffef84',1.55)+polygon('-5,0 0,-5 5,0 0,1',bright)
    +polygon('-5,0 0,-5 -1,0 0,4',flash)+polygon('0,1 5,0 0,5',deep)
    +polygon('-1,0 3,-2 2,2 0,4',bright,'none',0,.69)+circle(1,-2,.82,flash))).join('');
   return `<svg class="tc-crown" viewBox="-18 -1 116 39" aria-hidden="true"><defs>${defs.join('')}</defs>
   ${path(base,'#07080e','#07080e',2.2,'stroke-linejoin="round" transform="translate(0 1)"')+horn+group('translate(80 0) scale(-1 1)',horn)}
   ${path(base,gold,'#fff3ac',1)+spires}
   ${path(band,'#07080e','#07080e',2.8,'transform="translate(0 1.1)" stroke-linejoin="round"')+path(band,plate,'#612c04',1)}
   ${path('M13 26Q40 20 67 26M15 32Q40 27 65 32','none','#fffab2',1.1)
    +path('M15 29Q40 24 65 29','none','#fff3ab',1.8,'stroke-linecap="round" stroke-dasharray=".1 3.1"')
    +gems+star(38,17,3.1)+star(56,20,2.5)}
   </svg>`;
  }

  // Only a narrow foil border shows behind the ledger. Engrave it directly
  // so the reverse never needs a second crystal field, galaxy or ribbon mesh.
  function backStock(t,g){
   if(!t)return surface(t,g);
   const {stock,metal,ink,lit,team}=g;
   const border=t===6||t===9?g.gold:t===1||t===3?team.primary:metal;
   const tooling=g.pattern('engraving',12,12,
    path('M0 12L12 0M6 12L12 6M0 6L6 0','none',ink,.78)
    +path('M0 11L11 0M7 12L12 7','none',lit,.68));
   const corner=path('M2 36V2H36L28 7H13L7 13V28Z',border,ink,.78)
    +path('M3 25V3H25','none',lit,.8)+path('M4 11L11 4H4Z',metal);
   return field(stock)+field(tooling,'opacity=".42"')
    +rect(1,1,250,362,'none',`rx="3" stroke="${ink}" stroke-width="1.5"`)
    +rect(4.5,4.5,243,355,'none',`rx="3" stroke="${border}" stroke-width="1.8"`)
    +both(corner+group('translate(0 364) scale(1 -1)',corner));
  }

  // Text is set in card coordinates. Each column owns a fixed width on all devices.
  function cardBack(t,p){
   const team=p.colors,g=paints(p.prefix+'back-',t,team),r=p.record;
   const {ink,lit,gold,metal,stock,brush}=g;
   const matte=t===0,ice=t===5,light=matte||ice;
   const page=matte?'#eee2cb':ice?'#e3edf8':t===1?'#192637':t===7?'#241707':ink;
   const fg=matte?'#321f13':ice?'#0c1f33':'#fffaf1';
   const accent=matte?'#813024':ice?'#21496d':t===7||t===9?'#ffdb81':fullMatch(t)?shade(team.glow,.57):lit;
   const rule=matte?'#9f7043':ice?'#6c8398':t===7||t===9?'#e1ad43':fullMatch(t)?shade(team.primary,.35):g.tone;
   const line=(y,weight=.6)=>path(`M15 ${y}H237`,'none',rule,weight,'opacity=".75"');
   const text=letters;
   const left=(x,y,s,size,c,width,style='')=>text(x+width/2,y,s,size,c,width,style);
   const right=(x,y,s,size,c,width)=>text(x-width/2,y,s,size,c,width);
   const nameWidth=Math.min(152,p.name.length*9.2),tierName=t===9?'BLACK FINITE':p.tierName.toUpperCase();
   const stockArt=backStock(t,g);
   const stripe=t===2||t===8?g.grad('spectrum',palettes[t],g.h):null;
   const outside='M12 7H240L245 12V352L240 357H12L7 352V12Z';
   const keyline='M14 9H238L243 14V350L238 355H14L9 350V14Z';
   const wash=matte?'#e0bc7b':ice?'#acc6df':'#ffffff';
   const body=field(page)+stockArt+path(outside,page,matte?'#46240b':metal,1.5)
    +path(keyline,'none',rule,.74)
    +(t===1||t===5?rect(11,10,230,342,brush,'opacity=".14"'):'')
    +(t===3?times(9,i=>path(`M${85+i*11} 24C${365+i*11} 110 ${65+i*11} 143 ${128+i*11} 331`,'none',team.glow,3,'opacity=".055"')):'')
    +path('M9 25H243L235 32H17Z',team.primary)
    +path('M10 24H242L238 27H14Z',team.secondary)
    +display(126,224,'#'+p.look.num,135,fg,202,'opacity=".07"')
    +both(path('M4 94L10 86V123L4 131Z M4 234L10 242V272L4 264Z',metal,ink,.6))
    +(stripe?rect(10,25,232,2.8,stripe):'');
   const banner=path('M15 10H237L242 15V25H10V15Z',team.dark)
    +path('M15 10H237L242 15V25H10V15Z',stock,'none',0,'opacity=".18"')
    +path('M10 16L16 10H204L196 25H10Z',team.primary,'none',0,'opacity=".76"')
    +path('M10 15L15 10H203L195 25H10Z','#070713','none',0,'opacity=".29"')
    +path('M181 25L188 17 185 10H191L194 17 187 25Z M190 25L197 17 194 10H200L203 17 196 25Z',team.secondary)
    +left(17,21.5,p.team.toUpperCase(),11.4,'#ffffff',Math.min(166,p.team.length*6.45),'letter-spacing=".75"')
    +text(220,21.4,'TIER '+t,10.1,'#fff',30,'letter-spacing=".55"');
   const info=`${p.pos} · ${heightOf(p)} · ${p.frame}`;
   const draft=`${r.draft} · ${r.era}`;
   const header=banner+display(16+nameWidth/2,49,p.name.toUpperCase(),23.5,fg,nameWidth,'letter-spacing=".25"')
    +path('M178 32H232L237 37V46L233 50H178L174 46V36Z',matte?'#61341e':t===7?'#8b0c15':ink,matte?'#ab7f54':metal,1.35)
    +text(205.5,45.1,p.serial,12.8,t===7?'#ffe59e':'#fff',Math.min(47,p.serial.length*7.1),'letter-spacing=".35"')
    +left(16,61.5,info,11.6,fg,Math.min(110,info.length*5.3))
    +right(236,61.5,p.archName,11.6,fg,Math.min(103,p.archName.length*5.15))
    +left(16,74,draft,10.7,accent,Math.min(104,draft.length*4.68))
    +right(236,74,tierName,10.5,accent,Math.min(106,tierName.length*5.2));
   const statNames=['YRS','GP','PPG','RPG','APG','PEAK','TIER'];
   const ledger=rect(13,79,226,30,wash,'opacity=".12"')+line(79,1)
    +statNames.map((s,i)=>{
     const x=30+i*32,val=r.career[i],mythicPeak=i===5&&p.ovr>=100;
     return text(x,90,s,10.5,accent,s.length*5.6,'letter-spacing=".4"')
      +text(x,105,val,14.3,mythicPeak?(light?'#8f4200':'#fff1a8'):fg,Math.min(29,String(val).length*5.95))
      +(i?path(`M${x-16} 82V106`,'none',rule,.56,'opacity=".65"'):'');
    }).join('')
    +rect(13,109,226,16,matte?'#542c19':ice?'#213954':shade(page,-.38))
    +left(17,120.5,'LEGACY',10.6,light?'#fff4d2':accent,41,'letter-spacing=".35"')
    +right(235,120.5,r.legacy,11.5,'#fff',Math.min(171,r.legacy.length*4.8))+line(125);
   const barBase=g.grad('base-rating',light?['#7a93a7','#193348','#284761']:['#c4daee','#667f9c','#3e516d'],g.v);
   const boost=t===8?stock:fullMatch(t)?team.glow:t===4?'#f6b2ff':t===5?'#94f9ff':'#ffdc70';
   const over99=p.core.some(s=>typeof s.ranked==='number'&&s.ranked>99);
   const maxScale=over99?104:99;
   const core=left(16,138,'CORE SKILLS',10.6,accent,63,'letter-spacing=".7"')
    +text(116,138,over99?'0 — 104':'0 — 99',9,accent,33)
    +text(161,138,'BASE',9,accent,19)+text(184,138,'GAIN',9,accent,18)
    +text(218,138,'RANKED',9.6,accent,34)+line(141)
    +p.core.map(({label,base,gain,ranked},i)=>{
     const y=153+14.4*i,mythic=typeof ranked==='number'&&ranked>=100,max=ranked===99;
     // Anchor the illuminated tip at the ranked value on the 0..99 (or 0..104) track.
     const x=86,unit=62/maxScale,barEnd=gain==null?0:Math.min(62,ranked*unit);
     const tipW=gain?Math.min(barEnd,4.5+(gain-1)*unit):0;
     const baseW=Math.max(0,barEnd-tipW);
     const tipFill=mythic?gold:boost;
     const meter=rect(x-1,y-7.8,64,7,'#07101d',`rx="1.6" stroke="${mythic?'#ffd86b':rule}" stroke-width="${mythic?.7:.5}"`)
      +(baseW?rect(x,y-6.75,baseW,4.9,barBase):'')
      +path(`M${x+15.5} ${y-7}v5m15.5 -5v5m15.5 -5v5`,'none','#081526',.57,'opacity=".55"')
      +(gain?rect(x+baseW-1,y-8,tipW+2,7.5,tipFill,'rx="2" opacity=".32"')
       +rect(x+baseW,y-7,tipW,5.5,tipFill)
       +rect(x+baseW,y-6.7,tipW,1,'#fff','opacity=".68"')
       +rect(x+baseW+tipW-1,y-7.3,1,6,'#fff'):'');
     const chip=light?(ice?'#17436a':'#ceaf84'):boost;
     return `<g class="tc-back-skill">${i%2===0?rect(14,y-10.9,224,14.4,wash,'opacity=".08"'):''}
      ${left(17,y,label,11.9,fg,Math.min(65,label.length*5.1))}
      ${meter}${text(161,y,base,12,fg,13)}
      ${rect(174,y-10.2,20,12.3,chip,'rx="2"')}
      ${text(184,y,gain==null?'--':'+'+gain,11.5,ice?'#fff':'#150e0a',12)}
      ${path(`M196 ${y-4}h6l-2.5 -2.5m2.5 2.5l-2.5 2.5`,'none',accent,1)}
      ${mythic?rect(203,y-10.8,35,13,'#3b2203','rx="2" stroke="#ffe175" stroke-width=".85"')
       +text(217,y,ranked,12.8,'#fff6bf',20)+star(233,y-4.5,3.2,'#ffe485')
       :(max?rect(204,y-10.8,34,13,'#301d04','rx="2" stroke="#ffc84d" stroke-width=".65"'):'')
        +text(212,y,ranked,13,max?'#ffe88c':fg,13)
        +(max?text(228,y-.7,'MAX',8.8,'#ffe88c',15):'')}</g>`;
    }).join('');
   const plaque=(x,y,w)=>rect(x,y,w,13.3,light?'#ffffff60':'#ffffff0e',`stroke="${rule}" stroke-width=".6" rx="2"`)
    +path(`M${x+3} ${y+.8}h${w-6}`,'none',fg,.5,'opacity=".26"');
   const badges=line(244)+left(16,255.8,'PEAK BADGES',10.6,accent,65,'letter-spacing=".65"')
    +path('M87 252H236','none',rule,.62,'opacity=".55"')
    +p.badges.map((badge,i)=>{
     const x=15+113*(i%2),y=259+15.3*Math.floor(i/2);
     return plaque(x,y,109)
      +group(`translate(${x+4} ${y+3.1}) scale(.68)`,awardIcon('AS',accent))
      +text(x+60,y+10.5,badge,11.1,fg,Math.min(90,badge.length*4.88));
    }).join('')
    +plaque(15,290,222)+left(18,300,'TRAITS',10.3,accent,32,'letter-spacing=".5"')
    +right(234,300,r.traits,11.3,fg,Math.min(179,r.traits.length*5));
   const gate=p.gate,won=!gate||p.rankedWins>=gate;
   const gateText=gate?`${p.rankedWins}/${gate} WINS${won?' · UNLOCKED':''}`:'OPEN TIER';
   const holo=g.grad('auth',HOLO);
   const seal=circle(225,342,12.5,holo,`stroke="${ink}" stroke-width=".8"`)
    +circle(225,342,11,ink,`stroke="${holo}" stroke-width="1.5" stroke-dasharray=".7 1.4"`)
    +group('translate(219 333) scale(.19)',goatSeal(holo))
    +text(225,349.4,'AUTH',5.6,holo,13,'letter-spacing=".6"')+star(234,334,3.4);
   const tracker=line(305)+left(16,319,'RANKED S5',11.1,accent,49)
    +left(72,319,r.ranked,12.3,fg,Math.min(50,r.ranked.length*6.5))
    +right(235,319,gateText,11,accent,Math.min(100,gateText.length*5.6))
    +rect(16,324,220,4.6,'#0c111b',`rx="1" stroke="${rule}" stroke-width=".6"`)
    +rect(16,324,220*(gate?Math.min(1,p.rankedWins/gate):1),4.6,matte?team.primary:t===9?gold:stock,'rx="1"')
    +path('M17 325H234','none','#fff',.75,'opacity=".45"')
    +path('M10 335H242V349L237 354H15L10 349Z',matte?'#4c2f1a':ice?'#182e46':shade(page,-.45))
    +rect(11,333.8,230,2.4,stripe||team.primary)
    +text(112,348.2,p.isGoat?'BUILD A GOAT · GOAT COLLECTOR SERIES':'BUILD A GOAT · HOF COLLECTOR SERIES',10.3,light?'#fff4d8':lit,176,'letter-spacing=".65"')+seal;
   return `<div class="tc-plate tc-back-plate"><svg class="tc-deck" viewBox="0 0 252 364" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
   <defs>${g.defs.join('')}</defs>${body+header+ledger+core+badges+tracker}</svg></div>`;
  }

  // The scout can contain snapshots that never appear in the player's Vault.
  const registry=new Map();
  function remember(key,record){
   registry.delete(key);
   registry.set(key,record);
   if(registry.size>250)registry.delete(registry.keys().next().value);
  }
  const lookup=cardId=>registry.get(String(cardId));
  function forgetOwned(cardId){
   for(const [key,rec] of registry){
    if(!rec.readOnly&&rec.card.id===cardId)registry.delete(key);
   }
  }
  function inspect(cardId,oppIdx,readOnly=false){
   let rec=lookup(cardId);
   if(oppIdx===undefined)oppIdx=rec?.oppIdx??null;
   // The ranked action returns false for snapshots outside its squad lists.
   if(typeof openCardLightbox==='function'&&openCardLightbox(cardId,oppIdx)!==false)return;
   // A scout snapshot can share its ID with another copy on the same screen.
   if(rec&&rec.oppIdx!==oppIdx){
    for(const entry of registry.values()){
     if(entry.oppIdx===oppIdx&&String(entry.card.id)===String(cardId))rec=entry;
    }
   }
   const card=rec?.card||(typeof rankCardList==='function'?rankCardList().find(c=>c&&c.id===cardId):null);
   if(card&&typeof openCardLightboxModal==='function'){
    return openCardLightboxModal(card,{readOnly:readOnly||!!rec?.readOnly,oppIdx});
   }
  }

  function editionTag(card,showLegacyTag){
   if(card.diff==='goat'&&!card.legacyHof)return '<span class="tc-ed-goat" title="GOAT Edition · Ranked Eligible">GOAT</span>';
   if(card.legacyHof||(card.diff&&card.diff!=='goat')||showLegacyTag){
    return '<span class="tc-ed-legacy" title="Legacy HOF · Exhibition &amp; Vault">LEGACY HOF</span>';
   }
   return '';
  }
  function stylePill(cls,compact){
   if(!cls?.style)return '';
   const style=typeof RANKED_STYLES!=='undefined'&&RANKED_STYLES[cls.style];
   const name=(compact&&style?.short)||style?.name||cls.styleName;
   return name?`<span class="tc-style-pill" data-style="${escapeHTML(cls.style)}">${escapeHTML(name)}</span>`:'';
  }
  function metadata(card,opts){
   if(opts.inLightbox)return '';
   const cls=typeof classifyPlayerStyle==='function'?classifyPlayerStyle(card):null;
   const tags=editionTag(card,opts.showLegacyTag)+stylePill(cls,opts.compact);
   return tags?`<div class="tc-meta-bar">${tags}</div>`:'';
  }

  function installCardStyles(){
   if(typeof document==='undefined'||!document.head||document.getElementById('tc-v2-styles'))return;
   const style=document.createElement('style');
   style.id='tc-v2-styles';
   style.textContent=`
.tc-meta-bar,.tc-footer-acts{display:flex;align-items:center;gap:5px}
.tc-meta-bar{flex-wrap:wrap;justify-content:space-between;padding-bottom:7px}
.tc-ed-goat,.tc-ed-legacy,.tc-style-pill{display:inline-flex;align-items:center;max-width:100%;font:700 13px/1.1 var(--fc,system-ui);padding:4px 8px;border-radius:5px;letter-spacing:.06em}
.tc-ed-goat{color:#271906;background:linear-gradient(120deg,#e9ab45,#ffedaa 57%,#ffbe55);box-shadow:inset 0 1px #fff7}
.tc-ed-legacy{background:#2a2a34;color:#e0d9ec;border:1px solid #bdaed644}
.tc-style-pill{background:#171f29;color:#b5ddff;border:1px solid #91cbff42;border-radius:20px;letter-spacing:.02em}
.tc-compact .tc-meta-bar{justify-content:center;gap:4px}
.tc-compact .tc-meta-bar span{font-size:11px;padding:3px 5px}
.tc-footer-acts{flex:none}
.tc-inspect-btn{display:grid;place-items:center;width:40px;height:36px;min-height:0;padding:0;border:1px solid #f8e0b64d;border-radius:7px;color:#f6e8d2;background:#211e22;box-shadow:inset 0 1px #fff1}
.tc-inspect-btn:hover{color:var(--tc-tone);border-color:currentColor}
.tc-inspect-btn:focus-visible{outline:2px solid var(--tc-tone);outline-offset:3px}
.tc-compact .tc-inspect-btn{width:32px;height:32px}
.tc-compact .tc-footer{flex-direction:column;justify-content:flex-end;text-align:center}
.tc-compact .tc-finish{display:flex;align-items:center;justify-content:center;min-height:2.1em;text-wrap:balance}
.tc-compact .tc-footer-acts{width:100%}
.tc-compact .tc-footer-acts button{flex:1}`;
   document.head.appendChild(style);
  }
  installCardStyles();

  function render(card,opts){
   card=card||{};
   opts=opts||{};
   // Ranked and the lightbox address supplied wrapper IDs directly. All
   // renderer-owned IDs, including an automatic wrapper, belong to this instance.
   const prefix=`tc${++inst}-`,id=String(opts.id||prefix+'card');
   const cardId=String(card.id||id);
   // Older Matchup Scout callers identify opponents only by their wrapper ID.
   const scout=/^rk-opp-card-(\d+)$/.exec(id);
   const oppIdx=opts.oppIdx??(scout?Number(scout[1]):null),readOnly=!!(opts.readOnly??scout);
   const record={card,readOnly,oppIdx};
   remember(cardId,record);
   remember(id,record);
   const t=clamp(card.parallel|0,0,9),slab=t===9,p=playerData(card,t,prefix);
   const flipped=!!opts.flipped,canFlip=opts.flippable!==false;
   // onSelect is supplied by the calling UI. Encode snapshot IDs as JS strings, then HTML.
   const select=typeof opts.onSelect==='string'?opts.onSelect.trim():'';
   const action=select||(canFlip?'flipTradingCard(this)':'');
   const tap=select?' data-tc-tap="select"':canFlip?'':' data-tc-tap="none"';
   const title=`${p.name}, ${p.team}, ${p.tierName}, ${p.serial}`;
   const label=escapeHTML((select?'Select ':canFlip?'Flip ':'')+title);
   const frontInfo=[p.pos,'#'+p.look.num,`${p.ovr} peak OVR`,...p.line,...p.honors,
    ...(t>=5?['On-card autograph']:[]),...(t===6||slab?['Jersey patch']:[])].join(', ');
   const backInfo=[p.archName,p.record.legacy,...p.core.map(s=>`${s.label} ${s.base} to ${s.ranked}`),
    ...p.badges,p.record.traits,p.record.ranked].join(', ');
   const keys=action?`role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)this.click()}"`:'role="img"';
   const pressed=canFlip&&!select?` aria-pressed="${flipped}"`:'';
   const header=opts.slotLabel||opts.badgeText?`<div class="tc-slot-bar">
    ${opts.slotLabel?`<span class="tc-slot">${escapeHTML(opts.slotLabel)}</span>`:''}
    ${opts.badgeText?`<span class="tc-badge">${escapeHTML(opts.badgeText)}</span>`:''}
   </div>`:'';
   const meta=metadata(card,opts);
   const inspectBtn=!opts.inLightbox&&opts.showInspectBtn!==false?`<button type="button" class="tc-inspect-btn" data-tc-inspect="1"
    aria-label="Inspect ${escapeHTML(p.name)} full screen" onclick="event.stopPropagation();CARD_RENDER.inspect(${escapeHTML(JSON.stringify(cardId))}${oppIdx!=null?','+oppIdx:''})">
    <svg class="tc-inspect-ico" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="6.7" cy="6.7" r="5"/><path d="m10.4 10.4 4 4"/></svg></button>`:'';
   const flipBtn=!opts.inLightbox&&canFlip&&opts.showFlipBtn!==false?`<button type="button" class="tc-flip-btn" aria-label="Flip ${escapeHTML(p.name)}" aria-pressed="${flipped}"
     aria-controls="${prefix}stage" onclick="event.stopPropagation();flipTradingCard(${escapeHTML(JSON.stringify(id))})"><svg class="tc-flip-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10a8 8 0 1 0-.7 6M20 4v6h-6"/></svg></button>`:'';
   const footer=opts.inLightbox?'':`<div class="tc-footer">
    <span class="tc-finish">${escapeHTML(slab?'Black Finite':p.tierName)}</span>
    <div class="tc-footer-acts">${inspectBtn}${flipBtn}</div>
   </div>`;
   return `<div id="${escapeHTML(id)}" class="tc-card${slab?' tc-slab':''}${opts.compact?' tc-compact':''}${flipped?' is-flipped':''}" data-tier="${t}"
    data-card-id='${escapeHTML(cardId)}' data-card-readonly="${readOnly?'1':'0'}"${oppIdx!=null?` data-opp-idx="${escapeHTML(oppIdx)}"`:''}
    style="--tc-tone:${fullMatch(t)?p.colors.glow:tones[t]}"${tap}${action?` onclick="${escapeHTML(action)}"`:''}>
    ${header&&meta?`<div class="tc-head">${header}${meta}</div>`:header||meta}
    <div class="tc-stage${flipped?' is-flipped':''}" id="${prefix}stage" ${keys}${pressed}
     aria-label="${label}" aria-describedby="${prefix}${flipped?'back':'front'}">
     <div class="tc-flipper">
      <div class="tc-front" id="${prefix}front" role="img" aria-label="${escapeHTML(frontInfo)}" aria-hidden="${flipped}">${slab?slabShell(p):''}${cardFace(t,p)}${slab?crown(p):''}</div>
      <div class="tc-back" id="${prefix}back" role="img" aria-label="${escapeHTML(backInfo)}" aria-hidden="${!flipped}">${slab?slabShell(p,true):''}${cardBack(t,p)}</div>
     </div>
    </div>
    ${footer}
   </div>`;
  }

  function flip(elOrId){
   const el=typeof elOrId==='string'?(typeof document==='undefined'?null:document.getElementById(elOrId)):elOrId;
   const stage=el?.classList?.contains('tc-stage')?el:
    el?.querySelector?.('.tc-stage')||el?.closest?.('.tc-card')?.querySelector('.tc-stage');
   if(!stage)return false;
   const flipped=stage.classList.toggle('is-flipped');
   const front=stage.querySelector('.tc-front'),back=stage.querySelector('.tc-back');
   front?.setAttribute('aria-hidden',String(flipped));
   back?.setAttribute('aria-hidden',String(!flipped));
   const visible=flipped?back:front;
   if(visible?.id)stage.setAttribute('aria-describedby',visible.id);
   if(stage.hasAttribute('aria-pressed'))stage.setAttribute('aria-pressed',String(flipped));
   // Ranked's group control reads the public wrapper ID to decide which way to turn.
   const card=stage.closest('.tc-card')||stage;
   if(card!==stage)card.classList.toggle('is-flipped',flipped);
   for(const btn of card.querySelectorAll('.tc-flip-btn'))btn.setAttribute('aria-pressed',String(flipped));
   if(typeof CustomEvent==='function')card.dispatchEvent?.(new CustomEvent('tc-flip',{detail:flipped}));
   try{if(typeof sndFx==='function')sndFx('tap');}catch{}
   return flipped;
  }

  return {palette,render,flip,lookup,inspect,forgetOwned,editionTag,stylePill,parallelInfo};
})();

function teamPaletteOf(teamName){return CARD_RENDER.palette(teamName);}
function renderTradingCard(card,opts){return CARD_RENDER.render(card,opts);}
function flipTradingCard(elOrId){return CARD_RENDER.flip(elOrId);}

function initCardGestures(rootEl){
 if(!rootEl||typeof FoilRenderer==='undefined'||!FoilRenderer?.attachCardGestures)return;
 if(typeof syncCardLightbox==='function'&&rootEl.querySelector?.('#clb-hero-card'))syncCardLightbox();
 return FoilRenderer.attachCardGestures(rootEl,{
  doubleTapMs:260,moveTolPx:12,
  onFlip:cardEl=>{
   // Gesture capture consumes the native click, including custom selection actions.
   if(cardEl.dataset.tcTap==='select')return cardEl.click();
   if(cardEl.dataset.tcTap!=='none')return flipTradingCard(cardEl);
  },
  onInspect:cardEl=>{
   if(cardEl.id==='clb-hero-card')return;
   const cid=cardEl.dataset.cardId||cardEl.id;
   const oppIdx=cardEl.dataset.oppIdx!=null?parseInt(cardEl.dataset.oppIdx,10):null;
   CARD_RENDER.inspect(cid,oppIdx,cardEl.dataset.cardReadonly==='1');
  }
 });
}
