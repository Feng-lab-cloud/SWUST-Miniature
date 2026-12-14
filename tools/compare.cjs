const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const captures=[]
  for(let n=1;n<=4;n++){
   let page=await browser.newPage({viewport:{width:1080,height:648},reducedMotion:'reduce'})
   page.on('pageerror',e=>console.error(n,e.message.slice(0,140)))
   await page.goto(pathToFileURL(n<=4?'history/v'+n+'/campus.html':'index.html').href)
   if(n>1){
    await page.waitForFunction(()=>activeLayer?.base?.width>0&&!activeLayer.mini)
    if(n===3)await page.evaluate(()=>{minutes=1214;simTime=8;dirty=true;travel(1178,859,1.12)})
    if(n===4)await page.evaluate(()=>{fullView();document.getElementById('toast').hidden=true})
    if(n>2)await page.waitForFunction(n=>!transit&&!dirty&&activeLayer&&(n===4?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)),n)
   }
   await page.waitForTimeout(400)
   captures.push(await page.evaluate(()=>document.getElementById('view').toDataURL()))
   console.log(n,captures.at(-1).length);await page.close()
  }
  let page=await browser.newPage()
  let [raw,small]=await page.evaluate(async images=>{
   const canvas=document.createElement('canvas');canvas.width=2320;canvas.height=1704;
   const g=canvas.getContext('2d');
   const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
   const type=(txt,x,y,n,col,font='Microsoft YaHei')=>{g.font='bold '+n+'px "'+font+'",sans-serif';g.fillStyle=col;g.fillText(txt,x,y)}
   const ink='#1c4438',gold='#ffc85e';
   rect(0,0,2320,1704,'#f6f1df');
   type('微缩西科大',64,93,58,ink);type('青义校区  /  四版对照',408,91,34,'#647663');
   type('SWUST   /   QINGYI CAMPUS',1806,84,31,'#527461','Consolas');
   let titles=['初版草图','校园布局','光影与漫游','校园全景'],detail=['用几何体搭起教学楼、道路和湖面','对照校图细化东八、湖心岛和林荫道','夜灯、水面倒影和四季镜头','增补研究生公寓、在建区域和北侧训练场'];
   for(let i=0;i<4;i++){
    let im=new Image();im.src=images[i];await im.decode()
    const x=64+i%2*1112,y=144+Math.floor(i/2)*768
    g.save();g.beginPath();g.roundRect(x,y,1080,648,14);g.clip();g.drawImage(im,x,y,1080,648);g.restore()
    g.strokeStyle='#335344';g.lineWidth=3;g.stroke()
    rect(x,y+676,70,44,ink);type('0'+(i+1),x+17,y+708,30,gold,'Consolas')
    type(titles[i],x+88,y+709,34,ink)
    type(detail[i],x+319,y+706,26,'#546e5f')
   }
   const small=document.createElement('canvas');small.width=1160;small.height=852;
   let ctx=small.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,0,0,1160,852)
   return [canvas.toDataURL('image/jpeg',.968),small.toDataURL('image/jpeg',.95)]
  },captures)
  fs.writeFileSync('outputs/SWUST-Iterations.jpg',Buffer.from(raw.split(',')[1],'base64'))
  fs.writeFileSync('work/tests/compare-small.jpg',Buffer.from(small.split(',')[1],'base64'))
 }finally{await browser.close()}
})()
