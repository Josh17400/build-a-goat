// ---------- looks ----------
let AVN=0;
const SKINS=[['Porcelain','#f6d3b3'],['Light','#eec19a'],['Tan','#d9a27a'],['Olive','#c68a5b'],['Brown','#a86b43'],['Deep Brown','#8a5233'],['Dark','#6b3e26'],['Ebony','#4a2a1a']];
const HAIRCOL=[['Black','#161616'],['Dark Brown','#3b2416'],['Brown','#6b4226'],['Auburn','#8e3b1f'],['Blonde','#d8b26a'],['Platinum','#ece6d6'],['Red','#b8321f'],['Dyed Blue','#2c5bd8'],['Dyed Pink','#e0559b'],['Dyed Green','#2fa860']];
const HAIRS=['Buzz Cut','Low Fade','360 Waves','Fro','Big Fro','Afro Puff','High-Top Fade','Flat-top','Cornrows','Box Braids','Locs','Locs Bun','Twists','Curly Top','Mohawk','Faux-hawk','Spiky','Side Part','Slicked Back','Man Bun','Mullet','Long & Wavy','Shaved','Bald','Curtains','Pompadour','Bowl Cut','Fade + Line'];
// how high each hairstyle reaches (the y of its top, 0 = the card's top edge). A card scales its player up until the hair
// nears the top, so a buzz cut fills the card as well as a big fro does. A style missing here is treated as tall (not scaled).
const HAIR_TOP={
  'Buzz Cut':29.5,'Low Fade':27,'360 Waves':28.5,'Fro':12.25,'Big Fro':4.25,'Afro Puff':4,'High-Top Fade':11.5,
  'Flat-top':20.5,'Cornrows':27,'Box Braids':24.5,'Locs':18.75,'Locs Bun':7.25,'Twists':18.75,'Curly Top':19.25,
  'Mohawk':8.5,'Faux-hawk':18.5,'Spiky':15.5,'Side Part':22,'Slicked Back':24.25,'Man Bun':13.25,'Mullet':23.75,
  'Long & Wavy':22,'Shaved':30.75,'Bald':30.75,'Curtains':22.75,'Pompadour':16,'Bowl Cut':23.5,'Fade + Line':27
};
const FACIAL=['Clean','Stubble','Mustache','Goatee','Chin Strap','Full Beard','Big Beard','Soul Patch'];
const FACES=['😐 Focused','😁 Goofy grin','😤 Mean mug','😎 Too cool','😏 Smirk','😡 Fired up','😉 Wink'];
const HEADW=['None','Headband','Ninja Headband','Pre-wrap','Goggles','Face Mask'];
const ARMS=['None','Shooter Sleeve','Both Sleeves','Arm Bands','Tattoo Sleeve','Ink + Sleeve'];
const JEWEL=['None','Stud Earring','Hoop Earring','Chain','Studs + Chain'];
const GUARD=['None','Clear','Black','Team Color'];
const JERSEYS=[['Orange','#ff8a1f'],['Royal','#2b6cff'],['Red','#e63946'],['Teal','#2a9d8f'],['Purple','#7b3fb0'],['Gold','#e0a815'],['Green','#1f8a4c'],['Black','#1f1f1f'],['White','#f2f2f2'],['Navy','#1d2b57']];
const TRIMS=[['White','#ffffff'],['Black','#111111'],['Gold','#f2c14e'],['Silver','#b9c2cc']];
const JSTYLE=['Tank','Throwback Stripes','Shooting Shirt','Pinstripes','Side Panels','Sash'];
// face features (2026-11). A look saved before these existed has none of them and draws as it always did:
// each defaults to its first option. They are never rolled with the dice (see randLook).
const FSHAPE=['Oval','Round','Square','Long','Heart','Strong Jaw'];
const EYES=['Round','Almond','Wide','Hooded'];
const EYECOL=[['Dark Brown','#3b2414'],['Brown','#6b4423'],['Hazel','#8a6a2f'],['Green','#3f7d4e'],['Blue','#3a6ea8'],['Gray','#6f7d8a']];
const BROWS=['Classic','Thick','Thin','Slit'];
const NOSES=['Classic','Wide','Button','Long','Round'];
const MARKS=['None','Freckles','Beauty Mark','Brow Scar','Cheek Scar','Eye Black','Nose Strip','Bandage'];
const LOOKS=[['skin','Skin',()=>SKINS.map(x=>x[0])],['hair','Hair',()=>HAIRS],['hc','Hair Color',()=>HAIRCOL.map(x=>x[0])],['fh','Facial Hair',()=>FACIAL],['face','Expression',()=>FACES],['head','Headwear',()=>HEADW],['arms','Arms',()=>ARMS],['jew','Jewelry',()=>JEWEL],['guard','Mouthguard',()=>GUARD],['jer','Jersey',()=>JERSEYS.map(x=>x[0])],['trim','Trim',()=>TRIMS.map(x=>x[0])],['js','Uniform',()=>JSTYLE],
  ['fs','Face Shape',()=>FSHAPE,1],['ey','Eyes',()=>EYES,1],['ec','Eye Color',()=>EYECOL.map(x=>x[0]),1],['br','Brows',()=>BROWS,1],['no','Nose',()=>NOSES,1],['mk','Marks',()=>MARKS,1],['bc','Beard Color',()=>['Match Hair',...HAIRCOL.map(x=>x[0])],1]];
function randLook(){const L={num:ri(0,99)};for(const[k,,o,derived]of LOOKS)if(!derived)L[k]=ri(0,o().length-1);
  if(R()<.45)L.fh=ri(0,1);if(R()<.55)L.head=0;if(R()<.7)L.guard=0;if(R()<.5)L.jew=0;if(R()<.4)L.arms=0;if(R()<.75)L.hc=ri(0,3);if(R()<.6)L.js=0;if(TRIMS[L.trim][0]===JERSEYS[L.jer][0])L.trim=(L.trim+1)%TRIMS.length;return faceFeatures(L);}
// face features for a rolled look, from its own numbers (no dice). Most faces carry no mark, classic brows and dark eyes.
function faceFeatures(L){const r=makeRng(seedFrom(LOOKS.filter(x=>!x[3]).map(x=>L[x[0]]).join('.')+'#'+L.num)),n=a=>Math.floor(r()*a.length);
  L.fs=n(FSHAPE);L.ey=n(EYES);L.no=n(NOSES);L.ec=r()<.55?ri0(r,2):n(EYECOL);L.br=r()<.6?0:n(BROWS);L.mk=r()<.62?0:n(MARKS);if(L.bc==null)L.bc=0;return L;}
const ri0=(r,k)=>Math.floor(r()*k);
const hx6=h=>/^#[0-9a-f]{3}$/i.test(h)?'#'+[...h.slice(1)].map(c=>c+c).join(''):h; // '#fff' -> '#ffffff' so colour maths never misreads short hex
function shade(hex,f){const n=parseInt(hx6(hex).slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.round(clamp(f<0?v*(1+f):v+(255-v)*f,0,255)));return'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');}


// Portrait coordinates are in the 120 × 140 viewBox. Keep drawing local to each SVG
// so a whole grid can use different colours and clips in the same document.
function portraitArt(){
  const prefix='av'+(++AVN)+'-',defs=[];
  const add=make=>{const id=prefix+defs.length;defs.push(make(id));return `url(#${id})`;};
  const gradient=(colors,attrs='x2="0" y2="1"')=>add(id=>
    `<linearGradient id="${id}" ${attrs}>`+colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')+'</linearGradient>');
  const path=(d,fill,attrs='')=>`<path d="${d}" fill="${fill}"${attrs?' '+attrs:''}/>`;
  const edge=(c,w)=>`stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`;
  const line=(d,c,w,o=1,dash)=>path(d,'none',edge(c,w)+` stroke-linecap="round" opacity="${o}"`+(dash?` stroke-dasharray="${dash}"`:''));
  const dot=(x,y,r,c,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
  const clip=d=>add(id=>`<clipPath id="${id}">${path(d,'#fff')}</clipPath>`);
  const inside=(ref,body)=>`<g clip-path="${ref}">${body}</g>`;
  const move=(body,t)=>`<g transform="${t}">${body}</g>`;
  // Absolute M/L/Q/C point pairs only. Use a group transform for relative paths.
  const mirror=d=>d.replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,x,y)=>`${+(120-x).toFixed(2)} ${y}`);
  const pair=d=>d+' '+mirror(d);
  return {defs,add,gradient,path,edge,line,dot,clip,inside,move,mirror,pair};
}
function portraitMix(a,b,t){
  const rgb=h=>[1,3,5].map(i=>parseInt(hx6(h).slice(i,i+2),16)),B=rgb(b);
  return '#'+rgb(a).map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');
}
function portraitLight(h){
  const n=parseInt(hx6(h).slice(1),16);
  return (.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255;
}
function portraitPalette(L,age){
  const color=(a,i)=>a[i][1],mix=portraitMix,light=portraitLight;
  const sk=color(SKINS,L.skin),jc=color(JERSEYS,L.jer),tc=color(TRIMS,L.trim);
  const dyed=L.hc>=7,grey=clamp((age-30)/16,0,1),base=color(HAIRCOL,L.hc);
  const natural=dyed?'#29232a':base;
  const mature=c=>mix(c,'#c4c6ce',grey*(light(c)>.65?.36:.56));
  // Separate the natural colour first so it greys continuously through the 30s.
  const separate=c=>{
    if(light(c)>.46||Math.abs(light(c)-light(sk))>.12)return c;
    return shade(c,clamp((light(sk)-.095)/Math.max(light(c),.01)-1,-.67,0));
  };
  const hc=dyed?base:mature(separate(base)),fc=mature(separate(L.hc===6?'#973f25':natural));
  const bcIdx=Number.isInteger(L.bc)&&L.bc>=1&&L.bc<=HAIRCOL.length?L.bc:0;
  const bcRaw=bcIdx?color(HAIRCOL,bcIdx-1):null,bcDyed=bcIdx>7;
  const beardColor=bcIdx?(bcDyed?bcRaw:mature(separate(bcRaw))):fc;
  const beardGrey=bcDyed?0:grey;
  const brow=shade(fc,light(fc)>.55?-.54:-.24);
  const ink=mix(sk,'#160c12',.82),shadow=mix(shade(sk,-.23),'#882f30',.14);
  const rim=mix(shade(sk,-.49),'#421d25',.28);
  const contrast=(c,b,amount=.22)=>Math.abs(light(c)-light(b))>amount?c:light(b)>.48?'#202034':'#fff6db';
  return {sk,jc,tc,hc,fc,beardColor,beardGrey,dyed,grey,ink,shadow,rim,contrast,light,mix,
    brow:Math.abs(light(brow)-light(sk))<.12?shade(sk,-.65):brow};
}

// Two cubic segments from the right temple to the chin. Insets and extensions
// use the same control points, anchored at the ears, even on a square jaw.
function portraitJaw(fs){
  const [x1,y1,x2,y2,x3,y3,x4,y4,x5,chinY]=[
    [83,69,78.8,77,71,81.6,67.5,83.7,64,84.8],
    [84,68,80.6,76,73,80,69,82.1,64.6,83.6],
    [83,69,82.4,76,77.8,79.4,73.4,82.6,66.3,84.5],
    [83,70,79,78.5,70.6,84.1,67.4,86.3,64,87.8],
    [83,68.6,77,75,69,81.3,64.8,84.6,63.2,86.1],
    [83.6,68,82,76.6,76.5,81,71.2,85.2,67.6,86.2]
  ][fs||0];
  const right=[[83,58],[x1,y1],[x2,y2],[x3,y3],[x4,y4],[x5,chinY],[60,chinY]];
  const contour=(inset=0,drop=0)=>{
    const pts=right.map(([x,y])=>[+(60+(x-60)*(1-inset/23)).toFixed(2),+(y+(y-58)*drop/(chinY-58)).toFixed(2)]);
    const left=pts.slice(0,-1).reverse().map(([x,y])=>[+(120-x).toFixed(2),y]);
    return 'C'+pts.slice(1).concat(left).map(p=>p.join(' ')).join(' ');
  };
  const faceD=`M37 58 A23 26.5 0 0 1 83 58 ${contour()}Z`;
  return {faceD,chinY,contour,right};
}
function avatar(L,age,size,bg,opts){
  return drawPortrait(L,age??18,size||90,bg,[0,0,120,140],opts);
}
// Missing fields on older saves select option zero. Keep the original modulo
// behaviour for surplus indices without writing any defaults into the save.
const portraitOptions=LOOKS.map(([key,,options])=>[key,options().length]);
function drawPortrait(look,age,size,bg,box,opts){
  look=look||{};
  const L={num:clamp(Math.round(+look.num||0),0,99)};
  for(const [key,n] of portraitOptions)L[key]=Math.max(0,look[key]|0)%n;
  if(look.bc!=null&&(!Number.isInteger(+look.bc)||+look.bc<0||+look.bc>HAIRCOL.length))L.bc=0;
  const art=portraitArt(),palette=portraitPalette(L,age),jaw=portraitJaw(L.fs);
  const {defs,clip,inside,move,path,edge,add}=art,{jc,light}=palette;
  const st=HAIRS[L.hair],f=L.face,hw=L.head,fh=age<17&&L.fh>1?1:L.fh;
  const frame=(opts&&(opts.frame||opts.physicalFrame))||(typeof S!=='undefined'&&S&&S.frame)||'Balanced';
  const a={...art,...palette,...jaw,L,age,st,f,hw,fh,frame,skinClip:clip(jaw.faceD)};
  const {back,front}=portraitHair(a);
  const {body,jewels}=box[1]+box[3]<77?{body:'',jewels:''}:portraitUniform(a);
  const {ties,gear}=portraitHeadwear(a);
  const pCos=opts&&Array.isArray(opts.cosmetics)&&opts.cosmetics.length&&typeof prestigePortraitLayers==='function'?prestigePortraitLayers(a,opts.cosmetics):null;
  const pBehind=pCos&&typeof pCos==='object'?(pCos.behind||''):'';
  const pMid=pCos&&typeof pCos==='object'&&box[1]+box[3]>=77?(pCos.mid||''):'';
  const pFront=pCos?(typeof pCos==='string'?pCos:(pCos.front||'')):'';
  const player=pBehind+body+pMid+back+ties+portraitSkin(a)+portraitFeatures(a)+portraitBeard(a)+front+gear+jewels+pFront;
  let card=player;
  if(bg){
    const fit=+clamp(134/(140-(HAIR_TOP[st]||0)),1,1.14).toFixed(3);
    const rounded='M16 0 H104 Q120 0 120 16 V124 Q120 140 104 140 H16 Q0 140 0 124 V16 Q0 0 16 0Z';
    const halo=add(id=>`<radialGradient id="${id}" cy=".36" r=".69"><stop stop-color="${shade(jc,light(jc)<.35?.5:.28)}"/><stop offset="1" stop-color="${portraitMix(jc,'#10142a',.87)}"/></radialGradient>`);
    const emblem=`<circle cx="60" cy="57" r="45" stroke="white" stroke-opacity=".09" stroke-width="3" fill="none"/>`
      +path('M0 89 L120 21 V27 L0 95Z M0 100 L120 32 V34 L0 102Z','#fff','opacity=".055"');
    // Scale about the bottom centre so the uniform always reaches the lower edge.
    const pose=move(player,`matrix(${fit} 0 0 ${fit} ${+(60*(1-fit)).toFixed(2)} ${+(140*(1-fit)).toFixed(2)})`);
    card=path(rounded,halo)+inside(clip(rounded),emblem+pose)+path(rounded,'none',edge('#ffffff30',1.8));
  }
  return `<svg viewBox="${box.join(' ')}" width="${size}" height="${Math.round(size*box[3]/box[2])}" style="flex:none"><defs>${defs.join('')}</defs>${card}</svg>`;
}
function portraitSkin(a){
  const {sk,shadow,rim,faceD,skinClip,path,edge,inside,line,pair,gradient,age,light,hw}=a;
  const warm=light(sk)<.38?a.mix(sk,'#e39061',.13):sk;
  const tone=gradient([shade(warm,.15),warm,warm,shadow],'x2=".47" y2="1"');
  const ears=path(pair('M39 56 C34 51 30.4 55 32.7 61.9 Q34 68.5 39.2 66.8Z'),tone,edge(rim,.85))
    +line(pair('M34.4 58 Q36 55.8 37.5 60 Q35.2 60 36 63.3'),rim,1,.72);
  const face=path(faceD,tone,edge(rim,1.15));
  const planes=path('M76 40 Q82 63 74 73 Q70 81 58 89 H86 V40Z',rim,'opacity=".17"')
    +path(pair('M42 66 C45 63 51 64 54 66 Q47 71 42 69Z'),'#ec7756','opacity=".069"')
    +line('M39.5 62 Q40 67 42.5 70','#fff',.92,.13);
  const mature=clamp((age-29)/12,0,1);
  const creases=mature?line(pair('M43.7 60 L41.9 60.4 M44.5 62 L42.8 63 M46 63.1 Q49 65 52 63.6'),rim,.75,mature*.63)
    +line(pair('M53.5 69.7 Q50.6 71.3 50.4 74.4'),rim,.8,mature*.48)
    +(hw&&hw!==4?'':line('M51 45 Q59 43 68 45 M54 47 Q60 46 66 47',rim,.72,mature*.45)):'';
  return ears+face+inside(skinClip,planes+creases);
}

// Each eye is drawn from the outside corner in. Clip the iris to the actual
// eyelids so the gaze stays centred through squints, winks and hooded eyes.
function portraitFeatures(a){
  const {L,f,hw,rim,ink,brow,path,line,edge,dot,move,inside,clip,skinClip}=a;
  const angry=f===2||f===5,ey=L.ey||0,br=L.br||0;
  const eye=right=>{
    const flip=body=>right?move(body,'translate(120 0) scale(-1 1)'):body;
    if(f===6&&!right)return line('M44.2 60.5 Q48.8 56.6 54.9 60 M44.8 60 L43.3 59',ink,1.65);
    const top=angry?'M44.5 57 Q48.8 56.2 55.3 59.1':[
      'M44.7 59.5 C45.8 55.3 53.7 54.9 55.1 59.5',
      'M43.9 59 Q49.4 53.8 55.6 59.7',
      'M44.3 59.5 C45.2 54.3 53.9 54.3 55.5 59.5',
      'M44.3 59 Q49 56.9 55.3 59.4'
    ][ey];
    const bottom=['C53.1 63.7 46.4 63.7 44.7 59.5','Q49.2 64.5 43.9 59','C53.7 64.2 45.7 64.2 44.3 59.5','Q49.7 65 44.3 59'][ey];
    const d=top+(angry?`Q49 ${ey===2?65.8:64.8} 44.5 57`:bottom)+'Z';
    const iris=EYECOL[L.ec||0][1],x=50.15,y=angry?59.2:59.08,r=ey===2?3.16:ey===1?2.51:2.86;
    const pupil=dot(x,y,r,shade(iris,-.45))+dot(x,y+.12,r-.44,iris)
      +dot(x,y-.22,r*.56,'#16141e')+dot(x+(right?.93:-.93),y-(ey===3||angry?.25:.81),.78,'#fff');
    return flip(path(d,'#fff8eb',edge(rim,.5))+inside(clip(d),pupil)+line(top,ink,1.04)
      +(ey===3&&!angry?line('M45 56.8 Q49 54.8 53.5 57',rim,.86,.68):''));
  };
  const eyebrow=right=>{
    const tilt=angry?(f===5?21:16):f===1?-10:f===4&&right?-13:f===6&&!right?6:-1;
    const lift=hw===4?-1.9:hw===5?-.75:0;
    const y=(f===1?50.7:(f===4||f===6||f===3)&&right?50.2:52)+lift;
    const h=[1,1.38,.62,1.08][br];
    const full='M-6.7 .8 Q-4 -2.9 1 -1.9 L6.1 -1 Q6.8 .6 5.2 1.6 L-.3 .25 Q-3 -.15 -6.7 .8Z';
    const slit='M-6.7 .8 Q-5.6 -1.2 -3.1 -1.75 L-4 .12Z M-1.45 -2.05 L.8 -2 L6.1 -1 Q6.8 .6 5.2 1.6 L-.3 .25 L-2.6 -.05Z';
    return move(path(br===3&&right?slit:full,brow,edge(brow,.38)),
      `translate(${right?70:50} ${y}) scale(${right?-1:1} 1) rotate(${tilt}) scale(1 ${h})`);
  };
  const eyes=f===3?'':eye(false)+eye(true);
  const [d,tip]=[
    ['M60 61 Q59.6 65.6 57.4 66.9 Q57.6 69.8 63.2 67.8 Q60.7 67.2 60 61','M58.1 65.5 Q55.6 69.9 62.9 67.9'],
    ['M59 62 Q58 66 54.7 66.8 Q54.6 69 57.5 68.5 Q60 70 62.6 68.5 Q65.6 69 65 66.8','M55.4 67.9 Q56.1 69 57.8 68.4 Q60 69.6 62.3 68.4 Q64 69 64.6 67.9'],
    ['M58.9 64 Q58 66 57 66.3 Q60 70.2 63 66.3','M57.8 67 Q60 69.6 62.2 67'],
    ['M60 59 L57.2 68.1 Q60 71.1 63.7 68.4','M59 63.6 L57.4 68.1 Q59.7 70.6 63.6 68.4'],
    ['M59 62 C58.7 65 54.6 66 56.8 68 Q60 70.6 63.2 68 Q65 66 61.1 64','M56.8 66.5 C55.6 69 63 70.1 63.5 67.4']
  ][L.no||0];
  const nose=path(d,rim,'opacity=".16"')+line(tip,rim,1.16,.85)+line('M59.8 66.4 L61 66.5','#fff',.76,.25);
  return inside(skinClip,eyebrow(false)+eyebrow(true)+eyes+nose+portraitMark(a))+portraitMouth(a);
}
function portraitMark(a){
  const {L,path,line,pair,dot,edge,sk,rim,light,ink,move}=a;
  const scar=light(sk)<.49?shade(sk,.47):shade(sk,-.34);
  switch(L.mk){
    case 1:return [[44.3,65],[47,66.6],[49.3,65.1],[45.5,68.4],[51,67.5],[54.4,65.3],[57.3,64.4]]
      .map(([x,y],i)=>[x,120-x].map(xx=>dot(xx,y,i%2?.52:.69,ink,.74)).join('')).join('');
    case 2:return dot(70,68.8,1,ink)+dot(69.8,68.4,.3,'#fff',.5);
    case 3:return line('M46 48.3 L49 55.4',sk,1.8)+line('M46 48.3 L49 55.4',scar,.83);
    case 4:return line('M71 64.9 L76.7 69.7 M73.4 65.5 L72 67 M75.9 67.5 L74.6 69',scar,1);
    case 5:return path(pair('M43.4 64 Q49 65.6 54.3 64 L53.6 67 Q49 68.6 44.1 67Z'),'#201e27',edge('#423541',.45));
    case 6:return path('M53.2 63.1 Q60 61.1 66.8 63.1 L66 66.5 Q60 64.7 54 66.5Z','#fff4df',edge(rim,.59))
      +line(pair('M56.3 63 L56.8 65.2'),'#ceb99f',1);
    case 7:return move(`<rect x="42" y="65" width="10" height="4" rx="1.6" fill="#f8d5a1" ${edge('#865741',.62)}/>`
      +path('M45.4 65.5 H48.6 V68.5 H45.4Z','#cf905e')+dot(43.6,67,.42,rim)+dot(50.4,67,.42,rim),'rotate(-25 47 67)');
    default:return '';
  }
}
function portraitMouth(a){
  const {f,L,fh,ink,rim,path,line,clip,inside,light,jc}=a;
  const guard=L.guard||0;
  if(!guard&&f!==1&&f!==5){
    const d=['M54.5 74.5 Q60.2 76.5 65.5 74.5','','M53.7 76.3 Q60 72.8 66.3 76.3',
      'M54.5 75 Q60.4 76.7 66 74.1','M53.4 75 Q61 77.8 67 73.5','','M52.8 73.9 Q59 80 67.3 73.7'][f];
    return line(d,ink,1.88)+(fh<3?line('M57.8 78.5 Q60 79.1 62.2 78.5',rim,1,.43):'');
  }
  // A shared opening keeps the teeth, tongue and moulded guard behind the lip.
  const [top,bottom,y,angle]=[
    ['M53 74 Q60 72.7 67 74','Q60 81.2 53 74',76,0],
    ['M50.5 72.8 Q60 74.6 69.5 72.8','C66.2 81.9 53.8 81.9 50.5 72.8',76.1,0],
    ['M53.4 75.2 Q60 71.8 66.6 75.2','L66 78.2 Q60 76 54 78.2',76,0],
    ['M53 74.5 Q60 74.2 67 73.4','Q61 81 53 74.5',76.2,-4],
    ['M53 74.6 Q61 74.4 67.5 72.9','Q62 80.9 53 74.6',76.1,-6],
    ['M52.7 76 Q53 71.5 60 71.6 Q67 71.5 67.3 76','C67 83 53 83 52.7 76',74.7,0],
    ['M52.1 73 Q60 74.6 67.9 73','Q60 82.6 52.1 73',76,0]
  ][f];
  const d=top+' '+bottom+'Z',c=['#fff8eb','#b4e6f5','#252533',jc][guard];
  const band=path(`M49 70 H71 V${y-.7} Q60 ${y+1.1} 49 ${y-.7}Z`,c)
    +(guard?line(`M54 ${y-1.3} Q60 ${y-.5} 66 ${y-1.3}`,'#fff',.63,.56)
      +line([56.6,60,63.4].map(x=>`M${x} ${y-1.2} v1.28`).join(' '),light(c)<.3?'#adc6dc':shade(c,-.5),.52,.47):'');
  return path(d,'#451927',a.edge(ink,.98))+inside(clip(d),
    path('M54 81 Q60 75.5 66 81 V83 H54Z','#dc6671')+a.move(band,`rotate(${angle} 60 75)`));
}

// Sample the two jaw cubics for short, staggered hairs. Use fractional lengths
// along the curve so this texture is deterministic and never uses career dice.
function portraitWhiskers({right,pair},rows){
  let d='';
  for(let i=0;i<2;i++){
    const points=right.slice(i*3,i*3+4);
    for(let j=0;j<rows;j++)for(let k=0;k<12;k++){
      if((k*3+j*4+i)%7<2)continue;
      const t=(k+.16+((k*17+j*7)%11)*.067)/12,u=1-t;
      const at=n=>points.reduce((s,p,m)=>s+p[n]*[u*u*u,3*u*u*t,3*u*t*t,t*t*t][m],0);
      const depth=1+1.16*j+((k*7+j*3)%5)*.19;
      const x=at(0)-(at(0)-60)*depth/23,y=at(1)-(at(1)-58)*depth/27;
      d+=`M${x.toFixed(1)} ${y.toFixed(1)} L${(x+.18).toFixed(1)} ${(y+.72).toFixed(1)} `;
    }
  }
  return pair(d);
}
function portraitBeard(a){
  const {fh,f,L,beardColor:fc,beardGrey:grey,light,sk,chinY,contour,skinClip,path,edge,line,inside,gradient,pair,clip}=a;
  if(!fh)return '';
  const deep=shade(fc,-.42),lit=shade(fc,.26),pale=light(fc)>.57;
  const stroke=edge(deep,pale?.84:.58);
  const texture=light(fc)>.55?deep:lit;
  if(fh===1||fh===4){
    const strap=fh===4,inset=strap?2.15:4.1,drop=strap?-3.1:-5.3;
    const d=`M30 58 H90 V94 H30Z M${83-inset} 58 ${contour(inset,drop)}Z`;
    const fill=strap?fc:L.bc?a.mix(sk,fc,.46):a.mix(sk,'#2a1922',.46);
    const fade=a.add(id=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${fill}" stop-opacity="0"/><stop offset=".34" stop-color="${fill}"/></linearGradient>`);
    const whiskers=line(portraitWhiskers(a,strap?1:3),strap?texture:fc,.48,strap?.19:.46);
    return inside(skinClip,path(d,fade,`fill-rule="evenodd" opacity="${strap?1:.54}"`)+whiskers);
  }
  if(fh===7){
    const y=f===5?81.9:f===1?80.6:79.4;
    return path(`M57.6 ${y} q2.4 -.65 4.8 0 l-1.1 1.9 -.54 -.3 -.86 1 -1.3 -.9Z`,fc,stroke);
  }
  const high=f===1||f===5||f===4||f===6;
  const tip=high?72.3:73.7;
  const mustache=path(`M49.9 ${tip} Q53.4 68.8 58.2 69.6 L60 70.3 L61.8 69.6 Q66.6 68.8 70.1 ${tip}
    Q66.4 ${tip-1.1} 63.1 ${tip-.9} L60 ${tip-1.4} L56.9 ${tip-.9} Q53.6 ${tip-1.1} 49.9 ${tip}Z`,fc,stroke)
    +line(pair('M54.4 71.1 L56.8 70.4'),lit,.6,.61);
  if(fh===2)return mustache;
  const beard=gradient([deep,fc,shade(fc,-.16)]);
  const base=f===5?82.5:f===1?81:79.8;
  const flicks=`M54.7 ${chinY-2.5} l1 2 M58.2 ${chinY-1.8} l.5 2 M62 ${chinY-1.6} l-.4 1.9 M65 ${chinY-2.4} l-.8 2`;
  if(fh===3){
    const y=chinY+1.6;
    const d=`M50 ${tip} C48.7 79 51.4 ${y} 60 ${y} C68.6 ${y} 71.3 79 70 ${tip}
      C68.2 73.6 69.6 ${base} 63 ${base+.25} Q60 ${base-.8} 57 ${base+.25} C50.4 ${base} 51.8 73.6 50 ${tip}Z`;
    return path(d,beard,stroke)+line(flicks,texture,.64,.55)+mustache;
  }
  const big=fh===6,drop=big?13:5;
  const d=`M83 58 ${contour(0,drop)} Q39 53.6 40 56.6 C40.8 66 44 70 51 72
    C53 75 50.5 ${base+1} 56.6 ${base} Q60 ${base-1} 63.4 ${base}
    C69.5 ${base+1} 67 75 69 72 C76 70 79.2 66 80 56.6 Q81 53.6 83 58Z`;
  const strokes=pair('M39 61 Q40 69 44 73 M42 69 Q44 74 47 76 M46 76 L48 79 M49 79 Q50 82 52 83');
  const tuft=big?pair(`M45 78 Q46 84 51 88 M50 84 Q52 90 55 ${chinY+8} M56 88 L58 ${chinY+9}`):flicks;
  return path(d,beard,stroke)+inside(clip(d),line(strokes,texture,1.06,.31)+line(tuft,texture,1.14,.3)
    +line(pair('M38.5 61 Q40 72 44 76 M41 67 Q43 75 47 77'),'#e2e2ed',1,grey*.62))+mustache;
}

// The crown, fringe and detail strokes form one clipped silhouette. Long hair
// passes behind the face and in front of the shoulders.
function portraitHair(a){
  const {st,hc,sk,fc,grey,dyed,skinClip,light,mix,contrast,tc,jc,path,edge,line,pair,gradient,move,inside,clip}=a;
  const deep=shade(hc,-.45),bright=shade(hc,.32);
  const salt=dyed?0:grey;
  const sheen=mix(hc,'#adc1ea',.19);
  const paint=gradient([shade(hc,.12),hc,shade(hc,-.32)],'x2=".46" y2="1"');
  const ridge=gradient([sheen,hc,shade(hc,-.28)],'x2=".25" y2=".96"');
  const shine=(d,w=1.2,o=.64)=>line(d,bright,w,o);
  const groove=(d,w=1.1,o=.76)=>line(d,deep,w,o);
  const lock=(d,detail='',c=paint)=>path(d,c,edge(deep,.85))+(detail?inside(clip(d),detail):'');
  const crop=(d,detail='',c=paint)=>{
    const temples=salt?line(pair('M37 51 Q38 45 41 42 M39 50 Q39 46 42 44'),'#ececf7',.93,salt*.75):'';
    return inside(skinClip,move(path(d,'#321728','opacity=".21"'),'translate(0 1.4)'))+lock(d,detail+temples,c);
  };
  const tie=contrast(tc,hc);
  const temple=pair('M35 45 L42 45 L40 59 L35 60Z');
  const fade=(c,end=58)=>{
    const fill=a.add(id=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="42" x2="0" y2="${end}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`);
    return inside(skinClip,path(temple,fill));
  };
  const arch='M36.8 56 C35 34 46.3 27.6 60 27.6 C74 27.6 85 35 83.2 56';
  const frontEdge='L80.2 53 Q79 46 75.4 42 L70 41 Q61 39.4 51 40.8 L44.4 42 Q41 46 39.8 53 L36.8 56Z';
  const curlEdge='L80.6 54 Q80 46 76 45 Q71 45 70 42 Q66 44 62 41.6 Q58 44 54 41.5 Q49 44 46 43 Q42 47 40 46.5 L39.4 54Z';
  const shortEdge='Q78 47 75.6 42 Q70 41.7 67 42.1 Q60 43 53 42.1 L44.4 42 Q42 47 39.5 47Z';
  const stipple=(x0,y0,w,h)=>{
    let d='';
    for(let i=0;i<97;i++){
      const x=x0+((i*37)%97)*w/97,y=y0+((i*i*13+i*3)%101)*h/101;
      d+=`M${x.toFixed(1)} ${y.toFixed(1)} l.25 -.37 `;
    }
    return groove(d,.58,.49);
  };
  const curls=pts=>pts.map(([x,y,r=1],i)=>move(
    path('M-4 1 C-4 -3 1 -4 3.7 -1 Q-.5 -2.6 -2 1 Q-3 2 -4 1Z',bright,'opacity=".36"')
    +groove('M-1 2 Q2 3 3 1',.86,.63),`translate(${x} ${y}) rotate(${i%2?22:-19}) scale(${r})`)).join('');
  const gathered=shine(pair('M43 43 Q44 34 55 29 M51 41 Q51 35 57.4 28 M57 39 L59 29'),1,.48)
    +groove(pair('M40 46 Q40 36 50 31 M47 43 Q48 33 56 28 M54 41 Q54 34 58 28'));
  const shadow=mix(sk,dyed?hc:fc,dyed?.6:.39);
  let back='',front='';
  switch(st){
    case 'Buzz Cut':case '360 Waves':case 'Shaved':{
      const wave=st==='360 Waves',shaved=st==='Shaved';
      const d=shaved?'M36.7 57 C37 42 47 31.5 60 31.5 C73 31.5 83 42 83.3 57 L79.4 51 L76 43 Q60 41 44 43 L40.6 51Z':
        `M37 53 C36 38 45 ${wave?29:30} 60 ${wave?29:30} C75 ${wave?29:30} 84 38 83 53 L79 50 L76 43 Q60 41.7 44 43 L41 50Z`;
      const waves=[31,34,37,40,43,46].map(y=>{
        const d=`M36 ${y+4} Q43 ${y-2} 49 ${y} T61 ${y} Q68 ${y-2.7} 75 ${y+.5} L84 ${y+4}`;
        return move(groove(d,1.8,.68),'translate(0 1)')+shine(d,1,.53);
      }).join('');
      const cap=shaved?shadow:wave?hc:mix(hc,sk,.13);
      front=fade(cap)+(shaved?inside(skinClip,path(d,shadow)+inside(clip(d),stipple(38,32,44,19))):
        crop(d,(wave?waves:stipple(38,30,44,20))+shine('M43 38 Q48 31 59 31.5',1.4,.45),
          gradient([shade(cap,.12),cap,shade(cap,-.29)])));
      break;
    }
    case 'Low Fade':case 'Fade + Line':{
      const d='M39.5 47 C36 35 46 27.6 60 27.6 C74 27.6 84 35 80.5 47 '+shortEdge;
      const slash='M65 30 Q73 31.6 78 37 L73 36.6 L81 43.8';
      front=fade(dyed?fc:hc)+crop(d,stipple(39,27,42,18)+shine('M44 35 Q51 28 65 30',1.55,.42)
        +(st==='Fade + Line'?groove(slash,2.6)+line(slash,contrast(sk,hc,.13),1.28):''));
      break;
    }
    case 'Fro':case 'Big Fro':{
      const big=st==='Big Fro';
      const crown=big?`M36.8 56 Q26 61 26 52 Q18 48 23 40 Q18 34 24 29 Q22 21 30 20 Q31 12 39 13
        Q43 5 51 8 Q57 2 64 7 Q73 4 78 12 Q86 10 89 19 Q98 19 96 28 Q103 32 99 39 Q104 47 96 51 Q95 60 83.2 56`:
        `M36.8 56 Q30 59 30 51 Q24 48 28 41 Q24 35 30 31 Q28 24 36 23 Q38 16 45 18 Q49 11 57 15
        Q64 10 70 16 Q78 13 81 21 Q89 19 90 28 Q97 31 93 38 Q98 45 91 49 Q90 58 83.2 56`;
      const tufts=[[34,36],[41,28,1.1],[51,24],[61,21,1.3],[72,25],[82,29],[88,39],[45,38],[57,33],[68,36],[78,41]];
      if(big)tufts.push([29,27],[41,18],[53,13],[67,12],[81,19],[92,32],[29,46],[92,47]);
      front=crop(crown+curlEdge,curls(tufts)+path('M17 31 Q30 53 43 39 Q48 43 56 39 Q72 43 80 34 Q94 32 90 14 L110 16 V64 H14Z',deep,'opacity=".32"'),ridge);
      break;
    }
    case 'Afro Puff':case 'Man Bun':case 'Locs Bun':{
      const puff=st==='Afro Puff',locs=st==='Locs Bun';
      const bun=puff?'M50 27 Q43 25 45 19 Q41 13 48 11 Q49 5 56 7 Q60 2 66 7 Q73 5 73 12 Q80 16 75 21 Q74 28 67 28Z':
        locs?'M49 29 C39 22 44 11 51 11 Q57 5 64 10 C77 8 81 22 71 29Z':'M52 29 C44 25 48 16 55 16 C62 10 75 17 70 25 L66 30Z';
      const wrap=puff?curls([[51,16],[60,12],[69,14],[57,22],[67,21]]):
        locs?groove('M42 19 Q55 12 64 7 M43 26 Q68 18 71 7 M49 29 Q70 22 76 14 M55 10 Q47 16 49 26 M69 13 Q78 22 66 29',2.3)
          +shine('M46 20 Q61 14 64 9 M51 26 Q69 19 72 13 M63 26 L70 22',1.3):
          shine('M51 21 Q56 15 66 18 M53 25 Q58 19 68 21')+groove('M52 17 Q66 20 67 26 M49 26 Q63 18 71 24');
      back=lock(bun,wrap,ridge);
      front=crop(arch+frontEdge,gathered+(locs?groove(pair('M42 47 Q44 36 53 29 M50 43 Q52 34 56 29 M58 40 L59 29'),2):''))
        +line('M53 27 Q60 25.5 67 27',deep,3.8)+line('M53 27 Q60 25.5 67 27',tie,2);
      break;
    }
    case 'High-Top Fade':case 'Flat-top':{
      const high=st==='High-Top Fade',d=(high?
        `M39.5 47 C36 39 35 24 36 19 Q35 15 40 15 Q44 11 49 13 Q52 11 56 12.8 Q61 11 66 13
        Q70 11 74 13 Q80 12 82 16 Q86 16 84 23 Q84 39 80.5 47`:
        'M39.5 47 Q36 37 36 25 Q36 21 40 21 H80 Q84 21 84 25 Q84 37 80.5 47')+shortEdge;
      front=fade(dyed?fc:hc)+crop(d,stipple(35,12,50,30)
        +path('M35 19 Q36 31 43 43 H36Z M85 16 Q79 32 77 45 H86Z',deep,'opacity=".56"')
        +(high?curls([[42,20],[51,17],[62,18],[74,17],[79,24],[46,29],[56,26],[68,28],[59,36],[75,35]]):
          path('M35 20 H85 V25 Q60 27 35 25Z',bright,'opacity=".39"')+shine('M40 25 Q60 26.8 80 25',.9)),ridge);
      break;
    }
    case 'Curly Top':{
      const d='M39 47 Q34 42 37 38 Q33 32 40 30 Q40 24 47 25 Q49 19 56 22 Q62 17 68 23 Q76 20 78 27 Q86 26 84 35 Q89 41 81 47 Q76 48 74 43 Q68 46 66 42 Q61 47 56 43 Q49 46 47 42 Q42 48 39 47Z';
      front=fade(fc)+crop(d,curls([[41,36],[48,30],[55,27],[65,26],[75,30],[80,37],[69,38],[58,36],[49,39]]),ridge);
      break;
    }
    case 'Cornrows':case 'Box Braids':case 'Locs':case 'Twists':{
      const rows=st==='Cornrows',braid=st==='Box Braids',twist=st==='Twists',loc=st==='Locs';
      const d=rows?arch+frontEdge:braid?
        'M36.8 56 C32 38 41 24 60 25 C79 24 88 38 83.2 56'+curlEdge:
        'M36.8 56 Q30 42 35 37 Q32 28 41 28 Q42 21 50 23 Q56 17 62 21 Q69 17 74 24 Q83 23 83 32 Q91 35 83.2 56'+curlEdge;
      let parts='',hatch='';
      for(let i=-3;i<=3;i++){
        const x=i*6.8;
        parts+=`M${60+x} 48 Q${60+x} 30 ${60+x*.49} 19 `;
        for(let y=22;y<=47;y+=loc?5:3.6){
          const dx=+(60+x*(1-.52*((48-y)/29)**2)).toFixed(1);
          hatch+=`M${dx-2} ${y.toFixed(1)} `+(twist?'l4 -2 ':loc?'q2 1.4 4 0 ':'l2 -1.3 2 1.3 ');
        }
      }
      const tips=line(hatch,light(hc)>.58?deep:bright,.77,.53);
      const channels=move(line(parts,rows?mix(sk,hc,.26):deep,rows?1.26:1.55),'translate(3.4 0)');
      front=crop(d,channels+tips+shine('M41 34 Q47 25 60 25',1,.35),ridge);
      if(rows)break;
      const strand=(x,y,bend,i)=>{
        const w=braid?4.15:loc?6.5:5;
        const flow=`M${x+6} 39 Q${x-3} 59 ${x} 70 T${x+bend} ${y}`;
        const end=x+bend;
        const beads=braid?line(`M${end} ${y-2.8} l0 3`,deep,4.6)+line(`M${end} ${y-2.7} l0 2.8`,contrast(tc,jc),3.5):'';
        return line(flow,deep,w+1)+line(flow,i%2?hc:shade(hc,-.15),w)
          +move(line(flow,bright,braid?1:1.3,.56,braid?'1.4 2.3':loc?'5 3':'2.3 2.7'),'translate(-.8 0)')
          +move(line(flow,deep,1.2,.58),'translate(1.3 0)')+beads;
      };
      const ends=braid?[97,103,99,101]:loc?[88,97,93]:[79,86,81];
      back=path('M37 43 Q28 55 34 72 L45 77 H75 L86 72 Q92 55 83 43Z',deep)
        +[0,1].map(right=>move(ends.map((end,i)=>strand(32+i*(braid?5:6),end+(right?i%2?-1:2:0),[-4,-1,2,1][i],i)).join(''),
          right?'translate(120 0) scale(-1 1)':'translate(0)')).join('');
      if(!braid){
        const fringe=twist?'M45 31 Q41 37 45 45 M53 30 L50 42 M62 29 L59 44 M69 29 L71 41 M77 34 L76 45':
          'M40 44 Q40 35 49 29 M51 41 Q49 35 56 28 M64 29 Q71 35 65 44 M72 30 Q81 37 77 45';
        front+=line(fringe,deep,twist?5:6)+line(fringe,hc,twist?3.8:4.8)
          +move(line(fringe,bright,1.1,.64,twist?'2 2.5':'4 3'),'translate(-.7 0)');
      }
      break;
    }
    case 'Mohawk':case 'Faux-hawk':case 'Spiky':{
      const mo=st==='Mohawk',full=st==='Spiky';
      const d=mo?`M53 42 Q48 36 50 23 L54 28 Q52 20 60 9 L61 20 L69 13 Q65 23 68 29 L72 24 Q71 38 66 42 L60 44Z`:
        full?`M37 53 Q36 39 31 33 L41 36 L37 23 L49 30 L49 18 L57 25 L66 16 L65 26 L79 20 L75 32 L88 29 L82 42 L83 53 L79 47 L74 41 L69 43 L64 40 L57 44 L52 41 L44 43Z`:
        'M39 47 Q36 37 39 31 L45 36 L43 26 L52 30 Q56 24 66 19 L63 27 L75 23 L73 31 L81 28 Q85 40 80 48 L74 42 L66 41 L60 44 L53 41 L44 42Z';
      const strokes=mo?'M57 37 Q54 26 59 16 M61 39 Q61 27 66 20 M65 40 L68 32':
        'M44 40 L41 33 M51 38 L47 30 M57 37 L53 25 M59 32 L63 23 M63 36 L73 27 M73 37 L79 34';
      front=fade(fc)+(mo?inside(skinClip,path(arch+frontEdge,mix(sk,fc,.36))):'')
        +crop(d,shine(strokes,1.45)+groove(mo?'M59 39 L60 24 M63 41 L66 31':'M52 41 L48 34 M59 42 L66 29 M71 41 L78 34',1.6),ridge);
      break;
    }
    case 'Side Part':case 'Pompadour':{
      const pomp=st==='Pompadour';
      const d=pomp?`M36.8 56 Q34 45 38 34 Q32 26 44 21 C54 14 78 15 79 25 Q88 31 83.2 56`:
        'M36.8 56 Q33 44 37 35 C37 25 58 18 69 26 Q86 27 83.2 56';
      const edgeD=pomp?'L80 52 Q77 42 72 38 C64 42 49 42 45 38 Q41 44 40 53Z':
        'L80 53 Q78 42 69 37 Q61 43 45 42 L40 53Z';
      const flow=pomp?'M40 31 Q51 16 70 21 M44 33 Q58 22 74 25 M49 36 Q62 29 74 31':
        'M40 36 Q48 26 65 26 M43 38 Q54 35 66 29 M52 39 Q61 37 68 31 M73 31 Q79 35 80 42';
      front=crop(d+edgeD,shine(flow,1.48)+groove(pomp?'M40 34 Q62 47 77 30 M77 32 Q84 39 82 48':'M69 24 Q70 33 68 38 M39 41 Q52 45 66 36',1.5)
        +(pomp?'':line('M69 26 Q69.6 29 69 32',sk,.9)),ridge);
      break;
    }
    case 'Slicked Back':{
      front=crop('M36.8 56 C32 33 44 23 60 25 C75 23 88 32 83.2 56 L80 53 Q79 44 72 39 Q64 38 60 41 Q56 38 48 39 Q41 44 40 53Z',
        shine(pair('M40 43 Q40 33 48 29 M47 38 Q47 31 54 27 M56 37 Q52 31 57 26'),1.44)
        +groove(pair('M43 42 Q41 36 49 30 M52 40 Q48 33 54 29 M59 39 Q56 34 59 26')));
      break;
    }
    case 'Mullet':case 'Long & Wavy':case 'Curtains':{
      const mullet=st==='Mullet',long=st==='Long & Wavy';
      if(long||mullet){
        const tail=long?`M41 33 C27 42 36 55 29 65 C22 77 34 80 26 91 Q23 95 29 102 L30 97
          Q34 104 43 102 L39 98 Q50 98 53 88 L50 40Z`:
          'M39 48 Q35 62 37 72 Q38 85 31 93 L36 91 L34 99 L42 96 L43 101 L52 94 L49 43Z';
        const strands=long?'M35 48 C38 64 25 67 32 79 Q36 85 30 92 M39 69 Q35 74 40 84 Q44 93 37 97':
          'M40 67 Q43 85 36 93 M45 74 Q49 89 42 95';
        back=lock(pair(tail),shine(pair(strands),1.65,.58)+move(groove(pair(strands),2),'translate(2 2)'));
      }
      if(mullet){
        front=crop('M36.8 56 Q35 44 38 38 Q36 33 43 30 L41 27 L51 27 Q54 23 62 25 Q70 22 78 31 L81 30 Q84 38 83.2 56 L79 57 L76 43 L70 41 L69 44 L61 41 L56 45 L55 42 L47 46 L48 42 L43 44 L40 57Z',
          shine('M40 39 Q43 31 54 29 M48 39 L59 29 M60 36 L68 30 M76 34 L79 40')+groove('M42 43 L50 36 M55 43 L61 36 M69 43 L70 38'));
      }else{
        const d=long?'M36 55 Q27 42 37 31 Q44 18 58 25 C75 18 92 32 83.6 55 L79 52 Q76 44 69 42 Q58 40 56 34 Q52 41 44 43 L39 54Z':
          'M36.5 55 C28 35 41 18 60 25 C78 18 92 35 83.5 55 Q77 52 75 43 L74 47 Q61 43 60 35 Q59 43 46 47 L45 43 Q43 50 36.5 55Z';
        front=crop(d,shine(pair('M56 27 Q42 26 37 41 M56 31 Q49 31 42 42'),1.55)
          +groove(pair('M59 25 Q53 38 43 40 M54 27 Q39 31 37 47'),1.25),ridge);
      }
      break;
    }
    case 'Bowl Cut':{
      const d='M36.6 56 Q25 25 60 24 Q95 25 83.4 56 L79 46 L73 46 L72 42 L71 46 L59 45 L56 46 L48 45 L46 43 L46 46 L41 46Z';
      front=crop(d,groove(pair('M40 46 Q37 34 49 28 M46 47 Q42 35 54 28 M54 46 Q51 37 56 26'))
        +shine(pair('M42 38 Q43 32 50 29 M48 39 L51 32 M56 37 L57 31'),1.55),ridge);
      break;
    }
    case 'Bald':
      front=inside(skinClip,line('M45 41 Q49 36 55 35','#fff',2.7,.26)+line('M57.5 34.6 L59 34.4','#fff',1.6,.27));
      break;
  }
  return {back,front};
}

// Bands ride along the hairline. The mask and goggles own their lenses,
// including the tinted version of Too cool. Never stack a second frame.
function portraitHeadwear(a){
  const {hw,st,f,hc,sk,jc,tc,light,contrast,gradient,line,path,pair,edge,inside,clip,dot}=a;
  const cool=f===3;
  let gear='',ties='';
  if(hw>0&&hw<4){
    const ninja=hw===2,thin=hw===3;
    const wide=['Fro','Big Fro','Long & Wavy','Curtains','Bowl Cut','Twists','Locs'].includes(st);
    const x=wide?33.8:36.8,y=thin?48:wide?45.6:46.3,h=thin?4.4:6.5;
    const warp=dy=>`M${x} ${y+dy} C${x+7} ${37+dy} ${113-x} ${37+dy} ${120-x} ${y+dy}`;
    const band=warp(0)+` L${120-x+.48} ${y+h} C${113-x} ${37+h} ${x+7} ${37+h} ${x-.48} ${y+h}Z`;
    const ref=['Shaved','Bald'].includes(st)?sk:hc;
    const c=ninja?contrast(jc,ref,.14):thin?contrast(tc,ref):light(ref)>.66?contrast(jc,ref):'#fff9e9';
    const stripe=contrast(jc,c),rim=shade(c,-.55);
    const fabric=gradient([shade(c,-.24),shade(c,.13),c,shade(c,-.34)],'x2="1" y2="0"');
    const seams=thin?line(pair('M43 41 L44 46 M48 40 L49 45 M54 39 L55 44'),rim,.78,.49):
      ninja?line(warp(5.4),rim,.76,.7)+line(warp(1),'#fff',.56,.51):line(warp(3.3),stripe,2.15);
    gear=path(band,fabric,edge(rim,.91))+inside(clip(band),seams);
    if(ninja){
      const k=120-x;
      ties=path(`M${k-2} 47 Q98 44 104 55 L98 54 L98 58 Q94 52 ${k-2} 51Z`,c,edge(rim,.8))
        +path(`M${k} 48 Q95 53 96 66 L90 62 Q90 54 ${k-3} 51Z`,shade(c,-.17),edge(rim,.8));
      if(st==='Fro'||st==='Big Fro'){gear=ties+gear;ties='';}
      gear+=dot(k,49,3.3,rim)+dot(k-.35,48.6,2.55,c)+line(`M${k-1} 47 l1 2`,'#fff',.72,.5);
    }
  }
  if(hw>=4||cool){
    const mask=hw===5,gog=hw===4;
    const tint=cool?gradient(['#415679','#1a2238','#100f1b']):'#92e5fa';
    const lens=pair(mask?'M42.4 58.5 Q43 53 50 53.6 Q57 53.7 57 58.3 Q56.8 64 50 64 Q43 64 42.4 58.5Z':
      gog?'M42.8 57 Q43 54.4 46 54.4 L54 54.4 Q57.3 54.4 57.3 57.6 L57.3 60.9 Q57 65 53 65 L47 65 Q42.8 65 42.8 61Z':
        'M40.6 55.2 Q49 53.5 57.4 55.5 Q57.5 65.9 49 64.5 Q41.5 64.5 40.6 55.2Z');
    const strap=mask?'M36.8 52 L42.6 53 M38 67 L43 65':'M36.7 54.8 L43 56.7';
    const dark='#191924',accent=contrast(jc,dark);
    gear+=line(pair(strap),dark,mask?2.4:gog?4:2.55);
    if(mask){
      const shell='M40 55 Q40 47 51 46 Q60 44 69 46 Q80 47 80 55 L79 62 Q77 69 71 68 L65 67 Q60 70 55 67 L49 68 Q43 69 41 62Z '+lens;
      gear+=path(shell,'#c1efff','fill-rule="evenodd" fill-opacity=".24" '+edge('#374e66',1.65))
        +line(shell,'#f5ffff',.89,.97)+line(pair('M44 51 Q48 47 56 47 M43 63 Q44 66 48 66'),'#fff',.94,.77);
    }else{
      gear+=line('M56 58 Q60 56 64 58',dark,gog?5:2.6)+line(lens,dark,gog?4:2.15)
        +line(lens,'#6c7993',gog?1.04:.68,.81);
    }
    gear+=path(lens,tint,cool?'':'fill-opacity=".18"');
    const glints=path('M48 53 H52 L44 65 H40Z M52.8 53 H54.6 L46.6 65 H44.8Z M68 53 H72 L64 65 H60Z M72.8 53 H74.6 L66.6 65 H64.8Z','#fff',`opacity="${cool?.26:.1}"`);
    gear+=inside(clip(lens),glints+line(pair('M45 56.3 L52 56.3'),'#effdff',.83,cool?.78:.53));
    if(gog)gear+=line(pair('M38.6 55.8 L40 56.2'),accent,1.3);
  }
  return {ties,gear};
}

function portraitUniform(a){
  const {frame,L,fh,jc,tc,sk,rim,shadow,light,gradient,contrast,edge,line,inside,path,pair,mirror,clip,dot}=a;
  const style=JSTYLE[L.js||0],shirt=style==='Shooting Shirt';
  const w=frame==='Strong'?34:frame==='Lean'?26:30;
  const x=60-w,outer=x-16,strap=x+6,n=50-(w-30)*.25;
  const shoulder=`M${outer} 141 C${outer+1} 114 ${outer+3} 101 ${strap} 95.5 L${n-6} 94 Q${n} 92 ${n} 86 L${n} 77`;
  const bodyD=shoulder+` H${120-n} V86 Q${120-n} 92 ${126-n} 94 L${120-strap} 95.5 C${117-outer} 101 ${119-outer} 114 ${120-outer} 141Z`;
  const muscles=pair(`M${outer} 140 Q${outer+3} 123 ${x-6} 116 L${x-9} 127 Q${x-4} 115 ${x+4} 109 L${x+7} 141Z`);
  const shoulders=pair(`M${outer+5} 114 Q${outer+8} 101 ${strap-1} 98`);
  const base=gradient([shade(sk,.14),sk,shadow],'x2=".28" y2="1"');
  const skin=path(bodyD,base,edge(rim,1.12))+inside(clip(bodyD),
    path(muscles,rim,'opacity=".27"')+line(shoulders,'#fff',2.4,.2)
    +path('M46 78 H74 V92 Q59 100 46 88Z',rim,'opacity=".55"')
    +line(pair('M48 94 L57 100'),rim,1.12,.36)+portraitArms(a,x,outer,shirt));

  // Draw the trim as chosen, with a contrasting keyline for similar colours.
  const cloth=gradient([shade(jc,-.32),shade(jc,.08),jc,shade(jc,-.39)],'x2="1" y2=".1"');
  const key=contrast(tc,jc,.24),seam=shade(jc,-.45),low=key!==tc;
  const piping=(d,width)=>(low?line(d,key,width+1.8,.84):'')+line(d,tc,width);
  const neck=shirt?`M${n-1} 91 Q60 105 ${121-n} 91`:
    `M${n-1} 91 Q${n+1} 101 60 105 Q${119-n} 101 ${121-n} 91`;
  const armhole=`M${strap} 95.5 Q${strap+2} 111 ${x} 117`;
  const right=mirror(armhole).replace('M','L');
  const kit=neck+` ${right} L${120-x} 141 H${x} V117 Q${strap+2} 111 ${strap} 95.5Z`;
  const sleeve=`M${strap+4} 94 C${outer+8} 97 ${outer+2} 104 ${outer} 119 L${x+8} 116 L${strap+9} 95Z`;
  const sleeves=shirt?path(pair(sleeve),cloth,edge(seam,1))+piping(pair(`M${outer+.8} 117 L${x+4} 114.4`),2.15):'';
  let design='';
  if(style==='Throwback Stripes'){
    const stripe=dx=>pair(`M${strap+dx} 94 Q${strap+dx+2} 111 ${x+dx} 118 L${x+dx} 141`);
    design=piping(stripe(5),2.4)+line(stripe(8.2),key,1.1);
  }else if(style==='Pinstripes'){
    design=line(Array.from({length:15},(_,i)=>`M${25+5*i} 91 V141`).join(' '),key,.78,.77);
  }else if(style==='Side Panels'){
    design=path(pair(`M${x-1} 111 L${x+10} 119 L${x+6} 141 L${x-1} 141Z`),tc)
      +line(pair(`M${x+3} 111 L${x+12} 118 L${x+8} 141`),low?key:seam,1.5);
  }else if(style==='Sash'){
    design=path('M25 91 H41 L102 136 V148 H98Z',tc,edge(key,1.1))+line('M46 91 L99 130',key,1.3);
  }
  const pipingD=shirt?line(pair(armhole),seam,1,.66):piping(pair(armhole),5.4);
  const folds=path(pair(`M${x} 117 L${x+8} 127 L${x+1} 123 L${x+6} 140 L${x} 141Z`),'#100e31','opacity=".23"');
  const torso=path(kit,cloth,edge(seam,1.16))+inside(clip(kit),design+folds+pipingD+piping(neck,5.8)
    +line(pair(`M${strap+3} 97 L${n-3} 94`),'#fff',1,.39));
  const numColor=light(jc)>.57?'#16172a':'#fffaf0',numEdge=light(jc)>.57?'#fff8e8':'#121425';
  const number=`<text x="60" y="133" text-anchor="middle" font-size="24" font-weight="800" font-family="'Barlow Condensed','Bebas Neue',system-ui,sans-serif" fill="${numColor}" ${edge(numEdge,1.6)} paint-order="stroke">${L.num}</text>`;
  const metal=light(jc)>.57||tc==='#f2c14e'?'#e5f2ff':'#ffc655',bevel=shade(metal,-.54);
  const y=fh===6?108:104;
  const chainD=`M${n+.5} 89 Q${n+1} 100 60 ${y} Q${119-n} 100 ${119.5-n} 89`;
  const chain=L.jew>=3?line(chainD,bevel,2.6)+line(chainD,metal,1.44)
    +line(chainD,'#fff',.85,.88,'.6 2')
    +dot(60,y+2.2,2.74,bevel)+dot(60,y+2,2.05,metal)+dot(59.3,y+1.3,.65,'white'):'';
  const jewels=[1,4].includes(L.jew)?[35.6,84.4].map(x=>dot(x,65,1.94,'#647386')+dot(x,65,1.42,'#e8faff')+dot(x-.37,64.45,.76,'#fff')).join(''):
    L.jew===2?[35.6,84.4].map(x=>`<circle cx="${x}" cy="67.6" r="2.57" fill="none" stroke="#724414" stroke-width="2.2"/><circle cx="${x}" cy="67.6" r="2.57" fill="none" stroke="#ffd269" stroke-width="1.32"/>`).join(''):'';
  return {body:skin+sleeves+torso+number+chain,jewels};
}
function portraitArms(a,x,outer,shirt){
  const {L,sk,tc,contrast,light,path,gradient,line,pair,mirror,edge}=a;
  const sleeve=`M${outer-2} 109 Q${x-4} 110 ${x+3} 118 L${x+6} 142 L${outer-2} 142Z`;
  const cuff=`M${outer} 111 Q${x-5} 112 ${x+2} 120`;
  const shooter=both=>{
    const d=both?pair(sleeve):sleeve,c=both?pair(cuff):cuff;
    const chevron=`M${x-12} 131 L${x-6} 135 L${x-3} 131`;
    return path(d,gradient(['#393948','#101222','#252935']),edge('#16162a',1.1))+line(c,'#717a92',1.2)
      +line(both?pair(chevron):chevron,'#68718a',1.2);
  };
  if(L.arms===1||L.arms===2)return shooter(L.arms===2);
  if(L.arms===3){
    const y=shirt?127:121;
    const band=pair(`M${outer-2} ${y} Q${x-6} ${y+3} ${x+4} ${y}`);
    return line(band,contrast(tc,sk),8)+line(band,tc,6.3)+line(band,shade(tc,-.3),.95);
  }
  if(L.arms===4||L.arms===5){
    const ink=light(sk)<.34?'#9cabc1':'#272039';
    const d=`M${x-12} 115 L${x-4} 111 L${x+1} 115 L${x-4} 119Z M${x-13} 119 L${x-4} 124 L${x+1} 120
      M${x-15} 123 L${x-5} 128 L${x+1} 124 M${x-17} 126 L${x-8} 131 L${x-6} 140 L${x-3} 131 L${x+1} 128 M${x-15} 131 L${x-10} 139`;
    return line(mirror(d),ink,1.68,.86)+(L.arms===5?shooter(false):'');
  }
  return '';
}
