// 从仓库目录执行 node tests/north-guide.cjs [本地页面] [截图目录]
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const url=pathToFileURL(process.argv[2]||path.resolve(__dirname,'../index.html')).href
const out=path.resolve(process.argv[3]||path.resolve(__dirname,'../work/tests'))
const numbers=[4,5,6,7,8],names=numbers.map(n=>`北苑${n}号楼`)
const queries=['北苑四栋','北苑五号楼','北苑六栋','北苑七号楼','北苑八栋']
const failures=[]
async function test(browser,width,height){
 const mobile=width<500
 const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,offline:true,reducedMotion:'reduce',locale:'zh-CN'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack||e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(18000)
 const ready=()=>p.waitForFunction(()=>!firstPaint&&!busy&&!transit&&!dirty&&!orbit.ease&&(orbit.active?orbit.ready&&orbit.settled:activeLayer&&overview&&canDraw(activeLayer)),null,{timeout:65000})
 const click=sel=>mobile?p.locator(sel).tap():p.locator(sel).click()
 const snap=async suffix=>{const file=path.join(out,`north-${width}-${suffix}.png`);await p.screenshot({path:file,timeout:20000});console.log('截图',file)}
 const find=async q=>{if(!await p.isVisible('#tour'))await click('#uxNav [data-uxact="tour"]');await p.fill('#placeQuery',q)}
 const state=()=>p.evaluate(()=>({x:cam.x,y:cam.y,z:cam.zoom,yaw:orbit.yaw,pitch:orbit.pitch,orbit:orbit.active,overall:!!cam.overall,terrain:relief.on,lines:relief.lines,free:!!freeCam.mode,walk:roam.active,focus:sites[insetFocus]?.[0],text:$('terrainLabel').textContent,stat:$('terrainStat').textContent,code:encodeView()}))
 const checkScale=async raised=>{
  await p.waitForSelector('#mapScale',{state:'visible',timeout:5000})
  const s=await p.evaluate(()=>{
   const box=$('mapScale').getBoundingClientRect(),bar=$('scaleLength'),height=$('scaleHeight')
   const pxPerUnit=scale*view.clientWidth/view.width
   return {text:bar.textContent,width:parseFloat(bar.style.width),pxPerMetre:pxPerUnit/metresPerUnit,
    centre:Math.round(altitude(cam.x,cam.y)),height:height.textContent,visible:!!height.getClientRects().length,
    inView:box.left>=0&&box.top>=0&&box.right<=innerWidth+1&&box.bottom<=innerHeight+1}
  })
  const detail=JSON.stringify(s)
  assert.ok(s.inView,detail);assert.match(s.text,/^\d+(?:\.\d+)?\s*米$/,detail)
  const metres=parseFloat(s.text)
  assert.ok(metres>0&&Math.abs(s.width/s.pxPerMetre-metres)<=.051/s.pxPerMetre,detail)
  assert.equal(s.visible,raised,detail)
  assert.equal(s.height,raised?`中心海拔约 ${s.centre} 米`:'',detail)
  console.log(width,raised?'地形标尺':'平面标尺',s.text,s.width+'px',s.height)
 }
 const terrain=async (before,lines)=>{
  await ready();const now=await state(),detail=JSON.stringify({before,now})
  assert.ok(now.orbit&&now.terrain&&!now.overall&&!now.free&&!now.walk&&now.lines===lines,detail)
  assert.ok(Math.hypot(now.x-before.x,now.y-before.y)<1&&Math.abs(now.z-before.z)<.01,detail)
  assert.equal(now.text,lines?'等高线':'立体地形',detail)
  assert.match(now.stat,/\d+\s*m/,detail)
  assert.equal(await p.getAttribute('#terrainToggle','aria-pressed'),'true')
  if(lines){assert.equal(now.yaw,before.yaw);assert.equal(now.pitch,before.pitch);assert.match(now.code,/&g=2(?:&|$)/)}
  return now
 }
 let step='载入离线页'
 try{
  await p.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
  await p.goto(url);await ready()
  // 无视角码启动默认是立体地形加全校斜视；本用例其余步骤沿用旧平面流程，先回到平面机位。
  const boot=await state()
  assert.ok(boot.terrain&&boot.orbit&&boot.overall,JSON.stringify(boot))
  await p.evaluate(()=>receiveView('#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0',true));await ready()
  assert.ok(await p.evaluate(()=>!relief.on&&!orbit.active&&!cam.overall))
  const rows=await p.evaluate(()=>{
   if(typeof northUpperRows==='undefined')throw Error('页面缺少 northUpperRows，请先构建新版')
   createWalkMap()
   return northUpperRows.map(([n,x,y,,,,a,b])=>{
    const name=`北苑${n}号楼`,i=sites.findIndex(s=>s[0]===name)
    return {name,i,x,y,spot:siteSpot(i),declared:[a,b],walkable:canStep(a,b)}
   })
  })
  console.log(width,'楼群及落点',JSON.stringify(rows))
  assert.deepEqual(rows.map(r=>r.name).sort(),names)
  for(const row of rows){assert.ok(row.i>=0&&row.walkable,JSON.stringify(row));assert.deepEqual(row.spot,row.declared,row.name)}
  for(const [j,q] of queries.entries()){
   const n=numbers[j],name=names[j],row=rows.find(r=>r.name===name)
   step=`搜索 ${q}`;await find(q)
   const results=await p.locator('#places button:visible').allInnerTexts()
   const status=s=>/北苑[68]号楼/.test(s)?'楼号及位置暂定':'位置暂定'
   assert.ok(results.length===1&&results[0].includes(name+' · '+status(name)),`${q} → ${JSON.stringify(results)}`)
   const hint=await p.innerText('#placeHint')
   assert.ok(await p.isVisible('#placeHint')&&await p.isVisible('#startFound'),q)
   assert.match(hint,n===6||n===8?/楼号与位置均待核实/:/位置为推定/,q)
   const overflow=await p.evaluate(()=>['tour','placeHint','startFound'].filter(id=>$(id).scrollWidth>$(id).clientWidth+1))
   assert.deepEqual(overflow,[],`${q} 横向溢出 ${overflow}`)
   step=`${name} 从这里出发及分组`;await click('#startFound');await p.waitForSelector('#closet[open]')
   const choice=await p.locator('#spawn').evaluate(el=>{
    const selected=el.selectedOptions[0],group=selected.parentElement
    return {i:Number(selected.value),text:selected.textContent,group:group.label,options:[...group.children].map(o=>o.textContent)}
   })
   assert.equal(choice.i,row.i);assert.equal(choice.text,`${name}（${status(name)}）`)
   assert.equal(choice.group,'北苑宿舍（待核实）')
   if(n===8&&mobile)await snap('spawn')
   assert.deepEqual(choice.options.sort(),names.map(s=>`${s}（${status(s)}）`).sort())
   await click('#cancelLook');await p.waitForSelector('#closet',{state:'hidden'})
  }
  step='北苑5号楼搜索定位';await find('北苑５号楼');await click('#places button:visible');await ready()
  const five=rows.find(r=>r.name===names[1]),initial=await state()
  assert.ok(!initial.overall&&!initial.orbit&&initial.focus===five.name&&Math.hypot(initial.x-five.x,initial.y-five.y)<16,JSON.stringify(initial))
  step='平面图水平标尺';await checkScale(false)
  step='点按北苑5号楼实体'
  const point=await p.evaluate(({x,y})=>{
   const [a,b]=mapPoint(x,y-8),cx=a*view.clientWidth/view.width,cy=b*view.clientHeight/view.height
   return {cx,cy,hit:sites[pickSite(cx,cy,true)]?.[0],el:document.elementFromPoint(cx,cy)?.id}
  },five)
  assert.equal(point.hit,five.name,JSON.stringify(point));assert.equal(point.el,'view',JSON.stringify(point))
  if(mobile)await p.touchscreen.tap(point.cx,point.cy);else await p.mouse.click(point.cx,point.cy)
  await p.waitForSelector('#buildingCard',{timeout:4000})
  assert.equal(await p.innerText('#buildingName'),five.name+'（暂定）');assert.match(await p.innerText('#buildingNote'),/位置为推定/)
  const baseHeight=await p.evaluate(({x,y})=>Math.round(altitude(x,y)),five)
  const note=await p.innerText('#buildingNote')
  assert.ok(note.includes(`模型楼基海拔约 ${baseHeight} 米`),`${note}，模型中心高程应为 ${baseHeight} 米`)
  assert.equal(await p.isVisible('#mapScale'),false,'楼体卡片打开时应避让标尺')
  console.log(width,'楼体卡片',note)
  assert.equal(await p.innerText('#showFront'),'看地势')
  step='看地势';await click('#showFront');await ready()
  const front=await state()
  assert.ok(front.terrain&&!front.lines&&front.orbit&&!front.overall&&!front.free&&!front.walk&&front.focus===five.name&&Math.hypot(front.x-initial.x,front.y-initial.y)<1,JSON.stringify(front))
  step='地形水平标尺和中心海拔';await checkScale(true)
  step='从平面图按 Y 进入北苑地形';await p.evaluate(()=>configureOrbit(null));await ready()
  await find('北苑5栋');await click('#places button:visible');await ready()
  const flat=await state();assert.ok(!flat.terrain&&!flat.orbit&&flat.focus===five.name,JSON.stringify(flat))
  await p.keyboard.press('y');const raised=await terrain(flat,false)
  step='再次按 Y 显示等高线';await p.keyboard.press('y');const contours=await terrain(raised,true)
  await checkScale(true)
  console.log(width,'看地势与按键',front.code,flat.code,raised.code,contours.code)
  step='楼群截图'
  if(!mobile)await p.mouse.move(width-1,height-1)
  await p.waitForSelector('#toast',{state:'hidden'})
  await p.waitForSelector('#toolTip',{state:'hidden'})
  // 以应用自身的视角码取景，保留全部界面，禁止用漫游或自由视角替代地形模式。
  const frame=async (code,label)=>{
   assert.ok(await p.evaluate(code=>receiveView(code,true),code),code);await ready()
   const current=await state()
   assert.ok(!current.free&&!current.walk&&current.x===855&&current.y===313,JSON.stringify(current))
   const visible=await p.locator('#labels button.pendingLocation:visible').allInnerTexts()
   console.log(width,label,current.code,visible)
   await snap(label)
   if(!mobile)assert.deepEqual(visible.sort(),names.map(s=>s+'（暂定）'))
  }
  if(!mobile){
   await frame('#855,313,1.78&t=15&s=0&w=0&d=1&l=1&o=0&r=350&p=49&g=1','terrain')
   await frame('#855,313,2.42&t=15&s=0&w=0&d=1&l=1&o=0','flat')
  }
  step='北苑搜索结果截图';await find('北苑')
  assert.equal(await p.locator('#places button.pendingLocation:visible').count(),5)
  await snap('search')
  step='从搜索进入北苑地形全景'
  await click('#northOverview');await ready();await checkScale(true)
  const panorama=await state()
  assert.ok(panorama.terrain&&panorama.orbit&&!panorama.overall&&!panorama.lines&&panorama.x===855&&panorama.y===313,JSON.stringify(panorama))
  const pins=await p.locator('#labels button.pendingLocation:visible').allInnerTexts()
  console.log(width,'楼群全景',panorama.code,pins)
  await snap('overview');assert.deepEqual(pins.sort(),names.map(s=>s+'（暂定）'))
  assert.deepEqual(errors,[]);console.log(`${width}×${height} 通过`)
 }catch(e){
  const detail=await state().catch(()=>null)
  console.error(`${width}×${height} 失败，${step}`,url,JSON.stringify(detail),errors,e.stack)
  failures.push([width,step,e.message]);await snap('failure').catch(()=>{})
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{for(const size of [[1440,900],[375,812]])await test(browser,...size)}finally{await browser.close()}
 if(failures.length){console.error('北苑验证失败',JSON.stringify(failures));process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1})
