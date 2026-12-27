// Ranked Starting 5 · two-sided HOF trading cards. All coordinates are in card units.
const CARD_RENDER = (() => {
  let inst=0;
  const fullMatch=t=>t===3||t===6;
  const NAMES=['Base Hardwood','Silver Chrome','Hyper Wave (RWB)','Team Color Velocity','Purple Mojo','Silver Cracked Ice','Team Color Shimmer','Gold Cracked Ice','Chromatic Nebula','1-of-1 Black Finite · GOAT 10 Slab'];
  const serials=['BASE','CHROME','/299','/199','/99','/49','/25','/10','/05','1/1'];
  const gates=[0,0,0,0,0,0,0,5,12,25];
  const top3=[0,1,2,2,3,3,4,4,5,5],next4=[0,1,1,2,2,3,3,4,4,5];

  // Pass 3's artwork has its own deterministic sequence, independent of gameplay.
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
    const base=Math.min(99,count(attrs[key])),ranked=Math.min(99,base+(i<3?first:rest));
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
   const look=team?uniform(card.look||{},team):card.look||{};
   const arch=typeof ARCHS!=='undefined'&&ARCHS[pk.archId];
   const eraId=card.eraStart||card.era;
   const era=typeof ERAS!=='undefined'&&ERAS.find(e=>e.id===eraId);
   const ovr=count(pk.ovrDisplay)||count(pk.ovrRaw)||85;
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
    name:clean(card.name,'Prospect'),pos:clean(pk.pos),height:count(pk.height),ovr,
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
  const letters=(x,y,value,size,fill,width=0,attrs='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" style="font-family:var(--fc);font-weight:700" ${width?'textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':''} ${attrs}>${escapeHTML(value)}</text>`;
  const display=(x,y,value,size,fill,width,attrs='')=>letters(x,y,value,size,fill,width,attrs).replace('var(--fc);font-weight:700','var(--fd);font-weight:400');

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
   const metal=t===0?'#cfa973':t===9?gold:t===2?silver:stock;
   const rim=t===0?'#58331e':t===9||t===7?gold:silver;
   const enamel=grad('enamel',[shade(ink,.16),ink,shade(ink,-.37),ink],v);
   const halo=glow('halo',lit,.86);
   const fade=add('fade',`<linearGradient id="ID" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity="0"/><stop offset="1" stop-color="${ink}"/></linearGradient>`);
   return {id,team,add,defs,grad,pattern,clip,glow,v,h,ink,lit,tone,stock,silver,gold,metal,rim,enamel,brush,halo,fade};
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
  function goldCorners(g){
   const corner=path('M6 60L16 70 29 68 21 80 19 105 12 86 6 82Z',g.gold,'#603400',1)
    +path('M9 68L16 74 24 72 19 78 17 94 14 80 9 77Z','#562700','#ffeaa2',.8)
    +star(16,78,7,'#fff5b6')+path('M6 310V354L45 357 30 348H16V325Z',g.gold,'#ffd880',.8)
    +star(11,325,5);
   return both(corner);
  }
  function surface(t,g){
   const {pattern,grad,v,h,ink,lit,stock,metal,brush,glow,halo}=g;
   switch(t){
   case 0:{
    const r=artRng(301);
    const parchment=g.add('parchment',`<radialGradient id="ID" cx=".5" cy=".22" r=".64">
     <stop stop-color="#f2e6d0"/><stop offset=".37" stop-color="#f2e6d0"/>
     <stop offset=".72" stop-color="#e5d0af"/><stop offset="1" stop-color="#d7ba92"/></radialGradient>`);
    const grain=rect(0,0,13,112,'#4c2f1a')+rect(.6,0,6,112,'#845033')+rect(7,0,5.5,112,'#663718')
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
    return field(stock)+rect(12,10,228,325,slate)+rays(32,['#ffffff29','#10204723'],139,.65)+chevron+field(brush);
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
    const curves=times(42,i=>{
     const k=i*10;
     const d=`M${-100+k} -55C${205+k} 141 ${-223+k} 137 ${-80+k} 348`;
     const strip=[dark,shine,mid,shade(primary,-.34),secondary,primary][i%6];
     return path(d,'none',strip,i%6===0?9:6,'opacity=".94"')
      +group('translate(3 0)',path(d,'none',i%3?lit:secondary,1.05,'opacity=".88"'));
    });
    return field(grad('velocity',[dark,primary,shine,mid,dark]))+group('translate(16 -10) rotate(-21 126 129)',curves)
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
    const shards=times(27,i=>{
     const w=Math.round(8+r()*35),l=Math.round(91+r()*107);
     return group(`rotate(${i*13.33} 126 121)`,polygon(`126,113 ${126-w},${121-l} 131,${138-l}`,HOLO[i%5],HOLO[(i+1)%5],.5,.76)
      +polygon(`126,113 ${126-w},${121-l} 127,${150-l}`,'#0a0732','none',0,.84));
    });
    const bolts=times(11,i=>group(`rotate(${i*32.72+12} 126 121)`,
     path('M122 97L135 35 119 49 146 -34 139 25 158 11Z',HOLO[i%5],'#180f32',2)
     +path('M125 86L139 30 128 40 146 -31 139 25 158 11Z','#ffffff','none',0,'opacity=".8"')));
    return rect(7,7,238,350,space)+sky+shards+rect(7,7,238,240,glow('nebula','#7918ed',.45))
     +bolts+constellations+star(39,102,8)+star(181,62,6,'#ffe099')+star(219,131,9)+star(63,32,6);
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

  const aperture='M42 13H210L237 40V78L231 87V166L239 177V214L212 239H40L13 214V177L21 166V87L15 78V40Z';
  function frameArt(t,g){
   const {ink,metal,rim,lit,stock,brush,gold,grad}=g;
   if(!t)return path('M19 46L45 20H207L233 46V208L211 230H41L19 208Z','none',ink,1.3)
    +path('M18 47L44 19H208L234 47V207L211 231H41L18 207Z','none',g.team.primary,2.3)
    +path('M20 48L45 21H207L232 48V207L210 229H42L20 207Z','none',g.team.secondary,1.35)
    +both(path('M21 67V47L46 22H76L70 27H48L26 49V61Z M20 160L26 166V199L46 219H33L20 206Z','#95432b'));
   const wing=path('M6 35L36 5H82L69 13H44L16 42V77L22 86V146L11 162V82L6 76Z',metal,ink,1)
   +path('M6 35L36 5H82L74 9H39L11 37V79L6 76Z',lit,'none',0,'opacity=".54"')
   +path('M16 42L11 37V79L17 87V148L22 141V86L16 77Z',ink,'none',0,'opacity=".66"')
   +path('M10 90L17 98V141L10 154Z',metal)
   +path('M9 96L15 102V131L9 143Z',ink)
   +times(4,i=>path(`M9 ${103+7*i}l6 5v3l-6 -5Z`,lit,'none',0,'opacity=".77"'))
   +path('M6 177L22 153V194L49 222L36 234L5 207Z',metal,ink,1.3)
   +path('M7 180L19 161V189L11 205L7 201Z',ink)
   +path('M10 178L22 158V193L51 224','none',lit,1)
   +path('M6 193L35 223H24L6 205Z',ink)
   +path('M5 214L24 234V308L6 327Z',metal,ink,1)
   +path('M5 228L16 239V304L5 317Z',ink)
   +times(3,i=>path(`M6 ${232+i*8}l9 9v5l-9 -9Z`,lit,'none',0,'opacity=".65"'));
   const corner=t===4?both(polygon('4,42 4,6 39,6',rim,ink,1)+polygon('5,40 10,9 35,7',stock)+polygon('5,40 10,9 18,17','#e8ccff')+polygon('18,17 10,9 35,7','#460786')):'';
   const silverEdge=t===1?path('M43 15H209L235 41V77L229 86V167L237 178V213L211 237H41L15 213V178L23 167V86L17 77V41Z',
    'none',grad('prizm-edge',['#ac75ff','#4cbdff','#64ffda','#fff48a','#ff9163','#ff70d3','#9081ff','#77faff','#feffa3'],'x2=".42" y2="1"'),1.2,'opacity=".92"'):'';
   const outline='M3 3H249V361H3Z';
   return path(outline,'none',ink,3)+path(outline,'none',metal,1.8)
   +path('M1 362V1H251','none',lit,1.3,'opacity=".8"')
   +path('M251 2V363H1','none',ink,1.6)
   +path(aperture,'none',ink,7)+path(aperture,'none',t===2?rim:metal,5)+path(aperture,'none',lit,t===7?1:.8)
   +(t===6?path(aperture,'none',rim,2.4):'')
   +both(wing)+corner+silverEdge
   +(t===7?path(aperture,'none','#ffefae',1)+goldCorners(g):'')
   +(t===1?both(path('M6 36L33 9H49M7 207L24 224M6 310L18 298','none',g.team.primary,3)
    +path('M8 37L34 11H48M8 206L26 224M7 312L19 300','none',g.team.secondary,1.35)):'')
   +path('M81 6H171L164 12H88Z',metal,ink,.6)+path('M92 8H160','none',lit,1);
  }
  function headerArt(t,p,g){
   const {ink,metal,gold,rim,lit,enamel}=g;
   const label=t===9?'FINITE':t===0?'HARDWOOD':t===3||t===5||t===8?'OPTIC':'CHROME';
   const brand=label==='OPTIC'?'NABL':'GOAT';
   const stampInk=t===0?'#ffefd1':t===9?gold:'#ffffff';
   const cap=path('M10 8H81L75 30L62 40H12Z',t?enamel:ink,metal,2)
   +path('M16 12H76M16 37H62L71 30','none',lit,.7)
   +group('translate(45 0) skewX(-11)',display(4,27,brand,20.4,stampInk,44,'stroke="'+stampInk+'" stroke-width=".65"')+letters(4,35,label,7.5,lit,37,'letter-spacing="1.25"'))
   +`<rect x="16" y="44" width="54" height="15" rx="7.5" fill="${ink}" stroke="${lit}" stroke-width=".85"/>`
   +letters(43,55.1,p.pos+' · '+heightOf(p),11,'#fff9ea',39);
   const crest='M196 8H235L243 16V47L232 59L216 65L200 59L189 47V16Z';
   const inset='M199 12H233L239 18V45L230 55L216 60L202 55L193 45V18Z';
   const badge=path(crest,metal,ink,1.7)+path(inset,enamel,lit,.98)
   +path('M190 17L197 9H234L241 16M191 47L201 58L216 63L230 58','none',lit,.85)
   +path('M197 18H203 M229 18H235 M201 51H205 M227 51H231','none',lit,.8)
   +letters(216,20,'PEAK',7.5,lit,19,'letter-spacing="1.15"')
   +display(216,46,p.ovr,29.5,stampInk,31,`stroke="${stampInk}" stroke-width=".55"`)
   +letters(216,55,'OVR',8.6,lit,17,'letter-spacing="1"');
   return cap+badge;
  }
  function serial(t,g,stampText){
   const {ink,lit,silver,gold}=g,hot=t===7,holo=t===8;
   const finish=holo?g.grad('spectral-stamp',['#78faff','#7aa0ff','#ec87ff','#ff70ba','#ffec91','#7dffdf','#67eaff'],'x2="1" y2=".38"')
    :t===0?'#e5d6bd':t===6?g.metal:t===4||t>=7?gold:silver;
   const stamp='M17 192H81L86 197V212L81 217H17L13 213V196Z';
   return path(stamp,ink,ink,3)+path(stamp,finish,lit,.85)
    +path('M18 195H80L83 198V211L80 214H18L16 212V197Z',hot?'#840815':holo?'#06051d':ink,t?'#140e0a':'#fff2db',.7)
    +letters(49.5,211,stampText,t>6?17:15,'#05040a',t>6?45:53)
    +letters(49.5,209.7,stampText,t>6?17:15,holo?'#c9ffff':t===0?'#f3dec0':t===4||t>=7?'#ffe491':'#fff',t>6?45:53,'letter-spacing="1.1"')
    +(holo?rect(16,191,67,27,g.glow('ion','#80faff',.25))+star(77,193,4.5):'');
  }
  function awardIcon(i,c){
   if(i===0)return path('M0 4L2 1H8L10 4L5 10Z M0 4H10M3 4L5 1L7 4 5 10Z','none',c,1.05);
   if(i===1)return path('M2 0H8V3Q8 6 5.5 7V9H8V10H2V9H4.5V7Q2 6 2 3Z',c)+path('M2 1H0Q0 5 3 5M8 1H10Q10 5 7 5','none',c,1);
   return path('M5 0L6.6 3.4L10 3.8L7.5 6.4L8 10L5 8.1L2 10L2.5 6.4L0 3.8L3.4 3.4Z',c);
  }
  function nameplate(t,p,g){
   const {ink,metal,lit,silver,gold,enamel,rim,grad,v}=g,base=t===0;
   const main=base?'#412517':t===9?'#ffe190':'#fffdf8';
   const light=base?'#6c3421':lit;
   const enamelColor=base?'#f3e3c6':enamel;
   const plate='M7 212L31 226H221L245 212V244L236 253V316L222 333H30L16 316V253L7 244Z';
   const label=path(plate,metal,ink,1.8)
    +path('M11 220L32 230H220L241 220V243L232 252V315L221 329H31L20 315V252L11 243Z',enamelColor,lit,1)
    +both(path('M8 214L32 226H83L68 230H31L11 220Z M9 313L28 331H70L59 335H24L9 320Z',metal,ink,.6)
     +path('M13 225L31 234H44 M15 312L30 327H58','none',light,.85)
     +path('M11 259L19 267V296L11 303Z',metal,ink,.7))
    +display(126,256,p.name.toUpperCase(),27,main,Math.min(195,p.name.length*12.7),`stroke="${main}" stroke-width=".38" letter-spacing=".6"`)
    +path('M19 260H233L226 277H26Z',base?'#743420':ink,base?'#532613':metal,.95)
    +([0,1,9].includes(t)?path('M20 260H232L231 262.3H21Z',g.team.primary)
     +path('M25 276H227','none',g.team.secondary,1.4)
     +both(path('M22 262L28 275H35L29 262Z',g.team.primary)):'')
    +letters(126,272.6,(p.team+'  ·  '+p.archName).toUpperCase(),11.6,lit,Math.min([0,1,9].includes(t)?176:184,(p.team.length+p.archName.length+3)*5.4),'letter-spacing=".35"');
   const stats=p.line.map((stat,i)=>{
    const [num,key]=stat.split(' '),x=61+i*65;
    return display(x-12,299,num,20,main,Math.min(32,num.length*8))+letters(x+18.5,298.6,key,10.2,light,17.5);
   }).join('')+path('M93.5 282V300M158.5 282V300M33 304H219','none',light,.68,'opacity=".49"');
   const chips=p.honors.map((name,i)=>{
    const fill=base?i===2?'#e2c6a0':'#ebcf99':i===2?silver:gold;
    return group('translate('+(128-p.honors.length*32+i*64)+' 308)',path('M3 0H57L60 3V12L57 15H3L0 12V3Z',fill,ink,.75)
     +path('M4 1H56','none','#fff8c4',.6)+group('translate(4 2.6)',awardIcon(name.endsWith('RING')?0:name.endsWith('MVP')?1:2,'#2a1a0d'))+
     letters(36.5,11.5,name,10.2,'#1b1108',name.endsWith('AS')?28:36));
   }).join('');
   const gate=p.gate,split=p.first!==p.rest;
   const bonus='+'+p.first+(split?' / +'+p.rest:'')+' CORE';
   const strip=path('M5 329H247L231 356H21Z',ink,metal,1.3)+path('M10 332H242L229 353H23Z','none',lit,.58)
    +path('M13 334H85L76 351H23Z',base?'#dec6a2':metal)
    +letters(48,347,'TIER '+t,12.2,'#180f0d',39,'letter-spacing=".65" stroke="#fffff47a" stroke-width="1" paint-order="stroke"')
    +times(3,i=>path(`M${88+i*4.5} 336l-7 13`,'none',lit,2))
    +letters(gate?143:157,347,bonus,12.6,lit,split?71:54,'letter-spacing=".5"')
    +(gate?path('M186 333H232L225 349L205 356L186 350Z',gold,ink,1)+letters(207,347,gate+'W+',11.5,'#211300',26):
      path('M205 336l6 6-6 7-6-7Z M214 338l4 4-4 5-4-5Z',lit));
   return label+stats+chips+strip;
  }
  const portraitFraming={
   3:{dy:1,zoom:.97}, 4:{dy:2,zoom:.97}, 5:{dy:1,zoom:.97}, 6:{dy:1,zoom:.97},
   7:{dy:6,zoom:.94}, 8:{dy:2,zoom:.97}, 9:{dy:4,zoom:.94}
  };

  function cardFace(t,p){
   const team=p.colors,g=paints(p.prefix+'front-',t,team),bg=surface(t,g),frame=frameArt(t,g);
   const st=HAIRS[Math.max(0,p.look.hair|0)%HAIRS.length];
   const fit=clamp(134/(140-(HAIR_TOP[st]||0)),1,1.14);
   // Scope the avatar's own avN- paint and clip references along with the card art.
   const portrait=drawPortrait(p.look,p.age,120,false,[0,0,120,140],{frame:p.frame})
    .replace(/\bav\d+-/g,p.prefix+'portrait-');
   // Preserve the bottom-center hair fit, then adjust the framing about the window center.
   const {dy=0,zoom=1}=portraitFraming[t]||{},scale=1.63*zoom;
   const hero=(t===4?'':rect(21,68,210,169,g.halo,`opacity="${t===8?.38:.79}"`))
    +group(`translate(126 ${118.1+dy}) scale(${scale}) translate(0 70) scale(${fit}) translate(-60 -140)`,portrait)
    +rect(12,203,228,33,g.fade,'opacity=".76"');
   const glass=g.clip('window',aperture);
   const details=headerArt(t,p,g)+serial(t,g,p.serial)+nameplate(t,p,g);
   const ice=t===5||t===7;
   const flares=ice?[[29,70,9],[81,28,7],[209,93,13],[219,191,10],[44,163,12],[18,285,8],[177,328,7]].map(([x,y,s],i)=>star(x,y,s,t===5?'#eeffff':'#fff7c3',true,i*.61)).join(''):'';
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
   const grip=times(88,i=>path(`M2.1 ${73+i*3.8}h4M259.9 ${73+i*3.8}h4`,'none','#efffff',.86,'opacity=".78"'));
   const weld=[[6,6],[260,6],[6,422],[260,422]].map(([x,y])=>
    circle(x,y,3.4,wall,'stroke="#effaff" stroke-width=".65"')+circle(x,y,1.9,'#4a5057')+circle(x-.55,y-.55,.93,'#f8feff')).join('');
   const seal=circle(30,30.5,17.3,'#090909',`stroke="${gold}" stroke-width="1.4"`)
    +circle(30,30.5,14.4,'none','stroke="#e9c159" stroke-width=".7" stroke-dasharray="1.2 1.5"')
    +group('translate(20 20) scale(.31)',goatSeal('#ffe192'))
    +letters(30,43,'AUTH',5.2,'#ffd679',14,'letter-spacing=".9"')
    +letters(30,21,'BUILD A GOAT',4.2,'#ffd679',24);
   const frontLabel=rect(8,6,250,49,plate,'rx="2"')+rect(8,6,250,49,brush,'opacity=".4"')
    +path('M9 7H257V54H9ZM11 9H255V52H11Z','none',gold,1)+seal
    +letters(124,19,p.isGoat?'2026 GOAT PEAK · BLACK FINITE':'2026 HOF PEAK · BLACK FINITE',8.8,'#ffe396',126,'letter-spacing=".8"')
    +display(124,32,p.name.toUpperCase()+' · #'+clamp(count(p.look.num),0,99),14,'#fff7dd',Math.min(139,(p.name.length+5)*6.6))
    +letters(124,40,'1 OF 1 · BLACK LABEL · CERT #00000001',7.3,'#fbd671',139,'letter-spacing=".85"')
    +certificate()
    +rect(201,10,52,41,'#060607',`stroke="${gold}" stroke-width="1"`)
    +letters(227,17,'GOAT',6.8,'#ffdb86',22,'letter-spacing="1.2"')
    +display(227,36.7,'10',21.5,gold,27,'stroke="#ffeaab" stroke-width=".45"')
    +letters(227,43.5,'GEM MINT',6.7,'#ffe393',32,'letter-spacing=".8"')
    +letters(227,49.2,'10·10·10·10',5.3,'#f6d383',29);
   let label=frontLabel;
   if(rear){
    const holo=grad('auth-prism',HOLO);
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
   const jewels=[['#e2faff','#617bbe','#fffeff'],['#ff4761','#760027','#fff1e3'],['#ffcf45','#bc4208','#fff6ba']];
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
    +polygon('-5,0 0,-5 -1,0 0,4',flash)+polygon('0,1 5,0 0,5',deep)+circle(1,-2,.82,flash))).join('');
   return `<svg class="tc-crown" viewBox="-18 -1 116 39" aria-hidden="true"><defs>${defs.join('')}</defs>
   ${path(base,'#07080e','#07080e',2.2,'stroke-linejoin="round" transform="translate(0 1)"')+horn+group('translate(80 0) scale(-1 1)',horn)}
   ${path(base,gold,'#fff3ac',1)+spires}
   ${path(band,'#07080e','#07080e',2.8,'transform="translate(0 1.1)" stroke-linejoin="round"')+path(band,plate,'#612c04',1)}
   ${path('M13 26Q40 20 67 26M15 32Q40 27 65 32','none','#fffab2',1.1)+gems+star(38,17,3.1)}
   </svg>`;
  }

  // Text is set in card coordinates. Each column owns a fixed width on all devices.
  function cardBack(t,p){
   const team=p.colors,g=paints(p.prefix+'back-',t,team),r=p.record;
   const {ink,lit,gold,metal,silver,stock,brush}=g;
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
   const stockArt=surface(t,g);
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
    +(stripe?rect(10,25,232,2.8,stripe):'');
   const band=fullMatch(t)||t===2||t===8?g.clip('band','M15 10H237L242 15V25H10V15Z'):null;
   const banner=path('M15 10H237L242 15V25H10V15Z',team.dark)
    +(band?`<g clip-path="${band}" opacity=".42">${stockArt}</g>`:'')
    +path('M10 16L16 10H204L196 25H10Z',team.primary,'none',0,'opacity=".76"')
    +path('M10 15L15 10H203L195 25H10Z','#070713','none',0,'opacity=".29"')
    +path('M187 25L195 10H198L190 25Z M193 25L201 10H204L196 25Z',team.secondary)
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
     const x=30+i*32;
     return text(x,90,s,10.5,accent,s.length*5.6,'letter-spacing=".4"')
      +text(x,105,r.career[i],14.3,fg,Math.min(29,String(r.career[i]).length*5.95))
      +(i?path(`M${x-16} 82V106`,'none',rule,.56,'opacity=".65"'):'');
    }).join('')
    +rect(13,109,226,16,matte?'#542c19':ice?'#213954':shade(page,-.38))
    +left(17,120.5,'LEGACY',10.6,light?'#fff4d2':accent,41,'letter-spacing=".35"')
    +right(235,120.5,r.legacy,11.5,'#fff',Math.min(171,r.legacy.length*4.8))+line(125);
   const core=left(16,138,'CORE SKILLS',10.6,accent,64,'letter-spacing=".7"')
    +text(129,138,'PEAK',9.8,accent,22)+text(164,138,'BOOST',9.8,accent,29)
    +text(215,138,'RANKED',9.8,accent,34)+line(141)
    +p.core.map(({label,base,gain,ranked},i)=>{
     const y=153+14.4*i,max=ranked===99;
     const chip=t===0?'#ceaf84':t===5?'#17436a':t===8?'#8beeff':'#ffda76';
     return `<g class="tc-back-skill">${i%2===0?rect(14,y-10.9,224,14.4,wash,'opacity=".08"'):''}
      ${left(17,y,label,12.1,fg,Math.min(96,label.length*5.23))}
      ${text(129,y,base,12,fg,13)}
      ${rect(151,y-10.2,26,12.3,chip,'rx="2"')}
      ${text(164,y,gain==null?'--':'+'+gain,11.5,ice?'#fff':'#291704',12)}
      ${path(`M182 ${y-4}h10l-3 -3m3 3l-3 3`,'none',accent,1)}
      ${text(207,y,ranked,13,max?accent:fg,14)}
      ${max?text(227,y-.7,'MAX',9,accent,17):''}</g>`;
    }).join('');
   const badges=line(244)+left(16,255.8,'PEAK BADGES',10.6,accent,65,'letter-spacing=".65"')
    +path('M87 252H236','none',rule,.62,'opacity=".55"')
    +p.badges.map((badge,i)=>{
     const x=15+113*(i%2),y=259+15.3*Math.floor(i/2);
     return rect(x,y,109,13.3,light?'#ffffff4d':'#ffffff0e',`stroke="${rule}" stroke-width=".55" rx="2"`)
      +group(`translate(${x+4} ${y+3.1}) scale(.68)`,awardIcon(2,accent))
      +text(x+60,y+10.5,badge,11.1,fg,Math.min(90,badge.length*4.88));
    }).join('')
    +left(16,300,'TRAITS',10.3,accent,32,'letter-spacing=".5"')
    +right(235,300,r.traits,11.3,fg,Math.min(182,r.traits.length*5));
   const gate=p.gate,won=!gate||p.rankedWins>=gate;
   const tracker=line(305)+left(16,319,'RANKED S5',11.1,accent,49)
    +left(72,319,r.ranked,12.3,fg,Math.min(50,r.ranked.length*6.5))
    +right(235,319,gate?`${p.rankedWins}/${gate} WINS${won?' · UNLOCKED':''}`:'OPEN TIER',11,accent,gate?96:52)
    +rect(16,324,220,4,light?'#ae9e89':'#000a','rx="1"')
    +rect(16,324,220*(gate?Math.min(1,p.rankedWins/gate):1),4,matte?team.primary:t===9?gold:stock,'rx="1"')
    +path('M10 335H242V349L237 354H15L10 349Z',matte?'#4c2f1a':ice?'#182e46':shade(page,-.45))
    +rect(11,333.8,230,2.4,stripe||team.primary)
    +text(126,348.2,p.isGoat?'BUILD A GOAT · GOAT COLLECTOR SERIES':'BUILD A GOAT · HOF COLLECTOR SERIES',10.3,light?'#fff4d8':lit,192,'letter-spacing=".9"');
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
   const prefix=`tc${++inst}-`,id=String(opts.id||`tc-card-${inst}`);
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
   const frontInfo=[p.pos,`${p.ovr} peak OVR`,...p.line,...p.honors].join(', ');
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
    data-card-id="${escapeHTML(cardId)}" data-card-readonly="${readOnly?'1':'0'}"${oppIdx!=null?` data-opp-idx="${escapeHTML(oppIdx)}"`:''}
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
