// 东区体育馆。两端抬高的屋盖与下部的椭圆形观众厅有不同的曲率。
// 导览点选和实际屋面从同一组局部坐标取样。
function gymSection(p,u,v,z=0){
 return p(u,v,28.48+10.44*(u/66)**2+.78*cos(v/30*PI)+z)
}
function gymEdge(p,a,z=0){
 return gymSection(p,66*cos(a),29.8*sin(a),z)
}
function gymEave(p){return range(0,TAU,128,a=>gymEdge(p,a))}
function gymWall(p,a,f){
 return p((49+9*f)*cos(a),(22+3.8*f)*sin(a),5.51+f*(18.77+8.77*cos(a)**2))
}
function gymArena(p){
 const x=1994,y=1044,fine=quality>1.7;
 const pt=(a,f)=>gymWall(p,a,f);
 const offset=p.turn===undefined?.373:atan2(-25.8*sin(p.turn),58*cos(p.turn)),L=offset,R=PI+offset;
 const band=(f,a=L,b=R)=>range(a,b,78,t=>pt(t,f));
 const strip=(l,h,f,a=L,b=R)=>{
  const q=[...band(l,a,b),...band(h,b,a)];polygon(q,f);occlude(q)
 };
 const strut=(a,l,h,w,s)=>line([pt(a,l),pt(a,h)],w,s);
 const run=(f,w,s,a=L,b=R,ctx=c)=>line(band(f,a,b),w,s,ctx);
 // 入口下部用玻璃连廊接入二层，看台外轮廓略向外倾。
 strip(0,1,'#263647');
 strip(.014,.224,'#294758');strip(.24,.91,'#3c4f5c');
 for(let j=0;j<47;j++){
  const a=L+PI*j/47,b=L+PI*(j+1)/47;
  const t=.55+.34*sin(a*4.6)+hash(j*351)*.1;
  polygon([pt(a,.013),pt(b,.013),pt(b,.22),pt(a,.22)],color('#263641','#4d727e',t));
  if(glow&&hash(j*291)>.53){
   const q=[pt(a+.012,.029),pt(b-.013,.029),pt(b-.01,.154),pt(a+.012,.154)];
   polygon(q,'#ffc67a',null,0,glow)
  }
  strut(a,.01,.236,.39,'#94a2a9');
  if(fine)strut(a,.237,.9,.24,'#667784')
 }
 run(.123,.24,'#bac1c1');run(.186,.45,'#718491');run(.211,.64,'#c4c6bd');run(.248,.73,'#718089');
 // 入口上方的拱窗镶入百叶背后的蓝灰色玻璃面，百叶在拱顶留空。
 const archL=PI-.636,archR=PI+.636;
 const windowTop=a=>.211+.214*sqrt(max(0,1-((a-PI)/.636)**2));
 const arch=range(archL,R,33,a=>pt(a,windowTop(a)));
 const pane=[...arch,...band(.209,R,archL)];
 polygon(pane,'#243848');occlude(pane);
 for(let j=0;j<=13;j++){
  let a=lerp(archL,R,j/13);
  strut(a,.205,windowTop(a),.305,'#748b9c');
  if(glow&&j%4===1)line([pt(a,.244),pt(a,windowTop(a)-.048)],.61,'#e4b970',glow)
 }
 line(arch,.62,'#a7b4b2');
 // 每片铝百叶有深色下沿。背光面与朝向太阳的面分开着色。
 for(let i=0;i<16;i++){
  let f=.281+i*.0387;
  const end=f<.425?PI-.636*sqrt(max(0,1-((f-.211)/.214)**2)):R;
  run(f,.813,'#192539cc',L,end);
  run(f+.01,.436,'#adaca5',L,end);
  if(fine)run(f+.019,.149,'#f9f5e8',L,end);
  if(end<R&&2*PI-end<R){
   run(f,.77,'#24303d',2*PI-end,R);run(f+.012,.43,'#b6b5ae',2*PI-end,R)
  }
  if(glow&&i%4===1)run(f-.012,.2,'#f8cf858f',L,end,glow)
 }
 run(.905,1.17,'#727f88');run(.93,.63,'#c8c7bc');
 for(let j=0;j<=13;j++){
  const a=L+PI*j/13;
  strut(a,0,1,1.01,'#5c6873');
  strut(a+.008,.003,.997,.58,'#d5d7ce');
  if(fine)for(let t of [.08,.28,.503,.738,.9])line([pt(a-.011,t),pt(a+.018,t)],.15,'#687987')
 }
 // 侧门上方也有实体挑檐、斜撑和侧墙。门扇退到幕墙之后。
 const bay=(u,z=0,o=0)=>p(u,21.75+4.16*cos(u/21)+o,z);
 for(let k=-25;k<24;k+=4.9){
  const a=k,b=k+4.9;
  occlude(wall(bay(a),bay(b),12.9,'#929b9c',4.65));
  curtain(bay(a+.24),bay(b-.26),5.58,11.16,2,'#425c68','#b2bfbe',2);
  line([bay(a,4.91),bay(a,12.55)],.54,'#dbddd5');
  line([bay(a,9.3),bay(a,12,2.65)],.51,'#aaaeb0')
 }
 for(let z of [5.26,9.29,11.61])line(range(-25,24,30,u=>bay(u,z)),.42,'#f4f1df');
 const lip=[...range(-25,24,32,u=>bay(u,12.46,-4.9)),...range(24,-25,32,u=>bay(u,12.46,3.72))];
 overhang(lip,.93,season===3?'#e8eeea':'#c8c9bf','#878c92','#e6e9df');
 // 巨大的金属盖在外沿留出空隙，能看到支点与暗色檐底。
 const shell=(a,z=0)=>gymEdge(p,a,z),cap=(u,v,z=0)=>gymSection(p,u,v,z);
 const boundary=(z=0)=>range(L,R,92,a=>shell(a,z));
 const frontTrim=()=>{
  const soffit=[...boundary(-1.82),...band(.98).reverse()];
  polygon(soffit,'#3c454c');occlude(soffit);
  for(let j=0;j<=26;j++){
   let a=L+PI*j/26;
   line([pt(a,.978),shell(a,-1.66)],j%2===0?.51:.205,j%2===0?'#939995':'#1c2f43')
  }
  const fascia=[...boundary(-1.93),...boundary().reverse()];
  polygon(fascia,'#a9b4bd','#576775',.24);occlude(fascia);
  for(let i=0;i<64;i++){
   let a=L+PI*i/64;
   line([shell(a,-1.8),shell(a,0)],.21,'#74858f')
  }
  line(boundary(-1.91),.32,'#d8d8cd');
 };
 // 掠视时用近檐遮住凹形屋面的低点，天窗随视线升高逐渐显露。
 const low=p.slope!==undefined&&p.slope<.44;
 if(low){
  const e=boundary();
  c.save();c.clip(path([...e,[e[e.length-1][0],-135],[e[0][0],-135]]))
 }else frontTrim();
 const top=gymEave(p),snow=season===3;
 polygon(top,snow?'#eef3ef':'#d1d8d7','#f8f9f0',.84);occlude(top);
 // 连续彩钢板的高光沿法线变化，中部和两端呈现不同的灰度。
 clip(top,()=>{
  for(let u=-66;u<66;u+=2.09){
   const tone=clamp(.11+(u+66)*.004+.4*cos((u+26)/35));
   const rib=(t,z=0)=>range(-31,31,14,v=>cap(t,v,z));
   polygon([...rib(u-.12),...rib(u+2.21).reverse()],snow?color('#d5dfe2','#f9fbf8',tone):color('#b3bfc7','#f5f6ee',tone));
   line(rib(u),.196,'#7b8a978d');
   if(fine)line(rib(u+.26,.076),.186,'#fffff9d7')
  }
  for(let v of [-22,-16,-9,0,9,16,22])line(range(-68,68,42,u=>cap(u,v)),.18,'#6f7e8e6a')
 });
 line(top,.43,'#fafbef');
 // 矩形采光窗位于屋面最低处，有独立基座与压条。
 const skylight=(u,v,d)=>[...range(-u,u,42,k=>cap(k,-v,d)),...range(u,-u,42,k=>cap(k,v,d))];
 polygon(skylight(22.47,9.8,.16),'#5c6e73','#728e93',.45);
 polygon(skylight(21.17,9,1.15),'#76aeb6','#f5f3e8',.55);
 for(let j=0;j<16;j++){
  const a=-21.1+j*2.635,b=a+2.635;
  polygon([cap(a,-8.96,1.17),cap(b,-8.96,1.17),cap(b,8.94,1.17),cap(a,8.94,1.17)],color('#549297','#b1d2cf',.3+.3*cos(a/8)+.23*hash(j*883)));
  line([cap(a,-8.96,1.17),cap(a,8.97,1.17)],j%4?.21:.39,'#e1eae4')
 }
 for(let v=-6;v<9;v+=3)line(range(-20.96,20.96,36,i=>cap(i,v,1.19)),.24,'#4d7280');
 if(low){c.restore();frontTrim();line(boundary(),.42,'#fafbef')}
 if(glow){
  line(boundary(-2.03),.5,'#ffe5ac',glow);polygon(skylight(21,8.96,1.17),'#b1e6f159',null,0,glow);
  for(let u=-19;u<=20;u+=4.86)line([cap(u,-9,1.19),cap(u,9,1.19)],.33,'#f2eddb',glow);
  halo(x,y-24,18,'#b7e4dd')
 }
}

