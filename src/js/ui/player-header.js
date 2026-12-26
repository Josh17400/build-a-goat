// ---------- player header ----------
// one line of facts under the name: it wraps between facts, and the dots between them never start or end a line
const hmLine=a=>`<div class="hm hmx"><div class="hml">${a.filter(Boolean).map(x=>Array.isArray(x)?`<span class="${x[0]}">${x[1]}</span>`:`<span>${x}</span>`).join('')}</div></div>`;
function myFramedAvatar(look,age,size,bg,compact){
  const lo=typeof cosmeticLoadout==='function'?cosmeticLoadout():{frame:null,title:null,avatar:[]};
  if(typeof framedAvatar==='function')return framedAvatar(look,age,size,{frameId:lo.frame,cosmetics:lo.avatar,bg:bg==null?1:bg,compact:!!compact});
  return avatar(look,age,size,bg);
}
function myPrestigeTitle(){
  const lo=typeof cosmeticLoadout==='function'?cosmeticLoadout():{title:null};
  return lo.title&&typeof prestigeTitleHTML==='function'?prestigeTitleHTML(lo.title):'';
}
function hero(tap){const o=OV(),st=S.stage,pt=myPrestigeTitle();
  return`<div class="hero${tap?' tap':''}"${tap?` role="button" tabindex="0" aria-label="Open your player profile" onclick="openProfile('over')"`:''}>${myFramedAvatar(teamLook(S.look),S.age,60,1,true)}<div class="grow"><div class="hn">${esc(S.name)}</div>${pt?`<div style="margin:2px 0 3px">${pt}</div>`:''}${hmLine([archName(),ht(S.height),S.frame,'Age '+S.age])}
  ${hmLine([era().name.replace(EMO_RE,'').trim(),st!=='nba'&&`Hype ${Math.max(0,Math.round(S.hype))}`,(st==='hs'||st==='offers')&&starsHTML(stars()),S.rival&&st==='nba'&&['w',`⚔️ Rival ${S.rival.name}${S.rival.retired?' (retired)':S.rival.team===S.team?' (teammate)':''}`]])}</div>
  <div><div class="ovr" style="--p:${o}"><div><b>${o}</b><span>OVR</span></div></div><div class="role">${st==='nba'&&S.nba.length&&o<85?(l=>l.aw.some(x=>/All-NBA/.test(x))?'All-NBA':l.aw.includes('All-Star')?'All-Star':o>=77?ovrLabel(o)+' level':l.mins>=28?'Starter':l.mins>=18?'Rotation player':'End of the bench')(S.nba[S.nba.length-1]):st==='nba'?ovrLabel(o)+' level':st==='end'?ovrLabel(o):o<50?'Not NBA-ready yet':'NBA level: '+ovrLabel(o)}</div></div></div>${tap?`<button class="ghost sm wide profbtn" onclick="openProfile('over')">${icon('user','ici')} Profile · skills, badges, stats ›</button>`:''}`;}
function traitsBlock(){const hi=TRAITS.filter(([k])=>(S.traits[k]||0)>=4).length,lo=TRAITS.filter(([k])=>S.traits[k]!=null&&S.traits[k]<=1).length;
  return`<details><summary>Traits · ${hi} strength${hi===1?'':'s'}${lo?` · ${lo} weakness${lo===1?'':'es'}`:''}</summary><div>${TRAITS.slice().sort((a,b)=>(S.traits[b[0]]||0)-(S.traits[a[0]]||0)).map(([k,l])=>`<span class="pill ${S.traits[k]!=null&&S.traits[k]<=1?'bad':''}">${l}${pips(S.traits[k]||0)}</span>`).join('')}${S.badges.map(b=>`<span class="pill gold">🎯 ${b}</span>`).join('')}</div></details>`;}
function bankBlock(inSeq){const u=UI();if(S.bank<=0)return(u.spend||canUndoSpend())?`<div class="bankbar"><div class="grow"><b>All bonus points spent</b>${inSeq?'<div class="sub">Tap the button below to move on.</div>':''}${u.spMsg?`<div class="sub">${u.spMsg.t}</div>`:''}</div>${inSeq?'':'<button class="sm" onclick="UI().spend=false;clearUndo();render()">Done</button>'}</div>`:'';
  return`<div class="bankbar"><div class="grow"><b>${S.bank} bonus point${S.bank>1?'s':''}</b><div class="sub">They carry over your whole career. Spend them any time.</div></div><button class="sm" onclick="${inSeq?'UI().spend=!UI().spend;UI().open=null;render()':"openProfile('skills')"}">${u.spend&&inSeq?'Done':'Spend'}</button></div>${u.spend&&inSeq?`<div style="margin-top:8px">${projCard()}${skillAcc('bank')}</div>`:''}`;}
function playerCard(mode,inSeq){return`<div class="card">${hero(!inSeq)}${inSeq?traitsBlock():''}${mode?bankBlock(inSeq):''}</div>`;}
