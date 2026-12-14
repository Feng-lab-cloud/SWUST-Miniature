// 鸟瞰时以原校图右上指北。放大后收起罗盘。
function compassPaint(x,y,size,n=0){
 c.save();c.translate(x,y);c.scale(size,size);
 let ink=n>.55?'#fff2c7':'#2e554a',rim=n>.55?'#e5efd9':'#487060',red=n>.55?'#ffab6c':'#df6442';
 oval(.84,1.6,19.8,19.8,'#263a421a');
 oval(0,0,19.8,19.8,n>.55?'#253b50':'#fff8e2');
 c.lineWidth=1.25;c.strokeStyle=ink;c.stroke();
 for(let j=0;j<24;j++){
  let a=j*PI/12,r=j%3===0?14:16;
  line([[cos(a)*r,sin(a)*r],[cos(a)*17.5,sin(a)*17.5]],j%3===0?1.05:.54,rim)
 }
 c.save();c.rotate(-.565);
 polygon([[-25,0],[-2,-4.6],[3,0],[-2,4.6]],'#fff9ea',rim,.92);
 polygon([[25,0],[-2,-4.6],[-.6,0],[-2,4.6]],red,red,.85);
 polygon([[24,0],[-.6,0],[-2,4.6]],'#b14e3d');
 oval(0,0,2.76,2.76,ink);oval(0,0,1.4,1.4,'#ffe6a6');c.restore();
 c.fillStyle=ink;c.font='bold 12px Consolas, monospace';c.textAlign='center';c.fillText('N',26,-13);c.restore()
}
let beyond=null;
function frameMap(n,t){
 if(worldWidth<1280&&worldHeight<1190)return;
 if(!beyond){
  beyond=new Path2D();beyond.rect(-50000,-50000,100000,100000);beyond.addPath(path(campus))
 }
 c.save();c.clip(beyond,'evenodd');
 c.resetTransform();
 const w=view.width,h=view.height;
 if(n>.03){
  c.globalAlpha=n;
  let bg=c.createRadialGradient(w*.54,h*.48,h*.13,w*.54,h*.51,max(w*.74,h*.78));
  bg.addColorStop(0,'#192e43ac');bg.addColorStop(1,'#102335ef');
  rect(0,0,w,h,bg);
  let count=weather===0?round(w*h/9200):0;
  for(let i=0;i<count;i++){
   let x=floor(hash(i+4461)*w),y=floor(hash(i+8881)*h),r=i%15===0?2:1;
   c.globalAlpha=n*(.47+sin(i*3+t*.9)*.23);
   rect(x,y,r,r,'#fff1cd');if(r===2){rect(x-2,y+.5,6,.92,'#ffe59b');rect(x+.5,y-2,1,6,'#fff2bb')}
  }
 }else if(cam.overall){
  const grad=c.createRadialGradient(w*.51,h*.39,w*.15,w*.5,h*.51,max(w*.61,h*.72));
  grad.addColorStop(0,'#fffcdf4a');grad.addColorStop(1,'#bbab720e');rect(0,0,w,h,grad)
 }
 c.restore();
 if(cam.overall&&!transit&&innerWidth>=640&&innerHeight>=420){
  c.save();c.resetTransform();
  let k=w/innerWidth;
  compassPaint(w*.886,max(120*k,h*.233),1.22*k,n);c.restore()
 }
}
