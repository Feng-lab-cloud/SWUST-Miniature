// 离线逐个还原近看表中的视角码，核对时段和图像差异后生成整张索引。
const {chromium}=require('playwright-core'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1120,height:753},deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN'})
  p.setDefaultTimeout(66000)
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const rows=fs.readFileSync('西科校园-近看视角.csv','utf8').trim().split(/\r?\n/).slice(1).map(a=>a.slice(1,-1).split('","'))
  await p.goto(pathToFileURL('index.html').href)
  await p.waitForFunction(()=>activeLayer&&overview&&!dirty&&!busy&&!firstPaint)
  const result=await p.evaluate(async rows=>{
   if(rows.length!==studies.length)throw Error('请先更新近看视角表')
   ambient=false;openStudy()
   const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   await wait()
   const off=316,cell=425,space=16,top=334,step=320,bh=250,w=off+6*(cell+space)-space+54,h=top+rows.length*step+92
   const canvas=makeCanvas(w,h),g=canvas.getContext('2d',{alpha:false}),ink='#113f36',muted='#487269',pale='#fcfaee',gold='#efc778',guide='#cad6c8'
   function print(label,x,y,size,color=ink,weight=600,align='left',mono=false){
    g.fillStyle=color;g.font=weight+' '+size+'px '+(mono?'Consolas, monospace':'"Microsoft YaHei", sans-serif');g.textAlign=align;g.fillText(label,x,y)
   }
   function fill(color,x,y,b,d){g.fillStyle=color;g.fillRect(x,y,b,d)}
   function stroke(pts,width,col){g.beginPath();for(let i=0;i<pts.length;i++)g[i?'lineTo':'moveTo'](...pts[i]);g.strokeStyle=col;g.lineWidth=width;g.stroke()}
   function ellipse(x,y,a,b,fillColor,outline){
    g.beginPath();g.ellipse(x,y,a,b,0,0,TAU)
    if(fillColor){g.fillStyle=fillColor;g.fill()}
    if(outline){g.strokeStyle=outline;g.lineWidth=4;g.stroke()}
   }
   fill(pale,0,0,w,h);fill(ink,0,0,w,211)
   g.save();g.lineCap='round'
   ellipse(119,80,59,12,null,gold);ellipse(119,85,59,12,null,gold)
   for(const dx of [-49,-32,-16,0,16,32,49])stroke([[119+dx,85+12*sqrt(1-dx*dx/3481)],[119+dx*.88,116+10*sqrt(1-dx*dx/3481)]],4,gold)
   stroke([[67,119],[87,124],[119,126],[151,124],[171,119]],4,gold)
   stroke([[66,131],[172,131]],4,gold);stroke([[55,143],[183,143]],4,gold)
   g.restore()
   print('青义校园光影图鉴',218,109,72,pale,700)
   print('西南科技大学   /   青义校区     ·     春季',221,166,30,'#d1e8d5',500)
   print(rows.length+' 处近看     ×     6 个时段',w-58,89,42,gold,650,'right')
   print('打开校园后按 B，把画面下方的视角码粘贴到「我的视角」，再按回车。',w-56,156,32,pale,500,'right')
   const hours=phaseMinutes()
   print('地点与特征',55,288,29,muted,600)
   for(let h=0;h<6;h++){
    const x=off+h*(cell+space)
    const colors=['#ffcb77','#e5b247','#e7a05e','#ed8052','#8982ac','#406488']
    ellipse(x+65,273,14,14,colors[h]);print(timesOfDay[h][0],x+97,286,37,ink,700)
    print(stamp(hours[h]),x+220,287,35,muted,600,'left',true)
   }
   const errors=[],test=document.createElement('canvas');test.width=80;test.height=50
   const q=test.getContext('2d',{willReadFrequently:true}),lum=[],allCodes=new Set()
   for(let k=0;k<rows.length;k++){
    const [s,id,name,front,...codes]=rows[k],y=top+k*step
    const checks=[],sigs=new Set()
    if(name!==sites[studies[k][0]][0]||Number(id)!==studies[k][0]+1)throw Error('地点不一致 '+name)
    if(k%2)fill('#f2f4e8',0,y-12,w,step)
    fill(guide,54,y-13,w-108,1)
    print(s.padStart(2,'0'),55,y+75,41,muted,650,'left',true)
    print(name,54,y+146,name.length>6?29:35,ink,700)
    print(front,56,y+201,26,muted,500)
    selectStudy(k)
    for(let j=0;j<6;j++){
     const code=codes[j],state=parseStudy(code)
     if(!state||state.h!==j||state.id!==studies[k][0])throw Error('错误视角 '+code)
     Object.assign(roomView,{angle:state.a,slope:state.p,zoom:state.z,dx:0,dy:0,h:state.h});stagePlayer.place=0
     repaintStudy();await wait()
     if(encodeStudy()!==code)throw Error('还原视角不一致 '+code)
     allCodes.add(code)
     const x=off+j*(cell+space)
     g.save();g.beginPath();g.roundRect(x,y,cell,bh,12);g.clip();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
     const draw=img=>{const z=max(cell/img.width,bh/img.height),u=img.width*z,v=img.height*z;g.drawImage(img,x+(cell-u)*.5,y+(bh-v)*.5,u,v)}
     draw(roomCanvas);if(!document.getElementById('stepActor').hidden)draw(document.getElementById('stepActor'));g.restore()
     print(code,x+cell/2,y+289,27,ink,600,'center',true)
     q.drawImage(canvas,x,y,cell,bh,0,0,80,50)
     let sum=0,lo=255,hi=0,sig=1
     const px=q.getImageData(0,0,80,50).data
     for(let i=0;i<px.length;i+=4){
      const val=.22*px[i]+.71*px[i+1]+.07*px[i+2];sum+=val;lo=min(lo,val);hi=max(hi,val);sig=(Math.imul(sig,31)+px[i+1]+px[i]*13)>>>0
     }
     checks.push(Math.round(sum/4000));sigs.add(sig)
     if(hi-lo<20)errors.push([name,j,hi-lo])
    }
    if(sigs.size!==6||checks[1]-checks[5]<28)errors.push([name,checks])
    lum.push(checks)
   }
   fill(guide,54,h-103,w-108,2);print('西科校园    /    青义湖畔',54,h-40,29,ink,700)
   print('程序绘制的微缩场景，建筑细节和光照时刻为示意。',w-53,h-40,26,muted,500,'right')
   closeStudy(false)
   return {png:canvas.toDataURL('image/png').split(',')[1],lum,errors,n:allCodes.size,w,h}
  },rows)
  console.log(result.w,result.h,result.n,'scenes',result.errors,errors,'night avg',result.lum.map(r=>r[5]))
  assert(!errors.length&&!result.errors.length&&result.n===rows.length*6)
  fs.mkdirSync('outputs',{recursive:true})
  fs.writeFileSync('outputs/西科校园-光影图鉴.png',Buffer.from(result.png,'base64'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
