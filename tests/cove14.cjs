// 近看转动时水面应跟随校舍转动，不能盖住门口或覆盖夜间窗灯。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1172,height:752},locale:'zh-CN',reducedMotion:'reduce'}),errors=[]
  p.setDefaultTimeout(58000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL('index.html').href)
  await p.waitForFunction(()=>activeLayer&&overview&&!dirty&&!busy&&!firstPaint)
  const report=await p.evaluate(()=>{
   const issues=[],all=[],cv=makeCanvas(2,2),old=studyCove
   let current
   Object.defineProperties(cv,{clientWidth:{get:()=>current.w},clientHeight:{get:()=>current.h}})
   try{
    studyCove=function(ctx,p,bounds,A,view){
     const {tx,ty,k,dpi,cosine}=view
     const x=ctx.canvas.width,y=ctx.canvas.height
     const a=bounds[1]-8
     const pt=(u,v,z=0)=>{
      const [m,n]=p(u,v,z)
      return [round((tx+m*k)*dpi),round((ty+n*k*cosine)*dpi)]
     }
     const before=ctx.getImageData(0,0,x,y).data
     old(ctx,p,bounds,A,view)
     const after=ctx.getImageData(0,0,x,y).data
     const delta=(m,n)=>{
      const j=4*(n*x+m)
      return abs(before[j]-after[j])+abs(before[j+1]-after[j+1])+abs(before[j+2]-after[j+2])
     }
     let changed=0,total=0
     for(let m=0;m<x;m+=5)for(let n=0;n<y;n+=5){if(delta(m,n)>18)changed++;total++}
     const share=changed/total
     all.push(share)
     // 接近平视且沿着岸线时，水面只占一条窄带。直接检查落入视口内的水域取样点。
     let inside=0,wet=0
     for(let v=-24;v<=32;v+=4)for(let u=coveEdge(a,v)+3;u<=a+51;u+=2){
      const [m,n]=pt(u,v,-.42)
      if(m>=0&&m<x&&n>=0&&n<y){inside++;if(delta(m,n)!==0)wet++}
     }
     if(!inside||wet<inside*.96||!changed||share>.52)issues.push(['area',current,share,inside,wet])
     for(const [u,v,z] of [[a,0,8],[a+7,0,1.1],[a+11,-5,.65],[a+12,6.6,.72],[0,9,8]]){
      const [m,n]=pt(u,v,z)
      if(m>=0&&m<x&&n>=0&&n<y&&delta(m,n)>0)issues.push(['entrance',current,m,n,delta(m,n)])
     }
    }
    for(const [w,h] of [[574,371],[284,365]])for(let j=2;j<=5;j++)for(const [a,s] of [...roomAngles,[.998,.045],[1,.946]]){
     const light=(j+(a>.5?3:0))%6
     current={w,h,j,a,s,light}
     drawStudyCanvas(cv,{k:j,h:light,angle:a,slope:s,dx:0,dy:0,zoom:1})
    }
   }finally{studyCove=old;flushStudio()}
   return {count:all.length,low:min(...all),high:max(...all),buffers:studioBuffers.size,issues}
  })
  console.log('岸线和门前采样',report.count,report.low.toFixed(3),report.high.toFixed(3),report.issues.length,report.issues.slice(0,14).map(([kind,loc,...rest])=>[kind,loc.w,loc.j,loc.a,loc.light,...rest]))
  assert.equal(report.buffers,0)
  assert.equal(report.count,40)
  assert.deepEqual(report.issues,[])
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,580));process.exitCode=1})
