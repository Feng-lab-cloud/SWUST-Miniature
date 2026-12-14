function sunCastTexture(layer,L,w,h,k){
 let mat=slab(layer.area,k,true);
 const {blocks,crowns,poles}=layer.solar;
 const {dx,dy}=L;
 // 平移轮廓再把对应边连接起来。每个四边形同向，复杂楼基保留凹陷。
 mat.fillStyle='#101426';
 for(let [poly,H] of blocks){
  const vx=dx*H,vy=dy*H;
  mat.beginPath();
  let last=poly[poly.length-1];
  for(let point of poly){
   let x=last[0],y=last[1],u=point[0],v=point[1];
   if((u-x)*vy-(v-y)*vx>0){
    mat.moveTo(x,y);mat.lineTo(u,v);mat.lineTo(u+vx,v+vy);mat.lineTo(x+vx,y+vy)
   }else{
    mat.moveTo(x,y);mat.lineTo(x+vx,y+vy);mat.lineTo(u+vx,v+vy);mat.lineTo(u,v)
   }
   mat.closePath();last=point
  }
  mat.fill();
  mat.beginPath();for(let a of poly)mat.lineTo(a[0]+vx,a[1]+vy);
  mat.closePath();mat.fill()
 }
 for(let [poly,z,hole] of layer.solar.roofs){
  // 曲面屋盖的边界含逐点高度，平屋面只需平移一次轮廓。
  const top=path(z===0?poly.map(([x,y,h=0])=>[x+dx*h,y+dy*h]):poly);top.closePath();
  if(hole){let [x,y,r,s,a]=hole;const gap=new Path2D();gap.ellipse(x,y,r,s,a,0,TAU);top.addPath(gap)}
  mat.save();mat.translate(dx*z,dy*z);mat.fill(top,'evenodd');mat.restore()
 }
 const phi=atan2(dy,dx),q=hypot(dx,dy),cs=cos(phi),sn=sin(phi);
 if(!layer.mini){
  for(let i=0;i<poles.length;i+=3){
   let x=poles[i],y=poles[i+1],z=poles[i+2],a=x+dx*z,b=y+dy*z;
   line([[x,y],[a,b]],z>20?2.66:.65,'#213849b6',mat);
   oval(a,b,z>20?7.6:.89,z>20?4.9:.49,'#27374bbe',phi,mat)
  }
 }
 const close=!layer.mini&&k>=1.2;
 for(let i=0;i<crowns.length;i+=5){
  let x=crowns[i],y=crowns[i+1],r=crowns[i+2],h0=crowns[i+3],kind=crowns[i+4];
  let z=h0*(kind===5?.45:.525),xx=x+dx*z,yy=y+dy*z;
  const a=hash(floor(97*x+17*y));
  const leanX=dx*(.73+.11*a),leanY=dy*(.73+.11*a);
  // 枝干与冠幅使用同一投影，低太阳时能看到细长树干和枝叶间的漏光。
  if(q>.33){
   line([[x,y],[xx,yy]],max(close?.84:1,r*(.14+.07*a)),'#16222ad8',mat);
   if(close){
    let b=[x+leanX*h0*.31,y+leanY*h0*.31];
    line([b,[xx+sn*r*.66,yy-cs*r*.56]],.52,'#142b31b4',mat);
    line([b,[xx-sn*r*.53,yy+cs*r*.45]],.55,'#142b31c9',mat)
   }
  }
  if(!close){oval(xx,yy,(1.12+.56*q)*r,(.56+.14*abs(dy))*r,'#101d28c4',phi,mat);continue}
  const seed0=floor(113*x+73*y);
  const rw=r*(.93+.57*q),rh=r*(.52+.29*abs(dy));
  oval(xx,yy,rw*.73,rh*.81,'#152339ac',phi,mat);
  let n=kind===5?8:12;
  for(let j=0;j<n;j++){
   let t=TAU*j/n+a*.25,f=hash(seed0+j*49),fj=hash(seed0+7*j);
   let u=rw*cos(t)*(.47+fj*.32),v=rh*sin(t)*(.59+f*.21);
   if(kind===5)v*=1.0-u/(2*rw);
   oval(xx+u*cs-v*sn,yy+v*cs+u*sn,rw*(.17+f*.19),rh*(.17+fj*.25),'#182338ab',phi,mat)
  }
 }
 let sharp=mat.getImageData(0,0,w,h).data;
 // 缩放两次形成半影，避免树冠周围出现硬黑轮廓。
 let half=use(makeCanvas(max(1,round(w/2.84)),max(1,round(h/2.84))),true);
 half.imageSmoothingEnabled=true;
 half.drawImage(mat.canvas,0,0,half.canvas.width,half.canvas.height);
 mat.resetTransform();mat.imageSmoothingEnabled=true;mat.globalCompositeOperation='copy';
 mat.drawImage(half.canvas,0,0,w,h);
 let soft=mat.getImageData(0,0,w,h).data;
 mat.canvas.width=1;half.canvas.width=1;
 return [sharp,soft]
}
// 把直射光、天光与建筑朝向写入两层低分辨率光照图。乘色层保留窗框与草叶的明暗，
// 滤色层只补蓝天散射、暖色轮廓光和背光的空气颜色。全夜时只保留蓝紫环境光。
function solarMaps(layer,L){
 const {data,area,mq}=layer,{width:w,height:h,data:p}=data;
 const m=use(makeCanvas(w,h)),s=use(makeCanvas(w,h)),a=m.createImageData(w,h),b=s.createImageData(w,h);
 const visibility=new Uint8Array(w*h);
 const M=a.data,B=b.data,{n,gold:g,sun,dusk,z,ux,uy,haze}=L;
 let [hard,soft]=sun>.012?sunCastTexture(layer,L,w,h,mq):[null,null];
 const day=(1-n),noon=1-g;
 const cold=season===3?.91:1,wet=weather===1?.49:0;
 const vxy=Math.sqrt(max(.001,1-z*z)),sx=ux*vxy/124,sy=uy*vxy/124,sz=z/255;
 const evening=L.am?.77:1;
 const low=(.68+.32*(1-z));
 const mr=255-191*n-29*haze-13*dusk,mg=255-172*n-14*haze-g*36-25*dusk,mb=255-145*n-4*haze-g*(60+19*evening)-2*dusk;
 const br=3+5*n+9*dusk, bg=3+10*n+2*dusk, bb=2+26*n+22*dusk+wet*13;
 const rimOffset=4*(round(ux*mq*1.08)+w*round((.78*uy-.4)*mq));
 for(let i=0;i<p.length;i+=4){
  const covered=p[i+3]/255;
  const x=p[i],y=p[i+1],z0=p[i+2],leaf=x!==128&&z0!==14&&z0>16;
  const cap=covered>0&&x===128&&y===128&&z0===255;
  const norm=(x-128)*sx+(y-128)*sy+z0*sz;
  const illum=cap?.685+z*.3:clamp(norm+(leaf?.09:.025));
  let shadow=hard?(.63*hard[i+3]+.37*soft[i+3])/255:0;
  visibility[i>>2]=round((1-shadow)*255);
  let away=covered*(1-illum);
  let shade=((1-covered)*shadow+away*(z0<39?.76:.68))*sun;
  let lit=day*sun*((1-covered)*(1-shadow)+covered*illum);
  let bounce=covered*(1-z0/255);
  const deep=shade*(.92+.14*g)*cold;
  const rim=covered>0&&rimOffset&&p[i+rimOffset+3]<70?covered:0;
  const gleam=((cap?.31:leaf?.22:0)*lit+rim*sun*1.53)*(.35+.91*g);
  const shine=lit*(cap?1.15:1);
  M[i]=mr-deep*(114+27*g)-bounce*(10+10*n);
  M[i+1]=mg-deep*(91+10*g)-bounce*(9+5*n)+gleam*11;
  M[i+2]=mb-deep*(42-24*g)-bounce*(7+8*n)+shade*14;
  M[i+3]=255;
  B[i]=br+shade*(6+8*g)+shine*(7+g*47+3*low)+gleam*82;
  B[i+1]=bg+shade*(11+2*g)+shine*(6+g*20)+gleam*39;
  B[i+2]=bb+shade*(22+g*17)+shine*3+gleam*8;
  B[i+3]=255
 }
 m.putImageData(a,0,0);s.putImageData(b,0,0);
 return {mul:m.canvas,sky:s.canvas,visibility}
}

// 同一份光照算法供离线海报、兼容模式、底图线程和动态光影线程使用。
// 图片可直接移交给主线程，避免把数百万个颜色分量重新拷贝回画布。
function lightTick(layer,L,m){
 const step=layer.mini?12:L.sun>.2?3:2;
 return L.n>.999&&L.dusk<.002&&L.gold<.001?-1:round(m/step)*step
}
function lightKey(m,s=season,w=weather){return s+'-'+w+'-'+m}
function castTime(layer,m){
 const L=sunState(m<0?0:m,season,weather);
 const maps=solarMaps(layer,L);
 return {...maps,minute:m,key:lightKey(m)}
}
function sendLight(maps,list){
 maps.mul=maps.mul.transferToImageBitmap();maps.sky=maps.sky.transferToImageBitmap();
 list.push(maps.mul,maps.sky,maps.visibility.buffer);return maps
}

// 时间滑杆连续变动时，复用一次缩采样的遮挡图。松手后用完整分辨率和树冠分枝精算。
// 这里只改光照图的采样率，底图、相机、人物和碰撞网格保持原来的精度。
function previewScene(scene){
 const {area,mq,data,solar,mini}=scene;
 const step=2;
 const k=mq/step;
 const width=ceil(area.w*k),height=ceil(area.h*k);
 const reduced=new ImageData(width,height);
 const source=new Uint32Array(data.data.buffer),dest=new Uint32Array(reduced.data.buffer);
 for(let j=0,l=0;j<height;j++){
  let i=min(j*step+1,data.height-1)*data.width;
  for(let x=0;x<width;x++)dest[l++]=source[i+min(x*step+1,data.width-1)]
 }
 return {area,mq:k,data:reduced,solar,mini,preview:true}
}
function sunlightWorker(){
 let scene=null,preview=null;
 self.onmessage=({data:r})=>{
  try{
   if(r.scene){scene=r.scene;preview=null}
   season=r.s;weather=r.w;
   const t=performance.now(),list=[];
   const target=r.preview?(preview??=previewScene(scene)):scene;
   const frame=sendLight(castTime(target,r.m),list);
   if(r.preview){frame.preview=true;frame.mq=target.mq;frame.key+='~'}
   self.postMessage({frame,elapsed:performance.now()-t},list)
  }catch(e){self.postMessage({error:String(e.message)})}
 }
}
