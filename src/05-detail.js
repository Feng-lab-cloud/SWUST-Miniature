// 依据教学设施相册和东八门前全景建立局部投影。
// 屋檐、悬挑板和门廊按各自的净空绘制，地面通行仍取主体的楼基。
const eightHeight=19.2;
const eightPillars=[.397,.426,.451,.499,.524,.551];
function eightPlan(t,f,z=0){
 const outer=cubic([299,658],[77,321],[635,216],[868,281],t);
 const inner=cubic([363,626],[185,383],[617,270],[855,326],t);
 const [x,y]=mixPoint(outer,inner,f);
 return [1018.75+x*.25,741+y*.25-z]
}
function roofEye(z=0){
 const [x,y]=eightPlan(.475,.512,z);
 return [x,y,6.57,3.69,-.354]
}
// 悬挑楼板只在朝向观察者的边缘形成竖向收边。平面顶板可带有真实孔洞。
function overhang(poly,h,lit,shade,trim,voidShape){
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];if(a[0]<=b[0]+.0001)continue;
  const face=wall(a,b,0,a[1]<b[1]?shade:color(shade,trim,.26),-h);
  occlude(face);if(quality>2)line([rise(a,-h),rise(b,-h)],.17,'#493f422f')
 }
 const top=path(poly);top.closePath();
 if(voidShape)top.addPath(voidShape);
 fill(top,lit);occlude(top);
 line([...poly,poly[0]],.36,trim);
 return top
}
function pier(a,h,d=1.12,style='ivory',lo=0){
 const [x,y]=a,silver=style==='metal',p=[x,y-lo],q=[x,y-h];
 if(mask){
  line([p,q],d,'#74821e',mask)
 }
 const dark=silver?'#535663':'#8d8373';
 line([p,q],d,dark);
 line([shift(p,-d*.127,0),shift(q,-d*.127,0)],d*.67,silver?'#b5b8c1':'#e1d5bf');
 if(quality>1.7){
  line([shift(p,-d*.29,0),shift(q,-d*.29,0)],d*.21,silver?'#ecebea':'#fff6de');
  if(silver)for(let z=lo+3.6;z<h-.43;z+=2.16)line([[x-d*.42,y-z],[x+d*.42,y-z]],.105,'#4c4e63a1')
 }
 if(silver){
  line([p,rise(p,2.7)],d*1.05,'#473f43');line([shift(p,-d*.23,0),shift(p,-d*.23,-2.74)],d*.245,'#867374')
 }
}
function latticeRail(a,b,d,posts){
 const L=rise(a,d),R=rise(b,d);
 line([a,b],.32,'#777270');
 line([L,R],.23,'#ece8da');
 if(quality>1.35){
  line([rise(a,d*.49),rise(b,d*.49)],.145,'#cbceca');
  for(let j=0;j<=posts;j++){const p=mixPoint(a,b,j/posts);line([p,rise(p,d)],.185,'#e4decf')}
 }
}
// 东八放射形教学翼。借用原有楼基，用白色柱梁网围住砖色窗下墙和外楼梯。
function eightWing(xa,ya,xb,yb,depth,index){
 const dx=xb-xa,dy=(yb-ya)/.578,w=hypot(dx,dy),r=atan2(dy,dx);
 const x=(xa+xb)/2,y=(ya+yb)/2,p=project(x,y,r),b=w*.5,d=depth*.5;
 const h=22.8,grid=polygonAt(p,w,depth),front=max(...grid.map(a=>a[1])),high=h+2.82;
 const floors=5;
 const finish=(a,m,long,lit)=>{
  const t=(u,z=0)=>rise(mixPoint(a,m,u),z),n=long?max(4,round(w/5.37)):3;
  occlude(wall(a,m,h,lit?'#eedbc1':'#b1abb1'));
  for(let j=0;j<floors;j++){
   const z=.56+j*4.39;
   wall(a,m,z+3.83,lit?'#7a7572':'#555764',z+.04);
   for(let k=0;k<n;k++){
    const l=(k+.096)/n,v=(k+.914)/n;
    wall(t(l),t(v),z+1.26,j&&long?(lit?'#de936f':'#b3745c'):(lit?'#d3c3ac':'#a99c95'),z);
    const tint=hash(index*346+j*85+k*37),g=lit?'#53747c':'#394f63';
    wall(t(l),t(v),z+3.68,color(g,'#a9ccd1',.24*tint),z+1.33);
    if(quality>1.48){
     line([t((l+v)/2,z+1.33),t((l+v)/2,z+3.68)],.22,'#dfe1cf');
     line([t(l,z+3.11),t(v,z+3.11)],.15,'#bcc3bd');
     if(k%2===0)wall(t(l),t(l+.24/n),z+3.32,'#cdf1e93c',z+1.66)
    }
    if(glow&&tint>.64)wallGlow(t(l,z+1.54),t(v,z+1.54),1.87)
   }
   line([t(0,z+3.94),t(1,z+3.94)],.66,lit?'#faf4e1':'#d3d3d4');
   if(quality>1.35&&long)latticeRail(t(0,z+.06),t(1,z+.06),1.01,n*2)
  }
  for(let k=0;k<=n;k++){
   let u=k/n;
   line([t(u),t(u,h)],.78,lit?'#fff8e9':'#cdd0d2');
   if(quality>1.81)line([shift(t(u),.37,0),shift(t(u,h),.37,0)],.2,'#524c5259')
  }
  if(!long){
   for(let j=0;j<5;j++){
    let u=j%2?.89:.11,v=1-u,z=.3+j*4.39;
    line([t(u,z),t(v,z+3.82)],.72,'#d2c6b9');
    if(quality>1.8)latticeRail(t(u,z+.25),t(v,z+4.07),1.02,6);
    line([t(v<.5?.03:.67,z+4.21),t(v<.5?.33:.98,z+4.21)],.59,'#fff5de')
   }
  }
 };
 item(x,y-9,w+depth,48,()=>{
  for(let k=0;k<4;k++){
   const a=grid[k],m=grid[(k+1)%4];
   if(a[0]>m[0]+.0001)finish(m,a,k%2===0,a[1]-m[1]>0)
  }
  const roof=polygonAt(p,w+.9,depth+.95,h);
  overhang(roof,.62,season===3?'#e4eaed':'#b2aba2','#957f78','#efe9dd');
  const lightBand=polygonAt(p,w*.64,depth*.26,h+.17,0,0);
  polygon(lightBand,'#698287','#ddd8c5',.42);
  if(quality>1.05)for(let k=0;k<11;k++){
   const u=w*(-.32+k*.064);
   line([p(u,-d*.27,h+.18),p(u,d*.27,h+.18)],.24,'#c6d7d1')
  }
  roofBox(p,-b*.78,.04,h,3.8,4.5,.9,['#85838b','#646675','#d2cbc0'])
 },front,grid,()=>shadeGround(grid,h)).actualHeight=h;
 item(x,y-h,w+depth,44,()=>{
  const n=max(5,round(w/5.35));
  for(let k=0;k<=n;k++){
   const u=lerp(-b,b,k/n);
   for(let v of [-d,d]){
    const start=(v>0||k===n)?0:h,base=p(u,v,start),top=p(u,v,high);
    if(start===0&&v>0)line([shift(base,.28,0),shift(top,.28,0)],1.01,'#474d5a6e');
    line([base,top],.83,'#f7f0df')
   }
   line([p(u,-d,high),p(u,d,high)],.85,'#fff7e9');
   line([p(u,-d,h+.23),p(u,d,h+.23)],.64,'#5953585c')
  }
  for(let v of [-d,d,0])line([p(-b,v,high),p(b,v,high)],v===0?.46:.91,'#fdf7e7')
 },front+.1)
}
function eightLanding(side,plan=eightPlan){
 const tt=side<0?.395:.553, dt=.0205*side;
 const anchor=(u,v,z)=>plan(tt+u*dt,v,z);
 for(let j=0;j<3;j++){
  const z=.18+j*6.1;
  for(let dir=0;dir<2;dir++){
   const u=dir?.14:.55,a=dir?.79:.14,b=.93-a,high=z+dir*3.05;
   const q=[anchor(u,a,high),anchor(u+.33,a,high),anchor(u+.33,b,high+3.05),anchor(u,b,high+3.05)];
   polygon(q,'#9f9489');
   for(let k=0;k<8;k++){
    const f=k/8;
    line([mixPoint(q[0],q[3],f),mixPoint(q[1],q[2],f)],.18,'#f4e5d3')
   }
   latticeRail(q[0],q[3],.99,6);
   const end=anchor(.05,b,high+3.05),rear=anchor(.98,b,high+3.05);
   line([end,rear],.54,'#dcd6ca');latticeRail(end,rear,1,4)
  }
 }
}
function eightColonnade(plan=eightPlan,eye=roofEye,trim=false){
 const from=trim?.233:0,to=trim?.720625:1;
 const h=eightHeight;
 const roof=(t,f)=>plan(t,f,h);
 const q=(t,z=0)=>plan(t,1,z);
 const roofLine=(l,r,f,z=0,n=46)=>range(l,r,n,k=>plan(k,f,h+z));
 const surface=(l,r,a,b,z=0)=>[...roofLine(l,r,a,z),...roofLine(r,l,b,z)];
 // 踏步先于立柱，最上一级位于圆厅与广场之间。
 if(trim){eightApron(plan,true);eightInside(plan)}
 for(const t of eightPillars)pier(plan(t,.068),h-.5,1.13,'metal');
 for(const [l,u,N] of (trim?[[from,.395,6],[.553,to,6]]:[[.098,.395,11],[.553,1,16]])){
  for(let k=0;k<N;k++){
   const left=lerp(l,u,k/N),right=lerp(l,u,(k+1)/N),f=(i,z=0)=>q(lerp(left,right,i),z);
   const a=q(left),b=q(right);
   if(b[0]-a[0]<.1)continue;
   occlude(wall(a,b,h,'#434957'));
   const stair=left===.553||right>=.395-1e-6&&left<.395;
   const inset=stair?'#514d52':'#38505c';
   for(let j=0;j<3;j++){
    const z=.38+j*5.93,upper=z+4.98;
    wall(f(.04),f(.96),upper,inset,z);
    if(!stair){
     for(let i=0;i<3;i++){
      const t=(i+.12)/3,v=(i+.9)/3,lamp=hash(j*317+k*14+i+10);
      wall(f(t),f(v),upper-.26,color('#304d5b','#8ba8aa',lamp*.57),z+.02);
      if(glow&&lamp>.54)wallGlow(f(t,z+.49),f(v,z+.49),3.98);
      line([f(t,z),f(t,upper)],.2,'#ccd1c8');
      if(quality>2.37)wall(f(t),f(v),upper-.68,'#c7eef222',upper-1.55)
     }
     line([f(0,upper-1.6),f(1,upper-1.6)],.23,'#bec9c6')
    }
    wall(a,b,upper+.82,'#aca69e',upper);
    line([f(0,upper+.76),f(1,upper+.76)],.28,'#edeee7');
    if(!stair&&j>0){
     let count=quality>1.6?6:3;
     for(let m=0;m<count;m++){
      const z0=z+.45+m*(4.53/count);
      line([f(.05,z0-.13),f(.95,z0-.13)],.53,'#34344264');
      line([f(.05,z0),f(.95,z0)],.34,m%3===1?'#d8b484':'#bb9e78')
     }
    }
   }
   if(stair){
    for(let j=0;j<3;j++){
     let z=1.15+j*5.87,t=j%2?.12:.91;
     line([f(t,z),f(1-t,z+4.55)],.63,'#b8b1ac');
     latticeRail(f(t,z),f(1-t,z+4.55),.93,5);
     latticeRail(f(.01,z),f(.99,z),.87,6)
    }
   }
   for(let v of k===N-1?[0,1]:[0]){
    const a=f(v);
    line([a,rise(a,h)],1.15,'#807b78');
    line([shift(a,-.21,0),shift(a,-.21,-h)],.69,'#eae6dd')
   }
  }
 }
 for(let side of [-1,1])eightLanding(side,plan);
 for(const t of eightPillars)pier(plan(t,.963),h-.45,1.31,'metal');
 // 朝外的端面按曲线切向投影，给顶板留出薄薄的卷边。
 if(trim)for(let t of [from,to]){
  const a=plan(t,0),b=plan(t,1);
  if(t===from?a[0]<b[0]:b[0]<a[0])continue;
  wall(a,b,h,'#9e9d99');
  for(let z of [5.92,11.84,17.76])line([rise(a,z),rise(b,z)],.73,'#c4bbaa')
 }
 const surface0=surface(from,to,-.014,1.014);
 const [cx,cy,rx,ry,angle]=eye(h),hole=new Path2D();
 hole.ellipse(cx,cy,rx,ry,angle,0,TAU);
 const top=overhang(surface0,1.02,season===3?'#edf1f1':'#c1c4c1','#77757b','#f1ebde',hole);
 c.save();c.clip(top,'evenodd');
 for(let j=1;j<78;j++){
  let u=j/78;if(u<from||u>to)continue;line([roof(u,0),roof(u,1)],.18,'#71737d57')
 }
 for(let k=1;k<=6;k++)line(roofLine(from,to,k/7),.17,'#fcf9ec92');
 for(let [l,r] of [[max(from+.003,.008),.365],[.581,min(to-.001,.999)]]){
  polygon(surface(l,r,.58,.895),'#737d82');
  polygon(surface(l,r,.62,.86),season===3?'#a2b1b9':'#84999e');
  for(let t=l;t<r-.012;t+=.026){
   line([roof(t,.535),roof(t,.99)],.63,'#424853af');
   line([plan(t,.55,h+.28),plan(t,1.015,h+.28)],.64,'#d9dcda')
  }
 }
 c.restore();
 c.save();c.clip(hole);
 const ring=(u,h0=0)=>[cx+rx*cos(u)*cos(angle)-ry*sin(u)*sin(angle),cy+rx*cos(u)*sin(angle)+ry*sin(u)*cos(angle)+h0];
 polygon([...range(0,-PI,30,t=>ring(t)),...range(-PI,0,30,t=>ring(t,1.04))],'#7b7777');
 for(let j=0;j<18;j++)line([ring(-j*PI/18),ring(-j*PI/18,1.04)],.16,'#d6cfbd');
 c.restore();line(hole,.55,season===3?'#fffffb':'#f4f0e6');
 line(roofLine(max(from,.06),to,1.012,.02),.38,'#f6f2ec');
 if(glow)for(let j=0;j<5;j++){
  const pt=plan(.41+j*.031,.98,h-1.48);
  light(...pt,.62,.27,'#fff1bf');halo(...pt,1.7,'#f9d486')
 }
}
