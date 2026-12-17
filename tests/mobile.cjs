const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true});
 let err=[]
 try{
 let context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1.5,reducedMotion:'reduce'})
 const page=await context.newPage(),name=process.argv[2]||'phone'
 page.on('pageerror',e=>{err.push(e.message);console.log(e.stack)})
 const wait=n=>page.waitForTimeout(n),ev=(f,a)=>page.evaluate(f,a),ready=()=>page.waitForFunction(()=>activeLayer&&activeLayer.season===season&&!transit&&(scale<.94?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
 await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
 await ready()
 console.log('touch initial',await ev(()=>[ambient,cam.zoom,cam.x,cam.y,scale]))
 let client=await context.newCDPSession(page)
 const touch=(type,points)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y],i)=>({x,y,id:i+1}))})
 await touch('Start',[[155,401],[245,401]])
 for(let i=1;i<=8;i++)await touch('Move',[[155-i*9,401-i*4],[245+i*9,401+i*4]])
 await touch('End',[])
 await ready()
 console.log('pinch',await ev(()=>[cam.zoom,cam.x,cam.y,pointers.size]))
 // #home/#timeIcon/#motion/#overview/#weather 都被搬进显示设置面板（#uxSettings），
 // 统一经主导航「设置」打开面板再真实点击，点完关面板继续操作地图。
 await ui.pick(page,'#home');await ready()
 await page.tap('#brand')
 await page.screenshot({path:'work/tests/'+name+'-nav.png'})
 await page.tap('#places button:nth-child(3)');await ready()
 await ui.weather(page,1)
 await ui.pick(page,'#timeIcon')
 await wait(300)
 await page.screenshot({path:'work/tests/'+name+'-rain.png'})
 await ui.pick(page,'#motion');await ui.pick(page,'#motion');await ui.pick(page,'#overview');await ready()
 console.log('after tour',await ev(()=>[cam.zoom,cam.x,cam.y,showNames,weather,minutes]))
 for(let [width,height] of [[320,568],[360,800],[375,667],[390,844],[414,896],[480,320],[568,320],[640,360],[750,375],[812,375],[844,390],[932,430],[768,1024],[1024,600],[1366,768],[1920,1080],[2560,1440]]){
  await page.setViewportSize({width,height});await wait(130)
  let issues=await ev(()=>{
   const list=[...document.querySelectorAll('button:not([hidden]),input,time')].filter(el=>el.getBoundingClientRect().width>0)
   let fails=[],fmt=el=>el.id||el.textContent.slice(0,5)
   for(let i=0;i<list.length;i++){
    let a=list[i].getBoundingClientRect()
    if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)fails.push('edge '+fmt(list[i]))
    for(let k=i+1;k<list.length;k++){
     let b=list[k].getBoundingClientRect()
     if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)fails.push('overlap '+fmt(list[i])+' '+fmt(list[k]))
    }
   }
   return fails
  })
  if(issues.length)console.log(width,height,issues)
  if(width===320||width===568||width===812)await page.screenshot({path:'work/tests/'+name+'-'+width+'.png',scale:'css'})
 }
 console.log('Errors',err)
 }finally{await browser.close()}
})()
