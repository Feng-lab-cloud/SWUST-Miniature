// 从离线页面的 WebGL 实景模型生成四张同底片尺寸的地标照片。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
 const errors=[]
 try{
  const p=await browser.newPage({viewport:{width:1280,height:774},deviceScaleFactor:1,offline:true,locale:'zh-CN'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=13&s=1&w=0&d=0&l=0&o=0&r=35&p=31')
  await p.waitForFunction(()=>orbit.ready&&!busy&&!dirty,null,{timeout:60000})
  const file=await p.evaluate(()=>{
   ambient=auto=false;clearUi(true)
   const photos=[
    [3,337,30,920,1.14,'双阶草坡 · 弧形屋盖与采光窗'],
    [11,206,47,838,1.04,'林荫路入口 · 双天井与休息平台'],
    [7,62,28,981,1.11,'弧形裙楼 · 玻璃转角与雨棚'],
    [13,327,31,664,1.09,'蓝色幕墙 · 六柱门廊与五级台阶']
   ]
   const page=makeCanvas(2680,1946),ctx=page.getContext('2d')
   const face=(size,weight=600)=>{ctx.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'}
   ctx.fillStyle='#f9f5e9';ctx.fillRect(0,0,page.width,page.height)
   ctx.fillStyle='#163f35';face(55,800);ctx.fillText('西科校园',52,93)
   ctx.fillStyle='#467567';face(30,500);ctx.fillText('青义校区  /  地标环看',316,91)
   ctx.textAlign='right';ctx.fillStyle='#735e43';face(28);ctx.fillText('SWUST     /     MINIATURE CAMPUS',2628,90)
   photos.forEach(([i,yaw,tilt,hour,zoom,note],j)=>{
    const [x,y,z]=reelFrame(reelTarget(i),tilt,yaw)
    Object.assign(cam,{x,y,zoom:z*zoom,overall:false})
    simTime=7+j;minutes=hour
    configureOrbit(yaw,tilt);paintOrbit(performance.now());dirty=false
    if(orbit.software||orbit.gpu.gl.getError())throw Error('录制立体版需要 WebGL2')
    const u=52+j%2*1296,v=135+floor(j/2)*889
    ctx.drawImage(view,u,v)
    ctx.textAlign='left';ctx.fillStyle='#b97634';face(28,800);ctx.fillText('0'+(j+1),u+4,v+831)
    ctx.fillStyle='#163f35';face(37,800);ctx.fillText(sites[i][0],u+65,v+832)
    ctx.textAlign='right';ctx.fillStyle='#456759';face(26,500);ctx.fillText(note,u+1275,v+831)
   })
   return page.toDataURL('image/png').split(',')[1]
  })
  assert.deepEqual(errors,[])
  fs.mkdirSync('outputs',{recursive:true})
  fs.writeFileSync('outputs/西科校园-地标环看.png',Buffer.from(file,'base64'))
  console.log('西科校园-地标环看.png    2680 × 1946')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
