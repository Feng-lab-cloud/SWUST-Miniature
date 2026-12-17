const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
const ui=require('./ui-nav.cjs')
;(async()=>{
 let browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1150,height:770}})
  let errors=[];// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
page.on('pageerror',e=>{if(errors.length<3)console.error(e.stack.slice(0,240));errors.push(e.message)})
  const ev=(f,x)=>page.evaluate(f,x)
  await page.goto(pathToFileURL(process.argv[3]||'index.html').href+PLANAR)
  await page.waitForFunction(()=>activeLayer&&!activeLayer.mini&&overview)
  await ui.nav(page,'walk');await page.selectOption('#spawn','15');await ui.tap(page,'#beginWalk')
  await page.waitForFunction(()=>roam.active&&activeLayer&&!transit&&!activeLayer.mini&&canDraw(activeLayer))
  await ev(()=>{roam.run=true;startTrail(...siteSpot(2),sites[2][0]);window.stat={frames:0,mini:0,hidden:0,out:0,longest:0,totalTime:0,last:performance.now(),maxDrift:0,pixel:0};window.fin=false;let run=t=>{
   if(!roam.active)return;
   let s=window.stat;
   s.frames++;s.hidden+=Number(blocked(roam.x,roam.y)&&blocked(roam.x,roam.y-2));if(activeLayer?.mini)s.mini++;
   if(!canStep(roam.x,roam.y))s.out++;
   s.maxDrift=max(s.maxDrift,round(hypot(roam.x-cam.x,roam.y-3.4-cam.y)*scale))
   s.longest=max(s.longest,round(t-s.last));s.totalTime+=t-s.last;s.last=t
   if(roam.goal)requestAnimationFrame(run);else window.fin=true
  };requestAnimationFrame(run)})
  await page.waitForFunction(()=>fin,null,{timeout:54000})
  await page.screenshot({path:'work/tests/'+(process.argv[2]||'trek')+'.png'})
  const info=await ev(()=>[stat,roam.x,roam.y,siteSpot(2),roam.steps,renderTimes,roam.moving])
  console.log(JSON.stringify(info),'errors',errors.length)
  assert.deepEqual([info[1],info[2]],info[3])
  assert.equal(info[0].out,0);assert(!errors.length)
 }finally{await browser.close()}
})()
