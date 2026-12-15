// 在离线成品里逐帧投影校园。楼体、树冠、水面、行人和光照均由页面绘制。
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url'),{spawn}=require('node:child_process'),{once}=require('node:events')
const fs=require('node:fs'),assert=require('node:assert/strict')
const fps=30,seconds=39,width=1600,height=900
const preview=process.argv.includes('preview')
const ease=(t,l=0,r=1)=>{const f=Math.max(0,Math.min(1,(t-l)/(r-l)));return f*f*(3-2*f)}
function angle(t){
 const fly=ease(t,.15,6.31),turn=ease(t,4.35,23.7)
 const lake=ease(t,22.3,28.91),hall=ease(t,29.1,36.43),sky=ease(t,26.4,37.7)
 const view=ease(t,6.38,14.5)-ease(t,14.5,22.6)
 const lift=ease(t,20,24.6)-ease(t,24.6,28.91)
 const x=1222-37*fly+247*lake+148*hall
 const y=716+139*fly+149*lake-12*hall-15*view
 const zoom=.143*Math.exp(Math.log(1.51/.143)*fly)*Math.exp(-.26*view-.33*lift+.16*hall)
 const yaw=27+13*fly+360*turn-3*lake-73*hall+2.7*ease(t,36,39)
 const pitch=55-25*fly+17*view+11*lift-4*hall
 const minutes=937+72*fly+49*turn+114*sky
 return {t,x,y,zoom,yaw,pitch,minutes}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
 fs.mkdirSync('work/rotate',{recursive:true});fs.mkdirSync('outputs',{recursive:true})
 const errors=[]
 let ff,done
 try{
  const p=await browser.newPage({viewport:{width,height},offline:true,reducedMotion:'reduce',locale:'zh-CN'})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.18&s=0&w=0&d=1&l=0&o=0&r=35&p=31')
  await p.waitForFunction(()=>orbit.ready&&!busy&&!dirty,null,{timeout:58000})
  const gl=await p.evaluate(()=>{ambient=auto=false;clearUi(true);return !!orbit.gpu&&!orbit.software})
  assert.ok(gl,'录制立体版需要 WebGL2')
  const draw=async(settings,png)=>Buffer.from(await p.evaluate(({s,png})=>{
   const {t,x,y,zoom,yaw,pitch}=s
   simTime=t+3;minutes=s.minutes
   Object.assign(cam,{x,y,zoom,overall:false})
   configureOrbit(yaw,pitch);paintOrbit(performance.now());dirty=false
   if(orbit.software||orbit.gpu.gl.getError())throw Error('帧渲染失败')
   return view.toDataURL(png?'image/png':'image/jpeg',.957).split(',')[1]
  },{s:settings,png}),'base64')
  const pins=[
   ['旋转视角',{...angle(6.4),x:1197,y:871,zoom:1.298,pitch:32,minutes:1032}],
   ['九洲湖',{...angle(29.18),x:1453,y:1002,zoom:1.35,minutes:1040}],
   ['逸夫馆夜景',{...angle(38),minutes:1188,zoom:1.98}]
  ]
  for(const [name,view] of pins)fs.writeFileSync('outputs/西科校园-'+name+'.png',await draw(view,true))
  if(preview){
   for(let i=0;i<=26;i++)fs.writeFileSync('work/rotate/frame'+String(i).padStart(2,'0')+'.jpg',await draw(angle(1.5*i),false))
  }else{
   const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0']
   if(fs.existsSync('work/score.wav'))args.push('-i','work/score.wav','-af','afade=t=in:st=0:d=1,afade=t=out:st=35.5:d=3.5','-c:a','aac','-b:a','176k','-shortest')
   args.push('-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-vcodec','libx264','-preset','medium','-crf','16','-threads','5','-movflags','+faststart','outputs/西科校园-环绕校园.mp4')
   ff=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
   done=once(ff,'exit')
   for(let i=0;i<fps*seconds;i++){
    const data=await draw(angle(i/fps),false)
    if(!ff.stdin.write(data))await once(ff.stdin,'drain')
    if(i%(fps*3)===0)console.log('rendered',i,Math.round(i/fps),'s')
   }
   ff.stdin.end();assert.equal((await done)[0],0)
  }
  assert.deepEqual(errors,[])
  console.log('OK',preview?'preview':fps*seconds+' frames')
 }finally{if(ff&&ff.exitCode==null)ff.kill();await browser.close()}
})().catch(err=>{console.error(err.stack);process.exitCode=1})
