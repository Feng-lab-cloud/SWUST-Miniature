// 西一楼的蓝色幕墙、朱砂色窗下墙和轮廓，以实景相册和校园全景中共同可见的部分为准。
const labHeight=22.65;
function labElevation(a,b,n,lit,seed){
 const h=labHeight;
 const at=(k,z=0)=>rise(mixPoint(a,b,k/n),z);
 const pale=lit?'#f2e9d8':'#c0bdba',white=lit?'#fff5df':'#dedbd3';
 const terracotta=lit?'#d98961':'#a36c5b',panel=lit?'#bd6e50':'#98574b';
 occlude(wall(a,b,h,pale));wall(a,b,.86,'#9d8674');
 for(let k=0;k<n;k++){
  const l=k+.142,r=k+.878,shaft=n>=6&&k===n-1&&seed===1||n>=7&&k===0&&seed===2;
  const col=hash(k+89*seed)>.54?panel:terracotta;
  if(shaft)wall(at(l),at(r),h-.76,'#664d44',.64);
  for(let j=0;j<5;j++){
   const z=.69+j*4.26,t=hash(seed*142+k*24+j*417);
   wall(at(l),at(r),z+1.53,shaft?pale:j?col:'#ccb199',z);
   line([at(l,z+1.57),at(r,z+1.57)],.19,'#fff3d8');
   if(shaft){
    wall(at(l+.1),at(r-.11),z+3.41,'#394a5b',z+1.75);
    continue
   }
   const g=color(lit?'#394855':'#2f4654',lit?'#97aaa8':'#8b999d',t*.59);
   wall(at(l),at(r),z+4.08,'#414648',z+1.65);
   wall(at(l+.024),at(r-.024),z+3.87,g,z+1.71);
   if(glow&&t>.64)wallGlow(at(l+.055,z+1.81),at(r-.043,z+1.81),1.82);
   line([at(k+.53,z+1.69),at(k+.53,z+4.08)],.24,'#eee6da');
   line([at(l,z+3.25),at(r,z+3.25)],.166,'#dadfd7');
   if(quality>1.46){
    line([at(k+.31,z+1.67),at(k+.31,z+3.21)],.148,'#c5cfcf');
    line([at(l,z+4.11),at(r,z+4.11)],.28,'#bbad9b');
    if(t<.21&&j>0){
     const x=at(k+.76,z+1.39);
     const A=shift(x,-.73,0),B=shift(x,.71,0);
     wall(A,B,.94,'#d7c9b3');line([rise(A,.87),rise(B,.87)],.19,'#f0eee1');
     oval(...shift(x,.11,-.47),.36,.26,'#787874')
    }
   }
  }
  line([at(l-.024,.82),at(l-.024,h-.65)],.35,white);
  line([at(r+.014,.83),at(r+.014,h-.61)],.18,'#8e735c66')
 }
 line([at(0,h-.44),at(n,h-.44)],.38,white)
}
function labReturn(P,start,end,u,depth,idx){
 const a=P(u,start),b=P(u,end),d=end-start,w=17,h=labHeight;
 const p=(s,t,z)=>P(u+s,(start+end)*.5+t,z),base=polygonAt(p,w,d);
 const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5;
 item(x,y-h*.46,51,52,()=>{
  labWingBody(p,base,d,idx);
 },depth,base,()=>shadeGround(base,h)).actualHeight=h
}
function labPorch(p,z=0){return polygonAt(p,24,4.53,z,2,10.78)}
function labMain(p){
 const h=labHeight,t=(u,z=0)=>p(u,9,z);
 labElevation(p(48,9),p(48,-9),4,false,3);
 labElevation(t(-48),t(-9),9,true,1);
 labElevation(t(13),t(48),8,true,2);
 occlude(wall(t(-9),t(13),h,'#f5e9d7'));
 const jewel=(u,z=0)=>p(u,9.11,z);
 for(let [lo,hi] of [[5.4,18.16],[19.34,21.92]]){
  const n=6,rows=lo>6?1:6;
  occlude(wall(jewel(-2.71),jewel(6.71),hi,'#3269ae',lo));
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
   const v=lerp(-2.67,6.67,i/n),w=lerp(-2.67,6.67,(i+1)/n);
   const z=lerp(lo,hi,j/rows),top=lerp(lo,hi,(j+1)/rows);
   const open=(j===2&&i===3)||(i===1&&j===4),r=.6*hash(i*743+j*98)+.23;
   wall(jewel(v),jewel(w),top,open?'#253852':color('#19428a','#699ed7',r),z);
   if(glow&&!open&&r>.528&&j!==3)wallGlow(jewel(v+.09,z+.1),jewel(w-.07,z+.1),top-z-.21);
   line([jewel(v,z),jewel(w,z),jewel(w,top)],.18,'#23375d')
  }
  line([jewel(-2.73,hi),jewel(6.71,hi)],.23,'#245086')
 }
 for(let z of [5.59,18.34,19.3])line([t(-3,z),t(7,z)],.26,'#8e8782');
 line([t(-3.3,18.92),t(7.3,18.92)],.45,'#e1ded1');
 for(let k of [-8.6,-7.11,-5.61,-4.15,8.03,9.6,11.19,12.68])line([t(k,6),t(k,22.48)],.101,'#a9aaa061');
 civicRoof(p,0,0,96,18,h,'#cab0a2');
 // 正厅顶层窗框单独出挑。
 overhang(polygonAt(p,11.18,2.28,h+.31,2,8.46),.64,'#f6e9d7','#b7afa6','#fff2e3');
 for(let u of [-30,-18,28]){
  roofBox(p,u,-4,h,4.46,3.25,1.52,['#b79f93','#93827a','#dfd3bd']);
  for(let j of [-1.18,1.18])oval(...p(u+j,-4,h+1.53),.8,.44,'#878786')
 }
 // 凹门厅、六根深色门柱和上方的浅色卷边。保留蓝色字块，不使用跨年代的机构名称。
 const gate=(u,z=0)=>p(u,10.36,z);
 curtain(t(-8.86),t(12.86),.1,5.53,11,'#222b38','#59606b',2);
 const platform=[p(-9.94,9,1.06),p(13.94,9,1.06),p(13.94,13,1.06),p(-9.94,13,1.06)];
 polygon(platform,'#807873');occlude(platform);
 for(let i=0;i<6;i++){
  const u=-8.26+4.1*i;
  const a=gate(u-.42),b=gate(u+.42);
  wall(a,b,5.33,'#373333',.94);
  line([rise(a,.95),rise(a,5.48)],.26,'#78716a');
  if(i===2||i===3)dash([gate(u,1.45),gate(u,5.01)],.28,'#f1c476',[.34,.19])
 }
 for(let j=0;j<5;j++){
  const v=13+j*.596,z=1.06-j*.212;
  const a=p(-9.96,v+.596),b=p(13.96,v+.596);
  wall(a,b,z,'#988c7d',z-.212);
  polygon([rise(a,z),rise(b,z),p(13.96,v,z),p(-9.96,v,z)],season===3?'#e9eae5':'#d7c9b7')
 }
 for(let i=0;i<=6;i++){
  const u=-9.95+i*3.98;
  line([p(u,13,1.06),p(u,16)],.22,'#847972')
 }
 overhang(labPorch(p,6.73),1.48,'#dfd8c6','#c2b8ae','#f7eedb');
 const sign=(u,z)=>p(u,13.06,z);
 for(let i=0;i<16;i++){
  const u=-7.27+1.25*i;
  const A=sign(u,5.69),B=sign(u+.79,5.69);
  wall(A,B,.68,'#345f98');
  if(quality>2.44)line([rise(A,.3),rise(B,.3)],.11,'#92a7b4')
 }
 oval(...sign(-8.7,6.04),.57,.55,'#587cb2');
 oval(...sign(-8.7,6.04),.32,.31,'#f2f1de');
 for(let s of [-1,1]){
  const [x,y]=p(2+s*13.46,13.35);
  sagoPlanter(x,y,1.89)
 }
 if(glow)halo(...p(2,11,3),9.11,'#ffb969')
}
function westFirst(){
 const p=project(641,478,.739),h=labHeight;
 for(let [j,[a,b,t]] of [[-52,-19,23],[50,-12,22],[2,-35,-6]].entries())labReturn(p,b,t,a,478+(a>42?37:-8),j);
 const base=polygonAt(p,96,18),apron=polygonAt(p,24,43,0,2,30);
 occupied.push(apron);
 ground(626,491,39,35,()=>{
  polygon(apron,season===3?'#e8e9e4':'#d7cfc0','#eae3ca',.48);
  for(let v=17;v<51;v+=4.28)line([p(-9.4,v),p(13.5,v)],.24,'#b3ac9f');
  for(let j=-8;j<=12;j+=4.26)line([p(j,16),p(j,50.65)],.267,'#ede8dc');
  for(let s of [-1,1]){
   let u=2+s*13.44;
   polygon(polygonAt(p,2.94,11.8,0,u,15),season===3?'#bacabd':'#657d40');
   for(let j=0;j<13;j++)oval(...p(u+.29*sin(j*2.81),9+j*.94,.46),1.09,.65,season===3?'#dfede4':j%2?'#839c46':'#789246')
  }
 });
 item(644,468,74,65,()=>labMain(p),501,base,()=>shadeGround(base,h)).actualHeight=h
}
function labWingBody(p,base,d,idx){
 const w=17,h=labHeight;
  labElevation(base[2],base[1],max(4,round(d/4.16)),false,idx+4);
  labElevation(base[3],base[2],4,true,idx+7);
  civicRoof(p,0,0,w,d,h,'#bfa599');
  const v=-d*.5+4.71;
  roofBox(p,-2.5,v,h,5.5,5.9,1.51,['#c69078','#96776f','#ecdeca']);
  roofBox(p,-2.5,v,h+1.51,2.82,3.05,.71);
  line([p(2,v,h+.26),p(2,d*.5-1.12,h+.26)],.43,'#efe3cd')
}
