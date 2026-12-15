// 建筑。用投影后的两条局部轴构成立面、屋顶和檐口。所有高度均为示意。
const rise=(a,h)=>[a[0],a[1]-h],shift=(a,x,y)=>[a[0]+x,a[1]+y];
const sides=[
 // 向阳面、背阳面、窗间墙、女儿墙、屋面、裙墙
 ['#f6dbb8','#ae9184','#ce8860','#ffefcf','#c79d82','#ad6947'],
 ['#f8e4cd','#afab9f','#e4c898','#fff1d8','#c6b7a0','#c69972'],
 ['#efcfb1','#978c8a','#c36d4e','#ffe4bb','#b95c43','#ad5940'],
 ['#e9e2cd','#999999','#a4b5af','#fff0da','#809796','#687c83'],
 ['#f3ddc5','#908e8c','#bc9786','#fff0d7','#94a1af','#a8755f'],
 ['#f1bd96','#a0685b','#b8553f','#ffe1ac','#d9875e','#884c42'],
 ['#cce1dc','#799699','#629099','#fff2d1','#54a2b1','#5b7273'],
 ['#e4c8bd','#ad8c8a','#c17c76','#ffe7ca','#c38f8a','#8f6257']
];
function project(x,y,r){let a=cos(r),b=sin(r);return (u,v,z=0)=>[x+u*a-v*b,y+.578*(u*b+v*a)-z]}
function polygonAt(p,w,d,z=0,u=0,v=0){return [p(u-w/2,v-d/2,z),p(u+w/2,v-d/2,z),p(u+w/2,v+d/2,z),p(u-w/2,v+d/2,z)]}
function wall(A,B,h,f,h0=0){
 let q=[rise(A,h0),rise(B,h0),rise(B,h),rise(A,h)];
 polygon(q,f);wallDirection(q,A,B);return q
}
function shadeGround(base,h){baseContact(base,h)}
function facade(a,b,h,floors,pal,lit,wide,style,accent){
 const t=(i,z)=>rise(mixPoint(a,b,i),z),len=hypot(b[0]-a[0],(b[1]-a[1])/.578);
 let n=max(1,round(len/(style==='glass'?3.3:style==='dorm'?4.2:4.6)));
 const full=quality>=1.4,deep=quality>2.55,glass=style==='glass',rail=style==='dorm'&&wide;
 let base=lit?pal[0]:pal[1],trim=lit?pal[3]:'#d2c1ab',recess=lit?pal[2]:pal[5];
 let outside=wall(a,b,h,base);
 occlude(outside);line([a,b],1.2,'#5b4c4c');wall(a,b,1.55,pal[5]);
 if(!wide&&n<4&&style!=='glass'){
  wall(t(.32,0),t(.68,0),h-.4,lit?pal[2]:'#71646a');
  for(let j=0;j<floors;j++){let z=1.6+j*(h-1)/floors;wall(t(.39,0),t(.61,0),z+1.9,'#4f6471',z);line([t(.36,z),t(.65,z)],.38,trim)}
  return
 }
 const floorH=(h-1)/floors;
 if(accent&&wide){wall(t(.38,0),t(.57,0),h,pal[5]);wall(t(.4,0),t(.55,0),h,pal[2])}
 for(let j=0;j<floors;j++){
  let z=1+j*floorH,top=z+floorH,low=z+floorH*(glass?.07:.19),high=z+floorH*(glass?.95:.81);
  if(quality<1.35){
   wall(t(.025,0),t(.975,0),high,lit?'#617281':'#4c5866',low);
   for(let k=1;k<n;k++){line([t(k/n,low),t(k/n,high)],.88,base);if(glow&&rand()<.33)light(...t((k-.82)/n,high-.4),1.63,1.85)}continue
  }
  if(rail||glass||style==='gallery')wall(t(.03,0),t(.97,0),top-.52,lit?'#8f6b57':'#625a62',z+.44);
  for(let i=0;i<n;i++){
   let l=(i+(glass?.045:rail?.08:.16))/n,r=(i+(glass?.955:rail?.92:.84))/n,mid=(l+r)/2;
   let window=pick(lit?['#455569','#537180','#4a626f','#6e8a91']:['#344459','#404d61','#505667','#3a465a']);
   let warm=rand()<.36;
   if(!wide&&n>3&&i===0){wall(t(l,0),t(r,0),high,recess,low);continue}
   wall(t(l,0),t(r,0),high,window,low);
   if(full){
    line([t(l,high),t(r,high)],.4,'#373947a0');
    line([t(l,low),t(r,low)],.45,trim);
    if(deep||glass)line([t(mid,low),t(mid,high)],.26,lit?'#cbc5ae':'#8a9193');
    if(i%3===0||deep)line([t(l,high-.6),t(mid,high-.6)],.54,'#acf0f054')
   }
   if(glow&&warm){
    const shade=pick(['#ffcd72','#ffdd87','#ffd19d','#ffd988','#f7cea0','#f5efc0']);
    polygon([t(l,high-.28),t(r,high-.28),t(r,low+.12),t(l,low+.12)],shade,null,0,glow);
    if(deep)line([t(mid,low),t(mid,high)],.3,'#bd824f',glow)
   }
   if(rail&&j>0&&full&&rand()<.17){
    let [x,y]=t(l,z+1.9);rect(x,y,1.6,1.65,pick(['#dc6650','#fdf5be','#599ca5','#f7a283','#b36976']));
   }
  }
  if(rail||glass||style==='gallery'){
   line([t(0,z+.5),t(1,z+.5)],1,lit?'#e6b178':'#74646a');
   line([t(0,z+.87),t(1,z+.87)],.45,trim);
   if(rail)line([t(0,z+1.5),t(1,z+1.5)],.25,'#d6c1a7');
  }
  if(style==='rib'||(wide&&style==='dorm'))for(let k=0;k<=n;k+=3)line([t(k/n,z),t(k/n,top)],.76,trim)
 }
 if(wide&&len>=25&&style!=='shed'){
  let u=accent?.475:.5;
  wall(t(u-.067,0),t(u+.067,0),3.8,'#3b4456');line([t(u-.098,4.3),t(u+.098,4.3)],1.8,lit?'#d56c42':'#914a3f');line([t(u-.105,5),t(u+.105,5)],.63,'#ffeac1');
  line([t(u-.075,.4),t(u+.075,.4)],1.1,'#dfc8a4');if(glow){let [x,y]=t(u,3.5);halo(x,y,4,'#ffa745');light(x-.8,y,1.6,.55)}
 }
 line([rise(a,h-.8),rise(b,h-.8)],1.4,'#66505488');
 line([rise(a,h),rise(b,h)],.71,trim);
}
function roofBox(p,x,y,z,w,d,h,palette=['#a7998e','#757275','#eee0c3']){
 const bottom=polygonAt(p,w,d,z,x,y),top=bottom.map(a=>rise(a,h));
 for(let i=0;i<4;i++){let A=bottom[i],B=bottom[(i+1)%4];if(A[0]>B[0])wall(A,B,h,i%2?palette[1]:palette[0])}
 polygon(top,palette[2])
}
function block(x,y,w,d,fl,r=0,theme=0,style='rib',opts={}){
 const p=project(x,y,r),h=opts.h||fl*4.24+1.6,base=polygonAt(p,w,d),sz=(w+d)*.52+10,pal=style==='tile'&&theme===2?sides[theme].map((v,i)=>i>=4?color(v,'#ecc493',hash(round(x*7+y*2))*.38):v):sides[theme],top=base.map(a=>rise(a,h));
 let depth=opts.depth??max(...base.map(a=>a[1]));const steep=style==='tile',small=style==='shed';
 const body=item(x,y-h*.43,sz,sz*.65+h,()=>{
  for(let i=0;i<4;i++){
   let a=base[i],b=base[(i+1)%4];
   if(a[0]<b[0]-.08||abs(a[0]-b[0])<.08)continue;
   let lit=(a[1]-b[1])>-.05;
   facade(b,a,h,fl,pal,lit,i%2===0,style,theme===0||theme===5)
  }
  occlude(top);
  polygon(polygonAt(p,w+.5,d+.65,h),pal[3],'#816f624b',.45);
  let roof=season===3?'#e1e7e0':pal[4];
  if(steep||small){
   let a=p(-w*.5,0,h+min(3,d*.2)),b=p(w*.5,0,h+min(3,d*.2));
   polygon([top[0],top[1],b,a],season===3?'#f4f4ee':opts.slopeLight||pal[4]);
   polygon([top[2],top[3],a,b],season===3?'#c8d6d8':opts.slopeShade||pal[5]);
   if(quality>1.2)for(let i=1;i<w;i+=1.5){let t=i/w;line([mixPoint(top[2],top[3],t),mixPoint(b,a,t),mixPoint(top[1],top[0],t)],.35,'#ffedc445')}
   line([a,b],.9,pal[3]);line([top[2],top[3]],.45,'#ffe4b4');
   if(steep&&w>16&&quality>1.18){
    let k=hash(round(x*2)+round(y*11));
    if(k<.48){
     const u=w*(k-.23);
     polygon([p(u-3,1,h+2.7),p(u+3,1,h+2.7),p(u+3,5,h+1.36),p(u-3,5,h+1.36)],'#527585','#e8c59a',.35);
     for(let j=-2;j<=2;j+=2)line([p(u+j,1,h+2.7),p(u+j,5,h+1.36)],.22,'#c3dde3')
    }
    if(k>.56)roofBox(p,-w*.26,0,h+2.1,2,2,1.8);
   }
   if(steep)for(let s of [-1,1])polygon([p(s*w*.5,-d*.5,h),p(s*w*.5,d*.5,h),s===1?b:a],pal[2]);
  }else{
   const inner=polygonAt(p,w-2,d-2,h);
   polygon(inner,roof);line([inner[3],inner[0],inner[1]],.64,'#40394452');
   if(quality>1.1){
    for(let i=-w/2+4;i<w/2-1;i+=4)line([p(i,-d/2+1,h),p(i,d/2-1,h)],.32,'#ffedd648');
    if(fl>=2&&w>=22&&d>=8){
     let sign=r>.1?-1:1;
     for(let k=0;k<(w>48?2:1);k++){
      let u=(k===1?-1:1)*w*.31*sign;
      polygon(polygonAt(p,6,4,h,u+1.6,1.1),'#51414873');roofBox(p,u,0,h,5.5,4.1,2);
      roofBox(p,u-.5,0,h+2,2,1.4,.5,['#766a61','#64575b','#a5b3ae'])
     }
     if(style==='dorm'||theme===4||theme===1){
      let count=min(5,floor(w/9));
      for(let i=0;i<count;i++){
       let u=(i-(count-1)/2)*3;
       roofBox(p,u,-1,h,2,2.1,1.25,['#695f55','#5d6063','#c8c5b8']);let [x,y]=p(u,-1,h+1.25);oval(x,y,.64,.36,'#65747b')
      }
     }
     if(style==='glass'||style==='rib'&&w>42){
      polygon(polygonAt(p,w*.31,d*.42,h+.6),season===3?'#c8e3e5':'#53808a');
      for(let k=-w*.15;k<w*.155;k+=2.4)line([p(k,-d*.21,h+.6),p(k,d*.21,h+.6)],.33,'#d7e8d8');
      line([p(-w*.15,0,h+.6),p(w*.15,0,h+.6)],.41,'#bad5d3');
     }
    }
   }
  }
 },depth,base,()=>shadeGround(base,h));
 body.actualHeight=h;body.volume={x,y,w,d,fl,r,theme,style}
}
function wing(x1,y1,x2,y2,d,fl,theme,style,opts){
 let dx=x2-x1,dy=(y2-y1)/.578;block((x1+x2)/2,(y1+y2)/2,hypot(dx,dy),d,fl,atan2(dy,dx),theme,style,opts)
}
function wings(pts,d,fl,theme,style='rib'){
 for(let j=1;j<pts.length;j++){let a=pts[j-1],b=pts[j];wing(...a,...b,d,fl,theme,style)}
}
function drum(x,y,rx,ry,h,theme=1,style='solid',r=0,order=y+ry){
 const pal=sides[theme],p=(a,z=0)=>[x+rx*cos(a)*cos(r)-ry*sin(a)*sin(r),y+rx*cos(a)*sin(r)+ry*sin(a)*cos(r)-z];
 const base=range(0,TAU,30,a=>p(a));
 item(x,y-h/2,rx+5,ry+h+8,()=>{
  let a0=atan2(-ry*sin(r),rx*cos(r));
  const band=(start,end,z1,z2)=>[...range(start,end,32,a=>p(a,z1)),...range(end,start,32,a=>p(a,z2))];
  occlude(band(a0,a0+PI,0,h));
  for(let k=0;k<24;k++){
   let a=a0+k*PI/24,b=a0+(k+1)*PI/24;
   wall(p(a),p(b),h,color(pal[5],pal[0],.1+.82*clamp((k-2)/19)));
  }
  if(style!=='solid')for(let z=.8;z<h-1;z+=4.2){
   let hi=min(h-.55,z+3.1);
   polygon(band(a0,a0+PI,z,hi),'#465c6a');
   for(let i=0;i<20;i++){
    let a=a0+i*PI/20;line([p(a,z),p(a,hi)],.46,pal[3]);
    if(glow&&rand()<.4)polygon([p(a+.03,z),p(a+.13,z),p(a+.13,hi),p(a+.03,hi)],'#ffcc76',null,0,glow)
   }
   line(range(a0,a0+PI,24,a=>p(a,hi)),.59,pal[3])
  }
  else for(let k=0;k<7;k++){
   let a=a0+PI*.42+k*.09;
   line([p(a,1),p(a,h*.54)],.74,'#694942')
  }
  ballMask(x,y-h,rx,ry,r);
  oval(x,y-h,rx+.45,ry+.45,pal[3],r);oval(x,y-h,rx-.75,ry-.65,season===3?'#e0e7e4':pal[4],r);
  if(rx>11){c.save();c.translate(x,y-h);c.rotate(r);c.beginPath();c.ellipse(0,0,rx-.75,ry-.65,0,0,TAU);c.clip();
   for(let i=-rx-ry;i<rx+ry;i+=1.7)line([[i-ry,-ry],[i+ry,ry]],.33,'#ffffde5c');c.restore()}
 },order,base,()=>shadeGround(base,h)).actualHeight=h
}

