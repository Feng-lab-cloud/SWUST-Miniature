// 从用户界面验证键盘接管自动路线、改装不移位、落点选择、照片及失焦。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 let fail=[]
// 无视角码启动默认是立体地形加全校斜视；本用例验证平面视图流程，统一从旧平面视角码进入。
const PLANAR='#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0'
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(19000)
 const ev=(f,v)=>p.evaluate(f,v),btn=s=>p.locator(s).click(),ready=()=>p.waitForFunction(()=>!transit&&activeLayer&&activeLayer.season===season&&!dirty&&(cam.overall?activeLayer.mini:!activeLayer.mini&&canDraw(activeLayer)))
 p.on('pageerror',e=>{fail.push(e.message);console.log(e.message.slice(0,120))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))fail.push('network')})
 await p.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
  await p.goto(pathToFileURL(process.argv[2]||'index.html').href+PLANAR);await ready()
 await p.keyboard.press('p');await p.fill('#nick','小乙')
 await btn('[data-kind=cut][data-value="3"]');await btn('[data-kind=hair][data-value="3"]')
 await btn('#turnR');assert.equal(await ev(()=>studioAngle),1)
 await p.selectOption('#spawn','15');await btn('#beginWalk');await ready()
 await btn('#chooseGoal');await btn('#places button:nth-child(3)')
 await p.waitForFunction(()=>roam.moving&&!!roam.goal&&roam.route.length>3)
 await p.keyboard.down('w')
 await p.waitForTimeout(270)
 let takeover=await ev(()=>[roam.goal===null,roam.keys.has('w'),roam.moving])
 assert(takeover[0]&&takeover[1])
 await ev(()=>window.dispatchEvent(new Event('blur')))
 assert(await ev(()=>!roam.keys.size))
 await p.keyboard.up('w');await ready()
 let pos=await ev(()=>[roam.x,roam.y])
 await p.keyboard.press('p');await p.fill('#nick','新昵称');await btn('[data-kind=shirt][data-value="6"]')
 assert.equal(await p.locator('#spawn').inputValue(),'here')
 await btn('#beginWalk');await ready();assert.deepEqual(await ev(()=>[roam.x,roam.y]),pos)
 assert.equal(await p.locator('#walkerName').innerText(),'新昵称')
 await btn('#chooseGoal');await btn('#modeJump');await btn('#flyall');await ready()
 let xy=await ev(()=>{let [x,y]=siteSpot(16);return [(x-worldLeft)*innerWidth/worldWidth,(y-worldTop)*innerHeight/worldHeight]})
 await p.mouse.click(...xy);await ready()
 let a=await ev(()=>[roam.nearest,roam.goal,roam.follow,Math.round(roam.x),Math.round(roam.y)])
 console.log('drop',a);assert(a[0]===16&&a[1]===null&&a[2])
 await btn('#chooseGoal');await btn('#modeWalk');await btn('#places button:nth-child(4)')
 await p.waitForFunction(()=>!!roam.goal);await p.keyboard.press('Escape');await ready()
 assert(await ev(()=>roam.active&&!roam.goal&&$('walkRoute').hidden))
 // 从漫游工具栏进入设置，实点截图按钮，确认返回后仍在漫游。
 const ui=require('./ui-nav.cjs')
 await ui.openSettings(p);await ready()
 const [photo]=await Promise.all([p.waitForEvent('download'),ui.tap(p,'#snap')])
 await ui.closeSettings(p);assert(await ev(()=>roam.active))
 const bytes=fs.readFileSync(await photo.path());assert.equal(bytes.toString('ascii',1,4),'PNG')
 assert.equal(bytes.readUInt32BE(16),1280);assert.equal(bytes.readUInt32BE(20),800)
 assert(await ev(()=>!encodeView().includes(myLook.nick)))
 await p.keyboard.press('Escape');await ready()
 assert(await ev(()=>!roam.active))
 await p.reload();await ready();await p.keyboard.press('p')
 assert(await ev(()=>draftLook.nick==='新昵称'&&draftLook.shirt===6&&draftLook.cut===3&&$('spawn').value==='saved'))
 await p.keyboard.press('Escape');assert(await ev(()=>!closet.open&&!roam.active))
 // 连续方向输入施加到不同起点，确认每一小步都留在可行区域，停下后不会漂移。
 let trial=await ev(()=>{
  createWalkMap();let steps=0,stalled=0,blocked=0,spawned=0,invalid=0;
  for(let n=0;n<sites.length;n++){
   let [x,y]=siteSpot(n);roam.x=x;roam.y=y;roam.nearest=-1;
   spawned+=Number(nearestSpot()[0]===n&&canStep(x,y))
   for(let i=0;i<5600;i++){
    let a=floor(i/88)*2.392+n,dx=.4*cos(a),dy=.3*sin(a)
    if(!clearSegment([roam.x,roam.y],[roam.x+dx,roam.y+dy]))blocked++
    let px=roam.x,py=roam.y
    if(!shiftPlayer(dx,dy,true))stalled++
    if(!canStep(roam.x,roam.y)||!clearSegment([px,py],[roam.x,roam.y]))invalid++
    steps++
   }
  }
  return {steps,spawned,blocked,stalled,invalid}
 })
 console.log('👣',trial,'photo',bytes.length,'errors',fail.length)
 assert.equal(trial.spawned,105);assert(trial.blocked>500);assert.equal(trial.invalid,0);assert.equal(fail.length,0)
 }finally{await browser.close()}
})()
