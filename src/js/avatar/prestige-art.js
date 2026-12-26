// Prestige collection. Each inline SVG owns its paints, cuts and repeated reliefs.
const PRESTIGE_ART = (() => {
  let inst=0,tInst=0;
  const H='x2="1" y2="0"', V='x2="0" y2="1"', D='x2=".74" y2="1"';
  const gold=['#80400b','#ffcd43','#fffabe','#e49b1a','#8b430b','#ffda50','#fff4ae','#c3750d'];
  const steel=['#45547b','#bcd5ee','#ffffff','#a1b3cd','#455776','#e0f3ff','#fcfdff','#7a90aa'];
  const rainbow=['#89ffed','#39cdff','#7565ff','#df76ff','#ff6ca8','#ffcf6c','#f6ffb4','#51ffc0','#78eaff'];
  const ice=['#30375c','#7193d6','#d1f6ff','#fff'];
  const black='#080912', umber='#512609', cream='#fff5b0';
  const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const num=v=>+v.toFixed(2);
  const positive=(v,fallback)=>Number.isFinite(v)&&v>0?v:fallback;
  const has=(obj,id)=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(obj,id);
  const edge=(c,w)=>`stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`;
  const p=(d,c,s,w=1,o=1)=>`<path d="${d}" fill="${c}"${s?' '+edge(s,w):''}${o===1?'':` opacity="${o}"`}/>`;
  const l=(d,c,w=1,o=1,dash='')=>`<path d="${d}" fill="none" ${edge(c,w)} stroke-linecap="round" opacity="${o}"${dash?` stroke-dasharray="${dash}"`:''}/>`;
  const oval=(x,y,rx,ry,c,s,w=1)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"${s?' '+edge(s,w):''}/>`;
  const dot=(x,y,r,c,s,w)=>oval(x,y,r,r,c,s,w);
  const group=(t,art)=>`<g transform="${t}">${art}</g>`;
  const at=(x,y,art,s=1)=>group(`translate(${x} ${y}) scale(${s})`,art);
  const twin=(art,width)=>art+group(`translate(${width} 0) scale(-1 1)`,art);
  const four=art=>twin(art+group('translate(0 160) scale(1 -1)',art),140);
  const flare=(x,y,r,c='#fff',delay)=>at(x,y,
    (delay==null?'':`<g class="pf-spark" style="animation-delay:-${delay}s">`)
    +p('M0 -1Q.085 -.1 .82 0Q.085 .1 0 1Q-.085 .1 -.82 0Q-.085 -.1 0 -1Z',c)
    +(delay==null?'':'</g>'),r);

  function paints(prefix){
    const defs=[];
    const add=fn=>{
      const id=prefix+defs.length;
      defs.push(fn(id));
      return `url(#${id})`;
    };
    const grad=(colors,dir=D)=>add(id=>`<linearGradient id="${id}" ${dir}>`+
      colors.map((c,i)=>`<stop offset="${num(i/(colors.length-1))}" stop-color="${c}"/>`).join('')+'</linearGradient>');
    const pattern=(w,h,art,t='')=>add(id=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" patternTransform="${t}">${art}</pattern>`);
    const crop=(d,art)=>{
      const ref=add(id=>`<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath>`);
      return `<g clip-path="${ref}">${art}</g>`;
    };
    const cast=art=>{
      const id=prefix+defs.length;
      defs.push(`<g id="${id}">${art}</g>`);
      return `<use href="#${id}"/>`;
    };
    return {defs,add,grad,pattern,crop,cast};
  }

  // Pinwheel facets on the pavilion, a small flat table and a bright girdle.
  function jewel(x,y,r,colors=ice,rim='#fff'){
    const [dark,low,high,hot]=colors;
    return at(x,y,p('M-4 -10H4L10 -4V4L4 10H-4L-10 4V-4Z',low,rim,1.5)
      +p('M-10 -4L-4 -10L-2 -4L-4 2ZM4 -10L10 -4L4 -2ZM-4 10L-2 4L4 10Z',hot)
      +p('M-10 4L-4 2L-4 10ZM4 10L2 4L10 4ZM4 -2L10 -4V4Z',dark)
      +p('M-10 -4L-4 2L-10 4ZM-4 -10H4L2 -4ZM10 4L4 -2L2 4Z',high)
      +p('M-5 -1L-2 -5H2L5 -2L3 4L-2 5Z',high,hot,.6)
      +p('M-5 -1L-2 -5H2L-3 2Z',hot),r/10);
  }
  const starD='M0 -10L2.85 -3.3L10 -3L4.5 1.7L6.2 9L0 5L-6.2 9L-4.5 1.7L-10 -3L-2.85 -3.3Z';
  function star(x,y,r,metal,shadow,shine){
    return at(x,y,p(starD,metal,shadow,1.5)
      +p('M0 0V-10L-2.85 -3.3ZM0 0L10 -3L2.85 -3.3ZM0 0L6.2 9L4.5 1.7ZM0 0L-6.2 9L0 5ZM0 0L-10 -3L-4.5 1.7Z',shine,null,0,.85)
      +l(starD,shine,.45),r/10);
  }

  // Frame coordinates stay fixed. The crown uses a larger viewport over the same aperture.
  function cut(i,c){
    const r=140-i,b=160-i;
    return `M${i+c} ${i}H${r-c}L${r} ${i+c}V${b-c}L${r-c} ${b}H${i+c}L${i} ${b-c}V${i+c}Z`;
  }
  const windowD=cut(10,10);
  const ring=(d,fill,s,w=1)=>`<path d="${d} ${windowD}" fill-rule="evenodd" fill="${fill}" ${edge(s,w)}/>`;
  const lip=(metal,dark=black,w=2.4)=>l(windowD,dark,w+1.8)+l(windowD,metal,w);
  const brush=g=>g.pattern(6,14,l('M1 0V11M3 5V14M5 2V9','#fff',.46,.43)+l('M2 2V14M4 0V6',black,.5,.38),'rotate(33)');

  function hardwood(g){
    const brass=g.grad(['#783709','#ffe593','#a86b1e','#f2bc57']);
    const maple=g.grad(['#ffda92','#944f22','#f8c174','#6f2c0c','#ffe099']);
    const grain=p('M0 0H12V82H0Z','#5a2918')
      +p('M1 0H5Q7 18 5 30T5 82H1Z','#7d4022')
      +l('M1 0C4 23 -1 38 2 47T1 82M5 0C8 21 2 27 5 43S4 69 5 82M9 0Q6 30 10 47T9 82','#2d100b',1)
      +l('M.5 0V82M3 0Q5 27 3 39T3 82M7 0Q5 26 8 43T7 82M11 0V82','#d28a4a',.58,.8)
      +p('M4 24Q.2 35 4 46Q7 34 4 24Z','#492014','#b16a37',.6);
    const stud=dot(7.1,7.1,4.3,'#260e07')+dot(7,6.7,3.55,brass,'#d99a48',.7)
      +l('M5.9 7.5L8.3 5.8','#5b2a0d',1.2)+dot(6,5,1,'#fff3b5');
    return ring(cut(1,4),g.pattern(12,82,grain),'#241008',2)
      +['M1 5L5 1H135L139 5L130 14L126 10H14L10 14Z','M1 155L5 159H135L139 155L130 146L126 150H14L10 146Z']
        .map(d=>p(d,g.pattern(12,82,grain,'rotate(90)'),'#30150d')).join('')
      +l(cut(2,4),'#d1864c',1,.9)+l(cut(6,7),'#ffcb73',1.18,1,'3 3')
      +lip(maple,'#34190e',2.7)+four(g.cast(stud));
  }

  function varsity(g){
    const navy='#101d42',wool=g.pattern(4,4,l('M0 2L2 0M2 4L4 2','#fff0c3',.85,.38)+l('M0 2L2 4M2 0L4 2','#280515',1,.52));
    const hash=times(3,i=>group(`translate(${i*4} ${-i*4})`,
      l('M5 14L11 20','#42102a',4)+l('M5 13.5L11 19.5','#ffbe44',2.9)+l('M5 13L11 19','#ffefab',.85)));
    const collar='M24 1H116Q139 1 139 24V136Q139 159 116 159H24Q1 159 1 136V24Q1 1 24 1Z';
    return ring(collar,navy,navy,1.6)+l(collar,'#f5deac',1.4)
      +l(cut(5.8,12),'#f9edd6',6.9)+l(cut(5.8,12),'#bb1235',4.5)
      +l(cut(5.8,12),wool,8.6)+l(windowD,'#fff5cb',1.1,1,'1 2')
      +four(g.cast(p('M1 23Q1 1 23 1L27 10L10 27Z',navy,'#f3d49b',1)+hash));
  }

  function founder(g){
    const bronze=g.grad(['#482417','#efae68','#89532c','#402012','#b36d39','#f9c982','#734123']);
    const gilt=g.grad(['#b67a37','#fff2bf','#b68651','#ffe094','#784018']);
    const spray=l('M7 31Q3 5 31 7','#4a2718',1.8)+l('M7 30Q3 5 31 7','#ffdd96',.8)
      +[[7,28,-18],[7,22,-4],[8,16,20],[11,11,45],[16,8,70],[22,7,91],[28,7,110]].map(([x,y,a])=>
        group(`translate(${x} ${y}) rotate(${a})`,p('M0 0Q-5 -1 -4 -6Q.3 -4 0 0Q.6 -4 4 -5Q4 -1 0 0',gilt,umber,.5))).join('');
    const shield='M55 145L70 142L85 145L82 153Q77 157 70 159Q63 157 58 153Z';
    const est=l('M65 148H62V153H65M62 150.5H64M70 148H67V150.5H70V153H67M72 148H76M74 148V153','#fff0b4',1.18)+dot(78,153,.77,cream);
    return ring(cut(1,8),bronze,'#30180e',2)+l(cut(4,7),gilt,3.6)+l(cut(6,8),umber,1)
      +l(cut(5,7),brush(g),4)+lip(gilt,umber)
      +four(g.cast(p('M2 34V10L10 2H34L29 12H19L12 19V29Z',bronze,umber)+spray))
      +p(shield,gilt,umber,1.2)+p('M58 146L70 144L82 146L80 153L70 157L60 153Z','#522f20','#fff2c7',.64)+est;
  }

  function court(g){
    const chrome=g.grad(steel),mesh=g.pattern(6,8,l('M0 0L6 8M6 0L0 8','#aab5be',.91,.85));
    const plate='M1 37V16L16 1H37L30 11H23L11 23V30Z';
    const bolt=p('M7 12L10 7H16L19 12L16 17H10Z',chrome,black,1.45)
      +p('M10 12L11.5 9.6H14.5L16 12L14.5 14.4H11.5Z','#161c25','#d3dfec',.65);
    return ring(cut(1,15),g.grad(['#171d28','#475263','#141719','#667282','#242d36']),black,2)
      +l(cut(4,13),chrome,4.2)+l(cut(5,12),brush(g),5.5)+lip(chrome)
      +four(g.cast(p(plate,'#161923',chrome,1.5)+p(plate,mesh)+bolt
        +p('M36 2H62L36 4ZM2 38L4 35L2 70Z','#ffdd8e')))
      +twin(l('M5 71V89','#0a101c',5)+l('M5 75V85','#f39842',2)+l('M5 77V82','#fff7c9',1.4),140);
  }

  function allstar(g){
    const silver=g.grad(steel),blue=g.grad(['#01134d','#076aff','#1635a6','#020f50','#005dea','#071f83']);
    const notch='M46 149L57 145L63 141H77L83 145L94 149L81 158H59Z';
    return ring(cut(1,6),blue,'#070e27',2)
      +l(cut(2.6,6),silver,2.5)+lip(silver,'#000d3a',2.25)
      +l(cut(5,7),'#62ccff',1,.75)+four(g.cast(dot(12,12,10.6,blue,silver,1.5)+star(12,12,10,silver,'#06174b','#fff')))
      +p(notch,blue,silver,1.65)+twin(l('M55 150L62 151M59 153L64 154','#bce6ff',1.35),140)
      +star(70,150,7,silver,black,'#fff');
  }

  function foil(g){
    const metal=g.grad(gold),band=cut(1,17);
    const fan='M2 32V18L18 2H32L29 10L10 29Z';
    const rays=times(7,i=>`M17 17L${num(2+i*2.7)} ${num(18-i*2.7)}`);
    const deco=p(fan,metal,umber,1.2)+g.crop(fan,l(rays,'#763600',1.3)+group('translate(.75 .75)',l(rays,cream,.55)))
      +p('M10 25L25 10H30L10 30Z',umber)+l('M11 27L27 11',cream,1);
    const sweep=p('M-65 -1H-31L-91 161H-125Z',g.grad(['#fffae300','#fffdd9','#fffae300'],H));
    return ring(band,metal,umber,2)+l(cut(5,15),brush(g),7)+l(cut(2,17),cream,1)
      +l(cut(7,13),umber,1.4)+lip(g.grad(gold.slice().reverse()),umber,3.5)+l(cut(11,10),cream,.86)
      +four(g.cast(deco))+g.crop(band+' '+windowD,`<g class="pf-sheen">${sweep}</g>`);
  }

  function dynasty(g){
    const platinum=g.grad(steel),frost=g.grad(['#f4feff','#6384ae','#e6f8ff','#fff','#7ba6cc'],H);
    const cuts=p('M1 48V15L15 1H49L22 6L6 22Z',frost)
      +p('M2 14L14 2L9 9L10 20Z M20 10L40 2L56 10Z','#fff')
      +p('M9 9L20 10L10 20ZM2 49L10 27V60ZM23 2L40 2L20 10Z','#7599c5')
      +p('M2 49L10 60L2 78ZM10 27L2 49L5 21ZM9 9L22 2L20 10Z','#c5edff')
      +l('M1 48L10 27L5 21L9 9L20 10L40 2L52 8M2 77L10 60L2 49','#fff',.9);
    const socket=p('M-16 -5L-8 -7H8L16 -5L8 6L0 11L-8 6Z',platinum,'#243850')
      +dot(0,0,8.6,'#223957','#fff',.95)+jewel(0,0,7.25);
    const stone=g.cast(socket);
    return ring(cut(1,14),platinum,'#364766',1.8)+four(g.cast(cuts))
      +l(cut(1.5,14),'#fff',1.45)+lip(platinum,'#294263',2.5)
      +at(70,8,stone)+group('translate(70 152) rotate(180)',stone)
      +twin(group('translate(8 80) rotate(-90)',stone),140)
      +flare(65,5,8,'#fff',0)+flare(130,75,9,'#fff',1.45)+flare(13,131,7,'#fff',2.6);
  }

  function prism(g){
    const spectrum=g.grad(rainbow,'x2=".52" y2="1"'),rail=g.grad(['#172238','#475778','#0c1021','#5f6f92','#171125']);
    const crystal=p('M2 29V12L12 2H29L20 11L11 20Z',spectrum,'#101225',1.5)
      +p('M2 29L7 14L12 16ZM7 14L14 7L12 2Z','#9affee')
      +p('M2 12L12 2L7 14ZM11 20L12 16L20 11L14 7Z','#7041ea')
      +p('M12 16L14 7L29 2L20 11Z','#fa79e0')
      +p('M2 29L7 14L12 16ZM14 7L29 2L18 8Z','#fff',null,0,.64)
      +l('M2 29L7 14L14 7L29 2M7 14L12 16L20 11','#d3ffff',.92);
    return ring(cut(1,11),rail,black,2)+l(cut(5.4,9),spectrum,5.6)+l(cut(3,10),'#e1fffc',.92,.88)
      +l(cut(7,9),black,1,.44)+lip(rail,black,2.4)+l(windowD,spectrum,1.45)+four(g.cast(crystal));
  }

  function particles(cls,pts,c){
    return pts.map(([x,y,r],i)=>at(x,y,`<g class="pf-${cls}" style="animation-delay:-${num(i*.83+.4)}s">`
      +dot(0,0,2.25*r,c+'38')+dot(0,0,r,c)+dot(0,-.2,r*.49,cream)+'</g>')).join('');
  }
  function obsidian(g,small){
    const outer=cut(1,12),lava=g.grad(['#ff6a00','#ffbe3b','#fff3a8','#ff6a00','#ffbe3b']);
    const facets=p('M1 14L15 1L7 18L10 42L1 54L6 26ZM23 10L39 1L53 10L31 6ZM10 48L1 69L10 78Z','#23212c')
      +p('M1 14L7 18L15 1L23 10L42 1L19 4L10 20L1 38ZM2 56L10 42L5 66ZM54 1L69 9L38 2Z','#383544')
      +p('M7 18L23 10L15 1ZM1 69L10 78L1 80ZM39 2L53 10L70 4Z','#090a10')
      +l('M1 14L7 18L15 1M23 10L39 1L53 10M1 54L10 42L1 69','#69647a',.55,.8);
    const fissures='M1 58L7 48L5 39L11 30M5 40L1 36M5 15L13 14L16 8L25 1M16 8L29 6L34 11M58 1L68 7L76 5L83 10M68 7L65 11M121 1L119 6L128 13L132 12L139 20M130 12L136 9M139 35L132 47L134 55L129 64M133 53L139 58M139 85L134 91L129 88M134 91L135 101L129 110M139 134L133 129L129 132M123 159L126 152L123 146M126 152L130 150L139 151M74 159L86 155L89 149M86 155L99 154L105 159M35 159L23 151L13 150L7 141L10 133M13 150L10 155M7 141L1 144M1 104L6 99L4 85L11 79M6 99L11 105';
    return ring(outer,'#12121b',black,2)+g.crop(outer+' '+windowD,four(g.cast(facets))
      +l(fissures,'#ff5500',6,.19)+l(fissures,'#ff6a00',3.1,.61)+l(fissures,lava,small?2:1.44)
      +l(fissures,'#fff3a8',.82,.96,'9 6 2 4'))
      +l(outer,'#ab6b46',1.05)+lip(g.grad(['#6f2907','#ffbf44','#8a3409','#ffe480','#ce5607']),black,2.1)
      +particles('ember',[[4,82,1.45],[15,142,1.2],[134,41,1.4],[125,123,1.1]],'#ff7a16');
  }

  function crown(g,small){
    const gilt=g.grad(gold),band=g.grad(['#fff3a4','#ffbf28','#af5609','#693009','#ffb326'],V);
    const column=p('M1 44V13L13 1H39L31 6H17L6 17V36Z',gilt,black,1.25)
      +p('M2 12L12 2H26L11 11L2 26Z',band,cream,.8)
      +p('M3 39L8 30L11 36V66L5 78L3 68Z',gilt,black,1.1)
      +p('M5 40L8 36V65L5 71Z',black)+l('M6.5 42V64',cream,1.5,.92,'1 4')
      +p('M4 18L18 4L23 8L8 23Z',black,gilt,1.3)+jewel(12,12,4.6,ice,cream);
    const horn='M44 0C24 2 12 -7 5 -20C4 -3 16 10 43 11Z';
    const grooves='M10 -13Q8 -11 9 -8M13 -10Q10 -7 12 -3M17 -7Q13 -4 15 1M21 -4Q17 -1 19 4M26 -2Q21 1 23 6M31 -1Q26 3 28 8M36 0Q31 5 33 9M41 0Q36 5 38 10';
    const relief=p(horn,g.grad(['#fff7b9','#a85909','#ffd546','#fff8c7','#ffb627','#783507'],V),black,2)
      +p('M6 -15Q14 4 43 6L43 10Q14 9 6 -15Z','#853306',null,0,.74)
      +l(grooves,'#6b2804',small?1.7:1.35)+group('translate(1 0)',l(grooves,'#ffeb93',.92))
      +l('M6 -17Q16 1 43 1M9 -9Q16 6 42 7','#fff4ac',1);
    const royal='M32 -10L48 -1L50 -16L61 -3L70 -21L79 -3L90 -16L92 -1L108 -10L99 11Q70 6 41 11Z';
    const points=[[32,-10,43],[50,-16,54],[70,-21,70],[90,-16,86],[108,-10,97]];
    const spires=points.map(([x,y,u],i)=>
      p(`M${x} ${y}L${u} 6L${u-6} 1Z`,'#954107')
      +p(`M${x} ${y}L${u} 6L${u+5} 1Z`,'#ffec86')
      +l(`M${x} ${y}L${u} 3`,cream,1)
      +dot(x,y,i===2?2.45:1.95,band,cream,.75)).join('');
    const belt='M38 2Q70 -5 102 2L99 13Q70 7 41 13Z';
    return ring(cut(1,12),g.grad(['#090a10','#292735','#070711','#23212c',black]),black,2)
      +l(cut(3.5,11),gilt,3)+lip(gilt,black,3)+four(g.cast(column))
      +p('M42 150H98L89 158H51Z',black,gilt,1.6)
      +twin(p('M49 152L64 153L67 156H57Z',gilt),140)+star(70,153,5,gilt,umber,cream)
      +twin(g.cast(relief),140)+p(royal,gilt,black,3.5)+spires+l(royal,'#ffe588',1.2)
      +p(belt,band,black,2.5)+l('M39 3Q70 -4 101 3M42 11Q70 5 98 11',cream,1.3)
      +twin(g.cast(jewel(45,6,3.15,['#842b04','#e15a04','#ffae07','#fff984'],cream)
        +jewel(55,3.6,4.9,ice,cream)),140)
      +group('translate(70 1) rotate(45)',jewel(0,0,7,['#660325','#b90933','#ff2949','#ffd8b3'],cream))
      +flare(67,-4,4.6,cream)+particles('mote',[[23,8,1.2],[40,-4,1],[84,6,.95],[109,4,1.5],[6,104,1.1],[134,132,1.25]],'#ffce46');
  }

  const frames={hardwood,varsity,founder,court,allstar,foil,dynasty,prism,obsidian,crown};
  function framed(look,age,size,opts){
    size=positive(size,88);
    const fid=opts.frameId,bg=opts.bg!==undefined?opts.bg:1;
    const inner=avatar(look,age,size,bg,{frame:opts.frame,cosmetics:opts.cosmetics});
    if(!has(frames,fid))return `<span class="pf-wrap pf-frame-none" style="--pf-s:${size}px">${inner}</span>`;
    const g=paints(`pf${++inst}-`),art=frames[fid](g,opts.compact||size<=54);
    const view=fid==='crown'?'-14 -24 168 188':'0 0 140 160';
    const aura=['prism','obsidian','crown'].includes(fid)?'<span class="pf-aura" aria-hidden="true"></span>':'';
    const holo=fid==='prism'?'<span class="pf-inlay" aria-hidden="true"><span class="pf-holo"></span></span>':'';
    return `<span class="pf-wrap pf-frame-${fid}${opts.compact?' pf-compact':''}" style="--pf-s:${size}px" data-frame="${fid}">`
      +aura+`<span class="pf-inner">${inner}</span><svg class="pf-bezel" viewBox="${view}" aria-hidden="true" focusable="false">`
      +`<defs>${g.defs.join('')}</defs>${art}</svg>${holo}</span>`;
  }

  // 24-unit dies. Keep the counters broad enough to hold at 15 CSS pixels.
  const ink='currentColor',face='var(--pf-mark)',deep='var(--pf-dark)';
  const titles={
    rook:['Common','The Prospect',p('M2 10L12 2L22 10V15L12 8L2 15Z',ink)
      +p('M5 17L12 12L19 17V22L12 17L5 22Z',face)],
    gym:['Common','Gym Rat',l('M2 12H22M4 7V17M20 7V17',ink,3)+dot(12,12,6.8,face,deep,1.6)
      +l('M6 10Q13 15 18 13M14 6Q10 10 10 18M7 8Q10 10 6 15M17 9Q12 12 15 17',deep,1.45)],
    sixth:['Uncommon','The Sixth Man',p('M12 1H21L14 10H20L5 24L10 14H4Z',ink)
      +p('M10 14H4L12 1H16Z',face)+flare(20,18,4,face)+flare(4,6,3)],
    floor:['Uncommon','Floor General',dot(12,12,8.2,'none',face,1.9)
      +p('M12 0L15 9L24 12L15 15L12 24L9 15L0 12L9 9Z',ink,deep,.8)+dot(12,12,2.5,deep)],
    paint_owner:['Rare','Owner of the Paint',p('M12 1L22 4V12L19 18L12 23L5 18L2 12V4Z',deep,ink,1.8)
      +l('M7 6L17 16M17 6L7 16',face,3.3)+l('M5 8L9 4M15 4L19 8',ink,2)],
    clutch:['Rare','Ice in My Veins',p('M12 1L19 8L14 21L8 19L5 8Z',face,ink,1.2)
      +p('M12 1V21L7 9ZM12 8L19 8L12 20Z',ink)+p('M12 8L12 21L8 10Z','#2766ae')+flare(19,5,5)],
    underdog:['Epic','Cinderella King',p('M1 7L8 12L12 7L16 12L23 7L19 20H5Z',face,ink,1.4)
      +p('M1 7L8 12L5 20ZM8 12H16L12 19ZM16 12L23 7L19 20Z',ink)+at(12,4,p(starD,'#fff'),.47)],
    champ:['Epic','Dynasty Architect',oval(12,14,7.8,7.6,'none',face,3.9)
      +p('M2 7L6 2H18L22 7L12 15Z',ink,deep,1.24)
      +p('M6 2L12 15L10 7L12 2L14 7L12 15L18 2L22 7H2Z',face)+l('M5 7H19','#fff',1.35)],
    untouchable:['Legendary','Untouchable',p('M9 1C18 5 17 10 17 11L21 7Q26 20 13 23Q-2 22 4 9L6 13Q12 9 9 1Z',face)
      +p('M13 8Q13 13 8 16Q7 20 12 23L10 18L14 15L14 21Q20 16 13 8Z',ink)
      +p('M12 15L16 19L12 23L9 19Z',deep)],
    immortal_title:['Mythic','THE IMMORTAL',twin(p('M9 11Q2 10 2 1Q-2 10 6 14L2 13L6 18L8 17Z',face),24)
      +p('M6 8L12 4L18 8L16 17L12 23L8 17Z',ink)
      +p('M6 8L12 13L18 8L15 15L12 17L9 15ZM10 18H14L12 21Z',deep)
      +l('M9 12L10 13M15 12L14 13',face,1.25)]
  };
  function title(id){
    if(!has(titles,id))return '';
    const [tier,name,mark]=titles[id];
    const item=typeof COSMETIC_BY_ID==='undefined'?{tier,name,cat:'title'}:COSMETIC_BY_ID[id];
    if(!item||item.cat!=='title')return '';
    const label=item.name.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
    return `<span class="pf-title pf-t-${item.tier.toLowerCase()} pf-tid-${id}" title="${label}">`
      +`<svg class="pf-crest" viewBox="0 0 24 24" aria-hidden="true">${mark}</svg><span class="pf-label">${label}</span></span>`;
  }

  // Portrait paints live in the caller's defs, even on a page full of duplicate loadouts.
  function arena(a){
    const {add,path,dot,pair}=a;
    const cone=add(id=>`<linearGradient id="${id}" ${V}><stop stop-color="#fff7b7" stop-opacity=".8"/><stop offset="1" stop-color="#ff9216" stop-opacity="0"/></linearGradient>`);
    const glow=add(id=>`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="60" cy="56" r="65"><stop stop-color="#fffde5"/><stop offset=".53" stop-color="#ffda77" stop-opacity=".85"/><stop offset="1" stop-color="#e87e06" stop-opacity="0"/></radialGradient>`);
    const flecks=[[18,27,1],[34,19,2],[9,64,1.1],[24,78,1.7],[16,92,1],[88,32,1.3],[107,46,1.7],[98,72,1.15],[110,81,1.35],[83,15,1]];
    return path('M20 0L100 0L118 140L2 140Z',cone)
      +path(pair('M1 0L16 0L84 112Z M29 0L36 0L57 95Z M52 0L56 0L20 117Z'),cone,'opacity=".6"')
      +path('M0 0H120V140H0Z',glow)+flecks.map(([x,y,r],i)=>dot(x,y,r*2.5,'#ffd173',.21)
        +(i%3?dot(x,y,r,cream,.86):flare(x,y,4,'#fffeec'))).join('');
  }

  function celestial(a,outer,strap){
    const {line,gradient,pair,move}=a,metal=gradient(gold,D);
    // Short styles are zoomed about the feet in drawPortrait. Leave the rays
    // full bleed but keep the wreath tips and north glint inside that crop.
    const top=typeof HAIR_TOP==='undefined'?0:HAIR_TOP[a.st]||0;
    const fit=Math.min(1.14,Math.max(1,134/(140-top)));
    const haloPose=`translate(60 ${num(58+22*(fit-1))}) scale(${1/fit}) translate(-60 -58)`;
    const rays=times(40,i=>group(`rotate(${9*i} 60 58)`,p(`M59 16L60 ${i%2?7:-8}L61 16Z`,i%2?'#ffdf78aa':'#fff3a0bd')));
    const wreath=times(9,i=>group(`rotate(${i*11-39} 60 58)`,
      p('M17 59Q7 56 9 46Q16 50 17 59Q18 50 23 48Q25 54 17 59Z',metal,'#77400d',.62)
      +l('M17 58L11 50M17 58L22 51',cream,.55)));
    const rim=pair(`M${outer+2} 130 Q${outer+3} 103 ${strap} 96`);
    return {
      behind:rays+move(dot(60,58,41,'none','#ffbc2252',10)+dot(60,58,41,'none',metal,3.4)
        +dot(60,58,39,'none',cream,.92)+dot(60,58,36.5,'none','#ffc851',.98)
        +twin(line('M33 92Q3 66 28 29',metal,1.55)+wreath,120)
        +flare(60,17,6.4)+flare(20,46,4.6,cream)+flare(98,79,5.4),haloPose),
      front:line(rim,'#ffab25',2.9,.38)+line(rim,metal,1.4,.93)
        +move(flare(0,0,4,cream),`translate(${outer+6} 111)`)+flare(120-strap,96,3.8,cream)
    };
  }

  function jerseyMarks(a,hasGear,x,outer,strap,n){
    const {gradient,path,line,edge,inside,clip,move,jc,light,fh}=a;
    const goldPaint=hasGear('patch')||hasGear('captain')||hasGear('pendant')?gradient(gold,D):null;
    let art='';
    // Inset on narrower straps so neither patch touches the sleeve opening.
    const left=(strap+n)/2+.45,patchScale=x>30?.84:1;
    if(hasGear('patch')){
      const d='M-5.7 -5L0 -6.3L5.7 -5L5.1 1Q4 5 0 6.5Q-4 5 -5.1 1Z';
      const felt=light(jc)>.46?'#121d42':'#752030';
      art+=at(120-left,106,path(d,felt,edge('#211126',2.4))+line(d,goldPaint,1.6)
        +line(d,cream,.68,.93,'.55 1.05')+dot(0,-.65,3.85,'#e67420','#fff2b1',.6)
        +l('M-3.7 -1.5Q0 .8 3.7 -.8M.4 -4.4Q-1 -1 0 3M-3 -3Q-.6 -1 -3 1.4M3 -3Q.7 -1 3 1',felt,.74)
        +at(0,1.9,p(starD,'#fff4c4',felt,1.7),.24),patchScale);
    }
    if(hasGear('captain')){
      const c='M4.9 -2H1.6V-3H-1.85V3H1.6V1.8H4.9V4L2.35 6H-2.7L-5 3.5V-3.5L-2.7 -6H2.35L4.9 -4Z';
      art+=at(left,107,group('translate(0 .7)',p(c,'#100e1e','#100e1e',2))
        +p(c,goldPaint,cream,.72)+l('M-4 3V-3L-2 -5H2',cream,.54,.95,'.55 .86')
        +at(4,-6,p(starD,cream,umber,1.4),.32),patchScale);
    }
    if(hasGear('tape')){
      const cotton=gradient(['#8f95a6','#fffefa','#eceded','#f9f7ef','#a6afbb'],H);
      const wrap='M1 126Q8 128 15.6 127L15.6 137Q9 139 .15 136Z';
      const cuff=path(wrap,cotton,edge('#423136',.84))+inside(clip(wrap),
        path('M-1 129L17 134V138L-1 133Z','#f8fbff',edge('#8794a6',.69))
        +path('M-1 134L18 128V132L-1 138Z',cotton,edge('#929caf',.59))
        +line('M2 127L14 129M2 135L15 130','#fff',.84));
      art+=twin(move(cuff,`translate(${outer} 0)`),120);
    }
    if(hasGear('iced')){
      const platinum=gradient(steel,D);
      // Tangent-aligned links on the same quadratic as the dark undercut.
      const dx=62-n,drop=fh===6?16:13.8;
      const chain=`M${60-dx} 91Q60 ${91+2*drop} ${60+dx} 91`;
      const link=p('M-2.3 -.7L-1.4 -1.8H1.4L2.3 -.65V.8L1.3 1.8H-1.4L-2.3 .7Z',platinum,'#39455f',.6)
        +p('M-1.5 -.5L-.9 -1.2H1.4L.8 .9H-1.5Z','#c0deff','#fff',.38)+p('M-1.5 -.5L.6 -1.2L-.35 1Z','#fff');
      const y=t=>num(91+drop*(1-t*t));
      art+=line(chain,'#192136',4.9,.85)+line(chain,platinum,3.9)
        +times(13,i=>{
          // Tighter parameter steps on the steep sections keep the links interlocked.
          const t=Math.asinh((i-6)/3)/Math.asinh(2);
          return move(link,`translate(${num(60+dx*t)} ${y(t)}) rotate(${num(Math.atan2(-2*drop*t,dx)*180/Math.PI)})`);
        })+[-.75,.18,.8].map(t=>flare(num(60+dx*t),y(t)-1,3.65)).join('');
    }
    if(hasGear('pendant')){
      const y=fh===6?110:106;
      const drape=`M${n+1} 90Q60 ${y} ${119-n} 90`,cy=(90+y)/2;
      const ring=oval(0,1.6,3.57,3.42,goldPaint,umber,.85)+oval(0,2,1.95,1.58,'#774008',cream,.5)
        +p('M-4.35 -2L-2.8 -4H2.8L4.35 -2L2.9 .9H-2.9Z',goldPaint,umber,.79)
        +jewel(0,-1.65,2.19,ice,cream)+flare(1,-3,2.6);
      art+=line(drape,umber,2.15)+line(drape,'#f2af1a',1.52)
        +line(drape,cream,.97,1,'.73 1.26')+dot(60,cy+.3,1.45,goldPaint,umber,.51)
        +at(60,cy+4.47,ring,hasGear('iced')?.86:1);
    }
    return art;
  }

  function headband(a,wide){
    const {move,gradient,line,inside,clip,path,edge}=a;
    const x=wide?33.8:36.8,y=wide?45.6:46.3,h=6.5;
    const curve=d=>`M${x} ${y+d}C${x+7} ${37+d} ${113-x} ${37+d} ${120-x} ${y+d}`;
    const band=curve(0)+`L${120-x+.48} ${y+h}C${113-x} ${37+h} ${x+7} ${37+h} ${x-.48} ${y+h}Z`;
    const goat=twin(p('M-1 0Q-4 .1 -4 -2Q-4 1 -1 1.25Z',umber),0)
      +p('M-1.9 -1L0 -1.65L1.9 -1L1 1.1L0 2.3L-1 1.1Z',umber)+l('M-.8 0L0 .42L.8 0',cream,.47);
    return path(band,gradient(gold,H),edge(umber,.91))
      +inside(clip(band),line(curve(5.6),umber,.79,.86,'.94 1.1')+line(curve(1),cream,.75,.91)
        +line(curve(3.3),'#ffd025',2.85,.43))+move(goat,'translate(60 42.65)');
  }
  function eyewear(a,wide,speed){
    const {gradient,path,line,edge,pair,inside,clip}=a;
    const x=wide?33:35.3;
    const strap=pair(`M${x} 53.6L43 56.2L42 61L${x} 58.2Z`);
    const base=path(strap,speed?'#161723':'#45271d',edge(black,.81))
      +line(pair(`M${x+.7} 55L41 56.9`),speed?'#636a82':'#ffc16c',.83);
    if(speed){
      const chrome=gradient(steel,H);
      const mask='M38 53Q60 49.4 82 53L80 60Q78 65 72 66L66 66Q64 66 62 62L60 60L58 62Q56 66 54 66L48 66Q42 65 40 60Z';
      return base+path(mask,gradient(['#060919','#16194b','#4965e0','#9e78ff','#20205d','#090e26','#413589'],'x2=".23" y2="1"'),edge(black,2.4))
        +inside(clip(mask),path('M34 61L82 51L86 57L38 64Z','#080e31','opacity=".66"')
          +path('M44 50H50L40 67H37ZM52 50H54L44 67H42ZM72 49H79L62 68H60Z','#a0efff','opacity=".41"')
          +line('M39 60L52 56L45 59M64 57L80 53','#d3fdff',.88,.92)
          +line(pair('M42 61Q43 65 53 64'),'#58c6ff',.91))
        +line('M38 53Q60 49.4 82 53',chrome,2.4)
        +line('M55 65L60 59L65 65',black,2.85)+line('M55 65L60 59L65 65',chrome,1.53)
        +path(pair('M36 55L40 56L39 59L36 58Z'),chrome);
    }
    const resin=gradient(['#713318','#ffbd59','#9c481a','#50201b','#dd7d26','#fff2b2'],D);
    const lens=pair('M40.6 57Q41 53.4 46 53.4L53.5 53.4Q58 53.5 58 58.4Q58.2 65.6 51 65.6L47 65.6Q41 65.4 40.6 57Z');
    return base+line('M56.6 59Q60 54 63.4 59','#30151b',4.7)
      +line('M56.6 58Q60 54.3 63.4 58','#ffbb69',2.23)
      +line(pair('M57.6 59.8L56.5 63.6'),'#f7c587',2.7)
      +path(lens,'#f9bc63','fill-opacity=".13" '+edge('#37191a',3.02))
      +line(lens,resin,1.94)+line(lens,'#ffdd91',.62,.86,'5 11 1 3')
      +inside(clip(lens),path('M47 52H50L42 65H39ZM51 52H52L44 65H43ZM71 52H74L66 65H63ZM75 52H76L68 65H67Z','#fff','opacity=".39"'))
      +line(pair('M43 55Q45 54 49 54.5'),'#fffce6',.92)
      +path(pair('M37 55L41 55L42 60L37 59Z'),resin,edge(umber,.68))+dot(39,57.5,.83,cream)+dot(81,57.5,.83,cream);
  }
  function layers(a,cosmetics){
    const items=new Set(cosmetics),on=id=>items.has(id);
    const w=a.frame==='Strong'?34:a.frame==='Lean'?26:30;
    const x=60-w,outer=x-16,strap=x+6,n=50-(w-30)*.25;
    const wide=['Fro','Big Fro','Long & Wavy','Curtains','Bowl Cut','Twists','Locs'].includes(a.st);
    let behind=on('aura')?arena(a):'',front='',mid='';
    if(on('immortal')){
      const halo=celestial(a,outer,strap);
      behind+=halo.behind;
      front+=halo.front;
    }
    if(['patch','captain','tape','pendant','iced'].some(on))mid=jerseyMarks(a,on,x,outer,strap,n);
    if(on('goldband'))front+=headband(a,wide);
    // The full shield takes the eyewear slot when both models are equipped.
    if(on('visor')||on('recspecs'))front+=eyewear(a,wide,on('visor'));
    return {behind,mid,front};
  }

  // Trophy foundry. Use the same light direction for every finish, including pewter.
  const metals={
    bronze:['#4a2310','#9e542a','#e29a62','#ffd4ab','#331910','#783d26'],
    silver:['#2b3444','#7d8ea6','#d9e4f2','#ffffff','#18202f','#4c5b72'],
    gold:['#5c370b','#c4821a','#ffe074','#fff9cf','#12111b','#3a3030'],
    champion:['#542603','#e18a0b','#ffe162','#fffbdc','#060710','#1f1b2c'],
    locked:['#141722','#2f3545','#42495c','#4a5268','#13151e','#1b1e28']
  };
  function foundry(g,m){
    const [lo,mid,hi,lit,base,side]=metals[m],champ=m==='champion',off=m==='locked';
    const shaft=g.grad([lo,mid,hi,lit,hi,mid,lo,mid,hi,lo],H);
    const rim=g.grad([lit,hi,mid,lo,mid,hi],V);
    const plate=g.grad([lo,hi,lit,mid,lo,hi,mid]);
    const gem=champ?g.grad(['#7fb3ea','#fff','#abfffe','#dba9ff','#fff','#86c9ff']):g.grad([mid,hi,lit,mid,hi,lo]);
    const core=g.add(id=>`<radialGradient id="${id}" cx=".34" cy=".24" r=".77">`
      +`<stop stop-color="${lit}"/><stop offset=".34" stop-color="${hi}"/><stop offset=".74" stop-color="${mid}"/><stop offset=".93" stop-color="${lo}"/><stop offset="1" stop-color="${hi}"/></radialGradient>`);
    const glow=g.add(id=>`<radialGradient id="${id}"><stop stop-color="${lit}" stop-opacity=".95"/><stop offset=".5" stop-color="${hi}" stop-opacity=".45"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></radialGradient>`);
    const ball=(x,y,r,angle=-18)=>{
      const seams='M-19 -6Q-2 4 19 5M-6 -19Q2 -1 -3 20M-16 -12C-1 -9 -6 11 -14 14M13 -15C4 -10 3 11 11 16';
      return group(`translate(${x} ${y}) rotate(${angle}) scale(${r/20})`,
        dot(0,0,20,core,lo,1.8)+group('translate(0 1)',l(seams,lit,1.6,.54))
        +l(seams,lo,2.15)+l('M-15 -10Q-11 -17 -3 -18',lit,1.36,.88)
        +l('M-18 8Q-7 27 13 15',hi,.96));
    };
    const stone=(x,y,r)=>jewel(x,y,r,champ?ice:[lo,mid,hi,lit],champ?'#edffff':lit);
    const shine=(x,y,r)=>off?'':flare(x,y,r,champ?'#fff':lit);
    return {...g,lo,mid,hi,lit,base,side,shaft,rim,plate,gem,core,glow,ball,stone,shine,champ,off};
  }
  // The cut corners continue down through the marble foot and the gold fillet.
  function plinth(g){
    const {plate,shaft,lo,mid,hi,lit,base,side,gem,champ,off}=g;
    const relief=champ?g.stone(48,97,5.4):star(48,97,4.8,gem,lo,lit);
    const slab=g.grad([side,base,side,base,side],H);
    const vein=g.off?'':l('M25 101L31 98L32 96L39 92M55 102L62 98L64 95L70 93',side,.74,.7);
    return p('M13 104L19 100H77L83 104V109H13Z',shaft,base,1.5)
      +p('M14 105H82V108H14Z',base)+l('M15 108H81',hi,1)
      +p('M17 103L20 88L26 84H70L76 88L79 103Z',slab,base,1.8)
      +twin(p('M17 103L20 88L26 90L24 103Z',side,lo,.85)+l('M21 89L18.5 102',mid,1.5),96)
      +p('M16 88L24 84H72L80 88L76 91H20Z',plate,lo,1.35)
      +l('M19 88H77',lit,1.2)+l('M19 103H77',mid,1.7)
      +p('M26 97L30 92H66L70 97L66 102H30Z',base,champ?hi:mid,.9)+vein
      +twin(l('M31 97H40M35 95H42M35 99H42',champ?hi:mid,1.1)+dot(22,96,1.45,off?side:hi),96)
      +relief;
  }

  function shortKing(g){
    const {lo,mid,hi,lit,shaft,rim,plate,gem,ball}=g;
    const wing=p('M42 65Q10 63 4 31L15 39Q7 22 15 9Q15 23 27 28L25 17Q39 28 37 43Z',plate,lo,1.7)
      +p('M38 60Q19 58 11 41L24 48Q16 38 17 25Q27 41 35 39Z',mid)
      +p('M35 57Q24 52 20 35Q27 43 32 44L30 33Z',hi)
      +l('M6 35Q12 51 23 55M15 14Q17 26 27 30',lit,1.35);
    const crownD='M25 14L36 21L36 8L44 17L48 4L53 17L61 8L61 21L72 14L66 31Q48 25 30 31Z';
    return twin(wing,96)
      +p('M24 85V80H30V74H36L39 57H57L60 74H66V80H72V85Z',shaft,lo,1.6)
      +p('M29 75H67V80H29ZM23 81H73V85H23Z',rim,lo,1)
      +p('M28 55L40 70H56L68 55Z',plate,lo,1.2)+g.stone(48,69,4.7)
      +ball(48,43,20)
      +p(crownD,shaft,lo,2)
      +twin(p('M25 14L36 21L33 28ZM36 8L44 17L40 25Z',lit)
        +p('M36 8L36 21L40 25Z',mid),96)
      +p('M48 4L42 23L48 26L54 23Z',gem)+p('M48 4L42 23H48Z',lit)
      +p('M29 26Q48 20 67 26L66 32Q48 27 30 32Z',rim,lo,1.2)
      +g.stone(48,25,4.7)+twin(dot(36,27,1.8,lit),96)+g.shine(33,34,5.5);
  }

  function cinderella(g){
    const {hi,mid,lo,lit,shaft,plate,gem,rim}=g;
    const wings=p('M44 24Q29 6 5 9Q9 19 18 19L12 21Q21 29 31 27L25 30L40 33Z',gem,lo,1.5)
      +p('M9 11L30 16L42 26L25 17Z',lit)+l('M16 19Q28 19 39 27M26 27L37 29',lo,1.45);
    const bowl='M16 36Q21 56 34 63L48 70L62 63Q75 56 80 36Z';
    const net=times(7,i=>`M${16+10*i} 37l19 29M${80-10*i} 37l-19 29`);
    return twin(wings,96)+p('M44 25H52L55 40H41Z',shaft,lo)
      +star(48,17,15.3,plate,lo,lit)+g.stone(48,17,4.25)
      +p('M44 60H52L55 74L70 82L65 85H31L26 82L41 74Z',shaft,lo,1.6)
      +p('M27 82H69L65 85H31Z',rim,lo)
      +p(bowl,gem,lo,1.7)
      +twin(p('M18 37L36 62L29 37L41 67L48 37L48 69L33 62Z',lit,null,0,.76)
        +p('M20 37L29 39L34 59Z',mid)+p('M35 38L46 38L41 61Z',lo,null,0,.56),96)
      +g.crop(bowl,l(net,lo,2.25,.75)+l(net,lit,1.04))
      +oval(48,36,33.5,5.5,rim,lo,1.4)+oval(48,35,29.5,2.5,lo,lit,1.1)
      +l('M35 60L31 66M43 65L39 70M57 63L61 68M63 59L66 62',hi,1.7)
      +g.stone(48,68,6.6)+g.shine(20,33,6.3);
  }

  function paintMonster(g){
    const {base,side,lo,hi,lit,mid,plate,rim,shaft,gem}=g;
    const board='M10 46V11H39L44 20L53 13L59 16L74 6L69 18L86 12V46Z';
    const chain=times(5,i=>group(`translate(${i*2.8} ${i*6.8}) rotate(${i%2?-28:12})`,
      oval(0,0,3.45,5.9,'none',base,3.6)+oval(0,0,3.35,5.75,'none',i%2?plate:rim,2.2)));
    const bent='M-25 -1Q-15 -9 1 -6Q7 -2 16 -5L26 -3C33 2 18 8 0 7Q-24 7 -25 -1Z';
    return p('M19 85V58L26 51H70L77 58V85Z',shaft,lo,2)
      +p('M28 83V56H68V83Z',base,mid,1.2)+twin(p('M22 83V60L27 55V83Z',hi)
        +p('M32 81V58L38 55V76Z',plate),96)
      +p('M43 55H53V78L48 82L43 78Z',rim,lo,1.2)
      +p(board,plate,base,2)+p('M15 39V16H38L43 25L52 17L58 23L67 17L62 26L81 19V39Z',side)
      +p('M21 17L42 34L34 16ZM45 31L56 22L51 34ZM58 32L76 21L69 34ZM44 4L53 7L47 14ZM78 4L91 5L83 11ZM4 23L8 32L3 35Z',gem,lo,.84)
      +l('M17 29L28 26L34 32L43 34M55 34L60 29L74 30L81 24M31 36V23H37M61 23H65V34',lit,1.22)
      +twin(at(13,43,chain),96)
      +group('translate(48 41) rotate(12)',p('M-21 0L-16 15L-10 23L-8 11L1 25L10 12L11 20L23 0Z',base,mid,1.8)
        +l('M-17 3L-6 14L0 5L9 17L17 4M-13 15L-6 7L5 19L12 6',hi,1.5)
        +p(bent,'none',base,8)+p(bent,'none',shaft,5.2)+l('M-23 1Q-11 8 4 6T25 -2',lit,1.4))
      +twin(dot(15,15,2,hi,lo),96)+g.shine(68,49,4.4);
  }

  function pointGod(g){
    const {lo,mid,lit,hi,plate,shaft,gem}=g;
    const wing=p('M31 60Q9 59 7 45L13 46Q3 40 3 30L9 33Q2 23 5 13Q13 25 22 26L34 41Z',plate,lo,1.4)
      +p('M6 18Q11 34 27 35L21 29Z',lit)
      +l('M7 35Q13 43 25 43M11 48Q18 53 30 51',lo,2)+l('M8 34Q14 40 24 40M12 48L23 50',hi,1);
    const orbit='M-35 0C-35 -18 35 -18 35 0C35 18 -35 18 -35 0Z';
    return twin(wing,96)+p('M41 64H55L54 74L67 84H29L42 74Z',shaft,lo,1.45)
      +p('M48 6L54 35L85 41L54 48L48 79L42 48L11 41L42 35Z',plate,lo,1.4)
      +dot(48,41,28.7,'none',lo,6)+dot(48,41,28.7,'none',plate,3.9)
      +group('translate(48 41) rotate(35)',l(orbit,gem,2.8))
      +group('translate(48 41) rotate(-31)',l(orbit,plate,3.4))
      +g.ball(48,41,17,16)
      +group('translate(48 41) rotate(-31)',l('M-35 0C-35 18 35 18 35 0',lo,5)
        +l('M-35 0C-35 18 35 18 35 0',gem,3)+dot(20,10.5,3.7,lit,mid,1.4))
      +p('M48 2L54 13L48 22L42 13Z',shaft,lo,1.3)+g.stone(48,13,3.65)
      +twin(g.stone(19,41,3.65),96)+g.stone(48,70,4.2)+g.shine(35,17,5);
  }

  function sixthMan(g){
    const {lo,mid,hi,lit,base,plate,shaft,gem,rim}=g;
    const bolt='M59 5H85L54 34L77 30L28 84L41 48L18 53Z';
    const bench=twin(p('M18 69H28L27 81H34V86H15Z',shaft,lo,1.5),96)
      +p('M12 57H84V67H12Z',shaft,base,1.6)
      +p('M8 68L17 64H79L88 68V73H8Z',rim,lo,1.5)
      +l('M10 68H86',lit,1.85)+twin(dot(18,61,1.6,lo),96);
    return bench+dot(44,35,35,g.glow)
      +p('M7 14L34 26L28 27L38 33L15 25L21 24ZM84 40L94 36L73 53L78 45L70 47L89 28Z',gem)
      +g.ball(44,34,21,17)+p(bolt,plate,base,3)
      +p('M59 5H85L63 14L30 46L18 53ZM41 48L77 30L28 84L54 44Z',gem)
      +p('M85 5L54 34L43 38L63 14ZM28 84L54 44L45 49Z',mid)
      +l(bolt,hi,1.32)+l('M20 51L60 7H78M45 47L72 33',lit,1.7)
      +g.shine(54,34,7);
  }

  function defense(g){
    const {plate,shaft,base,hi,lit,lo,mid,gem}=g;
    const spear=p('M23 81L10 33L4 29L6 12L16 26L14 32L29 80Z',shaft,lo,1.2)
      +p('M6 12L10 33L4 29Z',lit)+l('M7 32L17 29',hi,2)
      +times(4,i=>group(`translate(${11+i*4} ${43+i*9}) rotate(${-16-i*6})`,
        p('M2 7Q-6 4 -6 -7Q1 -4 2 7Z',plate,lo,.88)+l('M-4 -3L1 5',lit,.69)));
    const shield='M48 4Q58 15 80 16L78 41Q76 66 48 81Q20 66 18 41L16 16Q38 15 48 4Z';
    return twin(spear,96)+p('M21 86L31 72H65L75 86Z',shaft,lo,1.8)
      +p(shield,plate,base,2.4)+p('M48 7V77Q75 61 76 39L78 18Q59 17 48 7Z',mid)
      +p('M48 13L58 19L73 22L71 42Q69 61 48 72Q27 61 25 42L23 22L38 19Z',base,lit,1.7)
      +p('M48 14L48 70Q28 58 26 41L24 23L38 20Z',lo)
      +g.ball(48,35,16,0)
      +l('M38 47V39A10 10 0 0 1 58 39V47',base,7)
      +l('M38 47V39A10 10 0 0 1 58 39V47',gem,4.25)
      +p('M33 42H63L61 56L48 65L35 56Z',shaft,base,1.7)
      +p('M35 44H61L60 49H36Z',hi)+dot(48,49,4.1,base)
      +p('M46 50L44.4 58H51.6L50 50Z',base)
      +l('M31 54L48 68L65 54',lit,1.4)+twin(g.stone(22,21,2.8),96)+g.shine(48,8,6);
  }

  function comet(g){
    const {lo,hi,lit,mid,plate,shaft,gem}=g;
    const flight='M16 85Q14 66 31 45L10 58Q25 32 54 22L76 35Q50 50 41 81L38 65L28 85Z';
    const ring=t=>group('translate(48 52) rotate(24)',t);
    return ring(oval(0,0,39,15,'none',lo,8)+oval(0,0,39,15,'none',plate,5.1))
      +p(flight,plate,lo,1.8)+p('M16 85L46 37L32 45L63 20L64 35L44 59L46 47Z',hi)
      +p('M36 81Q42 55 67 40L53 58L48 77L45 70Z',gem,lo)
      +l('M5 47Q20 22 48 17M58 79Q65 57 83 45',mid,2.5)
      +l('M15 42L39 25M18 80Q25 56 49 37M60 70L78 48',lit,1.42)
      +dot(64,25,26,g.glow)+g.ball(64,25,19.5,28)
      +ring(l('M-39 0C-39 20 39 20 39 0',lo,9.5)+l('M-39 0C-39 20 39 20 39 0',shaft,7)
        +l('M-39 0C-39 17 39 17 39 0',lit,1.3)
        +p('M-11 11L-5 7H5L11 11L9 20L-9 20Z',plate,lo,1.6)
        +g.stone(0,14,6.25)+g.stone(-15,13,2.7)+g.stone(15,13,2.7))
      +g.shine(77,12,6.1);
  }

  function dance(g){
    const {lo,mid,hi,lit,plate,rim,shaft,gem,base}=g;
    const laurel=l('M36 80Q5 66 12 27',mid,2.8)+times(6,i=>
      group(`translate(${num(11+i*i*.57)} ${27+i*8.6}) rotate(${-i*10})`,
        p('M0 7Q-9 4 -9 -9Q0 -5 0 7Q0 -3 8 -10Q9 0 0 7Z',plate,lo,.93)
        +l('M0 6L-6 -4M1 4L6 -6',hi,.93)));
    const column=p('M20 12L28 12V72L33 79H16L21 72Z',shaft,lo,1.5)
      +p('M18 16H30L28 22H20ZM18 68H30V73H18Z',rim,lo)+g.stone(24,19,3.4);
    const glass='M30 14H66C66 36 53 34 51 44C51 51 66 54 66 76H30C30 54 45 51 45 44C43 34 30 36 30 14Z';
    return twin(laurel+column,96)
      +p(glass,gem,base,1.7)+p('M33 15H63Q61 32 50 38L48 46L46 38Q34 30 33 15Z',base)
      +p('M35 24Q47 26 61 22L56 31L48 41L41 33Z',plate,hi,.75)
      +oval(48,24,12.7,2.3,hi,mid,.78)+l('M48 36V55',lit,1.84,1,'4 2')
      +l('M33 17Q33 30 43 36M54 52Q62 57 63 67',lit,1.55)
      +dot(48,66,21,g.glow)+g.ball(48,66,13.45)
      +p('M28 62Q48 79 68 62L61 78H35Z',shaft,lo,1.3)
      +l('M29 63Q48 80 67 63',lit,1.5)
      +p('M13 15L16 9H25L31 5H65L71 9H80L83 15ZM14 84L18 76H78L82 84Z',rim,lo,1.7)
      +l('M17 10H79M20 78H76',hi,1.55)+g.stone(48,10,5.35)+g.shine(39,21,5);
  }

  const trophies={
    short_king:shortKing,cinderella,paint_90s:paintMonster,point_god:pointGod,
    sixth_man:sixthMan,def_dynasty:defense,one_and_done:comet,last_dance:dance
  };
  function trophy(id,medal,size){
    if(!has(trophies,id))return '';
    const m=has(metals,medal)?medal:'locked';
    size=positive(size,64);
    const g=foundry(paints(`wt${++tInst}-`),m);
    const halo=g.champ?oval(48,45,48,48,g.glow)
      +dot(48,45,40,'none','#ffb32385',1.1)+dot(48,45,37.5,'none','#fff1a55c',.7)
      +times(24,i=>group(`rotate(${15*i} 48 45)`,p('M47 14L48 0L49 14Z','#ffe98a',null,0,i%2?.36:.66))):'';
    const art=halo+trophies[id](g)+plinth(g)
      +(g.champ?g.shine(18,12,7.8)+g.shine(81,33,5)+g.shine(10,64,4.2)+g.shine(74,88,7.7):'');
    const challenge=typeof WEEKLY_CHALLENGES!=='undefined'&&WEEKLY_CHALLENGES.find(c=>c.id===id);
    const caption=challenge?challenge.name:id.replace(/_/g,' ');
    return `<svg class="pf-trophy pf-medal-${m}" viewBox="0 0 96 112" width="${size}" height="${Math.round(size*112/96)}" xmlns="http://www.w3.org/2000/svg" role="img">`
      +`<title>${caption} · ${m}</title><defs>${g.defs.join('')}</defs>${art}</svg>`;
  }
  return {framed,title,layers,trophy};
})();

function framedAvatar(look, age, size = 88, opts = {}) {
  return PRESTIGE_ART.framed(look, age, size, opts);
}
function prestigeTitleHTML(titleId) {
  return PRESTIGE_ART.title(titleId);
}
function prestigePortraitLayers(a, cosmetics) {
  return PRESTIGE_ART.layers(a, cosmetics);
}
function weeklyTrophySVG(challengeId, medal = 'gold', size = 64) {
  return PRESTIGE_ART.trophy(challengeId, medal, size);
}
