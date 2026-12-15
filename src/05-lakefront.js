
// 九洲湖东一至东四，玻璃转角向室内退进，米色端墙前的两根斜撑承托大挑檐。
// 末端双层弧廊与湖边低层连廊相交。楼下保留行人通道。
const lakeClassrooms=[[1485,965,1.27,56],[1425,977,.80,57],[1376,1004,.545,64],[1344,1039,.21,68]];
const lakeRoofHeight=25.3,lakeDepth=10.15;
// 校图的鸟瞰把主楼高度压到约 18 个单位，让楼间的附楼和地面仍可见。
// 局部坐标先抵消底面方向的压缩，保留原楼基、楼层数和近看时的立面比例。
const lakeMapScale=.704;
function drawMapClassroom(p,y,a,d,h,i){
 const k=lakeMapScale,bank=[c,glow,mask].filter(Boolean);
 for(const ctx of bank){ctx.save();ctx.translate(0,y);ctx.scale(1,k);ctx.translate(0,-y)}
 const local=(u,v,z=0)=>{const [x,b]=p(u,v);return [x,y+(b-y)/k-z]};
 try{lakeClassroom(local,a,d,h,i)}finally{for(const ctx of bank)ctx.restore()}
}
function classroomDeck(p,a,z,front=1){
 const arc=(v)=>p(a+.18+(2.54+5.72*(1-(v/10.76)**2))*front,v,z);
 return [p(a-.65,-10.71,z),...range(-10.71,10.71,30,arc),p(a-.65,10.71,z)]
}
function lakeClassroom(p,a,d,h,i){
 const side=(u,z=0)=>p(u,d,z),end=(v,z=0)=>p(a,v,z);
 const n=max(10,round(a*.398)),bay=(2*a-5.8)/n,full=quality>=1.35,detail=quality>=2.22;
 const ivory='#f5ebcf',glass='#2d8f7c';
 occlude(wall(side(-a),side(a),h,'#d7cbbc'));
 // 真实的长窗带由一间间宽窗和少量设备位分开，端部两面为通高绿玻璃。
 for(let j=0;j<6;j++){
  let z=.62+j*4.02,hi=z+2.89;
  wall(side(-a+.24),side(a-.4),hi,j?'#948673':'#534e4d',z-.14);
  for(let k=0;k<n;k++){
   const u=-a+.32+bay*k,t=u+bay*.9;
   const rand0=hash(591*k+73*j+112*i);
   const w=(f,v=0)=>side(lerp(u,t,f),v);
   wall(w(.04),w(1),hi-.06,color('#315664','#87a9ab',rand0*.72),z+.24);
   wall(w(0),w(.086),hi,'#f1e6d1',z);
   if(full){
    for(let r=1;r<=3;r++)line([w(r*.25,z+.25),w(r*.25,hi-.08)],.157,'#d9e1d8');
    line([w(.08,hi-.58),w(.99,hi-.58)],.18,'#ced7cc');
    if(rand0>.58)wall(w(.09),w(.33),hi-.64,'#d3e4de91',z+.26);
    if(detail&&k%3===1&&j>0){
     let v=side(u+.86,z+.28);
     line([side(u+.06,z+.26),side(u+1.29,z+.26)],1.19,'#827e78');
     line([side(u+.04,z+.48),side(u+1.22,z+.48)],.92,'#ded8c7');
     oval(v[0],v[1]-.17,.29,.26,'#848987')
    }
   }
   if(glow&&rand0>.66)wallGlow(w(.125,z+.4),w(.97,z+.4),2.2)
  }
  line([side(-a,hi+.28),side(a,hi+.28)],.49,'#776a605e');
  line([p(-a,d+.47,hi+.54),p(a,d+.47,hi+.54)],.69,'#f6ecd7');
  if(full)line([side(-a,z+.04),side(a,z+.04)],.31,'#f6eed9')
 }
 for(let k of [0,.31,.36,.44,.66])line([side(-a+k*(2*a-5.6)),side(-a+k*(2*a-5.6),h)],k?.73:1.2,ivory);
 curtain(side(a-5.78),side(a),.95,h-2.4,4,'#238470','#88cbb2',7);
 for(let j=0;j<6;j++)line([side(a-5.86,j*3.7+1.1),side(a,j*3.7+1.1)],.54,'#d8e4d0');
 const east=wall(end(-d),end(d),h,'#dbcfab');
 occlude(east);
 // 镜中端墙，一层入口退后，二层有露台。
 wall(end(-d),end(d),9.82,'#3d5657');
 for(let v=-8;v<=8;v+=2)line([end(v,1),end(v,9.25)],.38,'#b3bda9');
 // 柱廊后方是门厅，分隔玻璃门和上部亮窗。
 for(let v=-8;v<8;v+=2){
  const t=v+1;
  wall(end(v+.11),end(v+1.89),5.61,v%4===0?'#396368':'#527779',.28);
  if(full){
   line([end(t,.38),end(t,3.65)],.126,'#c6cabc');
   line([end(v+.23,3.69),end(v+1.77,3.69)],.19,'#e1d8c2');
   for(let s of [-1,1])line([end(t+s*.18,1.2),end(t+s*.18,2.08)],.105,'#d4c8ac')
  }
  if(glow&&v>=-4&&v<4){
   wallGlow(end(v+.15,.52),end(t-.14,.52),2.9);
   wallGlow(end(t+.14,.52),end(v+1.85,.52),2.9);
   wallGlow(end(v+.18,3.95),end(v+1.82,3.95),1.42)
  }
 }
 for(let v of [-8.65,-4.5,4.5,8.65])pier(end(v),10.24,.82);
 for(let [a1,b1] of [[-d,-6.75],[6.75,d],[-1.79,1.79]]){
  curtain(end(a1),end(b1),6.87,h-2.05,3,glass,'#8fd3bd',5);
  for(let j=0;j<5;j++){
   const z=j*2.94+8.73;
   line([end(a1,z),end(b1,z)],.36,'#bce1cc')
  }
 }
 for(let s of [-1,1]){
  const u=s*1.92,v=s*6.79;
  wall(end(u),end(v),19.04,s>0?'#e4d7b6':'#d1c2ac',10.04);
  if(full)for(let z of [11.98,13.9,15.81,17.66])line([end(u,z),end(v,z)],.145,'#b29b82')
 }
 curtain(end(-d),end(d),18.18,22.46,13,'#208572','#8ec8b2',3);
 for(let z of [18.09,21.4,22.58])line([end(-d,z),end(d,z)],.57,'#e6e4cf');
 wall(end(-d),end(d),h-.33,'#365051',22.92);
 for(let v=-d+.52;v<d;v+=2.4)line([end(v,22.78),end(v,h)],.48,ivory);
 // 薄板的两侧边和底面会自然遮住内层玻璃。
 for(const s of [-1,1]){
  const v=2.68*s,fin=[p(a+.32,v,10.48),p(a+1.35,v,10.48),p(a+5.07,s*3.3,h),p(a+.22,s*3.3,h)];
  polygon(fin,s<0?'#a39171':'#c2b18c');occlude(fin);
  line([p(a+1.35,v,10.48),p(a+5.07,s*3.3,h)],1.16,ivory);
  line([p(a+1.46,v+.24,10.67),p(a+5.17,s*3.3+.2,h)],.36,'#fffdf2')
 }
 // 两层向湖面的出挑弧廊，栏杆在柱间留空。
 for(let [z,frac] of [[6.94,1],[10.33,.81]]){
  for(let v of [-8,-3.5,3.5,8]){
   let depth=(2.03+4*(1-(v/10.76)**2))*frac;
   pier(p(a+depth,v),z,.71,'ivory',z<7?.1:6.93)
  }
  let tray=classroomDeck(p,a,z,frac);
  overhang(tray,.79,season===3?'#ecf2f1':'#d5cbb6','#ac917a','#fff1d6');
  const q=tray.slice(1,-1);
  line(q,.52,'#fff6df');line(q.map(v=>rise(v,.99)),.25,'#fff9e4');
  if(full){
   line(q.map(v=>rise(v,.43)),.16,'#c0c5b3');
   for(let j=0;j<q.length;j+=2)line([q[j],rise(q[j],1)],.18,'#717978')
  }
  if(glow)line(q.map(t=>rise(t,-.31)),.29,'#ffd090',glow)
 }
 const extra=6.04;
 // 沿湖檐下的白色井字梁和较深的檐口阴影。
 for(let v=-9.8;v<10;v+=2.85){
  line([p(a-.4,v,h-.86),p(a+extra,v,h-.86)],.77,'#d6ccab')
 }
 let endPlane=[p(-a-1.53,-d-1.12,h),p(a+extra,-d-1.12,h),p(a+extra,d+1.12,h),p(-a-1.53,d+1.12,h)];
 overhang(endPlane,.69,season===3?'#f8f9ef':'#eee4cd','#c8b79b','#fff7df');
 const field=polygonAt(p,2*a-.36,2*d-.38,h+.15);
 polygon(field,season===3?'#dce8eb':'#99a9b4','#bfbbaa',.38);
 for(let v=-d+1.18;v<d-.15;v+=1.64){
  line([p(-a+.58,v,h+.19),p(a+.3,v,h+.19)],.22,'#eae7db78')
 }
 for(let u=-a+1.64;u<a-2.9;u+=full?2.42:7.26)line([p(u,-d+.46,h+.23),p(u,d-.46,h+.23)],.176,'#56687a69');
 for(let v=-d+.36;v<d+1;v+=2.85){
  line([p(a-2.7,v,h+.26),p(a+extra+.06,v,h+.26)],.89,'#8a836951');
  line([p(a-2.7,v,h+.52),p(a+extra+.06,v,h+.52)],.63,'#fff6e2')
 }
 const k=-a+6.82;
 roofBox(p,k,-3,h+.23,5.35,6.64,1.4,['#baad99','#837e75',season===3?'#fff':'#e5dfd4']);
 if(full){
  for(let v of [1,2.3,3.6])line([p(k-2,v,h+.31),p(k+2,v,h+.31)],.62,'#738282');
  line([p(-a+.16,-d+.21,h+.4),p(-a+.16,d-.21,h+.4),p(a+.17,d-.21,h+.4)],.34,'#f2ead5')
 }
 if(glow)for(let v of [-5.7,0,5.7]){
  const [x,y]=p(a+3.43,v,5.97);
  line([p(a+3.43,v-.54,5.97),p(a+3.43,v+.54,5.97)],.237,'#fff3c9',glow);
  halo(x,y,1.79,'#ffc778',glow,.54)
 }
}

