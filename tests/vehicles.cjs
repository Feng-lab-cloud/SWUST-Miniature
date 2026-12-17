const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1110,height:730},reducedMotion:'reduce'})
 let errors=[]
 page.on('pageerror',e=>{if(errors.length<2)console.log(e.stack);errors.push(e.message)})
 await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
 await page.waitForFunction(()=>activeLayer&&!activeLayer.mini&&overview)
 const result=await page.evaluate(()=>rides.filter(r=>r.bus).map(r=>{
  const {total,offset,sample,stages}=r.route,L=r.a.len
  let last=sample(-offset),v=0,minSpeed=30,maxSpeed=0,maxAcc=0
  for(let i=1;i<total*100;i++){
   let u=sample(i/100-offset),k=(mod((u-last)*r.dir+L/2,L)-L/2)*100
   minSpeed=min(k,minSpeed);maxSpeed=max(k,maxSpeed);maxAcc=max(maxAcc,abs(k-v)*100);last=u;v=k
  }
  let stops=stages.map(({s,start,stay})=>{
   let [x,y]=r.a.at(s)
   return [round(x),round(y),+min(...stopShelters.map(([a,b])=>hypot(x-a,y-b))).toFixed(1),abs(sample(start+.01-offset)-sample(start+stay-.01-offset))<.001]
  })
  return {maxSpeed,minSpeed,maxAcc,stops,period:total,closure:abs(sample(total)-sample(0))}
 }))
 console.log(JSON.stringify(result))
 for(let r of result){assert.ok(r.minSpeed>-.01&&r.maxSpeed<=13.31&&r.maxAcc<11&&r.closure<.01);assert.ok(r.stops.every(s=>s[3]))}
 await page.evaluate(()=>{const a=rides.find(r=>r.bus);simTime=a.route.stages[0].start-a.route.offset+a.route.total+1;let [x,y]=a.a.at(a.route.stations[0]);minutes=1240;travel(x,y,2.8)})
 await page.waitForFunction(()=>!transit&&!activeLayer.mini&&canDraw(activeLayer)&&!dirty)
 await page.screenshot({path:'work/tests/stops.png'})
 console.log('Errors',errors.length)
 }finally{await browser.close()}
})()
