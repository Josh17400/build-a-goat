// Draft Combine • Read & React. The arcade clock owns the read, response
// and slot boundary. This scene only samples them, including after a resize.
const CombineScene = (() => {
  'use strict';

  const W = 360, H = 420, GOLD = '#ffc84a', GREEN = '#63ffbd';
  const unit = x => Math.max(0,Math.min(1,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const ease = t => 1-(1-unit(t))**3;
  const smooth = t => unit(t)**2*(3-2*unit(t));
  const directions = {left:-1,right:1};
  const wingLook = {skin:3,hair:13,hc:1,head:1,arms:1,num:11};
  const wingKit = {jerseyColor:'#1759d5',trimColor:GOLD,frame:'Lean'};
  const guardLook = {skin:5,hair:6,num:4,arms:3};
  const helpLook = {skin:2,hair:0,fh:5,num:23,arms:1};
  const redKit = {jerseyColor:'#d52038',trimColor:'#fffaf3',frame:'Strong'};
  const defaultLook = {skin:4,hair:10,jer:9,trim:2,head:1,arms:1,num:7};
  // wy anchors the floor artwork. Keep the preset's eye and lens, but
  // center the shooting circle and chevrons on the 22-foot dribble spot.
  const baseCamera = Object.freeze({...ArenaRenderer.COMBINE_CAM,wy:22});

  function getWingScreenPos(w=W,h=H) {
    // Taps are accepted only before feedback, when the camera is stationary.
    const {x,y} = ArenaRenderer.project(10.5,11.5,0,baseCamera,w,h);
    return {x,y};
  }

  function createState(dpr) {
    return {
      cache:ArenaRenderer.createArenaCache(W,H,dpr),
      camera:baseCamera, netWhip:0, rimFlex:0,
      ballTrail:[], particles:[], lastDribbleIdx:-1, lastSwishAt:null,
      wingHitScreenPos:getWingScreenPos(W,H)
    };
  }

  // Pan within a slight broadcast crop. Keeping the lens fixed preserves
  // the hardwood reflections and lets the arena reuse its full-detail cache.
  function responseCamera({fb,age,reduced}) {
    if (!fb || reduced) return baseCamera;
    const side = directions[fb.action] || 0;
    if (fb.result.correct && side) {
      const pan = smooth(age/325)*(1-smooth((age-390)/260));
      if (pan) return {...baseCamera,zoom:1+.055*pan,panX:-side*9*pan,panY:-4*pan};
    } else if (!fb.result.correct && age < 155) {
      const amp = (1-age/155)**2;
      return {...baseCamera,zoom:1+.014*amp,panX:2*amp*Math.sin(age*.139),panY:1.4*amp*Math.sin(age*.102)};
    }
    return baseCamera;
  }

  // Resolve the cue once. Neither poses nor camera nor overlays need to
  // inspect a future answer. A false start stays neutral for the whole slot.
  function sample(g,read) {
    const fb = g.feedback, since = g.time-g.readStart-read.cueDelayMs;
    const show = since >= 0 && !fb?.result.falseStart;
    const cue = show ? read.cue : null;
    const action = fb?.result.correct ? fb.action : null;
    const age = fb ? Math.max(0,g.time-fb.at) : 0;
    const shot = action === 'up' || action === 'down', pass = action === 'pass';
    // Compress only the response animation on late answers, leaving a
    // short hold on the finish even in the shortest legal response slot.
    const available = fb ? g.readStart+read.slotMs-fb.at : 0;
    const duration = Math.min(shot ? 560 : pass ? 460 : 400,available-32);
    const t = !fb ? 0 : g.reduced ? 1 : unit(age/Math.max(1,duration));
    const release = pass ? .28 : action === 'down' ? .36 : .26;
    const flight = (t-release)/(.78-release);
    return {fb,since,cue,active:show && !fb,action,age,shot,pass,t,flight,
      slide:show ? g.reduced ? 1 : ease(since/175) : 0,
      beat:g.reduced ? 0 : g.time/480%1, reduced:!!g.reduced};
  }

  function defenders(players,p) {
    const {cue,slide,beat,fb,t} = p;
    const side = directions[cue] || 0;
    let wx = 4.5*side*slide, wy = 13.5, yaw = .7*side*slide;
    let pose = 'defend_slide', phase = cue ? beat : 0;
    // The shared rig uses sag, closeout and a pair of opposed defensive
    // slides for drop coverage, the high contest and a two-man trap.
    if (cue === 'sag') {
      wy = mix(wy,7.5,slide);
      pose = 'sag';
    } else if (cue === 'closeout') {
      wy = mix(wy,17.8,slide);
      pose = 'closeout';
      phase = slide;
      yaw = .65;
    } else if (cue === 'double') {
      wx = -2.2*slide;
      wy = mix(wy,17,slide);
      yaw = .52*slide;
      players.push({wx:mix(14,3.2,slide),wy:mix(12.5,14.5,slide),
        spec:{pose:'defend_slide',yaw:-.76,t:beat+.5},look:helpLook,kit:redKit});
    }
    if (fb && !fb.result.correct && !fb.result.falseStart) {
      const cut = ease(t*2.25);
      const lane = directions[fb.action] || 0;
      // Shade the ball hand on a central cutoff so the contest stays visible.
      wx = mix(wx,lane ? lane*2.9 : 1.45,cut);
      wy = mix(wy,18.1,cut);
      yaw = mix(yaw,lane*.68,cut);
      pose = 'defend_slide';
    }
    players.push({wx,wy,spec:{pose,yaw,t:phase},look:guardLook,kit:redKit});
  }

  function hero(p) {
    const {action,beat,fb,t,shot,pass,flight} = p;
    const side = directions[action] || 0;
    let wx = 0, wy = 22, spec = {pose:'dribble',t:beat};
    if (side) {
      // Idle dribbles are right-handed. Set up a right drive with a quick
      // left feint so the ball never jumps from one hand to the other.
      const feint = side > 0 ? .27 : 0;
      const cross = (t-feint)/(1-feint);
      const drive = smooth(cross);
      wx = side*6.8*drive;
      wy = mix(22,13.5,drive);
      spec = {pose:side > 0 && cross >= 0 ? 'crossover_r' : 'crossover_l',
        t:cross < 0 ? t/feint : unit(cross*1.22),
        yaw:side*.52*drive,lean:side*.42};
    } else if (pass) {
      // Signed yaw selects the right-hand dart on the rig's pass pose.
      spec = {pose:'pass',yaw:.84,t:unit(t/.28),ball:flight < 0};
    } else if (shot) {
      const back = action === 'down', plant = back ? .2 : .08;
      if (back) wy += 3*smooth(t/plant);
      if (t < plant) spec = {pose:back ? 'stepback' : 'load',t:t/plant};
      else if (flight < 0) {
        const rise = smooth((t-plant)/(back ? .16 : .18));
        spec = {pose:'pullup',t:rise,lift:19*rise};
      } else {
        const land = smooth((flight-.24)/.73);
        spec = {pose:'release',t:land,lift:19*(1-land),ball:false};
      }
    } else if (fb) {
      const recoil = Math.sin(Math.PI*unit(t*1.6));
      const side = directions[fb.action] || 1;
      wy += 1.15*recoil;
      spec = {pose:'ready',t,lean:-side*10*recoil,yaw:-side*.52*recoil};
    }
    const player = typeof S === 'undefined' ? null : S;
    spec.facing = 'back';
    return {wx,wy,spec,look:player?.look || defaultLook,kit:{frame:player?.frame}};
  }

  function ring(c,pt,r,color) {
    c.beginPath();
    c.ellipse(pt.x,pt.y,r,r*.31,0,0,Math.PI*2);
    c.fillStyle = color+'35';
    c.fill();
    c.strokeStyle = '#07162aba';
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = color;
    c.lineWidth = 2.6;
    c.stroke();
  }

  function athletes(c,cam,p) {
    const ballHandler = hero(p);
    const wing = {wx:10.5,wy:11.5,look:wingLook,kit:wingKit,
      spec:{pose:'ready',t:p.pass ? .25 : p.beat,yaw:-.52,ball:p.pass && p.flight >= 1}};
    const players = [wing,ballHandler];
    defenders(players,p);
    players.sort((a,b) => a.wy-b.wy);
    // Projection is in pixels per foot, but the rig is drawn at ~125 px
    // for scale 1. Normalize every athlete with the same foreground plane.
    const refScale = ArenaRenderer.project(0,22.0,0,cam,W,H).scale;
    for (const player of players) {
      const {wx,wy,spec,look,kit} = player;
      const pt = ArenaRenderer.project(wx,wy,0,cam,W,H);
      const normScale = pt.scale/refScale;
      if (player === ballHandler && p.fb && !p.fb.result.correct) {
        const pulse = p.reduced ? 0 : Math.sin(Math.PI*p.t);
        ring(c,pt,41+6*pulse,p.fb.result.falseStart ? '#ffb347' : '#ff5463');
      }
      if (player !== ballHandler) spec.facing = 'front';
      player.feet = pt;
      player.grip = AthleteRenderer.drawHeroAthlete(c,pt.x,pt.y,normScale,spec,look,kit);
    }
    return {ballHandler,wing,refScale};
  }

  // Invert the stationary camera at the player's depth. The rig exposes the
  // grip even after release. Undo the shooter's landing to keep launch fixed.
  function gripPosition(player,refScale,rise=0) {
    const {feet,grip,wx,wy} = player;
    return {x:wx+(grip.ballX-feet.x)/feet.scale,y:wy,
      z:(feet.y-grip.ballY)/feet.scale+rise/refScale};
  }

  function airborneBall(c,scene,p,actors) {
    const u = p.flight;
    const trail = scene.ballTrail;
    trail.length = 0;
    if ((!p.shot && !p.pass) || u < 0 || u >= (p.pass ? 1 : 1.19)) return;
    const {ballHandler,wing,refScale} = actors;
    const from = gripPosition(ballHandler,refScale,p.shot ? 19-ballHandler.spec.lift : 0);
    const to = p.pass ? gripPosition(wing,refScale) : {x:0,y:0,z:10};
    const lift = p.pass ? .8 : p.action === 'down' ? 5.95 : 5.15;
    function point(t) {
      const x = mix(from.x,to.x,unit(t)), y = mix(from.y,to.y,unit(t));
      const z = mix(from.z,to.z,t)+4*lift*t*(1-t);
      return {x,y,z,screen:ArenaRenderer.project(x,y,z,scene.camera,W,H)};
    }
    const {x,y,z,screen} = point(u);
    const floor = ArenaRenderer.project(x,y,0,scene.camera,W,H);
    const radius = 9.5*screen.scale/refScale;
    c.save();
    c.globalAlpha *= 1-smooth((u-1.09)/.1);
    ArenaRenderer.drawBallShadow(c,floor.x,floor.y,radius,z);
    if (u > 0 && u < 1.05) {
      // Re-sample in world space so a skipped frame never breaks the trail.
      for (let i=6;i>=0;i--) trail.push(point(Math.max(0,u-i*(p.pass ? .046 : .023))).screen);
      const tail = trail[0];
      const streak = c.createLinearGradient(tail.x,tail.y,screen.x,screen.y);
      streak.addColorStop(0,'#fff6d200');
      streak.addColorStop(1,p.pass ? '#b4ffecda' : '#ffda8cde');
      c.beginPath();
      c.moveTo(tail.x,tail.y);
      for (const pt of trail) c.lineTo(pt.x,pt.y);
      c.strokeStyle = streak;
      c.lineWidth = radius*.72;
      c.stroke();
    }
    ArenaRenderer.drawBall(c,screen.x,screen.y,radius,{spin:u*(p.pass ? 5 : -12)});
    c.restore();
  }

  function impact(scene,p,playSfx) {
    const made = p.shot && p.flight >= 1;
    if (made && scene.lastSwishAt !== p.fb.at) {
      scene.lastSwishAt = p.fb.at;
      playSfx?.('swish');
    }
    const t = unit((p.t-.78)/.22);
    const snap = made && !p.reduced ? (1-t)**2 : 0;
    scene.netWhip = snap*Math.sin(t*10);
    scene.rimFlex = .32*snap*Math.sin(t*15);
    const sparks = scene.particles;
    sparks.length = 0;
    if (p.reduced || (!made && !p.pass) || t <= 0 || t >= 1) return;
    const at = made ? ArenaRenderer.project(0,0,10,scene.camera,W,H) : scene.wingHitScreenPos;
    for (let i=0;i<10;i++) {
      const angle = i*Math.PI/5, r = 10+(i%3+2)*5*ease(t);
      sparks.push({x:at.x+Math.cos(angle)*r,y:at.y+(made ? 4 : -52)+Math.sin(angle)*r*.7+9*t*t,
        size:(i%2+1.5)*(1-t),color:i%2 ? '#fffbea' : made ? GOLD : GREEN});
    }
  }

  function spotlight(c,p,cam) {
    const foot = ArenaRenderer.project(0,22,0,cam,W,H);
    const pulse = p.reduced ? .5 : .5+.5*Math.cos(p.beat*Math.PI*2);
    const spread = 85+9*pulse;
    const light = c.createLinearGradient(0,45,0,foot.y);
    light.addColorStop(0,'#ffdf884a');
    light.addColorStop(1,'#fff4ac16');
    c.save();
    c.globalAlpha *= .5+.5*pulse;
    c.fillStyle = light;
    c.beginPath();
    c.moveTo(170,30);
    c.lineTo(190,30);
    c.lineTo(foot.x+spread,foot.y);
    c.lineTo(foot.x-spread,foot.y);
    c.fill();
    c.restore();
  }

  function label(c,text,x,y,size,color,maxWidth) {
    c.fillStyle = color;
    c.font = `italic 900 ${size}px "Arial Black",Arial,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text,x,y,maxWidth);
  }

  function panel(c,x,y,w,h,color,r) {
    c.fillStyle = color;
    if (!c.roundRect) return c.fillRect(x,y,w,h);
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fill();
  }

  function passTarget(c,pt,beat) {
    const {x,y} = pt;
    const pulse = Math.cos(beat*Math.PI*2);
    c.save();
    c.beginPath();
    c.moveTo(194,353);
    c.quadraticCurveTo(271,347,x-19,y+7);
    c.strokeStyle = '#04604a99';
    c.lineWidth = 9;
    c.stroke();
    c.setLineDash([7,5]);
    c.strokeStyle = '#bcffdd';
    c.lineWidth = 2.6;
    c.stroke();
    c.setLineDash([]);
    ring(c,pt,30+2*pulse,GREEN);
    const top = y-127+2*pulse;
    panel(c,x-25,top,50,19,'#081d24',5);
    label(c,'PASS',x,top+10,13,GREEN,44);
    c.beginPath();
    c.moveTo(x-7,top+19);
    c.lineTo(x+7,top+19);
    c.lineTo(x,top+26);
    c.fillStyle = GREEN;
    c.fill();
    c.restore();
  }

  const instructions = {
    left:'SWIPE RIGHT  →', right:'←  SWIPE LEFT', sag:'SWIPE UP  ↑  PULL-UP',
    closeout:'SWIPE DOWN  ↓  STEP-BACK', double:'TAP TEAMMATE  /  PASS'
  };
  const openings = {
    left:'OPEN LANE',right:'OPEN LANE',sag:'OPEN SHOT',closeout:'CLOSEOUT',double:'DOUBLE-TEAM'
  };

  function hud(c,p,read) {
    const {fb,cue,active,since,beat,reduced} = p;
    let title = read.index === 0 ? 'GET READY...' : 'HOLD · WAIT FOR GREEN';
    let note = 'WATCH THE DEFENDER', ink = '#ffe2a4';
    if (active) {
      title = instructions[cue];
      note = openings[cue];
      ink = GREEN;
    } else if (fb) {
      const {correct,falseStart,delta} = fb.result;
      title = correct ? `+${delta}  ·  ${fb.reaction} ms` : falseStart ? 'FALSE START -20' :
        fb.action === 'timeout' ? 'TIME UP' : 'WRONG MOVE';
      note = correct ? 'GOOD READ' : falseStart ? 'WAIT FOR GREEN' : instructions[cue];
      ink = correct ? GREEN : falseStart ? GOLD : '#ff8585';
    }

    const shade = c.createLinearGradient(0,5,0,43);
    shade.addColorStop(0,'#20304b');
    shade.addColorStop(1,'#080f20');
    panel(c,10,5,340,38,'#8393ae80',7);
    panel(c,11,6,338,36,shade,6);
    for (const side of [-1,1]) {
      c.save();
      c.translate(180+side*150,21);
      c.scale(side,1);
      c.transform(1,0,-.35,1,0,0);
      panel(c,0,-7,4,14,ink,1);
      panel(c,-7,-7,4,14,ink+'69',1);
      c.restore();
    }
    label(c,title,180,21,18,ink,265);
    panel(c,23,34,314,4,'#2a3650',2);
    if (active) {
      const left = unit(1-since/read.windowMs);
      const bar = left > .25 ? GREEN : left > .12 ? '#ffb339' : '#ff524c';
      if (left) panel(c,23,34,314*left,4,bar,2);
    } else if (!fb) {
      const wave = reduced ? .5 : .5+.5*Math.sin(beat*Math.PI*2);
      const pw = 62+26*wave;
      c.save();
      c.globalAlpha = .38+.42*wave;
      panel(c,180-pw/2,34,pw,4,GOLD,2);
      c.restore();
    }
    if (read.spotlight) {
      panel(c,88,45,184,17,GOLD,9);
      label(c,'GOLD SPOTLIGHT · 2X FOCUS',180,54,10.5,'#23180c',171);
    }

    const width = Math.max(146,Math.min(326,note.length*8+38));
    panel(c,180-width/2,395,width,21,'#0b1428ef',5);
    for (const side of [-1,1]) panel(c,179+side*(width/2-9),401,2,9,ink,1);
    label(c,note,180,406,12,ink,width-32);
  }

  function draw(ctx,g,sceneState,opts={}) {
    const read = g.game.reads[g.index];
    const p = sample(g,read);
    const scene = sceneState, cache = scene.cache;
    const cam = scene.camera = responseCamera(p);
    impact(scene,p,opts.playSfx);
    const {netWhip,rimFlex} = scene;
    const clockText = String(Math.max(0,Math.ceil(((g.game.durationMs||50400)-g.time)/1000))).padStart(2,'0');
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    if (cam.zoom) {
      ctx.save();
      ctx.translate(W/2+cam.panX,H/2+cam.panY);
      ctx.scale(cam.zoom,cam.zoom);
      ctx.translate(-W/2,-H/2);
    }
    // The stock pass ribbon ends at (-12,9). Draw this drill's right-wing
    // ribbon once, at the same projected target used for tap detection.
    const passOpen = p.active && p.cue === 'double';
    ArenaRenderer.drawHalfCourt(ctx,cam,{cache,time:g.time,reducedMotion:p.reduced,
      ribbonText:'NABL DRAFT COMBINE · READ & REACT',goldSpotlight:!!read.spotlight,
      paintColor:'#192946',accentColor:GOLD,laneCue:p.active && !passOpen ? read.cue : null});
    if (read.spotlight) spotlight(ctx,p,cam);
    if (passOpen) passTarget(ctx,scene.wingHitScreenPos,p.beat);
    ArenaRenderer.drawHoop(ctx,cam,{cache,layer:'back',clockText,netWhip,rimFlex});
    const actors = athletes(ctx,cam,p);
    const inNet = p.shot && p.flight >= .975;
    if (inNet) airborneBall(ctx,scene,p,actors);
    ArenaRenderer.drawHoop(ctx,cam,{cache,layer:'front',netWhip,rimFlex});
    if (!inNet) airborneBall(ctx,scene,p,actors);
    for (const {x,y,size,color} of scene.particles) {
      ctx.fillStyle = color;
      ctx.fillRect(x-size/2,y-size/2,size,size);
    }
    if (cam.zoom) ctx.restore();
    hud(ctx,p,read);
    ctx.restore();
  }

  return {createState,getWingScreenPos,draw};
})();
