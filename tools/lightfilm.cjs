// 直接按成品的画布逐帧输出，仅在合成画布上加时钟和地点。每帧重新求解阴影，让日照越过交互版的帧缓存。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict')
const width=1440,height=900,fps=25,frames=575,firstEnd=251,secondStart=227,preview=process.argv.includes('preview')
const marks=[[0,371],[2.7,431],[4.8,536],[7.45,762],[9.55,955],[11.6,1032],[14.49,1093],[16.78,1134],[18.91,1169],[21.15,1232],[22.96,1271]]
function ease(t){return t*t*(3-2*t)}
function tc(t){
 let j=1
 while(j<marks.length-1&&t>marks[j][0])j++
 const [b,y]=marks[j],[a,x]=marks[j-1],s=(t-a)/(b-a)
 const delta=i=>(marks[i][1]-marks[i-1][1])/(marks[i][0]-marks[i-1][0])
 const slope=i=>i===0||i===marks.length-1?0:2/(1/delta(i)+1/delta(i+1))
 return x+ease(s)*(y-x)+(b-a)*s*(1-s)*((1-s)*slope(j-1)-s*slope(j))
}
const keyframes=[0,30,68,125,186,225,227,239,250,262,322,362,420,473,534,574]
;(async()=>{
 fs.mkdirSync('work/lightfilm',{recursive:true});fs.mkdirSync('outputs',{recursive:true})
 let browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true}),enc,complete,errors=[],saved=0
 try{
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN',offline:true})
 page.on('pageerror',e=>{if(!errors.length)console.log(e.stack.slice(0,350));errors.push(e.message)})
 page.setDefaultTimeout(42000)
 const ev=(f,arg)=>page.evaluate(f,arg)
 await page.goto(pathToFileURL('index.html').href)
 const ready=()=>page.waitForFunction(()=>activeLayer&&!transit&&!dirty&&!busy&&canDraw(activeLayer)&&!activeLayer.mini&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom)))
 await ready()
 if(!preview){
  let args=['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0']
  if(fs.existsSync('work/score.wav'))args.push('-i','work/score.wav','-af','atrim=0:23,afade=t=in:st=0:d=0.85,afade=t=out:st=21.05:d=1.95,volume=0.76','-c:a','aac','-b:a','176k')
  args.push('-c:v','libx264','-threads','4','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','work/lightfilm/final.mp4')
  enc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true});complete=once(enc,'exit')
 }
 await ev(([w,h,st,en])=>{
  ambient=false;auto=false;useTilt=true;showNames=false;clearUi(true);dirty=true
  if(view.width!==w||view.height!==h)throw Error('错误画布比例')
  const cvs=()=>Object.assign(document.createElement('canvas'),{width:w,height:h})
  let out=cvs(),ctx=out.getContext('2d',{alpha:false}),tail=new Map()
  function caption(t,L,n,r){
   const blend=Math.max(0,Math.min(1,(n-st)/(en-st-1))),alpha=1-Math.sin(blend*Math.PI)
   ctx.save()
   const grad=ctx.createLinearGradient(0,h-188,0,h)
   grad.addColorStop(0,'#07162b00');grad.addColorStop(.57,'#081d3238');grad.addColorStop(1,'#061324a6')
   ctx.fillStyle=grad;ctx.fillRect(0,h-188,w,188)
   ctx.fillStyle='#fff9e9';ctx.shadowColor='#0823358a';ctx.shadowBlur=5;ctx.shadowOffsetY=2
   ctx.textAlign='left'
   ctx.font='500 44px "Segoe UI", "Arial", sans-serif'
   ctx.fillText(stamp(t),56,h-53)
   ctx.fillRect(188,h-83,1.4,30)
   ctx.globalAlpha=alpha;ctx.font='600 23px "Microsoft YaHei",sans-serif'
   ctx.fillText(r?'九洲湖  ·  逸夫图书馆':'四海湖  ·  东八楼',211,h-59)
   ctx.globalAlpha=.95;ctx.font='500 19px "Microsoft YaHei",sans-serif';ctx.textAlign='right'
   ctx.fillText('微缩西科大    /    青义校园',w-56,h-58)
   ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle='#fef8e869';ctx.fillRect(56,h-32,w-112,2)
   const end=(w-112)*(t-371)/900
   ctx.fillStyle='#ffdd95';ctx.fillRect(56,h-32,end,2);ctx.beginPath();ctx.arc(56+end,h-31,4.4,0,2*Math.PI);ctx.fill()
   ctx.restore()
  }
  window.renderStamp=([t,time,n,r])=>{
   minutes=t;simTime=time
   const L=lighting()
   const key=lightKey(lightTick(activeLayer,L,minutes))
   if(!activeLayer.fields?.has(key)||L.n<1||L.dusk||L.gold){
    trimSun(activeLayer,0);solarCache=null
    rememberLight(activeLayer,{...solarMaps(activeLayer,L),minute:minutes,key})
   }
   paint(performance.now())
   if(!r&&n>=st){let snap=cvs();snap.getContext('2d').drawImage(view,0,0);tail.set(n,snap);return null}
   ctx.drawImage(view,0,0)
   if(r&&n<en){
    let snap=tail.get(n)
    if(!snap)throw Error('过渡帧缺失 '+n)
    let x=(en-1-n)/(en-st-1);ctx.globalAlpha=x*x*(3-2*x);ctx.drawImage(snap,0,0);ctx.globalAlpha=1;tail.delete(n)
    let fall=Math.sin(Math.PI*x)**2
    if(fall>.01){ctx.save();ctx.filter='blur('+(6*fall).toFixed(2)+'px)';ctx.drawImage(out,-1,-1,w+2,h+2);ctx.restore()}
   }
   caption(t,L,n,r)
   return out.toDataURL('image/jpeg',.957).split(',')[1]
  }
 },[width,height,secondStart,firstEnd])
 for(let r=0;r<2;r++){
  await ev(p=>{travel(...p);dirty=true},r?[1494,1012,1.4]:[1185,854,1]);await ready()
  const start=r?secondStart:0,stop=r?frames:firstEnd
  for(let n=start;n<stop;n++){
   if(preview&&!keyframes.includes(n))continue
   let v=await ev(t=>window.renderStamp(t),[tc(n/fps),14.75+n/fps,n,r])
   if(!v)continue
   let file=Buffer.from(v,'base64')
   if(keyframes.includes(n))fs.writeFileSync('work/lightfilm/'+n+'.jpg',file)
   if(!preview&&!enc.stdin.write(file))await once(enc.stdin,'drain')
   if(!(n%100))console.log('frame',n)
   saved++
  }
 }
 assert.equal(saved,preview?keyframes.length:frames);assert.deepEqual(errors,[])
 if(enc){enc.stdin.end();const [ex]=await complete;assert.equal(ex,0);enc=null;fs.copyFileSync('work/lightfilm/final.mp4','outputs/SWUST-Light.mp4')}
 console.log('Checked',saved,'frames at',width,height,'fps',fps)
 }finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await browser.close()}
})()
