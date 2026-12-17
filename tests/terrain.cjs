const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
;(async()=>{
 let browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 let page=await browser.newPage({viewport:{width:1120,height:726},reducedMotion:'reduce'})
 const errors=[];page.on('pageerror',e=>{if(!errors.length)console.error(e.message);errors.push(e.message)})
 await page.goto(pathToFileURL('index.html').href+PLANAR)
 await page.waitForFunction(()=>activeLayer&&!activeLayer.mini)
 let z=await page.evaluate(full=>{
  createWalkMap();
  let fail=[],count=0,total=0,spent=0,slowest=0,longest=0,legs=0;
  for(let a of full?sites.map((_,i)=>i):[15]){
   for(let i=0;i<sites.length;i++){
    if(i===a)continue;
    let t=performance.now(),start=siteSpot(a),end=siteSpot(i),builder=planSteps(start,end),res
    do{res=builder.next()}while(!res.done)
    let duration=performance.now()-t;
    spent+=duration;slowest=max(duration,slowest)
    let pts=[start,...res.value],dist=0;
    if(pts.length<2)fail.push([a,i,'path']);
    for(let k=1;k<pts.length;k++){
     let [u,v]=pts[k-1],[x,y]=pts[k];
     if(!clearSegment(pts[k-1],pts[k]))fail.push([a,i,k,'collision']);
     dist+=hypot(x-u,y-v);legs++
    }
    longest=max(dist,longest);total+=dist;count++
   }
  }
  return {navStats,count,legs,fail:fail.slice(0,15),total:round(total),longest:round(longest),spent:round(spent),slowest:round(slowest)}
 },process.argv.includes('all'))
 console.log(JSON.stringify(z))
 assert.equal(z.fail.length,0);assert.equal(errors.length,0)
 }finally{await browser.close()}
})()
