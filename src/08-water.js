// 倒影直接从程序画出的岸上景物采样。以每一列真实的水陆交界处为反射轴。
const reflectionZones=[
 [1110,849,1391,970,bigLake+' '+islet],
 [1376,977,1610,1061,libraryLake],
 [1000,766,1128,855,backPond]
];
function reflectSurface(area,q,lq){
 if(q<.93)return;
 const cq=min(2.3,q);
 for(let [x0,y0,x1,y1,waterPath] of reflectionZones){
  if(x1<area.x||y1<area.y||x0>area.x+area.w||y0>area.y+area.h)continue;
  let x=max(area.x,x0),y=max(y0-38,area.y),w=ceil((min(x1,area.x+area.w)-x)*cq),h=ceil((min(y1,area.y+area.h)-y)*cq);
  if(w<2||h<2)continue;
  let off=use(makeCanvas(w,h),true),t=use(makeCanvas(w,h),true);
  let sx=x-area.x,sy=y-area.y;
  off.drawImage(c.canvas,sx*q,sy*q,w*q/cq,h*q/cq,0,0,w,h);
  let mood=off.getImageData(0,0,w,h).data;
  off.clearRect(0,0,w,h);off.drawImage(glow.canvas,sx*lq,sy*lq,w*lq/cq,h*lq/cq,0,0,w,h);
  const lightMap=off.getImageData(0,0,w,h).data;
  t.setTransform(cq,0,0,cq,-x*cq,-y*cq);fill(waterPath,'#fff',t);
  let bits=t.getImageData(0,0,w,h).data;
  const dest=t.createImageData(w,h),night=t.createImageData(w,h),out=dest.data,lit=night.data;
  const start=new Int32Array(w);start.fill(-1);
  for(let j=0;j<h;j++){
   let shift=sin(j*1.73)*.68+sin(j*.37)*.74;
   let luma=.72+hash(j+124)*.48;
   for(let i=0;i<w;i++){
    let k=(j*w+i)*4;
    if(bits[k+3]<170){start[i]=-1;continue}
    if(start[i]===-1){start[i]=j;continue}
    let depth=j-start[i],d=depth/cq;
    if(d>34||d<.48||mood[k+1]<mood[k]+14||mood[k+2]<mood[k]+6)continue;
    let fall=clamp(1-d/34),y2=start[i]-round(depth*1.18+cq*(1+2*hash(j*971+i%7)));
    if(y2<0||y2>=h)continue;
    let col=floor(i/6);
    let x2=clamp(i+round((shift+hash(col+j*17)*.96-.48)*cq*(.45+d*.084)),0,w-1);
    let r=4*(x2+w*y2),a=fall*luma;
    out[k]=mood[r]*.75;out[k+1]=mood[r+1]*.8+16;out[k+2]=mood[r+2]*.79+25;
    out[k+3]=a*(i%4===0?92:117);
    if(lightMap[r+3]>20){
     lit[k]=lightMap[r];lit[k+1]=lightMap[r+1];lit[k+2]=lightMap[r+2];lit[k+3]=a*lightMap[r+3]*.72
    }
   }
  }
  t.putImageData(dest,0,0);c.drawImage(t.canvas,x,y,w/cq,h/cq);
  t.putImageData(night,0,0);glow.drawImage(t.canvas,x,y,w/cq,h/cq);
  t.canvas.width=off.canvas.width=1
 }
}
function campusLamps(){
 // 弧形檐口、下沉剧场、书馆天窗和亲水平台的局部照明。
 item(1169,850,94,67,()=>{
  if(!glow)return;
  let arc=range(.103,1,64,t=>{const [x,y]=cubic([363,626],[185,383],[617,270],[855,326],t);return [1018.75+x*.25,725.3+y*.25]});
  line(arc,1.23,'#ef973f61',glow);
  dash(arc,.68,'#ffdca4cc',[1.22,2.3],glow);
  for(let j=0;j<10;j++){
   let a=PI*(.98+.82*j/9);
   let x=1186+38*cos(a),y=866.5+22*sin(a);
   halo(x,y,7,'#ffb849',glow,.51);light(x-.47,y-.66,.93,.62,'#ffeea3')
  }
  for(let [x,y] of [[1108,871],[1128,829],[1204,817],[1196,870],[1208,881],[1214,887],[1235,887],[1184,868]])halo(x,y,10,'#e99c49')
 },891);
 // 图书馆灯光随入口和圆盘檐口绘制。
 for(let d of ['M1143 946 Q1186 921 1221 905','M1242 892 Q1298 865 1343 854','M1242 968 Q1287 966 1319 944','M1384 1059 Q1431 1055 1480 1037 Q1520 1031 1560 1048','M1310 848 Q1357 834 1381 834']){
  along(d,10.7,(x,y)=>item(x,y,7,7,()=>{
   rect(x-.42,y-1.47,.84,1.62,'#4c655a');rect(x-.59,y-1.8,1.17,.65,'#fff7ca');
   if(glow){halo(x,y-.5,5.6,'#ffb74b');light(x-.55,y-1.7,1.17,.89,'#ffe6a7')}
  }))
 }
}

