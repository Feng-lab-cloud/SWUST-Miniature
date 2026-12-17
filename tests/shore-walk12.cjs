const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
const ui=require('./ui-nav.cjs')
;(async()=>{
 fs.mkdirSync('work/tests',{recursive:true})
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1328,height:789},reducedMotion:'reduce'}),errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
  await p.waitForFunction(()=>activeLayer&&!activeLayer.mini&&overview)
  await ui.nav(p,'walk');await p.selectOption('#spawn','22');await ui.tap(p,'#beginWalk')
  const ready=()=>p.waitForFunction(()=>roam.active&&!busy&&!dirty&&activeLayer&&!transit&&!activeLayer.mini&&canDraw(activeLayer)&&!seekingLight)
  await ready()
  const info=await p.evaluate(()=>{
   return [roam.x,roam.y,siteSpot(22)]
  })
  assert.deepEqual(info.slice(0,2),info[2]);console.log("start",JSON.stringify(info))
  for(let target of [2,22]){
   const start=await p.evaluate(i=>{
    roam.run=true;const label=sites[i][0];startTrail(...siteSpot(i),label)
    const s=window.walkTest={samples:0,off:0,cover:0,drift:0,stop:false,minis:0}
    let monitor=()=>{
     ++s.samples;s.off+=+(!canStep(roam.x,roam.y));s.cover+=+(blocked(roam.x,roam.y)&&blocked(roam.x,roam.y-2))
     s.drift=max(s.drift,round(hypot(roam.x-cam.x,roam.y-3.4-cam.y)*scale))
     if(activeLayer?.mini)++s.minis
     if(roam.goal)requestAnimationFrame(monitor);else s.stop=true
    }
    requestAnimationFrame(monitor)
    return [roam.x,roam.y,roam.steps,label]
   },target)
   await p.waitForFunction(()=>walkTest.stop,null,{timeout:70000});await ready()
   const info=await p.evaluate(i=>({s:walkTest,end:[roam.x,roam.y],steps:roam.steps,expected:siteSpot(i),roof:buildingAt(roam.x,roam.y-3,true)}),target)
   console.log(start[3],JSON.stringify(info))
   assert.deepEqual(info.end,info.expected);assert.equal(info.s.off,0);assert.equal(info.roof,-1);assert(info.steps>start[2]);assert(info.s.samples>10)
   await p.screenshot({path:'work/tests/architecture-walk-'+target+'.png'})
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
