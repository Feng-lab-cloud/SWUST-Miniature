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
function glowTraffic(n){
 if(n<.08||activeLayer.mini||!headlights.length)return;
 c.save();c.globalAlpha=clamp((n-.08)*1.2);
 for(let [x,y,r,bus] of headlights){
  let p=project(x,y,atan2(sin(r)/.578,cos(r))),a=bus?8.9:4.45,b=bus?2.03:1.67;
  let [u,v]=p(a+2.8,0);
  if(wet(u,v)||blocked(u,v))continue;
  let dirX=cos(r),dirY=sin(r);
  let f=c.createLinearGradient(u-dirX*2,v-dirY*2,u+dirX*10,v+dirY*10);
  f.addColorStop(0,weather===1?'#fadd8596':'#ffe79671');f.addColorStop(1,'#fff3c300');
  polygon([p(a,-b),p(a+12,-4.7),p(a+12,4.7),p(a,b)],f);
  for(let k of [-1,1]){
   let [x1,y1]=p(a,k*b,1.2),[x2,y2]=p(-a,k*b,.95);
   if(!blocked(x1,y1)&&cos(r)+sin(r)>-.55){
    halo(x1,y1,2.7,'#ffe295',c,.8);rect(x1-.44,y1-.21,.99,.62,'#ffffcc')
   }
   if(!blocked(x2,y2)&&cos(r)+sin(r)<.45){
    halo(x2,y2,1.85,'#fc6436',c,.72);rect(x2-.32,y2-.24,.77,.48,'#ff8951')
   }
  }
 }
 c.restore()
}
