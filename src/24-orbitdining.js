// 楼翼沿圆弧展开，内院、雨篷和露台在不同高度。只把楼体和电梯间作为实墙。
function orbitDining(m){
 const {mark,prism,tile,rail,circle,face,gable}=m;
 const p=diningPlan,a=diningArc,h=diningRoof,z=diningZ;
 const tileWhite='#f7f1e5',ivory='#e2d6bb',gold='#ddba79',frame='#536573',ink='#3d4d5b';
 const pave='#e8e5df',border='#8e9290',glass='#7194a9',stone='#b5afa2',steel='#c7d3d8';
 mark(4,464,undefined,diningLow);
 for(const s of [-1,1]){
  const start=wingStart*s,end=wingEnd*s;
  const band=(r,t)=>diningBand(start,end,r,t,0,18);
  const o=wingOutside,b=wingInside;
  // 一整片弧形屋顶，玻璃窗带另沿每个开间生成，避免片段侧面接缝。
  prism(band(o,b),-.44,h-.42,'#ebd5a4','#afa7a1',1,2);
  prism(band(o+.59,b-.4),h-.45,h,ivory,'#a6a19b',0,1,5,true);
  prism(band(o+.29,b-.18),z-.29,z+.04,'#f3dfb2',tileWhite,0,1,0,true);
  for(let i=0;i<18;i++){
   const l=lerp(start,end,i/18),r=lerp(start,end,(i+1)/18);
   for(const k of [o+.35,b-.32])rail(a(l,k),a(r,k),.32,h-.01,h+.47,'#d7cdbd',tileWhite);
   const x=a(l,o+.12),y=a(r,o+.12);
   // 靠球场一侧首层是连续的店面，二层的竖框退进檐下。
   face(s>0?y:x,s>0?x:y,.22,z-.21,'#577986',2,1,1);
   face(s>0?y:x,s>0?x:y,z+.07,h-.63,i<5?frame:gold,i<5?2:1,1,1);
   if(i%2===0){
    circle(...a(l,o+.18),.235,.03,h-.33,gold,ivory,0,1,6);
    rail(a(l,b+.81),a(l,o-.7),.105,h+.015,h+.09,'#bcb8b2')
   }
   if((i+1)%6===0){
    const q=(l+r)/2;
    const col=diningBand(l-.034*s,r+.034*s,o+3.12,o,0,3);
    prism(col,3.07,3.38,frame,steel,0,1,0,true);
    for(const t of [q-.043*s,q+.043*s])circle(...a(t,o+2.93),.105,-.16,3.19,ivory,ivory,0,1,5)
   }
  }
  for(const t of [start,end])rail(a(t,b),a(t,o),.41,h,h+.48,stone,tileWhite);
  roofLights(s,(left,right,r,t,n)=>{
   const mid=(r+t)*.5;
   prism(diningBand(left,right,r,t,0,n),h,h+.41,ink,frame,0,1,0,true);
   for(let i=0;i<n;i++){
    const l=lerp(left,right,i/n),u=lerp(left,right,(i+1)/n);
    for(const q of [r,t]){
     const pt=(v,k,y)=>[...a(v,k),h+y];
     gable([pt(l,q,.42),pt(u,q,.42),pt(u,mid,1.26),pt(l,mid,1.26)],q===r?'#9eb7c6':'#526e85');
     for(const v of i===n-1?[l,u]:[l]){
      const w=.0019;
      gable([pt(v-w,q,.46),pt(v+w,q,.46),pt(v+w,mid,1.29),pt(v-w,mid,1.29)],steel)
     }
    }
    rail(a(l,mid),a(u,mid),.15,h+1.2,h+1.36,steel)
   }
  });
  // 外侧落地格栅和入口雨篷。两端各有一条窄连廊通向半环外缘。
  const link=(r,u)=>a(end+u/r,r);
  prism([link(wingInside+.35,-1.76),link(wingInside+.35,1.76),link(34,1.76),link(34,-1.76)],z-.44,z,ivory,pave,0,1,0,true);
  for(const t of [-1.72,1.72])rail(link(wingInside+.25,t),link(34,t),.25,z-.04,z+.72,stone,steel)
 }
 // 玻璃塔、屋面设备与二层外廊。
 tile(p,11.9,76,4.82,13,-.32,11.42,'#98a1a9','#c4c4c4',2,3);
 for(const k of [-1,1])tile(p,11.9+2.35*k,76,.46,13.32,0,11.57,'#aaafb3',tileWhite,0,1,0,true);
 tile(p,11.9,76,5.24,13.39,11.41,11.69,tileWhite,stone,0,1,5,true);
 tile(p,20.6,51,7.8,4.4,h,10.03,stone,tileWhite,0,1,5,true);
 for(let i=0;i<3;i++)circle(...p(18.06+i*2.38,51),.93,10.04,10.79,steel,frame,0,1,10);
 const sign=project(...a(-.346,wingOutside+.84),.322);
 tile(sign,0,0,13.34,.47,6.12,8.63,'#fff0d3',ivory,0,1,0,true);
 stoneText(m,sign,.29,12.7,6.24,8.53,3);
 // 天井的后半环。外缘设栏杆，中央的开口接向前阶。
 const plaza=diningBand(-.90,.90,36,19,0,34);
 prism(plaza,z-.63,z+.02,stone,pave,0,1,5,true);
 for(let s of [-1,1]){
  const ring=(r,t)=>diningBand(.18*s,.9*s,r,t,0,17);
  prism(ring(36,35.47),z,z+.45,ivory,tileWhite,0,1,0,true);
  for(let i=0;i<17;i++){
   const l=(.18+.72*i/17)*s,r=(.18+.72*(i+1)/17)*s;
   rail(a(l,35.83),a(r,35.83),.12,z+.84,z+.96,frame);
   if(i%2===0){
    circle(...a(l,35.83),.096,z+.21,z+.93,frame,steel,0,1,5);
    rail(a(l,19),a(l,35.48),.16,z+.022,z+.056,border)
   }
   if(i%4===0&&abs(l)<.57)circle(...a(l,33.2),.38,-.14,z-.56,stone,ivory,0,1,8)
  }
 }
 for(const angle of plazaTrees){
  const q=a(angle,26.5);
  circle(...q,1.91,z+.03,z+.74,stone,tileWhite,0,1,14);
  circle(...q,1.47,z+.74,z+.84,'#675f4c','#697a49',0,1,13);
  circle(...q,1.24,z+.81,z+1.23,'#588047','#83a358',0,1,12)
 }
 // 一端窄、一端宽的露天联廊，行走高度与饰面重合。
 prism(bridgePlan(34.9,82),z-.51,z+.047,ivory,pave,0,1,5,true);
 for(let v=36;v<=82;v+=7)rail(p(-bridgeHalfWidth(v),v),p(bridgeHalfWidth(v),v),.21,z+.05,z+.072,border);
 for(const s of [-1,1]){
  const edge=(v,k=1)=>p(s*bridgeHalfWidth(v)*k,v);
  rail(edge(36,.61),edge(82,.61),.19,z+.05,z+.075,border);
  rail(edge(35),edge(82),.29,z-.32,z+.17,stone,ivory);
  for(const j of [.47,.88])rail(edge(35),edge(82),.117,z+j,z+j+.094,frame,steel);
  for(let v=35;v<=82;v+=2.6)circle(...edge(v),.08,z+.12,z+.93,frame,steel,0,1,5);
  for(let v=39;v<=80;v+=8)circle(...edge(v,.9),.4,-.11,z-.24,'#cec5b5',ivory,0,1,7)
 }
 for(const v of deckBeds){
  tile(p,-2.25,v,2.2,2.3,z+.06,z+.81,'#978c7b',tileWhite,0,1,0,true);
  tile(p,-2.25,v,2.03,2.1,z+.78,z+1.47,'#657f3a','#98b360',0,1,0,true)
 }
 // 高架雨棚，棚下仍能从楼间穿行。
 for(let i=0;i<7;i++){
  tile(p,-8.49+i*2.74,76,2.72,3.34,z+3.05,z+3.35,frame,glass,0,1,0,true);
  tile(p,-9.78+i*2.74,76,.19,3.48,z+3.24,z+3.41,steel,tileWhite,0,1,0,true)
 }
 for(const u of [-9.25,-.82,9.2])circle(...p(u,76),.16,z,z+3.2,frame,steel,0,1,6);
 // 三段前阶，单级约 17 厘米。
 eachTread(diningRuns,82,96,(a,b,h,step)=>{
  const level=(h-diningLow)*zPerMetre+.049;
  tile(p,3.3,(a+b)/2,11,b-a,-.3,level,'#a59883',step?'#dfd4c1':'#ece5d9',0,1,0,true);
  if(step)rail(p(-2.2,b-.03),p(8.8,b-.03),.059,level,level+.017,tileWhite);
  for(const u of [-2.3,8.9])tile(p,u,(a+b)/2,.38,b-a,-.37,level+.29,stone,ivory,0,1,0,true)
 });
 for(const u of [-2.3,8.9])stairRail(m,diningRuns,82,95,(d,t)=>p(u+t,d),diningLow);
 // 后缘与上层道路平接。平地模式下在同一段缓坡升至二楼。
 mark(4);
 for(let i=0;i<16;i++)for(let j=0;j<6;j++){
  const pt=(k,t)=>{const point=a(-.9+k*.1125,10+t*1.5);return [...point,.046+surfaceHeight(...point)]};
  gable([pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],pave)
 }
}
// 逐段生成连续扶手，斜段接在同高的平台上。
function stairRail(m,runs,lo,hi,p,base){
 const edge='#68777a',top='#d4dfe1';
 let prev=lo;
 const rail=(a,b,from,to)=>{
  if(b<=a)return;
  const point=(d,v,h)=>[...p(d,v),(d===a?from:to)+h];
  m.gable([point(a,-.073,.97),point(b,-.073,.97),point(b,.073,.97),point(a,.073,.97)],top);
  for(const v of [-.073,.073])m.gable([point(a,v,.863),point(b,v,.863),point(b,v,.97),point(a,v,.97)],edge);
  const count=ceil((b-a)/2.5);
  for(let i=0;i<count;i++){
   const u=i/count,g=lerp(from,to,u);
   m.circle(...p(lerp(a,b,u),0),.071,g+.05,g+.924,edge,top,0,1,5)
  }
 };
 for(const [a,b,H,L] of runs){
  const from=(H-base)*zPerMetre,to=(L-base)*zPerMetre;
  rail(prev,a,from,from);rail(a,b,from,to);prev=b
 }
 const end=(runs.at(-1)[3]-base)*zPerMetre;
 rail(prev,hi,end,end)
}
