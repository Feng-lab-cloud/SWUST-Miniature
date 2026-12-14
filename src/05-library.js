// 从九洲湖看逸夫馆，顶上的圆盘架设在比书库小一圈的两层环廊上。
// 同一投影用于楼顶、日照和选楼。入口以前面台阶为界，悬挑不占用散步的路。
const yifuLidHeight=36.2;
function yifuRadial(a,z=0,r=1){return [1613+r*22.9*cos(a),991.9+r*13.24*sin(a)-z]}
function yifuLid(z=0){return range(0,TAU,60,t=>yifuRadial(t,z))}
function yifuRotunda(camera){
 const [cx,cy]=camera?camera(-3.08,-2.16):[1613,991.9],tilt=camera?.slope??.578;
 const p=camera?(a,z=0,r=1)=>[cx+r*22.9*cos(a),cy+r*22.9*tilt*sin(a)-z]:yifuRadial;
 const cap=yifuLidHeight,fine=quality>1.55;
 const arc=(z,r=1,a=0,b=PI,n=48)=>range(a,b,n,t=>p(t,z,r));
 const rim=(z0,z1,r,f)=>{
  const q=[...arc(z0,r),...arc(z1,r,PI,0)];
  polygon(q,f);occlude(q)
 };
 const ring=(z,r,w,col,ctx=c)=>line(arc(z,r),w,col,ctx);
 // 光线穿过两层环廊，在书库屋面留下一圈灰蓝暗部。
 oval(cx+1,cy-21.4,23.75,23.75*tilt,'#2a354338');
 oval(cx,cy-21.9,22.25,22.25*tilt,'#1c283b64');
 for(const [z,h,r,outer] of [[21.3,5.3,.778,.88],[26.6,7.41,.676,.845]]){
  rim(z,z+h,r,'#314450');
  for(let k=0;k<22;k++){
   const a=PI*k/22,b=PI*(k+1)/22;
   const shade=color('#1c3740','#679093',.21+.49*(1+cos(a*3.4))*.5);
   wall(p(a,z,r),p(b,z,r),h-.45,shade,.42);
   if(glow&&hash(k*563+floor(z*65))>.43)wallGlow(p(a+.017,z+.67,r),p(b-.01,z+.67,r),h*.62);
   line([p(a,z,r),p(a,z+h,r)],.29,'#82a1a1')
  }
  ring(z+1.12,r,.24,'#d1e3d9');ring(z+h-.61,r,.94,'#283642');
  // 每一层都有外挑的钢筋混凝土楼板和纤细金属栏杆。
  const ledge=[...arc(z,outer),...arc(z,r,PI,0)];
  polygon(ledge,'#acb6ae');occlude(ledge);
  rim(z-.71,z,outer,'#c4bcb0');ring(z,outer,.44,'#fff3d7');
  ring(z+1.25,outer,.25,'#f9f7e8');ring(z+.72,outer,.18,'#e0e4dc');
  for(let i=0;i<=32;i++){
   const a=i*PI/32,base=p(a,z,outer);
   if(fine)line([base,rise(base,1.27)],.152,'#b9bebb');
   if(i%5===1)pier(p(a,0,outer-.033),z+h,1.27,'ivory',z)
  }
 }
 // 暖色网架和暗色檐底在平视照片中同样清晰，给弧形屋盖留出透空层。
 const lattice=(a,z,r=.88)=>p(a,z,r);
 rim(29.91,34.92,.87,'#544c3f');
 ring(29.93,.87,.37,'#d2a857');
 for(let j=0;j<26;j++){
  const a=PI*j/26,b=PI*(j+1)/26;
  const A=lattice(a,29.95),B=lattice(b,29.95),C=lattice((a+b)/2,33.74,.927);
  line([A,C,B],.245,'#e7bc69');
  if(fine)line([lattice(a,32.3,.908),lattice(b,32.3,.908)],.15,'#c3a67d');
  if(glow&&j%2===0)line([A,C,B],.248,'#ffd791',glow)
 }
 for(let i=1;i<=6;i++)pier(p((i-.5)*PI/6,0,.89),34.14,1.39,'ivory',26.5);
 rim(33.11,33.92,.99,'#575657');
 rim(33.77,cap,1,'#b6baba');
 if(fine)for(let i=0;i<50;i++){
  const a=PI*i/50;
  line([p(a,33.83),p(a,cap)],.135,'#707a83');
  if(i%8===5)oval(...p(a,34.99),.214,.21,'#384c56')
 }
 ring(33.87,1,.29,'#f5ecd7');ring(cap-.44,1,.315,'#9daaad');
 const top=camera?arc(cap,1,0,TAU,60):yifuLid(cap),snow=season===3;
 polygon(top,snow?'#eef3f0':'#d5d8d2','#fff9e9',.58);occlude(top);
 polygon(arc(cap+.08,.945,0,TAU,80),snow?'#e6ecec':'#bfc5c3','#8c9a9b',.33);
 for(let j=0;j<48;j++){
  const a=TAU*j/48;
  line([p(a,cap+.1,.37),p(a,cap+.1,.94)],j%3?.152:.26,j%3?'#54657057':'#fffcedbb')
 }
 line(arc(cap+.15,.742,0,TAU,72),.205,'#8e9b9d');
 // 采光顶的高差较小，保留压条、外圈挡水和两道玻璃分格。
 const glass=(u,v)=>[cx+u,cy+tilt*v-cap-.48-1.83*sqrt(max(0,1-(u*u+v*v)/61))];
 const dome=range(0,TAU,64,a=>glass(7.8*cos(a),7.8*sin(a)));
 rim(cap+.13,cap+.56,.375,'#586c71');
 polygon(dome,'#53898b','#e5e9e1',.64);occlude(dome);
 for(let j=0;j<18;j++){
  const a=TAU*j/18,b=TAU*(j+1)/18;
  const rib=t=>range(0,7.77,9,d=>glass(d*cos(t),d*sin(t)));
  polygon([...rib(a),...rib(b).reverse()],color('#497e88','#c1e0d8',.25+.32*(1-sin(a+.62))));
  line(rib(a),.163,'#e9f1ea')
 }
 for(let r of [2.65,5.25,7.78])line(range(0,TAU,48,t=>glass(r*cos(t),r*sin(t))),.23,'#e3f0e4');
 oval(...glass(0,0),.95,.57,'#9cb9bd');
 if(glow){
  halo(cx,cy-38.4,glow.drawPane?5.2:11,'#83bcd3');ring(33.4,.998,.4,'#fbd38c',glow);
  for(let i=0;i<44;i+=2)line([p(PI*i/22,cap+.23,.371),p(PI*i/22,cap+.23,.916)],.19,'#ffe2ba',glow)
 }
}
function yifuStacks(p){
 const front=27.5,snow=season===3;
 const steps=[0,5.15,9.51,13.81,18.27,21.9];
 // 建筑侧面与正面相交的角上有竖向实墙。书库的侧窗比临湖玻璃面密。
 const A=p(32.5,front),B=p(32.5,-front);
 occlude(wall(A,B,21.9,'#bfb8aa'));
 for(let i=0;i<5;i++){
  const z=steps[i]+.75,h=steps[i+1]-z-.47;
  for(let k=0;k<8;k++){
   const a=27.5-k*6.875;
   const pt=(j,t=0)=>p(32.5,a-j,t);
   const t=hash(i*146+k*323);
   wall(pt(.68),pt(6.18),z+h+.16,'#405863',z);
   wall(pt(.68),pt(6.18),z+h-.35,color('#4b6b76','#a3c8c9',t*.42),z+.08);
   if(glow&&t>.43)wallGlow(pt(.79,z+.174),pt(6.05,z+.174),h*.61);
   for(let u of [1.98,3.44,4.9])line([pt(u,z),pt(u,z+h)],.23,'#b4c7ca');
   line([pt(.66,z+h*.69),pt(6.19,z+h*.69)],.18,'#abd1d0')
  }
  line([rise(A,z-.26),rise(B,z-.26)],.44,'#e0ddce')
 }
 for(let k=0;k<=8;k++){
  const v=front-k*6.875;
  line([p(32.5,v),p(32.5,v,21.8)],.87,'#d6cfbb');
  line([p(32.5,v-.52),p(32.5,v-.52,21.8)],.23,'#797778')
 }
 occlude(wall(p(-32.5,front),A,21.9,'#d8c7ad'));
 const roof=polygonAt(p,66.05,56.12,22);
 overhang(roof,.64,snow?'#e4e6dd':'#b8ada0','#8e867f','#f9efda');
 for(let j=-31;j<32;j+=3.5)line([p(j,-27.15,22),p(j,27.15,22)],.18,'#ede7d368');
 // 两扇低矮的浅色侧翼，在图书馆圆盘的后面。
 for(let s of [-1,1]){
  const u=24.8*s;
  const row=(t,z=0)=>p(u+t,18.6,z);
  roofBox(p,u,.4,22,14.27,36.4,3.34,['#e4d9c6','#9a948b',snow?'#e6e9e4':'#c3bbb0']);
  occlude(wall(row(-7.1),row(7.1),25.4,'#e2d5bf',22));
  occlude(wall(row(7.1),p(u+7.1,-17.8),25.4,'#b9b5a9',22));
  for(let j=0;j<6;j++){
   const t=-6.82+j*2.275;
   wall(row(t),row(t+2.05),24.28,'#597a80',22.31);
   line([row(t+1,22.31),row(t+1,24.28)],.14,'#b1cdc9')
  }
  for(let j=-16;j<17;j+=4.49)wall(p(u+7.1,j),p(u+7.1,j+3.81),24.3,'#647d82',22.55);
  overhang(polygonAt(p,14.6,36.8,25.5,u,.4),.41,snow?'#edf0eb':'#c8c4ba','#aaa193','#efe9da');
  line([p(u-6.3,17.68,25.58),p(u-6.3,-17.11,25.58),p(u+6.31,-17.11,25.58)],.48,'#54546157')
 }
 yifuRotunda(p.slope===undefined?null:p)
}
function yifuBay(p,s){
 const pt=(u,z=0,o=0)=>p(u*s,29+.0168*(u-20.5)**2+o,z),a=8.27,b=32.69;
 const course=(z,o=0,l=a,r=b)=>range(l,r,27,t=>pt(t,z,o));
 const band=(z0,z1,f,o=0)=>{
  const q=[...course(z0,o),...course(z1,o,b,a)];
  wallDirection(q,q[0],q[27]);polygon(q,f);occlude(q)
 };
 const seam=(z,w,f)=>line(course(z),w,f);
 // 外墙向后收，柱头顶住挑出的书库。首层柱后仍能看见门窗。
 const sill=(u,z=0)=>p(u*s,27.61,z);
 wall(sill(a),sill(b),6,'#776c63');
 for(let j=0;j<8;j++){
  const u=a+j*3.04;
  wall(sill(u+.09),sill(u+2.9),4.71,'#344a52',.91);
  wall(sill(u+.19),sill(u+2.7),3.18,'#426365',1.08);
  if(glow&&j%3===1)wallGlow(sill(u+.18,1.21),sill(u+2.59,1.21),3.21);
  line([sill(u+1.5,.84),sill(u+1.5,4.63)],.21,'#a2ab9f');
  line([sill(u+.09,3.51),sill(u+2.94,3.51)],.28,'#ded5bf')
 }
 for(let i=0;i<=4;i++)pier(pt(a+(b-a)*i/4,0,-.32),5.67,.91);
 const shade=quality>1.2;
 for(let u of [a,b])if((u===b)===(s>0)){
  const end=pt(u),back=p(s*u,27.48);
  occlude(wall(end,back,19.03,'#b49c7e',5.12));
  for(let z of [5.66,11.54,17.8])line([rise(end,z),rise(back,z)],.23,'#ded8bb')
 }
 band(5.05,5.94,'#e7d6bd');seam(5.1,.38,'#735c4a');
 band(5.91,19.03,'#70ac9e');
 // 同一段曲线贯穿上下两层，玻璃由天光向深色阅览区过渡。
 for(let j=0;j<2;j++){
  const z=5.97+6.4*j;
  const n=13;
  for(let k=0;k<n;k++){
   const l=lerp(a,b,k/n),r=lerp(a,b,(k+1)/n);
   const q=hash((s+2)*61+j*63+421*k),sheen=.5+.5*cos(l*.39+s*.16);
   const glass=(h0,h1,shade)=>wall(pt(l),pt(r),z+h1,shade,z+h0);
   glass(.14,4.33,color('#287666','#74cfad',sheen*.55+q*.22));
   glass(.59,2.26,color('#20594b','#5baa8c',sheen*.63+q*.19));
   glass(3.16,4.33,color('#679c95','#afddc6',sheen*.53+q*.28));
   glass(4.61,6.21,color('#6fb49d','#a4d2b8',sheen*.56+q*.24));
   if(glow&&q>.47)wallGlow(pt(l+.17,z+.73),pt(r-.14,z+.73),2.2);
   line([pt(l,z+.08),pt(l,z+6.37)],.214,'#2f625cc4');
   if(shade)line([pt(l+.16,z+.08),pt(l+.16,z+6.37)],.132,'#edf8d8ad')
  }
  for(let [h,w,f] of [[.26,.28,'#b7ded0'],[.72,.14,'#bbdad0'],[2.34,.245,'#b5d4c4'],[3.18,.2,'#a1ccb7'],[4.45,.37,'#e3f1dd'],[5.97,.26,'#427773']])seam(z+h,w,f)
 }
 seam(19.02,.44,'#e8eee1');
 const cap=[...course(19.2),p(s*b,27.31,19.2),p(s*a,27.31,19.2)];
 polygon(cap,season===3?'#e1e8e4':'#b9b4a3','#e0e0cd',.34);occlude(cap);
 const upper=(u,z)=>p(s*u,27.51,z);
 wall(upper(a),upper(b),21.86,'#dfd4c1',19.16);
 for(let i=0;i<10;i++)wall(upper(a+.33+i*2.4),upper(a+2.44+i*2.4),21.24,'#6e9190',19.38);
 line([upper(a,21.97),upper(b,21.97)],.42,'#f5ead4')
}
function yifuEntry(p){
 const entrance=(u,z=0,d=0)=>p(u,31.48+d,z);
 const st=4.67;
 occlude(wall(entrance(-8.36),entrance(8.36),18.7,'#725d49'));
 wall(entrance(-7.39),entrance(7.39),12.55,'#273a3c',.29);
 for(let j=0;j<7;j++){
  const a=-6.9+1.97*j;
  wall(entrance(a),entrance(a+1.78),11.71,j%3?'#345456':'#466660',st+.07);
  if(glow&&j!==5)wallGlow(entrance(a+.24,st+.4),entrance(a+1.61,st+.4),5.55);
  line([entrance(a,st),entrance(a,11.83)],.31,'#a4a99c')
 }
 line([entrance(-7.21,9.68),entrance(7.21,9.68)],.37,'#9cad97');
 const landing=[p(-6.7,31.45,st),p(6.7,31.45,st),p(6.7,34.4,st),p(-6.7,34.4,st)];
 polygon(landing,'#a28e74');
 const slope=(d,v,z=0)=>p(v,d,z);
 stoneFlight(slope,libFlights,-6.56,6.56,'ochre',false);
 for(let s of [-1,1]){
  // 两侧为石质梯墙，门口金属扶手沿坡度递升。
  const a=p(s*6.82,43.3),b=p(s*6.82,34.3,st);
  if(s>0){
   let q=[a,b,p(s*6.82,28.15,st),p(s*6.82,28.15)];
   polygon(q,'#a99c89');occlude(q)
  }
  stoneCurb(slope,libFlights,s*6.82,.74,'ochre',.27);
  stairMetal(slope,libFlights,s*6.82,1.41,.27);
  line([b,p(6.82*s,31.5,st)],.8,'#eedfc2');
  for(let v of [31.81,34.18])pier(p(s*6.69,v),12.25,.83,'ivory',st);
  pier(p(8.11*s,31.48),15.27,.76,'ivory',.19)
 }
 // 入口是金属拱筒和半圆形玻璃窗，拱顶向后插入主体，外侧有双层压圈。
 const fan=(a,r=1,d=0)=>p(7.58*r*cos(a),34.84-d,12.64+7.5*r*sin(a));
 const rim=(r,d=0)=>range(0,PI,39,a=>fan(a,r,d));
 for(let i=0;i<30;i++){
  let a=PI*i/30,b=PI*(i+1)/30;
  let q=[fan(a),fan(b),fan(b,1,7.28),fan(a,1,7.28)];
  polygon(q,color('#9f7e5c','#e1b88e',.98*sin(a)));occlude(q);
  if(quality>1.85&&i%3===0)line([q[0],q[3]],.169,'#7a563883')
 }
 const glass=rim(1);
 polygon(glass,'#7fc6b3','#284d52',.36);occlude(glass);
 for(let i=0;i<12;i++){
  const a=PI*i/12,b=PI*(i+1)/12;
  polygon([fan(a,0),fan(a),fan(b)],color('#589b8e','#cce6c9',.26+.28*sin(a*3.2+.38)));
  line([fan(a,0),fan(a)],.235,'#315f5b')
 }
 for(let r of [.295,.551,.758,.961]){
  line(rim(r),.253,'#335e59');line(rim(r-.024),.11,'#bddcca')
 }
 line(rim(1.015),.49,'#f2ddbb');
 const gate=(u,z=0)=>p(u,35.1,z);
 occlude(wall(gate(-7.76),gate(7.76),12.84,'#eedec2',11.1));
 line([gate(-7.86,11.1),gate(7.86,11.1)],.29,'#766d59');
 if(quality>1.55){
  const l=gate(0,11.43),r=gate(1,11.43);
  c.save();c.translate(...l);c.transform(r[0]-l[0],r[1]-l[1],0,1,0,0);
  c.textAlign='center';c.fillStyle='#755432';c.font='bold 1.19px "Microsoft YaHei",sans-serif';c.fillText('西南科技大学图书馆',0,0,13.59);c.restore()
 }
 if(glow){
  if(glow.drawPane){
   glow.save();glow.globalAlpha=.42;halo(...p(0,34,8.2),6.32,'#ffbc5f');
   glow.globalAlpha=1;
   const pane=glow.createLinearGradient(...fan(PI*.5),...fan(PI*.5,0));
   pane.addColorStop(0,'#fff1b58a');pane.addColorStop(1,'#ffa45d50');
   polygon(glass,pane,null,0,glow);
   glow.globalCompositeOperation='destination-out';
   for(let j=0;j<=12;j++)line([fan(0,0),fan(j*PI/12)],.21,'#000c',glow);
   for(let f of [.295,.551,.758,.961])line(rim(f),.212,'#000d',glow);
   glow.globalCompositeOperation='source-over';
   const left=gate(0,11.43),right=gate(1,11.43);
   glow.translate(...left);glow.transform(right[0]-left[0],right[1]-left[1],0,1,0,0);
   glow.textAlign='center';glow.fillStyle='#ffe4a4';glow.font='bold 1.19px "Microsoft YaHei",sans-serif';
   glow.fillText('西南科技大学图书馆',0,0,13.59);glow.restore()
  }else{
   halo(...p(0,34,9),9,'#ffbc5f');polygon(glass,'#ffdf796c',null,0,glow)
  }
  line(rim(1),.29,'#ffe79e',glow)
 }
}

