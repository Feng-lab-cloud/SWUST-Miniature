// 复查新建筑边界、临湖连廊以及中文地点搜索。可单独在离线页运行。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const errors=[]
 for(let [width,height] of [[1310,795],[375,740]]){
  let p=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,220))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(21000)
  const ev=(fn,a)=>p.evaluate(fn,a),ready=()=>p.waitForFunction(()=>activeLayer&&!transit&&!dirty&&!activeLayer.mini&&canDraw(activeLayer)),tap=s=>p.locator(s).click(),type=s=>p.fill('#placeQuery',s)
  await p.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
  await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0');await ready()
  const summary=await ev(()=>{
   createWalkMap()
   const samples=[],misses=[],spotErrors=[]
   let last=null,count=0
   for(let path of [teachingPromenade,libraryLanding,'M1576 1000 L1589 1011']){
    let d=curve(path)
    for(let j=0;j<=Math.ceil(d.len*5);j++){
     const [x,y]=d.at(Math.min(j/5,d.len)),a=[x,y]
     if(!canStep(x,y)||last&&!clearSegment(last,a))misses.push(a.map(round))
     samples.push(a);last=a;count++
    }
   }
   for(let [i,a] of startingSpots.entries())if(!canStep(...a)||siteSpot(i).some((v,k)=>v!==a[k]))spotErrors.push(sites[i][0])
   let at=[...poolEnds.map(([a,b])=>canStep(...axisPool((a+b)/2,0))),canStep(1487,1016),canStep(1241,914)]
   let oc=clearSegment([1111,826],[1136,847])
   const a=samples[0];roam.x=a[0];roam.y=a[1];let stalls=0
   for(let [x,y] of samples.slice(1)){
    shiftPlayer(x-roam.x,y-roam.y,true)
    if(Math.abs(roam.x-x)+Math.abs(roam.y-y)>.01)stalls++
   }
   return {count,misses:misses.slice(0,5),spotErrors,oc,at,stalls,end:[roam.x,roam.y]}
  })
  console.log('coast',width,JSON.stringify(summary));assert(summary.oc&&!summary.misses.length&&!summary.spotErrors.length&&!summary.at.some(Boolean)&&!summary.stalls)
  await tap('#uxNav [data-uxact="tour"]');await p.waitForFunction(()=>!!overview)
  await p.screenshot({path:'work/tests/campus-guide-'+width+'.png'})
  assert.equal(await p.locator('#places button').count(),105)
  assert(!await ev(()=>$('tour').scrollWidth>$('tour').clientWidth+1))
  for(let [q,n] of [['图书馆',2],['中心湖',1],['四海湖',1],['九洲',1],['东二',1],['东2',1],['东二附楼',1],['东３附',1],['东4附楼',1],['附楼',3],['东６',1],['东七',1],['西区运动场',1],['科技之光',1],['二食堂',1],['第五食堂',1],['2食堂',1],['食堂',6],['东苑二十五',1],['东苑 １',1],['西苑七号楼A',1],['北苑2B',1],['北苑四栋',1],['北苑５号楼',1],['北苑6',1],['北苑七号楼',1],['北苑8栋',1],['北苑77',0],['西苑9',2],['西9',1],['东9',2],['东九B',1],['西三',1],['龙溪',1],['学生第七食堂',1],['一食堂',1],['第四食堂',1],['6食堂',1],['五洲苑',1],['西园',1],['西二',1],['西4',1],['医院',1],['找不到的地点',0]]){
   await type(q);assert.equal(await p.locator('#places button:visible').count(),n,q)
  }
  await p.locator('#placeQuery').press('Escape');assert.equal(await p.locator('#places button:visible').count(),105)
  await type('东二');await p.locator('#placeQuery').press('Enter');await ready()
  assert(await ev(()=>!panel&&Math.abs(cam.x-1423)<12))
  await tap('#uxNav [data-uxact="walk"]');await p.selectOption('#spawn','22');await tap('#beginWalk');await ready()
  await tap('#chooseGoal');await tap('#modeJump');await type('九洲湖')
  await p.screenshot({path:'work/tests/campus-search-'+width+'.png'})
  await tap('#places button:visible');await ready()
  assert(await ev(()=>!panel&&roam.nearest===19&&roam.x===1504))
  await tap('#chooseGoal');assert.equal(await p.locator('#placeQuery').inputValue(),'')
  await tap('#modeWalk');await type('科技之光');await tap('#places button:visible')
  await p.waitForFunction(()=>roam.goalTitle==='科技之光'&&roam.moving)
  await p.close()
 }
 assert.deepEqual(errors,[]);console.log('Place search, route, lake arcade, entrance and 105 spawns passed.')
 }finally{await browser.close()}
})()
