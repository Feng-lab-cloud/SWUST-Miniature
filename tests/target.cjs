const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let errors=[]
 try{
  for(let mobile of [false,true]){
   let page=await browser.newPage({viewport:mobile?{width:375,height:810}:{width:1340,height:817},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
   let ev=(fn,a)=>page.evaluate(fn,a),tap=(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y)
   page.on('pageerror',e=>{if(errors.length<2)console.log(e.stack);errors.push(e.message)})
   await page.goto(pathToFileURL(process.argv[2]||'index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
   const ready=()=>page.waitForFunction(()=>!dirty&&!transit&&activeLayer?.season===season&&(cam.overall?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
   await ready()
   for(let pt of [[481,719],[347,907],[1185,854],[1609,958],[1226,335]]){
    await ui.setting(page,'#overview');await ui.closeSettings(page);await ready()
    // 原西侧地块中的点现在是空白，点中保持全校视角。
    let blank=await ev(()=>[(310-worldLeft)/worldWidth*innerWidth,(716-worldTop)/worldHeight*innerHeight])
    assert(await ev(([x,y])=>x>0&&x<innerWidth&&y>0&&y<innerHeight&&document.elementFromPoint(x,y)===view,blank))
    await tap(...blank);await ready();assert.equal(await ev(()=>cam.overall),true)
    let pos=await ev(([u,v])=>[(u-worldLeft)/worldWidth*innerWidth,(v-worldTop)/worldHeight*innerHeight],pt)
    await tap(...pos);await ready()
    let target=await ev(()=>[cam.x,cam.y,cam.zoom])
    console.log(mobile?'touch':'pc',pt,'to',target.map(j=>+j.toFixed(2)))
    assert.ok(Math.hypot(pt[0]-target[0],pt[1]-target[1])<(mobile?9:3))
   }
   await page.click('#brand')
   const loc=await page.locator('#chart').boundingBox()
   let [x,y]=await ev(()=>[((481-leftEdge)*miniScale+miniLeft)/532,(719*miniScale+miniTop)/316])
   await tap(loc.x+x*loc.width,loc.y+y*loc.height);await ready()
   assert.ok(Math.abs(await ev(()=>cam.x)-481)<16)
   await page.close()
  }
  console.log('errors',errors);assert.equal(errors.length,0)
 }finally{await browser.close()}
})()

