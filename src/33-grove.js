// 近景以实体树干和多面树冠代替正对镜头的远景图块，保留原来的树种、位置与四季配色。
// 仅在镜头跨过一个小区块时更换近景顶点，绕小人旋转时不重建。
function closeGrove(land,x0,y0,radius){
 const all=land.trees,m=orbitMesh();
 const leaves=treePalettes[season].map(colors=>colors.split(' ').map(a=>orbitRGB('#'+a)));
 const bark=orbitRGB('#76533e');
 for(let i=0;i<all.length;i+=6){
  const x=all[i],y=all[i+1];
  if((x-x0)**2+((y-y0)/AXIS_Y)**2>radius*radius)continue;
  const z=floorZ(x,y),r=all[i+2]*.407,h=all[i+3]*.932*AXIS_Z;
  const kind=all[i+4],pine=kind===5,pal=leaves[kind];
  // 整棵树共用树冠中心，跟随镜头能按视线距离同时淡出枝叶和树干。
  const rot=hash(i+33)*TAU,crown=z+h*.57;
  // 极坐标分层，轻微扰动每层的边缘，保留小比例模型的块面。
  function lathe(dx,dy,R,H,rings,count,wood=false){
   let last;
   for(let k=0;k<rings.length;k++){
    const [height,width,shade]=rings[k],curr=[];
    for(let j=0;j<count;j++){
     const a=rot+TAU*(j+(wood?0:k*.31))/count;
     const t=hash(i*43+17*k+166*j);
     const w=width*R*(wood?1:.83+.32*t);
     curr.push([x+dx+w*cos(a),y+(dy+w*sin(a))*AXIS_Y,z+H*(height+(width&&!wood?.065*(t-.5):0))])
    }
    if(last)for(let j=0;j<count;j++){
     const u=(j+1)%count;
     const a=last[j],b=last[u],c=curr[u],d=curr[j];
     const theta=rot+TAU*(j+.54+(wood?0:k*.31))/count,exp=wood?0:clamp((rings[k-1][1]-width)*.91,-.83,.91);
     const horizontal=sqrt(1-exp*exp);
     const normal=[horizontal*cos(theta),horizontal*sin(theta),exp];
     const value=wood?bark:pal[clamp(shade+(hash(i+73*k+81*j)<.25?1:0),0,6)];
     const intensity=wood?.72+.45*hash(i+j):.97+.06*hash(i+7*k+j);
     const ink=[value[0]*intensity,value[1]*intensity,value[2]*intensity];
     const tri=p=>m.send(p,p[2],normal,ink,x,y,wood?26:25,crown);
     if(rings[k-1][1]){tri(a);tri(b);tri(c)}
     if(width){tri(a);tri(c);tri(d)}
    }
    last=curr
   }
  }
  lathe(0,0,max(.17,r*.105),h,[[-.048,1.2],[.61,.68]],5,true);
  if(pine)lathe(0,0,r,h,[[.16,0],[.22,.9,1],[.44,1,2],[.65,.78,3],[.89,.44,4],[1.02,0,4]],7);
  else{
   lathe(0,0,r,h,[[.255,0],[.327,.73,1],[.498,1,2],[.74,.91,3],[.91,.63,4],[1,0,5]],8);
   if(r>2.5)for(let j=0;j<3;j++){
    const t=rot+j*TAU/3,g=.29+hash(i+j)*.14;
    lathe(.65*r*cos(t),.65*r*sin(t),r*(kind===4?.4:.49),h,[[kind===4?.14:g,0],[g+.05,.94,2],[g+.255,.96,3],[g+.366,0,4]],6)
   }
  }
 }
 return new Float32Array(m.data)
}
