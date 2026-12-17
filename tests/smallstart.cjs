const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let issues=[],errors=[]
 try{
 const p=await browser.newPage({viewport:{width:1100,height:780}})
 p.on('pageerror',e=>{if(errors.length<1)console.error(e.stack.slice(0,380));errors.push(e.message)})
 let html=fs.readFileSync('index.html','utf8')
 for(let [w,h] of [[0,0],[1,1],[1370,0],[0,788],[1640,1],[20,50]]){
  await p.evaluate(([w,h,html])=>{document.body.replaceChildren();let el=document.createElement('iframe');el.width=w;el.height=h;el.srcdoc=html;document.body.append(el)},[w,h,html])
  await p.waitForTimeout(730)
  await p.evaluate(()=>{let f=document.querySelector('iframe');f.width=1050;f.height=700})
  const f=p.frames().at(-1)
  // 以渲染状态判断首帧完成，单独记录首屏用时，慢机器和多个画布并行时也能定位超时。
  const since=Date.now()
  await f.waitForFunction(()=>view.width===1050&&view.height===700&&activeLayer&&!firstPaint&&(cam.overall?activeLayer.mini:canDraw(activeLayer))&&$('loading').hidden,null,{timeout:8500})
  const elapsed=Date.now()-since
  const health=await f.evaluate(()=>[view.width,view.height,baseScale,cam.zoom,!!activeLayer,!!activeLayer?.mini,firstPaint,scale,!!painter,!!cam.overall])
  console.log([w,h].join('x'),JSON.stringify(health),elapsed+'ms')
  if(health[0]!==1050||health[1]!==700||!health[4]||health[5]!==health[9]||health[6]||!(health[7]>0))issues.push([w,h,health])
 }
 console.log('issues',issues.length,'errors',errors.length)
 assert(!issues.length&&!errors.length)
 }finally{await browser.close()}
})()
