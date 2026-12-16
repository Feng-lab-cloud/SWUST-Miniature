// 近景看得见门柱、球网和围栏，远处网丝交给着色器按像素宽度淡出。
function orbitPitches(m){
 const silver='#fdfbed',metal='#465861',mesh='#557373',teal='#296665',post='#b8c3c7';
 const panel=(a,b,lo,hi,col,density)=>m.face(a,b,lo,hi,col,28,(hi-lo)*density/AXIS_Z,orbitLen(a,b)*density);
 for(const field of sportsFields){
  const {x,y,w,d,p,lanes,elevation}=field;
  m.mark(field===trackWest?5:field===trackEast?25:practiceIndex,x,undefined,elevation);
  fieldPainting(field,(points,col,z)=>{
   const verts=points.map(q=>[...pitchPoint(field,...q),.034+z*.016]);
   m.gable(verts,col,z===6||z===3||z===4?0:29)
  });
  fieldGoals(field,(spot,r,h)=>{
   const top=.14+h*zPerMetre,depth=r>2?1.1:1.26;
   for(const k of [-r,r]){
    m.circle(...spot(0,k),.09,.09,top,silver,silver,0,1,7);
    m.rail(spot(0,k),spot(depth,k),.09,.13,.22,silver);
    m.rail(spot(0,k),spot(depth,k),.09,top-.09,top,post);
    m.circle(...spot(depth,k),.048,.12,top,post,post,0,1,5);
    panel(spot(0,k),spot(depth,k),.14,top,post,5)
   }
   m.rail(spot(0,-r),spot(0,r),.21,top-.12,top+.04,silver);
   m.rail(spot(depth,-r),spot(depth,r),.095,top-.075,top,post);
   panel(spot(depth,-r),spot(depth,r),.14,top,'#e4e8de',5)
  });
  m.pins.set(field===trackWest?5:field===trackEast?25:practiceIndex,{x,y,h:0,value:Infinity});
  for(const u of [-1,1])for(const v of [-1,1]){
   const a=u*(w-15),b=v*(d+3),top=lanes?20:12.4;
   m.circle(...p(a,b),.29,-1.3,top,post,silver,0,1,8);
   m.circle(...p(a,b),.5,-.71,.84,metal,post,0,1,7);
   m.tile(p,a,b,5.6,.49,top-1.41,top+.67,metal,post,0,1,0,true);
   for(let i=-2;i<=2;i++)m.tile(p,a+i,b-v*.29,.79,.185,top-1.04,top+.3,'#e5f1e8',silver,9,1,0,true)
  }
  if(!lanes)practiceRails((a,b)=>{
   const n=ceil(orbitLen(a,b)/3.62);
   for(let i=0;i<=n;i++)m.circle(...mixPoint(a,b,i/n),.095,.02,3.55,teal,mesh,0,1,5);
   for(const h of [.16,1.26,3.44])m.rail(a,b,.095,h,h+.083,teal);
   panel(a,b,.16,3.48,teal,3.35)
  })
 }
}
