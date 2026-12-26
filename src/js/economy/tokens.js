// ---------- GOAT Tokens: rare earned currency that substitutes for voluntary rewarded ads ----------
// Wallet cap 5, rolling 7-day earn cap 2, shared weekly skill cap 1/week (weekly/arcade/ranked).
// Overflow converts to +10 gems. Pure rules over Store (never touches DOM/UI/Plat).
const TOKENS_KEY='bag_tokens';
const TOKEN_HIST_KEY='bag_token_hist';
const TOKEN_MAX=5;
const TOKEN_ROLL_CAP=2;
const TOKEN_OVERFLOW_GEMS=10;
const TOKEN_SKILL_SRCS=['weekly','arcade','ranked'];

function parseUtcDay(day){
  const s=String(day||todayKey()).slice(0,10);
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if(!m)return Date.parse(todayKey()+'T00:00:00Z');
  return Date.UTC(+m[1],+m[2]-1,+m[3]);
}
function utcDayDiff(a,b){return Math.round((parseUtcDay(b)-parseUtcDay(a))/86400000);}
function utcWeekKey(day){
  const ms=parseUtcDay(day),dt=new Date(ms),wd=(dt.getUTCDay()+6)%7;
  return new Date(ms-wd*86400000).toISOString().slice(0,10);
}

const tokens=()=>clamp(parseInt(Store.get(TOKENS_KEY)||'0',10)||0,0,TOKEN_MAX);
function setTokens(n){const v=clamp(Math.floor(+n||0),0,TOKEN_MAX);Store.set(TOKENS_KEY,String(v));return v;}
const canSpendToken=()=>tokens()>0;
function spendToken(){const cur=tokens();if(cur<=0)return false;setTokens(cur-1);return true;}

function tokenHist(){
  const raw=Store.obj(TOKEN_HIST_KEY);
  return{
    seen:raw.seen&&typeof raw.seen==='object'&&!Array.isArray(raw.seen)?raw.seen:{},
    log:Array.isArray(raw.log)?raw.log:[]
  };
}
function saveTokenHist(h){
  const keys=Object.keys(h.seen);
  if(keys.length>60){const trim={};for(const k of keys.slice(-60))trim[k]=h.seen[k];h.seen=trim;}
  h.log=h.log.slice(-30);
  Store.setJson(TOKEN_HIST_KEY,h);
}

function tokenInfo(day){
  const d=String(day||todayKey()).slice(0,10);
  const h=tokenHist();
  const recent=h.log.filter(x=>x&&x.day&&utcDayDiff(x.day,d)>=0&&utcDayDiff(x.day,d)<7);
  const wk=utcWeekKey(d);
  const skillUsed=h.log.some(x=>x&&TOKEN_SKILL_SRCS.includes(x.src)&&utcWeekKey(x.day)===wk);
  const bal=tokens();
  return{
    balance:bal,
    cap:TOKEN_MAX,
    rollingEarned:recent.length,
    rollingCap:TOKEN_ROLL_CAP,
    rollingLeft:Math.max(0,TOKEN_ROLL_CAP-recent.length),
    skillUsed,
    canEarnAny:bal<TOKEN_MAX&&recent.length<TOKEN_ROLL_CAP,
    canEarnSkill:bal<TOKEN_MAX&&recent.length<TOKEN_ROLL_CAP&&!skillUsed
  };
}

function grantToken(source,scope,day){
  const src=String(source||'daily');
  const d=String(day||todayKey()).slice(0,10);
  const sc=String(scope!=null&&scope!==''?scope:d);
  const key=src+'|'+sc;
  const h=tokenHist();
  if(h.seen[key])return{ok:false,duplicate:true,tokens:0,overflowGems:0,balance:tokens()};
  const info=tokenInfo(d);
  const isSkill=TOKEN_SKILL_SRCS.includes(src);
  const walletFull=info.balance>=TOKEN_MAX;
  const rollFull=info.rollingEarned>=TOKEN_ROLL_CAP;
  const skillFull=isSkill&&info.skillUsed;
  if(walletFull||rollFull||skillFull){
    h.seen[key]={d,ov:1};
    saveTokenHist(h);
    addGems(TOKEN_OVERFLOW_GEMS);
    return{ok:true,tokens:0,overflowGems:TOKEN_OVERFLOW_GEMS,reason:walletFull?'wallet':rollFull?'rolling':'skill',balance:tokens()};
  }
  const bal=setTokens(info.balance+1);
  h.seen[key]={d,t:1};
  h.log.push({src,scope:sc,day:d});
  saveTokenHist(h);
  return{ok:true,tokens:1,overflowGems:0,balance:bal};
}
