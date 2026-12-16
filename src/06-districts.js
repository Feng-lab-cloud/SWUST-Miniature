// 分区排列。用手标的落地点与相邻关系约束程序化楼体，次要附楼合并表现。
// 把建筑的可见墙面和屋顶与导览名称关联。只存插画坐标，不依赖联网拾取。
const buildingOutlines=[];
function attachOutline(name,base,height,order){
 if(typeof document==='undefined'||!Array.isArray(base)||base.length<3)return;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const [x,y] of base){left=min(left,x);right=max(right,x);top=min(top,y-height);bottom=max(bottom,y)}
 buildingOutlines.push({name,base,height,left,right,top,bottom,order:order??bottom})
}
function markBuildings(first,name,height){
 if(typeof document==='undefined')return;
 for(let i=first;i<buildings.length;i++){
  const b=buildings[i];
  if(!b.badge){
   b.badge=name;
   attachOutline(name,b.footprint,b.actualHeight||height,b.order)
  }
 }
}
function placeModel(name,height,draw){
 const first=buildings.length;draw();markBuildings(first,name,height)
}
// 一个楼号可有多栋独立楼体。一组共用地基的主楼、楼梯间和连廊保留各自的碰撞轮廓。
function commonFooting(first){
 for(let i=first;i<buildings.length;i++)buildings[i].footing=buildings[first].id
}
// 公寓翼按顺序落在校园图所示位置，建筑层数只服务于微缩画面的尺度。
const eastHomes=[
 [1,1702,951,7],[2,1776.5,918,7],[3,1645.5,924.5,1],[4,1727,893,4],
 [5,1540,867,7],[6,1676,799,4],[7,1487,838.5,4],[8,1577,811,4],
 [9,1375,793,7],[10,1410,739,4],[11,1324,765,1],[12,1486.5,710,4]
];
const eastCourts=[
 [22,[[1049,569],[1055,548],[1082,542]],1],[23,[[1087,573],[1114,569],[1117,551]],1],
 [24,[[1183,536],[1183,517],[1205,509],[1231,518]],1],[25,[[1164,551],[1195,559],[1219,545]],1],
 [26,[[1245,574],[1246,552],[1275,543]],1],[27,[[1280,581],[1314,567],[1317,548]],1],
 [17,[[1268,650],[1291.3,665],[1285.1,686]],4],[16,[[1258,669],[1245,683],[1267,699]],7],
 [18,[[1309,709],[1310,689],[1336,676]],7],[19,[[1343,709],[1374,690],[1370,677]],4],
 [21,[[1186,713],[1208,701],[1247,709]],1],[20,[[1214,724],[1247,733],[1271,720]],4]
];
const westRows=[[1,552,594,45],[2,532,611,44],[3,515,631,44],[4,464,729,39.5],[5,450,744,40.5],[6,432,763,42]];
// 梧桐苑上方的楼群。楼号和入口按示意图暂配，列为楼号、中心、长宽、朝向、落脚点。
const northUpperRows=[
 [4,845,328,42,15,.48,838,340],
 [5,897,319,45,15,.48,897,332],
 [6,888,298,45,15,.48,862,301],
 [7,897,279,45,15,.48,856,278],
 [8,811,295,37,15,.38,808,307]
];
const northRows=[
 [1,'',829,495,81,13,807,497],[2,'A',837,480,66,13,793,465],[2,'B',852,465,41,13,877,469],
 [3,'A',869.5,410,35,14,889,424],[3,'B',832.5,391,32,14,818,397]
];
const westHomes=[[7,'A',644,677],[7,'B',630,697],[8,'A',616,717],[8,'B',602,737],[9,'A',589,756],[9,'B',576,776]];
function eastRoomName(n){return '东苑'+n+'号楼'}
function westRoomName(n,s=''){return '西苑'+n+'号楼'+s}
function northRoomName(n,s=''){return '北苑'+n+'号楼'+s}
// 两列长楼之间设置楼梯塔与较低的横廊。拱顶、端头阳台和屋顶水箱保持像素轮廓。
function pairedDorm(n,x,y,palette){
 const first=buildings.length,r=.757,p=project(x,y,r),h=14.85;
 const span=49.6,offset=17.4,d=6.65;
 const vintage=n>=9,body=['#e7ceb9','#a49b9a','#bd8c7d','#f5e5d4',
  palette===1?'#d3c6a6':palette===7?'#c29087':'#a4acb9','#967467'];
 const arch=(u,v)=>{
  const arc=(s,t)=>p(u+s,v+t,h+2.72+1.9*sqrt(max(0,1-s*s/8.42)));
  const top=range(-2.9,2.9,12,a=>arc(a,2.95));
  polygon([...top,p(u+2.9,v+2.95,h+2.5),p(u-2.9,v+2.95,h+2.5)],'#ebcbb4');
  for(let j=0;j<10;j++){
   const a=-2.9+.58*j,b=a+.58;
   const first=vintage?'#fff5dd':'#fad5b4',last=vintage?'#7d98a6':'#b4564d';
   polygon([arc(a,-3),arc(b,-3),arc(b,3),arc(a,3)],season===3?'#ebf2ef':color(first,last,j*.085));
   if(quality>1.78&&j%2===0)line([arc(a,-3),arc(a,3)],.17,'#fff8ef96')
  }
  line(top,.44,'#fff6d9')
 };
 // 各翼独立参与碰撞，楼间空隙与院落不铺成整块。
 for(let s of [-1,1]){
  const u=s*10,v=0,[a,b]=p(u,v);
  block(a,b,8.4,2*(offset-d)+1,4,r,4,'gallery',{h:h-1.5,depth:y+8+s*3})
 }
 for(let side of [-1,1]){
  const v=side*offset,a=-span/2,b=span/2;
  const base=polygonAt(p,b-a,d*2,0,0,v);
  const [X,Y]=p(0,v);
  const front=(u,z=0)=>p(u,v+d,z),back=(u,z=0)=>p(u,v-d,z);
  const part=item(X,Y-h/2,39,42,()=>{
   facade(front(b),back(b),h,5,body,false,false,'rib',false);
   facade(front(a),front(b),h,5,body,true,true,'dorm',false);
   // 端部的半圆外挑阳台及浅色扶手。
   for(let k=0;k<5;k++){
    const z=k*2.82+.82;
    const rim=range(-PI/2,PI/2,11,t=>p(b+1.47*cos(t),v+1.72*sin(t),z));
    polygon(rim,'#846e67');line(rim,.59,'#e1b797');
    if(quality>2)line(rim.map(q=>rise(q,.68)),.23,'#4d555c')
   }
   civicRoof(p,0,v,b-a,2*d,h,body[4]);
   if(quality>1.2){
    for(let g=-9;g<10;g+=2.76){
     roofBox(p,g,v+4.4,h+.15,2.18,1.84,1.14,['#716564','#594d50','#e2d5bd']);
     oval(...p(g,v+4.4,h+1.33),.64,.36,'#50606e')
    }
    for(let j of [-17,17])roofBox(p,j,v,h+.05,3.8,2.6,.81)
   }
   for(let s of [-1,1]){
    const u=s*9.1,t=v-side*(d-1.1);
    roofBox(p,u,t,h-.1,5.6,5.32,2.79,['#d8ad9a','#846e6e','#e7d2be']);
    arch(u,t)
   }
  },Y+13.64,base,()=>shadeGround(base,h))
  part.actualHeight=h;part.volume={x:X,y:Y,w:span,d:2*d,fl:5,r,theme:palette,style:'dorm'}
 }
 commonFooting(first)
}
function westResidence(n,part,x,y){
 const p=project(x,y,.416),w=43,d=14,h=13.4,base=polygonAt(p,w,d);
 const col=['#e3d8c7','#a6a6a1','#b6a494','#f2e8d2',part==='A'?'#93a3b5':'#b1b1a9','#8b7360'];
 const partBody=item(x,y-7,34,32,()=>{
  facade(base[2],base[1],h,4,col,false,false,'rib',false);
  facade(base[3],base[2],h,4,col,true,true,'rib',false);
  for(let u=-19;u<21;u+=5.5){
   const a=p(u,7.05),b=p(u,8.2),f=p(u+1.36,8.2);
   occlude(wall(a,b,h,'#99887a'));occlude(wall(b,f,h,'#e6ccac'));
   for(let z of [1.3,4.4,7.54,10.69])wall(b,f,z+1.64,'#506177',z)
  }
  civicRoof(p,0,0,w,d,h,col[4]);
  if(quality>1){
   for(let u=-19;u<21;u+=5.5)for(let side of [1,-1])
    polygon(polygonAt(p,1.57,1.74,h,u+.7,side*7.17),season===3?'#eff6f4':col[4],'#f4e9d9',.35)
  }
 },y+9.3,base,()=>shadeGround(base,h));
 partBody.actualHeight=h;partBody.volume={x,y,w,d,fl:4,r:.416,theme:part==='A'?4:1,style:'rib'};
 if(part==='A'){
  const [a,b]=p(5,18.5);
  block(a,b,7.7,24.3,2,.416,7,'gallery',{h:6.45,depth:y+10})
 }
}

// 西区旧楼组和树荫下的庭院。实景可见石材、木色窗格与院内小像。
function tsinghuaYard(){
 const p=project(571,570,.737),h=13.15;
 const plan=[[-22,-8],[22,-8],[22,7],[-8,7],[-8,22],[-22,22]];
 const base=plan.map(([u,v])=>p(u,v));
 const courtyard=polygonAt(p,23,14,0,7,16);
 occupied.push(courtyard);
 ground(567,580,38,29,()=>{
  polygon(courtyard,season===3?'#d8e2d8':'#8cab56');
  line([p(21,14),p(7,14),p(4,17),p(4,21)],2.64,'#d6c8ad');
  polygon(polygonAt(p,6,6,0,12.4,18.4),'#d6c8ad');
  for(let n=0;n<12;n++){
   let u=-7.3+2.3*n;
   oval(...p(u,9.4),1.8,.93,n%3===1?'#63783b':'#789246')
  }
 });
 item(568,566,36,31,()=>{
  for(let i=0;i<base.length;i++){
   let a=base[i],b=base[(i+1)%base.length];
   if(a[0]<=b[0])continue;
   const t=(u,z=0)=>rise(mixPoint(a,b,u),z);
   let warm=b[1]<a[1],w=max(3,round(hypot(b[0]-a[0],(b[1]-a[1])/.578)/1.84));
   occlude(wall(a,b,h,warm?'#9e785a':'#745442'));
   if(quality>1.23)for(let j=0;j<14;j++)for(let k=0;k<w;k++){
    let u=(k+(j%2)*.43)/w;
    const stone=warm?['#9a7356','#b69374','#b28764','#ceaa85']:['#80644f','#916f58','#765444','#96745b'];
     if(u<1)wall(t(u),t(min(1,u+.915/w)),.9+j*.925,stone[floor(hash(39*j+i*721+k)*4)],j*.925+.055)
   }
   const count=max(2,round(w/2.64));
   for(let k=0;k<count;k++)for(let v of [1.09,5.02,8.95]){
    let l=(k+.19)/count,r=(k+.81)/count;
    wall(t(l),t(r),v+2.62,'#422f27',v);
    const pad=.072/count;
     wall(t(l+pad),t(r-pad),v+2.41,'#394548',v+.18);
    if(glow&&(i*2+k+round(v))%4===0)wallGlow(t(l+pad,v+.19),t(r-pad,v+.19),2.17);
    line([t((l+r)/2,v),t((l+r)/2,v+2.52)],.32,'#ba8a6c');
    line([t(l,v+1.77),t(r,v+1.77)],.35,'#b5815f');
    line([t(l,v),t(r,v)],.38,'#e2ba90');
     if(quality>2.22){
      line([t(l,v+.54),t(r,v+.54)],.21,'#b58764');
      for(const f of [.22,.78])line([t(lerp(l,r,f),v+.14),t(lerp(l,r,f),v+2.41)],.167,'#c39271');
      if(hash(k*139+i*31+floor(v))>.8&&v>2){
       wall(t(l),t((l+r)*.5),v-.16,'#e0d8c9',v-.86);
       line([t(l,v-.8),t((l+r)*.5,v-.8)],.13,'#6b787a')
      }
     }
   }
   // 实景中藤蔓沿着石缝与窗间墙攀生。每个节段按房间序号固定，避免切换季节时跳动。
   const leaves=[['#546935','#799042','#98ad4d'],['#345833','#567637','#6e923c'],['#754835','#995139','#b7743f'],['#706456','#8d7763','#af9985']][season];
   for(let k=1;k<count;k++){
    const a=i*99+k*43,strength=hash(a+71);if(strength<.28)continue;
    const at=z=>t((k+.087*sin(k*9+z*.87)+.14*cos(k*4+z*.51))/count,z);
    line(range(.18,h-.4,16,at),.19,'#433021c7');
    const segments=quality>1.4?38:14;
    for(let j=0;j<segments;j++){
     const v=.48+j/segments*12.21,[vx,vy]=at(v),r=hash(977*a+89*j);
     const growth=clamp(.65*strength+.28*sin(4.8*a+v*.64)+.12*cos(v*2+8*k)+.16);
     if(j%10===1){
      const side=hash(624*j+a)>.5?1:-1,q=at(v+1.17);
      line([[vx,vy],[q[0]+.63*side,q[1]+.56],[q[0]+1.13*side,q[1]]],.17,'#49362899')
     }
     if(season===3||r>growth+.38)continue;
     const spread=.29+.56*growth,dx=(r*2-1)*.55,dy=(hash(a*3+j)-.5)*.26;
     oval(vx+dx,vy+.16,spread,.39,'#233d2391');
     for(let m=0;m<3;m++){
      const x=vx+dx+(hash(107*j+8*m+a)-.5)*spread*1.88,y=vy+dy+.47*(r-.45);
      const l=.19+hash(425*k+557*j+m*31)*.27;
      oval(x,y,l,l*.78,leaves[floor(hash(11*j+a*87+m)*3)],r*4)
     }
    }
   }
   line([t(0,h-.47),t(1,h-.47)],.86,'#452e27')
  }
  const roof=base.map(a=>rise(a,h));occlude(roof);
  polygon(roof,season===3?'#e8ece8':'#6b6768','#d3b593',.61);
  for(let coords of [[-21,0,22,0],[-15,0,-15,22]]){
   const [u,v,x,y]=coords;
   line([p(u,v,h+1.2),p(x,y,h+1.2)],.9,season===3?'#ffffff':'#958b7e')
  }
  if(quality>1.36){
   for(let k=-22;k<22;k+=1.15)line([p(k,-7.5,h),p(k,0,h+1.23),p(k,6.8,h)],.18,'#fbf3d341');
   for(let k=7;k<22;k+=1.2)line([p(-21.89,k,h),p(-15,k,h+1.18),p(-8.13,k,h)],.24,'#faf4d435')
  }
 },max(...base.map(t=>t[1])),base,()=>shadeGround(base,h)).actualHeight=h;
 const [x,y]=p(-.3,14);
 item(x,y-2.27,4.2,6.7,()=>{
  oval(x+.7,y+.47,2.12,.96,'#33221e61');
  roofBox(p,-.3,14,0,2.3,2.4,2.36,['#b78059','#835943','#d5b488']);
  oval(x,y-3.06,1.18,.73,'#48372f');oval(x,y-4.27,.68,.86,'#524133');
  oval(x-.27,y-4.54,.26,.34,'#986e4e')
 },y);
 // 楼前红褐色石碑的顶面有自然缺角。碑文在微缩比例下表现成两列刻痕。
 const u=12.4,v=18.4,stone=polygonAt(p,4.2,1.48,0,u,v),[a,b]=p(u,v);
 item(a,b-2.4,6,8,()=>{
  const f=(dx,z,d=.68)=>p(u+dx,v+d,z);
  oval(a+.85,b+.13,2.86,1.1,'#4a2b1c57');
  roofBox(p,u,v,0,4.7,2.24,.43,['#8d6350','#795445','#b89a81']);
  const face=[f(-1.81,.41),f(1.93,.41),f(1.79,5.12),f(.5,5.48),f(-1.1,5.09),f(-1.88,5.07)];
  occlude(face);polygon(face,'#986c57');
  polygon([f(1.93,.41),f(1.93,.41,-.69),f(1.84,5.1,-.69),f(1.79,5.12)],'#785646');
  polygon([f(-1.88,5.07),f(.5,5.48),f(1.79,5.12),f(1.84,5.1,-.69),f(.41,5.49,-.69),f(-1.88,5.16,-.69)],season===3?'#f3efe4':'#c69f83');
  if(quality>1.4)for(let d of [-.66,.54])for(let j=0;j<7;j++)line([f(d,1.02+j*.5),f(d+.27,1.12+j*.5)],.185,'#473229')
 },b+2,stone,()=>shadeGround(stone,5.28)).actualHeight=5.4
}
// 三所食堂采用各自的门厅和屋面。清芬苑为坡屋面，梧桐苑有圆弧转角，龙溪苑有临路条窗。
function qingfenDining(){
 const p=project(486.7,664,-1.04);
 const first=buildings.length;
 block(...p(-1,-.5),30,23,2,-1.04,2,'tile',{h:9.7});
 block(...p(-1,15.1),30,9.4,1,-1.04,3,'gallery',{h:5.6});
 block(...p(8,22.05),13.9,5.3,1,-1.04,6,'shed',{h:4.3});
 commonFooting(first);
 ground(482,672,34,31,()=>{
  polygon(polygonAt(p,41,47),season===3?'#edeae4':'#d2c0a9','#ebd3b3',.57)
 })
}
function wutongDining(){
 const p=project(800,346,1.064);
 const base=polygonAt(p,47,35),h=10.35;
 const palette=['#e7c9aa','#9d8c86','#ce7d55','#fde8c9','#b3b0a7','#b7623c'];
 block(...p(-6,20),19,9,1,1.064,6,'shed',{h:5.86});
 for(let u of [-13,14])drum(...p(u,-15),9.8,5.7,9.5,0,'glass',0,331);
 drum(...p(21,3),10.3,5.62,9.36,1,'glass',0,354);
 item(801,341,47,42,()=>{
  facade(base[2],base[1],h,3,palette,false,true,'gallery',false);
  facade(base[3],base[2],h,3,palette,true,true,'gallery',false);
  civicRoof(p,0,0,46.9,35,h,'#aea69c');
  roofBox(p,0,-1,h,27,12,2.48,['#d49662','#975638','#f3d9bd']);
  polygon(polygonAt(p,23,9,h+2.55,0,-1),season===3?'#faf7f1':'#a6a2a0');
  for(let j of [-7,2,6.8])roofBox(p,j,-.91,h+2.61,3.7,3,1.14);
  roofBox(p,-3,18.35,4.1,13,5.65,.83,['#ccab8e','#855a45','#fde0b2'])
 },362,base,()=>shadeGround(base,h))
}
function longxiDining(){
 const x=1464,y=773.4,plan=project(x,y,.738);
 // 四角后退到路缘与溪岸之间，门厅、屋檐和铺地共用同一个局部投影。
 const p=(u,v,z=0)=>plan(u*.86,v*.86,z),h=10.75,w=50,d=49,base=polygonAt(p,w,d);
 const apron=polygonAt(p,64,57);
 occupied.push(apron);
 ground(x,y,54,47,()=>{
  polygon(apron,season===3?'#e9ebea':'#dbcab6');
  for(let u=-31;u<32;u+=3.6)line([p(u,-28),p(u,28)],.34,'#a9938244')
 });
 item(x,y-h/2,57,40,()=>{
  for(let [a,b,j] of [[base[3],base[2],0],[base[2],base[1],1]]){
   const t=(u,z=0)=>rise(mixPoint(a,b,u),z);
   occlude(wall(a,b,h,j?'#a34e37':'#c76947'));
   for(let z of [.8,4.1,7.2]){
    wall(t(.025),t(.975),z+2.35,j?'#3d5061':'#536d80',z);
    line([t(.02,z+.06),t(.98,z+.06)],.44,'#f4d0a6');
    for(let k=0;k<16;k++){
     if(glow&&(k+round(z))%3)wallGlow(t((k+.11)/16,z+.17),t((k+.93)/16,z+.17),1.76);
     line([t((k+.05)/16,z),t((k+.05)/16,z+2.47)],.46,'#efceb2')
    }
    line([t(0,z+2.6),t(1,z+2.6)],.55,'#f89a6d')
   }
   for(let u of [.04,.85])wall(t(u),t(u+.048),h,j?'#b2583f':'#d4754e');
   line([t(0,h-.53),t(1,h-.53)],1.1,'#874537')
  }
  curtain(p(-8,24.6),p(7,24.6),.06,4.27,7,'#38525c','#f4e5ce',1);
  roofBox(p,-1,26,4,17,6.1,.69,['#d6e0d9','#8ba09d','#eceada']);
  for(let v of [-7.9,5.87])line([p(v,28.55),p(v,28.55,4.1)],.7,'#cec8b7');
  const roof=polygonAt(p,w+1.15,d+1.15,h);occlude(roof);polygon(roof,season===3?'#e3eae7':'#98a6b4','#df8357',1.25);
  if(quality>1.2)for(let i=-23;i<24;i+=2.55)line([p(i,-24,h),p(i,24,h)],.22,'#dae8ef77');
  for(let u of [-8.9,7.6]){
   roofBox(p,u,0,h,7.6,6,1.6,['#97b1be','#657e93','#c5dfdf']);
   for(let j of [-1.22,1.31])line([p(u+j,-2.84,h+1.6),p(u+j,2.84,h+1.6)],.4,'#6b8799')
  }
  roofBox(p,-22,-5,h,6,11,2.26,['#a66047','#944637','#c9785b'])
 },y+22,base,()=>shadeGround(base,h)).actualHeight=h
}
function westAcademics(){
 placeModel('西3教学楼',13,()=>{
  const p=project(547,496,-.744);
  for(let s of [-1,1])block(...p(s*23,0),15.5,40,4,-.744,1,'rib',{h:13.42});
  block(...p(0,15),46,13,4,-.744,1,'rib',{h:13.42});
  block(...p(0,-20),32,6,1,-.744,6,'shed',{h:4.55})
 });
 placeModel('西6教学楼',11,()=>{
  const base=[[480,521],[496,509],[525,525],[496,539],[485,545],[490,532]],h=11;
  item(501,516,37,42,()=>{
   for(let j=0;j<base.length;j++){
    let a=base[j],b=base[(j+1)%base.length];if(a[0]<=b[0])continue;
    facade(b,a,h,3,sides[4],a[1]>b[1],true,'rib',false)
   }
   const roof=base.map(a=>rise(a,h));occlude(roof);polygon(roof,season===3?'#e4ebef':'#8898ac','#ead8c7',.75);
   clip(roof,()=>{for(let x=461;x<540;x+=2.4)line([[x,492],[x+32,511]],.26,'#f0efe559')});
  },545,base,()=>shadeGround(base,h));
  block(494,541,16,11,2,-.72,4,'rib',{h:8.9})
 });
 placeModel('西5教学楼',15,()=>{
  const p=project(680,443,.728);
  const first=buildings.length;
  block(672,448.5,67,14,4,.728,4,'rib',{h:14.54});
  block(...p(0,18.45),22,3.4,1,.728,3,'glass',{h:4.7});
  commonFooting(first);
  block(687,437,57,11.7,3,.728,1,'gallery',{h:10.4})
 });
 placeModel('西7教学楼',15,()=>{
  const p=project(763,406,.733);
  const apron=polygonAt(p,103,65,0,23,4);
  occupied.push(apron);
  ground(775,410,85,66,()=>{
   polygon(apron,season===3?'#e5e9de':'#d9cbbc');
   for(let i=-28;i<76;i+=3.31)line([p(i,-28),p(i,36)],.21,'#a28e74');
   for(let i=-29;i<36;i+=3.31)line([p(-28,i),p(74,i)],.21,'#fff5df')
  });
  for(let s of [-1,1])block(...p(-14,s*19.8),60,14.2,4,.733,1,'rib',{h:14.8});
  block(...p(-37,0),14,38,4,.733,1,'gallery',{h:14.66});
  block(...p(24.7,-20),26.2,17,5,.733,1,'rib',{h:16.6});
  block(...p(5,0),5.3,30,2,.733,3,'glass',{h:6.2});
  const sideStart=buildings.length;
  for(let k=-1;k<=1;k++)block(...p(57+.86*k*k,k*16.1),16.5,15,2,-.84,7,'gallery',{h:7.3});
  commonFooting(sideStart)
 });
 placeModel('清华楼',13.15,tsinghuaYard);
 placeModel('西科大附小',14,()=>block(583,929,54,20,4,1.48,1,'rib',{h:14.35}));
 placeModel('友谊楼',11,()=>{
  block(468,784,32,16,3,-1.21,1,'rib',{h:11.86});
  block(478,778,13,14,3,.356,4,'rib',{h:11.57})
 });
 placeModel('西园超市',6.2,()=>{
  block(905,493,58,16,2,1.53,4,'shed',{h:6.54});
  for(let y of [480,494,507])block(905.5,y,14,16.76,2,1.53,7,'gallery',{h:6.92});
  for(let y of [467,521])block(905.3,y,6.2,17.4,1,1.53,6,'shed',{h:3.85})
 })
}
// 东九 A、B 区的两组折线长翼与矮连廊。地面沿正门外的斜向道路排列。
function eastNine(){
 const at=(u,v,h=15)=>[1440+(u-443)*.5,1228+(v-248)*.5+h];
 for(const [id,outline] of [
  ['B',[[[462,207],[395,160],[306,207],[385,248]],[[320,208],[264,235]],[[236,240],[316,277],[346,262]]]],
  ['A',[[[523,237],[586,266],[525,296],[467,269]],[[407,302],[449,327],[489,308]],[[514,316],[571,344],[648,301]]]]
 ]){
  placeModel('东9'+id,16,()=>{
   const first=buildings.length;
   for(let [j,points] of outline.entries()){
    const h=j===0?15.3:j===1?10:12.4;
    for(let k=1;k<points.length;k++)wing(...at(...points[k-1],15.6),...at(...points[k],15.6),j===0?20:14.7,j===0?5:4,j===0?1:j===1?4:7,'gallery',{h})
   }
   for(let [l,a,b,r] of id==='B'?[[350,253,328,252],[442,206,385,238]]:[[435,316,476,275],[563,302,593,286],[526,299,523,322]])
    wing(...at(l,a),...at(b,r),11,2,4,'gallery',{h:7});
   commonFooting(first)
  })
 }
}

function campusBlocks(){
 keyBuildings();
 // 东苑 1 至 27 号楼。12 栋沿水系排列，其他楼按校图的折翼和庭院分组。
 for(const [n,x,y,pal] of eastHomes)placeModel(eastRoomName(n),14.85,()=>pairedDorm(n,x,y,pal));
 for(const [n,a,theme] of eastCourts)placeModel(eastRoomName(n),14.2,()=>{
  const first=buildings.length;
  const floors=n>=22?6:5;
  for(let j=1;j<a.length;j++)wing(...a[j-1],...a[j],14,floors,theme,'dorm',{h:floors*2.86+.6});
  commonFooting(first)
 });
 for(const [n,parts] of [[13,[[1038,643,.7,7],[1060,630,.76,4]]],[14,[[1097,614,1.2,7],[1142,608,1.36,4]]],[15,[[1196,608,-1.19,4]]]]){
  placeModel(eastRoomName(n),16.95,()=>{for(const [x,y,r,t] of parts)block(x,y,37.8,18,6,r,t,'rib',{h:16.95})})
 }
 placeModel('龙溪苑',10.75,longxiDining);
 placeModel('科大苑',13,kedayuan);
 placeModel('校医院',12.3,campusClinic);
 block(936,511,43,12,2,1.53,1,'shed');
 for(let [x,y,r] of [[1334,652,.65],[1181,684,-.73],[1374,709,-.6],[1168,702,-1.19],[1412,686,.88]])block(x,y,15,4.1,1,r,6,'shed',{h:4.2});
 easternTeaching();placeModel('东5行政楼',30,eastFive);
 eastGate();
 eastNine();
 placeModel('综合楼',16,()=>{
  const x=1238,y=1174,first=buildings.length;
  for(let j of [-1,1]){
   block(x+j*25,y-j*16,85,16,4,.76,5,'rib',{h:15.4});
   block(x+j*25,y+j*16,85,16,4,-.76,0,'rib',{h:15.4})
  }
  block(x,y,61,13,3,-.76,5,'gallery',{h:10.9});
  commonFooting(first)
 });
 // 林地的三间坡顶屋顺着步道分布，溪边小屋沿路退让。
 for(let [x,y,w,d,r] of [[1574,696,34,11.5,-.36],[1602.7,726,24.5,9.8,.5],[1554,528,38,11,.48],[1599,541,30,10,.48],[1620,698,36,11.5,-.48],[1737,789,45,13,.7]])block(x,y,w,d,2,r,1,'shed',{h:7.4});
 block(1576,550,32,12,1,.5,6,'tile',{h:4.7});
 for(let k=0;k<5;k++)block(1635+k*10.8,727.8-k*5.8,14,3.36,1,.69,6,'glass',{h:2.5});
 // 西区与运动场
 for(let a of [
 [573,390,70,22,4,.72,2],[548,429,41,15,4,.74,0],[478,412,48,17,6,1.52,4],
 [744,302,47,16,3,-1.02,6],
 
 [944,365,58,17,4,.78,0],[993,304,69,17,3,-.14,1],[1055,379,38,12,3,1.17,7],
 [423,944,40,12,5,.805,4],[464.5,975.3,40,11.5,5,.805,1],[431,1042,57,12,5,1.35,1],[472.5,958.5,38,11.5,5,.805,4],
 [398,799,39,16,12,1.54,4],[459,915,39,12,5,.805,1],[814,706,55,12,2,-1.27,2],
 [1171,1073,61,13,4,.62,7],[1149,1084,50,12,3,.69,4],[1080,1020,30,13,2,-.62,4],
 [1100,1002,22,10,2,.7,1],[1033,1065,54,32,3,.65,3],[950,1077,39,24,2,.6,3],[1194,1102,25,10,2,.79,2]
 ])block(...a,a[6]===2?'tile':a[6]===6?'shed':'rib',{h:a[4]*3.15+.92});
 const trainingRoof={slopeLight:'#499bc4',slopeShade:'#486987'};
 placeModel('西9201实训车间',12,()=>block(738,349,56,28,3,1.09,6,'shed',{...trainingRoof,h:12}));
 placeModel('西9202实训车间',12,()=>block(703,356,53,18,3,1.03,6,'shed',{...trainingRoof,h:12}));
 placeModel('西9综合实验楼',23,()=>block(653,348,72,14,6,-1.4,4,'rib'));
 placeModel('梧桐苑',10.4,wutongDining);placeModel('清芬苑',10,qingfenDining);
 westAcademics();
 for(const [n,x,y,w,d,r] of northUpperRows){
  const h=15.8;
  placeModel(northRoomName(n),h,()=>block(x,y,w,d,5,r,n===5||n===7?7:4,'dorm',{h}));
 }
 for(let [n,s,x,y,w,d] of northRows){
  const h=n===1?13.4:15.8;
  placeModel(northRoomName(n,s),h,()=>block(x,y,w,d,n===1?4:5,.682,n===1?1:4,'dorm',{h}));
 }
 placeModel('西区图书馆',18.6,westLibrary);placeModel('西1教学楼',labHeight,westFirst);
 placeModel('西2教学楼',9.7,westernSecond);placeModel('西4楼',10.5,westernFourth);placeModel('龙山苑',10.5,longshanHall);
 for(let [n,x,y,w] of westRows){
  placeModel(westRoomName(n),10.5,()=>block(x,y,w,13,3,.694,2,'tile',{h:10.5}))
 }
 let pairStart;
 for(let [n,s,x,y] of westHomes){
  if(s==='A')pairStart=buildings.length;
  placeModel(westRoomName(n,s),13.4,()=>westResidence(n,s,x,y));
  if(s==='B')commonFooting(pairStart)
 }
 const yardStart=buildings.length;
 wings([[561,794],[551,810],[580,817],[584,801]],12,4,2,'dorm');
 commonFooting(yardStart);
 for(let i=0;i<5;i++)block(563+i*4,844+i*14.33,24,10,4,.19,i%2?0:1,'tile',{h:12.8});
 for(let i=0;i<4;i++)block(393-i*11.55,855+i*32,i===2?48:52,15.4,10,.79,4,'dorm',{h:32.5});
 for(let i=0;i<8;i++)block(638+i*19,978-i*11.2,13,14.4,7,-.76,i%2?1:4,'dorm',{h:21.6});
 for(let i=0;i<4;i++)block(520+i*22,386.4+i*12.8,18.2,13.6,3,.61,i%2?6:4,'tile',{h:10.3});
 gardenHomes();
 practiceGround();hillSteps();
}

// 西区。对照西区图书馆、游泳池和龙山体育场的相对位置放置。
// 龙山苑是原学生二食堂。地名来自校图，牌面的红点只表示看牌人的位置。
function longshanHall(){
 const x=674,y=633,h=10.5;
 // 两边向外鼓出，中间收窄，靠西苑一侧有阶梯状的短翼。
 const arc=(A,B,C,n)=>range(0,1,n,t=>mixPoint(mixPoint(A,B,t),mixPoint(B,C,t),t));
 const upper=arc([665,620.7],[684.2,616.1],[693.5,626.3],10);
 const lower=arc([673,643.7],[653,643.8],[652.9,632.1],14);
 const base=[...upper,[686.5,627],[689.9,641.6],[674,643.4],...lower,[659.4,631.7],[667,625.7]];
 const apron=[[677,642.1],[689.5,640.7],[691,646.1],[677.9,647.4]];
 occupied.push(apron);
 ground(677,638,32,21,()=>{
  polygon([[669,644.6],[691.4,640.4],[692,646],[672,654],[666,650]],season===3?'#e8e9e4':'#d2c2a8','#f2d9b6',.39);
  for(let j=0;j<5;j++)line([[671+j*4,644.6-j*.72],[673+j*4,652.9-j*1.7]],.22,'#aa967c');
  polygon(apron,season===3?'#e7e6e0':'#dabca1','#dacdb7',.43);
  for(let i=0;i<5;i++){
   const a=mixPoint(apron[0],apron[3],i/6),b=mixPoint(apron[1],apron[2],i/6);
   line([a,b],.81,'#927e72');line([shift(a,0,.28),shift(b,0,.28)],.46,'#fff0d7')
  }
 });
 item(x,y-6,36,30,()=>{
  const trim='#f3e1c9',roof=base.map(a=>rise(a,h));
  // 圆弧沿弦分片以保留不同朝向的日照和檐下阴影。
  for(let j=0;j<base.length;j++){
   const a=base[j],b=base[(j+1)%base.length];if(a[0]-b[0]<.025)continue;
   const front=j===12,shade=clamp(.62+(b[1]-a[1])/(a[0]-b[0])*.43);
   const stone=color('#9b8c85','#f3dbc0',shade);
   occlude(wall(a,b,h,stone));
   wall(a,b,.82,'#9e6654');
   for(let k=0;k<3;k++){
    let t=.79+3.05*k;
    if(front&&k===0){curtain(mixPoint(a,b,.18),mixPoint(a,b,.8),.15,3.65,5,'#3f5e63','#ddc8ae',1);continue}
    if(j===10||j===11||j===14||j===19||j===24)continue;
    let count=front?5:1;
    for(let f=0;f<count;f++){
     const left=mixPoint(a,b,(f+.12)/count),right=mixPoint(a,b,(f+.91)/count);
     wall(left,right,t+2.05,k===1?'#496979':'#4d6473',t+.13);
     if(quality>1.18)line([rise(left,t+.26),rise(right,t+.26)],.26,'#e0dacf');
     if(glow&&(j*3+k*2+f)%5<2)wallGlow(rise(left,t+.22),rise(right,t+.22),1.54)
    }
   }
   if(j!==12)line([rise(a,3.74),rise(b,3.74)],.61,trim);
   line([rise(a,6.95),rise(b,6.95)],.52,trim);
   line([rise(a,h-.82),rise(b,h-.82)],1,'#87655286');
   line([rise(a,h-.37),rise(b,h-.37)],.46,trim)
  }
  let P=(u,v,z=0)=>[682+u+.23*v,642.62-.12*u+.58*v-z];
  roofBox(P,0,1.6,3.64,11.7,4,.5,['#b77857','#96513b','#c3835e']);
  for(let u of [-5.4,5.4])line([P(u,3.1),P(u,3.1,3.95)],.51,'#f9e0ba');
  if(glow){halo(...P(0,1,2.8),6.9,'#ffae53');light(...P(-3,.7,3.58),5.9,.34)}
  occlude(roof);polygon(roof,season===3?'#e9eeed':'#b8c2c7','#fff2d9',.88);
  if(quality>1.14)clip(roof,()=>{
   for(let i=-23;i<27;i+=2.64)line([[660+i,601],[675+i,645]],.24,'#f3ffff83');
   line([[653.3,621.2],[695,615.6]],.52,'#e0e4df');
   line([[655,624],[695,618.5]],.27,'#84969e')
  });
  const ledge=[[673.2,643.7],[689.9,641.6],[688.5,635.1],[681.7,635.8],[682.6,639.1],[673,640.2]];
  const cap=ledge.map(a=>rise(a,h+1.4));
  for(let j=0;j<ledge.length;j++){
   let a=ledge[j],b=ledge[(j+1)%ledge.length];
   if(a[0]<b[0])wall(rise(a,h),rise(b,h),1.4,'#b39982')
  }
  polygon(cap,season===3?'#edf2ed':'#a9b8be','#ffeed7',.72);occlude(cap);
  if(quality>1.25){
   c.save();c.transform(.99,-.12,0,1,...P(0,0,4.85));
   rect(-4.95,-1.85,9.9,2.6,'#7b4936');c.font='bold 2.25px Microsoft YaHei,sans-serif';c.textAlign='center';c.fillStyle='#ffe5a8';c.fillText('龙 山 苑',0,.22);c.restore()
  }
 },644,base,()=>shadeGround(base,h))
}
// 西二的长边与西区图书馆平行。院内留出露天空间，屋面只沿四周铺设。
function westernSecond(){
 const p=project(627,535,-.744),h=9.7;
 const edge=[[-29,-19],[26,-16.2],[27,-9],[32,-9],[32,10],[35,10],[35,20],[-25,20],[-25,16],[-29,16]];
 const base=edge.map(([u,v])=>p(u,v)),roof=base.map(a=>rise(a,h));
 const well=[[-16,-10],[14,-10],[14,2],[11,2],[11,9],[-16,9]].map(([u,v])=>p(u,v,h));
 const apron=polygonAt(p,14,10,0,5,24);
 occupied.push(apron);
 ground(644,544,28,20,()=>{
  polygon(apron,season===3?'#f0ede5':'#d0bfa9');
  for(let f=21;f<26;f+=.92){line([p(-2,f),p(12,f)],.71,'#98806f');line([p(-2,f+.4),p(12,f+.4)],.4,'#fcf0d3')}
 });
 const brick=['#ebcfaf','#aaa19d','#c18163','#f6e3c8','#9babb6','#a7745c'];
 item(627,530,56,44,()=>{
  for(let j=0;j<base.length;j++){
   let a=base[j],b=base[(j+1)%base.length];if(a[0]<=b[0])continue;
   if(a[0]-b[0]<5){occlude(wall(a,b,h,'#a98e7c'));continue}
   facade(b,a,h,3,brick,j===9,true,'rib',false)
  }
  curtain(p(.8,20),p(9.3,20),.16,3.3,6,'#344c58','#ded6bb',1);
  roofBox(p,5,21.9,3.26,12.5,4.5,.6,['#d7b384','#9e8c76','#f1deb9']);
  polygon(roof,season===3?'#e2e9ed':'#9facbd','#f6ecdd',.97);occlude(roof);
  if(quality>1.3)clip(roof,()=>{
   for(let i=-28;i<36;i+=1.92)line([p(i,-20,h),p(i,22,h)],.26,'#fffbe75b');
   line([p(-25,16,h),p(34,16,h)],.43,'#e6e3d1')
  });
  polygon(well,'#626f65');
  clip(well,()=>{
   polygon(well.map(a=>rise(a,-h)),'#b3aa95');
   for(let j=0;j<well.length;j++){
    const a=well[j],b=well[(j+1)%well.length];
    if(a[0]<b[0])facade(rise(a,-h),rise(b,-h),h,3,brick,j===1,false,'rib',false)
   }
   polygon(well,'#3c464451')
  });
  line([...well,well[0]],.9,'#e8ded0');roofBox(p,-23,-6,h,4.4,3.5,1.3)
 },max(...base.map(a=>a[1])),base,()=>shadeGround(base,h))
}
function westernFourth(){
 const p=project(584,646,-1.19),h=9.35;
 // 长翼连接三段错落的支翼，外侧一段略短。
 const wingPart=(u,v,w,d,z,depth)=>{
  let [x,y]=p(u,v);
  block(x,y,w,d,3,-1.19,4,'rib',{h:z,depth})
 };
 wingPart(0,-11,44,13,h,645);
 wingPart(16,2,11,16,h+.4,646);
 wingPart(13,13,16,12,h-.54,649);
 wingPart(-1,6,10,22,h-.64,653);
 wingPart(-13,3.5,10,17,h-.7,658);
 wingPart(-3,16,29,8.6,h-1.2,663)
}
function campusClinic(){
 const p=project(1008,553,-.754),h=12.3;
 const body=polygonAt(p,43,31);
 const steps=polygonAt(p,15.3,11,0,-1,20.6);
 ground(1020,564,22,21,()=>{
  polygon(steps,season===3?'#ebebe8':'#d4bea9','#eee2ca',.53);
  for(let v=18;v<=23.2;v+=1.22){line([p(-8,v),p(6,v)],.79,'#987d70');line([p(-8,v+.35),p(6,v+.35)],.4,'#ffefd3')}
 });
 const col=['#f1f0e8','#b2b6bc','#dadbdc','#fffdf4','#c9c7bc','#697989'];
 item(1008,547,47,34,()=>{
  facade(body[0],body[3],h,3,col,true,false,'rib',false);
  facade(body[3],body[2],h,3,col,false,true,'rib',false);
  const entry=(u,v,z=0)=>p(-v,u,z);
  curtain(entry(-7,21.60),entry(3.35,21.60),.43,10.1,5,'#2e4b67','#bfced1',3);
  for(let [x,w] of [[-7.54,1.45],[9.48,12.05]])roofBox(entry,x,21.2,0,w,2.4,h,['#edf0ed','#c4c4c4','#f5f2e9']);
  roofBox(entry,-1.63,21.28,10.64,10.63,2.8,1.66);
  roofBox(entry,-1.63,21.77,3.53,11.21,2.08,.62);
  line([entry(7.34,22.49,2.97),entry(7.34,22.49,10.08)],.71,'#b64233');
  for(let u=-17;u<=9;u+=4.4)line([p(u,15.54,8.46),p(u,15.54,11.66)],.46,'#eceee5');
  civicRoof(p,0,0,43,31,h,'#c0b8ab');
  roofBox(p,-14,-8,h,6,5,1.1);roofBox(p,10,-4,h,7,5,1.31)
 },569,body,()=>shadeGround(body,h))
}
