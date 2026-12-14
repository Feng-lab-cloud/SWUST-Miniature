// 半环形下沉看台：三级坐席组由环形通路隔开，纵向梯道把座阶分成数段。
// 极坐标以真实走向映回插画平面。上口接广场，舞池低于广场。
const danceStart=2.58,danceEnd=5.86,danceGaps=[2.99,3.88,4.84,5.55];
const danceProfiles=[[15.94,20.8,0],[23.15,28.28,5],[30.55,35.79,10]];
const danceDepth=6.6,danceUnit=danceDepth/15;
function danceLevel(radius,angle){
 if(radius<=15.94)return -danceDepth;
 if(radius>=35.79)return 0;
 let side=clamp(min(angle-danceStart,danceEnd-angle)/.18);
 let aisle=danceGaps.some(a=>abs(a-angle)<.059);
 for(let [lo,hi,steps] of danceProfiles){
  if(radius<=hi){
   const f=clamp((radius-lo)/(hi-lo)),n=aisle?10:5;
   const v=f*n,k=floor(v),t=clamp((v-k)/.38);
   const part=(k+t*t*(3-2*t))/n;
   const height= -danceDepth+danceUnit*(steps+part*5);
   return lerp(-danceDepth*clamp((35.79-radius)/19.85),height,side)
  }
 }
 return 0
}
function danceFloor(p){
 const snow=season===3,tone=snow?'#e6e9df':'#e6d7be';
 const center=-danceDepth;
 const edge=(a,r,z)=>p(r*cos(a),r*sin(a),z);
 const at=(r,z=center,a=0,b=TAU,n=90)=>range(a,b,n,t=>edge(t,r,z));
 const ring=(r,s,z,f)=>polygon([...at(r,z),...at(s,z).reverse()],f);
 // 下沉圆心的铺砖与现场可辨的红框、深色圆线和红点。
 polygon(at(15.97),tone);
 clip(at(15.93),()=>{
  if(quality>1.23)for(let i=-15;i<=15;i+=2.36){
   line([p(i,-17,center),p(i,17,center)],.079,'#907e6b76');
   line([p(-17,i,center),p(17,i,center)],.074,'#927d6971')
  }
  ring(13.13,11.83,center,snow?'#9fa8aa':'#686b70');
  line(at(15.81),.41,'#766e6b');
  const frame=[0,1,2,3,4].map(i=>edge(i*PI/2+.79+PI/4,10.96,center));
  line(frame,.75,snow?'#cc9280':'#b8705e');
  for(let j=0;j<8;j++)polygon(range(0,TAU,16,t=>p(14.36*cos(j*PI/4)+.73*cos(t),14.36*sin(j*PI/4)+.73*sin(t),center)),snow?'#cd9d94':'#b46b56');
  polygon(at(.84),snow?'#ce9a88':'#bb644d')
 });
 const gap=.052;
 const sections=[];
 let from=danceStart;
 for(const a of danceGaps){sections.push([from,a-gap,false],[a-gap,a+gap,true]);from=a+gap}
 sections.push([from,danceEnd,false]);
 const layers=[];
 for(const [aa,bb,aisle] of sections){
  for(const [l,r,k] of danceProfiles){
   const n=aisle?10:5;
   for(let j=0;j<n;j++){
    const lo=lerp(l,r,j/n),hi=lerp(l,r,(j+1)/n),base=center+(k+5*j/n)*danceUnit,z=base+5*danceUnit/n;
    layers.push([aa,bb,lo,hi,base,z,aisle,k+j,0])
   }
   if(k!==10)layers.push([aa,bb,r,danceProfiles[k/5+1][0],center+(k+5)*danceUnit,center+(k+5)*danceUnit,aisle,k,1])
  }
 }
 // 远侧先画上部踏面，近侧先画下部，保留朝向镜头的踢面。
 for(let row of layers){
  const [a,b,l,r]=row;
  row.push(edge((a+b)/2,(l+r)/2,0)[1])
 }
 layers.sort((a,b)=>a[9]-b[9]);
 for(const [aa,bb,l,r,h,z,aisle,k,landing,depth] of layers){
  const n=aisle?3:15;
  const part=(radius,y)=>at(radius,y,aa,bb,n);
  const top=part(l,z),back=part(r,z);
  const col=snow?color('#d7e0e2','#fcf8e9',aisle?.78:.45):aisle?'#ceae90':landing?'#b19d89':color('#897064','#b09880',.16+.44*hash(k*112+48));
  polygon([...top,...back.slice().reverse()],col,col,.052);
  if(!landing){
   if(depth<=p(0,0,0)[1]+.09){
    polygon([...part(l,h),...top.slice().reverse()],snow?'#7d8f9b':aisle?'#755b4b':'#534742');
    line(part(l,h+.041),.125,snow?'#737e8a':'#3c3132')
   }
   line(top,aisle?.139:.091,snow?'#ffffff':aisle?'#f6e0b1':'#dbbda2');
   line(back,.094,'#4133328a');
   if(quality>1.7&&!aisle){
    line(part(l+.142,z+.02),.081,'#f4dfbe62');
    line(part(r-.195,z+.01),.19,'#261d2246')
   }
  }
  if(!aisle&&quality>=1.29){
   for(let i=1;i<5;i++){
    const a=lerp(aa,bb,i/5);
    line([edge(a,l,z),edge(a,r,z)],.056,'#4e403963')
   }
   if(landing)line(top,.22,'#d5b9a489')
  }
 }
 // 端部的矮挡墙及沿湖坡道。
 for(const a of [danceStart,danceEnd]){
  const border=[[15.96,center],[20.85,center+5*danceUnit],[23.15,center+5*danceUnit],[28.28,center+10*danceUnit],[30.55,center+10*danceUnit],[35.79,0]];
  line(border.map(([r,z])=>edge(a,r,z)),.53,snow?'#f2ece8':'#c7aa93');
 }
 const curve=at(36.05,.03,danceStart,danceEnd,74);
 line(curve,.61,snow?'#f7f4e8':'#dbc092');
 const hedge=(a,b,r)=>{
  line(at(r,.52,a,b,19),1.91,'#455738');
  for(let j=0;j<=25;j++){
   const t=lerp(a,b,j/25),s=hash(j*193+57);
   let [x,y]=edge(t,r,.91+.4*s);
   oval(x,y,1.08,.75,snow?'#ccdccc':season===2?'#a67941':'#668639');
   oval(x-.2,y-.28,.79,.43,snow?'#fcfcf6':season===2?'#d49347':'#98ad44')
  }
 };
 hedge(3.223,3.765,37.51);hedge(4.012,4.625,37.5);hedge(5.02,5.451,37.5)
}
function mapDance(){
 const p=(u,v,z=0)=>[1186+u,866.5+v*.575-z];
 danceFloor(p)
}

