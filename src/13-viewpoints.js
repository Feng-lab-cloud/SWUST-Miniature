// 地址片段和可移植的视角码。仅保存数值，复制时不含本地路径。
const short=n=>Number(n.toFixed(4));
function encodeView(){
 return '#'+[short(cam.x),short(cam.y),short(cam.zoom)].join(',')+
 '&t='+short(floor(minutes)/60)+'&s='+season+'&w='+weather+'&d='+Number(useTilt)+'&l='+Number(showNames)+'&o='+Number(!!cam.overall)
}
function decodeView(raw){
 let hash=String(raw).trim().split('#').pop();
 if(!hash||hash.length>156)return;
 let [pos,...pairs]=hash.split('&');
 if(!/^-?\d{1,5}(?:\.\d{1,5})?,\d{1,5}(?:\.\d{1,5})?,\d{1,2}(?:\.\d{1,6})?$/.test(pos))return;
 let [x,y,z]=pos.split(',').map(Number);
 if(retiredWestPoint(x,y)){[x,y]=sites[16].slice(1,3)}
 if(x<leftEdge||x>rightEdge||y<0||y>H||z<=0||z>5)return;
 const seen=new Set(),opts={t:minutes/60,s:season,w:weather,d:1,l:0,o:0};
 for(let entry of pairs){
  if(!/^(?:t=\d{1,2}(?:\.\d{1,6})?|[sw]=[0-3]|[dlo]=[01])$/.test(entry))return;
  let [k,val]=entry.split('=');
  if(seen.has(k))return;
  seen.add(k);opts[k]=Number(val)
 }
 if(opts.t<0||opts.t>=24)return;
 return {x,y,z,...opts}
}
function receiveView(raw,initial=false){
 const pos=decodeView(raw);
 if(!pos){if(!initial)toast('视角码无效，请粘贴完整的号码');return false}
 if(roam.active)leaveWalk(true);
 stopTour();transit=null;playTime(false);
 const {x,y,z,t,s,w,d,l,o}=pos;
 minutes=min(1439,round(60*t));
 let switched=season!==s;season=s;seasonUI();changeWeather(w);
 useTilt=!!d;$('tilt').setAttribute('aria-pressed',String(useTilt));
 if(showNames!==!!l)$('tags').click();
 if(initial){
  rememberInset(x,y);
  cam.x=o?middleX:x;cam.y=o?722:y;cam.zoom=o?fitScale/baseScale:clamp(z,fitScale/baseScale,5);cam.overall=!!o;
  viewport()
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
$('saveScene').onclick=async()=>{
 const field=viewField(),code=field.value;updateFragment(code);
 try{
  await navigator.clipboard.writeText(code);toast('视角码已复制')
 }catch(e){
  field.focus();field.select();field.setSelectionRange(0,code.length);toast('已选中视角码，请复制')
 }
};
$('openScene').onclick=()=>{if(receiveView($('sceneCode').value))updateFragment(encodeViewFromField())};
function encodeViewFromField(){return '#'+$('sceneCode').value.trim().split('#').pop()}
$('sceneCode').onfocus=e=>e.target.select();
$('sceneCode').onkeydown=e=>{if(e.key==='Enter')$('openScene').click()};


