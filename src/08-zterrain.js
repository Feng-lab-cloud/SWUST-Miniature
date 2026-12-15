// 旋转时只用同一份道路和草木生成正射底图。楼体和树冠由相机分开投影。
// 只在首次打开立体视角、切换季节时生成，不随旋转角度重新绘制。
function orbitTerrain(q){
 const backup=[c,mask,glow,quality,box,randomSeed];
 let base;
 try{
  quality=q;mask=null;glow=null;box={x:leftEdge,y:0,w:W,h:H};
  textures();spriteBank.clear();
  c=slab(box,q,false);drawGround();
  const trees=new Float32Array(woods.length*6);
  for(const [i,t] of woods.entries()){
   const y=t.order,w=(t.w-.5)*2,h=(t.h-.5)*2;
   trees.set([t.x,y,w,h,t.kind,floor(hash(t.id+61)*9)],i*6);
   foliageContact(t.x,y,w*.43,h,t.kind)
  }
  for(const b of buildings)if(b.footprint)baseContact(b.footprint,b.actualHeight||14);
  // 水面和沙盘边沿从底图中取透明度，纹理仍由原程序画出。
  c.globalCompositeOperation='destination-in';
  fill(campus,'#fff');c.globalCompositeOperation='source-over';
  base=c.canvas;
  const atlas=makeCanvas(512,512),ac=use(atlas,false);
  for(let k=0;k<6;k++)for(let i=0;i<9;i++)ac.drawImage(foliage(k,i),i*48+4,k*64+3);
  return {base,atlas,trees,lamps:lampList,season}
 }finally{
  [c,mask,glow,quality,box,randomSeed]=backup
 }
}
