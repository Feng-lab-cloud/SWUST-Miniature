// 青义校区实景核对。校图约束占地和朝向，照片用于立面、檐口、柱廊等可辨结构。
// 图上背向镜头的入口仅表示落地关系，未取得测绘高度。
function curtain(a,b,lo,hi,n,col='#376b7d',bars='#9cbabc',m=4){
 const t=(u,z)=>rise(mixPoint(a,b,u),z);
 const part=wall(a,b,hi,col,lo);occlude(part);
 for(let i=0;i<n;i++){
  const k=i/n,e=(i+1)/n;
  if(i%3!==1)wall(t(k,0),t(e,0),hi,i%3?'#d6fcff2c':'#15375229',lo);
  if(quality>1.25)polygon([t(k,hi-(hi-lo)*.1),t(e,hi),t(e,lo+(hi-lo)*.56),t(k,lo+(hi-lo)*.44)],'#cafdf31e');
  if(glow)for(let j=0;j<m;j++)if((i*13+j*7)%9<3)
   wallGlow(t(k+.02,lo+(hi-lo)*(j+.12)/m),t(e-.02,lo+(hi-lo)*(j+.12)/m),(hi-lo)*.74/m);
  line([t(k,lo),t(k,hi)],.32,bars)
 }
 for(let j=1;j<m;j++){let z=lerp(lo,hi,j/m);line([t(0,z),t(1,z)],.27,bars)}
 line([t(0,lo),t(1,lo),t(1,hi),t(0,hi)],.4,bars)
}
function wallGlow(a,b,h){
 if(!glow)return;
 if(glow.drawPane)glow.drawPane(a,b,h);
 else polygon([a,b,rise(b,h),rise(a,h)],'#ffcc78',null,0,glow)
}
function civicRoof(p,u,v,w,d,z,tone){
 const outer=polygonAt(p,w+1.3,d+1.3,z,u,v);
 occlude(outer);polygon(outer,'#fbefd9','#6c606473',.33);
 const inner=polygonAt(p,w-1.2,d-1.2,z,u,v);
 polygon(inner,season===3?'#e5eae8':tone);
 line(inner.slice(0,3),.65,'#34495757');
 if(quality>1.5)for(let a=u-w/2+3;a<u+w/2-1;a+=3.5)line([p(a,v-d/2+1,z),p(a,v+d/2-1,z)],.19,'#ffffe88f')
}
function eastFive(){
 const x=1361,y=1099,p=project(x,y,.741),h=31,w=100,d=21,base=polygonAt(p,w,d);
 const drive='M1351 1057 Q1395 1047 1418 1070 C1435 1087 1428 1110 1408 1127 L1383 1109 L1359 1088Z';
 paving.push(drive);occupied.push(drive);
 ground(1389,1090,66,45,()=>{
  fill(drive,season===3?'#e7e9df':'#e7d6bc');
  clip(drive,()=>{
   for(let j=-75;j<=80;j+=5)line([p(j,-62),p(j,10)],.29,'#b29a827c');
   for(let j=-60;j<10;j+=5)line([p(-70,j),p(80,j)],.3,'#fffde385')
  });
  const patio=polygonAt(p,23.28,19.71,0,57.29,-15.85);
  polygon(patio,season===3?'#eaebe6':'#d2b6a7','#f5e3d3',.44);
  for(let v=-25.13;v<-6;v+=2.49)line([p(46,v),p(68.81,v)],.18,'#99877e90');
  for(let u=46;u<69;u+=2.46)line([p(u,-25.05),p(u,-6.05)],.19,'#f0ddd281');
  let lane='M1377 1059 Q1418 1060 1425 1087 C1434 1107 1431 1118 1421 1123 Q1405 1130 1391 1129';
  line(lane,6,'#e9debf');line(lane,5.2,'#8b8986');
  oval(1415,1076,5.7,2.95,lawnColor(),.32);oval(1414,1075.7,4.5,1.9,'#71914a',.32)
 });
 // 靠水一面的低层会议厅和扇弧形裙楼
 drum(1345,1071,19.6,10.1,14.9,1,'glass');
 const f=(u,v=0,z=0)=>p(u,-28+v-.0034*(u-10)**2,z);
 const slab=(z,a=-17,b=45)=>[...range(a,b,22,u=>f(u,-9,z)),...range(b,a,22,u=>f(u,9,z))];
 const pod=slab(0);
 item(1384,1088,54,47,()=>{
  adminPod(p,f,slab);
 },1096,pod,()=>shadeGround(pod,11.2)).actualHeight=11.3;
 // 门厅上方的圆筒形玻璃转角位于两块楼体之间。
 item(x,y-h/2,76,77,()=>{
  adminMain(p);
 },max(...base.map(t=>t[1])),base,()=>shadeGround(base,h)).actualHeight=h;

 item(1411,1077,14,23,()=>{
  for(let i=0;i<3;i++){
   let a=[1413+i*1.8,1075+i*1.06],t=rise(a,i===1?14.5:13.5);
   line([a,t],.41,'#5e6869');line([shift(a,-.2,0),shift(t,-.2,0)],.18,'#eae8d2');
   polygon([t,shift(t,-3.6,-.5),shift(t,-4.7,.2),shift(t,-4.75,2.75),shift(t,-3.3,2.2),shift(t,0,2.7)],i===1?'#cf342a':'#b83230')
  }
 },1083)
}
function adminMain(p){
 const h=31,w=100,d=21;
  adminCorner(p);
  const front=(u,z=0)=>p(u,d/2,z),side=(v,z=0)=>p(w/2,v,z);
  occlude(wall(side(-d/2),side(d/2),h,'#b6887f'));
  for(let j=0;j<8;j++){
   const z=1.08+j*3.64;
   for(let [a,b] of [[-7.61,-5.61],[-1.4,1.54],[5.12,9.02]]){
    wall(side(a),side(b),z+2.23,'#38515e',z+.07);
    line([side((a+b)/2,z),side((a+b)/2,z+2.41)],.23,'#a1a7a4');
    line([side(a,z+1.59),side(b,z+1.59)],.17,'#c0b9b0');
    line([side(a,z),side(b,z)],.31,'#d9baab');
    if(glow&&(j+floor(a))%5===1)wallGlow(side(a+.09,z+.12),side(b-.09,z+.12),2.07)
   }
  }
  for(let v of [4.65,9.22]){
   line([side(v),side(v,h)],.52,'#f3c8b3');
   line([side(v+.41),side(v+.41,h)],.33,'#875f58')
  }
  let a=front(-50),b=front(50);occlude(wall(a,b,h,'#e5b9a1'));
  for(let i=0;i<8;i++){
   let z=1+i*3.65;
   for(let [lo,hi,N] of [[-46.37,7.24,16],[19.37,46.34,8]]){
    wall(front(lo),front(hi),z+2.55,'#715857',z+.06);
    for(let j=0;j<N;j++){
     let a=lerp(lo,hi,j/N),b=lerp(lo,hi,(j+1)/N);
     const t=hash(floor(i*442+j*7+hi*65));
     wall(front(a+.192),front(b-.116),z+2.27,color('#364d59','#92a6aa',t*.63),z+.19);
     if(glow&&t>.74)wallGlow(front(a+.22,z+.31),front(b-.15,z+.31),1.67);
     if(quality>1.47){
      line([front((a+b)*.5,z+.17),front((a+b)*.5,z+2.36)],.18,'#e5d8c9');
      line([front(a+.09,z+1.68),front(b,z+1.68)],.136,'#b6cbc6');
      line([front(a+.03,z+.04),front(a+.03,z+2.44)],.26,'#e3cfbf');
      if(t<.11){
       const U=front((a+b)/2,z+.16);
       wall(shift(U,-.77,0),shift(U,.77,0),.74,'#d4cbba');
       oval(...shift(U,.24,-.37),.29,.22,'#787978')
      }
     }
    }
    line([front(lo-.1,z),front(hi+.14,z)],.37,'#fce9d2');
    line([front(lo-.12,z+3.13),front(hi+.12,z+3.13)],.163,'#a07161')
   }
  }
  for(const u of [-49.6,-46.51,6.74,19.63,46.84,49.53]){
   line([front(u),front(u,h)],.58,'#f1d1bc');
   line([front(u+.44),front(u+.44,h)],.19,'#b38172')
  }
  // 主楼长立面保留窗带和竖向采光窗，入口移至短边雨棚下。
  curtain(front(7.87),front(18.87),.86,h-.16,6,'#345863','#81a7a4',8);
  for(let j of [7.65,19.08])line([front(j),front(j,h)],.9,'#f3dac8');
  civicRoof(p,0,0,w,d,h,'#a7adb1');
  roofBox(p,-35,0,h,22,17,1,['#e2bd9d','#978884','#ddc2a3']);
  roofBox(p,12,-1,h,12,17,3.1,['#ce9984','#936d60','#e4cab5']);
  // 屋面设备顺着管廊成组布置。
  for(let [u,v] of [[-11,-1],[30,-2]]){
   const cols=u<10?5:3;
   for(let i of [-2.42,2.42]){
    line([p(u-cols*1.82,v+i,h+.47),p(u+cols*1.82,v+i,h+.47)],1.34,'#7d8284');
    for(let j=0;j<cols;j++){
     const pt=u+(j-(cols-1)/2)*3.33;
     const top=p(pt,v+i,h+1.88);
     roofBox(p,pt,v+i,h,2.62,3.06,1.87,['#b2a396','#828281','#e2dfd3']);
     oval(...top,.96,.51,'#737a7c');
     if(quality>2.2)oval(...top,.37,.2,'#c6c4b9')
    }
   }
   line([p(u,v-1.47,h+.78),p(u,v+4.8,h+.78),p(12,v+4.8,h+.78)],.66,'#e2dfd0')
  }
  const q=(u,z)=>p(u,10.36,z);
  curtain(q(8,h),q(18.74,h),0,2.44,5,'#254658','#668898',1);
  for(let u of [7.3,19.17])roofBox(p,u,10.12,h-.2,1.35,2.37,3.95,['#e8c0ac','#ae8476','#e7d6c7']);
  roofBox(p,13.24,10.1,h+3.01,13.15,2.44,.99,['#e5bfa9','#9c6f65','#f9e7d4']);
  for(let s of [-1,1])roofBox(p,s*46.33,0,h,3.5,20,1.2,['#cba193','#a5796a','#efcfb7']);
  adminEntrance(p)
}
function adminPod(p,f,slab){
  const q=[...range(-17,45,15,u=>f(u,9)),f(45,-9)];
  for(let i=1;i<q.length;i++)facade(q[i-1],q[i],11.2,3,sides[1],i!==q.length-1,false,'rib');
  const end=[f(45,9),f(45,-9)];
  occlude(wall(...end,11.15,'#bc9588'));
  for(let j=0;j<=5;j++)line([rise(end[0],1.92*j+.83),rise(end[1],1.92*j+.83)],.21,'#9e726e85');
  for(let i=0;i<20;i++){
   const u=-17+i*3.08,t=(a,z=0)=>f(u+a,9,z);
   for(let k=0;k<3;k++){
    const z=.84+3.54*k;
    wall(t(.37),t(2.71),z+2.34,'#455665',z);
    line([t(1.53,z),t(1.53,z+2.4)],.27,'#e7c1ae');
    line([t(.37,z+1.64),t(2.71,z+1.64)],.2,'#e1bab6')
   }
   line([t(0),t(0,11.95)],.74,'#f1ccba')
  }
  const roof=slab(11.3);occlude(roof);polygon(roof,season===3?'#e7ebdf':'#cdb490','#fff2d9',1.2);
  for(let j=-15;j<43;j+=3.35)line([f(j,-8.5,11.4),f(j,8.5,11.4)],.27,'#eee0bc');
  for(let j of [-7,-3,33,37])roofBox(p,j,-26,11.4,3,4,1.6);
  for(let j=-17;j<45;j+=4.4)line([f(j,-8.87,11.3),f(j,-8.87,12.33)],.54,'#cbafa0')
}
