// 逐帧操控离线成品。虚拟时间只决定各帧间隔，所有点击、摇杆、摄像机和寻路由页面处理。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict')
;(async()=>{
 const preview=process.argv.includes('preview'),fps=25,width=1280,height=720
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let enc,complete,errors=[]
 try{
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',locale:'zh-CN'})
 page.on('pageerror',e=>{if(!errors.length)console.log(e.stack.slice(0,250));errors.push(e.message)})
 page.setDefaultTimeout(12000)
 const ev=(f,arg)=>page.evaluate(f,arg)
 const t0=new Date('2026-04-11T08:00:00.000Z')
 await page.clock.install({time:t0});await page.clock.pauseAt(new Date(+t0+1100))
 await page.goto(pathToFileURL('index.html').href)
 let ready=false
 for(let i=0;i<100&&!ready;i++){
  await page.clock.runFor(40);await page.waitForTimeout(32)
  ready=await ev(()=>activeLayer&&!activeLayer.mini&&!!overview&&profileReady&&!busy)
 }
 assert(ready,'场景未就绪')
 await ev(()=>{
  const arrow=document.createElement('div'),ring=document.createElement('div')
  arrow.style.cssText='position:fixed;left:0;top:0;z-index:2147483600;pointer-events:none;width:25px;height:30px;filter:drop-shadow(1px 2px 0 #14262650)'
  arrow.innerHTML='<svg viewBox="0 0 25 30" width="25" height="30"><path d="M2 2L2 23L8 18L13 28L18 25L13 16L22 16Z" fill="#fff9e7" stroke="#153d34" stroke-width="2.3" stroke-linejoin="round"/></svg>'
  ring.style.cssText='position:fixed;left:0;top:0;z-index:2147483599;pointer-events:none;width:42px;height:42px;box-shadow:0 0 0 2px #1e3f36a0;border:3px solid #ffdb70;border-radius:50%;background:#ffe98d25'
  window.mark=([x,y,age,rx,ry,alpha,held])=>{
   let host=closet.open?closet:document.body
   if(arrow.parentElement!==host)host.append(ring,arrow)
   arrow.style.opacity=alpha;arrow.style.transform='translate('+(Math.round(x)-2)+'px,'+(Math.round(y)-2)+'px) scale('+(held?.88:1)+')'
   ring.style.opacity=held?.9:Math.max(0,1-age/11);ring.style.transform='translate('+((held?x:rx)-21)+'px,'+((held?y:ry)-21)+'px) scale('+(held?.8:.5+Math.min(1,age/10)*.85)+')'
  }
 })
 let frame=0,pos=[590,380],lastClick=-100,cx=0,cy=0,opacity=1,held=false
 const n=s=>Math.max(1,Math.round(s*fps)),shot=()=>page.screenshot({type:'jpeg',quality:96,scale:'css',caret:'hide'})
 async function tick(){
  await page.clock.runFor(1000/fps)
  await ev(v=>mark(v),[...pos,frame-lastClick,cx,cy,opacity,held])
  if(!preview){
   let b=await shot()
   if(!enc.stdin.write(b))await once(enc.stdin,'drain')
  }
  frame++
 }
 async function hold(s){for(let i=0;i<n(s);i++)await tick()}
 async function locate(x){
  if(Array.isArray(x))return x
  let a=await page.locator(x).boundingBox()
  if(!a)throw Error('找不到 '+x)
  return [a.x+a.width*.5,a.y+a.height*.5]
 }
 async function fly(target,s=.4){
  const [a,b]=pos,[x,y]=await locate(target)
  for(let i=1;i<=n(s);i++){
   let f=i/n(s),u=f*f*(3-2*f)
   pos=[a+(x-a)*u,b+(y-b)*u];await page.mouse.move(...pos);await tick()
  }
 }
 function ring(){lastClick=frame;[cx,cy]=pos}
 async function tap(q,s=.4,t=.22){
  await fly(q,s);await page.mouse.click(...pos);ring();await hold(t)
 }
 async function still(name){
  if(preview)await page.screenshot({path:'work/tests/movie-'+name+'.png',scale:'css',caret:'hide'})
  let state=await ev(()=>[myLook.nick,roam.active,Math.round(roam.x),Math.round(roam.y),roam.pct,!!roam.goal,!!activeLayer?.mini,roam.responses,$('clock').textContent])
  console.log(name,frame,(frame/fps).toFixed(2),JSON.stringify(state))
 }
 if(!preview){
  let args=['-v','error','-y','-f','image2pipe','-framerate','25','-vcodec','mjpeg','-i','pipe:0']
  if(fs.existsSync('work/score.wav'))args.push('-i','work/score.wav','-af','atrim=0:26.52,afade=t=in:st=0:d=0.55,afade=t=out:st=25.27:d=1.25,volume=0.80','-c:a','aac','-b:a','176k')
  args.push('-c:v','libx264','-threads','4','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','outputs/SWUST-Walk.mp4')
  enc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
  complete=once(enc,'close')
 }
 await hold(.48)
 await tap('#avatarLaunch',.62,.52)
 await tap('#nick',.54,.12)
 await page.keyboard.press('Control+a')
 for(let ch of ['青','团','呀']){await page.keyboard.insertText(ch);await hold(.14)}
 await tap('[data-kind=hair][data-value="2"]',.43,.33)
 await tap('[data-kind=hairDye][data-value="1"]',.22,.22)
 await tap('[data-kind=shirt][data-value="1"]',.35,.27)
 await tap('[data-kind=addon][data-value="1"]',.24,.28)
 await tap('#tryWave',.43,.45);await still('dress')
 await fly('#beginWalk',.56);await hold(.25)
 await page.mouse.click(...pos);ring();await hold(.9);await still('begin')
 assert(await ev(()=>roam.active&&myLook.nick==='青团呀'&&myLook.hair===2))
 const initial=await ev(()=>[scale,myLook.lockPx,playerPixelSize(view.width/view.clientWidth)])
 assert(initial[1]>0)
 await tap('#minus',.62,.42);await tap('#minus',.15,.52);await still('far')
 const zoomedOut=await ev(()=>[scale,playerPixelSize(view.width/view.clientWidth)])
 assert(zoomedOut[0]<initial[0]*.68&&zoomedOut[1]===initial[2])
 await tap('#plus',.28,.38);await tap('#plus',.12,.48);await still('close')
 assert(await ev(init=>Math.abs(scale-init[0])<.01&&playerPixelSize(view.width/view.clientWidth)===init[2],initial))
 await fly('#stick',.72)
 await page.mouse.down();held=true;ring()
 let [sx,sy]=pos
 await fly([sx+34,sy+14],.24);await hold(.48);await still('stick')
 await page.mouse.up();held=false
 await tap('#sayHello',.29,.82);await still('hello')
 await tap('#goRun',.23,.25)
 await tap('#chooseGoal',.69,.42)
 await tap('#bridgeMode',.43,.46);await fly('#places button:nth-child(2)',.56);await hold(.32);await still('menu')
 await page.mouse.click(...pos);ring();await hold(.44)
 assert(await ev(()=>roam.goalTitle==='四海湖心岛'&&roam.run))
 await fly([448,374],.67)
 for(let i=0;i<8;i++){opacity=1-i/7;await tick()}
 await still('route');await hold(2.66);await still('lake')
 assert(await ev(()=>roam.x===1235&&roam.y===926&&!roam.goal))
 opacity=1
 await tap('#weather',.58,.28);await tap('#weatherChoices button:nth-child(2)',.32,.42)
 await still('rain');await tap('#timeIcon',.87,.38)
 await tap('#sayHello',.45,.35)
 await fly([329,512],.27)
 for(let i=0;i<8;i++){opacity=1-i/7;await tick()}
 await still('night')
 await page.keyboard.press('h');await hold(1.32);await still('finish')
 assert.equal(errors.length,0)
 if(enc){enc.stdin.end();const [exit]=await complete;assert.equal(exit,0);enc=null}
 console.log('OK',frame,'frames',frame/fps,'seconds')
 }finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await browser.close()}
})()
