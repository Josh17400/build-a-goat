// ---------- what an OVR means ----------
const ovrLabel=o=>o<50?'Not NBA level':o<60?'G League':o<70?'End of the bench':o<77?'Rotation player':o<85?'Starter':o<90?'All-Star':o<95?'All-NBA':o<99?'Hall of Fame':'GOAT';

// ---------- draft combine ----------
function runCombine(){const c={vert:+(26+(es('vert')-40)*.3+gauss()).toFixed(1),sprint:+(3.55-(es('speed')-40)*.008+gauss()*.03).toFixed(2),bench:Math.max(3,Math.round(3+(es('str')-40)*.33+gauss()*1.5)),wing:S.height+ri(0,7)};
  c.adj=+(((es('vert')+es('speed')+es('str'))/3-60)*.09+gauss()*.6).toFixed(1);return c;}

