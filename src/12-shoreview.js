// 九洲湖近看。岸线跟着建筑轴线转动，倒影只落在水面上。
// 局部水湾以各楼临湖端为参照，沿湖长度和弧度用于构图，不能量取实地距离。
function studyCove(ctx,p,bounds,A,view){
 const {tx,ty,k,cosine,w,h,dpi,moving}=view;
 const a=bounds[1]-8,depth=.42;
 const pt=(u,v,z=0)=>{
  const [x,y]=p(u,v,z);
  return [tx+k*x,ty+k*cosine*y]
 };
 const at=(t,z=-depth)=>{
  const v=69*sin(t);
  return pt(a+14.53+39*(1-cos(t))+(cos(t)>0?coveArc(v):0),v,z)
 };
 const edge=range(-PI,PI,252,t=>at(t)),bank=path(edge);
 bank.closePath();
 const y0=max(0,min(...edge.map(q=>q[1]))),y1=min(h,max(...edge.map(q=>q[1])));
 if(y0>=y1||edge.every(q=>q[0]<0)||edge.every(q=>q[0]>w))return;
 const {night,beam,water,rim,top}=A;
 const tint=ctx.createLinearGradient(0,y0,0,y1);
 tint.addColorStop(0,color(water,rim,night?.14:.24));
 tint.addColorStop(.39,water);tint.addColorStop(1,color(water,top,.36));

 // 临湖的短墙和长侧墙各有一条透视基线。在两面墙相交的转角分开取样，
 // 倒影中的窗格与同一帧的灯色、树影和檐口对齐。降低水纹采样率以便拖动。
 const res=min(dpi,moving?.46:.87),sw=max(1,round(w*res)),sh=max(1,round(h*res));
 const mirror=studioBuffer('cove',sw,sh);
 mirror.save();mirror.scale(sw/w,sh/h);
 const dr=lakeDepth,foot=pt(a+1.7,dr,-depth),side=pt(-a,dr,-depth),end=pt(a+1.7,-dr,-depth);
 function reflect(left,right,point){
  const span=point[0]-foot[0];
  if(right<=left||abs(span)<.01)return;
  const m=clamp((point[1]-foot[1])/span,-3,3);
  mirror.save();mirror.beginPath();mirror.rect(left,0,right-left,h);mirror.clip();
  mirror.transform(1,2*m,0,-1,0,2*(foot[1]-m*foot[0]));
  mirror.drawImage(ctx.canvas,0,0,w,h);
  mirror.restore()
 }
 const seam=clamp(foot[0],0,w);
 const left=clamp(side[0],0,seam);
 reflect(0,left,end);reflect(left,seam,side);reflect(seam,w,end);
 mirror.restore();

 ctx.save();ctx.clip(bank);
 rect(0,y0,w,y1-y0,tint,ctx);
 const tilt=clamp((p.slope-.06)/.76);
 ctx.globalAlpha=(night?.72:beam?.63:.49)*(1-tilt*.64);
 const sy=sh/h,step=moving?3:1;
 for(let j=floor(y0*sy);j<y1*sy;j+=step){
  const hh=min(step,sh-j),shift=(sin(j*.582)+hash(j+19)*2-1)*(.73+2.58*(j/sy-y0)/(y1-y0));
  ctx.drawImage(mirror.canvas,0,j,sw,hh,shift,j/sy,w,hh/sy+.19)
 }
 const glint=night?'#8dbccf':beam?'#ffe3ae':'#eefadf';
 for(let i=0;i<min(1240,w*(y1-y0)/202);i++){
  const x=hash(i*31+65)*w,y=lerp(y0,y1,hash(i*115+64));
  ctx.globalAlpha=.08+.27*hash(i*89+42);
  rect(x,y,(.0025+.015*hash(i*117+59))*w,.42+.78*hash(i*726),i%5===0?water:glint,ctx)
 }
 if(beam||night){
  ctx.globalCompositeOperation='screen';
  for(let j=0;j<97;j++){
   const r=hash(924*j+674),x=A.x+(hash(903*j+44)-.5)*w*(.052+.095*r);
   ctx.globalAlpha=(.17+.64*hash(918*j+26))*(night?.42:1);
   rect(x,lerp(y0,y1,r),(.004+.017*hash(j+52))*w,.96,night?'#a9bfe0':'#ffe392',ctx)
  }
 }
 ctx.restore();
 const bankTop=range(-PI,PI,252,t=>at(t,.024)),width=clamp(k*.32,.72,4.9);
 line(edge,width*1.64,night?'#23354e':'#657871',ctx);
 line(bankTop,width*1.26,night?'#708da6':'#fff0cf',ctx);
 if(A.light>.12){
  ctx.save();ctx.clip(bank);ctx.globalCompositeOperation='screen';
  for(let i=-9;i<=9;i++){
   const t=i*.092,[x,y]=at(t,-depth-.09),r=clamp(k*.77,1.2,13);
   ctx.globalAlpha=A.light*.52;
   halo(x,y,r*1.58,'#ffb04c',ctx,.78);
   ctx.globalAlpha=A.light*.92;
   oval(x,y,r*.39,r*.14,'#ffdda4',0,ctx)
  }
  ctx.restore()
 }
}

// 临湖一侧有浅弧平台和两翼的步道，透过树间可以看到湖水。
function coveArc(v){return abs(v)<13?3.96*cos(v*PI/26)**2:0}
function coveEdge(a,v){
 return a+14.53+39*(1-sqrt(max(0,1-(v/69)**2)))+coveArc(v)
}
function shorePaving(p,bounds){
 const a=bounds[1]-8,winter=season===3;
 const q=(v,d=0,z=0)=>p(coveEdge(a,v)-d,v,z);
 const arc=(d,z=0,extent=48)=>range(-extent,extent,72,v=>q(v,d,z));
 const quay=[...arc(-.83),...range(48,-48,72,v=>p(a+4.7+.0026*v*v,v))];
 polygon(quay,winter?'#e3eae7':'#c9c5bc','#d8d3bf',.36);
 clip(quay,()=>{
  for(let v=-45;v<=45;v+=2.46)line([p(a-1,v),q(v,-1.2)],.123,'#726a6262');
  for(let u=a+.9;u<a+30;u+=2.66)line([p(u,-48),p(u,48)],.117,'#ffffea8c');
  line(arc(1.16),.41,winter?'#d2dfe0':'#978e7e');
  line(arc(1.6),.32,'#fff6e7');
  for(let d=0;d<3;d++){
   const rim=range(-11.45,11.45,48,v=>p(a+8.96+d*.61-3.32*(v/11.45)**2,v));
   line(rim,.39,'#726c66');line(rim.map(t=>rise(t,.14)),.29,'#fff6e6')
  }
 });
 // 前沿的矮栏杆和花池只布在两边，楼前留出视线。
 for(const s of [-1,1]){
  const edge=z=>range(9.7,43,43,v=>q(s*v,.48,z));
  for(let v=9.7;v<43;v+=2.77){
   line([q(s*v,.48),q(s*v,.48,.94)],.123,'#756e65');
   line([q(s*v,.5,.08),q(s*v,.5,.9)],.067,'#f2ede0')
  }
  for(const z of [.34,.93])line(edge(z),z>.6?.16:.088,z>.6?'#f9f3e0':'#857f75')
 }
}
function shoreGarden(p,bounds,type,A){
 const lake=type==='lake',a=bounds[1]-8,winter=season===3,plants=[];
 const plant=(u,v,h,kind,i,pit=false)=>plants.push({x:p(u,v)[0],y:p(u,v)[1],h,kind,i,pit});
 for(const s of [-1,1]){
  const d=s*(lake?18.9:16.52),u=lake?-a*.048:0;
  const w=lake?a*1.57:17.9,r=lake?7.8:5.5;
  const beds=polygonAt(p,w,r,0,u,d);
  polygon(beds,winter?'#e8eae3':season===2?'#bcb568':'#9fb461','#f2e7d0',.46);
  for(let j=0;j<(lake?7:4);j++){
   const t=hash(j*937+317*s+106),z=hash(j*233+s*177);
   const x=u+w*((j+.54)/(lake?7:4)-.5);
   plant(x,d+(z-.5)*r*.48,(lake?3.9:2.61)*(1+.52*t),j%4===3?0:2,(j+s+9)%10)
  }
  if(lake){
   for(let i=0;i<5;i++){
    const v=s*(12.58+i*7.78),h=(i===0?3.91:4.83)+.95*hash(i*93141+s);
    plant(coveEdge(a,v)-2.78,v,h,i===1?0:2,5+i,true)
   }
  }else{
   plant(16,12.71*s,2.27,0,s+6,true);
   plant(8,15.4*s,3.12,1,s+4);
   plant(-16,7.42*s,4.72,2,s+8)
  }
 }
 c.save();c.imageSmoothingEnabled=false;
 for(const {x,y,h,kind,i,pit} of plants.sort((a,b)=>a.y-b.y)){
  if(pit){
   oval(x,y,1.41,1.41*p.slope,'#ebe3d1');
   oval(x,y,1.07,1.07*p.slope,winter?'#d4dfdf':'#767f50')
  }
  const dx=h*A.dx*.72,dy=h*p.slope*A.dy*.72;
  oval(x+dx*.46,y+dy*.46,h*(.38+.21*abs(A.dx)),h*(.021+.277*p.slope),'#34493740',atan2(dy,abs(dx)<.02?.02:dx));
  oval(x,y,h*.223,h*(.023+p.slope*.13),'#273f3241');
  const r=h*(.71+.29*p.slope);
  c.drawImage(studyFoliage(kind,i),x-r*.488,y-h*.96,r,h)
 }
 c.restore()
}

// 将各段楼体的轮廓与日照投影合并，转角按原轮廓收边，交接处只叠一层阴影。
function shoreShade(p,bounds,type,A,which){
 const a=bounds[1]-8,all=[];
 const add=(base,h)=>{
  // 底面与顶面投影的凸包适用于各段单独的凸多边形。
  const pts=base.concat(base.map(t=>shift(t,h*A.dx,h*A.dy*p.slope)));
  pts.sort((l,r)=>l[0]-r[0]||l[1]-r[1]);
  const chain=q=>{
   const v=[];
   for(const b of q){
    while(v.length>=2){
     const m=v[v.length-2],n=v[v.length-1];
     if((n[0]-m[0])*(b[1]-m[1])>(n[1]-m[1])*(b[0]-m[0]))break;
     v.pop()
    }
    v.push(b)
   }
   v.pop();return v
  };
  const hull=chain(pts).concat(chain(pts.reverse()));
  all.push({base,hull})
 };
 if(type==='lake'){
  add(polygonAt(p,2*a,2*lakeDepth),lakeRoofHeight);
  add(range(0,TAU,22,t=>p(-a-5.9+6.47*cos(t),6.47*sin(t))),20.86);
  for(const s of [-1,1])add(localPoly(p,lakeWingPlan(a,s)),11.8)
 }else{
  const {outline,back,porch,entry}=shoreParts(which-annexStart);
  for(const [coords,h] of [[outline,annexHeight],[back,annexHeight-.38],[porch,4.42],[entry,4.66]])add(localPoly(p,coords),h)
 }
 const shade=new Path2D();
 c.save();c.globalAlpha=(A.night?.47:1)*(.41+clamp((p.slope-.06)*2.6)*.52);
 for(const {base,hull} of all){
  line([...base,base[0]],max(.43,p.slope*2.02),'#303f4240');
  const rim=path(hull);rim.closePath();shade.addPath(rim)
 }
 c.fillStyle='#30414d41';c.fill(shade);
 line(shade,.65,'#384d540e');
 c.restore()
}
