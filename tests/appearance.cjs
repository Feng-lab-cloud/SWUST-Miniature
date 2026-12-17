// 对照固定时刻的像素、模拟真实滑杆输入，并检查异步光照不会覆盖新的时刻。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict')
const ui=require('./ui-nav.cjs')
const dir='work/bench/';fs.mkdirSync(dir,{recursive:true})
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let errors=[]
 try{
  const page=await browser.newPage({viewport:{width:1296,height:778},reducedMotion:'reduce',offline:true})
  page.setDefaultTimeout(36000)
  page.on('pageerror',e=>{if(!errors.length)console.log(e.stack.slice(0,330));errors.push(e.message)})
  page.on('console',e=>{if(e.type()==='warning')console.log(e.text().slice(0,95))})
  const ev=(f,a)=>page.evaluate(f,a)
  const ready=()=>page.waitForFunction(()=>!busy&&activeLayer&&overview&&!dirty&&!transit&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom))&&(!window.waitForSun||window.waitForSun()))
  // 统一地面、水系、道路与建筑几何及初始机位，保留两版各自的光照、遮挡、UI 和画面生成逻辑。
  // 避免把西区重新建模后产生的树位和窗格变化误报为光照误差。
  const current=fs.readFileSync('index.html','utf8'),previous=fs.readFileSync('history/v81/campus.html','utf8')
  const districts=/const campus='M312 952[\s\S]*?(?=\/\/ 对照岸边灯位生成水下色带)/
  const geometry=current.match(districts)?.[0];assert(geometry&&districts.test(previous))
  const file=dir+'previous-with-current-geometry.html'
  // 在两份渲染器间复用同一套投影物清单，基线保留原有的光照求解、更新节奏与缓存。
  const cast=/function collectSunGeometry\([^]*?\n\}/
  assert(cast.test(previous)&&cast.test(current))
  // 共用落点周围的绿化净空，避免把落点调树造成的像素差误认为光照误差。
  await page.goto(pathToFileURL('index.html').href+PLANAR);await ready()
  const clearings=await ev(()=>JSON.stringify([...startingSpots,islandStart]))
  const bounds=/const leftEdge=[^;]+;/
  assert(bounds.test(previous)&&bounds.test(current))
  // 用同一组人物路径、标高和路灯位置，隔离光照算法的差异。
  const crowd=/function wet\([^]*?(?=function drawAfterDark)/
  assert(crowd.test(previous)&&crowd.test(current))
  const street=/function placeStreets\(\)\{[^]*?\n\}/
  const fields=/function fieldDetails\(\)\{[^]*?\n\}/
  assert([current,previous].every(s=>street.test(s)&&fields.test(s)))
  const shared=previous.replace(street,()=>current.match(street)[0]).replace(fields,()=>current.match(fields)[0]).replace(crowd,()=>current.match(crowd)[0]).replace(bounds,()=>current.match(bounds)[0]).replace(districts,()=>geometry+'\nreserveLandings('+clearings+');\n').replace(cast,()=>current.match(cast)[0])
  fs.writeFileSync(file,shared)
  const files=[file,'index.html']
  let pairs=[]
  for(let i=0;i<files.length;i++){
   await page.goto(pathToFileURL(files[i]).href+'#1185,854,1&t=18.2167&s=0&w=0&d=1&l=0&o=0');await ready()
   if(i===1)await ev(()=>{
    window.waitForSun=()=>!seekingLight&&!!solarCache&&solarCache.layer===activeLayer&&solarCache.key===lightKey(lightTick(activeLayer,lighting(),minutes))
   })
   for(const [which,m,w] of [['eight',1093,0],['eight',762,0],['library',1169,0],['library',1250,1],['west',431,0],['west',775,2]]){
    await ev(([where,m,w])=>{
     ambient=false;simTime=17.25;auto=false;minutes=m;changeWeather(w);useTilt=true
     travel(...({eight:[1185,854,1],library:[1494,1012,1.4],west:[645,545,1.71]})[where]);dirty=true
    },[which,m,w]);await ready()
    const data=await ev(()=>view.toDataURL('image/png'))
    const key=which+'-'+m
    if(!i){pairs.push(data);continue}
    const diff=await ev(async data=>{
     const img=new Image();img.src=data;await img.decode()
     const q=use(makeCanvas(view.width,view.height))
     q.drawImage(img,0,0);let a=q.getImageData(0,0,view.width,view.height).data
     q.drawImage(view,0,0);let b=q.getImageData(0,0,view.width,view.height).data
     let M=0,cnt=0,tot=0
     for(let i=0;i<a.length;i+=4){
      const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
      M=Math.max(d,M);tot+=d;cnt+=Number(d>2)
     }
     return {diff:cnt,max:M,mean:+(tot/(a.length/4)).toFixed(4),dimensions:[view.width,view.height]}
    },pairs.shift())
    console.log('frame',key,JSON.stringify(diff));assert(diff.mean<.5&&diff.diff<1296*778*.02)
   }
  }
  await ev(()=>{minutes=1093;changeWeather(0);travel(1185,854,1);dirty=true});await ready()
  await ev(()=>{window.watch=[];window.track=()=>{
   const cur=solarCache?.minute,stamp=performance.now()
   if(window.live)watch.push([stamp,minutes,cur,!!seekingLight])
   if(window.live)requestAnimationFrame(track)
  };window.live=true;requestAnimationFrame(track)})
  const box=await ui.scrollTo(page,'#hour'),b={x:box.x-box.width/2,y:box.y-box.height/2,width:box.width,height:box.height},y=b.y+b.height*.5
  await page.mouse.move(b.x+b.width*.29,y);await page.mouse.down();await page.mouse.move(b.x+b.width*.85,y,{steps:100});await page.mouse.up()
  let last=await ev(()=>performance.now());await ready()
  const rec=await ev(last=>{
   window.live=false
   let v=watch.filter(a=>a[2]>0&&a[1]>435&&a[1]<1130&&a[3])
   const dif=v.map(a=>Math.abs(a[1]-a[2])).sort((a,b)=>a-b)
   return {delay:Math.round(performance.now()-last),samples:watch.length,touched:v.length,scene:activeLayer.ticket,exact:waitForSun(),value:minutes,map:solarCache?.minute,lagMid:dif[Math.floor(dif.length/2)],lag95:dif[Math.floor(dif.length*.95)],frames:new Set(v.map(a=>a[2])).size,worker:!!lightThread,stats:lightStats}
  },last)
  console.log('real scrub',JSON.stringify(rec));assert(rec.exact&&rec.worker&&rec.samples>10&&rec.delay<2100)
  await ui.tap(page,'#play');await page.waitForTimeout(160);await ui.tap(page,'#seasons button:nth-child(3)');await ui.tap(page,'#weather');await ui.tap(page,'#weatherChoices button:nth-child(2)')
  await ui.tap(page,'#clockBtn');await ui.tap(page,'#momentList button:nth-child(4)');await ready()
  await page.waitForTimeout(450);assert(await ev(()=>waitForSun()&&!auto&&season===2&&weather===1&&minutes===phaseMinutes()[3]&&!lightFailed))
  const stats=await ev(()=>({light:lightStats,frames:layerCache.map(l=>l.fields?.size),n:layerCache.length}))
  console.log('rapid changes',stats)
  assert.deepEqual(errors,[])
  console.log('Lighting and previous version checked.')
 }finally{await browser.close()}
})()

