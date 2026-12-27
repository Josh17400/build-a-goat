// Shared Canvas 2D scenery for Shootout, Combine and Ranked SimCast.
// All screen coordinates are logical pixels. Scale the destination context by DPR
// once, then pass {cache, time} to the draw calls. Time is playback milliseconds,
// spin is radians. No wall clock, gameplay RNG, animation loop or DOM mount.
//
//   const cache = ArenaRenderer.createArenaCache(360, 420, 2);
//   const cam = ArenaRenderer.createCamera({station: 1});
//   ArenaRenderer.drawHalfCourt(ctx, cam, {cache, time, heat: 1});
//   ArenaRenderer.drawHoop(ctx, cam, {cache, layer: 'back', clockText: '4.8'});
//   // Draw a ball crossing the cylinder here.
//   ArenaRenderer.drawHoop(ctx, cam, {cache, layer: 'front', netWhip: 0.6});
//
// Without a cache, pass {w, h, dpr} or use the canvas's natural dimensions.
// Caches are per view. Recreate on resize. In Node, supply {createCanvas}
// to build immediately or let the first native Canvas context supply it.
const ArenaRenderer = (() => {
  'use strict';

  const PI = Math.PI, TAU = PI*2;
  const GOLD = '#ffcf72', IVORY = '#fff5d9', INK = '#0a1020';
  const BASE = -5.25, FT = 13.75, SPAN = 83.5; // 94 ft minus two baseline offsets
  const unit = n => Math.max(0,Math.min(1,n));
  const mix = (a,b,t) => a+(b-a)*t;
  const number = (value,fallback=0) => Number.isFinite(value) ? value : fallback;
  const timeOf = o => o.reducedMotion ? 0 : number(o.time);

  function randomStream(seed) {
    return () => (seed=seed*16807%2147483647)/2147483647;
  }

  function stops(g,...colors) {
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  }

  function rect(c,x,y,w,h,color,r=0) {
    c.fillStyle = color;
    if (!r || !c.roundRect) return c.fillRect(x,y,w,h);
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fill();
  }

  function inkPath(c,color,width) {
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }

  function trace(c,pts,color,width=0) {
    c.beginPath();
    c.moveTo(pts[0].x,pts[0].y);
    for (let i=1;i<pts.length;i++) c.lineTo(pts[i].x,pts[i].y);
    inkPath(c,color,width);
  }

  function line(c,x,y,u,v,color,width) {
    c.beginPath();
    c.moveTo(x,y);
    c.lineTo(u,v);
    inkPath(c,color,width);
  }

  function oval(c,x,y,rx,ry,color,width=0,start=0,end=TAU) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,start,end);
    inkPath(c,color,width);
  }

  function pool(c,x,y,rx,ry,color) {
    c.save();
    c.translate(x,y);
    c.scale(rx,ry);
    // Fade the same hue to zero alpha so the pool has no dark fringe.
    const edge = color[0]==='#' && color.length>=7 ? color.slice(0,7)+'00' : 'transparent';
    oval(c,0,0,1,1,stops(c.createRadialGradient(0,0,0,0,0,1),color,edge));
    c.restore();
  }

  function label(c,str,x,y,size,color,maxWidth) {
    c.font = `italic 900 ${size}px "Arial Black",Arial,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(str,x,y,maxWidth);
  }

  function star(c,x,y,r,color) {
    c.beginPath();
    for (let i=0;i<10;i++) {
      const a = i*PI/5, d = i%2 ? .44*r : r;
      c.lineTo(x+d*Math.sin(a),y-d*Math.cos(a));
    }
    inkPath(c,color);
  }

  const quad = (at,x,y,w,h) => [at(x,y),at(x+w,y),at(x+w,y+h),at(x,y+h)];
  function outline(c,points,color,width) {
    trace(c,[...points,points[0]],color,width);
  }

  function arc(at,x,y,r,start=0,end=TAU,n=48) {
    const pts = [];
    for (let i=0;i<=n;i++) {
      const a = mix(start,end,i/n);
      pts.push(at(x+r*Math.cos(a),y+r*Math.sin(a)));
    }
    return pts;
  }

  // Camera presets are usable as-is. wx/wy locate the shooter's feet. yaw is
  // measured from +Y, x/y/z locate the eye, focal is in 420-high reference
  // pixels and horizon is a fraction of view height. Slide the lens a little
  // off-axis at the corners so that the glass never collapses to a line.
  function createCamera(opts={}) {
    if (typeof opts === 'number') opts = {station:opts};
    const preset = typeof opts.station === 'number' ? SHOOTOUT_STATIONS[opts.station] : opts.station;
    const o = preset ? {...preset,...opts} : opts;
    const wx = number(o.wx), wy = number(o.wy,24);
    const angle = number(o.angle,Math.atan2(wx,wy));
    const distance = Math.max(1,number(o.distance,Math.hypot(wx,wy)));
    const side = Math.sin(angle);
    const yaw = number(o.yaw,angle-Math.asin(3.8*side/Math.max(4,distance)));
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const depth = distance*Math.cos(angle-yaw);
    const offset = 2.15*side;
    return {
      name:o.name, angle,distance,yaw,sin,cos,side,
      wx:distance*side, wy:distance*Math.cos(angle),
      x:number(o.x,2*depth*sin+offset*cos), y:number(o.y,2*depth*cos-offset*sin),
      z:number(o.z,14), focal:number(o.focal,21*depth), horizon:number(o.horizon,.2),
      moving:!!o.moving
    };
  }

  const SHOOTOUT_STATIONS = Object.freeze([
    ['Left Corner',-22,3],['Left Wing',-18,15.5],['Top of Key',0,24],
    ['Right Wing',18,15.5],['Right Corner',22,3]
  ].map(([name,wx,wy]) => Object.freeze(createCamera({name,wx,wy}))));
  const COMBINE_CAM = Object.freeze(createCamera({
    name:'Combine',wx:0,wy:24,y:55,z:18.5,focal:565,horizon:.095
  }));

  // Interpolate the eye around the arc. Callers control easing and can
  // skip straight to t=1.
  function lerpCamera(cur,target,t) {
    const a = createCamera(cur), b = createCamera(target);
    t = unit(number(t));
    if (!t || t===1) return t ? b : a;
    const blend = key => mix(a[key],b[key],t);
    const yaw = blend('yaw'), sin = Math.sin(yaw), cos = Math.cos(yaw);
    const depth = mix(a.x*a.sin+a.y*a.cos,b.x*b.sin+b.y*b.cos,t);
    const offset = mix(a.x*a.cos-a.y*a.sin,b.x*b.cos-b.y*b.sin,t);
    return createCamera({
      angle:blend('angle'),distance:blend('distance'),yaw,moving:true,
      x:depth*sin+offset*cos,y:depth*cos-offset*sin,
      z:blend('z'),focal:blend('focal'),horizon:blend('horizon')
    });
  }

  // +X right, +Y away from the basket, +Z up. scale is pixels per foot.
  function project(wx,wy,wz,cam=SHOOTOUT_STATIONS[2],w=360,h=420) {
    const dx = wx-cam.x, dy = wy-cam.y;
    const scale = cam.focal*(h/420)/Math.max(2,-dx*cam.sin-dy*cam.cos);
    return {x:w*.5+(dx*cam.cos-dy*cam.sin)*scale,y:h*cam.horizon+(cam.z-wz)*scale,scale};
  }

  // nx=0 and 1 are the hoop centers at ny=.5. Baselines extend 5.25 ft
  // farther. The shared perspective division keeps all straight lines straight.
  // Vertical displacement and sprite sizing use the same foreshortening.
  function projectSideline(nx,ny,nz=0,w=360,h=220) {
    const k = 1/(1+.32*(1-ny));
    const scale = Math.min(.92*w/94,h*.021)*k;
    return {x:w*(.5+(nx-.5)*(.92*SPAN/94)*k),y:h*(.239+.67*ny*k)-nz*scale,scale};
  }

  // Offscreen canvases never enter the page. A VM with no Canvas factory
  // can still render into its supplied context using the direct path.
  function surface(view,w=view.w,h=view.h,dpr=view.dpr) {
    const width = Math.max(1,Math.round(w*dpr)), height = Math.max(1,Math.round(h*dpr));
    let canvas;
    if (view.createCanvas) canvas = view.createCanvas(width,height);
    else if (typeof document !== 'undefined' && document?.createElement) {
      canvas = document.createElement('canvas');
      if (!canvas) return null;
      canvas.width = width;
      canvas.height = height;
    } else if (typeof OffscreenCanvas !== 'undefined') canvas = new OffscreenCanvas(width,height);
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) return null;
    ctx.scale(width/w,height/h);
    return {canvas,ctx};
  }

  function dimensions(w,h,dpr,o) {
    return {w:Math.max(1,w),h:Math.max(1,h),dpr:Math.max(1,Math.min(2,number(dpr,1))),
      createCanvas:o.createCanvas};
  }

  const halfViews = new WeakMap(), sideViews = new WeakMap();
  function viewFor(c,o,side=false) {
    const views = side ? sideViews : halfViews;
    const build = side ? createSidelineCache : createArenaCache;
    const dpr = Math.max(1,Math.min(2,number(o.dpr,1)));
    const w = o.w || c.canvas?.width/dpr || 360, h = o.h || c.canvas?.height/dpr || (side ? 220 : 420);
    let v = o.cache || views.get(c);
    if (!o.cache && (!v || v.w!==w || v.h!==h || v.dpr!==dpr ||
        (side && ['homeName','awayName','homeColor','awayColor'].some(k => o[k]!=null && v[k]!==o[k])))) {
      v = build(w,h,dpr,o);
      views.set(c,v);
    }
    // Native Node canvases have constructible surfaces. Plain VM test
    // doubles fall through to direct drawing without needing a DOM shim.
    if (typeof document==='undefined' && !v.bowl && !v.canvas && !v.createCanvas) {
      const Native = c.canvas?.constructor;
      if ((Native?.name==='CanvasElement' || Native?.name==='Canvas') && Native.prototype?.getContext) {
        const createCanvas = (width,height) => new Native(width,height);
        Object.assign(v,build(v.w,v.h,v.dpr,{...v,createCanvas}));
      }
    }
    return v;
  }

  // ----- Fixed scenery shared by the two cameras -----

  function crowd(c,width,rows,top,gap,seed) {
    const rand = randomStream(seed);
    const shirts = ['#384c70','#91603c','#202b43','#673445','#6b7692','#192339','#444062'];
    for (let row=0;row<rows;row++) {
      const step = gap*(.75+row*.035), y = top+row*gap;
      rect(c,0,y+gap*.55,width,1.6,'#050a15');
      for (let x=-step;x<width;x+=step) {
        if (x%116>108) continue; // aisles
        const px = x+rand()*step*.63, py = y-rand()*gap*.48, r = step*.24;
        oval(c,px,py+2.9*r,2.05*r,2.55*r,shirts[Math.floor(rand()*shirts.length)]);
        oval(c,px,py,r,1.28*r,rand()<.21 ? '#d0976f' : '#80645a');
        oval(c,px,py-r*.72,r*1.07,r*.8,'#11192c');
        if (rand()<.055) {
          pool(c,px,py,6,6,rand()<.6 ? '#d7ecff99' : '#ffdaa290');
          rect(c,px-.7,py-.7,1.4,1.4,'#fff6cf');
        }
      }
    }
    rect(c,0,top-gap,width,(rows+2)*gap,
      stops(c.createLinearGradient(0,top,0,top+rows*gap),'#060b21ab','#0e14335e','#070c1bd4'));
  }

  function panorama(c,w,h) {
    c.save();
    c.scale(w/720,h/225);
    rect(c,0,0,720,225,stops(c.createLinearGradient(0,0,0,225),'#060916','#23344f','#090e1e'));
    for (let x=0;x<720;x+=36) {
      line(c,x,0,x+18,26,'#344059',1.8);
      line(c,x+18,26,x+36,0,'#243046',1.8);
      rect(c,x,25,36,3,'#344055');
      rect(c,x+5,28,20,1,'#506484');
    }
    crowd(c,720,19,38,8.5,518);
    for (const y of [73,117,162]) {
      rect(c,0,y,720,9,INK);
      rect(c,0,y,720,1.3,'#af723a');
      rect(c,0,y+7,720,.7,GOLD);
      for (let x=0;x<720;x+=36) {
        rect(c,x+6,y+3,26,2,x%108 ? '#415880' : '#e5903e');
        star(c,x+2,y+4,2.4,'#ffde93');
      }
    }
    // Paired lamps aim through the haze toward a common pool on the floor.
    for (let x=60;x<720;x+=120) {
      const aim = x+(x%240===60 ? 88 : -88);
      const beam = stops(c.createLinearGradient(x,15,aim,195),'#fff3ce45','#ffe1a919','#ffe1a900');
      trace(c,[{x:x-15,y:17},{x:x+15,y:17},{x:aim+51,y:203},{x:aim-51,y:203}],beam);
      pool(c,x,17,64,60,'#ffcb9296');
      rect(c,x-25,10,50,11,'#090f1d',2);
      for (let j=-2;j<=2;j++) {
        rect(c,x+j*9-3.6,13,7.2,4,'#fffdec',1);
        pool(c,x+j*9,15,15,15,'#fff6cfed');
      }
      pool(c,x,15,54,3,'#fffde2ed');
    }
    c.restore();
  }

  // Group staggered boards by finish so a moving camera can submit the
  // visible faces in just seven fills. Grain returns when the lens settles.
  const mapleTones = ['#d79150','#e9a860','#df9a54','#edb370','#d99756','#eba45c','#e5a060'];
  function plankLayout(length) {
    const rand = randomStream(186);
    const groups = mapleTones.map(() => []);
    for (let i=0;i<80;i++) {
      const x = i*.625-25;
      for (let y=BASE-rand()*7;y<length+BASE;) {
        const len = 5+rand()*5;
        const start = Math.max(BASE,y), end = Math.min(BASE+length,y+len);
        if (end>start) groups[Math.floor(rand()*groups.length)].push({x,y:start,end});
        y += len;
      }
    }
    return groups;
  }
  const halfPlanks = plankLayout(47);

  function maple(c,at,length,w,h,moving) {
    const edge = quad(at,-25,BASE,50,length);
    trace(c,edge,'#dda060');
    const groups = length===47 ? halfPlanks : plankLayout(length);
    for (let i=0;i<groups.length;i++) {
      c.beginPath();
      for (const {x,y,end} of groups[i]) {
        const a = at(x,y), b = at(x+.625,end);
        if ((a.y>h && b.y>h) || (a.x<-20 && b.x<-20) || (a.x>w+20 && b.x>w+20)) continue;
        const d = at(x+.625,y), e = at(x,end);
        if (moving) {
          c.moveTo(a.x,a.y);
          c.lineTo(d.x,d.y);
          c.lineTo(b.x,b.y);
          c.lineTo(e.x,e.y);
          c.closePath();
        } else {
          trace(c,[a,d,b,e],mapleTones[i]);
          trace(c,[d,a,e],'#67331150',.48);
          trace(c,[at(x+.09,y),at(x+.1,end)],'#fff5b952',.55);
          trace(c,[at(x+.42,y),at(x+.33,mix(y,end,.6)),at(x+.47,end)],'#73281026',.5);
        }
      }
      if (moving) inkPath(c,mapleTones[i]);
    }
    trace(c,edge,stops(c.createLinearGradient(0,h*.28,0,h),'#fff2ce83','#ffd79224','#7e341645'));
    return edge;
  }

  function paintEnd(c,at,color,s) {
    const lane = quad(at,-8,BASE,16,19);
    c.save();
    c.globalAlpha *= .94;
    trace(c,lane,color);
    c.restore();
    const a = at(0,BASE), b = at(0,FT);
    trace(c,lane,stops(c.createLinearGradient(a.x,a.y,b.x,b.y),'#10091d72','#ffb45d17','#240a213e'));
    const crest = [];
    for (let i=0;i<10;i++) {
      const r = i%2 ? 1.4 : 3.4;
      crest.push(at(r*Math.sin(i*PI/5),7.5-r*Math.cos(i*PI/5)));
    }
    trace(c,crest,'#ffdf9470');
    trace(c,arc(at,0,7.5,3.75),'#ffd99a61',s*.65);
    outline(c,lane,IVORY,1.55*s);
    trace(c,arc(at,0,FT,6,0,PI,32),IVORY,1.55*s);
    c.setLineDash([4.5*s,4.5*s]);
    trace(c,arc(at,0,FT,6,PI,TAU,32),'#fff2d7d9',1.25*s);
    c.setLineDash([]);
    trace(c,[at(4,-1.25),...arc(at,0,0,4,0,PI,32),at(-4,-1.25)],IVORY,1.45*s);
    for (const sign of [-1,1]) for (let i=0;i<4;i++) {
      const y = 1.7+3.2*i;
      trace(c,[at(sign*8,y),at(sign*8.9,y)],IVORY,(i ? 1.6 : 3.6)*s);
    }
    const angle = Math.acos(22/23.75);
    const three = [at(22,BASE),...arc(at,0,0,23.75,angle,PI-angle,84),at(-22,BASE)];
    trace(c,three,'#783a226e',4.6*s);
    trace(c,three,'#ffcf6cbd',3.5*s);
    trace(c,three,IVORY,2.5*s);
    return three;
  }

  function reflection(c,x,y,w,h) {
    pool(c,x,y,w,h,'#ffe9a880');
    for (let i=-2;i<=2;i++) {
      pool(c,x+w*.082*i,y+h*.12,w*.045,h*.92,'#fff3b744');
      pool(c,x+w*.082*i,y+h*.14,w*.046,h*.031,'#ffffdfad');
    }
  }

  // ----- Over-the-shoulder court -----

  // Optionally prewarm known views at setup with {cameras: SHOOTOUT_STATIONS}
  // or {cameras: [COMBINE_CAM]}. Otherwise each view is baked on first use.
  function createArenaCache(w=360,h=420,dpr=1,opts={}) {
    const v = dimensions(w,h,dpr,opts);
    v.paintColor = opts.paintColor || '#6d1c24';
    v.accentColor = opts.accentColor || GOLD;
    v.ribbonText = opts.ribbonText ?? 'ALL-STAR ARENA · BUILD A GOAT';
    v.bowlH = h*225/420;
    const bowl = surface(v,2*w,v.bowlH);
    if (bowl) panorama(bowl.ctx,2*w,v.bowlH);
    v.bowl = bowl?.canvas;
    v.floors = new Map();
    // Bound the working set to six phone-size bitmaps (~14 MiB at 2x).
    v.limit = Math.max(1,Math.min(6,Math.floor(360*420*24/(w*h*v.dpr*v.dpr))));
    if (bowl) for (const cam of opts.cameras || []) {
      if (!cam.moving) floorLayer(v,cam,v.paintColor,v.accentColor,opts.goldSpotlight);
    }
    return v;
  }

  // Build each visible LED panel in its own projected plane. Cache the metal
  // housings with the floor and retain the transforms for scrolling artwork.
  function boards(c,view,at,accent) {
    const {w,h} = view;
    const panels = [];
    function run(x,y,dx,dy,n) {
      for (let i=0;i<n;i++) {
        const point = (u,z) => at(x+dx*(i+u),y+dy*(i+u),z);
        const a = point(0,0), b = point(1,0), l = point(0,3), r = point(1,3);
        if (b.x<=a.x || b.x<0 || a.x>w || Math.min(l.y,r.y)>h) continue;
        const face = [l,r,b,a];
        trace(c,face,stops(c.createLinearGradient(l.x,l.y,a.x,a.y),INK,'#382334','#0e1020'));
        trace(c,[l,r],accent,h/400);
        trace(c,[a,b],'#a85b2a',h/250);
        trace(c,[l,a],'#080b14',1);
        const mid = point(.5,1.5);
        panels.push({face,mid,dx:(b.x-a.x)/200,dy:((b.y-a.y)+(r.y-l.y))/400});
      }
    }
    run(-34,-14,17,0,4);
    run(-34,42,0,-56/3,3);
    run(34,-14,0,56/3,3);
    return panels;
  }

  function ribbonArt(c,text,accent) {
    for (let j=-1;j<=2;j++) {
      label(c,text,j*200,0,10.3,accent,176);
      star(c,j*200+98,0,4.8,'#fff0b5');
    }
    rect(c,-160,2,520,.65,'#fffcdf40');
  }

  function lightBoards(c,v,panels,text,accent,time) {
    const scroll = time*.012%200;
    if (v.bowl && (v.led?.text!==text || v.led?.accent!==accent)) {
      const tape = surface(v,520,16,2);
      if (tape) {
        tape.ctx.translate(160,8);
        ribbonArt(tape.ctx,text,accent);
        v.led = {text,accent,canvas:tape.canvas};
      }
    }
    for (const {face,mid,dx,dy} of panels) {
      c.save();
      trace(c,face,'#00000000');
      c.clip();
      c.transform(dx,dy,0,mid.scale/7,mid.x,mid.y);
      c.translate(-scroll,0);
      if (v.led) c.drawImage(v.led.canvas,-160,-8,520,16);
      else ribbonArt(c,text,accent);
      c.restore();
    }
  }

  function halfBackground(c,v,cam,paint,accent,layer) {
    const {w,h} = v, s = h/420;
    const at = (x,y,z=0) => project(x,y,z,cam,w,h);
    rect(c,0,0,w,h,INK);
    const offset = Math.round((cam.yaw*.86+2)%2*w*v.dpr)/v.dpr;
    for (const x of [-offset,2*w-offset]) {
      if (x>=w || x+2*w<=0) continue;
      if (v.bowl) c.drawImage(v.bowl,x,0,2*w,v.bowlH);
      else {
        c.save();
        c.translate(x,0);
        panorama(c,2*w,v.bowlH);
        c.restore();
      }
    }
    const apron = stops(c.createLinearGradient(0,.32*h,0,h),'#1b1527','#541e32','#181329');
    trace(c,quad(at,-34,-14,68,58),apron);
    layer.panels = boards(c,v,at,accent);
    trace(c,[at(-25.6,42),at(-25.6,-5.85),at(25.6,-5.85),at(25.6,42)],'#edb86ea6',s);
    for (const sign of [-1,1]) for (let i=0;i<5;i++) {
      const pts = [], x = sign*(6.5+i*3.8);
      for (let j=0;j<10;j++) {
        const r = j%2 ? .52 : 1.23;
        pts.push(at(x+r*Math.sin(j*PI/5),-9-r*Math.cos(j*PI/5)));
      }
      trace(c,pts,'#ffcc847e');
    }
    const floor = maple(c,at,47,w,h,cam.moving);
    layer.three = paintEnd(c,at,paint,s);
    outline(c,floor,IVORY,s*2.1);
    if (cam.moving) return;
    c.save();
    trace(c,floor,'#00000000');
    c.clip();
    const p = at(0,2);
    reflection(c,p.x,p.y,122*s,51*s);
    for (const d of [-1,1]) {
      pool(c,p.x+d*111*s,h*.63,53*s,h*.4,'#fffcd071');
      trace(c,[{x:p.x+d*95*s,y:h*.39},{x:p.x+d*109*s,y:h*.39},
        {x:p.x+d*156*s,y:h},{x:p.x+d*118*s,y:h}],'#fff7d123');
    }
    rect(c,0,0,w,h,stops(c.createRadialGradient(w*.5,h*.58,h*.1,w*.5,h*.58,h*.64),
      '#3d101800','#37133109','#130d2899'));
    c.restore();
  }

  function goldLight(c,cam,w,h) {
    const foot = project(cam.wx,cam.wy,0,cam,w,h);
    const top = w*.5, spread = 5.2*foot.scale;
    const beam = stops(c.createLinearGradient(0,0,0,foot.y),'#ffdd77b5','#ffc52c45','#ffce570f');
    for (const k of [1,.65]) {
      trace(c,[{x:top-8*k,y:0},{x:top+8*k,y:0},
        {x:foot.x+spread*k,y:foot.y},{x:foot.x-spread*k,y:foot.y}],beam);
    }
    pool(c,top,0,w*.32,h*.12,'#fff5a1e0');
    pool(c,foot.x,foot.y,spread*1.45,spread*.44,'#fff09bc7');
    oval(c,foot.x,foot.y,spread,spread*.29,'#ffdf72a1',1.3*h/420);
  }

  // Cue names describe defender behavior. Indicate the available response
  // only when the play controller explicitly supplies a cue.
  function laneCue(c,cam,w,h,cue,time) {
    const at = (x,y) => project(x,y,0,cam,w,h);
    const s = h/420, pulse = 1+.11*Math.cos(time*.009);
    const pass = cue==='double', jumper = cue==='sag', back = cue==='closeout';
    const side = cue==='left' ? 1 : cue==='right' ? -1 : 0;
    if (!pass && !side && !jumper && !back) return;
    const x = cam.wx, y = cam.wy;
    if (pass) {
      const pts = [];
      for (let i=0;i<=32;i++) {
        const t = i/32;
        pts.push(at(mix(x,-12,t)-2*Math.sin(PI*t),mix(y,9,t)));
      }
      trace(c,pts,'#38ffbb42',10*s);
      c.setLineDash([8*s,4*s]);
      trace(c,pts,'#d4ffea',2*s);
      c.setLineDash([]);
      trace(c,arc(at,-12,9,2.15*pulse),'#41ffc0',2*s);
    } else if (jumper) {
      trace(c,arc(at,x,y,3*pulse),'#23f8ab4a',8*s);
      trace(c,arc(at,x,y,3*pulse),'#eefff1',2*s);
    } else {
      const cx = x+side*4.9, cy = y+(back ? .47 : -6);
      const center = at(cx,cy);
      pool(c,center.x,center.y,4*center.scale,3*center.scale,'#0cff9fd9');
      const dx = side*.62, dy = back ? 1 : -.8;
      for (let j=-1;j<=1;j++) {
        const u = cx+dx*j*1.7, v = cy+dy*j*1.7;
        const pts = [at(u+dy*1.4,v-dx*1.4),at(u+dx*pulse,v+dy*pulse),at(u-dy*1.4,v+dx*1.4)];
        trace(c,pts,'#075946c7',6*s);
        trace(c,pts,'#bfffe4',3*s);
      }
    }
  }

  function floorLayer(v,cam,paint,accent,gold) {
    const key = [cam.x,cam.y,cam.yaw,cam.focal,cam.z,cam.horizon,paint,accent,
      gold ? cam.wx+','+cam.wy : ''].join('|');
    let layer = v.floors.get(key);
    if (layer) return layer;
    if (v.floors.size>=v.limit) {
      const oldest = v.floors.keys().next().value;
      layer = v.floors.get(oldest);
      v.floors.delete(oldest);
    } else layer = surface(v);
    halfBackground(layer.ctx,v,cam,paint,accent,layer);
    if (gold) goldLight(layer.ctx,cam,v.w,v.h);
    v.floors.set(key,layer);
    return layer;
  }

  // paintColor, accentColor and ribbonText override the cache defaults.
  // heat = 0/1/2. Combine uses goldSpotlight and laneCue = left, right,
  // sag, closeout or double. reducedMotion freezes ambient animation.
  // During a sweep, submit the changing geometry directly to the destination
  // to avoid a full bitmap copy. Live effects never invalidate the hardwood.
  function drawHalfCourt(c,cam=SHOOTOUT_STATIONS[2],opts={}) {
    const v = viewFor(c,opts), {w,h} = v, time = timeOf(opts);
    const paint = opts.paintColor || v.paintColor, accent = opts.accentColor || v.accentColor;
    halfViews.set(c,v);
    c.save();
    const layer = v.bowl && !cam.moving ? floorLayer(v,cam,paint,accent,opts.goldSpotlight) : {};
    if (layer.canvas) c.drawImage(layer.canvas,0,0,w,h);
    else {
      halfBackground(c,v,cam,paint,accent,layer);
      if (opts.goldSpotlight) goldLight(c,cam,w,h);
    }
    lightBoards(c,v,layer.panels,opts.ribbonText ?? v.ribbonText,accent,time);
    if (!opts.reducedMotion) {
      const frame = Math.floor(time/750), f = unit(1-(time%750)/115);
      if (f>0) {
        const x = w*(.08+.84*((frame*113+76)%331)/331), y = h*(.1+((frame*67+22)%83)/420);
        pool(c,x,y,13*f,13*f,'#d7f3ffda');
        line(c,x-6*f,y,x+6*f,y,'#eaffff',.9);
        line(c,x,y-4*f,x,y+4*f,'#eaffff',.75);
      }
    }
    if (opts.heat>0) {
      const hot = opts.heat>=2, s = h/420;
      trace(c,layer.three,hot ? '#ff370047' : '#ffa11347',s*(hot ? 17 : 11));
      trace(c,layer.three,hot ? '#ff4a06df' : '#ff8505bc',s*6);
      trace(c,layer.three,hot ? '#ffffa2' : '#ffea95',s*2.6);
    }
    if (opts.laneCue) laneCue(c,cam,w,h,opts.laneCue,time);
    c.restore();
  }

  // ----- Basket hardware -----

  const digits = [63,6,91,79,102,109,125,7,127,111];
  const bars = [[-2,-6,2,-6],[3,-5,3,-1],[3,1,3,5],[-2,6,2,6],
    [-3,1,-3,5],[-3,-5,-3,-1],[-2,0,2,0]];

  function shotClock(c,top,scale,o) {
    const str = String(o.clockText ?? '24').slice(0,6);
    const bright = o.urgent && !o.reducedMotion ? .5+.5*Math.sin(timeOf(o)*.018) : 0;
    const advance = ch => ch==='.' || ch===':' ? 4 : 10;
    let length = 0;
    for (const ch of str) length += advance(ch);
    const hw = Math.max(15,length*.5+5);
    c.save();
    c.translate(top.x,top.y-scale*13);
    c.scale(scale,scale);
    rect(c,-4,10,8,4,'#384355');
    rect(c,-hw,-12,hw*2,24,o.urgent ? '#ff6349' : '#a3b4c5',2.5);
    rect(c,-hw+1,-11,hw*2-2,22,'#080a13',2);
    rect(c,-hw+3,-8.5,hw*2-6,17,'#310c17',1.5);
    pool(c,0,0,hw+9,15,'#ff110053');
    c.beginPath();
    let dx = -length/2;
    for (const ch of str) {
      const x = dx+advance(ch)*.5;
      if (ch==='.' || ch===':') {
        c.moveTo(x,4.8);
        c.lineTo(x,5.5);
        if (ch===':') { c.moveTo(x,-3); c.lineTo(x,-3.7); }
      } else {
        for (let i=0;i<7;i++) if (digits[ch] & (1<<i)) {
          const [a,b,d,e] = bars[i];
          c.moveTo(x+a,b);
          c.lineTo(x+d,e);
        }
      }
      dx += advance(ch);
    }
    c.lineCap = 'round';
    inkPath(c,'#ff1e2436',5+bright*3);
    inkPath(c,'#ff261e85',3+bright);
    inkPath(c,o.urgent ? '#ff9b80' : '#ff5342',1.65+bright*.4);
    c.restore();
  }

  // The mounting post and glass share the local basket coordinates in either
  // view. The clock faces the camera independently of the backboard angle.
  function support(c,at,s,accent) {
    const post = (y,z) => at(0,y,z);
    const base = post(-8.4,0), top = post(-7.7,8.1), mount = post(-1.4,10);
    pool(c,base.x,base.y,35*s,9*s,'#110e1fc2');
    trace(c,[base,top,mount],INK,15*s);
    trace(c,[base,top,mount],'#48566b',10.5*s);
    trace(c,[top,mount],'#a2b5ca',1.7*s);
    trace(c,[post(-7.7,5.2),post(-3,9.5)],'#10192a',5*s);
    const w = base.scale*1.56, h = base.scale*6.7;
    rect(c,base.x-w,base.y-4*s,2*w,7*s,'#050b13',2*s);
    rect(c,base.x-w,base.y-h,2*w,h,stops(c.createLinearGradient(base.x-w,0,base.x+w,0),
      '#0b0f1c','#38465c','#192337','#070e1c'),3*s);
    rect(c,base.x-w+s,base.y-h+2*s,s,h-5*s,'#94aac37a');
    rect(c,base.x-w,base.y-6*s,2*w,2*s,accent);
    star(c,base.x,base.y-h*.35,6*s,accent);
    const glass = (x,z) => at(x,-1.4,z);
    const pane = quad(glass,-3.4,9.35,6.8,4.1);
    trace(c,pane,'rgba(215,235,255,0.18)');
    for (const x of [-3.25,-2.59,.93]) {
      const stripe = x===-3.25 ? .48 : .22;
      trace(c,[glass(x,9.35),glass(x+1.85,13.45),glass(x+stripe+1.85,13.45),
        glass(x+stripe,9.35)],'#faffff54');
    }
    const aluminum = stops(c.createLinearGradient(pane[0].x,pane[0].y,pane[2].x,pane[2].y),
      '#59677d','#eefbff','#6a7a91','#f4ffff');
    outline(c,pane,INK,s*6);
    outline(c,pane,aluminum,s*5);
    outline(c,pane,'#e42b35',s*3.4);
    outline(c,pane,'#edf8ff',s*1.45);
    trace(c,[pane[0],pane[1]],'#92a9c1',s*4.6);
    trace(c,[pane[0],pane[1]],'#243045',s*2.6);
    const square = quad(glass,-1.18,10,2.36,1.8);
    outline(c,square,'#ffffed',s*2.65);
    outline(c,square,'#ff662f',s*.95);
    trace(c,[mount,post(0,10)],'#722319',s*4.5);
    trace(c,[mount,post(0,10)],'#fa571f',s*2.5);
  }

  // Signed, normalized impulses (-1..1). The controller owns the decay so
  // the two passes always meet, even with pause, scrubbing or dropped frames.
  function cylinder(c,p,r,tilt,o,front) {
    const impulse = n => o.reducedMotion ? 0 : Math.max(-1,Math.min(1,number(n)));
    const flex = impulse(o.rimFlex), whip = impulse(o.netWhip), rattle = impulse(o.netRattle);
    const x = p.x, y = p.y+r*.39*flex, ry = r*tilt, sign = front ? 1 : -1;
    const stroke = Math.max(.42,r/8.6);
    const cols = r<5 ? 4 : 7, rows = r<5 ? 4 : 7;
    let prev = [];
    c.beginPath();
    for (let i=0;i<=rows;i++) {
      const v = i/rows, pull = whip*v*v;
      const radius = r*(1-.41*v+.45*pull+.08*rattle*v);
      const drift = r*(.48*pull+.32*rattle*v*Math.sin(v*5)+.12*flex*v);
      const row = [];
      for (let j=0;j<=cols;j++) {
        const a = PI*(j+(i%2 && j>0 && j<cols ? .5 : 0))/cols;
        const u = Math.cos(a);
        const px = x+drift+radius*u;
        const py = y+sign*radius*tilt*Math.sin(a)+r*(v*2.02-pull*.89+.14*v*rattle*u);
        row.push({x:px,y:py});
        if (!i) continue;
        const k = j+(i%2 ? 1 : -1);
        c.moveTo(prev[j].x,prev[j].y);
        c.lineTo(px,py);
        if (prev[k]) c.lineTo(prev[k].x,prev[k].y);
      }
      prev = row;
    }
    if (front) inkPath(c,'#25273a63',stroke*1.55);
    inkPath(c,front ? '#fffdf4f5' : '#c4d6eca8',stroke*(front ? .98 : .75));
    const a = front ? 0 : PI;
    oval(c,x,y+stroke*.65,r,ry,'#79210e',stroke*3.7,a,a+PI);
    oval(c,x,y,r,ry,'#ff5918',stroke*2.75,a,a+PI);
    oval(c,x,y-stroke*.58,r,ry,'#ffcb72',stroke*.93,a,a+PI);
  }

  // layer: back (support, clock, rear net and iron), front (near net and
  // iron), or both. Pass the same cache or dimensions as drawHalfCourt.
  function drawHoop(c,cam=SHOOTOUT_STATIONS[2],opts={}) {
    const v = opts.cache || (!opts.w && !opts.h && halfViews.get(c));
    const dpr = opts.dpr || 1;
    const w = v?.w || opts.w || c.canvas?.width/dpr || 360;
    const h = v?.h || opts.h || c.canvas?.height/dpr || 420;
    const accent = opts.accentColor || v?.accentColor || GOLD;
    const at = (x,y,z) => project(x,y,z,cam,w,h);
    const rim = at(0,0,10), s = rim.scale/10.5;
    c.save();
    c.lineJoin = 'round';
    if (opts.layer!=='front') {
      if (v?.bowl && !cam.moving) {
        const key = [cam.x,cam.y,cam.yaw,cam.z,cam.horizon,cam.focal,accent].join('|');
        const base = at(0,-8.4,0), top = at(0,-1.4,13.45);
        const x = Math.floor(Math.min(rim.x,base.x)-48*s), y = Math.floor(top.y-12*s);
        const width = Math.ceil(Math.max(rim.x,base.x)+48*s-x);
        const height = Math.max(1,Math.ceil(base.y+12*s-y));
        if (v.support?.key!==key) {
          const hardware = surface(v,width,height);
          hardware.ctx.translate(-x,-y);
          hardware.ctx.lineJoin = 'round';
          support(hardware.ctx,at,s,accent);
          v.support = {key,canvas:hardware.canvas};
        }
        c.drawImage(v.support.canvas,x,y,width,height);
      } else support(c,at,s,accent);
      shotClock(c,at(0,-1.4,13.45),s,opts);
      cylinder(c,rim,.82*rim.scale,.26,opts,false);
    }
    if (opts.layer!=='back') cylinder(c,rim,.82*rim.scale,.26,opts,true);
    c.restore();
  }

  // ----- Ball and equipment (screen space) -----

  function drawBallShadow(c,x,y,r,heightFt=0) {
    if (!(r>0)) return;
    const lift = unit(heightFt/20);
    c.save();
    c.globalAlpha *= 1-.65*lift;
    pool(c,x,y,r*(1.65+lift),r*(.49+.52*lift),'#231023c9');
    c.restore();
  }

  // money selects the star-spangled ball. heat = 0/1/2, spin in radians.
  // Positive spin rolls a seam down the sphere. Keep the highlight in arena
  // space while the leather, stars and channels turn underneath it.
  function drawBall(c,x,y,r,opts={}) {
    if (!(r>0)) return;
    const spin = opts.reducedMotion ? 0 : number(opts.spin), money = opts.money, hot = opts.heat>=2;
    c.save();
    c.translate(x,y);
    c.scale(r/10,r/10);
    if (opts.heat>0) {
      const glow = hot ? 30 : 21;
      pool(c,0,0,glow,glow,hot ? '#ff6a00ff' : '#ffac13ec');
      const t = timeOf(opts)*.012;
      for (let i=0;i<(hot ? 12 : 7);i++) {
        const a = i*2.4, len = (hot ? 18 : 13)+4*Math.sin(t+i*3.7);
        c.save();
        c.rotate(a);
        c.beginPath();
        c.moveTo(-4,-7);
        c.quadraticCurveTo(1,-10,Math.sin(t+i)*3,-len);
        c.quadraticCurveTo(1,-13,5,-7);
        inkPath(c,i%2 ? '#ff56058a' : '#ffe258af');
        c.restore();
      }
    }
    c.save();
    oval(c,0,0,10,10,money ? '#fffdf6' : '#f67523');
    c.clip();
    c.save();
    c.rotate(-.32+(money ? spin*.64 : 0));
    if (money) {
      const drift = Math.sin(spin)*1.4;
      for (const d of [-1,1]) {
        const edge = d*3.4+drift;
        c.beginPath();
        c.moveTo(-11,d*13);
        c.lineTo(-11,edge-1.7);
        c.quadraticCurveTo(0,edge+3.6,11,edge-1.7);
        c.lineTo(11,d*13);
        inkPath(c,d>0 ? '#1657d8' : '#ef223f');
      }
      for (let j=-1;j<=1;j++) star(c,j*4.6,drift+.95-j*j*.51,1.99,'#1740a4');
    } else if (r>6) {
      c.fillStyle = '#78250861';
      for (let j=-5;j<=5;j++) for (let i=-5;i<=5;i++) {
        c.fillRect(i*2+j%2,j*1.85+Math.sin(2*spin)*.67,.72,.66);
      }
    }
    // Wrap at a zero-length chord, including for negative backspin.
    const phase = 10*Math.sin(spin-PI*Math.floor(spin/PI+.5));
    const chord = Math.sqrt(Math.max(0,100-phase*phase));
    c.beginPath();
    c.moveTo(-chord,phase);
    c.quadraticCurveTo(0,phase+chord*.19,chord,phase);
    c.moveTo(-1,-10);
    c.quadraticCurveTo(3,0,-1,10);
    for (const d of [-1,1]) {
      const drift = Math.sin(spin*2)*4;
      c.moveTo(d*7.6,-7);
      c.bezierCurveTo(d*3,-3+drift,d*3,3+drift,d*7.6,7);
    }
    inkPath(c,money ? '#12295990' : '#361913',money ? .63 : 1.03);
    c.restore();
    oval(c,0,0,10,10,stops(c.createRadialGradient(-4,-5,0,-2,-3,14),
      '#fffbd797','#ffcc7000',money ? '#0d154391' : '#35090cc9'));
    oval(c,-3,-6,2.5,1,'#fffae179');
    c.restore();
    oval(c,0,0,10,10,hot ? '#fff187' : money ? '#132857' : '#512013',Math.max(.54,7/r));
    c.restore();
  }

  // (x,y) is the center of the wheelbase. At scale 1 the default three-ball
  // rack is 64 px wide. Set capacity up to 5, slide in [0,1] for the feed
  // animation and money:false to disable the final money ball.
  function drawChromeRack(c,x,y,scale=1,ballsLeft=3,opts={}) {
    if (!(scale>0)) return;
    const count = Math.max(0,Math.min(5,Math.floor(ballsLeft)));
    const capacity = Math.max(1,count,Math.min(5,Math.floor(number(opts.capacity,3))));
    const end = capacity*10.3;
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    const v = opts.cache || halfViews.get(c);
    if (v?.bowl && !opts.slide) {
      const key = [count,capacity,opts.money!==false,opts.accentColor].join('|');
      const width = Math.ceil(end+19)*2;
      if (v.rack?.key!==key) {
        const layer = surface(v,width,96,2);
        layer.ctx.translate(width/2,87);
        paintRack(layer.ctx,count,capacity,end,opts);
        v.rack = {key,canvas:layer.canvas};
      }
      c.drawImage(v.rack.canvas,-width/2,-87,width,96);
    } else paintRack(c,count,capacity,end,opts);
    c.restore();
  }

  function paintRack(c,count,capacity,end,opts) {
    pool(c,0,-3,end+18,11,'#241525c2');
    function rail(a,b,d,e) {
      line(c,a,b,d,e,'#121b2c',4.4);
      line(c,a,b,d,e,'#96a8c2',2.95);
      line(c,a-.56,b-.72,d-.56,e-.72,'#fffdf1',1.06);
    }
    for (const side of [-1,1]) {
      const dx = side*(end-5), cy = -7-side*2.5;
      for (const offset of [-4,4]) {
        const py = cy+(offset<0 ? -4 : 0);
        oval(c,dx+offset,py,4.1,4.5,'#101424');
        oval(c,dx+offset,py,2.2,2.2,'#a1b3c7');
        rail(dx,py-8,dx+offset,py-3);
      }
      rail(dx,cy-5,dx,cy-57);
      rail(side*end,cy-54,side*end,cy-65);
    }
    rail(-end+4,-15,end-4,-20);
    rail(-end,-57,end,-63);
    for (let i=0;i<count;i++) {
      const pos = i+unit(number(opts.slide));
      drawBall(c,10.4-end+20.6*pos,-63-6*pos/capacity,9.85,
        {money:opts.money!==false && i===count-1,spin:pos*.58});
    }
    rail(-end,-57,-end+4,-53);
    rail(-end+4,-53,end-4,-59);
    rail(end-4,-59,end,-63);
    rect(c,-12,-60,24,8,'#172338',1);
    for (let i=-1;i<=1;i++) star(c,i*6,-56,2.7,opts.accentColor || GOLD);
  }

  // ----- Ranked SimCast -----

  function teamStrip(c,v) {
    const {w,h,homeColor,awayColor,homeName,awayName} = v;
    c.save();
    c.scale(w/360,h/220);
    crowd(c,360,6,3.5,6.5,1190);
    rect(c,0,16,360,2.5,INK);
    rect(c,0,16,360,.75,'#cf944b');
    // Bench seats, warmups and courtside photographers flank the scorer.
    for (const side of [-1,1]) {
      const color = side<0 ? homeColor : awayColor;
      for (let i=0;i<10;i++) {
        const x = 180+side*(58+i*9.7), y = 34+Math.sin(i*4)*1.25;
        rect(c,x-4,32,8,12,'#283248',1.6);
        oval(c,x,y+5,3.9,4.5,i%4 ? color : '#e0e7ec');
        oval(c,x,y,2.2,2.7,i%3 ? '#9f5e40' : '#d79465');
        oval(c,x,y-1.6,2.25,1.4,'#121420');
        line(c,x-2,y+5,x+2,y+5,'#ffffffa6',.85);
      }
      const x = side<0 ? 15 : 234;
      rect(c,x,40,111,12,INK);
      rect(c,x,41,111,10,color);
      rect(c,x,41,111,10,'#10102865');
      pool(c,x+56,46,64,9,color);
      label(c,side<0 ? homeName : awayName,x+55.5,46,8.6,'#fffcec',86);
      star(c,x+8,46,3.3,IVORY);
      star(c,x+103,46,3.3,IVORY);
    }
    rect(c,126,38,108,14,INK,1.7);
    rect(c,126,39,108,1.3,GOLD);
    rect(c,126,50,108,1.2,'#f08035');
    pool(c,180,45,60,10,'#ff9d3369');
    label(c,'BUILD A GOAT',180,45.5,9.6,GOLD,90);
    for (let y=42;y<51;y+=2) rect(c,15,y,330,.55,'#fff9ec28');
    c.restore();
  }

  function medallion(c,at,w,h) {
    const mid = at(0,SPAN/2);
    const disk = arc(at,0,SPAN/2,6.85);
    trace(c,disk,'#3b211dcf');
    trace(c,disk,'#ffdf92',w/360);
    trace(c,arc(at,0,SPAN/2,6),'#141626de');
    trace(c,arc(at,0,SPAN/2,6),'#ffdb89',w/560);
    c.save();
    c.translate(mid.x,mid.y);
    c.scale(w/360,h/220);
    star(c,0,-12,4.7,GOLD);
    for (const d of [-1,1]) star(c,d*8,-10,2.6,'#e5a756');
    label(c,'BUILD A',0,-3.4,6.4,'#ffda8a',29);
    label(c,'GOAT',0,4.5,11.5,'#fff8e5',33);
    line(c,-9,11,9,11,GOLD,1.1);
    c.restore();
  }

  function sideBackground(c,v) {
    const {w,h,homeColor,awayColor} = v, s = w/360;
    const at = (x,y) => projectSideline(y/SPAN,.5+x/50,0,w,h);
    const mirror = (x,y) => at(x,SPAN-y);
    rect(c,0,0,w,h,stops(c.createLinearGradient(0,0,0,h),INK,'#233048','#131527','#070b16'));
    teamStrip(c,v);
    trace(c,quad(at,-25,-10,54,SPAN+20),'#131a2ce8');
    for (const end of [at,mirror]) {
      trace(c,quad(end,-25,-9,50,3.75),end===at ? homeColor : awayColor);
      trace(c,quad(end,-25,-9,50,3.75),'#080f2473');
      for (const x of [-19,-13,13,19]) {
        const p = end(x,-7);
        star(c,p.x,p.y,s*3.6,'#fff1bcbb');
      }
    }
    const floor = maple(c,at,94,w,h,false);
    c.save();
    trace(c,floor,'#00000000');
    c.clip();
    paintEnd(c,at,homeColor,.59*s);
    paintEnd(c,mirror,awayColor,.59*s);
    trace(c,[at(-25,SPAN/2),at(25,SPAN/2)],IVORY,1.1*s);
    medallion(c,at,w,h);
    for (const x of [.29,.71]) {
      pool(c,x*w,.53*h,.08*w,.48*h,'#fffacc70');
      reflection(c,x*w,.33*h,.086*w,.135*h);
      const sign = x<.5 ? -1 : 1;
      trace(c,[{x:w*x,y:.24*h},{x:w*(x+.025),y:.24*h},
        {x:w*(x+.06*sign+.052),y:h},{x:w*(x+.06*sign),y:h}],'#ffffe11f');
    }
    c.restore();
    outline(c,floor,IVORY,1.55*s);
    trace(c,[at(26.2,BASE),at(26.2,SPAN-BASE)],'#e5ad56',s*.7);
    c.lineJoin = 'round';
    for (const hoop of v.hoops) support(c,hoop.at,hoop.s,hoop.color);
  }

  // The side-view glass is canted toward the lens for legibility at phone
  // sizes. Keep the iron centered on projectSideline(0 or 1, .5, 10).
  function sideBasket(v,right) {
    const {w,h} = v;
    const at = (x,y,z) => projectSideline((right ? 1 : 0)+(right ? -1 : 1)*(y-.35*x)/SPAN,
      .5+x/50,z,w,h);
    const rim = at(0,0,10);
    return {at,rim,top:at(0,-1.4,13.45),s:rim.scale/7.25,r:rim.scale*1.24,
      name:right ? 'right' : 'left',color:right ? v.awayColor : v.homeColor};
  }

  // Static options: homeName/homeColor (left), awayName/awayColor (right).
  // The returned cache owns a full DPR-capped bitmap and both rim anchors.
  function createSidelineCache(w=360,h=220,dpr=1,opts={}) {
    const v = dimensions(w,h,dpr,opts);
    v.homeName = opts.homeName ?? 'HOME';
    v.awayName = opts.awayName ?? 'AWAY';
    v.homeColor = opts.homeColor || '#983143';
    v.awayColor = opts.awayColor || '#204d96';
    v.hoops = [sideBasket(v,false),sideBasket(v,true)];
    const layer = surface(v);
    if (layer) sideBackground(layer.ctx,v);
    v.canvas = layer?.canvas;
    return v;
  }

  // state = {time, shotClock: 24, left: {rimFlex, netWhip, netRattle}, right: {...}}.
  // opts.layer = 'back' draws the scene through the rear of the cylinders.
  // Draw distant players/ball, then 'front', then players on the near side
  // (ny > .5). Default 'both' draws the complete arena in one call.
  function drawSidelineArena(c,state={},opts={}) {
    const v = viewFor(c,opts,true), {w,h} = v;
    const reducedMotion = opts.reducedMotion ?? state.reducedMotion;
    const time = reducedMotion ? 0 : number(opts.time,number(state.time));
    const clockText = opts.clockText ?? state.clockText ?? state.shotClock ?? 24;
    const urgent = opts.urgent ?? state.urgent ?? (Number(clockText)<=5);
    const back = opts.layer!=='front', front = opts.layer!=='back';
    c.save();
    if (back) {
      if (v.canvas) c.drawImage(v.canvas,0,0,w,h);
      else sideBackground(c,v);
      if (!reducedMotion) {
        const dx = Math.sin(time*.0012)*.026;
        for (const x of [.29+dx,.71-dx]) pool(c,x*w,h*.65,w*.055,h*.25,'#fffece36');
      }
      if (opts.clutch ?? state.clutch) {
        rect(c,0,0,w,h,stops(c.createRadialGradient(w/2,h/2,0,w/2,h/2,.58*w),
          '#ffb51400','#ffb51405','#ffaf2078'));
        pool(c,w*.5,h,w*.47,h*.09,'#ffd57366');
      }
    }
    for (const {rim,r,top,name,s} of v.hoops) {
      const live = state[name] || {};
      const o = {time,reducedMotion,clockText:live.clockText ?? clockText,urgent:live.urgent ?? urgent,
        rimFlex:live.rimFlex ?? state.rimFlex?.[name],netWhip:live.netWhip ?? state.netWhip?.[name],
        netRattle:live.netRattle ?? state.netRattle?.[name]};
      if (back) {
        shotClock(c,top,s*1.35,o);
        cylinder(c,rim,r,.42,o,false);
      }
      if (front) cylinder(c,rim,r,.42,o,true);
    }
    c.restore();
  }

  function point(p,x,y,z) {
    return {x:number(p?.nx ?? p?.x ?? p?.[0],x),y:number(p?.ny ?? p?.y ?? p?.[1],y),
      z:number(p?.nz ?? p?.z ?? p?.[2],z)};
  }

  function flight(c,fx,shot,from,to,t,w,h) {
    const s = w/360, color = fx.color || (shot ? '#ffd36a' : '#60fff0');
    const lift = number(fx.lift,shot ? 10.5 : 1.6);
    const curve = number(fx.curve,shot ? 0 : -.089);
    function sample(u) {
      const peak = 4*u*(1-u);
      const nx = mix(from.x,to.x,u), ny = mix(from.y,to.y,u)+curve*peak;
      const z = mix(from.z,to.z,u)+lift*peak;
      return {air:projectSideline(nx,ny,z,w,h),ground:projectSideline(nx,ny,0,w,h),z};
    }
    const {air,ground,z} = sample(t);
    const radius = air.scale*(shot ? 1.32 : 1.08);
    drawBallShadow(c,ground.x,ground.y,radius*1.4,z);
    if (!fx.reducedMotion && t>0) {
      const points = [];
      const start = shot ? 0 : Math.max(0,t-.56);
      for (let i=0;i<=28;i++) points.push(sample(mix(start,t,i/28)).air);
      const tail = points[0];
      const light = stops(c.createLinearGradient(tail.x,tail.y,air.x,air.y),'#ffffff00',color,'#fff9e4');
      c.save();
      c.lineCap = 'round';
      c.globalAlpha *= .24;
      trace(c,points,color,s*6);
      c.restore();
      trace(c,points,light,s*1.95);
      if (!shot) {
        for (let i=6;i<27;i+=8) {
          const p = points[i], next = points[i+1];
          c.save();
          c.translate(p.x,p.y);
          c.rotate(Math.atan2(next.y-p.y,next.x-p.x));
          c.scale(s,s);
          trace(c,[{x:-4,y:-3.5},{x:0,y:0},{x:-4,y:3.5}],'#e4ffff',1.6);
          c.restore();
        }
      }
    }
    drawBall(c,air.x,air.y,radius,{spin:fx.reducedMotion ? 0 : -t*TAU*1.7,
      time:t*720,heat:fx.heat,money:fx.money,reducedMotion:fx.reducedMotion});
  }

  function impact(c,type,p,t,s,fx) {
    const color = fx.color || (type==='swish' ? '#b1fff6' : type==='steal' ? '#81ebff' : '#ffb948');
    c.save();
    c.translate(p.x,p.y);
    c.scale(s,s);
    c.lineCap = 'round';
    if (fx.reducedMotion) t = .4;
    c.globalAlpha *= 1-t*t;
    const size = 3+23*(1-(1-t)**2);
    if (type==='swish') {
      const snap = Math.sin(TAU*t)*Math.exp(-2.1*t);
      const r = p.scale*1.24/s;
      pool(c,0,4,17,16,'#caffff9e');
      oval(c,0,2,size,size*.32,color,1.45);
      for (let j=-2;j<=2;j++) {
        c.beginPath();
        c.moveTo(j*r*.43,1);
        c.quadraticCurveTo(j*r*.65,r,j*r*.28+snap*5,r*(2.2+snap));
        inkPath(c,'#ffffff',.88);
      }
      for (const d of [-1,1]) line(c,d*5,4+t*10,d*7,9+t*13,IVORY,1.35);
    } else if (type==='steal') {
      const bolt = [{x:14,y:-21},{x:-2,y:-2},{x:5,y:-3},{x:-15,y:19},{x:-4,y:3},{x:-11,y:4}];
      pool(c,0,0,25,25,'#53e6ffab');
      trace(c,bolt,color,3.7);
      trace(c,bolt,'#f3ffff');
      for (const d of [-1,1]) line(c,d*9,-2,d*19,-13,'#daffff',1.5);
    } else {
      const block = type==='block';
      pool(c,0,0,size,size,block ? '#ff5623ad' : '#ffa028ba');
      if (block) {
        oval(c,0,0,size,size,'#ff6329ad',4);
        oval(c,0,0,size,size,'#fff3dd',1.7);
        star(c,0,0,13*(1-t),IVORY);
      }
      for (let i=0;i<13;i++) {
        const a = i*2.4, dx = Math.sin(a), dy = Math.cos(a);
        const d = size*(.52+(i%4)*.19), fall = block ? 0 : t*t*19;
        line(c,dx*d,dy*d+fall,dx*(d+5),dy*(d+5)+fall,i%2 ? color : IVORY,i%3 ? 1.2 : 2);
      }
    }
    c.restore();
  }

  function pill(c,str,t,w,h,accent) {
    const s = Math.min(w/360,h/200);
    c.save();
    c.translate(w/2,h*.916-t*s*8);
    c.scale(s,s);
    const hw = Math.min(164,Math.max(49,21+str.length*3.6));
    rect(c,-hw,-12,2*hw,26,'#13101a59',13);
    rect(c,-hw,-13,2*hw,24,accent,12);
    rect(c,1-hw,-12,2*hw-2,22,stops(c.createLinearGradient(0,-12,0,10),'#283147','#090d19'),11);
    for (const d of [-1,1]) star(c,d*(hw-13),-1,4.2,accent);
    label(c,str,0,-.5,11.5,'#fff8e5',2*hw-42);
    c.restore();
  }

  // Draw one event or a painter-ordered array. Types are pass, shot, swish,
  // block, steal, clank and callout. from/to are [nx,ny,nz] or
  // {x,y,z} in projectSideline units. t (or progress) is normalized 0..1.
  // shot defaults to a rim finish, pass to chest height. lift is additional
  // apex height in feet. Add callout to any event, or use type 'callout'.
  //   {type:'shot', from:[.68,.76,7], side:'right', t:.55}
  //   {type:'swish', side:'right', t:.23, callout:'THREE-POINTER! +3'}
  //   {type:'callout', text:'CLUTCH DAGGER!', t:.35}
  function drawSidelineAction(c,eventFx,w=c.canvas?.width || 360,h=c.canvas?.height || 220) {
    if (!eventFx) return;
    if (Array.isArray(eventFx)) {
      for (const fx of eventFx) drawSidelineAction(c,fx,w,h);
      return;
    }
    const fx = eventFx, type = String(fx.type ?? fx.kind ?? '').toLowerCase();
    const t = unit(number(fx.t ?? fx.progress));
    const left = fx.side==='left', shot = type==='shot', pass = type==='pass';
    const from = point(fx.from,left ? .32 : .68,.73,shot ? 7 : 4.5);
    const to = point(fx.to ?? fx.at ?? fx,pass ? .47 : left ? 0 : 1,pass ? .34 : .5,pass ? 4.5 : 10);
    c.save();
    if (pass || shot) flight(c,fx,shot,from,to,t,w,h);
    else if (['swish','block','steal','clank','rimclank'].includes(type)) {
      impact(c,type,projectSideline(to.x,to.y,to.z,w,h),t,w/360,fx);
    }
    const caption = fx.callout ?? fx.text ?? (type==='block' ? 'SWATTED!' : type==='steal' ? 'STEAL!' : '');
    if (caption) pill(c,String(caption),fx.reducedMotion ? 0 : t,w,h,fx.color || GOLD);
    c.restore();
  }

  return Object.freeze({
    SHOOTOUT_STATIONS,COMBINE_CAM,createCamera,lerpCamera,project,
    createArenaCache,drawHalfCourt,drawHoop,drawBall,drawBallShadow,drawChromeRack,
    createSidelineCache,projectSideline,drawSidelineArena,drawSidelineAction
  });
})();
