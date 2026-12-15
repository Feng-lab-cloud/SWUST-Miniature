// 校图中主楼背面的圆筒与成对折角翼楼，以及楼间独立标注的东2、东3、东4附楼。
// +u 指向湖边，+v 横跨主楼。主图和近看共用局部坐标，立面只作微缩示意。
const shoreAnnexes=[
 [1450,964,1.04,10.6,10.45],
 [1391.5,984.3,.69,11.4,10.13],
 [1346,1015.6,.357,11.78,10.25]
];
const annexHeight=10.48;
// 楼间铺地与寻路共用一份路径。绕过主楼后翼，接至临湖长廊。
const annexLane='M1439 935 Q1438 948 1450 953 Q1467 956 1467 969 Q1468 983 1461 994';
const annexWalks=[
 'M1362 953 Q1361 967 1376 974 Q1387 972 1398 974.5 Q1412 977 1411 989 L1417 1005 L1420 1014',
 'M1312 977 Q1309 1005 1326 1016 Q1339 1026 1354 1025 Q1366 1024 1368 1017 L1382 1037'
];
function shoreParts(i){
 const [,,,w,d]=shoreAnnexes[i];
 const outline=[[-w,3.2],[-w,-3.2],[-5,-d],[5.26,-d],[9.17,-7.04],[10.09,-3.7],[10.09,3.7],[9.17,7.04],[5.26,d],[-5,d]];
 const back=[[-w-3.4,-2.76],[-w+.42,-2.76],[-w+.42,2.76],[-w-3.4,2.76]];
 const entry=[[9.1,-6.14],[14.29,-6.14],[16.55,-3.94],[16.55,3.94],[14.29,6.14],[9.1,6.14]];
 const porch=[[8.88,-6.14],[10.4,-8.93],[13.68,-7.65],[14.09,-6.14]];
 return {outline,back,entry,porch}
}
function localPoly(p,coords,h=0){return coords.map(([u,v])=>p(u,v,h))}
function annexFootprint(p,i){
 const {outline:q,back:b,entry:e,porch:t}=shoreParts(i);
 return localPoly(p,[b[0],q[1],q[2],q[3],q[4],t[1],t[2],e[1],e[2],e[3],e[4],q[7],q[8],q[9],q[0],b[3]])
}
// 依据顶点朝向筛出可见的折面。每段墙独立投影窗格、腰线与楼层阴影。
function polygonWing(p,coords,h,levels,seed0,entry=false){
 const base=localPoly(p,coords),top=localPoly(p,coords,h);
 const deep=quality>1.58,full=quality>2.36;
 for(let j=0;j<base.length;j++){
  const next=(j+1)%base.length,a=base[j],b=base[next];
  if(a[0]<=b[0]+.001)continue;
  const u=coords[j],v=coords[next],len=hypot(u[0]-v[0],u[1]-v[1]);
  const bright=(a[1]>b[1]);
  const tone=bright?'#d8c6ab':'#b49f90';
  occlude(wall(a,b,h,tone));
  const at=(k,z=0)=>rise(mixPoint(a,b,k),z);
  const door=entry&&j===2;
  wall(a,b,.49,'#7a736e');
  const count=max(1,round(len/(door?2.65:3.95)));
  for(let level=0;level<levels;level++){
   const band=h/levels,z=level*band,hi=z+band-.64,lo=z+(door?.12:.97);
   line([at(0,z+band-.18),at(1,z+band-.18)],.45,'#5d565647');
   if(deep)line([at(0,z+.51),at(1,z+.51)],.19,'#fff1d698');
   if(len<2.28)continue;
   for(let k=0;k<count;k++){
    const r=hash(641*seed0+127*level+27*k+173*j),rim=door?.055:.197;
    const x=(k+rim)/count,y=(k+1-rim)/count;
    const A=at(x),B=at(y);
    wall(A,B,hi,door?'#3b5e65':color('#263d4d','#749399',r*.72),lo);
    if(deep){
     line([at(x,lo),at(y,lo)],.21,'#eee4cf');
     line([at(x,hi),at(y,hi)],.22,'#4f423981');
     const mid=(x+y)*.5;
     line([at(mid,lo),at(mid,hi)],door?.135:.103,'#b7c3b6');
     if(full){
      line([at(x,hi-.46),at(y,hi-.46)],.117,'#e8e4d6ae');
      if(!door&&r>.7)wall(at(x),at(mid),hi-.5,'#d8e2da5a',lo+.12)
     }
    }
    if(door){
     // 玻璃门上部是固定的亮窗，两个活动扇的光分别止于中缝。
     const mid=(x+y)*.5,transom=hi-.98;
     if(glow){
      for(const [l,t] of [[x,mid-.014],[mid+.014,y]])wallGlow(at(l,.36),at(t,.36),transom-.49);
      wallGlow(at(x,transom+.09),at(y,transom+.09),hi-transom-.15)
     }
     if(deep){
      line([at(x,transom),at(y,transom)],.144,'#c5c9bb');
      line([at(x,.24),at(y,.24)],.225,'#859692');
      for(const s of [-1,1]){
       const a=mid+s*.028;
       line([at(a,1.05),at(a,1.88)],.094,'#eedfbb');
       line([at(a+.006,1.13),at(a+.006,1.85)],.047,'#feeecf')
      }
      if(full)polygon([at(x,transom-.16),at(x+.053,transom-.16),at(x+.104,1.67),at(x+.049,1.67)],'#d0f3ed2f')
     }
    }else if(glow&&r>.655)wallGlow(at(x,lo+.14),at(y,lo+.14),hi-lo-.24)
   }
  }
  if(deep)line([a,rise(a,h)],.19,'#f6e9d4');
  if(door){
   overhang(polygonAt(p,2.22,8.48,.15,17.61),.15,'#d5ccbc','#948978','#f5ecd8');
   overhang([p(16.35,-4.45,h-.36),p(18.5,-4.45,h-.36),p(18.5,4.45,h-.36),p(16.35,4.45,h-.36)],.35,'#ced8d3','#837b6d','#fff9e6');
   for(const v of [-4.02,4.02])pier(p(18.08,v),h-.61,.34,'metal');
   if(glow)line([p(18.35,-4.13,h-.71),p(18.35,4.13,h-.71)],.29,'#ffe2a2',glow)
  }
 }
 const roof=overhang(top,.57,season===3?'#edf2ef':entry?'#aeb4b4':'#95a2ae','#827368','#f6ecd5');
 if(deep){
  c.save();c.clip(roof);
  const us=coords.map(t=>t[0]),vs=coords.map(t=>t[1]),lo=min(...us),hi=max(...us),r=min(...vs),s=max(...vs);
  for(let u=lo+1.35;u<hi;u+=1.56)line([p(u,r,h),p(u,s,h)],.114,'#f9f3e49c');
  for(let v=r+1.03;v<s;v+=2.06)line([p(lo,v,h),p(hi,v,h)],.096,'#4856657c');
  c.restore()
 }
 line([...top,top[0]],.35,'#f8e6ce')
}
function drawShoreAnnex(p,i){
 const {outline,back,entry,porch}=shoreParts(i);
 polygonWing(p,back,annexHeight-.38,3,i+18);
 polygonWing(p,outline,annexHeight,3,3+i);
 polygonWing(p,porch,4.42,1,i+27);
 polygonWing(p,entry,4.66,1,i+32,true)
}
function addShoreAnnexes(){
 for(const [i,[x,y,r]] of shoreAnnexes.entries()){
  const p=project(x,y,r),shape=annexFootprint(p,i),{outline,back,entry,porch}=shoreParts(i);
  const order=max(...shape.map(t=>t[1]));
  const part=item(x,y-4,27,26,()=>drawShoreAnnex(p,i),order,shape,()=>{
   shadeGround(localPoly(p,outline),annexHeight);shadeGround(localPoly(p,back),annexHeight-.38);
   shadeGround(localPoly(p,entry),4.66);shadeGround(localPoly(p,porch),4.42)
  });
  part.actualHeight=annexHeight;part.badge='东'+(i+2)+'附楼';
  for(const [poly,z] of [[outline,annexHeight],[back,annexHeight-.38],[entry,4.66],[porch,4.42]]){
   attachOutline(part.badge,localPoly(p,poly),z,order)
  }
  const apron=polygonAt(p,11.8,20,0,15,0);
  const court=localPoly(p,[[-17,-6],[-9,-15],[8,-15],[21,-10],[23.5,7.9],[7,15],[-9,15],[-17,5.4]]);
  paving.push(court);occupied.push(court);
  ground(x,y,30,24,()=>{
   polygon(apron,season===3?'#ece9e3':'#dfd5bf','#ede8d9',.48);
   if(quality>=1.4)for(let v=-8;v<=8;v+=2.7)line([p(10,v),p(20.9,v)],.135,'#ac9e8e92');
   line([p(18.97,-5),p(18.97,5)],.68,'#c3b39f');
   line([p(19.45,-5),p(19.45,5)],.32,'#ffefdb')
  })
 }
}
// 主楼的后段在斜看与俯视时随同一投影旋转，平视时由主楼自然遮挡。
function lakeWingPlan(a,s){
 const shift=-a-12.15,v=s*11.18;
 return [[-10,-4.7],[-5.01,-10.87],[4.4,-10.87],[9.45,-5.09],[9.45,5.09],[4.4,10.87],[-5.01,10.87],[-10,4.7]].map(([u,w])=>[u+shift,v+w])
}
function lakeDrum(p,a,h=20.86){
 const step=h/5.13,r=6.47,u=-a-5.9,start=-(p.turn??0);
 const at=(t,z=0)=>p(u+r*cos(t),r*sin(t),z);
 const arc=(z,n=25)=>range(start,start+PI,n,t=>at(t,z));
 const base=arc(0);
 occlude([...base,...arc(h).reverse()]);
 for(let j=0;j<20;j++){
  const t0=start+j*PI/20,t1=t0+PI/20;
  wall(at(t0),at(t1),h,color('#435a64','#a6b8b6',.17+.58*sin(j*PI/20)));
  if(quality>1.42)line([at(t0),at(t0,h)],.17,'#d1dacb')
 }
 for(let m=0;m<5;m++){
  const z=m*step,hi=z+step*.94;
  line(arc(hi-.35),.66,'#2a3646a8');line(arc(hi),.65,'#dfd4be');
  if(glow)for(let j=0;j<10;j++){
   const t=start+j*PI/10;
   if(hash(j*133+m*274)>.73)wallGlow(at(t+.02,z+.18*step),at(t+.288,z+.18*step),.57*step)
  }
 }
 const roof=range(0,TAU,40,t=>at(t,h));
 polygon(roof,season===3?'#eff4f8':'#8599a6','#f6efdd',.61);occlude(roof);
 if(quality>1.35)clip(roof,()=>{
  for(let n=-5.2;n<6;n+=1.47){
   line([p(u+n,-r,h),p(u+n,r,h)],.13,'#fff9ef95');
   line([p(u-r,n,h),p(u+r,n,h)],.13,'#fff9ef95')
  }
 })
}
function addLakeRear(p,a,i,r){
 const apron=localPoly(p,[[-a-26,-18],[-a-18,-26],[-a-6,-26],[-a+4,-15],[-a+4,15],[-a-6,26],[-a-18,26],[-a-26,18]]);
 paving.push(apron);occupied.push(apron);
 for(let s of [-1,1]){
  const plan=lakeWingPlan(a,s),base=localPoly(p,plan),[x,y]=p(-a-12.15,s*11.18);
  item(x,y-5,24,27,()=>polygonWing(p,plan,11.8,3,i*2+s+10),y+4.6,base,()=>shadeGround(base,11.8)).actualHeight=11.8
 }
 const [x,y]=p(-a-5.9,0),base=range(0,TAU,28,t=>p(-a-5.9+6.47*cos(t),6.47*sin(t)));
 p.turn=r;
 const h=16.4;
 item(x,y-8,17,30,()=>lakeDrum(p,a,h),y+4.96,base,()=>shadeGround(base,h)).actualHeight=h
}
function studyLakeRear(p,a,i){
 for(const s of [-1,1])polygonWing(p,lakeWingPlan(a,s),11.8,3,i*2+s+10);
 lakeDrum(p,a)
}
