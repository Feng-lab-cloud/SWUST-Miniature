// 以插画中的四座候车亭为停靠点，分别计算两个方向的减速带和停站时间。
const stopShelters=[[1116,750],[1305,794],[1474,918],[1125,1007]];
function shuttleCycle(ride){
 const {a,dir,speed}=ride;
 const stations=stopShelters.map(([sx,sy])=>{
  let best=Infinity,u=0;
  for(let j=0;j<a.len;j+=.4){
   let [x,y]=a.at(j),d=(x-sx)**2+((y-sy)*1.4)**2;
   if(d<best){best=d;u=j}
  }
  return u
 }).sort((a,b)=>(a-b)*dir);
 let total=0;
 const stages=stations.map((s,i)=>{
  const length=mod((stations[(i+1)%stations.length]-s)*dir,a.len);
  const ramp=min(1.35,length/speed*.4),stay=2.55,run=length/speed+ramp;
  let segment={s,length,ramp,stay,run,start:total};
  total+=run+stay;return segment
 });
 const offset=ride.start/a.len*total;
 const sample=t=>{
  let u=mod(t+offset,total);
  let step=stages.find(st=>u<st.start+st.stay+st.run)||stages[0];
  let {s,length,ramp,stay,run}=step,f=u-step.start-stay;
  if(f<=0)return s;
  let distance=f<ramp?f*f*speed/(2*ramp):f>run-ramp?length-(run-f)**2*speed/(2*ramp):(f-ramp/2)*speed;
  return mod(s+dir*distance,a.len)
 };
 return {sample,stations,total,stages,offset}
}
const headlights=[];
// 将两种车灯的光斑与锥形光束画在小图上复用，避免黄昏首次打开大量独立渐变。
// 光束仍按路面方向投影，尾灯和车灯保留各自的遮挡检查。
const vehicleLights=new Map();
function lampSprite(kind){
 let img=vehicleLights.get(kind);if(img)return img;
 const beam=kind>=2;
 img=makeCanvas(beam?96:48,beam?80:48);
 const g=use(img);
 if(beam){
  const b=kind%2?2.03:1.67,grad=g.createLinearGradient(.8,0,12.8,0);
  g.setTransform(8,0,0,8,0,40);
  grad.addColorStop(0,kind>=4?'#fadd8596':'#ffe79671');grad.addColorStop(1,'#fff3c300');
  polygon([[0,-b],[12,-4.7],[12,4.7],[0,b]],grad,null,0,g)
 }else{
  g.setTransform(8,0,0,8,24,24);
  if(kind){
   halo(0,0,2.7,'#ffe295',g,.8);rect(-.44,-.21,.99,.62,'#ffffcc',g)
  }else{
   halo(0,0,1.85,'#fc6436',g,.72);rect(-.32,-.24,.77,.48,'#ff8951',g)
  }
 }
 vehicleLights.set(kind,img);return img
}
function glowTraffic(n){
 if(n<.08||activeLayer.mini||!headlights.length)return;
 c.save();c.globalAlpha=clamp((n-.08)*1.2);c.imageSmoothingEnabled=true;
 const warm=lampSprite(1),red=lampSprite(0);
 for(let [x,y,r,bus] of headlights){
  let angle=atan2(sin(r)/.578,cos(r)),p=project(x,y,angle),a=bus?8.9:4.45,b=bus?2.03:1.67;
  let [u,v]=p(a+2.8,0);
  if(wet(u,v)||blocked(u,v))continue;
  c.save();c.translate(x,y);c.scale(1,.578);c.rotate(angle);
  c.drawImage(lampSprite((weather===1?4:2)+(bus?1:0)),a,-5,12,10);
  c.restore();
  for(let k of [-1,1]){
   let [x1,y1]=p(a,k*b,1.2),[x2,y2]=p(-a,k*b,.95);
   if(!blocked(x1,y1)&&cos(r)+sin(r)>-.55)c.drawImage(warm,x1-3,y1-3,6,6);
   if(!blocked(x2,y2)&&cos(r)+sin(r)<.45)c.drawImage(red,x2-3,y2-3,6,6)
  }
 }
 c.restore()
}
