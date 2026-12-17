const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict')
const ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1300,height:790},reducedMotion:'reduce'})
 p.on('pageerror',e=>{errors.push(e.message);if(errors.length<2)console.log(e.stack.slice(0,320))})
 const ev=(f,a)=>p.evaluate(f,a),tap=s=>ui.tap(p,s)
 p.setDefaultTimeout(35000)
 await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0')
 const ready=()=>p.waitForFunction(()=>activeLayer&&!dirty&&!transit&&!busy&&canDraw(activeLayer)&&!activeLayer.mini&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom)))
 await ready()
 await ui.nav(p,'walk');await p.selectOption('#spawn','15');await tap('#beginWalk');await ready()
 fs.mkdirSync('work/tests',{recursive:true})
 const info=await ev(()=>{
  auto=false;ambient=false;simTime=15.27;minutes=1271;dirty=true;clearUi(true)
  const L=lighting(),list=activeLayer.solar.poles,sorted=[]
  for(let i=0;i<activeLayer.solar.lampEnd;i+=3){
   const x=list[i],y=list[i+1],h=list[i+2]
   if(!visible(x,y,-2))continue
   for(let k=0;k<8;k++){
    const a=k*TAU/8,u=x+.54*h*cos(a),v=y+.33*h*sin(a)
    const beam=lampAt(u,v,L)
    if(Math.abs(u-x)<2.6||!beam||!canStep(u,v)||blocked(u,v-.8)||blocked(u,v-3.6)||wet(u,v))continue
    sorted.push({x,y,u,v,p:beam.power,d:hypot(u-1200,v-870)})
   }
  }
  sorted.sort((a,b)=>a.d-b.d)
  if(!sorted.length)throw Error(JSON.stringify([list.length,list.slice(0,12),box,L.n,activeLayer.mini,!!navCells]))
  const best=sorted[0],day=sunState(1093,0,0),img=avatarTile(myLook,0,0,false,false,0)
  let before=use(img).getImageData(0,0,32,36).data
  const measured=(l,vis,bulb)=>{
   const part=lightAvatar(img,l,vis,bulb),row=use(part).getImageData(0,0,32,36).data
   let r=0,g=0,b=0,n=0
   for(let i=0;i<row.length;i+=4){
    if(row[i+3]!==before[i+3])throw Error('像素边界变化')
    if(!row[i+3])continue
    r+=row[i];g+=row[i+1];b+=row[i+2];n++
   }
   return [round(r/n),round(g/n),round(b/n)]
  }
  const lit=measured(day,1,null),shade=measured(day,0,null),night=measured(L,0,null),lamp=measured(L,0,lampAt(best.u,best.v,L))
  let after=use(img).getImageData(0,0,32,36).data
  if(!after.every((v,i)=>v===before[i]))throw Error('改动了人物原图')
  return {best,lit,shade,night,lamp}
 })
 console.log('Local light',JSON.stringify(info))
 assert(info.best.p>.45&&info.lit[0]>info.shade[0]+16&&info.lamp[0]>info.night[0]+12&&info.lamp[2]<info.night[2]+12)
 await ev(({u,v})=>{roam.x=u;roam.y=v;roam.follow=false;travel(u,v-3,3.4);dirty=true},info.best)
 await ready()
 let height
 for(const [name,t,w] of [['dawn',431,0],['sunset',1093,0],['lamp',1271,0],['rain',1250,1]]){
  await ev(([t,w])=>{minutes=t;changeWeather(w);dirty=true},[t,w]);await ready()
  const v=await ev(()=>playerPixelSize(view.width/view.clientWidth))
  if(t===1271)assert(await ev(()=>lampAt(roam.x,roam.y,lighting())?.power>.33))
  height??=v;assert.equal(v,height)
  await p.screenshot({path:'work/tests/lighting-'+name+'.png',clip:{x:342,y:202,width:616,height:385}})
 }
 await tap('#show');await tap('#quitWalk');await ready()
 await ev(()=>{travel(1494,1012,1.4);changeWeather(0);dirty=true});await ready()
 const seq=await ev(()=>{
  auto=true;let list=[],stages=[]
  for(const m of [1092,1092.6,1093.2,1093.8,1094.4,1095,1095.6,1130,1169,1271,360,436,761,1080]){
   minutes=m;paint(performance.now())
   const n=solarCache,vis=n.visibility,v2=n.nextVisibility
   let total=0
   for(let i=0;i<vis.length;i+=19)total+=v2?lerp(vis[i],v2[i],n.ratio):vis[i]
   list.push([m,n.key,Number((n.ratio||0).toFixed(3)),Math.round(total)])
   stages.push(!!movingLight)
  }
  const wires=activeLayer.solar.ribbons.length
  playTime(false);paint(performance.now())
  return {list,stages,stopped:!movingLight,wires}
 })
 console.log('Blend',JSON.stringify(seq.list.slice(0,7)),seq.stopped,seq.wires)
 assert.deepEqual(seq.list.slice(0,7).map(a=>a[2]),[0,.2,.4,.6,.8,0,.2])
 const increments=seq.list.slice(1,6).map((a,i)=>a[3]-seq.list[i][3])
 assert(Math.max(...increments)-Math.min(...increments)<=2)
 assert(seq.stopped&&seq.stages[0]&&!seq.stages[9]&&seq.wires>=8)
 assert.deepEqual(errors,[]);console.log('Smooth playback and local lighting passed.')
 }finally{await browser.close()}
})()
