// 复测竖屏、横屏和桌面的鸟瞰取景。角落的按钮可以在校园轮廓之外的空白区域。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const sizes=[[1372,828],[1440,900],[1024,699],[768,1024],[390,844],[375,667],[320,568],[740,360],[568,320]]
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
  let total=0
  for(const dpr of [1,1.5]){
   const p=await browser.newPage({offline:true,viewport:{width:1372,height:828},deviceScaleFactor:dpr,reducedMotion:'reduce'})
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(45000)
   await p.goto(pathToFileURL('index.html').href+'#1194,866,1.23&t=12&s=0&r=22&p=42&o=1')
   await p.waitForFunction(()=>orbit.ready&&!firstPaint&&!dirty&&!busy&&cam.overall)
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.waitForFunction(([w,h])=>{
     const q=min(max(1,devicePixelRatio),1950/w,1750/h,sqrt(2700000/w/h))
     return view.width===round(w*q)&&view.height===round(h*q)&&!dirty
    },[width,height])
    for(const walk of [false,true]){
     const result=await p.evaluate(walk=>{
      if(roam.active)leaveWalk(true)
      if(walk){createWalkMap();enterWalk([1186,866.5])}
      fullView();moveCamera(performance.now()+5000);viewport()
      const list=[...document.querySelectorAll('.ui:not([hidden]),#stick,#actionPair')].filter(el=>!['toast','walkPad','labels','buildingCard'].includes(el.id)&&el.getBoundingClientRect().width>1)
      const hits=list.map(el=>[el.id||'header',el.getBoundingClientRect()])
      const failed=[],factors=[]
      let count=0
      for(const pitch of [22,29,41,65,72,90])for(let yaw=0;yaw<360;yaw+=15){
       configureOrbit(yaw,pitch);count++
       factors.push(cam.zoom)
       for(const [x,y] of borderSamples){
        const [a,b]=orbit.pose.project(x,y,-5.8)
        const u=a*view.clientWidth/view.width,v=b*view.clientHeight/view.height
        if(u<0||v<0||u>innerWidth||v>innerHeight){failed.push([yaw,pitch,'edge']);break}
        const z=hits.find(([,r])=>u>r.left&&u<r.right&&v>r.top&&v<r.bottom)
        if(z){failed.push([yaw,pitch,z[0]]);break}
       }
      }
      configureOrbit(52,36)
      return {failed:failed.slice(0,6),count,min:Math.min(...factors)}
     },walk)
     assert.ok(result.min>0)
     assert.deepEqual(result.failed,[],JSON.stringify({width,height,dpr,walk,result}))
     total+=result.count
     if((width===320||width===568)&&dpr===1){
      await p.evaluate(()=>{$('toast').hidden=true})
      await p.waitForFunction(()=>!dirty)
      await p.screenshot({path:'work/tests/full-'+width+(walk?'-walk':'')+'.png'})
     }
    }
   }
   await p.close()
   console.log('aerial',dpr,total)
  }
  assert.equal(total,5184)
  assert.deepEqual(errors,[])
  console.log('All full-map framing checks passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
