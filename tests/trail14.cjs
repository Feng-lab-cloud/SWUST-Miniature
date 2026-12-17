// 用真实寻路、固定的绘制延迟和可控帧步长复现路线拐角，无需让用户的设备真的变慢。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  for(const [width,height,ratio] of [[1328,789,1],[390,844,2],[844,390,2]]){
   const p=await b.newPage({viewport:{width,height},offline:true,reducedMotion:'reduce',deviceScaleFactor:ratio,isMobile:ratio>1,hasTouch:ratio>1})
   p.setDefaultTimeout(70000)
   const errors=[];p.on('pageerror',e=>{errors.push(e.message)})
   await p.goto(pathToFileURL('index.html').href+PLANAR)
   await p.waitForFunction(()=>activeLayer&&!activeLayer.mini&&overview&&!busy&&!transit)
   const run=await p.evaluate(()=>{
    createWalkMap()
    const pairs=[[22,2],[2,22],[15,2],[2,94],[93,15],[15,93],[0,15],[7,3],[11,16],[12,21],[24,23]]
    const paths=pairs.map(([a,b])=>{
     const pt=siteSpot(a),goal=siteSpot(b),it=planSteps(pt,goal)
     let state
     do{state=it.next()}while(!state.done)
     return {pt,goal,route:state.value}
    })
    const results=[]
    let clock=0,complete=0,requests=0,latency=0,pixels=0,peak=0
    const native={ticket,lastPaintRequest,painter,cam,detail,activeLayer,redrawAt,overview,typicalBake,busy,roam:{...roam},cache:layerCache.slice(),flight}
    try{
     // 仅替换工作线程的完成时刻，仍使用实际底图范围、比例、地形与图块选择函数。
     painter={postMessage(){
      requests++;complete=clock+latency
      const size=ceil(busy.area.w*busy.q)*ceil(busy.area.h*busy.q)
      pixels+=size;peak=max(peak,size)
     }}
     for(const ms of [180,460,830,1050]){
      latency=ms
      const stats=[]
      for(const {pt,goal,route} of paths){
       let [x,y]=pt,misses=0,frames=0,rush=0
       Object.assign(roam,{active:true,fast:true,follow:true,moving:true,x,y,next:0,goal,route,search:null})
       cam={x,y:floorY(x,y)-3.4,overall:false,zoom:walkerScale()};viewport()
       requests=0;redrawAt=0;typicalBake=clamp(ms,48,520);busy=null;flight=null
       layerCache.length=0
       detail=null;pixels=peak=0
       cameraLayer(clock)
       detail=cached({...busy,season,elapsed:ms,soil:{},mini:false})
       busy=null;requests=0
       const dt=1/30
       while(roam.next<route.length&&frames<8400){
        const prevX=x,prevY=y
        clock+=1000*dt;frames++
        let move=walkPace(true)*dt
        while(move>.00001&&roam.next<route.length){
         const [a,b]=route[roam.next],d=groundDistance(x-a,y-b)
         if(d<=move+1e-7){move-=d;x=a;y=b;roam.next++}
         else{x+=(a-x)*move/d;y+=(b-y)*move/d;move=0}
        }
        Object.assign(roam,{x,y,vx:(x-prevX)/dt,vy:(y-prevY)/dt})
        cam.x=x;cam.y=floorY(x,y)-3.4;viewport()
        if(busy&&clock>=complete){
         const layer=cached({...busy,soil:{},elapsed:ms});if(!busy.ahead)detail=layer
         busy=null;if(layerCache.length>5)layerCache.pop()
        }
        const before=requests
        const l=cameraLayer(clock)
        if(l.mini)misses++
        if(before!==requests&&!busy.ahead)rush++
       }
       if(x!==goal[0]||y!==goal[1]||!frames)throw Error('路线端点不匹配')
       stats.push({frames,misses,requests,rush,pixels,peak})
      }
      results.push({ms,stats})
     }
    }finally{
     ;({ticket,lastPaintRequest,painter,cam,detail,activeLayer,redrawAt,overview,typicalBake,busy,flight}=native)
     layerCache.splice(0,layerCache.length,...native.cache);Object.assign(roam,native.roam);viewport()
    }
    return results
   })
   for(const {ms,stats} of run){
    const sum=k=>stats.reduce((acc,r)=>acc+r[k],0)
    const peak=Math.max(...stats.map(s=>s.peak))
    assert.equal(stats.length,11)
    assert.equal(sum("misses"),0,width+" / "+ms+" ms 出现低清图")
    assert.equal(sum("rush"),0,width+" / "+ms+" ms 预绘未赶上")
    assert(peak>0&&peak<3410000)
    console.log(width,ms+" ms",sum("frames"),"frames",sum("requests"),"tiles",Math.round(sum("pixels")/1e6),"MP",sum("misses"),"low resolution")
   }
   await p.close();assert.deepEqual(errors,[])
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})