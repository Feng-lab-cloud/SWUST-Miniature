const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict')
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1310,height:823}})
  const pageErrors=[];p.on('pageerror',e=>{console.log(e.message);pageErrors.push(e.message)})
  await p.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
  await p.goto(pathToFileURL('index.html').href+PLANAR)
  await p.waitForFunction(()=>overview&&!dirty&&!busy&&activeLayer&&!firstPaint)
  const points=await p.evaluate(async()=>{
   const painted=new Map(),renderer=createDrawingWorker('workerEntry')
   const local=(x,y)=>floor(x/360)+floor(y/318)*100
   for(let [x,y] of startingSpots){
    const key=local(x,y);
    if(painted.has(key))continue;
    const area={x:floor(x/360)*360-72,y:floor(y/318)*318-72,w:504,h:462}
    const tile=await new Promise((resolve,reject)=>{
     renderer.onmessage=e=>e.data.failure?reject(new Error(e.data.failure)):resolve(e.data)
     renderer.onerror=e=>reject(new Error(e.message))
     renderer.postMessage({area,season:0,weather:0,minutes:1031,q:2.52,mini:false,walking:true,ticket:key})
    })
    const {mq,data}=tile;painted.set(key,{mq,data,area})
    tile.base.close();tile.night.close();tile.soil?.close()
   }
   renderer.terminate()
   createWalkMap();indexBuildings();
   let a,s
   const shade=(x,y)=>a.data.data[(floor((y-a.area.y)*s)*a.data.width+floor((x-a.area.x)*s))*4+3]>128
   function check(x,y){
    let f=0,c=0,t=0,u=0
    for(let dy=0;dy<=6;dy+=1.5)for(let dx of [0,-1.35,1.35]){
     const roof=buildingAt(x+dx,y-dy,true)>=0,m=shade(x+dx,y-dy)
     if(roof){c++;if(!dx)f++}
     if(m){t++;if(!dx)u++}
    }
    return [f,c,u,t]
   }
   return startingSpots.map(([x,y],i)=>{
    a=painted.get(local(x,y));s=a.mq;
    const [roof,width,shade,cover]=check(x,y);
    return {i,site:sites[i][0],x,y,roof,width,shade,cover,walkable:canStep(x,y),cost:stepCost(x,y)}
   })
  })
  assert.equal(points.length,105)
  const errors=points.filter(a=>a.roof>0||a.width>0||a.shade>=2||!a.walkable)
  if(errors.length)console.log(JSON.stringify(errors))
  assert.deepEqual(errors,[])
  assert(points[11].cost===10&&points[10].cost===10)
  console.log('All',points.length,'standing positions passed the near-view visibility check')
  // 验证已有近景缓存切换为漫游时会补上地面层。
  await p.evaluate(()=>{jump(11,false)})
  await p.waitForFunction(()=>!transit&&activeLayer&&!activeLayer.mini&&canDraw(activeLayer)&&!busy&&!dirty)
  await p.click('#uxNav [data-uxact="walk"]')
  await p.selectOption('#spawn','11');await p.click('#beginWalk')
  await p.waitForFunction(()=>roam.active&&!transit&&activeLayer?.soil&&canDraw(activeLayer)&&!busy)
  await p.evaluate(()=>{
   const p=siteSpot(11)
   if(roam.x!==p[0]||roam.y!==p[1]||!roam.follow||roam.nearest!==11)throw Error('图书馆落脚点')
   if(!canStep(616,571)||buildingAt(616,571,true)!==11)throw Error('图书馆后方采样位置')
   roam.x=616;roam.y=571;dirty=true
  })
  await p.waitForFunction(()=>roam.shade>.8)
  assert(await p.evaluate(()=>activeLayer?.soil&&!!revealCanvas&&roam.active&&canStep(roam.x,roam.y)))
  fs.mkdirSync('work/tests',{recursive:true})
  await p.screenshot({path:'work/tests/library-behind.png'})
  await p.evaluate(()=>{[roam.x,roam.y]=siteSpot(11);dirty=true})
  await p.waitForFunction(()=>roam.shade===0)
  await p.screenshot({path:'work/tests/library-visible.png'})
  assert.deepEqual(pageErrors,[])
  console.log('Ground and roof occlusion passed')
 }finally{await b.close()}
})()
