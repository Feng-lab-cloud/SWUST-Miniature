// 场地划线用米。中心圆、禁区线、边线、门柱及运动员从同一份球场平面取得位置。
function footballCourts(field){
 if(field.lanes){
  const main={x:0,y:0,w:105,d:68,goal:7.32};
  return field===trackWest?[main,...[-1,1].map(s=>({x:s*62.4,y:0,w:32,d:17.5,goal:3,cross:true}))]:[main]
 }
 const out=[];
 for(const i of [-1,1])for(const j of [-1,0,1])out.push({x:i*21.85,y:23.35*j,w:39.5,d:21.6,goal:3});
 return out
}
function courtPoint(c,x,y){return c.cross?[c.x-y,c.y+x]:[c.x+x,c.y+y]}
function pitchPoint(field,x,y,z=0){return field.p(planMetres(x),planMetres(y),z)}
function fieldGoals(field,draw){
 for(const t of footballCourts(field))for(const side of [-1,1]){
  const goal=(x,y,h=0)=>pitchPoint(field,...courtPoint(t,(t.w/2+x)*side,y),h*zPerMetre);
  draw(goal,t.goal/2,t.goal===3?2:2.44)
 }
}
// 矢量图与 WebGL 共用图元，近看时标线仍有清晰的直边和圆弧。
function fieldPainting(field,paint){
 const chalk='#fffcdf',apron='#d3c6aa',grass='#6caa61';
 const box=(x,y,w,h,tint,z)=>paint([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],tint,z);
 const stripe=(a,b,tint,width,z)=>{
  const x=b[0]-a[0],y=b[1]-a[1],k=width*.5/(hypot(x,y)||1),u=-y*k,v=x*k;
  paint([[a[0]+u,a[1]+v],[a[0]-u,a[1]-v],[b[0]-u,b[1]-v],[b[0]+u,b[1]+v]],tint,z)
 };
 const {lanes}=field;
 if(lanes){
  // 第一分道按内沿外 0.30 m 的测量线，弯道与两段直道相切。
  const a=42.195,b=36.5+1.22*lanes;
  const outline=r=>[...range(-PI/2,PI/2,48,t=>[a+r*cos(t),r*sin(t)]),...range(PI/2,1.5*PI,48,t=>[-a+r*cos(t),r*sin(t)])];
  paint(outline(b+1.6),apron,0);
  paint(outline(b),field===trackWest?'#bc5040':'#c4604d',1);
  paint(outline(36.5),grass,2);
  for(let k=0;k<=lanes;k++){
   const r=36.5+1.22*k,q=outline(r);
   for(let j=0;j<q.length;j++)stripe(q[j],q[(j+1)%q.length],k?'#f7c5a7':chalk,k?.175:.27,3)
  }
  for(let k=0;k<lanes;k++){
   const r=36.5+1.22*k;
   box(a-.37,r,.35,1.22,chalk,4);
   const angle=PI*.5-(k===0?0:(k*1.22-.10)*TAU/(r+.2));
   stripe([a+r*cos(angle),r*sin(angle)],[a+(r+1.22)*cos(angle),(r+1.22)*sin(angle)],chalk,.29,4);
   for(const d of [-1,1])box(-a,r*d-(d<0?1.1:0),.24,1.1,'#f2c998',4)
  }
 }else{
  box(-45,-36.5,90,73,apron,0);
  box(-44.5,-36,89,72,'#538964',1)
 }
 for(const t of footballCourts(field)){
  const a=t.w/2,b=t.d/2,large=t.goal>3,r=large?9.15:3;
  const pt=(u,v)=>courtPoint(t,u,v),lineWidth=large?.31:.238;
  const mark=(x,y,u,v)=>stripe(pt(x,y),pt(u,v),chalk,lineWidth,6);
  const zone=(left,top,right,bottom,col,z=5)=>paint([pt(left,top),pt(right,top),pt(right,bottom),pt(left,bottom)],col,z);
  const arc=(x,y,rad,from=0,to=TAU,n=22)=>{
   const q=range(from,to,n,u=>pt(x+rad*cos(u),y+rad*sin(u)));
   for(let i=0;i<n;i++)stripe(q[i],q[i+1],chalk,lineWidth,6)
  };
  const count=large?14:8;
  for(let j=0;j<count;j++){
   const dye=large?(j%2?'#72a94e':'#80b757'):field.lanes?(j%2?'#589245':'#81ba50'):(j%2?'#589b73':'#66a577');
   zone(-a+j*t.w/count,-b,-a+(j+1)*t.w/count,b,dye)
  }
  for(const d of [-1,1]){
   mark(-a,b*d,a,b*d);mark(d*a,-b,d*a,b);
   if(large){
    for(const depth of [5.5,16.5]){
     const u=d*(a-depth),v=t.goal*.5+depth;
     mark(u,-v,u,v);
     for(let sign of [-1,1])mark(d*a,v*sign,u,v*sign)
    }
    const angle=Math.acos(5.5/9.15);
    arc(d*(a-11),0,9.15,(d>0?PI:0)-angle,(d>0?PI:0)+angle,12);
    zone(d*(a-11)-.29,-.29,d*(a-11)+.29,.29,chalk,6)
   }else{
    const off=d>0?PI:0;
    arc(d*a,0,5.6,off-PI*.5,off+PI*.5,13);
    mark(d*(a-2.2),-3.4,d*(a-2.2),3.4);
    for(const g of [-3.4,3.4])mark(d*a,g,d*(a-2.2),g)
   }
  }
  arc(0,0,r,0,TAU,large?42:19);
  mark(0,-b,0,b);zone(-.29,-.29,.29,.29,chalk,6)
 }
}
function pitchGround(field){
 const {x,y,p,w,d}=field,q=polygonAt(p,w*2,d*2);
 occupied.push(q);
 attachOutline(field===trackWest?'龙山体育场':field===trackEast?'东区运动场':'中区足球场',q,0,-1);
 ground(x,y,w+d,w+d,()=>{
  local(x,y,field.r,1/metresPerUnit,AXIS_Y/metresPerUnit,()=>{
   fieldPainting(field,(points,col,z)=>polygon(points,col,z>=3?col:null,z===6?.19:.1));
   const turf=polygonAt((u,v)=>[u,v],field.lanes?104:89,field.lanes?68:72);
   polygon(turf,pattern(noiseCanvas,.39));
   if(season===3)polygon(turf,'#dbe3d638')
  })
 });
 fieldGoals(field,(spot,r,h)=>{
  const a=spot(0,-r),b=spot(0,r),u=spot(0,-r,h),v=spot(0,r,h);
  item((a[0]+b[0])*.5,(a[1]+b[1])*.5,8,7,()=>{
   polygon([a,u,v,b],'#e6ebe636');line([a,u,v,b],.34,'#a18e73');line([a,u,v,b],.24,'#fffef4');
   for(const k of [-r,r])line([spot(0,k,h),spot(1.22,k),spot(0,k)],.16,'#eee8ca')
  })
 })
}
// 护栏按段留出实际出入口，中线处也能从两旁道路走进球场。
function practiceRails(fn){
 const p=practicePitch.p,w=practicePitch.w+.34,d=practicePitch.d+.38;
 for(const s of [-1,1]){
  for(const k of [-1,1]){
   fn(p(w*s,d*k),p(w*s,6+3.15*k));
   fn(p(w*s,d*k),p(3.15*s,d*k))
  }
 }
}
