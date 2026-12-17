// 以偏离画面中心的点为焦点，核对捏合时的真实相机和预绘中心。
// 不对实际帧率设门槛，离屏环境与用户显示器的刷新率可能不同。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
  for(const [width,height,dpr] of [[1366,800,1],[390,844,2],[740,360,2]]){
   const p=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:dpr,isMobile:dpr===2,hasTouch:dpr===2,reducedMotion:'reduce'})
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
   await p.waitForFunction(()=>activeLayer&&overview&&!firstPaint&&!busy&&!transit&&!dirty)
   const measured=await p.evaluate(()=>{
    const start={...cam},prior=flight,oldPaint=redrawAt,oldBake=typicalBake
    let frames=0,projected=0,error=0,drift=0,miss=0
    const trials=[[.5,.5],[.32,.39],[.68,.58],[.53,.58],[.26,.71],[.72,.28]]
    try{
     typicalBake=260
     for(const [a,b] of trials)for(const dir of [-1,1]){
      const sx=innerWidth*a,sy=innerHeight*b;
      Object.assign(cam,{x:1186,y:724,zoom:2.16,overall:false});viewport()
      const pin=pointToWorld(sx,sy)
      flight=null;let t=performance.now()
      redrawAt=t+4096;survey(t,cameraPlan(cam.x,cam.y,cam.zoom))
      for(let i=0;i<17;i++){
       pinch(Math.exp(dir*.0071),sx,sy);t+=16.667;redrawAt=t+4096
       const now=pointToWorld(sx,sy)
       drift=max(drift,hypot(now[0]-pin[0],now[1]-pin[1]))
       const local=cameraPlan(cam.x,cam.y,cam.zoom)
       const goal=survey(t,local);frames++
       if(!goal)continue
       const x=goal.x+(a-.5)*goal.ww,y=goal.y+(b-.5)*goal.wh
       error=max(error,hypot((x-pin[0])/goal.ww,(y-pin[1])/goal.wh))
       projected++
       if(goal.area.w*goal.area.h*goal.q*goal.q>3450000)miss++
      }
     }
    }finally{
     Object.assign(cam,start);viewport();flight=prior;redrawAt=oldPaint;typicalBake=oldBake;dirty=true
    }
    return {frames,projected,drift,error,miss}
   })
   console.log('focal point',width,height,JSON.stringify(measured))
   assert(measured.projected>=measured.frames*.9&&measured.drift<.005&&measured.miss===0)
   assert(measured.error<.008,'预绘中心偏移超出容许范围')
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
