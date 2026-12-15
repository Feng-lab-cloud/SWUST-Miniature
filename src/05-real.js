// 照片与公开校图共同约束轮廓。高度、材质以及立面细节采用微缩比例。
function campusSculpture(){
 const x=1550,y=1085,p=project(x,y,.76);
 const arc=(r,f=0)=>range(-PI/2,PI/2,50,a=>p(-13+r*cos(a),r*sin(a),f));
 const plaza=arc(52);
 occupied.push(plaza);paving.push(plaza);
 ground(x,y,78,61,()=>{
  polygon(plaza,season===3?'#e7e7df':'#d7d1c5','#eee4d0',1.4);
  clip(plaza,()=>{
   for(let u=-60;u<60;u+=4){
    line([p(-25,u),p(54,u)],.23,'#857a7652');line([p(u,-61),p(u,61)],.23,'#857a7652');
    if(u%12===0){line([p(-25,u),p(54,u)],.55,'#b85b497e');line([p(u,-61),p(u,61)],.55,'#b85b497e')}
   }
   fill(plaza,pattern(noiseCanvas,.41))
  });
  line(arc(46.4),1.4,'#918c85');line(arc(47.4),.62,'#f9efd9');
  for(let i=0;i<4;i++){
   let d=28.4-1.82*i;
   roofBox(p,0,0,i*.49,d,d,.51,['#908376','#655c5b',season===3?'#edf0ef':'#e2d5bf']);
   const rim=polygonAt(p,d,d,i*.49+.52);
   line([...rim,rim[0]],.12,'#fff1d9');
   if(i<3)for(let s of [-1,1])for(let j=-9;j<=9;j+=3.16){
    line([p(j,s*d/2,i*.49+.52),p(j,s*(d/2-.91),i*.49+.52)],.065,'#57484294');
    line([p(s*d/2,j,i*.49+.52),p(s*(d/2-.91),j,i*.49+.52)],.065,'#57484294')
   }
   if(i===3){
    for(let j=-9;j<=9;j+=3){
     line([p(-11.42,j,2),p(11.42,j,2)],.19,'#aba39296');line([p(j,-11.42,2),p(j,11.42,2)],.19,'#aba39296')
    }
   }
  }
  oval(x,y-2.1,5.48,3.1,'#984538');oval(x,y-2.6,4,2.25,'#f2eae2');
  for(let j=0;j<32;j++){let a=TAU*j/32;oval(x+4.8*cos(a),y-2.8+2.64*sin(a),.58,.36,j%3?'#bd452b':'#ea7550')}
 });
 for(let j=-5;j<=5;j++){
  if(!j)continue;
  let t=j*.281,u=49*cos(t)-13,v=49*sin(t),[a,b]=p(u,v);
  ground(a,b,10,10,()=>polygon(polygonAt(p,4.8,8.3,0,u,v),'#618346','#f2e0bb',.67));
  tree(a,b,2.62+hash(j*17+28)*.62,0)
 }
 const base=polygonAt(p,6.3,6.3);
 item(x,y-14,31,36,()=>{
  const metal=(l,r)=>{
   let grad=c.createLinearGradient(l,0,r,0);
   for(let [s,k] of [[0,'#586875'],[.21,'#abb9bf'],[.4,'#fffef0'],[.55,'#e5e6dd'],[.74,'#92a8b4'],[1,'#485362']])grad.addColorStop(s,k);
   return grad
  };
  const mast=[[-1.82,-2.4],[-1.4,-5.1],[-2.1,-6.7],[-1.09,-9.1],[-1.07,-18.8],[1.08,-18.8],[1.16,-8.7],[2.1,-6.7],[1.4,-5.1],[1.82,-2.4]].map(([u,v])=>[x+u,y+v]);
  polygon(mast,metal(x-2,x+2),'#58616b',.34);occlude(mast);
  line([[x-1.4,y-7.5],[x+1.4,y-7.5]],.35,'#607984');
  for(let [i,r] of [2.72,2.81,2.85,4.7,5.64,6.67,7.18,6.74,5.82,4.67,3.55].entries()){
   let yy=y-(i<3?12.1+i*1.19:17.2+(i-3)*1.56);
   const h=i<3?.64:1.16,frac=i<3?0:.25*sin(i),point=(t,z)=>[x+r*cos(t),yy+r*.333*sin(t)+z];
   const band=[...range(.04+frac,PI-.01+frac,26,a=>point(a,0)),...range(PI-.01+frac,.04+frac,26,a=>point(a,h))];
   oval(x,yy+h,r,r*.333,'#445563');oval(x,yy,r,r*.333,'#e5e6db');oval(x,yy,r*.81,r*.24,'#7b888b');
   polygon(band,metal(x-r,x+r),'#5c6872',.18);occlude(band);
   line(range(0,PI,24,a=>point(a,.08)),.19,'#fffced');
   if(i>=3&&quality>=2.55)for(let j=0;j<13;j++){
    const a=.24+j*.217;
    let [u,v]=point(a,.57);
    if((i+j)%3===1)line([[u,v-.31],[u,v+.33]],.19,'#737e88');
    else {c.beginPath();c.ellipse(u,v,.07+.205*sin(a),.38,0,0,TAU);c.lineWidth=.135;c.strokeStyle='#64727c';c.stroke()}
   }
  }
  if(glow){halo(x-1,y-15,10,'#ffbf73');halo(x-1,y-27,8.7,'#d7eff8');line([[x-1,y-3],[x-1,y-15]],.47,'#fae3b4',glow)}
 },y+4,base,()=>{oval(x,y,5,2.3,'#25364952')})
}

// 岛上照片能辨认出两片白色尖形轮廓。仅按所见外形表现。
function lakeDetails(){
 const sail=(x,y,h,dir)=>{
  let base=[[x-1,y],[x,y-.9],[x+1,y+.15],[x,y+.6]];
  item(x,y-6,9,15,()=>{
   line([[x,y],[x+dir*.5,y-h]],.36,'#786c57');
   let p=[[x-2.74,y-2.3],[x+dir*.55,y-h],[x+2.84,y-2.86]];
   polygon(p,'#fcfbee','#879b9d',.31);occlude(p);
   polygon([[x+dir*.55,y-h],[x+2.84,y-2.86],[x+.24,y-2.62]],'#ccdce0');
   for(let i=1;i<4;i++){let t=.2*i+.04;line([mixPoint(p[1],p[0],t),mixPoint(p[1],p[2],t)],.37,i===2?'#729aaa':'#9bbbc4')}
  },y+8,base)
 };
 sail(1225,931,13.2,1);sail(1230.6,930,14.3,-1);
 // 小水榭及短引道位于另一侧岸边，和湖心岛不相接。
 const x=1356,y=884,p=project(x,y,.67);
 ground(x,y,27,22,()=>{
  polygon(polygonAt(p,31,3.75,0,14.5,-.7),'#d3ccb0','#8e7d63',.58);
  for(let k=8;k<30;k+=1.36)line([p(k,-2.53),p(k,1.14)],.29,'#987d65');
  polygon(polygonAt(p,15,11),'#8a7a69','#f6e9c7',.88)
 });
 item(x,y-4,19,18,()=>{
  for(let i of [-5.7,5.7])for(let j of [-4.3,4.3])line([p(i,j),p(i,j,5.4)],.83,'#634133');
  for(let k=0;k<3;k++){
   let a=polygonAt(p,14,10,1.6*k*.36);line(a,.4,'#e6d4ad')
  }
  let a=polygonAt(p,18,13,5.4);
  for(let j=0;j<4;j++){
   let f=[a[j],a[(j+1)%4],p(0,0,9.2)];polygon(f,['#556b76','#3c4d59','#4b6067','#767c7e'][j],'#9c9e92',.32);occlude(f)
  }
  if(glow)halo(x,y-3,6,'#f7bd6e')
 },y+7)
}

// 图书馆临水一侧为弧面玻璃翼、拱窗和中轴台阶，屋面托起圆盘式挑檐。
function yifuLibrary(){
 const x=1614,y=994,p=project(x,y,.69);
 const apron=[p(-34,23),p(34,23),...range(33,-33,32,u=>p(u,41+4*cos(u/21)))];
 occupied.push(apron);paving.push(apron);
 ground(1591,1010,60,44,()=>{
  polygon(apron,season===3?'#f6f3e8':'#eee0bd','#ad9d87',.77);
  clip(apron,()=>{
   for(let i=-39;i<=39;i+=3)line([p(i,23),p(i,48)],.24,'#928d7956');
   for(let i=24;i<=48;i+=3)line([p(-37,i),p(37,i)],.24,'#928d7956')
  });
  line(range(-33,33,30,u=>p(u,41+4*cos(u/21))),.83,'#fff5d9')
 });
 const base=polygonAt(p,65,55);
 item(x,y-11,76,68,()=>yifuStacks(p),1012,base,()=>shadeGround(base,21.9)).actualHeight=21.9;
 block(1635,985,31,29,5,.69,1,'rib',{depth:1004,h:20.2});
 item(x,y-10,73,71,()=>{
  yifuBay(p,-1);yifuBay(p,1);yifuEntry(p)
 },1020)
}

// 体育馆的长轴与田径场平行。沿长轴抬高两端，按实际投影保留高挑边檐和百叶。
function eastGym(){
 const x=1994,y=1044,p=project(x,y,-.72);
 const base=range(0,TAU,72,a=>p(49*cos(a),22*sin(a))),plaza=polygonAt(p,147,75,0,-10,-1.8);
 paving.push(plaza);occupied.push(plaza);
 ground(x,y,92,71,()=>{
  polygon(plaza,season===3?'#dce2df':'#c4c2be','#e2dcca',.62);
  for(let i=-78;i<=62;i+=6.75)for(let j=-35;j<=32;j+=6.75)polygon(polygonAt(p,6.17,6.17,0,i,j),round((i+j)/6.75)%2?'#aeb2ae':'#ddd6ca');
  polygon(polygonAt(p,114,50,0,0,-1.55),'#939e9a');
  // 入口在长轴的西南端。低层门洞在中间，两道台阶跨越草坡。
  gymBank(p);
 });
 const lobby=polygonAt(p,47,15,0,0,-26.9);
 item(x-16,y-18,58,52,()=>{
  const front=(a,z)=>p(24*cos(a),-25+12.4*sin(a),z);
  let span=(z)=>range(PI,TAU,32,a=>front(a,z)),face=[...span(0),...span(15.5).reverse()];
  polygon(face,'#b8bbb9','#777e84',.44);occlude(face);
  for(let i=1;i<21;i++)line([front(PI+i*PI/21,2.72),front(PI+i*PI/21,14)],.3,'#fff4df');
  const roof=polygonAt(p,53,20,16.6,0,-26);polygon(roof,'#d2d1c5','#fff3d8',.73);occlude(roof)
 },1031,lobby,()=>shadeGround(lobby,16)).actualHeight=16.6;
 item(x,y-13,89,81,()=>gymArena(p),1071,base,()=>shadeGround(base,27.8)).actualHeight=28.75
}

// 东门的两列浮雕与校名石分开。校名只用本机字体绘制。
const gateProfile=[[-20,2],[-20.76,5.76],[-20.18,8.5],[-18.16,9.19],[-17.35,10.53],[-14.7,10.31],[-13.4,11.3],[-9.5,12.5],[-6.8,12.1],[-4.8,10.94],[-1,10.59],[.35,11.1],[5.91,11.6],[8.03,13.2],[9.7,13.16],[14.9,11.83],[16.38,10.51],[17.83,10.33],[19.85,8.61],[20.57,4.22],[19.64,1.59],[-17.2,1.11]];
function gateReliefs(){
 const x=1750,y=1192,p=project(x,y,-.715);
 ground(x,y+6,82,65,()=>{
  polygon(polygonAt(p,100,45,0,0,16.5),'#d7cfb8','#c5bca6',.67);
  for(let j=1;j<39;j+=4)line([p(-50,j),p(50,j)],.29,'#766a5854');
  for(let j=-48;j<51;j+=4)line([p(j,-4),p(j,38.8)],.32,'#766a583b');
  for(let i of [-1,1])for(let k=0;k<3;k++){
   const u=i*(42+k*3.37);line([p(u,0),p(u+2*i,38)],1.52,k%2?'#62813e':'#8eb053')
  }
  polygon(polygonAt(p,48,10,0,0,1.5),'#7b9048','#fff5db',.91);
  for(let i=0;i<56;i++){let [X,Y]=p(i*.83-22.8,4.9);oval(X,Y,.7,.48,i%3===0?'#ffc054':i%2?'#b64a2e':'#db653b')}
 });
 for(let side of [-1,1]){
  let prev;
  for(let j=0;j<4;j++){
   const u=side*(24.5+j*9.36),v=11+j*5.06;
   const [a,b]=p(u,v),q=project(a,b,-.715+side*.47);
   const foot=polygonAt(q,7.45,2.88),h=9.8+j*.27;
   if(prev){
    let i=prev(-side*.14,0),k=q(-side*.56,0);
    const glass=[i,k,rise(k,9.2),rise(i,9.2)];
    item((a+i[0])*.5,(b+i[1])*.5-4,17,16,()=>{
     polygon(glass,'#589b9fb7','#4a7c7b',.37);
     line([rise(i,8.7),rise(k,8.7)],.44,'#c8ede6')
    },min(i[1],k[1])-3)
   }
   item(a,b-4.3,15,17,()=>{
    roofBox(q,0,0,0,8.5,3.62,.77,['#898479','#928575','#e3d8bb']);
    const slab=[q(-3.65,1.4),q(3.65,1.4),q(3.65,1.4,h),q(-3.65,1.4,h)];
    polygon(slab,'#a89d87','#776f62',.37);occlude(slab);
    polygon([q(3.65,-1.26),q(3.65,1.4),q(3.65,1.4,h),q(3.65,-1.26,h)],'#817a6b');
    polygon(polygonAt(q,7.42,2.91,h),'#d9cdb5','#efead9',.31);
    for(let k=0;k<3;k++){
     let t=range(.47,5.77,22,r=>q(2.6*cos(r+k*.57+j*.76)*(.37+.19*k),1.47,5.46+(1.65+k)*sin(r+j*.41)));
     line(t,.34,'#756e6087');line(t.map(v=>rise(v,.28)),.2,'#eee8ca94')
    }
    for(let k=0;k<5;k++){let [u,v]=q(-3.5+1.55*k,2.7,.74);oval(u,v,1.2,.81,k%2?'#789345':'#518343')}
   },b+1.85,foot,()=>shadeGround(foot,h));
   prev=q
  }
 }
 item(x,y-4,38,31,()=>{
  const rock=gateProfile.map(([u,h])=>p(u,2,h));
  polygon(rock.map(v=>shift(v,-2,-1.09)),'#ad9f82','#99886c',.36);
  polygon(rock,'#f1e3c3','#8d7953',.38);occlude(rock);
  for(let j=1;j<19;j++)line([rock[j],shift(rock[j],-2,-1.09)],.32,'#f8edce');
  for(let j of [3,7,12,14,17]){let a=rock[j];polygon([a,shift(a,1.7,.66),shift(a,.26,2.25),shift(a,-1.7,1.4)],'#c0a77461')}
  for(let i=0;i<152;i++){let [u,v]=p((rand()-.5)*37,2,1.6+rand()*8.4);rect(u,v,.5+rand()*.69,.31,i%2?'#93705247':'#fff9d58a')}
  function engraving(ctx,col){
   ctx.save();ctx.translate(...p(0,2.21,4.35));ctx.transform(.757,-.379,0,.99,0,0);
   ctx.fillStyle=col;ctx.font='bold 5.67px "KaiTi","STKaiti","Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.fillText('西南科技大学',0,0);ctx.restore()
  }
  engraving(c,'#b82b21');
  for(let i=-25;i<=25;i++){
   let [u,v]=p(.9*i,4,1.03);oval(u,v,.92,.64,i%2?'#648537':'#85a046');
   if(i%3!==1)oval(u+.3,v+.28,.44,.31,i%2?'#ed933d':'#cd5639')
  }
  if(glow){for(let i=-1;i<=1;i++)halo(...p(11*i,2,5),6.75,'#f2ab4a');engraving(glow,'#ffb85e')}
 },1197)
}
// 科大苑朝向广场的一角采用凹进式门厅，红砖墙面，白色窗框。保留校图的方形采光顶。
function kedayuan(){
 const x=1651,y=860,p=project(x,y,.75),W=32.5,D=28.5,z=11.74;
 const perimeter=[p(-W,-D),p(W,-D),p(W,D-10),p(W-10,D),p(-W,D)];
 const at=(i,u,h=0)=>rise(mixPoint(perimeter[i],perimeter[(i+1)%perimeter.length],u),h);
 const coat=(i,l,r,a,b,f)=>{
  let q=[at(i,l,a),at(i,r,a),at(i,r,b),at(i,l,b)];polygon(q,f);return q
 };
 item(x,y-z/2,54,43,()=>{
  for(let i of [1,3]){
   let light=i===3,n=light?7:6;
   occlude(coat(i,0,1,0,z,light?'#cf7750':'#a45643'));
   coat(i,0,1,0,.91,light?'#8c5543':'#743e35');
   for(let j=1;j<14;j++){
    let h=j*.83;
    line([at(i,0,h),at(i,1,h)],.15,'#edbc9566')
   }
   for(let k=0;k<n;k++)for(let r=0;r<2;r++){
    let lo=(k+.198)/n,hi=(k+.794)/n,h=r*5+1.36;
    coat(i,lo,hi,h,h+3.14,light?'#f4e0c4':'#daa78a');coat(i,lo+.008,hi-.008,h+.27,h+2.82,r?'#6a8381':'#404c4b');
    for(let u of [.34,.66])line([at(i,lerp(lo,hi,u),h+.2),at(i,lerp(lo,hi,u),h+2.96)],.22,'#d3d0b8');
    if(glow&&hash(45*k+r+i)>.45)polygon([at(i,lo+.01,h+.33),at(i,hi-.01,h+.33),at(i,hi-.01,h+2.65),at(i,lo+.01,h+2.65)],'#ffd17f',null,0,glow)
   }
   for(let k=0;k<4;k++){
    let u=light?(k+.5)/7:1-(k+.5)/6;
    const a=at(i,u-.07,4.8),b=at(i,u+.07,4.8);
    let dx=light?-2.15:2.15,da=shift(a,dx,1.2),db=shift(b,dx,1.2);
    polygon([a,b,db,da],k%2?'#763f34':'#774e3e','#e5b795',.21);
    line([da,db],.4,'#f3d3a9')
   }
  }
  let a=at(2,0,0),b=at(2,1,0);
  occlude(coat(2,0,1,.22,11.6,'#3b4143'));
  coat(2,0,1,6.42,10.65,'#7f9593');
  for(let j=0;j<6;j++)line([at(2,j/5,.47),at(2,j/5,10.47)],.35,'#e7dac0');
  coat(2,0,1,5.27,6.51,'#f4d9ab');
  coat(2,0,1,10.43,z,'#f9edd6');
  line([a,b],1.34,'#cca989');line([shift(a,0,.83),shift(b,0,.83)],.7,'#efe3c7');
  let top=perimeter.map(q=>rise(q,z));
  polygon(top,season===3?'#f7f1e7':'#ddad9c','#f5e6ca',.81);occlude(top);
  for(let u=-31;u<32;u+=2.6)line([p(u,-D+1,z),p(u,u>W-11?D-12:D-1,z)],.24,'#b977646f');
  let q=polygonAt(p,39,38,z+.15),center=p(0,0,z+7.7);
  for(let i=0;i<4;i++)polygon([q[i],q[(i+1)%4],center],season===3?'#e4ecee':['#c2c6c5','#8e9198','#a5abae','#dedbd3'][i],'#f1eddc',.46);
  for(let j=0;j<4;j++)for(let k=1;k<9;k++)line([center,mixPoint(q[j],q[(j+1)%4],k/9)],.16,'#f5eee985');
  for(let u of [-25,25])roofBox(p,u,-17,z+.2,4.33,3.45,1.36);
  const [u,v]=at(2,.5,z);
  for(let i of [-5,0,5])line([[u+i,v-.44],[u+i,v-3.4]],.28,'#685442');
  if(quality>1){
   c.save();c.translate(u,v);c.rotate(.028);c.textAlign='center';c.font='bold 3.23px "Microsoft YaHei",sans-serif';c.lineWidth=.29;c.strokeStyle='#f2dab0';c.fillStyle='#93391f';
   for(let j=0;j<3;j++){let ch='科大苑'[j];c.strokeText(ch,(j-1)*5,-1.3);c.fillText(ch,(j-1)*5,-1.3)}
   c.restore()
  }
  if(glow){halo(u,v+6.1,8,'#ffb467');line([at(2,.05,5.51),at(2,.95,5.51)],.68,'#ffdf92',glow)}
 },892,perimeter,()=>shadeGround(perimeter,z))
}
function gymBank(p){
  const h=5.5,concrete=season===3?'#ecf0eb':'#c5c3b9';
  roofBox(p,-1,0,0,110,57,h,['#a59a93','#9a8f84',concrete]);
  for(let j=-22;j<27;j+=5.95){
   const pt=(u,t=0)=>p(j+u,28.56,t);
   wall(pt(.16),pt(5.73),4.9,'#6e7979',1.25);
   for(let i=1;i<=4;i++)line([pt(1.19*i,1.22),pt(1.19*i,4.89)],.24,'#dacfc0')
  }
  const front=(v,z=0)=>p(-56.1,v,z);
  occlude(wall(front(-6.82),front(6.82),h,'#746862'));
  curtain(front(-5.81),front(5.81),.02,4.04,5,'#192733','#626866',1);
  for(let k of [-5.8,-3.53,3.53,5.8])pier(front(k),4.59,.65);
  line([front(-5.56,4.22),front(5.56,4.22)],.72,'#b3372b');
  if(quality>2.3)dash([front(-4.88,4.22),front(4.88,4.22)],.31,'#ffe1c1',[.41,.21]);
  for(let side of [-1,1]){
   const lawn=[p(-72,side*16),p(-72,side*36.25),p(-54,side*28.5,h),p(-54,side*16,h)];
   const tie=[p(-72,side*36.25),p(-54,side*28.5,h),p(-29,side*28.5,h),p(-29,side*35.35)];
   polygon(tie,season===3?'#bfccc1':'#658444');polygon(lawn,season===3?'#cfdec8':'#8ca95a','#747859',.39);
   const edge=(u,v)=>p(-72+u,side*(16+v),u*h/18+.08);
   // 草坡上有深色运动剪影，坡顶一行修剪整齐的绿篱。
   clip(lawn,()=>{
    for(let v=.28;v<19;v+=2.4)line([edge(.2,v),edge(17.8,v)],1.19,'#547b392a');
    if(season!==3&&!p.slope)polygon(lawn,pattern(noiseCanvas,.27))
   });
   const pic=(u,v)=>edge(u+.51,v+1.19);
   const oxide=season===3?'#8c7361':'#854d38';
   if(side<0){
    polygon([pic(11.1,6.18),pic(9.93,4.96),pic(8.4,5.45),pic(6.7,8.1),pic(7.65,9.49),pic(9.73,7.65)],oxide);
    for(const pts of [[[7.18,8.8],[6.91,11.11],[4.67,13.94]],[[7.06,8.31],[5.32,6.4],[2.95,4.64]],[[9.45,6.31],[11.8,10.1],[12.43,10.83]],[[9.32,6.1],[8.6,4.14],[10.15,1.87]]])
     line(pts.map(a=>pic(...a)),.78,oxide);
    oval(...pic(12.3,5.2),.96,.64,oxide)
   }else{
    oval(...pic(12.32,7.72),.95,.65,oxide);
    line([[11.21,7.3],[7.05,7.7],[6.81,11.26],[3.46,13.86]].map(a=>pic(...a)),1.09,oxide);
    line([[7.92,7.2],[5.29,5.31],[4.6,3.33]].map(a=>pic(...a)),.98,oxide);
    line([[9.07,2.28],[10.32,7.66],[8.51,10.75],[9.88,12.72]].map(a=>pic(...a)),.8,oxide)
   }
   for(let j=0;j<13;j++){
    const pos=edge(16.68,j+.31);
    oval(...pos,.89,.54,'#426333');oval(...rise(pos,.28),.78,.47,season===3?'#e7ede5':'#6f8d3e')
   }
   const slope=(d,v,z=0)=>p(-d,side*v,z);
   stoneFlight(slope,gymFlights,6.52,15.94,'rose');
   for(let v of [6.48,15.95]){
    stoneCurb(slope,gymFlights,v,1.01,'ochre',.42);
    stairMetal(slope,gymFlights,v,1.39,.45)
   }
   line([p(-56,side*5.5,5.67),p(-56,side*25,5.67)],.46,'#fff5df')
  }
  const apron=polygonAt(p,2.31,13.4,h,-56.23);
  polygon(apron,'#d0ccb7');
  latticeRail(p(-57.4,-6.7,h),p(-57.4,6.7,h),1.3,8);
  for(let j=0;j<6;j++){
   let u=-77+j*.73;
   line([p(u,-33),p(u,33)],.68,'#9a8477');line([p(u+.32,-33),p(u+.32,33)],.31,'#fff1cf')
  }

}
