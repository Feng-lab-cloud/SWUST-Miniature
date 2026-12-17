// 仅在离线环境核对四座楼、小人落点和导览提示的桌面及手机布局。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
  for(let [width,height] of [[1344,805],[375,752],[320,625]]){
   let page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce',offline:true,locale:'zh-CN'})
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,220))})
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   page.setDefaultTimeout(24000)
   const snap=n=>page.screenshot({path:'work/tests/west-'+width+'-'+n+'.png'})
   const ready=()=>page.waitForFunction(()=>!busy&&activeLayer&&!transit&&!dirty&&overview&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom)))
   const tap=sel=>page.locator(sel).click(),query=q=>page.fill('#placeQuery',q)
   await page.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
    await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0');await ready()
   const survey=await page.evaluate(()=>{
    createWalkMap()
    return sites.slice(26,30).map(([name,x,y,z,u,v],j)=>{
     let i=j+26,[a,b]=startingSpots[i],out=[]
     for(let k=-10;k<=10;k+=2){
      let row=''
      for(let h=-13;h<=13;h++)row+=stepCost(a+h,b+k)===10?'+':stepCost(a+h,b+k)===12?'o':canStep(a+h,b+k)?'.':'#'
      out.push(row)
     }
     return {name,want:[a,b],got:siteSpot(i),nearest:closestFloor(a,b),step:stepCost(a,b),map:out}
    })
   })
   if(width>600)console.log(JSON.stringify(survey))
   assert(await page.evaluate(()=>sites.length===105&&startingSpots.length===sites.length&&sites.every(([name])=>placeNotes[name]?.length===2)))
   for(const [q,name] of [['二食堂','龙山苑'],['西二','西2教学楼'],['西４','西4楼'],['医院','校医院']]){
    await tap('#uxNav [data-uxact="tour"]');await query(q)
    assert.equal(await page.locator('#places button:visible').count(),1)
    const hint=await page.locator('#placeHint').innerText();assert(hint.length>9)
    assert((await page.locator('#places button:visible').innerText()).includes(name))
    if(q==='二食堂')await snap('search')
    await tap('#places button:visible');await ready()
    if(width>600||q==='二食堂')await snap(name)
    assert(await page.evaluate(()=>{
      const n=$('toast').getBoundingClientRect()
      return ['tools','utility','dock'].every(id=>{const q=$(id).getBoundingClientRect();return q.top>=n.bottom||q.bottom<=n.top||q.left>=n.right||q.right<=n.left})
    }))
    const r=await page.evaluate(()=>{
     let e=$('toast'),a=e.getBoundingClientRect()
     return [e.textContent,a.left>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&a.height>20,e.clientWidth>=e.scrollWidth-1]
    })
    assert(r[0].includes(name)&&r[0].includes(hint.split(' · ').pop())&&r[1]&&r[2],JSON.stringify(r))
   }
   await tap('#uxNav [data-uxact="walk"]');await page.selectOption('#spawn','11');await tap('#beginWalk');await ready()
   await tap('#chooseGoal');await tap('#modeWalk');await query('龙山苑');await tap('#places button:visible')
   await page.waitForFunction(()=>roam.goalTitle==='龙山苑'&&roam.moving)
   await page.evaluate(()=>{roam.run=true})
   await page.waitForFunction(()=>!roam.goal&&roam.nearest===26&&!roam.moving)
   await ready();await snap('arrived')
   assert(await page.evaluate(()=>$('toast').textContent.includes('学生二食堂')&&canStep(roam.x,roam.y)&&hypot(roam.x-startingSpots[26][0],roam.y-startingSpots[26][1])<1))
   if(width>600){
    await page.evaluate(()=>{leaveWalk(true);ambient=false;useTilt=false;minutes=760;weather=0;clearUi(true);travel(650,590,1.88);dirty=true});await ready();await snap('district')
    for(let i=26;i<30;i++){
     await page.evaluate(i=>{let a=sites[i];travel(a[1],a[2],4.7);dirty=true},i);await ready();await snap('detail-'+i)
    }
    await page.evaluate(()=>{minutes=1200;travel(674,631,4.4);dirty=true});await ready();await snap('night')
   }
   assert(survey.every(row=>row.step>0));await page.close();console.log('checked',width)
  }
  assert.deepEqual(errors,[]);console.log('Four buildings, place details and a walk from the west library passed.')
 }finally{await browser.close()}
})()
