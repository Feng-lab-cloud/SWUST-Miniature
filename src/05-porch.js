// 门前五级浅阶跨过两翼，中间的内阶继续上行至列柱下。
function eightApron(plan,short=false){
 const a=short?.323:.236,b=short?.637:.717;
 // 小段沿真实曲线铺开。每段共享左右端点，避免长台阶在转角处悬空。
 const parts=short?14:22,back=plan(.474,1.1)[1]<plan(.474,1)[1];
 const around=(t,d,z=0)=>plan(t,d/16,z);
 const rows=range(0,4,4,j=>j);if(back)rows.reverse();
 for(const k of rows){
  const [lo,hi,h,,n]=eightOuter[0],z=h*(1-k/n);
  const start=lerp(lo,hi,k/n),end=lerp(lo,hi,(k+1)/n);
  const face=range(a,b,parts,t=>around(t,start,z)),lip=range(a,b,parts,t=>around(t,end,z));
  const low=range(a,b,parts,t=>around(t,end,z-h/n));
  polygon([...face,...lip.slice().reverse()],season===3?'#e7e7df':'#ccc1af');
  if(!back)polygon([...lip,...low.reverse()],season===3?'#94a0a6':'#796f67');
  line(lip,.122,season===3?'#ffffff':'#feecd8');
  if(quality>1.42)for(let i=1;i<parts;i++)line([face[i],lip[i]],.09,'#53494670')
 }
}
function eightInside(plan){
 const q=(d,v,z=0)=>plan(.473+v*.00475,d/16,z);
 stepFace(q,15.2,16.19,-16.61,16.61,1.24,'ochre',7,true);
 stoneFlight(q,eightInner,-16.6,16.6,'ochre',false)
}

