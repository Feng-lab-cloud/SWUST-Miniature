// 三个可切换的台阶场景使用和大地图相同的标高。核验导览弹窗、逆投影、落脚和锁高。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1260,height:780},deviceScaleFactor:1,offline:true,locale:'zh-CN',reducedMotion:'reduce'})
 const ev=(fn,args)=>p.evaluate(fn,args),tap=x=>p.click(x),errors=[]
 fs.mkdirSync('work/tests',{recursive:true})
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,260))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
 const ready=()=>p.waitForFunction(()=>typeof activeLayer!=='undefined'&&activeLayer&&overview&&!activeLayer.mini&&canDraw(activeLayer)&&!transit&&!firstPaint&&!busy)
 await ready();await tap('#brand');await tap('#viewSteps')
 for(const [i,type] of [[93,'hill'],[94,'watersteps'],[15,'dance']]){
  await p.selectOption('#roomSelect',String(await ev(i=>studyPlaces.get(i),i)))
  await p.waitForFunction(type=>room.open&&!roomFrame&&stagePlayer.type===type&&stagePlayer.view,type)
  assert(await ev(()=>!$('stepPlay').hidden&&!$('stepActor').hidden&&stagePlayer.place===0))
  await tap('#stepPlay');await p.waitForFunction(()=>stagePlayer.playing&&stagePlayer.place>.054)
  await tap('#stepPlay');const a=await ev(()=>stagePlayer.place)
  await tap('#roomSide');await p.waitForFunction(()=>!roomFrame)
  assert.equal(await ev(()=>stagePlayer.place),a)
  await ev(()=>{stagePlayer.place=.994});await tap('#stepPlay')
  await p.waitForFunction(()=>!stagePlayer.playing&&stagePlayer.place===1)
  await tap('#stepPlay');await p.waitForFunction(()=>stagePlayer.playing&&stagePlayer.place<.5)
 }
 await p.selectOption('#roomSelect',String(await ev(()=>studyPlaces.get(stairStart))))
 await p.waitForFunction(()=>stagePlayer.type==='hill'&&!roomFrame)
 await tap('#roomFront');await p.waitForFunction(()=>!roomFrame)
 await p.screenshot({path:'work/tests/hill-front.png'})
 await tap('#roomWalk');await p.locator('#spawn').waitFor()
 assert.equal(await p.inputValue('#spawn'),'93')
 await tap('#beginWalk');await ready()
 assert(await ev(()=>roam.active&&roam.nearest===93&&!stagePlayer.frame&&!room.open))
 const geometry=await ev(()=>{
  const rows=[],fail=[],trace=[],bad=[],open=[];
  const q=[
    ['林间右阶',hillP,86,-2,8.16],['林间左阶',hillP,86,-2,-8.16],
    ['东侧右阶',axisPool,65,9,9.26],['东侧左阶',axisPool,65,9,-9.26],
    ['西侧右阶',axisPool,-60,-8,9.26],['西侧左阶',axisPool,-60,-8,-9.26],
    ...danceGaps.map((v,k)=>['舞池'+k,(r,a)=>[1186+r*cos(a),866.5+.575*r*sin(a)],35.3,6,v]),
    ['逸夫馆',(d,v)=>project(1614,994,.69)(v,d),42.6,32.6,0],
    ['西区图书馆',(d,v)=>project(645.8,583,-.721)(v-9,-d),50.1,22.1,0],
    ['体育馆',(d,v)=>project(1994,1044,-.72)(-d,v),72,56,-10],
    ['东八',(d,v)=>eightPlan(.473+v*.00475,d/16),22.6,2.1,0]
  ];
  for(const [name,projectPath,from,to,v] of q){
   const descent=name.startsWith('舞池');
   let high=0,low=0,missed=0,motion=0,closer=0;
   const n=ceil(abs(to-from)*8);
   let prev;
   for(let j=0;j<=n;j++){
    const [x,y]=projectPath(lerp(from,to,j/n),v),z=surfaceHeight(x,y);
    if(!canStep(x,y)&&!missed++)bad.push([name,x,y]);
    if(j&&(descent?(z-prev)>.016:(prev-z)>.016))fail.push([name,j,prev,z]);
    if(abs(z-prev)>.057)motion++;
    if(j%5===0&&abs(z)>.28){
     const y1=targetGroundY(x,floorY(x,y));
     if(abs(y-y1)<.57)closer++
    }
    high=max(high,z);low=min(low,z);prev=z;
   }
   rows.push([name,+(high-low).toFixed(2),motion,closer]);
   if(motion<7||high-low<2.9||closer<3)fail.push([name,motion,closer])
  }
  for(let k=0;k<2;k++){
   const p=twinMap(k);
   open.push(canStep(...p(0,0)),!canStep(...p(-17,0)),!canStep(...p(17,0)))
  }
  open.push(!canStep(...hillP(51,0)),!canStep(...axisPool(28,0)),!canStep(...axisPool(0,0)))
  return {rows,fail:fail.slice(0,6),bad,open}
 })
 console.log(JSON.stringify(geometry))
 assert.deepEqual(geometry.fail,[]);assert.deepEqual(geometry.bad,[]);assert(geometry.open.every(Boolean))
 const tracks=await ev(()=>{
  const out=[];
  for(const [a,b] of [[hillP(86,8.22),hillP(-.5,8.22)],[hillP(1,-8.11),hillP(85,-8.11)],[axisPool(65.2,9.26),axisPool(-60.9,9.26)],[[1186+35*cos(3.88),866.5+.575*35*sin(3.88)],[1186,866.5]]]){
   stopTrail();roam.x=a[0];roam.y=a[1];roam.follow=true;transit=null;centerWalker(true)
   const locked=playerPixelSize(1);startTrail(...b)
   let frames=0,lo=0,hi=0,maxLift=0,blocked=0,sizeChanged=false;
   while(roam.goal&&frames++<1800){
    const prev=surfaceHeight(roam.x,roam.y);moveSteps(1/60);
    const z=surfaceHeight(roam.x,roam.y);
    maxLift=max(maxLift,abs(z-prev));lo=min(lo,z);hi=max(hi,z);
    if(!canStep(roam.x,roam.y))blocked++;
    if(abs(playerPixelSize(1)-locked)>.001)sizeChanged=true
   }
   out.push({frames,lo,hi,maxLift,blocked,sizeChanged,err:hypot(roam.x-b[0],roam.y-b[1])})
  }
  return out
 })
 console.log(tracks)
 assert(tracks.every(t=>t.frames>50&&t.frames<1800&&t.err<.1&&t.blocked===0&&!t.sizeChanged&&t.maxLift<.61))
 assert.equal(tracks[0].hi,18.9);assert.equal(tracks[2].hi,9.72);assert.equal(tracks[3].lo,-6.6)
 await ready();await p.keyboard.down('a');await p.waitForTimeout(340);await p.keyboard.up('a')
 assert(await ev(()=>roam.active&&roam.x<1185&&canStep(roam.x,roam.y)))
 assert.deepEqual(errors,[])
 console.log('All staircases, raised landings, viewing angles and walking paths passed.')
 }finally{await browser.close()}
})()

