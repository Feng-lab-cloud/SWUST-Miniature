// 只访问本地页。检查新首页、小地图、键盘搜索、手机端和每一条导览视角码。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),ui=require('./ui-nav.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
 const errors=[],codes=fs.readFileSync(fs.existsSync('西科校园-地点索引.csv')?'西科校园-地点索引.csv':'outputs/西科校园-地点索引.csv','utf8').trim().split(/\r?\n/).slice(1).map(a=>a.slice(1,-1).split('","'))
 const viewsFile='西科校园-近看视角.csv'
 const views=fs.readFileSync(fs.existsSync(viewsFile)?viewsFile:'outputs/'+viewsFile,'utf8').trim().split(/\r?\n/).map(a=>a.slice(1,-1).split('","'))
 for(const [width,height] of [[1440,900],[390,844]]){
  const touch=width<600;
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'zh-CN'})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,230))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const ev=(f,a)=>p.evaluate(f,a),ready=()=>p.waitForFunction(()=>!firstPaint&&!transit&&!busy&&!dirty&&activeLayer&&overview&&activeLayer.season===season&&(cam.overall?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
  const tap=s=>touch?p.tap(s):p.click(s),snap=k=>p.screenshot({path:'work/tests/lake-'+width+'-'+k+'.png'})
  await p.goto(pathToFileURL('index.html').href);await ready()
  // 无视角码启动默认就是立体地形加全校斜视，本测试其余部分沿用旧平面机位。
  const boot=await ev(()=>[minutes,season,cam.x,cam.y,cam.zoom,!!cam.overall,relief.on,orbit.active])
  // 竖屏沿用 09-render.js 的 worldTop 偏移，cam.y 为 715 而非 723。
  assert(boot[0]===1031&&boot[1]===0&&boot[5]&&boot[6]&&boot[7]&&boot[2]===1230&&boot[3]===(touch?715:723),JSON.stringify(boot))
  await ev(()=>receiveView('#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0',true));await ready()
  assert(await ev(()=>minutes===1031&&season===0&&cam.x===1194&&cam.y===866&&cam.zoom===1.235&&!cam.overall&&!relief.on))
  assert(await ev(rows=>sites.length===rows.length&&rows.every((row,i)=>{
   const [name,a,b,c]=sites[i],p=decodeView(row[6])
   return row[1]===name&&p.x===a&&p.y===b&&p.z===c&&row[2]===siteInfo(i)[0]
  }),codes))
  assert(await ev(([labels,...rows])=>{
   if(rows.length!==studies.length||labels.length!==timesOfDay.length+4)return false
   if(!timesOfDay.every(([name],i)=>name===labels[4+i]))return false
   return rows.every(([seq,n,label,feature,...codes],k)=>{
    const [id,,,front]=studies[k]
    if(+seq!==k+1||+n!==id+1||label!==sites[id][0]||feature!==front||codes.length!==timesOfDay.length)return false
    return codes.every((code,h)=>{
     const view=parseStudy(code)
     return view&&view.id===id&&view.h===h&&view.s===0&&view.a===0&&view.z===1
    })
   })
  },views),'近看表与场景不一致')
  console.log(width,'checked',views.length-1,'places and',(views.length-1)*(views[0].length-4),'close-up codes')
  await snap('open')
  assert.equal(await p.locator('#inset').isVisible(),!touch)
  const walkToIsland=()=>ev(()=>[roam.active,roam.goalTitle,roam.moving])
  if(!touch){
   assert.equal(await p.locator('#miniZone').textContent(),'四海湖畔')
   // 用实际相机转换和小地图绘制流程检查每一个地点。视角在校界被裁切后也应保留选中楼名。
   const mismatches=await ev(rows=>{
    const err=[],zone=$('miniZone');
    function check(name,kind){
     if(transit)moveCamera(performance.now()+3000);
     viewport();updateInset();
     if(zone.textContent!==name||zone.scrollWidth>zone.clientWidth+1)err.push({kind,name,seen:zone.textContent,width:zone.scrollWidth,max:zone.clientWidth})
    }
    rows.forEach((row,i)=>{
     // 北苑上层楼名在 siteTitle() 里带「（暂定）」，小地图显示的是 siteTitle 而非 CSV 原名。
     const name=typeof siteTitle==='function'?siteTitle(i):row[1];
     jump(i,false);check(name,'search');
     receiveView(row[6]);check(name,'code')
    });
    home();check('四海湖畔','home');dirty=true;
    return err
   },codes)
   assert.deepEqual(mismatches,[])
   await ready()
   const scr=await ev(()=>[(1186-worldLeft)/worldWidth*innerWidth,(866.5-worldTop)/worldHeight*innerHeight])
   await p.mouse.move(...scr)
   assert.equal(await p.locator('#toolTip').textContent(),'东八舞池')
   await tap('#miniTitle');await ready();assert(await ev(()=>cam.overall))
   assert(!await p.locator('#inset').isVisible())
   // #home 已被搬进显示设置面板（#uxSettings），经主导航「设置」打开后真实点击，点完关面板继续操作地图。
   await ui.pick(p,'#home');await ready()
   const aim=async(x,y)=>ev(([a,b])=>{let r=$('miniPlot').getBoundingClientRect();return [r.x+(iiX+(a-leftEdge)*iiRatio)*r.width/iiWidth,r.y+(iiY+b*iiRatio)*r.height/iiHeight]},[x,y])
   const pt=await aim(668,625);await p.mouse.click(...pt);await ready()
   assert(await ev(()=>hypot(cam.x-668,cam.y-625)<22&&$('miniZone').textContent==='西苑'))
   await ui.pick(p,'#home');await ready()
   await p.keyboard.press('/')
  }else await tap('#quickFind')
  assert(await ev(()=>panel==='tour'&&document.activeElement===$('placeQuery')))
  await p.fill('#placeQuery','清华楼');await snap('find');await p.keyboard.press('Enter');await ready()
  assert(await ev(()=>!panel&&hypot(cam.x-567,cam.y-562)<8&&$('toast').textContent.includes('石砌楼')))
  if(!touch)assert.equal(await p.locator('#miniZone').textContent(),'清华楼')
  await snap('qing')
  await tap('#quickFind');await p.fill('#placeQuery','东苑二十五');await tap('#startFound')
  assert(await ev(()=>closet.open&&sites[+$('spawn').value][0]==='东苑25号楼'))
  await tap('#beginWalk');await ready();assert(await ev(()=>roam.active&&sites[roam.nearest][0]==='东苑25号楼'))
  if(!touch){
   assert.equal(await p.locator('#miniZone').textContent(),'东苑25号楼')
   const r=await ev(()=>['miniJump','miniTitle','stick','goRun','sayHello'].map(k=>{const b=$(k).getBoundingClientRect();return $(k).contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}))
   assert(r.every(Boolean))
  }
  await tap('#chooseGoal');await p.fill('#placeQuery','二食堂');await tap('#modeWalk');await tap('#places button:visible')
  await p.waitForFunction(()=>roam.moving&&roam.goalTitle==='龙山苑'&&roam.route.length>4)
  await p.waitForTimeout(450)
  if(!touch)assert(await ev(()=>$('miniZone').textContent==='去 龙山苑'&&insetRoute===roam.route))
  await snap('trail')
  await tap('#cancelTrail');await ready()
  assert(await ev(()=>!roam.goal))
  await tap('#quitWalk');await ready()
  await ui.pick(p,'#home');await ready();await tap('#quickFind');await p.fill('#placeQuery','一食堂');await p.keyboard.press('Enter');await ready()
  assert(await ev(()=>hypot(cam.x-486,cam.y-660)<10))
  // #clean 也在设置面板里；点完进入无界面模式，面板会被 uxSyncState 自动收起，此时 #show 才可见。
  await ui.pick(p,'#clean');assert(!await p.locator('#inset').isVisible());await tap('#show')
  await p.close();console.log(width,'lake scene, '+codes.length+' view codes, search, inset and walk passed')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
