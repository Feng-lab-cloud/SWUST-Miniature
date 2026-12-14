// 从当前应用直接渲染九洲湖的四个时刻，共用天气、镜头和模拟秒数。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const errors=[],p=await browser.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce',offline:true})
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>errors.push(e.message))
  const ready=()=>p.waitForFunction(()=>activeLayer&&!dirty&&!busy&&!transit&&canDraw(activeLayer)&&!activeLayer.mini&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom)))
  await p.goto(pathToFileURL('index.html').href)
  await ready()
  await p.evaluate(()=>{ambient=false;useTilt=true;simTime=14.75;clearUi(true);travel(1494,1012,1.4);dirty=true})
  await ready()
  const bytes=await p.evaluate(()=>{
   const w=view.width,h=view.height,gap=6;
   const sheet=makeCanvas(2*w+gap,2*h+gap);
   const g=sheet.getContext('2d',{alpha:false})
   g.fillStyle='#f7f4e8';g.fillRect(0,0,sheet.width,sheet.height)
   const v=phaseMinutes()
   for(let [i,j] of [0,1,3,5].entries()){
    minutes=v[j];paint(performance.now())
    g.save();g.translate((i%2)*(w+gap),floor(i/2)*(h+gap));g.drawImage(view,0,0)
    g.fillStyle='#102c2ee6';g.beginPath();g.roundRect(25,h-90,232,65,14);g.fill()
    g.textBaseline='middle';g.textAlign='center'
    g.font='600 27px "Microsoft YaHei", "PingFang SC", sans-serif';g.fillStyle='#fffbea';g.fillText(timesOfDay[j][0],75,h-57)
    g.fillStyle='#d9dfd185';g.fillRect(123,h-73,1.55,31)
    g.font='600 34px "Segoe UI", sans-serif';g.fillStyle='#ffda86';g.fillText(stamp(minutes),188,h-58)
    g.restore()
   }
   return sheet.toDataURL('image/jpeg',.946).split(',')[1]
  })
  assert.deepEqual(errors,[]);assert(bytes)
  fs.mkdirSync('outputs',{recursive:true})
  fs.writeFileSync('outputs/SWUST-Daylight.jpg',Buffer.from(bytes,'base64'))
  console.log('Four times, one view, 2246 x 1406')
 }finally{await browser.close()}
})()
