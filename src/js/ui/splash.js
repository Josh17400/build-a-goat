// ---------- Unleashed Gaming studio splash controller ----------
let ugSplashPlayed=false;
let ugSplashCtrl=null;

function skipUnleashedSplash(){
  if(ugSplashCtrl&&typeof ugSplashCtrl.skip==='function')ugSplashCtrl.skip();
}

function bootUnleashedSplash(onDone){
  if(ugSplashPlayed||REPLAY)return false;
  if(typeof isHeadlessApp==='function'&&isHeadlessApp())return false;
  if(typeof HomeArt==='undefined'||typeof HomeArt.playUnleashedSplash!=='function')return false;
  if(typeof document==='undefined'||!document.body)return false;
  ugSplashPlayed=true;
  ugSplashCtrl=HomeArt.playUnleashedSplash(document.body,()=>{
    ugSplashCtrl=null;
    if(typeof onDone==='function')onDone();
  });
  return true;
}
