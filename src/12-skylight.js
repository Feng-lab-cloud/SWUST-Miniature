// 近看时段是局部设置。沿用地图的季节与六个时段，日光和灯火不写回地图时钟。
// 天穹、山峦、远处林带为衬景。明暗方向与场景坐标中的地面投影相反。
const studySkies=[
 // 天顶、远空、地平线、远山、地面乘色、暗部补色、水色、光源横纵位置、窗灯亮度
 ['#79b8d7','#ffdbbe','#ffe5a7','#587b8a','#ffe2c6','#183449','#50989d',.157,.65,.11],
 ['#61b8de','#bde5f6','#fdf8d8','#527f89','#fdfdfe','#060a0f','#4da5a5',.29,.16,0],
 ['#86c9e2','#d7ecdf','#fff1c9','#617d7c','#fff5de','#130f09','#519997',.754,.38,0],
 ['#636d9d','#ff9e74','#ffdb87','#614e71','#f5b592','#352031','#4c6979',.855,.72,.52],
 ['#233460','#886391','#fba988','#252d57','#847eb3','#211d3b','#244574',.827,.91,.91],
 ['#08152e','#153969','#71a3ba','#132344','#4e689a','#091a34','#142e4a',.168,.32,1]
];
const studioBuffers=new Map();
function studioBuffer(name,w,h,read=false){
 let g=studioBuffers.get(name);
 if(!g){
  g=use(makeCanvas(w,h),read);studioBuffers.set(name,g)
 }else if(g.canvas.width!==w||g.canvas.height!==h){
  g.canvas.width=w;g.canvas.height=h
 }else{
  g.resetTransform();g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,w,h)
 }
 g.lineJoin='round';g.lineCap='round';return g
}
function flushStudio(){
 for(const g of studioBuffers.values())g.canvas.width=1;
 studioBuffers.clear()
}
function studyDay(){
 const times=phaseMinutes();
 let idx=0;
 for(let j=1;j<6;j++)if(abs(minutes-times[j])<abs(minutes-times[idx]))idx=j;
 return idx
}
function studySkyData(w,h,ground,tilt,j,rear){
 const y=clamp(min(rear,ground-h*(.081+tilt*.37)),-h*.14,h*.83);
 const [top,mid,rim,hills,mul,sky,water,u,v,light]=studySkies[j];
 const beam=j===0||j===3;
 const x=u*w;
 const lowBar=w<566||h<361;
 const b=y<=0?y*v:max(min(y*.66,lowBar?65:81),y*v);
 return {j,y,top,mid,rim,hills,mul,sky,water,light,x,b,beam,night:j>=4,
  dx:[1.18,.28,-.61,-1.36,-.49,.36][j],dy:[.57,-.16,.37,.69,.38,.26][j]}
}
function studyBackdrop(g,w,h,A){
 const {j,x,b,y,top,mid,rim,hills,beam,night}=A;
 const air=g.createLinearGradient(0,0,0,max(y,.295*h));
 air.addColorStop(0,season===3&&!night?color(top,'#f1f3fe',.23):top);
 air.addColorStop(.62,mid);air.addColorStop(1,rim);
 rect(0,0,w,h,air,g);
 if(y<=0)return;
 g.save();
 if(night){
  const count=round((j===5?1:.41)*min(w*y/3300,190));
  for(let i=0;i<count;i++){
   const xx=hash(i*37+18)*w,yy=hash(i*77+8)*y*.72;
   const r=(i%17===0?1.38:.32+.71*hash(i+78));
   g.globalAlpha=(.95-.96*yy/y)*(.47+.53*hash(i*127+27));
   oval(xx,yy,r,r,'#fff5d2',0,g);
   if(i%17===0){rect(xx-.28,yy-2.87,.56,5.74,'#ffffe7',g);rect(xx-2.18,yy-.24,4.36,.48,'#ffffe7',g)}
  }
 }
 const sun=clamp(min(w,h)*.050,10,33),moon=j===5;
 if(j!==4){
  g.globalCompositeOperation='screen';g.globalAlpha=moon?.34:beam?.96:.56;
  halo(x,b,sun*(moon?4.6:9),moon?'#82c9ff':beam?'#ffbe5e':'#fff8dc',g,1);
  g.globalAlpha=moon?.77:.96;halo(x,b,sun*1.94,moon?'#bce3ff':'#ffffbf',g,1);
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  oval(x,b,sun*(moon?.54:1),sun*(moon?.54:1),moon?'#fff9dc':'#fffbd6',0,g);
  if(moon)for(let i=0;i<7;i++){
   const t=hash(71*i+68)*TAU,r=hash(i+42)*.41*sun;
   oval(x+r*cos(t),b+r*sin(t),sun*.084,sun*.072,'#e2d6b657',0,g)
  }
 }
 // 用相邻的细长云带打破渐变。月夜只保留地平线上的薄雾。
 for(let i=0;i<(moon?6:17);i++){
  const xx=hash(i+959)*w,yy=y*((moon?.53:.12)+hash(i*95+16)*(moon?.21:.61));
  const width=(.061+.157*hash(i+86))*w,height=(.003+.017*hash(i+9))*h;
  const tone=night?j===5?'#6b98b3':'#f7aa9c':beam?'#ffdaa6':'#fff5eb';
  for(let m=0;m<5;m++){
   g.globalAlpha=(moon?.046:beam?.168:.124)*(.42+hash(i*6+m));
   const px=xx+(hash(i*467+m+54)-.5)*width*.79,py=yy-height*hash(i+m+313);
   const r=width*(.1+.28*hash(281*i+m));
   oval(px,py,r,height*(.13+.36*hash(i+4*m)),tone,-.03,g)
  }
 }
 g.globalAlpha=1;
 for(let i=0;i<4;i++){
  g.fillStyle=color(rim,hills,[.36,.58,.78,.95][i]);
  g.beginPath();g.moveTo(-1,h);
  for(let m=0;m<=200;m++){
   const u=m/200,a=(.141-i*.027)*(.82+.32*cos(u*9.54+i*4.91)+.21*cos(u*23-2.36*i));
   const r=y-h*(a+.012*sin(62*u+i*1.72)+.007*hash(m+61*i));
   g.lineTo(u*(w+2)-1,r)
  }
  g.lineTo(w+1,h);g.closePath();g.fill()
 }
 for(let m=0;m<240;m++){
  const xx=hash(m*139+277)*w,r=hash(m+384),z=(.009+hash(m*16+55)*.037)*h;
  g.fillStyle=night?color(hills,'#07172c',r*.65):color(hills,season===3?'#a6cacc':'#a3b358',r*.65);
  g.beginPath();g.ellipse(xx,y+.006*h,z*(.26+.37*r),z,0,0,TAU);g.fill();
  if(night&&m%8===3){
   g.globalAlpha=.3+.62*r;rect(xx,y-z*.7,1.65,1.24,'#ffda87',g);g.globalAlpha=1
  }
 }
 g.restore()
}
function studyPlain(g,w,h,{y}){
 const snow=season===3,ground=g.createLinearGradient(0,y,0,h);
 ground.addColorStop(0,snow?'#e9f0eb':'#b3bb79');ground.addColorStop(.18,snow?'#f8f6f1':'#ded8b6');
 ground.addColorStop(.47,'#f4e8cf');ground.addColorStop(1,'#d6c7aa');
 rect(0,y,w,h-y+1,ground,g)
}

// 读取由现有墙体顶点写出的朝向图。圆墙的每一段按各自的朝向受光。
// 仅在小画布上计算明暗差异，窗台、细栏杆与台阶始终由高分辨率画布绘制。
function studyNormals(g,n,A,w,h){
 const W=n.canvas.width,H=n.canvas.height;
 const data=n.getImageData(0,0,W,H),a=data.data;
 const {j,dx,beam}=A;
 const sx=-dx*.64,sy=j===1?-.15:-.36,sz=j===1?.94:beam?.19:.54;
 for(let k=0;k<a.length;k+=4){
  const alpha=a[k+3];if(!alpha)continue;
  const light=(a[k]-128)*sx/124+(a[k+1]-128)*sy/124+a[k+2]*sz/255;
  if(light>0){
   a[k]=255;a[k+1]=beam?199:237;a[k+2]=beam?116:183;
   a[k+3]=alpha*light*(beam?.53:.23)
  }else{
   a[k]=j===3?24:19;a[k+1]=36;a[k+2]=83;
   a[k+3]=alpha*(-light)*(beam?.54:.32)
  }
 }
 n.putImageData(data,0,0);
 g.drawImage(n.canvas,0,0,w,h)
}
function gradeStudy(ctx,ink,A,w,h,dpi){
 const {x,b,j,mul,sky,night,beam}=A;
 const grade=studioBuffer('color',ink.canvas.width,ink.canvas.height);
 grade.save();grade.scale(dpi,dpi);
 grade.drawImage(ink.canvas,0,0,w,h);
 grade.globalCompositeOperation='multiply';
 const base=grade.createLinearGradient(0,0,0,h);
 base.addColorStop(0,color(mul,'#bde3ff',night?.24:.12));
 base.addColorStop(.5,mul);base.addColorStop(1,color(mul,'#171f4e',night?.14:.08));
 rect(0,0,w,h,base,grade);
 grade.globalCompositeOperation='screen';grade.globalAlpha=night?.77:beam?.54:.42;
 rect(0,0,w,h,sky,grade);
 grade.globalAlpha=1;grade.globalCompositeOperation='source-over';
 if(mask)studyNormals(grade,mask,A,w,h);
 if(beam||j===4){
  const band=grade.createLinearGradient(0,0,w,0);
  const hot=j===4?'#ff947b':j===0?'#ffb87a':'#ff9441';
  band.addColorStop(0,hot+(j===0?'a0':'00'));band.addColorStop(.51,hot+'03');band.addColorStop(1,hot+(j===0?'00':'b0'));
  grade.globalCompositeOperation='screen';grade.globalAlpha=j===4?.36:.51;rect(0,0,w,h,band,grade);
 }
 grade.globalAlpha=1;grade.globalCompositeOperation='destination-in';
 grade.drawImage(ink.canvas,0,0,w,h);grade.restore();
 ctx.drawImage(grade.canvas,0,0,w,h);
 ctx.save();ctx.globalCompositeOperation='screen';
 if(b>0&&(beam||j===4)){
  ctx.globalAlpha=j===4?.27:.53;halo(x,b,min(h,w)*.53,j===0?'#ffcc72':'#ff9247',ctx,.89)
 }
 if(glow){
  // 两层柔光只采样窗格、檐口和台灯本身，保留灯光在墙上的精确边界。
  let img=glow.canvas;
  for(let i=0;i<3;i++){
   const a=studioBuffer('blur'+i,max(1,round(img.width/3)),max(1,round(img.height/3)));
   a.imageSmoothingEnabled=true;a.imageSmoothingQuality='medium';
   a.drawImage(img,0,0,a.canvas.width,a.canvas.height);img=a.canvas;
   if(i){ctx.globalAlpha=A.light*(i===2?.55:.235);ctx.drawImage(img,0,0,w,h)}
  }
  ctx.globalAlpha=A.light*.52;ctx.drawImage(glow.canvas,0,0,w,h);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=A.light*.39;
  ctx.drawImage(glow.canvas,0,0,w,h)
 }
 ctx.restore()
}
// 沿着两侧实际通廊、看台边界和水池内缘布光，位置随几何一起投影。
function studyPathLight(p,type){
 if(!glow)return;
 const bulb=(u,v,z,scale=1,tone='#ffb458')=>{
  const pt=p(u,v,z),r=scale*(p.factor?p.factor(u,v):1);
  glow.save();glow.globalAlpha=.68;halo(...pt,2.65*r,tone,glow,.43);glow.restore();
  oval(...pt,.23*r,.15*r,'#fff2c4',0,glow)
 };
 if(type==='watersteps'){
  for(let side of [-1,1]){
   for(let d of [14.2,24.5,34.75,45.2,55.6,64]){
    bulb(d,side*16.81,axisLevel(d,16.81)+.33);
    bulb(d,side*5.7,axisLevel(d,5.7)+.08,.62,'#82eeff')
   }
  }
 }else if(type==='dance'){
  for(let j=0;j<13;j++){
   const a=lerp(danceStart+.12,danceEnd-.12,j/12);
   bulb(36*cos(a),36*sin(a),.33)
  }
  for(const a of danceGaps)for(let r of [16.21,22.3,29.66]){
   bulb(r*cos(a+.067),r*sin(a+.067),danceLevel(r,a+.067)+.15,.66)
  }
 }else if(type==='library'){
  for(let x of [-28,-16,16,28])bulb(x,33,.38,1.48)
 }
}

// 窗内光线从顶灯向窗台递减。按门窗的实际两端投影，保留窗框与上下分格。
function studioWindow(a,b,h){
 const span=abs(b[0]-a[0]);
 if(span<.028||h<.028)return;
 const g=glow,k=hash(9353+g.pane++*2437),tone=k>.84?'#e5f8fb':k>.33?'#fff0b4':'#ffca76';
 const P=(t,z)=>rise(mixPoint(a,b,t),z*h);
 const lantern=g.createLinearGradient(...P(.5,1),...P(.5,0));
 lantern.addColorStop(0,tone+'ac');lantern.addColorStop(.17,tone+'fc');
 lantern.addColorStop(.74,k>.84?'#d4f7ffb8':'#ffbf6cca');
 lantern.addColorStop(1,k>.84?'#93bdde62':'#f8833e72');
 const shape=[a,b,P(1,1),P(0,1)];
 polygon(shape,lantern,null,0,g);
 g.save();
 g.globalCompositeOperation='destination-out';
 if(span>1.9){
  const count=span>4.2?3:2;
  for(let j=1;j<count;j++)line([P(j/count,.01),P(j/count,.995)],.094,'#000e',g)
 }
 if(h>1.67)line([P(.005,.742),P(.995,.742)],.082,'#000a',g);
 g.restore();
 if(h>.94&&span>.74)line([P(.16,.865),P(.85,.865)],.075,'#fffce3',g)
}
// 维持坡脚铺地的尺度，补足低机位时前景中的砖缝、暗边、树影与零星落叶。
function studioPaving(dest,A,type,w,h,edge,scale,slope){
 if(type==='lake'||type==='library'||edge>h||slope>.56)return;
 const y=max(A.y,edge-min(22,(h-edge)*.22)),depth=h-y;
 if(depth<2)return;
 const scaleFactor=clamp(dest.canvas.width/w,1,1.5);
 const g=studioBuffer('paving',ceil(w*scaleFactor),ceil(depth*scaleFactor));
 const tile=clamp(scale*4.64,w*.033,w*.16);
 const pitch=clamp(slope*1.32,.085,.47);
 const u=w*.5,stretch=min(.73,depth/max(10,h)*1.46);
 g.save();g.scale(scaleFactor,scaleFactor);g.translate(0,-y);
 const gradient=g.createLinearGradient(0,y,0,h);
 const snow=season===3;
 gradient.addColorStop(0,snow?'#e1e3dc':'#c4b49d');
 gradient.addColorStop(.16,snow?'#f0eee5':'#ded3bd');
 gradient.addColorStop(1,snow?'#e5edf1':'#d9c7ae');
 rect(0,y,w,depth,gradient,g);
 const start=max(.8,tile*pitch);
 const count=ceil(w/tile*.5)+1;
 for(let i=-count;i<=count;i++){
  const a=i*tile;
  line([[u+a,y],[u+a*(1+stretch),h]],.68,'#664e442d',g)
 }
 let row=0;
 for(let top=y;top<h;row++){
  const r=(top-y)/depth,bottom=top+start*(.74+r*stretch);
  const s=1+stretch*r,t=1+stretch*(bottom-y)/depth;
  for(let i=-count;i<count;i++){
   const a=i*tile,b=a+tile,shade=hash(i*732+row*718);
   if(shade>.53)continue;
   polygon([[u+a*s,top],[u+b*s,top],[u+b*t,bottom],[u+a*t,bottom]],shade>.22?'#5c3e3808':'#fffbe51b',null,0,g)
  }
  rect(0,top,w,.76,'#665f5646',g);rect(0,top+.76,w,.88,'#fffbe050',g);
  top=bottom
 }
 // 两侧的树荫落到近处，中央台阶及出入口始终留空。
 for(let s of [-1,1]){
  const x=s<0?0:w;
  g.globalAlpha=A.night?.21:.41;
  for(let j=0;j<8;j++){
   const f=hash(s*21+j),r=hash(s*965+j*74);
   const cx=x-s*w*(.017+f*.177),cy=y+depth*r;
   const dx=clamp(depth*1.45,w*.034,w*.153);
   const a=g.createRadialGradient(cx,cy,0,cx,cy,dx);
   a.addColorStop(0,'#26355a82');a.addColorStop(1,'#3c425600');
   rect(cx-dx,cy-dx,dx*2,dx*2,a,g)
  }
  for(let j=0;j<240;j++){
   const r=hash(j*3393+s*29),a=hash(j*61+s*947);
   const xx=x-s*w*r*r*.255,yy=y+depth*a;
   const d=hash(j*127+s*742);
   oval(xx,yy,w*(.002+d*.019),depth*(.008+d*.029),j%4?'#142f4b26':'#fffcdb57',s*.12,g)
  }
 }
 g.globalAlpha=1;
 if(!snow)for(let j=0;j<34;j++){
  const x=w*hash(j*121+124),p=hash(79*j+412);
  if(abs(x-w*.5)<w*.24&&j%3)continue;
  const s=.81+hash(671*j+18),k=clamp(w/888,.58,1.26)*s;
  const v=y+depth*p;
  oval(x+.56*k,v+.31*k,2.63*k,.86*k,'#3e241f4a',.09,g);
  oval(x,v,2.35*k,.82*k,season===2?'#d68034b7':j%2?'#ad8d4bb7':'#92944490',.54-p,g)
 }
 const fade=g.createLinearGradient(0,y,0,h);
 fade.addColorStop(0,'#0000');fade.addColorStop(.1,'#0004');
 fade.addColorStop(.34,'#000e');fade.addColorStop(1,'#000');
 g.globalCompositeOperation='destination-in';rect(0,y,w,depth,fade,g);g.restore();
 dest.save();dest.globalAlpha=clamp((.56-slope)/.19);
 dest.drawImage(g.canvas,0,y,w,depth);dest.restore()
}
