const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs')
// 从本机 Git 读取调整前的单文件。使用源码包时也可传入旧版 index.html。
function previousVersion(){
 if(process.argv[2])return process.argv[2]
 const {execFileSync}=require('node:child_process')
 const old=execFileSync('git',['show','v16.0.0:index.html'],{windowsHide:true,maxBuffer:4*1024*1024})
 fs.mkdirSync('work/spacing17',{recursive:true})
 const file='work/spacing17/v16.0.0.html'
 fs.writeFileSync(file,old)
 return file
}
const previous=previousVersion()
fs.mkdirSync('outputs',{recursive:true})
const dimensions={width:922,height:442},scenes=[
 ['北苑 3 号楼','A、B 栋之间的步道',850.8,393.1,4.25],
 ['科大花园','沿弯路排列的红瓦住宅',741,1038,1.68],
 ['西侧住宅','路口和坡下的楼排',461,941,2.38]]
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
 try{
 const frames=[],errors=[],poses=[]
 for(const [n,file] of [previous,'index.html'].entries()){
  const p=await browser.newPage({viewport:dimensions,deviceScaleFactor:1,offline:true,reducedMotion:'reduce',locale:'zh-CN'})
  p.on('pageerror',e=>errors.push(e.message))
  const ready=()=>p.waitForFunction(()=>!!activeLayer&&!activeLayer.mini&&!transit&&!firstPaint&&!busy&&!dirty&&!!overview&&canDraw(activeLayer)&&activeLayer.season===season&&layerReady(activeLayer,cameraPlan(cam.x,cam.y,cam.zoom))&&!seekingLight,null,{timeout:90000})
  await p.goto(pathToFileURL(file).href)
  await ready()
  await p.evaluate(()=>{clearUi(true);useTilt=false;simTime=11.37;ambient=false;playTime(false);dirty=true})
  for(const [j,row] of scenes.entries()){
   await p.evaluate(([x,y,z])=>{minutes=933;travel(x,y,z);redrawAt=0;dirty=true},row.slice(2))
   await ready()
   const [img,pose]=await p.evaluate(()=>[view.toDataURL('image/png'),[cam.x,cam.y,cam.zoom,scale,worldLeft,worldTop,minutes,season,weather]])
   if(!n)poses[j]=pose
   else assert.deepEqual(pose,poses[j])
   frames[j*2+n]=img
   console.log(n,row[0],pose.slice(0,4))
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 const page=await browser.newPage({viewport:{width:1940,height:1750},offline:true,locale:'zh-CN'})
 await page.setContent(`<!DOCTYPE html><html lang=zh-CN><meta charset=utf-8>
 <style>
 *{box-sizing:border-box}body{margin:0;background:#faf9f2;color:#193b38;font-family:"Microsoft YaHei UI","Microsoft YaHei",sans-serif}
 main{width:1940px;padding:38px 40px 36px}
 header,section,h2,footer{display:flex;align-items:center;justify-content:space-between}
 header{padding:0 0 26px;border-bottom:2px solid #213e3c}
 h1{font-size:43px;font-weight:750;letter-spacing:1.4px;margin:0}header span{font-size:25px;color:#47726a;font-weight:550}
 section{align-items:flex-start;gap:16px;flex-wrap:wrap}
 h2{font-size:27px;gap:16px;justify-content:flex-start;width:100%;margin:25px 0 0;font-weight:700}
 h2 span{color:#99734b;font:600 22px 'Segoe UI'}h2 i{font-size:22px;font-weight:400;color:#5b736e;font-style:normal;margin-left:5px}
 figure{margin:0;position:relative}img{display:block;width:922px;height:442px}
 figcaption{position:absolute;top:14px;left:14px;color:white;padding:8px 17px;font-size:21px;font-weight:600;background:rgba(33,52,55,.91);letter-spacing:1px;border-radius:5px}
 figure+figure figcaption{background:rgba(20,85,70,.95)}
 footer{margin-top:25px;color:#526d68;font-size:20px}footer span{font-family:'Segoe UI';font-weight:600;letter-spacing:.6px}
 </style>
 <main><header><h1>西科校园 · 楼间距对比</h1><span>青义校区　 /　 相同机位与缩放</span></header>
 ${scenes.map(([title,sub],i)=>'<section><h2><span>0'+(i+1)+'</span>'+title+'<i>'+sub+'</i></h2>'+['调整前','调整后'].map((word,j)=>'<figure><img src="'+frames[2*i+j]+'"><figcaption>'+word+'</figcaption></figure>').join('')+'</section>').join('')}
 <footer>画面取自离线模型，楼体比例和位置按校园图估算。<span>v16.0.0　 /　v16.1.0</span></footer></main></html>`)
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 await page.locator('main').screenshot({path:'outputs/西科校园-楼间距对比.png'})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
