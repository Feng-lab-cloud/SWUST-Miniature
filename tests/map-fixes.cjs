// 地图侧修复回归：地形标尺与按钮同口径、北苑标题与入口、巡游按键、设置说明。
// 从仓库目录执行 node tests/map-fixes.cjs [页面] [截图目录]
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const url=pathToFileURL(process.argv[2]||path.resolve(__dirname,'../index.html')).href
const out=path.resolve(process.argv[3]||path.resolve(__dirname,'../work/tests'))
const failures=[]
const northNames=[4,5,6,7,8].map(n=>`北苑${n}号楼`)
const shownAliases=['北苑','北苑公寓','北苑宿舍','北区','北苑4','北苑5','北苑６号楼','北苑７号楼','北苑8','北苑公寓5','北苑宿舍5','北区宿舍5','北苑宿舍六','北苑四栋']
const hiddenAliases=['北苑1','北苑2','北苑3','北苑77','西苑5','宿舍','食堂','']

async function test(browser,width,height){
 const mobile=width<500
 const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,offline:true,reducedMotion:'reduce',locale:'zh-CN'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack||e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(18000)
 const ready=()=>p.waitForFunction(()=>!firstPaint&&!busy&&!transit&&!dirty&&(orbit.active?orbit.ready&&orbit.settled:activeLayer&&overview&&canDraw(activeLayer)),null,{timeout:65000})
 const click=sel=>mobile?p.locator(sel).tap():p.locator(sel).click()
 const snap=async suffix=>{const file=path.join(out,`mapfix-${width}-${suffix}.png`);await p.screenshot({path:file,timeout:20000});console.log('截图',file)}
 const openTour=async()=>{if(!await p.isVisible('#tour'))await click('#uxNav [data-uxact="tour"]');await p.locator('#tour').waitFor({state:'visible'})}
 // 播放/动画/环境音按钮都在「显示设置」抽屉里，必须从可见入口打开抽屉再点。
 // 抽屉打开时 #uxNav 会被 body:has(#tour:not([hidden])) 一类规则让位，所以先关掉其它面板。
 const openSettings=async()=>{
  if(await p.isVisible('#uxSettings'))return
  await p.evaluate(()=>{if(panel)toggle();stopTour()})
  await click('#uxNav [data-uxact="settings"]')
  await p.locator('#uxSettings').waitFor({state:'visible'})
 }
 const closeSettings=async()=>{
  if(!await p.isVisible('#uxSettings'))return
  await click('#uxSettingsClose')
  await p.locator('#uxSettings').waitFor({state:'hidden'})
 }
 const search=async q=>{await openTour();await p.fill('#placeQuery',q);await p.waitForTimeout(60)}
 const entry=()=>p.evaluate(()=>({visible:!!$('northOverview').getClientRects().length,hidden:$('northOverview').hidden,text:$('northOverview').innerText.replace(/\n/g,' '),sw:$('northOverview').scrollWidth,cw:$('northOverview').clientWidth}))
 const state=()=>p.evaluate(()=>({x:cam.x,y:cam.y,z:cam.zoom,orbit:orbit.active,overall:!!cam.overall,terrain:relief.on,lines:relief.lines,free:!!freeCam.mode,walk:roam.active,focus:sites[insetFocus]?.[0],label:$('terrainLabel').textContent,stat:$('terrainStat').textContent,code:encodeView()}))
 const scale=()=>p.evaluate(()=>{
  const box=$('mapScale').getBoundingClientRect(),bar=$('scaleLength'),height=$('scaleHeight')
  const pxPerUnit=scale*view.clientWidth/view.width
  return {text:bar.textContent,width:parseFloat(bar.style.width),pxPerMetre:pxPerUnit/metresPerUnit,
   centre:round(altitude(cam.x,cam.y)),floor:round(relief.base+floorZ(cam.x,cam.y)/relief.unit),
   height:height.textContent,visible:!!height.getClientRects().length,
   inView:box.left>=0&&box.top>=0&&box.right<=innerWidth+1&&box.bottom<=innerHeight+1}
 })
 let step='载入离线页'
 try{
  await p.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
  await p.goto(url);await ready()

  // 1. 地形三态文案与 aria，非全校视角给出中心海拔
  // 无视角码打开页面已是立体地形加全校取景；先退回关闭态，再验证第一次按 Y 的升起与后续三态。
  step='地形三态'
  await p.evaluate(()=>{if(panel)toggle();stopTour()});await ready()
  const boot=await state()
  assert.ok(boot.terrain&&!boot.lines&&boot.overall&&boot.orbit,JSON.stringify(boot))
  await p.keyboard.press('y');await ready()
  assert.ok((await state()).lines)
  await p.keyboard.press('y');await ready()
  assert.ok(!(await state()).terrain)
  await p.keyboard.press('y');await ready()
  assert.ok((await state()).terrain)
  await p.evaluate(()=>travel(1186,866.5,1.6));await ready()
  const raised=await state()
  assert.ok(raised.terrain&&!raised.lines,JSON.stringify(raised))
  assert.equal(raised.label,'立体地形')
  assert.match(raised.stat,/^约 \d+ m$/,JSON.stringify(raised))
  assert.equal(await p.getAttribute('#terrainToggle','aria-pressed'),'true')
  const pool=await scale()
  // 舞池中心 (1186,866.5) 下沉 8 米：按钮与标尺都取可行走面 floorZ，同为 466 米。
  assert.equal(pool.floor,466,`舞池中心可行走面高程 ${pool.floor}`)
  assert.equal(pool.visible,true,JSON.stringify(pool))
  assert.equal(pool.height,`中心海拔约 ${pool.floor} 米`,JSON.stringify(pool))
  assert.equal(raised.stat,`约 ${pool.floor} m`,`按钮 ${raised.stat} 与标尺 ${pool.height}`)
  const title=await p.getAttribute('#terrainToggle','title')
  assert.match(title,/约 466 m/,title)
  assert.match(title,/点按显示 10 米等高线 · Y$/,title)
  assert.ok(pool.inView,JSON.stringify(pool))
  const metres=parseFloat(pool.text)
  assert.ok(metres>0&&Math.abs(pool.width/pool.pxPerMetre-metres)<=.051/pool.pxPerMetre,JSON.stringify(pool))
  await p.keyboard.press('y');await ready()
  const contours=await state()
  assert.ok(contours.terrain&&contours.lines,JSON.stringify(contours))
  assert.equal(contours.label,'等高线')
  assert.match(await p.getAttribute('#terrainToggle','title'),/等高距 10 米 · 点按关闭 · Y$/)
  assert.match(contours.code,/&g=2(?:&|$)/)
  await p.keyboard.press('y');await ready()
  const off=await state()
  assert.ok(!off.terrain&&!off.lines,JSON.stringify(off))
  assert.equal(off.label,'地形')
  assert.equal(await p.getAttribute('#terrainToggle','aria-pressed'),'false')
  assert.equal(await p.getAttribute('#terrainToggle','title'),'查看西高东低的地形 · Y')
  assert.equal(await p.isVisible('#mapScale'),true,'平面与地形都应显示水平标尺')
  assert.equal(await p.isVisible('#scaleHeight'),false,'非地形时不应显示海拔行')

  // 2. 北苑别名与入口可见性：只认北苑上层 4 至 8 号楼的实际命中
  step='北苑别名矩阵'
  const matrix=[]
  for(const q of shownAliases){
   await search(q);const e=await entry()
   matrix.push([q,e.visible])
   assert.ok(e.visible,`${q} 应显示北苑地形入口 ${JSON.stringify(e)}`)
   assert.equal(e.sw<=e.cw+1,true,`${q} 入口文案横向溢出 ${JSON.stringify(e)}`)
  }
  for(const q of hiddenAliases){
   await search(q);const e=await entry()
   matrix.push([q,e.visible])
   assert.equal(e.visible,false,`${q} 不应显示北苑地形入口 ${JSON.stringify(e)}`)
  }
  console.log(width,'入口矩阵',JSON.stringify(matrix))
  // 北苑 1 至 3 号楼属原有北苑，仍可搜索但不进上层楼群视角
  await search('北苑1')
  assert.ok(await p.isVisible('#places button:visible'),'北苑1号楼仍应可搜索')
  await search('北苑');await p.waitForTimeout(60)
  // 列表项带 <i> 序号前缀，取末段文本才是显示名。
  const pending=await p.evaluate(()=>[...$('places').querySelectorAll('button.pendingLocation')].filter(b=>!b.hidden).map(b=>b.lastChild.textContent.trim()))
  assert.equal(pending.length,5,JSON.stringify(pending))
  const status=name=>/北苑[68]号楼/.test(name)?'楼号及位置暂定':'位置暂定'
  assert.deepEqual(pending.sort(),northNames.map(n=>n+' · '+status(n)).sort())
  if(mobile)await snap('search')

  // 3. 点入口进入北苑楼群地形，标题与列表、卡片、收藏一致
  step='北苑楼群地形入口'
  await click('#northOverview');await ready()
  const panorama=await state()
  assert.ok(panorama.terrain&&panorama.orbit&&!panorama.overall&&!panorama.lines,JSON.stringify(panorama))
  assert.equal(panorama.x,855);assert.equal(panorama.y,313)
  const pins=await p.evaluate(()=>[...document.querySelectorAll('#labels button.pendingLocation')].filter(b=>!b.hidden).map(b=>{
   const r=b.getBoundingClientRect()
   return {t:b.textContent,out:r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1,sw:b.scrollWidth,cw:b.clientWidth}
  }))
  assert.deepEqual(pins.map(x=>x.t).sort(),northNames.map(n=>n+'（暂定）').sort())
  assert.deepEqual(pins.filter(x=>x.out||x.sw>x.cw+1),[],[width,JSON.stringify(pins)])
  if(mobile)await snap('panorama')

  step='标题一致'
  await search('北苑5');await p.waitForTimeout(60)
  const listText=await p.locator('#places button:visible').allInnerTexts()
  assert.equal(listText.length,1,JSON.stringify(listText))
  assert.ok(listText[0].includes('北苑5号楼')&&listText[0].includes('暂定'),JSON.stringify(listText))
  await click('#startFound');await p.waitForSelector('#closet[open]')
  const choice=await p.locator('#spawn').evaluate(el=>{
   const selected=el.selectedOptions[0]
   // 暂定组是「北苑宿舍（待核实）」；北苑 1 至 3 号楼属原有北苑，不在此组。
   const upper=[...el.querySelectorAll('optgroup')].find(g=>g.label==='北苑宿舍（待核实）')
   return {text:selected.textContent,group:selected.parentElement.label,
    north:upper?[...upper.children].map(o=>o.textContent):[]}
  })
  assert.equal(choice.text,'北苑5号楼（位置暂定）')
  assert.equal(choice.group,'北苑宿舍（待核实）','北苑待核实楼群的分组标题')
  assert.deepEqual(choice.north.sort(),northNames.map(n=>`${n}（${status(n)}）`).sort())
  await click('#cancelLook');await p.waitForSelector('#closet',{state:'hidden'})
  // 卡片与收藏走屏幕坐标：用 mapPoint 把北苑5号楼投到当前视角再点。
  const card=await p.evaluate(()=>{
   const i=sites.findIndex(s=>s[0]==='北苑5号楼'),[x,y]=mapPoint(sites[i][1],sites[i][2])
   inspectSite(x,y)
   return {open:$('buildingCard').hidden===false,name:$('buildingName').textContent,note:$('buildingNote').textContent}
  })
  assert.equal(card.open,true,'北苑5号楼应能点开建筑卡片')
  assert.equal(card.name,'北苑5号楼（暂定）')
  assert.match(card.note,/位置为推定/)
  // 收藏/视角码按坐标定位，把中心挪到北苑5号楼再取标题。
  const pin=await p.evaluate(()=>{
   const i=sites.findIndex(s=>s[0]==='北苑5号楼')
   const code=encodeView().replace(/^#[-\d.]+,[-\d.]+/,`#${sites[i][1]},${sites[i][2]}`)
   return pinTitle(code)
  })
  assert.equal(pin[0],'北苑5号楼（暂定）',JSON.stringify(pin))
  // 6、8 号楼是楼号与位置均待核实，说明必须与 4、5、7 不同
  const notes=await p.evaluate(()=>['北苑4号楼','北苑5号楼','北苑7号楼','北苑6号楼','北苑8号楼'].map(n=>{
   const i=sites.findIndex(s=>s[0]===n)
   const code=encodeView().replace(/^#[-\d.]+,[-\d.]+/,`#${sites[i][1]},${sites[i][2]}`)
   return [n,siteInfo(i)[1],pinTitle(code)[0]]
  }))
  for(const [n,note,pinName] of notes.slice(0,3)){
   assert.match(note,/位置为推定/,`${n} 说明 ${note}`)
   assert.doesNotMatch(note,/楼号与位置均待核实/,`${n} 说明 ${note}`)
   assert.equal(pinName,`${n}（暂定）`)
  }
  assert.match(notes[3][1],/楼号与位置均待核实/,'北苑6号楼应为楼号与位置均待核实')
  assert.match(notes[4][1],/楼号与位置均待核实/,'北苑8号楼应为楼号与位置均待核实')

  // 4. 巡游：左右键换站、空格暂停恢复，且不抢普通按键
  step='巡游按键'
  await p.evaluate(()=>{if(panel)toggle();if($('buildingCard').hidden===false)closeBuilding();stopTour()})
  await openTour();await click('#walkTour')
  await p.waitForFunction(()=>tourHandle===1,null,{timeout:20000})
  const tourState=()=>p.evaluate(()=>({handle:tourHandle,dest:destination,paused:tourPaused,auto,relief:relief.on,plan:$('topView').getAttribute('aria-pressed')==='true',chapter:$('chapter').textContent,pauseTitle:$('routePause').title,scrollY}))
  const first=await tourState()
  assert.equal(first.dest,0,JSON.stringify(first))
  assert.match(first.chapter,/^01 \/ \d+　/)
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(120)
  const next=await tourState()
  assert.equal(next.dest,1,JSON.stringify(next))
  assert.match(next.chapter,/^02 \/ /)
  await p.keyboard.press('ArrowLeft');await p.waitForTimeout(120)
  assert.equal((await tourState()).dest,0)
  assert.equal(next.relief,first.relief,'方向键不应切换地形')
  assert.equal((await tourState()).scrollY,0,'方向键不应滚动页面')
  await p.keyboard.press(' ');await p.waitForTimeout(120)
  const paused=await tourState()
  assert.equal(paused.paused,true,JSON.stringify(paused))
  assert.equal(paused.pauseTitle,'继续导览')
  await p.keyboard.press(' ');await p.waitForTimeout(120)
  const resumed=await tourState()
  assert.equal(resumed.paused,false,JSON.stringify(resumed))
  assert.equal(resumed.pauseTitle,'暂停导览')
  // 输入框里的空格不能暂停巡游
  await p.evaluate(()=>{toggle('tour')})
  await p.locator('#tour').waitFor({state:'visible'})
  await p.evaluate(()=>$('placeQuery').focus())
  await p.keyboard.type('北 苑')
  await p.waitForTimeout(120)
  const typed=await tourState()
  assert.equal(typed.paused,false,`输入空格不应暂停 ${JSON.stringify(typed)}`)
  assert.equal(await p.inputValue('#placeQuery'),'北 苑')
  // 按钮聚焦时空格只触发一次
  await p.evaluate(()=>{$('placeQuery').value='';filterPlaces();$('routePause').focus()})
  await p.keyboard.press(' ');await p.waitForTimeout(180)
  const viaButton=await tourState()
  assert.equal(viaButton.paused,true,`按钮空格应只切换一次 ${JSON.stringify(viaButton)}`)
  assert.equal(viaButton.pauseTitle,'继续导览')
  await p.evaluate(()=>$('routePause').blur())
  // Esc 先关面板，再停巡游
  await p.keyboard.press('Escape');await p.waitForTimeout(150)
  assert.equal((await tourState()).handle,1,'第一次 Esc 只关面板')
  await p.keyboard.press('Escape');await p.waitForTimeout(150)
  assert.equal((await tourState()).handle,0,'第二次 Esc 停止巡游')
  assert.equal(await p.isVisible('#route'),false)

  // 5. setIcon 重绘后设置说明仍在，暂停/继续文字随状态
  step='设置说明'
  await p.evaluate(()=>{if(panel)toggle()})
  await openTour()
  await click('#walkTour');await p.waitForFunction(()=>tourHandle===1,null,{timeout:20000})
  await click('#routePause')
  assert.equal(await p.getAttribute('#routePause','title'),'继续导览')
  await click('#routePause')
  assert.equal(await p.getAttribute('#routePause','title'),'暂停导览')
  await p.evaluate(()=>stopTour())
  await openSettings()
  const tips=()=>p.evaluate(()=>{
   const grab=id=>{const el=$(id),s=el&&el.querySelector('.ux-set-tip');return s?s.textContent:null}
   return {play:grab('play'),motion:grab('motion'),sound:grab('sound'),terrain:grab('terrainToggle'),
    playTitle:$('play').title,motionTitle:$('motion').title,soundTitle:$('sound').title,
    auto,ambient,soundOn}
  })
  // 说明文字跟随当前动作：状态读取自页面全局，不依赖此前 ambient 是否被切换过
  const actionOf=s=>({
   play:s.auto?'暂停时间':'播放一天',
   motion:s.ambient?'暂停场景动画':'继续场景动画',
   sound:s.soundOn?'关闭环境音':'打开环境音'})
  const check=async(label,changed)=>{
   const s=await tips(),want=actionOf(s)
   for(const id of ['play','motion','sound']){
    assert.ok(s[id],`${label}:${id} 缺少设置说明 ${JSON.stringify(s)}`)
    if(changed[id])assert.equal(s[id],s[id+'Title'],`${label}:${id} 说明应等于当前动作`)
    assert.equal(s[id+'Title'],want[id],`${label}:${id} 标题应等于当前动作`)
   }
   // 设置说明从默认的立体地形起算：此时再按 Y 是切等高线。
   assert.equal(s.terrain,'点按切到 10 米等高线 · Y',`${label}:地形说明被破坏 ${JSON.stringify(s)}`)
   return s
  }
  const before=await tips()
  for(const id of ['play','motion','sound'])assert.ok(before[id],`${id} 缺少设置说明 ${JSON.stringify(before)}`)
  // 初始说明可能已是当前动作（减少动态偏好会让 motion 一开始就停在「继续场景动画」），
  // 因此这里只要求非空且与标题同源，动作文案由切换后的 check 逐项核对。
  for(const id of ['play','motion','sound'])
   if(before[id]!==before[id+'Title'])assert.ok(before[id].length>2,`${id} 说明异常 ${JSON.stringify(before)}`)
  // 首屏默认立体地形，说明行与按钮标题同源，不能退回「查看地形」的关闭态文案。
  assert.equal(before.terrain,'点按切到 10 米等高线 · Y')
  // 逐个点击可见按钮：关闭场景动画本身会联动 playTime(false)，合并点击会让 play 的断言
  // 读到被联动改写后的状态，所以每一项单独点、单独核对动作与说明。
  await click('#play');await p.waitForTimeout(160)
  const afterPlay=await tips()
  assert.equal(afterPlay.auto,!before.auto,`播放按钮未切换 ${JSON.stringify(afterPlay)}`)
  await check('播放切换后',{play:true})
  assert.equal(afterPlay.playTitle,actionOf(afterPlay).play,`播放说明应等于当前动作 ${JSON.stringify(afterPlay)}`)

  await click('#motion');await p.waitForTimeout(160)
  const afterMotion=await tips()
  assert.equal(afterMotion.ambient,!afterPlay.ambient,`动画按钮未切换 ${JSON.stringify(afterMotion)}`)
  await check('动画切换后',{motion:true})
  assert.equal(afterMotion.motionTitle,actionOf(afterMotion).motion)
  if(!afterMotion.ambient){
   // 已知联动：关闭场景动画会暂停时间轴，play 的标题与说明必须同步到「播放一天」。
   assert.equal(afterMotion.auto,false,`关闭场景动画应联动暂停时间轴 ${JSON.stringify(afterMotion)}`)
   assert.equal(afterMotion.playTitle,'播放一天',`联动暂停后播放说明应为播放一天 ${JSON.stringify(afterMotion)}`)
   assert.equal(afterMotion.play,'播放一天')
  }

  await click('#sound');await p.waitForTimeout(160)
  const afterSound=await tips()
  assert.equal(afterSound.soundOn,!afterMotion.soundOn,`环境音按钮未切换 ${JSON.stringify(afterSound)}`)
  await check('环境音切换后',{sound:true})
  assert.equal(afterSound.soundTitle,actionOf(afterSound).sound)

  // 恢复：先回动画（可能再次联动暂停时间轴），再按需补一次播放，最后回环境音。
  await click('#motion');await p.waitForTimeout(160)
  if((await tips()).auto!==before.auto){await click('#play');await p.waitForTimeout(160)}
  await click('#sound');await p.waitForTimeout(160)
  const restored=await tips()
  assert.equal(restored.auto,before.auto,`恢复后时间轴状态应回到初始 ${JSON.stringify(restored)}`)
  assert.equal(restored.ambient,before.ambient,`恢复后动画状态应回到初始 ${JSON.stringify(restored)}`)
  assert.equal(restored.soundOn,before.soundOn,`恢复后环境音状态应回到初始 ${JSON.stringify(restored)}`)
  await check('恢复后',{})
  await closeSettings()

  // 6. 漫游中入口不可见，退出后恢复
  step='漫游隐藏入口'
  await search('北苑')
  assert.equal((await entry()).visible,true)
  await p.evaluate(()=>{const i=sites.findIndex(s=>s[0]==='北苑5号楼');startFromBuilding(i)})
  await p.waitForSelector('#closet[open]')
  await p.evaluate(()=>{$('spawn').value=String(sites.findIndex(s=>s[0]==='北苑5号楼'));$('beginWalk').click()})
  await p.waitForFunction(()=>roam.active&&!closet.open,null,{timeout:30000})
  await p.waitForTimeout(300)
  assert.equal((await entry()).visible,false,'漫游中不应显示北苑地形入口')
  await p.evaluate(()=>{$('quitWalk').click()})
  await p.waitForFunction(()=>!roam.active,null,{timeout:30000})
  await search('北苑')
  assert.equal((await entry()).visible,true,'退出漫游后入口应恢复')

  assert.deepEqual(errors,[])
  console.log(`${width}×${height} 通过`)
 }catch(e){
  const detail=await state().catch(()=>null)
  console.error(`${width}×${height} 失败，${step}`,url,JSON.stringify(detail),errors,e.stack)
  failures.push([width,step,e.message]);await snap('failure').catch(()=>{})
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{for(const size of [[1440,900],[320,568]])await test(browser,...size)}finally{await browser.close()}
 if(failures.length){console.error('地图修复验证失败',JSON.stringify(failures));process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1})
