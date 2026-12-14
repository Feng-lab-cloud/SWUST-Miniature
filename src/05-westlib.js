// 西区图书馆。入口在林荫路一侧，朝向与地图镜头相反，两段台阶之间留休息平台。
const stackWells=[[-23,17,1.5,18.5],[-.5,19.5,0,20]];
const westStacks=[[-42,-19],[42,-19],[42,-5],[38,-5],[38,31],[20,31],[20,19],[-42,19]];
function stackRoof(p,h=0){return westStacks.map(([u,v])=>p(u,v,h))}
function westSteps(p){
 const snow=season===3,tread=snow?'#e7e7df':'#c2ad91';
 // 踏步在地面可通行层绘制，门前的角色可以沿原来路线走过。
 const q=(d,v,z=0)=>p(-9+v,-d,z);
 stoneFlight(q,westFlights,-8.78,8.78,'ochre');
 for(const s of [-1,1]){
  stoneCurb(q,westFlights,s*8.89,.96,'ochre',.31);
  stairMetal(q,westFlights,s*8.89,1.45,.32)
 }
 polygon(polygonAt(p,18.2,4.3,3.67,-9,-21.13),tread);
 for(let s of [-1,1]){
  let u=-9+s*12;
  for(let j=0;j<2;j++){
   let v=j?-26.81:-41.6;
   roofBox(p,u,v,0,4.63,13.56,1.29+j*1.46,['#b09273','#776453','#c3af91']);
   for(let k=-6;k<=6;k++){
    const q=p(u,v+k,2.26+j*1.46);
    oval(...q,1.86,1.24,'#52623c');
    oval(...rise(q,.49),1.76,.92,snow?'#e5ebe5':k%3?'#77954b':'#618243')
   }
  }
 }
}
function stackWindows(a,b,n,lit,k,interior=false){
 const at=(s,z=0)=>rise(mixPoint(a,b,s/n),z),h=18.6;
 const shade=interior?'#938980':lit?'#dbbc9c':'#b69b8b';
 const trim=interior?'#b8b7ac':lit?'#f4ead6':'#d6d2c8';
 occlude(wall(a,b,h,shade));wall(a,b,.97,'#7e7063');
 for(let j=0;j<5;j++){
  const z=.72+j*3.47;
  for(let i=0;i<n;i++){
   const l=i+.084,r=i+.92;
   const seed=hash(j*983+k*657+i*93);
   const base=interior?'#334854':lit?'#425969':'#364e5b';
   wall(at(l),at(r),z+2.78,'#675e5b',z+.21);
   wall(at(l),at(r),z+2.55,color(base,'#9cbbc0',seed*.38),z+.26);
   if(glow&&seed>.61)wallGlow(at(l+.038,z+.37),at(r-.038,z+.37),1.93);
   line([at(l,z+.19),at(r,z+.19)],.235,trim);
   line([at(l,z+1.97),at(r,z+1.97)],.187,'#ced7cf');
   line([at(i+.5,z+.22),at(i+.5,z+2.58)],.227,trim);
   if(quality>1.4)for(let t of [i+.286,i+.716])line([at(t,z+.24),at(t,z+1.96)],.159,'#bac8c5');
   if(quality>1.88&&seed<.154&&j>0&&!interior){
    const a=at(i+.705,z+.18);
    wall(shift(a,-.64,0),shift(a,.67,0),.77,'#d0cec2');
    oval(...shift(a,.21,-.35),.25,.24,'#7f8280')
   }
  }
  line([at(0,z+2.74),at(n,z+2.74)],.22,'#7757498f')
 }
 for(let i=0;i<=n;i++){
  const start=at(i),end=at(i,h);
  line([start,end],.81,trim);
  if(quality>1.5)line([shift(start,.29,0),shift(end,.29,0)],.17,'#96796672')
 }
 // 临街的水平蓝色铝板压边在转角处不断开。
 if(!interior){
  const a=at(0,4.07),b=at(n,4.07);
  line([a,b],.77,'#597d95');line([rise(a,.23),rise(b,.23)],.32,'#acbfc7');
  line([at(0,18.19),at(n,18.19)],.52,trim)
 }
}
function westDoor(p){
 const portal=(u,z=0)=>p(u,-19.35,z);
 curtain(portal(-17.9),portal(-.2),3.62,8.12,7,'#32494b','#a5aeac',1);
 for(let i of [-17.61,-13.46,-4.63,-.52])pier(portal(i),8.17,.84,'ivory',3.56);
 wall(portal(-13.16),portal(-4.68),8.28,'#271e28',7.3);
 dash([portal(-12.84,7.74),portal(-5.16,7.74)],.49,'#d85247',[.42,.17]);
 overhang(polygonAt(p,21.44,10.2,8.97,-9,-24.08),.95,season===3?'#e3eaeb':'#b1c2c7','#597a93','#e1e6d9');
 const sign=(u,z)=>p(u,-28.77,z);
 for(let j of [-14,-9,-4]){
  line([sign(j,9),sign(j,11.56)],.22,'#777371');
  const A=sign(j,9.15),B=sign(j-1,9.15);
  if(B[0]<=A[0])continue;
  c.save();c.translate(...A);c.transform(B[0]-A[0],B[1]-A[1],0,1,0,0);c.font='bold 3.31px KaiTi,STKaiti,serif';c.fillStyle='#b12c23';c.textAlign='center';c.fillText(j===-4?'图':j===-9?'书':'馆',0,0);c.restore()
 }
}
function westLibrary(){
 const x=645.8,y=583,p=project(x,y,-.721),h=18.6;
 const base=stackRoof(p),apron=[p(-20,-44),p(2,-44),p(2,-18),p(-20,-18)];
 occupied.push(apron);
 ground(615,573,39,28,()=>{
  polygon(apron,season===3?'#eae9e0':'#cfbfab','#ebdec7',.65);
  westSteps(p)
 });
 item(x,y-8,65,62,()=>{
  westDoor(p);
  for(let k of [1,2,3,4,5,6,7]){
   const a=base[k],b=base[(k+1)%8];if(a[0]<=b[0])continue;
   const n=k===6?12:k===7?7:k===3?6:k===2?1:k===5?2:4;
   stackWindows(a,b,n,k===7||k===5,k)
  }
  westLid(p,h);
 },max(...base.map(a=>a[1])),base,()=>shadeGround(base,h)).actualHeight=h
}
function westLid(p,h){
  // 双天井和屋面使用同一组孔洞。日景、灯光和遮挡图全部限制在各自的井口之内。
  const deck=stackRoof(p,h),top=path(deck);top.closePath();
  const openings=stackWells.map(([u,w,v,d])=>polygonAt(p,w,d,h,u,v));
  for(let hole of openings){
   const rim=path(hole);rim.closePath();top.addPath(rim)
  }
  fill(top,season===3?'#e3e8e7':'#a6b3bc');occlude(top);
  if(quality>1.06)clip(top,()=>{
   for(let u=-40;u<43;u+=2.74)line([p(u,-19,h),p(u,32,h)],.189,'#f2efdf7a');
   for(let v of [-14.64,14.92])line([p(-41.8,v,h),p(39,v,h)],.3,'#8b9499');
   for(const hole of openings){
    const pts=hole.map(a=>shift(a,1.46,.59));
    line([...pts,pts[0]],1.57,'#52606d30')
   }
  });
  line([...deck,deck[0]],.84,'#eee6cf');
  for(let [i,hole] of openings.entries()){
   const layers=[c,mask,glow].filter(Boolean);
   for(const ctx of layers){ctx.save();ctx.clip(path(hole),'evenodd')}
   try{
    const edge=hole.map(a=>rise(a,-h));
    polygon(edge,'#6e7969');
    for(let k=0;k<4;k++){const a=edge[k],b=edge[(k+1)%4];if(a[0]<b[0])stackWindows(a,b,i?5:4,k%2===1,k+4*i,true)}
    polygon(hole,'#14273252')
   }finally{for(let ctx of layers)ctx.restore()}
   line([...hole,hole[0]],1.32,'#fdf2dc');
   if(quality>1.61)for(let k=0;k<4;k++)latticeRail(hole[k],hole[(k+1)%4],.82,9)
  }
  // 短翼屋面与书库略有高差，雨水管沿两侧挑檐落下。
  roofBox(p,28.6,10,h,18.8,40.9,.72,['#cdbea8','#8e8b8a','#fbf3db']);
  const cover=polygonAt(p,17,39,h+.8,28.6,10);
  polygon(cover,season===3?'#e8eeee':'#afbac0');
  for(let v=-8;v<29;v+=3.64)line([p(20.58,v,h+.87),p(36.86,v,h+.87)],.26,'#e8e9e1');
  roofBox(p,29.6,-5,h+.7,19.9,6,1.95,['#dbc9ba','#7d7c83','#f4eae0']);
  polygon(polygonAt(p,18.2,4.8,h+2.7,29.6,-5),'#a4aaaf');
  for(let u of [25.11,28.26,31.45]){
   roofBox(p,u,4.77,h+.87,2.63,3.17,1.39);
   oval(...p(u,4.77,h+2.31),.76,.36,'#626c73')
  }
  for(let j of [-36,16])line([p(j,19.3),p(j,19.3,h)],.43,'#d2c9b8')
}
