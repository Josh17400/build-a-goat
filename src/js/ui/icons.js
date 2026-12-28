// ---------- custom icon set (replaces every emoji in the UI) ----------
// Build the enamel layers once. All paint lives on the shapes, so copies are independent.
const PIN_ART=(()=>{
  const core={}, styles={}, crests={};
  const shadow='#100f1b', bronze='#783509', amber='#ee870e', gold='#ffc330',
    light='#ffe885', ivory='#fffbd5', white='#fff', ink='#101a30',
    steel='#6c819e', silver='#c8def4', ice='#edfbff', cyan='#60f5ff';

  function paint(fill,stroke='none',width=0,opacity=1){
    return `fill="${fill}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"`;
  }
  const path=(d,...colors)=>`<path d="${d}" ${paint(...colors)}/>`;
  const line=(d,color,width,opacity)=>path(d,'none',color,width,opacity);
  const circle=(x,y,r,...colors)=>`<circle cx="${x}" cy="${y}" r="${r}" ${paint(...colors)}/>`;
  const rect=(x,y,w,h,r,...colors)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${paint(...colors)}/>`;
  const group=(transform,art)=>`<g transform="${transform}">${art}</g>`;
  const mirror=art=>group('translate(24 0) scale(-1 1)',art);
  const pair=art=>art+mirror(art);
  // Place a motif drawn around (12,12) at a new center.
  const inset=(art,x,y,size)=>group(`translate(${x} ${y}) scale(${size}) translate(-12 -12)`,art);
  const glint=(x,y,r,color=white)=>group(`translate(${x} ${y}) scale(${r})`,
    path('M0 -1Q.11 -.12 1 0Q.13 .11 0 1Q-.11 .12 -1 0Q-.12 -.11 0 -1Z',color));

  // Shared dies for precious metals and cut stones.
  function star(face,shine,shade,edge){
    const shape='M12 1.6L15.2 8.1 22.5 9.1 17.2 14.3 18.5 21.6 12 18.1 5.5 21.6 6.8 14.3 1.5 9.1 8.8 8.1Z';
    return path(shape,shade,shadow,2.3)+path(shape,face,edge,1.1)+
      path('M12 12L12 1.6 8.8 8.1ZM12 12L1.5 9.1 6.8 14.3ZM12 12L5.5 21.6 12 18.1ZM12 12L18.5 21.6 17.2 14.3ZM12 12L22.5 9.1 15.2 8.1Z',shade)+
      path('M12 12L8.8 8.1 1.5 9.1ZM12 12L12 1.6 15.2 8.1ZM12 12L6.8 14.3 5.5 21.6Z',shine)+
      line('M2 9.1L8.8 8.1 12 1.6',ivory,1.15);
  }
  core.starFill=star(gold,light,'#d66a08','#ffb523');

  function jewel(table,left,right,tip){
    const shape='M6 3.6H18L22.6 9.4 12 21.3 1.4 9.4Z';
    return path(shape,tip,ink,2)+path(shape,right,table,1.1)+
      path('M1.4 9.4L6 3.6 8 9.4ZM12 3.6H18L16 9.4Z',left)+
      path('M6 3.6H12L8 9.4ZM12 3.6L16 9.4H8ZM18 3.6L22.6 9.4H16Z',table)+
      path('M8 9.4L12 3.6 16 9.4Z',cyan)+
      path('M1.4 9.4H8L12 21.3Z',right)+path('M16 9.4H22.6L12 21.3Z',tip)+
      path('M8 9.4H16L12 21.3Z',left)+path('M8 9.4H12V21.3Z',table,'none',0,.48)+
      line('M2 9.4H22M6 3.6H14',ice,.95)+glint(7,6.5,3);
  }
  core.gem=jewel('#abfaff','#099efd','#1052d5','#242483');
  const diamond=jewel(white,'#69dfff','#299bde','#2f52a8');

  function bezel(face,outer=gold,high=ivory,low=bronze){
    return circle(12,12.5,10.9,low,shadow,1)+circle(12,11.7,10.5,outer)+
      path('M1.5 11.7A10.5 10.5 0 0 1 19 3.9L4.3 18.8A10.5 10.5 0 0 1 1.5 11.7Z',high,'none',0,.65)+
      path('M3.8 18.2Q13 24 21.9 8.2A10.5 10.5 0 0 1 3.8 18.2Z',low,'none',0,.58)+
      circle(12,11.7,8.35,face,low,1.2)+line('M3 9A9.5 9.5 0 0 1 10 2.4',high,1.5)+
      line('M13 20.6Q18.5 20 20.5 14.8',outer,1.15);
  }
  core.gtp=bezel('#a94c09')+
    path('M4.2 11.7Q8 19 19.8 9.8A7.9 7.9 0 1 1 4.2 11.7Z','#dd740c')+
    inset(core.starFill,12,11.9,.64)+glint(5.2,5.1,2.9,ivory);

  const horn=path('M12 7C10 -1.5 1.1 1.1 1 8.6C.9 13 4.6 15.7 7.4 13.1C3.5 12.4 4.8 5.2 7.9 7.2L9 10Z','#ca640f',shadow,1.35)+
    path('M11.4 6.3C8.9 .1 1.2 2 1.1 8.8Q1.2 12.1 4.7 13.5C1 9.3 5.4 1.1 9.1 7.9Z',gold)+
    line('M2 7.4Q3.4 1.9 8.2 3.2',ivory,1.25)+
    line('M6 3.8L6.5 5.8M3.1 5.5L4.9 6.6M2 8.6L4 8.8',bronze,.95);
  const ram=pair(horn)+
    path('M12 6L16.4 7 17.5 10 20 9 16.9 14.1 14.5 19 12 22 9.5 19 7.1 14.1 4 9 6.5 10 7.6 7Z','#211924','#fac15b',1.1)+
    pair(path('M7.6 7L12 8 12 16 10 14 10.7 11Z','#995126')+
      path('M6.7 9.4L10.9 11.6 9.5 13.4 7.6 12.3Z','#ffdb32')+
      path('M7.8 14L10.8 15.6 10.2 18Z','#da8737'))+
    path('M8 6.9L12 6 16 7 12 10Z','#e4a34e')+
    path('M8 6.9L12 6V10Z',light)+path('M12 10L13.4 16H10.6Z','#ffbd4a')+
    path('M10 18L12 19 14 18 12 22Z',gold)+line('M7.7 10.9L9.8 12M16.3 10.9L14.2 12',ivory,1.25);
  core.goat=bezel('#492329','#ef9a2a',light,'#74371e')+ram;

  // Lay out each tooth around the center with a narrower tip than root.
  function teeth(count,root,tip){
    let d='';
    for(let i=0;i<count;i++){
      for(const [offset,r] of [[-.5,root],[-.3,root],[-.22,tip],[.22,tip],[.3,root]]){
        const a=(i+offset)*2*Math.PI/count;
        d+=(d?'L':'M')+(12+r*Math.sin(a)).toFixed(2)+' '+(12-r*Math.cos(a)).toFixed(2);
      }
    }
    return d+'Z';
  }
  const tokenEdge=teeth(14,9.9,11.15);
  core.token=path(tokenEdge,'#c87927',shadow,1.45)+path(tokenEdge,'#cb7620','#ffdc77',.85)+
    path('M2 12A10 10 0 0 1 19 4.9L4.9 19A10 10 0 0 1 2 12Z',light)+
    circle(12,12,8.3,'#681522',bronze,1)+circle(12,12,6.9,'#251728','#ff7652',.85)+
    pair(path('M8.4 6.7Q4.4 9.9 9.7 14.7L11 17.4C6 16.2 2 9 8.4 6.7Z',gold,bronze,.7)+
      path('M8.4 6.7Q5 9.4 7.2 12.4Q3.6 8.5 8.4 6.7Z',ivory))+
    inset(core.starFill,12,11.6,.405)+glint(5.3,5.2,2.5,ivory);

  // Court and championship hardware.
  const seams='M12 2.4V21.6M2.4 12H21.6M5 5.2Q14 12 5 18.8M19 5.2Q10 12 19 18.8';
  core.ball=circle(12,12.4,10.9,'#953019',shadow,1)+circle(12,11.9,10.45,'#fc7318')+
    path('M2.1 15C1 3.4 13 -2 20.1 5.6Q8.7 4.3 2.1 15Z','#ffb12b')+
    path('M3.1 17.1Q17.7 22.5 21.4 7.6A10.36 10.36 0 0 1 3.1 17.1Z','#b83812')+
    group('rotate(-24 12 12)',
      group('translate(0 .52)',line(seams,'#ffb84c',1.65))+
      line(seams,'#411914',1.65)+
      path('M9 6h.9v.9H9ZM13.6 4.8h.9v.9h-.9ZM4.3 9h1v1h-1ZM18 15.6h1v1h-1ZM13.5 18h.9v.9h-.9ZM5.6 14.5h.9v.9h-.9Z','#ab3910')+
      path('M9 5h.9v.9H9ZM4.3 8h1v1h-1ZM17 15.6h1v1h-1ZM18 14.6h1v1h-1ZM4.6 14.5h.9v.9h-.9Z','#ffbc53'))+
    circle(12,12,10.5,'none','#ff943b',.83)+line('M3.9 6.4Q6.1 3.1 10 2.4','#ffe388',1.35);

  const handle='M6.3 5H2.1Q2.2 12.4 8.6 12.4';
  core.trophy=pair(line(handle,bronze,3.2)+line(handle,gold,2.1)+line('M5.3 4.6H1.8L2.3 7',ivory,1))+
    path('M10.4 13H13.6V16L16.5 18H7.5L10.4 16Z',amber,bronze,1.4)+
    path('M10.4 14H12V17.8H8L10.4 16Z',light)+
    path('M5.5 2.6H18.5Q18.5 14.9 12 14.9T5.5 2.6Z',gold,bronze,1.7)+
    path('M14.6 3.3H18.4Q18 14.3 12 14.7Q15.5 11.5 14.6 3.3Z','#c5640a')+
    path('M6 3.5H9L10.1 11.9Q6.4 9.5 6 3.5Z','#ffe461')+
    path('M8 4.5H10L10.7 11.8Q8.6 10.5 8 4.5Z',ivory)+
    rect(4.8,1.6,14.4,3,1.4,light,bronze,.75)+line('M5.7 2.3H13',white,1.15)+
    line('M14.5 12.7Q17.5 10.4 17.9 5.4',gold,1)+
    path('M6.8 17.6H17.2L19 21.7H5Z','#60241b','#cc7d29',1.25)+
    rect(8.4,18.2,7.2,2.8,.6,gold)+line('M8.9 18.7H13.6',ivory,.85)+
    rect(4.2,21.1,15.6,1.55,.7,amber);

  const crownShape='M1.6 6.5L7.5 11 12 3 16.5 11 22.4 6.5 19.7 19.9H4.3Z';
  const crownBand=path(crownShape,bronze,shadow,2)+path(crownShape,gold,light,1)+
    path('M1.6 6.5L7.5 11 5 15.9ZM12 3L16.5 11 12 15ZM22.4 6.5L19.7 19H17.7Z',amber)+
    path('M7.5 11L12 3 10.4 12.4 5.2 14.1Z',ivory)+
    path('M4 15Q12 13 20 15L19.5 20Q12 18.5 4.5 20Z','#ae4f0a')+
    line('M4.3 19.8Q12 18.5 19.7 19.8',gold,2.2)+line('M4.4 19.3L10 18.7',ivory,.95);
  core.crown=path('M3.6 11Q3 4 12 5Q21 4 20.4 11L12 14Z','#b00e32','#ed4659',1)+
    crownBand+pair(circle(2,6.5,1.5,light)+circle(1.7,6,.6,white))+circle(12,3,1.7,gold)+
    circle(11.5,2.4,.7,white)+circle(6.8,16.3,1.6,'#288bff',light,.9)+
    circle(17.2,16.3,1.6,'#1bed9b',light,.9)+pair(circle(6.4,15.8,.6,white))+
    path('M12 11.4L15.1 15 12 18.6 8.9 15Z','#ee143e',light,1.1)+path('M12 12V15H9.7Z','#ffb9b0');

  const column=rect(0,9,3.5,9.4,.6,steel,ink,.65)+
    path('M0 9H2.5V18.4H0Z','#f6ecd7')+line('M.6 10V16',white,.9)+
    line('M1.8 11V17','#b79f81',.65)+rect(-.45,9,4.4,1.5,.5,'#bd893e');
  core.pillars=rect(2.6,17.7,18.8,2.9,.6,'#a8a196',ink,1)+line('M3 18H20.8',ivory,1.35)+
    [3.5,8,12.5,17].map(x=>group('translate('+x+' 0)',column)).join('')+
    rect(1,20,22,2.6,.7,'#a45216')+rect(1,19.9,22,1.5,.55,light)+
    path('M1.4 8L12 1.7 22.6 8V9.4H1.4Z',gold,bronze,1.4)+
    path('M5.7 7.3L12 3.7 18.3 7.3Z','#59383a')+path('M12 3.7L18.3 7.3H12Z','#9e551b')+
    line('M1.6 7.9L12 1.7 22 7.5',ivory,1.35)+line('M2.1 8.8H21.8','#ffdf73',1)+
    circle(12,6.1,1.35,light);

  core.shirt=path('M4.8 3.5L9 1.9Q12 7 15 1.9L19.2 3.5Q18.5 9 21 10L20 22H4L3 10Q5.5 9 4.8 3.5Z','#104cd9','#79caff',1.35)+
    path('M4.8 4L9 2.2 12 7.8 5.4 14.7 3.4 10Z','#338bff')+
    path('M3.3 10L6.2 11.3 7 21.7H4ZM18.6 9.1L20.9 10 20 22H8L17 17Z','#092273')+
    pair(line('M5 3.8Q5.7 9 3.5 10.2',light,1.7)+line('M5.3 12L6.1 20','#4780db',1.1))+
    path('M8.8 2L12 4.2 15.2 2 12 7.8Z',ink,gold,1.38)+line('M5.4 3.5L8.5 2.2',ivory,1.2)+
    path('M8.6 9.2H15.5V11.3L12.5 18H9.8L13 11.5H8.6Z',white,ink,.7)+line('M7 20.5H17',gold,1.15);

  const meridians='M2.5 12H21.5M12 2.4C4.6 7 4.6 17 12 21.6C19.4 17 19.4 7 12 2.4Z';
  core.globe=circle(12,12.4,10.9,'#111c53',shadow,1)+circle(12,12,10,'#145ee4',gold,1.6)+
    path('M2 12A10 10 0 0 1 19 4.9Q7 3 2 12Z','#43d7ff')+
    path('M3.4 17Q18 19 21.1 7.8A10 10 0 0 1 3.4 17Z','#122580')+
    group('rotate(-18 12 12)',line('M4.7 5.6Q12 9 19.3 5.6M4.7 18.4Q12 15 19.3 18.4','#67e7ff',1.1)+
      line(meridians,'#122359',2.6)+line(meridians,'#ffda5c',1.55)+line('M2.5 12H10.8M12 2Q8 5 7 10',ivory,1))+
    circle(12,12,10,'none',gold,.9)+line('M2.1 12A10 10 0 0 1 15 2.5',ice,1.4)+glint(5.2,5.1,2.8);

  const bow=path('M12 8C11.5 3.2 6.3 .3 4.9 4S7.3 8.6 12 8Z','#923812',gold,2.5)+
    line('M4.7 6Q4 1 8 2.9',ivory,1.15);
  core.gift=rect(3,9,18,13,1.6,'#941530','#ff8063',1.3)+rect(3.8,11,15.4,9,1,'#e72539')+
    path('M4 12H13L4 19Z','#ff4c4c')+rect(3,11,18,2.6,.3,'#670e28')+
    pair(bow)+rect(1.4,7.3,21.2,5,1.1,'#bc1128','#ff9c62',1.05)+
    rect(2,7.7,16.2,3,.8,'#ff3848')+line('M2.8 8.4H8.8','#ffba96',1)+
    rect(9.1,6.3,5.8,16,.8,amber,bronze,.7)+rect(10,6.3,2.8,15,.55,light)+
    rect(8.7,10.5,6.6,5.4,1,bronze,light,1.1)+rect(10,11.1,4,3.2,.7,gold)+path('M10 11.1H14L10 14.3Z',ivory)+glint(10,7.3,2.5);

  // Settings, equipment and gameplay.
  function fader(y,x){
    return group('translate(0 '+y+')',
      rect(1,0,22,4,1.9,'#455772',ink,.8)+rect(1.6,.1,20.8,2.9,1.45,silver)+
      rect(2,.95,20,2.35,1.1,'#192435')+rect(2.2,1,x-2.2,2.15,1,amber)+
      line('M2.9 1.5H'+x,light,.88)+circle(x,2.2,3.6,shadow)+circle(x,1.9,2.9,amber,light,.8)+
      circle(x-.5,1.3,2,light)+line('M'+(x-1.8)+' 1l1-1',white,.95)+
      line('M'+(x+.4)+' .8v2.4',bronze,1.2));
  }
  core.sliders=fader(2.8,15.5)+fader(10,7.5)+fader(17.2,13.3);

  const cog=teeth(8,8.6,11.1);
  core.gear=group('translate(0 .7)',path(cog,ink,shadow,1.5))+
    path(cog,steel,silver,1.25)+inset(path(cog,'#acbfd6'),11.65,11.45,.92)+
    path('M3 6L6 3 8 5 10.4 4V1.4H13.6V4L16.6 5.5 5.6 16.5 4 13.6H1.4V10.4H4L5 8Z',ice)+
    circle(12,12,7.45,'#354359')+circle(12,12.6,6.6,'#8391a8')+
    circle(12,12,5.75,amber,ink,1)+path('M6.7 12A5.3 5.3 0 0 1 16 8.5L8.6 16Z',light)+
    circle(12,12,3.55,'#182035',bronze,.85)+line('M9.6 14.1Q12 16 14.4 14.1',steel,.95)+
    line('M3 5.8L5.7 3 7.4 4.3',white,1.1);

  core.flame=path('M10.1 1Q19 5 17.2 12L20 8.9C24 17.4 18.3 22.8 12 22.8S.6 16.7 5.1 8.7L6.8 12C6 7.6 12.2 6.7 10.1 1Z','#e73312','#ff9051',1.1)+
    path('M11.5 2.2Q16.2 5.5 15.1 11.4L18 14 20 11.7Q21 21.4 12 22.5Q2 20.7 5.1 11L7 14C6 9.3 13 7 11.5 2.2Z','#ff7410')+
    path('M10.9 22Q4 19 7 13.7L8.6 15C8.4 11 12.8 10.6 12.7 6.5Q16 10 14.7 14.4L17.5 12.6Q21 19 13 22Z','#ffcf21')+
    circle(12,16.6,5,ivory)+path('M12 11.6Q13.1 17.6 16.9 16.4Q16 21.5 12 21.6Z','#ffec69')+
    group('rotate(-28 12 16.6)',line('M7.5 16.6H16.5M12 12V21.1M8.8 13.4Q13 16.6 8.8 19.8','#ed690b',1.12))+
    line('M8.3 9.3Q11.8 6.4 11.2 3.8',light,1.25);

  // The outer rim and reflected lower bevel remain visible around each inset field.
  function shield(field,shade,rim,shine,low){
    const outline='M12 1.2L21.6 4.3V10C21.6 16.6 17.5 20 12 22.9C6.5 20 2.4 16.6 2.4 10V4.3Z';
    return path(outline,low,shadow,1.8)+path(outline,rim,rim,.6)+
      path('M12 1.2V11L2.4 10V4.3Z',shine)+
      path('M12 1.2L21.6 4.3 18.6 6.2 12 5Z',low)+
      path('M2.4 10L12 13V22.9C6.5 20 2.4 16.6 2.4 10Z',low)+
      path('M12 3.8L19.2 6.1V10Q19.2 16 12 20.1Q4.8 16 4.8 10V6.1Z',field,ink,1.1)+
      path('M12 3.8L19.2 6.1V10Q19.2 16 12 20.1Z',shade)+
      line('M12 1.2L21.6 4.3',rim,1)+line('M2.5 9.5V4.3L12 1.2',shine,1.15)+line('M12 22.7Q17.9 19.8 20 15.5',shine,.9);
  }
  core.shield=shield('#1761ef','#142b86',silver,white,'#587298')+
    path('M5 6.5L12 4V8L5.4 13Z','#49c2ff')+
    path('M12 4L19 6.4 12 10Z','#3763c7')+path('M12 4V20L10.4 8Z',ice)+
    path('M12 4L13.6 8 12 20Z','#78bdff')+line('M5 6.4L11.8 4',cyan,1);

  core.target=bezel('#a30e21')+circle(12,11.7,8.2,'#ff3344')+
    path('M5.4 16.4L18.7 7A8.2 8.2 0 0 1 5.4 16.4Z','#b5142c')+
    circle(12,11.7,6.05,'#fff4d9')+circle(12,11.7,4.08,'#cb1128')+
    circle(12,12,2.55,bronze)+circle(12,11.4,2.2,gold)+circle(11.4,10.7,1,ivory)+glint(5,5,2.4);

  const plates=rect(3.9,5.2,5,13.6,1.65,'#203861',ink,1.4)+
    rect(4.3,5.4,4.1,12.6,1.3,'#265ed3','#91caff',.85)+
    path('M4.4 10L8.4 7.7V16.8L4.4 17.6Z','#163372')+
    rect(1,7.6,3.7,8.8,1.3,'#354765','#98adcc',.9)+
    path('M1.3 9L4.3 8V10.3L1.3 11.8Z',silver)+
    line('M4.8 6.8L5.4 5.9H7.4',white,1)+line('M2 14.8H3.7','#192944',1.35);
  core.dumbbell=group('rotate(-32 12 12)',
    rect(1,9.9,22,4.2,1.3,steel,ink,1.4)+rect(1.1,10.1,21.8,2.6,.6,silver)+
    line('M9 10.6H15',white,1.15)+line('M9.9 13.3l1.3-2.1M12 13.3l1.3-2.1M14 13.3l1.3-2.1',steel,.87)+pair(plates));

  core.shoe=path('M2 5.1L7 6 9.2 3.7 14.7 10.8Q16.1 12 20 12.8Q23 13.5 22.6 17.5L19 19.9H2Z','#be1231',shadow,1.65)+
    path('M2 5.1L7 6 9.2 3.7 14.7 10.8Q16.1 12 20 12.8Q23 13.5 22.5 16.6L12 18 2 16Z','#ff3843','#ff9e74',1.1)+
    path('M2.3 8.3L8 9.4 12.4 14.1 16.4 12.1 20.5 13 17.6 15.9 10 17 6.4 12.6 2.3 12Z',ice)+
    path('M2 12L6 12.6 10.8 17H2ZM16.8 16.2Q20 12 22.4 15.1V16.4Z','#ac1032')+
    path('M7 6L9.2 3.7 15.4 11.6 12.5 13.8Z','#62182a')+
    line('M8.7 8.4L11.6 6.8M10.6 10.7L13.4 9.1M12.6 12.9L15.2 11.4',gold,1.55)+
    path('M1.4 15.5Q7 15.3 11.3 16.3Q19 17 22.7 15.2V18Q20 21 12 20.4L8 19.6H1.4Z','#68cced',ink,1)+
    path('M1.6 15.6Q7 15.2 11.3 16.2Q19 17 22.7 15.2L22 17.6Q15 20 8 18H1.6Z',ice)+
    line('M3.2 16.8H6.8','#dc7d1e',1.15)+line('M2.2 5.1L6.8 6',white,1.2)+circle(5,9.6,1.4,gold,bronze,.7);

  core.cash=group('rotate(-10 12 12)',
    rect(1.5,6.2,21,13.6,1.5,'#0f583f',shadow,1.4)+
    line('M2.4 18.3H21.7M2.4 16.4H21.7','#79d492',1.05)+
    rect(1.4,4.3,21.2,11.3,1.2,'#1dd686','#a6ffb6',1.05)+
    path('M3.1 8.4Q5.3 8.4 5.3 6.2H18.7Q18.7 8.4 20.9 8.4V11.6Q18.7 11.6 18.7 13.8H5.3Q5.3 11.6 3.1 11.6Z','#057350')+
    pair(circle(6,10,1.3,'#90ffaf'))+path('M9.3 4H14.7V19.9H9.3Z',amber,bronze,.7)+
    rect(9.6,4,4.8,11.9,.3,light)+circle(12,10,4,'#2f9351',ivory,.9)+
    circle(12,10,2.5,gold)+path('M12 7.5L13 9.9 12 12.3 11 9.9Z',ivory)+line('M2.1 5H8',white,.9));

  core.ring=circle(12,14.4,7.3,'none',bronze,4.5)+circle(12,14,7.3,'none',gold,3.1)+
    line('M5.7 10.1Q2.6 16.5 9 20.5',ivory,1.5)+line('M12 21.5Q17 21.5 19 16',amber,1.55)+
    path('M2.5 8L6.8 4.5H17.2L21.5 8 16.5 13.5 12 12 7.5 13.5Z','#311838',gold,1.6)+
    pair(path('M2.3 8L5.5 7.3 7.5 13.5Z',light)+circle(6,9.5,1.1,white))+
    inset(diamond,12,6.9,.59)+glint(9,3.1,3.1);

  core.medal=path('M2 1.7H9.5L12 7 14.5 1.7H22L16.3 12H7.7Z','#13317b','#719dec',1.1)+
    path('M2 1.7H6.5L11.7 10H6.6ZM17.5 1.7H22L17.4 10H12.3Z','#f72a3c')+
    line('M6.5 2L10.7 8.5M17.5 2L13.3 8.5',ivory,1.1)+
    inset(bezel('#c96c0e'),12,14.9,.75)+inset(core.starFill,12,15,.47)+glint(6.1,10.8,2.4);

  const sword=path('M2 1.8L7 3 17.7 13.7 14.2 17.2 3.2 6.5Z',silver,ink,1.7)+
    path('M2 1.8L15.9 15.5 14 17.2 3.2 6.5Z',steel)+
    path('M2 1.8L7 3 17.7 13.7 15.9 15.5Z',ice)+
    line('M5.5 5L15.8 15.3','#a1c7e5',1.05)+line('M2.3 2L6.7 3',white,1.2)+
    line('M16 15.8L20.8 20.6',bronze,4)+line('M16.5 16L20.8 20.4','#bd3c23',2.45)+
    path('M11.8 18.2L14.6 14.5 18.3 11.7 20.1 13.5 17.4 16 16 17.5 13.5 20Z',amber,bronze,1.25)+
    line('M12.2 18.2L14.8 14.7 18.4 12.2',light,1.9)+circle(16,15.9,1.65,gold)+
    circle(20.8,20.6,2,amber,light,1)+circle(20.2,20,.7,ivory);
  core.swords=sword+mirror(sword);

  const binding=rect(5.6,1.2,3,6.3,1.35,steel,ink,1.2)+rect(5.7,1.1,2.1,5.4,1,silver)+
    line('M6.4 2V4.4',white,1);
  core.calendar=rect(2,4,20,18.4,2.7,'#161f31',steel,1.5)+
    path('M2.6 10H21.4L3.4 20.8Z','#2f405b')+
    path('M2 10V6Q2 4 4 4H20Q22 4 22 6V10Z','#ca102d','#ff6c62',1.15)+
    path('M2.6 8.6V6Q2.6 4.5 4.3 4.5H18L11.3 8.6Z','#ff4249')+pair(binding)+
    path('M5 12.5H8V15H5ZM10.5 12.5H13.5V15H10.5ZM16 12.5H19V15H16ZM5 17.2H8V19.7H5ZM10.5 17.2H13.5V19.7H10.5Z',silver)+
    rect(15.4,16.3,4.3,4.2,.7,amber,light,.8)+path('M15.4 16.3H19.7L15.4 20.5Z',light);

  core.clock=rect(8.7,.6,6.6,3.8,1,amber,bronze,.9)+line('M9.8 1.3H14',ivory,1.25)+
    pair(line('M4.4 5.8L6.1 7.6',steel,3.5)+line('M3.4 6.5L5.1 4.8',ice,1.5))+
    inset(bezel('#172033',silver,white,'#455378'),12,13.2,.91)+
    path('M4.6 13Q5 5.3 12 5.7Q15 5.6 17.5 8Z','#324564')+
    circle(12,13,7.7,'none','#d49a44',.94)+
    line('M5.7 13H6.5M12 19.3V18.5M18.3 13H17.5',silver,1.15)+
    line('M12 7.7V13L15.7 15.3',amber,2.35)+line('M11.7 7.7V12.7L15.7 15',light,1)+circle(12,13,1.4,ivory);

  const shackle='M6.2 11V8A5.8 5.8 0 0 1 17.8 8V11';
  const keyhole=path('M10.8 15.8A2.15 2.15 0 1 1 13.2 15.8L14 19H10Z','#291b29');
  core.lock=line(shackle,ink,4.8)+line(shackle,steel,3.8)+
    line('M5.6 10V8Q6 1.9 12 1.6Q16 1.9 17.2 5.5',silver,2.3)+line('M5.5 8Q6 2 11.1 1.5',white,1.15)+
    rect(3,9.2,18,13.2,2.4,bronze,shadow,1.1)+rect(3,9,18,12,2.1,amber,light,.9)+
    path('M3.7 11Q3.7 9.6 5 9.6H19.5L16.5 19.7H5Q3.7 19.7 3.7 18Z',gold)+
    path('M4 11L6 9.7H15L4 18.6Z',light)+line('M4.3 13V11Q4.3 10 6 10H11',ivory,1.2)+
    line('M9.7 19.2H14.3',light,1.45)+keyhole;

  core.check=bezel('#0daf71')+
    path('M4 12Q8.2 2 18 6L5.4 16.7Z','#4df7ac')+
    path('M5.8 16.3Q16 18 19.8 9.4A8 8 0 0 1 5.8 16.3Z','#057054')+
    line('M6.8 12L10.6 15.9 17.2 8.8','#034434',4.2)+
    line('M6.8 11.5L10.4 15.1 17.2 8.3',ivory,3)+line('M6.7 10.9L10.4 14.4 17 7.8',white,1.15);

  core.sparkle=path('M10 2L12.9 10 20 13 12.9 15.6 10 22 7.4 15.6 1 13 7.4 10Z',gold,bronze,1.6)+
    path('M10 2L12.9 10 20 13H10V22L7.4 15.6 1 13H10Z',amber)+
    path('M10 2V13H1L7.4 10Z',ivory)+glint(10,13,7.6)+glint(18.5,5.5,4.8,cyan)+
    glint(18.5,5.5,2.5)+glint(19.5,19.6,3.1,'#78cfff')+glint(3.7,5.4,2.25,light);

  // Transport controls use the same polished leading edge and deep amber return.
  const triangle='M4.6 3.1Q4.6 1.6 6.3 2.6L21 11.1Q22.5 12 21 12.9L6.3 21.4Q4.6 22.4 4.6 20.9Z';
  core.play=path(triangle,bronze,shadow,2.4)+path(triangle,gold,amber,1.15)+
    path('M5 3L9 8V16L5 21Z',light)+path('M5 3L21 12 9 8Z',ivory)+
    path('M5 21L9 16 21 12Z','#c96509')+path('M9 8L17 12 9 16Z','#ffdb52')+
    line('M5.4 11V3.2L10.8 6.3',ivory,1.2);

  const bar=rect(4.2,3,5.9,18.5,1.35,bronze,shadow,2.1)+rect(4.2,2.9,5.9,17.5,1.15,gold,amber,1.15)+
    path('M4.5 20L6.5 17.8H8.5V5L9.9 3.6V20Z','#d67208')+
    path('M4.5 3.3H9.5L4.5 14Z',light)+line('M4.8 10V3.6H8.5',ivory,1.35);
  core.pause=bar+group('translate(9.7 0)',bar);

  const arrow='M1.3 4L6.1 4 12.9 12 6.1 20H1.3L7.4 12Z';
  const chevron=path(arrow,bronze,shadow,2.1)+path(arrow,gold,amber,.95)+
    path('M1.3 4L6.1 4 12.9 12H10Z',light)+path('M1.3 20L10 12H12.9L6.1 20Z','#e47b08')+
    line('M1.6 4.1H6L9.4 8',ivory,1.1)+line('M2 19.7L7.6 12',gold,1.1);
  core.fast=group('translate(9.7 0)',chevron)+chevron;
  core.skip=group('translate(1 0)',chevron)+group('translate(11.4 0)',bar);

  const foil=rect(6,4,12,16.7,1.4,'#141730',shadow,2)+rect(6,4,12,16.7,1.4,'#122041',silver,1.15)+
    path('M6.7 5H16L6.7 13Z','#457bea')+path('M6.7 9L11 5H13L6.7 11Z',cyan)+line('M7.1 18.9H15.5',cyan,1);
  core.vault=group('rotate(-19 12 19) translate(-2 0)',foil)+
    group('rotate(19 12 19) translate(2 0)',foil+path('M17.3 8V12L11 18H7Z','#343f76')+line('M17.4 7L11 13','#bf81ff',.9))+
    rect(5.4,2,13.2,20,1.8,bronze,shadow,1.7)+rect(5.5,1.9,13,19.4,1.4,'#16214b',gold,1.65)+
    path('M6.4 3H17.5L6.4 15Z','#354995')+path('M6.4 8.6L12 3H14.5L6.4 11.5Z','#4775cb')+
    line('M5.7 8.5V3.6Q5.7 1.9 7 1.9H14',ivory,1.25)+
    path('M12 5L17 15.6H7Z','#7543fa',ice,.86)+path('M12 5L11.4 12.5 7 15.6Z',cyan)+
    path('M12 5L17 15.6 11.4 12.5Z','#ef61e7')+path('M7 15.6L11.4 12.5 17 15.6Z','#2787fe')+
    line('M8.8 18.4H15.2',gold,1.35)+glint(10.2,8.5,3.6)+glint(17.8,4.3,2.5,ivory);

  core.court=path('M1 18L5 4H19L23 18V20L22 21H2L1 20Z','#823811',shadow,1.1)+
    path('M1 18.6L5 4H19L23 18.6Z','#ce752a','#ffbe5f',1.15)+
    path('M1.8 18L5.4 4.5H8L5.5 18ZM9.2 18L10.7 4.5H13.4L14.7 18ZM18.5 18L16 4.5H18.6L22.2 18Z','#f6ad4d')+
    path('M5.5 4.5H17L2.3 16Z',light,'none',0,.31)+
    path('M4.4 7Q5.2 16.3 12 16.3T19.6 7', 'none',ivory,1.35)+
    path('M9.8 4H14.2L15.4 11Q12 15 8.6 11Z','#a52a1c',ivory,1.1)+
    line('M9.1 10.8H14.9M3 18.5H21',ivory,1.05)+
    rect(8.2,1.7,7.6,3.5,.6,ice,ink,.75)+circle(12,6.2,2.45,'#84230d',shadow,2.4)+
    circle(12,6.2,2.45,'none','#ff6a16',1.65)+line('M9.7 6Q10 4 12 3.8',light,.9);

  const plate=path('M5 7L12 10.4 19 7V10.1L12 14 5 10.1Z',gold,shadow,1.2)+
    path('M12 10.4L19 7V10.1L12 14Z',amber)+line('M5.5 7.5L12 10.9 18.5 7.5',ivory,1.1);
  core.defense=shield('#30394d','#111729',silver,white,'#596783')+
    path('M5 4.4V2H8V4.5H10.5V1H13.5V4.5H16V2H19V5.1L12 8Z',gold,bronze,.75)+
    path('M5 2H8V4.5H10.5V1H12V7Z',light)+
    pair(path('M5 5.7L12 10.6 17.6 15 15.4 16.2 5 9Z',steel,silver,.7))+
    inset(plate,12,16.3,.72)+plate;

  // Ranked playstyles.
  const arc='M1.6 19.8Q2.7 5.5 17.4 4.4';
  styles.space=path('M1.2 21L.6 10 2.6 12 3.8 5 5.2 7.5 10 1 10 3.4Q13.6 .8 19 2.7L14 6Q6 7 3.6 19Z','#0084d6',ink,1.1)+
    path('M1 21L1 10.8 3.1 13.4 4 5.4 5.6 8.7 9.4 1.9 9.3 5Q15 1.6 19 3.1L12.3 6.4Z','#19dbff')+
    line(arc,cyan,2.4)+line('M1.7 19.8Q3 8.5 12 5.9',white,1.15)+
    path('M4 21L6 14 7.1 16.1 9 11.1 11 15.8 8 21Z','#0069c2')+
    circle(14.5,12.7,6.1,'#072450',shadow,4)+circle(14.5,12.7,6.1,'none',amber,2.15)+
    line('M8.4 12.7A6.1 6.1 0 0 1 18 7.6',light,1.8)+
    line('M14.5 4.2V9M14.5 16.5V21.2M6 12.7H10.8M18.2 12.7H23',gold,1.85)+
    circle(14.5,12.7,2.5,'#16eaff')+glint(14.5,12.7,4.6);

  const tower=path('M1.5 21V6L5.4 1.7 8.6 4.4V21Z',steel,ink,1.3)+
    path('M1.5 20V6L5.4 1.7V20Z',silver)+path('M1.5 6L5.4 1.7 8.6 4.4 5.4 7Z',white)+
    path('M5.4 7L8.6 4.4V20L5.4 17.7Z','#435579')+
    line('M2.8 7.8V17.4',white,1.35)+line('M6.8 7V17.2','#8ba9ca',.97)+
    rect(1,18.8,8.5,2.8,.45,steel,ink,.75)+rect(1,18.9,8.5,1.4,.4,ice);
  styles.towers=pair(tower)+path('M8.3 11L10 17.7H14L15.7 11Z','#163963',silver,1.3)+
    line('M9 12L14 17.1M15 12L10 17.1',white,1.2)+
    path('M5.5 10.4C5.5 6.9 18.5 6.9 18.5 10.4S5.5 13.9 5.5 10.4Z','#7b210c',shadow,3.5)+
    path('M5.5 10.4C5.5 6.9 18.5 6.9 18.5 10.4S5.5 13.9 5.5 10.4Z','#802108','#ff6a14',2.4)+
    line('M5.6 10.2Q6.3 7.7 13.5 7.9',light,1.35)+line('M8 12.5Q12 13.8 16.1 12.5',amber,1.2);

  const chain=group('rotate(-35 5 14)',
    rect(2.5,9,4.5,7.3,2.1,'#191f32',shadow,3.2)+rect(2.5,9,4.5,7.3,2.1,'none',silver,1.65)+
    line('M4.8 13.7V19.1',ink,3.5)+line('M4.8 13.7V19.1',steel,2.2)+line('M4.4 13.7V16.7',white,1));
  styles.grind=inset(shield('#4e5269','#1a1c2e',steel,silver,'#354163'),12,13.4,.88)+
    line(shackle,ink,4.6)+line(shackle,steel,3.3)+line('M5.8 8Q6 1.7 12 1.7Q15 1.7 16.6 4',ice,1.85)+
    path('M5.5 9.3H18.5V16.6L12 21.6 5.5 16.6Z','#6a2032',ink,1.6)+
    path('M6 9.8H18V15L12 19.3 6 15Z','#ec3a1a','#f99144',1.1)+
    path('M6 10H16L6 15Z','#ff8426')+pair(circle(8.4,10.8,.86,ice,ink,.55))+
    inset(keyhole,12,11.3,.83)+line('M10.4 17.5H13.6',light,1.45)+pair(chain);

  const wing=path('M.8 3.2Q2.8 5 9.6 6.4L10 18.2 5.1 16.1 4.1 13.6 2.5 12 2.7 9.7 1.1 8Z',amber,shadow,1.55)+
    path('M.8 3.2Q2.8 5 9.6 6.4L9.3 10.2 1.4 7.6Z',light)+
    path('M.8 3.2L9.6 6.4 1.7 5.7Z',white)+path('M2 9L9 11V13L3.2 11.7ZM4 13.4L8.8 14.7V16.4L5.2 15.7Z',gold)+
    line('M1.8 8L8.1 10.2M3.6 12.1L7 13.2',bronze,.95);
  styles.showtime=pair(wing)+inset(core.ball,12,13.4,.655)+
    path('M19.5 1.5L10 10.5H14L11 15.4 20 7H16Z',light,bronze,1)+
    path('M19.5 1.5L10 10.5 14 9Z',white)+glint(17,5.2,2.3);

  const orbit='M2.2 5.2C5.3 .4 25.2 13.7 21.8 18.8S-1.2 10.5 2.2 5.2Z';
  const pass='M2.2 5.2C5.3 .4 25.2 13.7 21.8 18.8';
  styles.motion=line(orbit,ink,4.3)+line(orbit,'#009d70',3.1)+line(orbit,'#3affb3',1.4)+
    mirror(line(orbit,ink,4.4)+line(orbit,amber,3)+line(orbit,light,1.45))+
    line(pass,ink,4)+line(pass,'#00b574',3)+line(pass,'#62ffca',1.4)+
    circle(12,12,4.7,'#00835f',ink,1.2)+circle(12,11.7,3.85,'#2afca1',light,1.15)+
    circle(11.2,10.7,2.2,'#d6ffc4')+glint(10.7,10,2.6)+
    circle(3.6,6.6,2.2,'#10eaa9',ice,.9)+circle(19.9,6,2.2,gold,ivory,1);

  styles.iso=path('M8.4 3L15.6 3 23 20Q12 24 1 20Z','#713674')+
    path('M8.4 3H15.6L22.5 19.2Q12 22.7 1.5 19.2Z','#e58c1c','none',0,.74)+
    path('M9 3H14L17.6 18H4.4Z',light,'none',0,.74)+
    path('M9 3L4.6 13.6 12 3Z',ivory)+rect(7.8,1,8.4,3.5,1.7,steel,ink,.9)+
    line('M9 3.7H15',ivory,1.8)+inset(path(crownShape,ink,'#341342',3.55)+crownBand,11.7,12.7,.88)+
    path('M16.9 7.8L7.9 16.4H12L8.5 23 18.1 13.5H13.7Z','#41eaff','#22204f',1.5)+
    path('M16.9 7.8L7.9 16.4 12.7 15Z',white)+line('M9 22.3L16.7 14.4',ice,1);

  styles.hybrid = shield('#c47922','#171e30',gold,ivory,bronze)+
    path('M5 6.3L12 4V8L5 11.2Z','#ffce4d')+
    line('M7.2 5.8V14M9.6 5V18','#97551e',.8)+line('M12 4V19.8',light,1)+
    line('M5 10H19M5.3 7.8C5.3 21 18.7 21 18.7 7.8M9.2 5V9H14.8V5',ivory,1.1)+
    circle(12,11.9,4.9,ink,bronze,.95)+inset(core.starFill,12,11.9,.405);

  // Division heraldry. The silhouette grows from a plain shield to wings and a crown.
  crests.bronze=shield('#73391e','#472228','#ea8949','#ffcf95','#8e4126')+
    path('M5.1 6.5L12 4V5.4L6.2 8.1 6.1 13Z','#a55130')+
    inset(star('#ef8648','#ffd79b','#af4722','#ffb371'),12,11.5,.592)+
    line('M3.2 5L8.6 3',ivory,1)+path('M8 18L12 20.1 16 18 12 22Z','#ffae64');

  const chevronPlate=path('M5.9 7.9L12 4.9 18.1 7.9V11.2L12 8.3 5.9 11.2Z',ice,ink,1.35)+
    path('M12 4.9L18.1 7.9V11.2L12 8.3Z','#9db2d4')+
    line('M6.1 8L12 5 18 8',white,1);
  crests.silver=shield('#445773','#1c2942',silver,white,steel)+chevronPlate+
    group('translate(0 5.4)',chevronPlate)+path('M12 15.8L14.2 17 12 19.7 9.8 17Z',silver)+
    line('M3.6 12Q4.2 15.9 9.2 19.6',ice,.95)+glint(5,4,2.65);

  const plume=path('M.7 4L7.9 7.3 8.6 17.3 3 14.9 3.7 13.3 1.7 12 2.1 10.4 1 9.2Z',amber,bronze,1.25)+
    path('M.7 4L7.9 7.3 8 10.1 1.1 7Z',light)+
    path('M1.3 8L8.3 10.8 8.1 12.8 2.2 10.2ZM2.8 11.8L8 13.5 8.3 15.8 3.5 13.1Z',gold)+
    line('M1 4.5L6.3 7',ivory,1.25)+line('M1.6 9.1L5.4 10.9M2.7 12.3L5.5 13.7',bronze,.95);
  crests.gold=pair(plume)+group('translate(2.76 0) scale(.77 1)',shield('#382328','#17111f',gold,ivory,bronze))+
    inset(core.starFill,12,11.4,.54)+path('M8.2 18L12 19.8 15.8 18 12 22Z',light)+glint(6,5,2.4);

  const octagon='M8 1.5H16L22 7.5V14L16 21 12 22.7 8 21 2 14V7.5Z';
  crests.platinum=path(octagon,'#587d8c',ink,2)+path(octagon,'#8aeada','#c5fff7',.85)+
    path('M2 7.5L8 1.5 10 5 5.4 10ZM16 1.5L22 7.5 18 9 14 5Z',ice)+
    path('M2 14L6 12 12 22.7 8 21ZM16 1.5L14 5H10L8 1.5ZM18 12L22 14 16 21 12 22.7Z','#4a9aac')+
    inset(path(octagon,'#14536a',ink,1.3),12,11.6,.74)+
    path('M12 4L12 19.3 5.3 13 5.3 8.3Z','#108286')+
    pair(line('M3 8L7 11M5 16L9.1 13M8 2L10 6','#b4fff2',1))+
    path('M12 4.2L18 11 12 19.4 6 11Z','#40e5d4','#062d49',1.4)+
    path('M6 11L12 4.2V11Z',white)+path('M12 4.2L18 11 12 19.4Z','#b4fff4')+
    path('M12 11H18L12 19.4Z','#48b4cb')+line('M6.6 11L12 4.8 17.4 11',ice,1.05)+glint(5,4.8,2.9);

  const crystal='M12 1L17 4 22.5 4.4 21.1 14 17.5 19 12 23 6.5 19 2.9 14 1.5 4.4 7 4Z';
  crests.diamond=path(crystal,'#125be0',shadow,1.85)+path(crystal,'#1c7aff',cyan,1.05)+
    path('M1.5 4.4L7 4 12 1 10 7 5 10ZM2.9 14L5 10 12 23 6.5 19Z',ice)+
    path('M12 1L17 4 22.5 4.4 18 8 14 7ZM12 23L19 11 21.1 14 17.5 19Z','#45e0ff')+
    pair(path('M1.5 4.4L5.4 8.5 2.9 14Z','#4a9aff')+path('M6.5 19L9.3 17 12 23Z','#2964df'))+
    inset(path(crystal,'#061b54','#1a39a5',1.4),12,11.9,.736)+
    path('M12 4.1L16 6.1 19.6 6.8 12 18.2Z','#123390')+
    inset(diamond,12,11.9,.62)+glint(16.2,7.5,3.2)+glint(5.2,5.3,2.25,cyan);

  const laurel=path('M.7 5L6.1 8.3 8 19.8Q1 17 1.4 11L3 12Q.6 10 .7 5Z',amber,bronze,.9)+
    path('M.7 5Q6.6 7.1 5 11Q1.2 9.7 .7 5ZM1.3 11Q6 11.7 6 15.3Q2.2 15.1 1.3 11ZM3.3 16L7 16.6 9.4 20Q5.7 19.7 3.3 16Z',light)+
    line('M1.5 6.2L4.2 9.3M2.1 12L4.9 14.4',ivory,1.15);
  crests.hof=group('translate(2.4 0) scale(.8 1)',shield('#6229b0','#270b55','#c38bff','#f6dfff','#6e35bc'))+
    inset(pair(laurel),12,11.9,.97)+path('M5.3 10L12 5.8 18.7 10Z',gold,bronze,1.4)+
    line('M5.6 10L12 6 18.4 10',ivory,1.15)+
    path('M7.5 11H9.2V15.5H7.5ZM11 11H13V15.5H11ZM14.8 11H16.5V15.5H14.8Z',light)+
    line('M6.7 16.1H17.3',amber,1.9)+line('M7 15.8H16.6',ivory,.9)+
    inset(core.starFill,12,4.9,.39)+path('M9.4 17.9L12 19 14.6 17.9 12 21.8Z',gold)+glint(6.8,5,2.7);

  const supreme='M12 2L22 5.4 22.8 12.3 19.5 18 12 23 4.5 18 1.2 12.3 2 5.4Z';
  crests.goat=path(supreme,bronze,shadow,1.65)+path(supreme,gold,light,.9)+
    path('M2 5.4L6.2 7 1.2 12.3Z',cyan)+path('M1.2 12.3L6.2 7 4.5 18Z','#7987ff')+
    path('M22 5.4L22.8 12.3 18 9Z','#fa76e6')+path('M22.8 12.3L19.5 18 18 9Z',cyan)+
    path('M4.5 18L9.1 18.4 12 23ZM12 23L15 18.4 19.5 18Z',amber)+
    inset(path(supreme,'#0f1121',bronze,1.2),12,12.2,.784)+
    circle(12,13.1,7.7,'#1c1124','#ffca46',1.05)+inset(ram,12,13.5,.766)+
    path('M4.8 1.8L9.1 4 12 .7 14.9 4 19.2 1.8 17.5 6.6Q12 5.2 6.5 6.6Z',gold,bronze,1.25)+
    path('M4.8 1.8L9.1 4 12 .7V5.6L6.5 6.6Z',ivory)+
    line('M6.6 6.6Q12 5.1 17.4 6.6',amber,1)+glint(5.1,4.6,2.5);

  return {core,styles,crests};
})();
const RICH_ICONS=new Set([...Object.keys(PIN_ART.core),'prism']);
const ICONS={
  ...PIN_ART.core,
  star:'<path d="M12 3.2L14.41 9.28L20.94 9.7L15.9 13.87L17.53 20.2L12 16.7L6.47 20.2L8.1 13.87L3.06 9.7L9.59 9.28Z"/>',
  prism:`<path d="M13.2 10.1L22.8 4.5" fill="none" stroke="#38bdf8" stroke-width="2.2" opacity="1"/>
    <path d="M14 12L22.8 10.1" fill="none" stroke="#a855f7" stroke-width="2.2" opacity="1"/>
    <path d="M14.7 13.9L22.8 15" fill="none" stroke="#f472b6" stroke-width="2.2" opacity="1"/>
    <path d="M15.4 15.8L22.8 20.7" fill="none" stroke="#fbbf24" stroke-width="2.2" opacity="1"/>
    <polygon points="10.5,3 3.6,19.6 16.8,19.6" fill="#29354d" stroke="none" stroke-width="0" opacity="1"/>
    <polygon points="10.5,3 3.6,19.6 9.3,15.8" fill="#cbd5e1" stroke="none" stroke-width="0" opacity=".88"/>
    <polygon points="3.6,19.6 9.3,15.8 16.8,19.6" fill="#1e293b" stroke="none" stroke-width="0" opacity="1"/>
    <polygon points="3.6,19.6 9.3,15.8 12.5,17.4" fill="#91b5ed" stroke="none" stroke-width="0" opacity=".8"/>
    <polygon points="10.5,3 8.6,7.6 10.2,6.5 12.1,7" fill="#ffffff" stroke="none" stroke-width="0" opacity="1"/>
    <polygon points="6.8,12.2 12.8,9 15.8,17" fill="#e2f1ff" stroke="none" stroke-width="0" opacity=".5"/>
    <path d="M6.8 12.2L13.8 11.8" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".9"/>
    <path d="M10.5 3L3.6 19.6H16.8Z" fill="none" stroke="#e6f2ff" stroke-width="1.25" opacity="1"/>
    <path d="M1.2 14.2L6.8 12.2" fill="none" stroke="#f8fafc" stroke-width="2.2" opacity="1"/>`,
  football:'<path d="M4.5 19.5A15 15 0 0 1 19.5 4.5 15 15 0 0 1 4.5 19.5z"/><path d="M9.5 14.5l5-5"/><path d="M9.6 12.6l1.8 1.8M11.1 11.1l1.8 1.8M12.6 9.6l1.8 1.8"/>',
  bench:'<rect x="4" y="5" width="16" height="3.5" rx="1"/><rect x="3" y="11.5" width="18" height="3" rx="1"/><path d="M6.5 8.5v3M17.5 8.5v3M6 14.5V20M18 14.5V20"/>',
  wall:'<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
  card:'<rect x="7" y="3.5" width="10" height="15" rx="2" transform="rotate(12 12 12)" fill="currentColor" fill-opacity=".28"/>',
  clipboard:'<rect x="5" y="4.5" width="14" height="17" rx="2.5"/><rect x="9" y="2.5" width="6" height="4" rx="1.2"/><path d="M8.6 10.6l2.6 2.6M11.2 10.6l-2.6 2.6"/><circle cx="14.6" cy="16.2" r="1.8"/>',
  gamepad:'<path d="M7 7h10a5 5 0 0 1 5 5v1.5a3.5 3.5 0 0 1-6.3 2.1L14.5 14h-5l-1.2 1.6A3.5 3.5 0 0 1 2 13.5V12a5 5 0 0 1 5-5z"/><path d="M6.8 9.6v3.6M5 11.4h3.6"/><circle cx="15.6" cy="10.4" r="1.05" fill="currentColor" stroke="none"/><circle cx="17.9" cy="12.4" r="1.05" fill="currentColor" stroke="none"/>',
  dice:'<rect x="3.5" y="3.5" width="17" height="17" rx="3.8"/><circle cx="8.2" cy="8.2" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.8" cy="8.2" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.2" cy="15.8" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.8" cy="15.8" r="1.4" fill="currentColor" stroke="none"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  trendUp:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  trendDown:'<path d="M3 7l6 6 4-4 8 8"/><path d="M21 11v6h-6"/>',
  bars:'<rect x="4.5" y="12" width="3.5" height="8" rx="1"/><rect x="10.25" y="4" width="3.5" height="16" rx="1"/><rect x="16" y="8" width="3.5" height="12" rx="1"/>',
  pulse:'<path d="M2.5 12h4l2.5-6.5 5 13 2.5-6.5h5"/>',
  bolt:'<path d="M13 2.5L4.5 13.5H12l-1 8 8.5-11H12z"/>',
  burst:'<path d="M12 2.6L13.5 7.87L16.89 6.18L15.81 9.8L20.86 10.44L16.33 12.76L18.24 15.6L14.83 15.37L15.21 20.83L12 16.4L9.33 19.33L9.17 15.37L4.38 16.4L7.67 12.76L4.71 10.72L8.19 9.8L6.09 4.95L10.5 7.87Z"/>',
  ruler:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M7 6.5h3.5M7 10h2M7 13.5h3.5M7 17h2"/>',
  tower:'<path d="M8 21V7.6L12 5l4 2.6V21"/><path d="M12 5V2.5"/><path d="M10.5 10.5h3M10.5 14h3M10.5 17.5h3"/><path d="M5 21h14"/>',
  arrowUp:'<path d="M12 20V4.5M5.5 11L12 4.5l6.5 6.5"/>',
  triangle:'<path d="M12 4.5l8.5 14.5h-17z"/>',
  bulb:'<path d="M9.2 17c0-1.6-.6-2.6-1.5-3.5A6.2 6.2 0 1 1 16.3 13.5c-.9.9-1.5 1.9-1.5 3.5z"/><path d="M9.6 20h4.8"/><path d="M12 17v-3.5"/>',
  book:'<path d="M12 6.5c-1.8-1.4-4.3-2-8.5-2v13c4.2 0 6.7.6 8.5 2 1.8-1.4 4.3-2 8.5-2v-13c-4.2 0-6.7.6-8.5 2z"/><path d="M12 6.5v13"/>',
  gradCap:'<path d="M12 4.5L2.5 9l9.5 4.5L21.5 9z"/><path d="M6.5 11v4.5c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8V11"/><path d="M21.5 9v5.5"/>',
  flask:'<path d="M9.5 3h5M10 3v6L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9V3"/><path d="M6.7 15h10.6"/>',
  dna:'<path d="M8 3c0 4.5 8 4.5 8 9s-8 4.5-8 9"/><path d="M16 3c0 4.5-8 4.5-8 9s8 4.5 8 9"/><path d="M9.99 5.41H14.01M9.99 14.41H14.01M14.01 9.59H9.99M14.01 18.59H9.99"/>',
  medical:'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  bandage:'<g transform="rotate(-45 12 12)"><rect x="2.5" y="8" width="19" height="8" rx="4"/><path d="M9 8v8M15 8v8"/><circle cx="10.8" cy="10.8" r="0.75" fill="currentColor" stroke="none"/><circle cx="13.2" cy="10.8" r="0.75" fill="currentColor" stroke="none"/><circle cx="10.8" cy="13.2" r="0.75" fill="currentColor" stroke="none"/><circle cx="13.2" cy="13.2" r="0.75" fill="currentColor" stroke="none"/></g>',
  heart:'<path d="M12 20.5l-6.8-6.6C3.6 12.3 3 11 3 9.3A4.8 4.8 0 0 1 7.8 4.5c1.7 0 2.9.7 4.2 2.1 1.3-1.4 2.5-2.1 4.2-2.1A4.8 4.8 0 0 1 21 9.3c0 1.7-.6 3-2.2 4.6z"/>',
  heartCrack:'<path d="M12 20.5l-6.8-6.6C3.6 12.3 3 11 3 9.3A4.8 4.8 0 0 1 7.8 4.5c1.7 0 2.9.7 4.2 2.1 1.3-1.4 2.5-2.1 4.2-2.1A4.8 4.8 0 0 1 21 9.3c0 1.7-.6 3-2.2 4.6z"/><path d="M12 6.6l-1.6 3.9 3.2 2.3-2.4 3.4.8 4.3"/>',
  moon:'<path d="M12 3a6.4 6.4 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  snowflake:'<path d="M12 21L12 3M10.14 4.93L12 6.6L13.86 4.93M4.21 16.5L19.79 7.5M17.2 6.85L16.68 9.3L19.05 10.07M4.21 7.5L19.79 16.5M19.05 13.93L16.68 14.7L17.2 17.15M13.86 19.07L12 17.4L10.14 19.07M6.8 17.15L7.32 14.7L4.95 13.93M4.95 10.07L7.32 9.3L6.8 6.85"/>',
  bust:'<path d="M12 3a8 8 0 0 0-8 8c0 2.8 1.3 4.6 3 5.6V19a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 19v-2.4c1.7-1 3-2.8 3-5.6a8 8 0 0 0-8-8z"/><circle cx="9" cy="11.5" r="1.9" fill="currentColor" stroke="none"/><circle cx="15" cy="11.5" r="1.9" fill="currentColor" stroke="none"/><path d="M10.5 17.5v3M13.5 17.5v3"/>',
  video:'<rect x="2.5" y="6.5" width="13" height="11" rx="2.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5"/>',
  camera:'<path d="M3 8.5a2 2 0 0 1 2-2h2.5L9 4h6l1.5 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.8"/>',
  tv:'<rect x="2.5" y="6.5" width="19" height="13" rx="2.5"/><path d="M8 2.5l4 4 4-4"/>',
  mic:'<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21M9 21h6"/>',
  megaphone:'<path d="M3.5 9.5v5a1 1 0 0 0 1 1H7l8 4.5V4L7 8.5H4.5a1 1 0 0 0-1 1z"/><path d="M18.5 9a4 4 0 0 1 0 6"/><path d="M7 8.5v7"/>',
  news:'<path d="M18.5 20.5H5.5A1.5 1.5 0 0 1 4 19V5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v14a1.5 1.5 0 0 0 3 0V9.5h-3"/><rect x="7" y="7" width="7" height="3.5" rx="0.6"/><path d="M7 14h7M7 17h5"/>',
  pen:'<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="M14.5 5.5l3 3"/><path d="M13 20.5h7.5"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 12.5h18"/>',
  phone:'<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  phoneOff:'<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><path d="M3.5 3.5l17 17"/>',
  music:'<path d="M9 18V5.5L20 3v12.5"/><path d="M9 9.5l11-2.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="15.5" r="2.5"/>',
  disc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4"/><path d="M7.2 12A4.8 4.8 0 0 1 12 7.2"/>',
  swirl:'<path d="M12 11a2 2 0 0 1 4 0 4 4 0 0 1-8 0 6 6 0 0 1 12 0 8 8 0 0 1-16 0"/>',
  home:'<path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9v10.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9"/><path d="M10 20.5V15h4v5.5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5V20a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v.5"/>',
  users:'<circle cx="9" cy="8" r="3.6"/><path d="M2.5 20.5v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1"/><path d="M15.5 4.6a3.6 3.6 0 0 1 0 6.8"/><path d="M18 14.7a5 5 0 0 1 3.5 4.8v1"/>',
  logout:'<path d="M9.5 20.5H6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h3.5"/><path d="M15.5 16.5L20 12l-4.5-4.5M20 12H9.5"/>',
  refresh:'<path d="M3.5 12A8.5 8.5 0 0 1 18 6l2.5 2.5"/><path d="M20.5 3.5v5h-5"/><path d="M20.5 12A8.5 8.5 0 0 1 6 18l-2.5-2.5"/><path d="M3.5 20.5v-5h5"/>',
  x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  alert:'<path d="M12 3.8L21.2 19.8H2.8z"/><path d="M12 9.5v4.5"/><circle cx="12" cy="16.9" r="1.05" fill="currentColor" stroke="none"/>',
  ban:'<circle cx="12" cy="12" r="9"/><path d="M5.64 5.64l12.72 12.72"/>',
  chevL:'<path d="M15 5l-7 7 7 7"/>',
  chevR:'<path d="M9 5l7 7-7 7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  square:'<rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/>',
  checkSquare:'<rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/><path d="M8.5 12.2l2.5 2.5 4.8-5.2"/>',
  xCircle:'<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  pip:'<circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/>',
  pipEmpty:'<circle cx="12" cy="12" r="4"/>',
  dot:'<circle cx="12" cy="12" r="5.5" fill="currentColor" stroke="none"/>',
  faceNeutral:'<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.15" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1.15" fill="currentColor" stroke="none"/><path d="M9 15.5h6"/>',
  faceGrin:'<circle cx="12" cy="12" r="9"/><path d="M7.8 10.2q1.2-1.6 2.4 0M13.8 10.2q1.2-1.6 2.4 0"/><path d="M7.8 13.2h8.4a4.2 4.2 0 0 1-8.4 0z"/>',
  faceMug:'<circle cx="12" cy="12" r="9"/><path d="M7.3 8.3l3 1.2M16.7 8.3l-3 1.2"/><circle cx="9.2" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><path d="M9.5 16.4q2.5-1 5 0"/>',
  faceMad:'<circle cx="12" cy="12" r="9"/><path d="M7 7.8l3.5 2M17 7.8l-3.5 2"/><circle cx="9.2" cy="11.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="11.6" r="1.1" fill="currentColor" stroke="none"/><path d="M8.8 17.2a3.2 3.2 0 0 1 6.4 0z"/>',
  faceCool:'<circle cx="12" cy="12" r="9"/><path d="M3.5 9.5h17"/><path d="M6 9.5h5v1.3a2.5 2.5 0 0 1-5 0zM13 9.5h5v1.3a2.5 2.5 0 0 1-5 0z" fill="currentColor"/><path d="M9 15.3q3 2.2 6 0"/>',
  faceSmirk:'<circle cx="12" cy="12" r="9"/><path d="M7.8 10h2.6M13.6 10h2.6"/><path d="M9.5 15.6q3.5 1 5.6-1.8"/>',
  faceWink:'<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.15" fill="currentColor" stroke="none"/><path d="M13.6 10.4q1.4-1.4 2.8 0"/><path d="M8.5 14.3q3.5 3.2 7 0"/>',
  faceSad:'<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.15" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1.15" fill="currentColor" stroke="none"/><path d="M8.8 16.6q3.2-2.6 6.4 0"/>'
};
function richIconSvg(art,classes){
  return `<svg class="ic ic-rich ${classes}" viewBox="0 0 24 24" fill="none" stroke="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;
}
function icon(name,cls){
  if(RICH_ICONS.has(name)) return richIconSvg(ICONS[name],(name==='prism'?'ic-prism ':'')+(cls||''));
  return `<svg class="ic ${cls||''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||ICONS.dot}</svg>`;
}
function styleIcon(styleId,cls){
  const key=String(styleId||'').trim().toLowerCase();
  let art=PIN_ART.styles[key];
  // Older opponent records carry a display name instead of a style key.
  if(typeof art!=='string'&&typeof RANKED_STYLES!=='undefined'){
    const label=key.split(' · ')[0];
    const style=Object.values(RANKED_STYLES).find(item=>item.name.toLowerCase()===label);
    if(style) art=PIN_ART.styles[style.id];
  }
  return richIconSvg(typeof art==='string'?art:PIN_ART.styles.hybrid,'ic-style '+(cls||''));
}
function divisionCrest(divNameOrId,cls){
  const key=String(divNameOrId||'').trim().toLowerCase();
  const rank=key.startsWith('hall of fame')||key.startsWith('legend')?'hof':
    Object.keys(PIN_ART.crests).find(name=>key.startsWith(name))||'bronze';
  return richIconSvg(PIN_ART.crests[rank],'ic-crest '+(cls||''));
}
// emoji (no U+FE0F) -> icon name, or [name, tint class]
const EMOJI_ICON={
  "🎯":['target','c-orange'],
  "🏆":['trophy','c-gold'],
  "🏀":['ball','c-orange'],
  "🏋":'dumbbell',
  "💎":['gem','c-blue'],
  "🪙":['gtp','c-gold'],
  "🛡":['shield','c-blue'],
  "🤝":'users',
  "🐐":['goat','c-gold'],
  "😤":'faceMug',
  "🏅":['medal','c-gold'],
  "☀":['sun','c-gold'],
  "⚔":['swords','c-red'],
  "→":'chevR',
  "📹":'video',
  "📈":['trendUp','c-green'],
  "📚":'book',
  "🔥":['flame','c-orange'],
  "🧠":['bulb','c-gold'],
  "🧊":['snowflake','c-blue'],
  "🔄":'refresh',
  "🧱":'wall',
  "👑":['crown','c-gold'],
  "🧘":['moon','c-blue'],
  "⭐":['starFill','c-gold'],
  "📏":'ruler',
  "💪":'dumbbell',
  "🏫":'gradCap',
  "📉":['trendDown','c-red'],
  "🧪":'flask',
  "🏠":'home',
  "🎤":'mic',
  "🚑":['medical','c-red'],
  "✅":['checkSquare','c-green'],
  "🏚":['home','c-muted'],
  "★":['starFill','c-gold'],
  "🎮":'gamepad',
  "👟":'shoe',
  "🤕":['bandage','c-red'],
  "💰":['cash','c-green'],
  "🧑‍🏫":'clipboard',
  "🎓":'gradCap',
  "💍":['ring','c-gold'],
  "🪑":'bench',
  "🗳":'clipboard',
  "🎙":'mic',
  "🥇":['medal','c-gold'],
  "⚠":['alert','c-gold'],
  "🥊":['swords','c-orange'],
  "⚡":['bolt','c-gold'],
  "📅":'calendar',
  "📸":'camera',
  "🌍":'globe',
  "🟢":['dot','c-green'],
  "🟡":['dot','c-gold'],
  "🔴":['dot','c-red'],
  "🧬":'dna',
  "🎰":'dice',
  "🌎":'globe',
  "🏈":'football',
  "🚨":['alert','c-red'],
  "🌟":['sparkle','c-gold'],
  "📵":['phoneOff','c-red'],
  "🥶":['snowflake','c-blue'],
  "🧑‍🤝‍🧑":'users',
  "🎥":'video',
  "📱":'phone',
  "📺":'tv',
  "🦘":'arrowUp',
  "🎖":'medal',
  "🚫":['ban','c-red'],
  "❌":['xCircle','c-red'],
  "💥":['burst','c-orange'],
  "📞":'phone',
  "🛌":'moon',
  "🙅":'ban',
  "🛫":'arrowUp',
  "😂":'faceGrin',
  "🌀":'swirl',
  "⬜":['square','c-muted'],
  "🎲":'dice',
  "◀":'chevL',
  "▶":'chevR',
  "🦾":'dumbbell',
  "🔺":['triangle','c-red'],
  "🔒":['lock','c-muted'],
  "🧃":'bolt',
  "💼":'briefcase',
  "➕":'plus',
  "📣":['megaphone','c-orange'],
  "🎚":'sliders',
  "👨‍👦":'users',
  "📰":'news',
  "🤒":['medical','c-red'],
  "😬":'faceSad',
  "🦵":['bandage','c-red'],
  "🧓":['clock','c-muted'],
  "🌴":['sun','c-gold'],
  "📋":'clipboard',
  "😷":['medical','c-red'],
  "🎁":['gift','c-gold'],
  "🩹":['bandage','c-red'],
  "💔":['heartCrack','c-red'],
  "🎉":['sparkle','c-gold'],
  "✍":'pen',
  "🫁":'pulse',
  "🧤":'shield',
  "👴":'user',
  "📤":'logout',
  "🩼":['bandage','c-red'],
  "👍":['check','c-green'],
  "🤐":'ball',
  "🥈":['medal','c-muted'],
  "😴":'moon',
  "🙌":['check','c-green'],
  "🧑‍💼":'clipboard',
  "😒":'faceNeutral',
  "🛋":'moon',
  "📲":'phone',
  "🤷":'faceNeutral',
  "🥋":'clipboard',
  "🍑":'bulb',
  "🕰":'clock',
  "👋":'logout',
  "🔁":'refresh',
  "📊":'bars',
  "🕺":'music',
  "💿":'disc',
  "😐":'faceNeutral',
  "😁":'faceGrin',
  "😎":'faceCool',
  "😏":'faceSmirk',
  "😡":['faceMad','c-red'],
  "😉":'faceWink',
  "🐻":'dumbbell',
  "🦄":'sparkle',
  "🏛":['pillars','c-gold'],
  "💀":'bust',
  "🐜":'ruler',
  "🗼":'tower',
  "📜":'gradCap',
  "🦿":'shield',
  "💦":['flame','c-orange'],
  "🟥":['card','c-red'],
  "🏟":'home',
  "🎂":['gift','c-gold'],
  "🧒":['heart','c-red'],
  "🤦":'faceSad',
  "🟨":['card','c-gold'],
  "🗞":'news',
  "🎨":'sparkle',
  "🐶":['heart','c-red'],
  "🎵":'music',
  "💾":['disc','c-orange'],
  "💯":['flame','c-orange'],
  "🚀":['arrowUp','c-orange'],
  "👕":['shirt','c-gold'],
  "🩺":['medical','c-green'],
  "🚗":'clock',
  "🍕":['medical','c-red'],
  "🔇":['snowflake','c-blue'],
  "🧹":['bench','c-muted'],
  "⚪":['dot','c-muted'],
  "🏙":['cash','c-green'],
  "💉":'flask',
  "🏕":'target',
  "⬆":'arrowUp',
  "🏖":['sun','c-gold'],
  "🏝":['sun','c-gold'],
  "🌏":'globe',
  "🍔":'dumbbell',
  "🎬":'video',
  "☆":['star','c-muted'],
  "●":['pip','c-orange'],
  "○":['pipEmpty','c-muted'],
  "➖":'minus',
  "⏩":'fast',
  "⏭":'skip',
  "📝":'pen'
};
