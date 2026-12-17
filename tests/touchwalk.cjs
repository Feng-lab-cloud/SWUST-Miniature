const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[],issues=[]
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const page=await context.newPage(),label=process.argv[2]||'touchwalk'
  page.setDefaultTimeout(12500)
  page.on('pageerror',e=>{if(!errors.length)console.error(e.stack.slice(0,200));errors.push(e.message)})
  const ev=(f,a)=>page.evaluate(f,a),wait=t=>page.waitForTimeout(t),tap=s=>page.tap(s),snap=async s=>{await wait(170);await page.screenshot({path:'work/tests/'+label+'-'+s+'.png',scale:'css'})}
  const ready=()=>page.waitForFunction(()=>activeLayer&&activeLayer.season===season&&!transit&&(cam.overall?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
  const sizes=[[320,568],[360,640],[390,844],[412,915],[480,320],[568,320],[640,360],[667,375],[740,360],[812,375],[844,390],[932,430],[970,515],[768,1024],[820,1180],[1024,768],[1280,720],[1366,768],[1920,1080]]
  const inspect=async state=>{
   for(let [width,height] of sizes){
    await page.setViewportSize({width,height});await wait(110)
    let problems=await ev(state=>{
     let which=state==='closet'?'#closet button, #closet input,#closet select':'.ui button,button.ui,#stick,#hour,#clockBtn'
     const list=[...document.querySelectorAll(which)].filter(el=>el.getBoundingClientRect().width>0),found=[]
     if(state!=='closet'){
      const time=document.querySelector('#clock'),btn=document.querySelector('#clockBtn')
      const r=time.getBoundingClientRect(),b=btn.getBoundingClientRect()
      if(!btn.contains(time)||r.width>0&&(r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1))found.push('clock text outside button')
     }
     const tag=el=>el.id||el.textContent.slice(0,4)||el.getAttribute('aria-label')
     for(let [i,el] of list.entries()){
      let a=el.getBoundingClientRect()
      if(a.left<-1||a.right>innerWidth+1||state!=='closet'&&(a.top<-1||a.bottom>innerHeight+1))found.push('edge '+tag(el))
      if(state==='closet'&&el.closest('.closetBody'))continue
      for(let k=i+1;k<list.length;k++){
       const el2=list[k];if(state==='closet'&&el2.closest('.closetBody'))continue
       let b=el2.getBoundingClientRect();
       if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)found.push('overlap '+tag(el)+'/'+tag(el2))
      }
     }
     if(state==='closet'&&document.querySelector('.closetBody').scrollWidth>document.querySelector('.closetBody').clientWidth+1)found.push('scroll width')
     return found
    },state)
    if(problems.length)issues.push([state,width,height,problems.slice(0,4)])
    if([320,390,568,812,768].includes(width))await snap(state+width)
   }
   await page.setViewportSize({width:390,height:844});await wait(140)
  }
  await page.goto(pathToFileURL(process.argv[3]||'index.html').href+PLANAR)
  await ready();await inspect('home')
  // #avatarLaunch 已被 body.ux-opt 隐藏，改走主导航「角色」（同一入口）。
  await ui.nav(page,'walk');await page.fill('#nick','小团子在校园漫游')
  await tap('[data-kind=hair][data-value="4"]');await tap('[data-kind=addon][data-value="3"]');await tap('[data-kind=shirt][data-value="4"]')
  await inspect('closet')
  await page.selectOption('#spawn','15');await tap('#beginWalk');await ready();await snap('start')
  let client=await context.newCDPSession(page)
  const touch=(type,pts)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i+1}))})
  let box=await page.locator('#stick').boundingBox(),x=box.x+box.width*.5,y=box.y+box.height*.5
  await touch('Start',[[x,y]]);await touch('Move',[[x+43,y]]);await wait(650);await snap('stick');await touch('End',[])
  let after=await ev(()=>[roam.x,roam.y,roam.stickId,roam.padX,roam.padY,roam.moving]);console.log('stick',after)
  assert(after[0]>1191&&after[2]===null&&after[3]===0)
  const slowX=after[0]
  await tap('#goRun');await touch('Start',[[x,y]]);await touch('Move',[[x-41,y]]);await wait(537);await touch('End',[])
  console.log('run',await ev(()=>[roam.run,roam.x,roam.steps]));assert(await ev(v=>roam.x<v-8,slowX))
  await tap('#sayHello');await snap('wave')
  await tap('#chooseGoal');await snap('menu')
  await tap('#places button:nth-child(2)');await wait(420);assert(await ev(()=>roam.goal!==null));await snap('trail')
  await tap('#cancelTrail');assert(await ev(()=>!roam.goal))
  // 漫游态主导航收起，ui.pick 会自动改用 walkerBar 里的「设置」按钮打开同一张面板。
  await ui.pick(page,'#overview');await ready();await snap('overview')
  await tap('#followMe');await ready();assert(await ev(()=>roam.follow&&!cam.overall))
  await inspect('walk')
  await page.setViewportSize({width:390,height:844});await ready();await tap('#quitWalk');await ready()
  console.log('errors',errors.length,'issues',JSON.stringify(issues).slice(0,1500))
  assert.ok(!issues.length&&!errors.length)
 }finally{await browser.close()}
})()
