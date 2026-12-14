
// 东门至科技之光。两道阶梯在东6、东7之间汇到同一个高平台，
// 台阶中间的阶池与两侧扶手按校方全景分别向下展开。
function poolTiles(p,flights){
 const snow=season===3,metal='#53616a',water=snow?'#a3c0c4':'#527f8a';
 const lip=(u,j,z)=>range(-6.04,6.04,27,v=>p(u+1.06*sin(v*.54+.83*j),v,z));
 const end=flights[flights.length-1][1];
 const going=p(1,0)[1]>=p(0,0)[1];
 const order=going?[0,1,2]:[2,1,0];
 for(const i of order){
  const [u0,u1,h0,h1]=flights[i],u2=flights[i+1]?.[0]??end+2.6;
  for(const j of going?[0,1]:[1,0]){
   const k=2*i+j,start=lerp(u0,u1,j*.5),stop=j?u2:(u0+u1)*.5;
   const top=lerp(h0,h1,.5*j)+.18,z=top-(h0-h1)*.5;
   const edge=lip(start+.33,k,top),rim=lip(stop+.15,k+1,z);
   const basin=[...edge,...rim.slice().reverse()];
   polygon(basin,water,'#4a5b66',.29);
   if(quality>1.33){
    for(let t=0;t<37;t++){
     let v=hash(k*851+t*419)*10.94-5.47,f=.12+.76*hash(k*576+t*271),u=lerp(start,stop,f)+.86*sin(v*.54+.83*(k+f)),h=lerp(top,z,f);
     line([p(u,v,h),p(u,v+.38+hash(t*59+k)*.92,h)],.067,t%3?'#defcff7e':'#254e657a')
    }
   }
   for(let [d,col] of [[-.13,'#1c303e'],[.28,'#617987'],[.65,'#d1dad7']]){
    line(rim.map(a=>rise(a,d)),d<0?1.35:.67,col)
   }
   line(edge,.42,'#9cbbb9');
   if(quality>1.16)for(let t=0;t<29;t++){
    const v=-5.88+11.76*(t+.3)/29,u=stop+.15+1.06*sin(v*.54+.83*(k+1)),w=hash(t*57+k*32);
    const pix=p(u,v,z);
    line([rise(pix,.39+w*.34),rise(pix,-.096-w*.52)],.111,'#f0f2e895');
    if(w>.65)oval(...shift(pix,.36,.4),.31,.126,'#badcdbd4')
   }
   if(k%2===0){
    const u=lerp(start,stop,.48),v=k%4?-2.77:2.77,h=lerp(top,z,.48);
    roofBox(p,u,v,h-.37,3.32,3.53,.91,['#576467','#33434e','#819291']);
    oval(...p(u,v,h+.64),1.48,.92,'#414f3c');
    for(let m=0;m<35;m++){
     const a=m*2.39996,r=sqrt(hash(m*134+521*k))*1.36;
     const [x,y]=p(u+cos(a)*r,v+sin(a)*r,h+1.35+.47*(1-r/1.4));
     oval(x,y,.44,.4,snow?'#f6f9ed':m%5===0?'#afc35c':m%3?'#486544':'#74823f');
     if(!snow&&m%3===0)oval(x-.08,y-.27,.265,.192,m%2?'#cb5964':'#ec9f76')
    }
   }
  }
 }
 const base=polygonAt(p,2.8,12,.18,end+2.1);
 polygon(base,'#65979f',metal,.28)
}
function axisHalf(p,flights){
 const last=flights[flights.length-1][1],first=flights[0][0];
 const near=p(0,1)[1]>p(0,-1)[1]?1:-1;
 const lane=s=>{
  const q=(d,v,z=0)=>p(d,s*v,z);
  const outer=s===near;
  const board=[q(first,17.2,gateRise),q(first,23.36,gateRise),q(last+1.24,23.36),q(last,17.2)];
  polygon(board,season===3?'#edf0e3':'#a88069');
  if(outer)polygon([q(first,23.36,gateRise),q(first,23.36),q(last+1.24,23.36)],'#866858');
  if(!outer)stoneCurb(q,flights,17.2,1.03,'rose',.46);
  stoneFlight(q,flights,6.35,17.13,'rose',false);
  stoneCurb(q,flights,6.28,.53,'ochre',.24);
  if(outer)stoneCurb(q,flights,17.2,1.03,'rose',.46);
  for(let v of [6.28,11.93,17.25])stairMetal(q,flights,v,1.62,v===17.25?.46:.17);
  // 长梯外侧用低挡墙与石材扶手压边，间歇平台连到两翼。
  const a=q(first,23.3,gateRise+.27),b=q(last+1.24,23.3,.31);
  line([a,b],1.18,'#937b6d');line([rise(a,.32),rise(b,.32)],.56,'#f1d7bc');
  if(glow)for(let [d,,h] of flights)line([q(d,6.53,h+.19),q(d,17,h+.19)],.22,'#ffc377bb',glow)
 };
 lane(-near);poolTiles(p,flights);lane(near)
}
function gateTerrace(p){
 const h=gateRise,facing=p(1,0)[1]>p(0,0)[1],snow=season===3;
 function back(d,v,z=0){return p(-d,v,z)}
 const terrace=()=>{
  // 铺地置于叠水上端，四角与两侧主楼的底层相接。
  const plank=polygonAt(p,26.1,58,h),pave=snow?'#e1e4df':'#cb9d86';
  for(const v of [-28.97,28.97])wall(p(-13,v),p(13,v),h,'#926f66');
  polygon(plank,pave,'#f0d6bc',.31);
  for(let u=-12;u<=12;u+=2.44)line([p(u,-28.92,h),p(u,28.92,h)],.095,'#fbf1dba9');
  for(let v=-28;v<29;v+=2.64)line([p(-12.91,v,h),p(12.91,v,h)],.106,'#ffe4cfbf');
  for(let v of [-9.6,9.6]){
   for(let d of [-8.3,8.3])polygon(polygonAt(p,3.98,4.16,h+.04,d,v),snow?'#d4dfe0':'#9f6657','#fff1db',.23)
  }
  // 平台中央的小型四坡玻璃采光顶，远坡先画。
  const glass=polygonAt(p,10.37,11.3,h+.38),peak=p(0,0,h+3.62);
  roofBox(p,0,0,h,10.92,11.92,.45,['#625f5a','#55585c','#918f82']);
  for(const j of [0,1,2,3].sort((a,b)=>glass[a][1]+glass[(a+1)%4][1]-glass[b][1]-glass[(b+1)%4][1])){
   const a=glass[j],b=glass[(j+1)%4];
   polygon([a,b,peak],['#a1bec3','#648593','#44616c','#82a4ab'][j],'#d8e2d9',.26);
   for(let i=1;i<4;i++){
    line([mixPoint(a,b,i/4),peak],.134,'#dae1da');
    line([mixPoint(a,peak,i/4),mixPoint(b,peak,i/4)],.136,'#c8d5d1')
   }
  }
  for(let v of [-19.8,19.8]){
   const u=-5.32;
   roofBox(p,u,v,h+.1,6.9,6.5,.83,['#907969','#7e7168','#dfd4c4']);
   polygon(polygonAt(p,6.28,5.72,h+1,u,v),snow?'#d1dcd5':'#637943');
   for(let j=0;j<15;j++)oval(...p(u+cos(j*2)*2,v+sin(j*2)*2,h+1.37),.71,.43,snow?'#edf1ec':j%2?'#699248':'#b6b454');
   oval(...p(u+1,v+1,h+1.17),2.6,1.01,'#3d433c55');
   line([p(u,v,h+1.15),p(u,v,h+6.18)],.39,'#49332c');
   for(let j=0;j<16;j++){
    let a=j*1.661,t=.4+j*.35,r=1.72-.25*t;
    const s=p(u+cos(a)*r,v+sin(a)*r,h+3.3+t);
    oval(...s,r*.82+.51,1.23,snow?'#c0d5ce':j%3?'#43694a':'#68884b')
   }
  }
 };
 if(facing){axisHalf(back,innerFlights);terrace();axisHalf(p,eastFlights)}
 else{axisHalf(p,eastFlights);terrace();axisHalf(back,innerFlights)}
}
function stairPools(){
 const p=axisPool;
 gateTerrace(p);
 for(let s of [-1,1]){
  for(let j=0;j<5;j++){
   let u=70.2+j*5.74,v=s*13.4;
   roofBox(p,u,v,.1,3.9,4,1.24,['#aa6042','#86493b','#e2a079']);
   oval(...p(u,v,1.55),1.97,1.23,'#6e9839');
   for(let i=-1;i<=1;i++)oval(...p(u+i*.86,v,1.91),.64,.54,i?'#ec951f':'#fae272')
  }
 }
}

