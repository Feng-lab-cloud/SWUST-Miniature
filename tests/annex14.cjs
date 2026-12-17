// 从九洲湖的楼体、地图搜索和离线视角码进入同一座附楼，检查旧编号与真实落点。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  for(const [w,h] of [[1280,792],[390,844]]){
   const phone=w<600,errors=[]
   const p=await browser.newPage({offline:true,reducedMotion:'reduce',locale:'zh-CN',viewport:{width:w,height:h},isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1})
   p.setDefaultTimeout(58000)
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,280))})
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const tap=sel=>phone?p.tap(sel):p.click(sel),ev=(f,arg)=>p.evaluate(f,arg)
   const map=()=>p.waitForFunction(()=>!room.open&&!transit&&overview&&!busy&&!dirty&&activeLayer&&!activeLayer.mini&&canDraw(activeLayer))
   const near=i=>p.waitForFunction(i=>room.open&&!roomFrame&&studies[roomView.k][0]===i,i)
   await p.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
   await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
   await map()
   const fail=await ev(()=>{
    createWalkMap();indexBuildings()
    const issues=[]
    if(stairStart!==93||annexStart!==95||sites.length!==105||practiceIndex!==98||clinicStepsIndex!==99||studies.length!==18||tourTotal!==49)issues.push('index')
    for(const [key,id] of [['steps',93],['cascade',94],['dance',15],['east6',23],['east7',24],['look-2',2]]){
     if(parseStudy('#'+key)?.id!==id)issues.push(key)
    }
    for(const route of [annexLane,...annexWalks]){
     const lane=curve(route)
     for(let u=0;u<=lane.len;u+=.25){
      const pos=lane.at(u),cost=stepCost(...pos)
      if(!cost||cost>12){issues.push(['lane',pos,cost]);break}
     }
    }
    for(const [j,[x,y,r]] of shoreAnnexes.entries()){
     const i=annexStart+j,[name,a,b,,u,v]=sites[i],spot=siteSpot(i)
     if(name!=='东'+(j+2)+'附楼'||!studyPlaces.has(i)||stairSite(i)||!placeNotes[name])issues.push([i,'name'])
     if(buildingAt(a,b)!==i||buildingAt(u,v)!==i)issues.push([i,'roof',buildingAt(a,b),buildingAt(u,v)])
     if(areaName(x,y)!=='九洲湖畔'||canStep(...project(x,y,r)(11.85,-7.73)))issues.push([i,'porch'])
     if(stepCost(...spot)!==10||canStep(x,y)||!canStep(...spot)||buildingAt(...spot,true)!==-1)issues.push([i,'footprint'])
     const [m,n]=project(x,y,r)(19,0)
     if(hypot(spot[0]-m,(spot[1]-n)/.578)>9)issues.push([i,'entrance'])
     for(let h=0;h<6;h++){
      const code='#annex'+(j+2)+(h===2?'':'&h='+h)
      if(parseStudy(code)?.id!==i||parseStudy(code)?.h!==h)issues.push([code,'code'])
     }
     for(let a of [12,20,21,22,2,19]){
      const it=planSteps(siteSpot(a),spot);let q
      do{q=it.next()}while(!q.done)
      const pts=[siteSpot(a),...q.value]
      if(!q.value.length||q.value.at(-1).some((v,k)=>v!==spot[k])||!pts.slice(1).every((v,k)=>clearSegment(pts[k],v)))issues.push([i,a,'access'])
     }
    }
    return issues
   })
   assert.deepEqual(fail,[])
   await tap('#brand')
   for(const [word,count] of [['附楼',3],['东二',1],['东３',1],['东四附',1]]){
    await p.fill('#placeQuery',word)
    const results=p.locator('#places button:visible')
    assert.equal(await results.count(),count,word)
    if(word==='东二'||word==='东３')assert.match(await results.first().textContent(),/东[23]教学楼/)
   }
   await p.fill('#placeQuery','')
   await ev(()=>toggle());await map()
   for(const n of [2,3,4]){
    const i=n+93,name='东'+n+'附楼'
    await tap('#brand');await p.fill('#placeQuery','东'+'二三四'[n-2]+'附楼')
    assert.equal(await p.locator('#places button:visible').count(),1)
    await tap('#places button:visible');await map()
    const point=await ev(i=>{
     const [,x,y]=sites[i]
     return [(x-worldLeft)/worldWidth*innerWidth,(y-worldTop)/worldHeight*innerHeight]
    },i)
    if(phone)await p.touchscreen.tap(...point);else await p.mouse.click(...point)
    assert.equal(await p.textContent('#buildingName'),name)
    assert.equal(await p.textContent('#showFront'),'看正面')
    await tap('#showFront');await near(i)
    await tap('#roomFront');await tap('#studioHours [data-hour="5"]');await near(i)
    const code='#annex'+n+'&h=5'
    assert.equal(await ev(()=>encodeStudy()),code)
    await tap('#roomClose');await map()
    await tap('#uxNav [data-uxact="favorites"]');await p.fill('#sceneCode',code);await tap('#openScene');await near(i)
    assert.equal(await ev(()=>encodeStudy()),code)
    await tap('#roomWalk')
    assert.equal(await p.inputValue('#spawn'),String(i))
    assert.equal(await ev(()=>$('spawn').selectedOptions[0].parentElement.label),'东区附楼')
    await tap('#beginWalk');await map()
    await p.waitForFunction(i=>roam.active&&roam.nearest===i,i)
    assert(await ev(i=>canStep(roam.x,roam.y)&&hypot(roam.x-siteSpot(i)[0],roam.y-siteSpot(i)[1])<.1,i))
    if(n===4)await p.screenshot({path:'work/tests/annex-walk-'+w+'.png'})
    await ev(()=>leaveWalk(true));await map()
   }
   console.log(w,'annex names, 18 approach paths, six hours, building taps and walking passed')
   await p.close();assert.deepEqual(errors,[])
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
