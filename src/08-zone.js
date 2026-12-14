function fieldDetails(){
 // 网球场、篮球场的边网以及场间标线。
 for(let [x,y,r,w,d] of [[910,381,.77,49,29],[1832,858,.75,50,33],[1872,898,.75,31,23],[573,976,.18,17,13],[838,270,-1,17,12],[786,514,-.76,28,19],[768,557,-.7,27,14],[728,537,-.7,26,14],[1925,933,-.71,43,17],[1855,1045,.70,33,12],[1809,1019,.71,32,12],[1774,831,-.73,25,16],[804,537,-.8,28,18]]){
  const p=(u,v,z=0)=>[x+u*cos(r)-v*sin(r),y+.60*(u*sin(r)+v*cos(r))-z];
  let corners=[p(-w,-d),p(w,-d),p(w,d),p(-w,d)];
  for(let j=0;j<4;j++){
   let a=corners[j],b=corners[(j+1)%4];
   let n=max(3,round(hypot(b[0]-a[0],b[1]-a[1])*.14));
   item((a[0]+b[0])/2,(a[1]+b[1])/2,w+d,w+d,()=>{
    if(quality<1.1)return;
    wall(a,b,3.66,'#32635531');
    line([rise(a,3.67),rise(b,3.67)],.47,'#26483fc9');
    line([rise(a,1.75),rise(b,1.75)],.24,'#255743b3');
    for(let i=0;i<=n;i++){let pt=mixPoint(a,b,i/n);line([pt,rise(pt,4)],.52,'#345349')}
   },(a[1]+b[1])/2)
  }
  if(x===910||x===1832||x===1872||x===573||x===838){
   const nx=max(1,round(w/16)),ny=max(1,round(d/11));
   for(let k=0;k<nx;k++)for(let j=0;j<ny;j++)for(let s of [-1,1]){
    let [X,Y]=p((k+.5)*2*w/nx-w+s*(w/nx-3.2),(j+.5)*2*d/ny-d);
    item(X,Y,6,7,()=>{
     if(quality<1.18)return;
     rect(X-.3,Y-4,.68,4.12,'#ece3cd');rect(X-1.14,Y-4.5,2.3,1.68,'#fff9e6');
     rect(X-.67,Y-3.14,1.41,.48,'#d86432')
    })
   }
  }
 }
 // 体育馆的立面、檐口和天窗由 eastGym 统一绘制。
 // 草坪剪纹，弧形跑道起点标识及夜间局部照明。
 for(let [x,y,r,w,h] of [[866,576,-.78,86,42],[1914,1006,-.72,91,45],[1085,691,-.94,62,40]]){
  let p=(u,v)=>[x+u*cos(r)-v*sin(r),y+.60*(u*sin(r)+v*cos(r))];
  if(x!==1085)ground(x,y,120,90,()=>{
   local(x,y,r,1,.60,()=>{
    let d=h-10,a=w-h;
    for(let i of [-1,1]){
     rect(i*a-5,-d-9,1.25,9,'#fff3da');
     for(let k=1;k<7;k++)rect(i*a-7,-d-1.32*k,.7,.66,'#ffe6ac')
    }
    if(season===3){rect(-w+28,-h+12,2*w-56,2*h-24,'#cde3da77')}
   })
  });
  item(x,y,126,86,()=>{
   if(!glow)return;
   for(let a of [-1,1])for(let b of [-1,1])halo(...p(a*w*.48,b*h*.45),31,'#bba653',glow,.67)
  },y-28)
 }
}

