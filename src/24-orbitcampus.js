// 共用主图校过的弧线、门廊开间、后翼、折角附楼和每段台阶的实际标高。
function orbitCampus(){
 indexBuildings();
 const mesh=orbitMesh(),{prism,tile,circle,rail,gable,mark}=mesh;
 const ivory='#faecd2',stone='#cfbea7',slate='#738697',glass='#7dbab6',frame='#475e6b';
 for(const o of buildings){
  if(!Array.isArray(o.footprint)||o.footprint.length<3)continue;
  const id=siteIndex.get(o.badge);
  mark(id,o.id,o.footing);
  if(id===4||id===29||id===0&&o.footprint.length>90||id>=annexStart&&id<practiceIndex||id===18||id===10)continue;
  if(!o.badge&&o.x>1223&&o.x<1233&&o.y>918&&o.y<932)continue;
  if(id===12||id===20||id===21||id===22){
   if(o.footprint.length===4)continue;
   const ring=o.footprint.length>20,h=o.actualHeight;
   prism(o.footprint,0,h,ring?'#94b3b8':'#d0bda6',ring?'#889fa8':'#98a4af',ring?2:1,ring?5:3,5);
   prism(extrudeFoot(o.footprint,.26),h-.27,h+.09,stone,'#d9d3bc',0,1,0,true);
   prism(extrudeFoot(o.footprint,-.68),h,h+.26,frame,slate,0,1,5,true);
   continue
  }
  if(id===23||id===24){
   const h=o.actualHeight;
   prism(o.footprint,0,h,'#c47e5f',slate,4,round(h/4));
   prism(extrudeFoot(o.footprint,.34),h-.84,h+.26,ivory,'#dfdace',0,1,5,true);continue
  }
  if(id===3||id===11||id===13)continue;
  if(id===2&&o.actualHeight===21.9){
   prism(o.footprint,0,21.9,'#b8b3a5','#aaa69e',1,5,5);
   continue
  }
  if(id===0&&o.footprint.length===39){
   prism(o.footprint,0,17.5,'#c07f51','#a9a5a3',1,4,5);
   circle(1085,807,19.26,17.44,18.54,ivory,'#c4bebb',0,1,40);continue
  }
  if(id===7&&o.actualHeight===31)continue;
  mesh.standard(o,id)
 }
 // 花园各栋体量相近，用平面标记下的主屋顶定位，旋转时始终跟随同一栋。
 const garden=siteIndex.get('科大花园'),[,,,,u,v]=sites[garden];
 let nearest=Infinity;
 for(const q of mesh.picks){
  if(q.id!==garden||q.lo>.1||q.h<2)continue;
  const distance=hypot(q.x-u,(q.y-q.h-v)/AXIS_Y);
  if(distance<nearest){mesh.pins.set(garden,q);nearest=distance}
 }
 orbitWestLibrary(mesh);orbitWestFirst(mesh);orbitAdmin(mesh,project(1361,1099,.741));
 // 东八围合舞池的长弧。门厅下留出贯通的空间，屋盖在圆孔两侧各自收边。
 mark(0);
 const steps=84;
 for(let i=0;i<steps;i++){
  const t=i/steps,u=(i+1)/steps,v=(t+u)*.5;
  const arc=(l,r)=>[eightPlan(t,l),eightPlan(u,l),eightPlan(u,r),eightPlan(t,r)];
  const entrance=v>.39&&v<.56;
  if(!entrance)prism(arc(.027,.974),0,18.55,'#9bb0c3','#d6cab9',2,5,0);
  else{
   const delta=abs(v-.475)/.0303;
   if(delta<1){
    const d=.345*sqrt(1-delta*delta);
    prism(arc(-.06,.51-d),18.28,19.38,ivory,'#bcb9ad',0,1,5);
    prism(arc(.51+d,1.08),18.28,19.38,ivory,'#bcb9ad',0,1,5)
   }else prism(arc(-.06,1.08),18.28,19.38,ivory,'#bcb9ad',0,1,5)
  }
  if(!entrance){
   prism(arc(-.055,1.087),18.45,19.38,ivory,'#bcb9ad',0,1,5,true);
   if(i%2===0)rail(eightPlan(t,.965),eightPlan(t,1.062),.75,.06,18.62,'#dfdbcc');
   if(v<.354||v>.592)rail(eightPlan(t,.46),eightPlan(t,1.03),.47,19.32,19.75,ivory)
  }
  for(const f of [-.051,1.08])rail(eightPlan(t,f),eightPlan(u,f),.38,19.21,19.74,ivory)
 }
 for(const t of eightPillars)for(const f of [.068,.963])circle(...eightPlan(t,f),.76,.08,18.71,ivory,ivory,0,1,8);
 // 东1到东4教学楼的长窗带、挑檐、弧形露台与靠湖一侧的连廊。
 for(const [i,[x,y,r,len]] of lakeClassrooms.entries()){
  mark([12,20,21,22][i],127+i);
  const p=project(x,y,r),h=lakeRoofHeight*.81,a=len/2;
  tile(p,-2.82,0,len-5.64,2*lakeDepth,0,h,'#d9d0c0','#afb9bd',1,6,5);
  tile(p,a-2.8,0,5.64,2*lakeDepth,0,h,glass,'#ccc9b9',2,6);
  tile(p,2.21,0,len+7.5,2*lakeDepth+2.1,h-.59,h+.21,ivory,ivory);
  tile(p,0,0,len-.7,2*lakeDepth-.72,h+.12,h+.36,'#b4afa6','#96aab4',0,1,5,true);
  for(let v=-9.6;v<10;v+=2.74)tile(p,a+1.95,v,7.52,.59,h+.19,h+.71,stone,ivory,0,1,0,true);
  tile(p,-a+6.86,-2.93,5.2,6.52,h+.21,h+1.65,stone,'#ece6de');
  for(const s of [-1,1]){
   tile(p,a+.04,4.19*s,.66,4.43,8.3,15.73,stone,ivory);
   for(let j=0;j<4;j++)tile(p,a+.34+j*.96,3.24*s,1.62,.91,8.3+j*3.04,11.62+j*3.04,ivory,ivory,0,1,0,true)
  }
  for(let [z,frac] of [[5.6,1],[8.43,.81]]){
   const deck=classroomDeck(p,a,0,frac);
   prism(deck,z-.51,z,stone,ivory);
   for(let j=1;j<deck.length-2;j++)rail(deck[j],deck[j+1],.13,z+.84,z+1,ivory);
   for(let v of [-8,-3.5,3.5,8])circle(...p(a+(2.03+4*(1-(v/10.76)**2))*frac,v),.36,z<7?.16:5.6,z,ivory,ivory,0,1,7)
  }
 }
 for(const [i,[x,y,r]] of shoreAnnexes.entries()){
  mark(annexStart+i,86+i);
  const p=project(x,y,r),plan=shoreParts(i);
  for(const [name,h,levels] of [['back',10.1,3],['outline',annexHeight,3],['entry',4.66,1],['porch',4.42,1]]){
   const pts=localPoly(p,plan[name]);
   prism(pts,0,h,levels===1?glass:'#d4c0aa',slate,levels===1?2:1,levels,5);
   prism(extrudeFoot(pts,.43),h-.37,h,ivory,'#b2b8be',0,1,5,true)
  }
  tile(p,17.28,0,2.44,9.18,3.97,4.31,stone,ivory);
  for(let v of [-4.02,4.02])circle(...p(18.08,v),.18,0,3.98,frame,frame,0,1,6)
 }
 mark(-1);
 const walk=curve(teachingPromenade),n=ceil(walk.len/5.28);
 const at=(j,d)=>walk.at(walk.len*j/n,d).slice(0,2);
 for(let i=0;i<n;i++){
  const a=at(i,-2.31),b=at(i+1,-2.31),u=at(i+1,1.85),v=at(i,1.85);
  prism([a,b,u,v],6.28,6.94,'#d8cfb8','#869ca8',0,1,5);
  rail(a,v,.21,6.82,7.03,ivory);
  for(let k of [-1.74,1.43])circle(...at(i,k),.27,0,6.41,ivory,ivory,0,1,6);
  rail(u,v,.25,5.94,6.15,'#f6dfa5','#f6dfa5',9)
 }
 orbitLandmarks(mesh);
 orbitStairs(mesh);
 orbitDining(mesh);
 orbitHillQuarter(mesh);
 orbitPitches(mesh);
 return mesh
}
