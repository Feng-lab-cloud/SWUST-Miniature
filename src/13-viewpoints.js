// 地址片段和可移植的视角码。仅保存数值，复制时不含本地路径。
const short=n=>Number(n.toFixed(4));
function encodeView(){
 const walk=freeCam.mode&&(roam.active||freeCam.anchor);
 const [x,y]=cam.overall?[middleX,722]:freeCam.mode&&roam.active?[roam.x,roam.y]:[cam.x,cam.y];
 return '#'+[short(x),short(y),short(cam.zoom)].join(',')+
 '&t='+short(floor(minutes)/60)+'&s='+season+'&w='+weather+'&d='+Number(useTilt)+'&l='+Number(showNames)+'&o='+Number(!!cam.overall)+
 (orbit.active?'&r='+(short(orbit.yaw)%360)+'&p='+short(orbit.pitch):'')+
 (relief.on?'&g='+(relief.lines?2:1):'')+
 (freeCam.mode?'&f='+freeCam.mode+'&v='+short(freeCam.tilt)+'&k='+short(freeCam.mode===2?freeCam.zoom:freeCam.range)+(walk?'&u=1':''):'')
}
function decodeView(raw){
 let hash=String(raw).trim().split('#').pop();
 if(!hash||hash.length>211)return;
 let [pos,...pairs]=hash.split('&');
 if(!/^-?\d{1,5}(?:\.\d{1,5})?,\d{1,5}(?:\.\d{1,5})?,\d{1,2}(?:\.\d{1,6})?$/.test(pos))return;
 let [x,y,z]=pos.split(',').map(Number);
 if(retiredWestPoint(x,y)){[x,y]=sites[16].slice(1,3)}
 if(x<leftEdge||x>rightEdge||y<0||y>H||z<=0||z>5)return;
 const seen=new Set(),opts={t:minutes/60,s:season,w:weather,d:1,l:0,o:0};
 for(let entry of pairs){
  if(!/^(?:t=\d{1,2}(?:\.\d{1,6})?|[sw]=[0-3]|[dlo]=[01]|[fg]=[12]|u=1|v=-?\d{1,2}(?:\.\d{1,4})?|k=\d{1,4}(?:\.\d{1,4})?|[rp]=\d{1,3}(?:\.\d{1,4})?)$/.test(entry))return;
  let [k,val]=entry.split('=');
  if(seen.has(k))return;
  seen.add(k);opts[k]=Number(val)
 }
 if(opts.t<0||opts.t>=24||opts.r>=360||opts.p<22||opts.p>90||seen.has('r')!==seen.has('p'))return;
 if((opts.g||opts.f)&&!seen.has('r'))return;
 if(opts.f){
  if(opts.o||!seen.has('v')||!seen.has('k')||abs(opts.v)>90)return;
  if(opts.f===2?(opts.k<.68||opts.k>2.8):(opts.k<8||opts.k>2600))return
 }else if(seen.has('v')||seen.has('k')||seen.has('u'))return;
 return {x,y,z,...opts}
}
function receiveView(raw,initial=false){
 const pos=decodeView(raw);
 if(!pos){if(!initial)toast('视角码无效，请粘贴完整的号码');return false}
 if(freeCam.mode)closeFree();
 if(roam.active)leaveWalk(true);
 stopTour();transit=null;playTime(false);
 const {x,y,z,t,s,w,d,l,o}=pos;
 stopOrbitReel(true);orbit.planBack=null;orbit.ease=null;
 setRelief(!!pos.g,pos.g===2);configureOrbit(pos.r,pos.p);
 minutes=min(1439,round(60*t));
 let switched=season!==s;season=s;seasonUI();changeWeather(w);
 useTilt=!!d;$('tilt').setAttribute('aria-pressed',String(useTilt));
 if(showNames!==!!l)$('tags').click();
 if(initial||pos.f){
  rememberInset(x,y);
  cam.x=o?middleX:x;cam.y=o?722:y;cam.zoom=o?fitScale/baseScale:clamp(z,minMapZoom(),5);cam.overall=!!o;
  viewport();
  if(pos.f){
   // 收藏只还原机位，不更换本机保存的角色或落脚点。
   enterFree(pos.f,true,true);
   if(freeCam.mode){
    if(!pos.g)setRelief(false);
    freeCam.anchor=!!pos.u;freeCam.tilt=pos.v;
    if(pos.f===2)freeCam.zoom=pos.k;else freeCam.range=pos.k;
    freeMotion()
   }
   if(!initial&&switched)rebuild()
  }
 }else{
  travel(o?middleX:x,o?722:y,o?fitScale/baseScale:z,!!o);
  if(switched)rebuild();
  toast('已恢复视角')
 }
 dirty=true;return true
}
function updateFragment(code){
 if(window.top!==window||!['file:','https:','http:'].includes(location.protocol))return;
 try{history.replaceState(null,'',code)}catch(e){}
}
function viewField(){let field=$('sceneCode');field.value=encodeView();return field}
$('saveScene').onclick=()=>{const field=viewField();updateFragment(field.value);copyLocalCode(false)};
$('openScene').onclick=()=>openLocalCode($('sceneCode').value);
$('sceneCode').onfocus=e=>e.target.select();
$('sceneCode').onkeydown=e=>{if(e.key==='Enter')$('openScene').click()};


