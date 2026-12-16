// 立体地图用原图的平面坐标。高度为第三维，屏幕上的竖线在任意方位仍然竖直。
// 模型和软件绘图共用面片与点选轮廓。窗格按每段墙的实际长度分布。

function orbitArea(poly){
 let sum=0;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++)sum+=poly[j][0]*poly[i][1]-poly[i][0]*poly[j][1];
 return sum*.5
}
function cleanFoot(poly){
 const pts=[];
 for(const p of poly){
  const a=pts[pts.length-1];
  if(!a||abs(a[0]-p[0])+abs(a[1]-p[1])>.0001)pts.push(p)
 }
 if(pts.length>1&&hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<.0001)pts.pop();
 if(orbitArea(pts)<0)pts.reverse();
 return pts
}
function roofTriangles(q){
 const tri=[],ids=q.map((p,i)=>i);
 const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 while(ids.length>3){
  let found=false;
  for(let i=0;i<ids.length;i++){
   const u=ids[mod(i-1,ids.length)],v=ids[i],w=ids[(i+1)%ids.length],a=q[u],b=q[v],c=q[w];
   const sign=turn(a,b,c);
   if(sign<-.00001)continue;
   if(sign>.00001&&ids.some(k=>k!==u&&k!==v&&k!==w&&turn(a,b,q[k])>-.00001&&turn(b,c,q[k])>-.00001&&turn(c,a,q[k])>-.00001))continue;
   if(sign>.00001)tri.push(u,v,w);
   ids.splice(i,1);found=true;break
  }
  if(!found)break
 }
 for(let i=2;i<ids.length;i++)tri.push(ids[0],ids[i-1],ids[i]);
 return tri
}
const orbitPaint=new Map();
function orbitRGB(col){
 let value=orbitPaint.get(col);
 if(!value){
  const i=parseInt(col.slice(1),16);
  value=[(i>>16&255)/255,(i>>8&255)/255,(i&255)/255];
  orbitPaint.set(col,value)
 }
 return value
}
function orbitLen(a,b){return hypot(b[0]-a[0],(b[1]-a[1])/AXIS_Y)}
function orbitCenter(q){
 let x=0,y=0;
 for(const a of q){x+=a[0];y+=a[1]}
 return [x/q.length,y/q.length]
}
function extrudeFoot(q,gain){
 const [x,y]=orbitCenter(q);
 return q.map(a=>{
  const d=max(.1,orbitLen(a,[x,y]));
  return [a[0]+(a[0]-x)*gain/d,a[1]+(a[1]-y)*gain/d]
 })
}
// 顶点依次记录平面坐标、标高、法向、色彩、面内坐标、材料和变化种子。
const orbitStride=13;
function orbitMesh(){
 const data=[],flat=[],picks=[],pins=new Map(),groups=[{start:0,first:0,id:-1}];
 const send=(a,z,n,ink,s,t,kind,j)=>{
  data.push(a[0],a[1],z,n[0],n[1],n[2],ink[0],ink[1],ink[2],s,t,kind,j)
 };
 const up=[0,0,1];
 let key=-1,seed0=1;
 function mark(id,seed=id+55,footing,elevation){key=id??-1;seed0=seed;groups.push({start:data.length,first:flat.length,id:key,footing,elevation})}
 function capture(base,lo,h){
  const [x,y]=orbitCenter(base),r=max(...base.map(a=>orbitLen(a,[x,y])));
  const q={base,x,y,r,lo,h,id:key};
  if(key>=0){
   picks.push(q);
   const prev=pins.get(key),value=abs(orbitArea(base))*(h-lo);
   if(!prev||prev.value<value)pins.set(key,{x,y,h,value})
  }
  return q
 }
 function lid(base,hi,col,kind=0,inside=false){
  const ink=orbitRGB(col),ids=roofTriangles(base);
  const ref=base[0],b=base[1],d=max(.001,orbitLen(b,ref)),ca=(b[0]-ref[0])/d,sa=(b[1]-ref[1])/(AXIS_Y*d);
  const n=inside?[0,0,-1]:up;
  for(const idx of ids){
   const p=base[idx],dx=p[0]-ref[0],dy=(p[1]-ref[1])/AXIS_Y;
   send(p,hi,n,ink,dx*ca+dy*sa,dy*ca-dx*sa,kind,seed0)
  }
 }
 function face(a,b,lo,hi,col,kind=0,floors=1,spans=0,j=seed0){
  const dx=b[0]-a[0],dy=(b[1]-a[1])/AXIS_Y,d=hypot(dx,dy);
  if(d<.0001)return;
  const n=[dy/d,-dx/d,0],ink=orbitRGB(col);
  const k=spans||max(1,round(d/(kind===2?3.14:4.35)));
  for(const u of [0,1,2,0,2,3])send(u===1||u===2?b:a,u>=2?hi:lo,n,ink,u===1||u===2?k:0,u>=2?floors:0,kind,j)
 }
 function prism(poly,lo,h,wall,roof=wall,kind=0,floors=1,top=0,detail=false){
  if(!(h>lo)||poly.length<3)return;
  const base=cleanFoot(poly);
  if(base.length<3)return;
  for(let i=0;i<base.length;i++){
   const a=base[i],b=base[(i+1)%base.length];
   const k=kind&&kind!==9&&orbitLen(a,b)<1.25?0:kind;
   face(a,b,lo,h,wall,k,floors,0,seed0+i*7)
  }
  lid(base,h,roof,top);
  if(lo>.22)lid(base,lo,wall,0,true);
  let obj;
  if(!detail||key>=0&&h-lo>2.4)obj=capture(base,lo,h);
  if(!detail||h-lo>=1.25){
   if(!obj){const [x,y]=orbitCenter(base);obj={x,y,r:max(...base.map(a=>orbitLen(a,[x,y])))}}
   flat.push({...obj,base,h,lo,wall,roof,kind,floors,id:key})
  }
  return base
 }
 function tile(p,u,v,w,d,lo,h,wall,roof=wall,kind=0,floors=1,top=0,detail=false){
  return prism(polygonAt(p,w,d,0,u,v),lo,h,wall,roof,kind,floors,top,detail)
 }
 function circle(x,y,r,lo,h,wall,roof=wall,kind=0,floors=1,steps=20,detail=true){
  return prism(range(0,TAU,steps,a=>[x+r*cos(a),y+AXIS_Y*r*sin(a)]),lo,h,wall,roof,kind,floors,0,detail)
 }
 function rail(a,b,w,lo,h,wall,roof=wall,kind=0){
  let dx=b[0]-a[0],dy=(b[1]-a[1])/AXIS_Y,d=max(.001,hypot(dx,dy)),ex=dy*w*.5/d,ey=-dx*AXIS_Y*w*.5/d;
  prism([shift(a,ex,ey),shift(b,ex,ey),shift(b,-ex,-ey),shift(a,-ex,-ey)],lo,h,wall,roof,kind,1,0,true)
 }
 function gable(pts,col,kind=0){
  const [o,a,b]=pts,x=a[0]-o[0],y=(a[1]-o[1])/AXIS_Y,z=(a[2]-o[2])/AXIS_Z;
  const u=b[0]-o[0],v=(b[1]-o[1])/AXIS_Y,w=(b[2]-o[2])/AXIS_Z;
  let n=[y*w-z*v,z*u-x*w,x*v-y*u],f=(n[2]<0?-1:1)/(hypot(...n)||1);
  n=n.map(v=>v*f);
  const ink=orbitRGB(col);
  for(let i=2;i<pts.length;i++)for(const index of [0,i-1,i]){
   const p=pts[index];send(p,p[2],n,ink,p[0],p[1],kind,seed0)
  }
 }
 function standard(o,id){
  const q=cleanFoot(o.footprint);
  if(q.length<3)return;
  const info=o.volume||{},h=o.actualHeight||info.h||((id===29||id===28)?17:13.2);
  const n=info.fl||max(1,round(h/4.25)),theme=info.theme??(o.badge?.includes('教学')?1:4);
  const pal=sides[theme]||sides[1],roof=pal[4],style=info.style||'rib',tiled=style==='tile'||style==='shed';
  const kind=style==='glass'?2:style==='dorm'||style==='gallery'?3:1;
  const wall=color(pal[0],pal[2],style==='dorm'?.42:.22);
  prism(q,0,h,wall,roof,kind,n,tiled?0:5);
  if(h<5||abs(orbitArea(q))<18)return;
  prism(extrudeFoot(q,.63),h-.52,h+.16,pal[2],pal[3],0,1,0,true);
  if(tiled&&q.length===4){
   let a=mixPoint(q[0],q[3],.5),b=mixPoint(q[1],q[2],.5);
   const peak=h+.29+min(3,orbitLen(q[1],q[2])*.21);
   a=[...a,peak];b=[...b,peak];
   const base=q.map(pt=>[...pt,h+.2]);
   gable([base[0],base[1],b,a],roof,6);gable([base[2],base[3],a,b],roof,6);
   gable([base[1],base[2],b],pal[2]);gable([base[3],base[0],a],pal[2]);
   rail(a,b,.53,peak-.16,peak+.26,pal[5]);return
  }
  prism(extrudeFoot(q,-.86),h+.095,h+.26,pal[5],roof,0,1,5,true);
  if(q.length!==4||!info.w||info.d<7||info.w<19)return;
  const {w,d,x,y,r}=info,p=project(x,y,r);
  tile(p,w*.28,0,min(6.1,w*.19),min(4.76,d*.4),h+.15,h+2.11,'#a7998d','#e9dece',0,1,0,true);
  if(w>31&&d>8){
   const glass=style==='glass'||style==='rib'&&w>42;
   if(glass)tile(p,-1,0,w*.31,d*.47,h+.21,h+.82,'#e1d4c1','#628590',0,1,5,true);
   for(let i=0;i<(glass?1:3);i++)tile(p,-w*.31+i*3.28,0,2.32,2.08,h+.22,h+1.72,'#9c9488','#d5d9ce',0,1,0,true)
  }
 }
 return {data,flat,picks,pins,groups,mark,capture,prism,tile,circle,rail,gable,standard,face,lid,send}
}
