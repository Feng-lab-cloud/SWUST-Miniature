// 从当前可旋转校园直接取正投影，所有地标按模型和场地的三维中心投影。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1220,height:1160},reducedMotion:'reduce',locale:'zh-CN'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL('index.html').href+'#1194,866,1.23&t=14&s=0&w=0&d=0&l=0&o=1&r=317&p=90')
  await p.waitForFunction(()=>orbit.ready&&!busy&&!dirty&&!firstPaint,null,{timeout:60000})
  const result=await p.evaluate(()=>{
   ambient=auto=false;minutes=869;simTime=14;clearUi(true);$('show').hidden=true
   const w=2440,h=2320,pad=60,top=226
   const page=makeCanvas(3320,2672),ctx=page.getContext('2d')
   view.width=w;view.height=h
   orbit.fitArea=null;orbit.fit=null;orbit.hot=0
   faceNorth();paintOrbit(performance.now()+200);dirty=false
   if(orbit.software||orbit.gpu.gl.getError()||orbit.gpu.canvas.width!==w||!cam.overall)throw Error('未能以目标分辨率绘制校图')
   const font=(size,weight=500)=>{ctx.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'}
   const label=(s,x,y,size,col,weight=500,align='left')=>{
    ctx.textAlign=align;ctx.textBaseline='middle';font(size,weight);ctx.fillStyle=col;ctx.fillText(s,x,y)
   }
   const line=(x,y,u,v,col,size=2)=>{
    ctx.strokeStyle=col;ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
   }
   const dot=(x,y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
   const dark='#153f37',ink='#264f42',paper='#fffaf0'
   ctx.fillStyle='#f8f5eb';ctx.fillRect(0,0,page.width,page.height)
   const groups=[
    ['东门与中轴','#a74d2b',[10,stairStart+1,23,24,18,3]],
    ['九洲湖畔','#176079',[2,12,21,7,19]],
    ['四海湖周边','#286150',[0,15,1,4]],
    ['西区与龙山','#65567e',[11,13,stairStart,5]]
   ]
   label('西南科技大学',pad+7,120,84,dark,800)
   line(639,70,639,166,'#c1c5b5',3)
   label('青义校区导览图',698,119,54,ink,650)
   label('SWUST   /   QINGYI CAMPUS',page.width-pad-14,122,41,ink,600,'right')
   ctx.save();ctx.beginPath();ctx.roundRect(pad,top,w,h,45);ctx.clip();ctx.drawImage(view,pad,top);ctx.restore()
   const cx=pad+w-143,cy=top+148
   dot(cx,cy,86,'#fff6e0')
   ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(cx,cy-49);ctx.lineTo(cx+28,cy+19);ctx.lineTo(cx,cy+7);ctx.lineTo(cx-28,cy+19);ctx.fill()
   label('N',cx,cy+46,36,dark,800,'center')
   let n=0,by=top+44,closest=Infinity
   const markers=[],left=2602
   for(const [title,color,ids] of groups){
    label(title,left,by,46,color,760)
    line(left+330,by,3240,by,'#cdd1bf')
    by+=95
    for(const id of ids){
     n++
     const t=reelTarget(id)
     const [u,v]=mapPoint(...t),x=u+pad,y=v+top
     if(u<0||u>w||v<0||v>h)throw Error('地标超出视口')
     let mx=x,my=y,placed=false
     for(const r of [0,40,58,75,90,116,144]){
      for(let k=0;k<16;k++){
       const a=k*PI/8-PI/2
       mx=x+cos(a)*r;my=y+sin(a)*r
       if(markers.every(([tx,ty])=>hypot(mx-tx,my-ty)>=86)&&mx>pad+44&&my>top+44&&mx<pad+w-44&&my<top+h-44){
        placed=true;break
       }
      }
      if(placed)break
     }
     if(!placed)throw Error('未能放置 '+sites[id][0])
     for(const [tx,ty] of markers)closest=min(closest,hypot(mx-tx,my-ty))
     markers.push([mx,my])
     if(hypot(mx-x,my-y)>36){line(mx,my,x,y,paper,12);line(mx,my,x,y,color,6);dot(x,y,8,paper);dot(x,y,5,color)}
     ctx.save();ctx.shadowColor='#142c3099';ctx.shadowOffsetY=4;ctx.shadowBlur=10;dot(mx,my,38,paper);ctx.restore()
     dot(mx,my,32,color);label(n,mx,my+1,34,paper,800,'center')
     dot(left+30,by,29,color);label(n,left+30,by+1,30,paper,800,'center')
     label(sites[id][0],left+91,by,44,dark,600)
     by+=93
    }
    by+=42
   }
   label('西科校园    /    微缩模型俯视图',pad+6,2606,37,ink,600)
   label('北向朝上    ·    位置与比例为示意',page.width-pad-14,2606,35,'#54685d',500,'right')
   return {n,closest,last:by-135,png:page.toDataURL('image/png').split(',')[1]}
  })
  assert.equal(result.n,19)
  assert.ok(result.closest>=86&&result.last<2535)
  assert.deepEqual(errors,[])
  fs.mkdirSync('outputs',{recursive:true})
  fs.writeFileSync('outputs/西科校园-北向导览图.png',Buffer.from(result.png,'base64'))
  console.log('北向导览图 3320 × 2672,',result.n,'处地点, 标记最小间距',result.closest)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
