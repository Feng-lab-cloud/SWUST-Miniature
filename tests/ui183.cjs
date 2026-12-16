// 点击时检查真实命中目标，避免重叠时自动化工具改点按钮边缘而漏报。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const home=pathToFileURL(process.argv[2]||'index.html').href
const nav=key=>`#uxNav [data-uxact="${key}"]`
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 async function open(host){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,offline:true,reducedMotion:'reduce',locale:'zh-CN'})
  page.setDefaultTimeout(24000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  if(host)await page.addInitScript(()=>{window.claude={use:async name=>name==='user'?{id:async()=>null}:null}})
  await page.goto(home)
  await page.waitForFunction(embedded=>!firstPaint&&!transit&&!!activeLayer&&profileReady&&!!window.__uxOpt&&document.documentElement.classList.contains('ux-host-embed')===embedded,host)
  return page
 }
 async function geometry(target){
  await target.waitFor({state:'visible'})
  if(await target.evaluate(el=>el.closest('#uxSettings')&&!el.closest('.ux-set-head')?true:false)){
   await target.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}))
  }else await target.scrollIntoViewIfNeeded()
  return target.evaluate(el=>{
   const {left,top,width,height}=el.getBoundingClientRect(),x=left+width/2,y=top+height/2
   const hit=document.elementFromPoint(x,y)
   return {x,y,width,height,ok:el.contains(hit),hit:hit?.closest('button,input')?.id||hit?.id||hit?.tagName,viewport:[innerWidth,innerHeight]}
  })
 }
 async function tap(page,selector){
  const el=typeof selector==='string'?page.locator(selector):selector
  const box=await geometry(el)
  assert.ok(box.ok,`${el} 中心点被遮挡 ${JSON.stringify(box)}`)
  await page.touchscreen.tap(box.x,box.y)
 }
 async function setting(page,id){
  const target=page.locator(id)
  const groups=target.locator('xpath=ancestor::details[not(@open)]/summary')
  for(let count=await groups.count();count;count=await groups.count()){
    await tap(page,groups.first())
    assert.ok((await groups.count())<count,`${id} 的设置分组未展开`)
   }
  await tap(page,target)
 }
 async function checkQuietUI(page,current){
   await page.waitForFunction(key=>{
    const active=document.querySelectorAll('#uxNav [aria-current="true"]')
    return active.length===1&&active[0].dataset.uxact===key&&!transit&&!auto
   },current)
   const writes=await page.evaluate(async()=>{
    const log=[]
    const watch=new MutationObserver(records=>{
     for(const {target,attributeName,type} of records)log.push([target.id||target.dataset?.uxact,attributeName||type])
    })
    for(const id of ['uxNav','uxContext','clockBtn','hour'])watch.observe($(id),{subtree:true,attributes:true,childList:true,characterData:true})
    for(let i=0;i<6;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
    watch.disconnect()
    return log.slice(0,8)
   })
   assert.deepEqual(writes,[],`${current} 静止时不应逐帧重写导航、提示条或时钟`)
  }
 async function startingPoint(page){
  // 从搜索出发由脚本直接设值，手动换楼则是原生 change。旋转不应丢失任一种选择。
  await tap(page,'#quickFind')
  await page.fill('#placeQuery','北苑5')
  await tap(page,'#startFound')
  await page.locator('#closet').waitFor({state:'visible'})
  for(const [width,height,floor] of [[320,568,5],[568,320,5],[480,320,6],[667,375,6],[390,844,6]]){
   await page.setViewportSize({width,height})
   if(width===480){
    const sixth=await page.locator('#spawn option').evaluateAll(opts=>opts.find(o=>o.text.includes('北苑6号楼'))?.value)
    assert.ok(sixth,'北苑6号楼不在出发地点列表中')
    await page.locator('#spawn').selectOption(sixth)
   }
   await page.waitForFunction(()=>!!document.querySelector('.phone-spawn>span')?.clientWidth)
   const selected=await page.evaluate(()=>{
    const el=$('spawn'),label=el.parentNode.querySelector('span'),r=el.getBoundingClientRect(),card=$('characterCard').getBoundingClientRect()
    const box=el.parentNode.getBoundingClientRect(),text=label.getBoundingClientRect()
    return {native:el.selectedOptions[0]?.label,visible:label.innerText,
     full:box.top>=card.top-1&&box.bottom<=card.bottom+1&&text.left>=box.left-1&&text.right<=box.right+1&&label.scrollWidth<=label.clientWidth+1,
     hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el}
   })
   const why=`${width}×${height} 出发地点 ${JSON.stringify(selected)}`
   assert.equal(selected.native,`北苑${floor}号楼（${floor===6?'楼号及位置暂定':'位置暂定'}）`,why)
   assert.equal(selected.native,selected.visible,why)
   assert.ok(selected.full&&selected.hit,why)
  }
  await tap(page,'#cancelLook')
  await page.locator('#closet').waitFor({state:'hidden'})
 }
 async function embeddedActions(page){
  const fits=async id=>{
   const b=await geometry(page.locator(id))
   assert.ok(b.ok&&b.y+b.height/2<=b.viewport[1]-64+.5,`${id} 操作区与底部工具栏冲突 ${JSON.stringify(b)}`)
  }
  for(const [width,height] of [[320,568],[480,320],[568,320],[667,375],[390,844]]){
   await page.setViewportSize({width,height})
   await page.waitForFunction(w=>view.clientWidth===w&&!transit,width)
   await tap(page,nav('settings'));await setting(page,'#clean')
   await page.waitForFunction(()=>document.body.classList.contains('clean')&&$('uxSettings').hidden&&$('uxScrim').hidden)
   await fits('#show');await tap(page,'#show')
   await page.waitForFunction(()=>!document.body.classList.contains('clean')&&$('show').hidden)
   await tap(page,'#uxHelpBtn')
   await fits('#uxGuideNext')
   await tap(page,'#uxGuideNext');await fits('#uxGuidePrev');await tap(page,'#uxGuideClose')
   await tap(page,nav('tour'));await tap(page,'#exploreModels')
   await fits('#roomWalk');await fits('#roomMore');await fits('#roomLocate')
   await tap(page,'#roomWalk');await fits('#beginWalk')
   // 直接读取，避免 scrollIntoViewIfNeeded 掩盖首次打开后出发地点落在确认键下方的情况。
   const clipped=await page.evaluate(()=>{
    const b=document.querySelector('#closet .closetBody').getBoundingClientRect()
    return [...document.querySelectorAll('#identity label,#identity input,#identity select')].filter(el=>{
     const r=el.getBoundingClientRect()
     const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
     return !el.contains(hit)||r.top<b.top-1||r.bottom>b.bottom+1
    }).map(el=>el.id||el.htmlFor)
   })
   assert.deepEqual(clipped,[],`${width}×${height} 角色表单首次打开时应可选起点和编辑昵称`)
   await tap(page,'#cancelLook');await page.locator('#closet').waitFor({state:'hidden'})
  }
 }
 async function walk(page,host){
  const client=await page.context().newCDPSession(page)
  const dispatch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const touch=(type,x,y)=>x===undefined?dispatch(type):dispatch(type,{x,y,id:1})
  // Chromium 在多指操作期间可能不合成 click。检查第二指抬起、第一指仍按住时的状态。
  async function withStick(button,verify){
   const stick=await geometry(page.locator('#stick')),target=await geometry(page.locator(button))
   assert.ok(stick.ok&&target.ok,`${button} 双指触点被遮挡`)
   const left={x:stick.x,y:stick.y-stick.height*.31,id:11},right={x:target.x,y:target.y,id:12}
   await dispatch('touchStart',left)
   try{
    assert.ok(await page.evaluate(()=>roam.stickId!==null&&roam.padY<-.6),`${button} 左手摇杆未启动`)
    await dispatch('touchStart',left,right)
    await dispatch('touchEnd',right)
    await verify()
   }finally{await dispatch('touchEnd')}
   // 先断言双指动作，再隔开 Chromium 手势结束后的点击抑制期，避免下一次独立轻触丢失。
   await page.waitForTimeout(450)
  }
  await tap(page,nav('walk'))
  await page.locator('#spawn').selectOption('15')
  await tap(page,'#beginWalk')
  await page.waitForFunction(()=>roam.active&&!closet.open&&document.body.classList.contains('walking'))
  // At 821 px the phone layout ends, but the original walker toolbar still uses row two up to 984 px.
  for(const width of [820,821,900,984,985,1024]){
   await page.setViewportSize({width,height:740})
   await page.waitForFunction(w=>view.clientWidth===w&&!transit,width)
   const covered=await page.evaluate(()=>{
    const bar=$('walkerBar').getBoundingClientRect(),ctx=$('uxContext').getBoundingClientRect()
    const misses=Array.from($('walkerBar').querySelectorAll('button')).filter(b=>{
     const r=b.getBoundingClientRect()
     return r.width<44||r.height<44||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }).map(b=>b.id)
    if(Math.min(bar.right,ctx.right)>Math.max(bar.left,ctx.left)&&Math.min(bar.bottom,ctx.bottom)>Math.max(bar.top,ctx.top))misses.push('uxContext')
    return misses
   })
   assert.deepEqual(covered,[],`${width} 像素宽时，漫游工具栏被遮挡`)
  }
  for(const [width,height] of [[390,844],[375,812],[320,568],[667,375]]){
   await page.setViewportSize({width,height})
   await page.waitForFunction(w=>view.clientWidth===w&&!transit,width)
   const overlap=await page.evaluate(()=>{
    const a=$('walkPad').getBoundingClientRect(),b=$('uxContext').getBoundingClientRect()
    if(!$('uxContext').checkVisibility({visibilityProperty:true,opacityProperty:true}))return 0
    return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
   })
   assert.equal(overlap,0,`${width} 提示条与漫游操作区重叠`)
   const row=await page.locator('#walkerBar button').evaluateAll(buttons=>buttons.map(el=>{
    const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2
    return {id:el.id,y,width:b.width,height:b.height,left:b.left,right:b.right,hit:el.contains(document.elementFromPoint(x,y))}
   }))
   assert.deepEqual(row.map(b=>b.id),['styleWalker','chooseGoal','followMe','walkSettings','quitWalk'])
   for(const [i,b] of row.entries())assert.ok(b.hit&&b.width>=44&&b.height>=44&&Math.abs(row[0].y-b.y)<1&&b.left>=(i?row[i-1].right:0)&&b.right<=width,`${width} 漫游工具栏 ${JSON.stringify(row)}`)
   if(width===320||width===667){
    await tap(page,'#walkSettings')
    await page.locator('#uxSettings').waitFor({state:'visible'})
    const pick=width===320?1:0
    await setting(page,'#weather');await tap(page,page.locator('#weatherChoices button').nth(pick))
    await tap(page,'#uxSettingsClose')
    await page.waitForFunction(()=>$('uxSettings').hidden&&$('uxScrim').hidden)
    assert.deepEqual(await page.evaluate(()=>[roam.active,weather]),[true,pick],`${width} 漫游中更改天气失败`)
   }
   for(const value of [true,false]){
    await tap(page,'#goRun')
    assert.deepEqual(await page.evaluate(()=>[roam.active,roam.run,$('goRun').getAttribute('aria-pressed')]),[true,value,String(value)],`${width} 跑步开关`)
   }
   const stick=await geometry(page.locator('#stick'))
   assert.ok(stick.ok,`${width} 摇杆中心被遮挡`)
   for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
    await touch('touchStart',stick.x+dx*stick.width*.17,stick.y+dy*stick.height*.17)
    await touch('touchMove',stick.x+dx*stick.width*.34,stick.y+dy*stick.height*.34)
    try{assert.ok(await page.evaluate(([x,y])=>roam.stickId!==null&&roam.padX*x+roam.padY*y>.65,[dx,dy]),`${width} 摇杆方向 ${dx},${dy}`)}finally{await touch('touchEnd')}
    assert.ok(await page.evaluate(()=>roam.stickId===null&&roam.padX===0&&roam.padY===0),`${width} 松手后摇杆未归零`)
   }
   // 用与摇杆相同的 CDP 会话轻触，以免两个输入源在 Chromium 手势识别期间交替。
   const hello=await geometry(page.locator('#sayHello'))
   assert.ok(hello.ok,`${width} 挥手按钮被遮挡`)
   await page.evaluate(()=>{
    const trace=window.helloEvents=[]
    for(const type of ['pointerdown','pointerup','click'])$('sayHello').addEventListener(type,e=>trace.push(e.type),{once:true})
   })
   await page.waitForTimeout(800)
   await touch('touchStart',hello.x,hello.y)
   await touch('touchEnd')
   await page.waitForFunction(()=>window.helloEvents.includes('click'),null,{timeout:1200}).catch(()=>{})
   assert.deepEqual(await page.evaluate(()=>window.helloEvents),['pointerdown','pointerup','click'],`${width} 挥手触控事件`)
   assert.ok(await page.evaluate(()=>roam.active&&roam.wave>0),`${width} 挥手`)
   if(width===320||width===667){
    await withStick('#goRun',async()=>{
     assert.ok(await page.evaluate(()=>roam.active&&roam.run&&roam.stickId!==null&&roam.padY<-.6),`${width} 第二指跑步没有保持移动`)
    })
    await tap(page,'#goRun')
    assert.equal(await page.evaluate(()=>roam.run),false,`${width} 随后的单指点击没有关闭跑步`)
    await withStick('#sayHello',async()=>{
     assert.ok(await page.evaluate(()=>roam.active&&roam.wave>0&&roam.stickId===null),`${width} 第二指未能挥手`)
    })
    await withStick('#walkSettings',async()=>{
     assert.ok(await page.evaluate(()=>roam.active&&!$('uxSettings').hidden&&!$('uxScrim').hidden&&roam.stickId===null&&roam.padY===0&&roam.padX===0),`${width} 第二指点设置未停下并打开面板`)
    })
    const stopped=await page.evaluate(()=>[roam.x,roam.y])
    await tap(page,'#uxSettingsClose')
    await page.waitForFunction(()=>$('uxSettings').hidden&&$('uxScrim').hidden&&!roam.moving)
    await page.evaluate(async()=>{for(let n=0;n<5;n++)await new Promise(resolve=>requestAnimationFrame(resolve))})
    assert.deepEqual(await page.evaluate(()=>[roam.x,roam.y]),stopped,`${width} 关闭设置后小人继续移动`)
   }
  }
  await withStick('#quitWalk',async()=>{
   assert.ok(await page.evaluate(()=>!roam.active&&roam.stickId===null&&!document.body.classList.contains('walking')),'第二指退出漫游未生效')
  })
  await client.detach()
  await page.waitForFunction(()=>!roam.active&&!transit)
  await tap(page,nav('walk'));await tap(page,'#beginWalk')
  await page.waitForFunction(()=>roam.active&&!transit)
  await tap(page,'#quitWalk')
  await page.waitForFunction(()=>!roam.active&&!transit)
  console.log(host?'嵌入布局':'离线布局','四种尺寸的跑步、摇杆、挥手与退出，以及横竖屏双指操作均通过')
 }
 try{
  const page=await open(false)
  await checkQuietUI(page,'browse')
  for(const width of [320,375,390,820,821,900,960,1024,1025,1040,1060,1080,1120,1440]){
   await page.setViewportSize({width,height:width<500?812:740})
   const target=page.locator('#quickFind')
   const {x,y,width:w,height:h}=await geometry(target)
   const offsets=[[0,0],[5-w/2,0],[w/2-5,0]]
   if(width>=821){
    const help=await geometry(page.locator('#uxHelpBtn'))
    const gap=await page.evaluate(()=>{
     const header=document.querySelector('body>header').getBoundingClientRect(),nav=$('uxNav').getBoundingClientRect()
     return Math.max(nav.left-header.right,nav.top-header.bottom)
    })
    assert.ok(gap>=6,`${width} 校徽搜索与导航的净距只有 ${gap}px`)
    assert.ok(help.ok&&help.width>=44&&help.height>=44&&w>=44&&h>=44,`${width} 搜索或指引触控范围过小`)
   }
   if(width<=390){
    const help=await geometry(page.locator('#uxHelpBtn'))
    assert.ok(help.ok&&help.width>=40&&help.height>=40&&w>=40&&h>=40,`${width} 手机搜索或指引触控范围过小`)
    offsets.push([0,5-h/2],[0,h/2-5])
    const labels=await page.locator('#uxNav .ux-navbtn').evaluateAll(buttons=>buttons.map(button=>{
     const label=button.querySelector('span'),b=button.getBoundingClientRect(),r=label.getBoundingClientRect()
     const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)
     return {name:label.textContent,fits:r.width>0&&r.height>0&&r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1&&label.scrollWidth<=label.clientWidth+1&&button.contains(hit)}
    }))
    assert.equal(labels.length,5)
    for(const label of labels)assert.ok(label.fits,`${width} 导航文字被截断或按钮中心被挡住 ${label.name}`)
   }
   for(const [dx,dy] of offsets){
    await page.touchscreen.tap(x+dx,y+dy)
    await page.waitForFunction(()=>!$('tour').hidden&&document.activeElement===$('placeQuery'),null,{timeout:3000}).catch(()=>assert.fail(`${width} 搜索偏移 ${dx}，${dy} 未聚焦`))
    await page.keyboard.press('Escape')
    await page.locator('#tour').waitFor({state:'hidden'})
   }
  }
  await page.setViewportSize({width:390,height:844})
  await tap(page,'#quickFind')
  await page.keyboard.press('?')
  assert.equal(await page.locator('#placeQuery').inputValue(),'?')
  assert.equal(await page.locator('#uxGuide').isVisible(),false)
  for(const alias of ['北苑公寓5','北区宿舍5','北苑宿舍六','北苑７号楼','北苑8']){
   await page.fill('#placeQuery',alias)
   assert.equal(await page.locator('#places button:visible').count(),1,alias)
   assert.ok((await geometry(page.locator('#northOverview'))).ok,alias+' 地形入口不可点击')
  }
  for(const query of ['','北苑1','北苑77','西苑5','宿舍']){
   await page.fill('#placeQuery',query)
   assert.equal(await page.locator('#northOverview').isVisible(),false,`无关搜索不应显示北苑地形入口 ${query}`)
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#placeQuery').inputValue(),'')
  await page.keyboard.press('Escape')
  await page.locator('#tour').waitFor({state:'hidden'})
  await startingPoint(page)
  const pose=()=>page.evaluate(()=>[freeCam.mode,orbit.active,orbit.yaw,relief.on,relief.lines,cam.x,cam.y,cam.zoom])
  const initial=await pose()
  await tap(page,nav('settings'))
  for(const i of [1,2,3,0]){
   await setting(page,'#weather')
   await tap(page,page.locator('#weatherChoices button').nth(i))
   assert.equal(await page.evaluate(()=>weather),i,'天气不符')
   assert.deepEqual(await pose(),initial,'天气选择影响了视角或地形')
  }
  for(const [width,height] of [[320,568],[390,844]]){
   await page.setViewportSize({width,height})
   await setting(page,'#clockBtn')
   const result=await page.evaluate(()=>{
    const choices=Array.from($('momentList').children)
    return {visible:!$('lightPicker').hidden,tools:['utility','tools'].every(id=>getComputedStyle($(id)).visibility==='visible'),
     hits:choices.filter(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}).length}
   })
   assert.deepEqual(result,{visible:true,tools:true,hits:6},`${width} 展开光影时段后工具及六个时段均应可用`)
   await tap(page,'#lightPicker [data-close]')
   assert.equal(await page.locator('#lightPicker').isVisible(),false)
  }
  let wasPlaying=await page.evaluate(()=>ambient)
  for(let i=0;i<4;i++){
   await setting(page,'#motion')
   const playing=await page.evaluate(()=>ambient)
   assert.equal(playing,!wasPlaying,'点击暂停或继续后场景状态未改变')
   wasPlaying=playing
   const action=playing?'暂停':'继续'
   assert.match(await page.locator('#motion').innerText(),new RegExp(action))
   assert.match(await page.getAttribute('#motion','aria-label'),new RegExp(action))
  }
  await setting(page,'#about')
  await page.waitForFunction(()=>$('uxSettings').hidden&&$('uxScrim').hidden&&!$('info').hidden&&document.querySelector('#uxNav [aria-current="true"]')?.dataset.uxact==='favorites')
  await checkQuietUI(page,'favorites')
  await tap(page,'#sceneCode')
  await page.keyboard.press('?')
  assert.ok((await page.inputValue('#sceneCode')).includes('?'),'视角码输入框没有收到问号')
  assert.equal(await page.locator('#uxGuide').isVisible(),false,'视角码输入不应打开指引')
  await page.keyboard.press('Escape')
  await page.locator('#info').waitFor({state:'hidden'})
  await tap(page,nav('favorites'))
  await checkQuietUI(page,'favorites')
  assert.ok((await geometry(page.locator('#sceneCode'))).ok,'从主导航进入后无法直接使用视角码')
  await page.keyboard.press('Escape');await page.locator('#info').waitFor({state:'hidden'})
  await checkQuietUI(page,'browse')
  await page.keyboard.press('?');await page.locator('#uxGuide').waitFor({state:'visible'})
  await page.keyboard.press('Escape');await page.locator('#uxGuide').waitFor({state:'hidden'})
  await tap(page,nav('settings'));await setting(page,'#clean')
  await page.waitForFunction(()=>document.body.classList.contains('clean')&&$('uxSettings').hidden)
  await page.keyboard.press('h')
  await page.waitForFunction(()=>!document.body.classList.contains('clean')&&$('uxScrim').hidden)
  await page.keyboard.press('h')
  await page.waitForFunction(()=>document.body.classList.contains('clean')&&!$('show').hidden)
  await page.keyboard.press('h')
  await page.waitForFunction(()=>!document.body.classList.contains('clean')&&$('show').hidden&&$('uxSettings').hidden)
  for(const how of ['Escape','cancel','backdrop']){
   await tap(page,nav('settings'));await setting(page,'#uxReplayWelcome')
   await page.locator('#uxRoleBoot').waitFor({state:'visible'})
   await tap(page,'#nick');await page.keyboard.press('?')
   assert.ok((await page.inputValue('#nick')).includes('?'),'昵称输入框没有收到问号')
   if(how==='Escape')await page.keyboard.press('Escape')
   else if(how==='cancel')await tap(page,'#cancelLook')
   else await page.touchscreen.tap(2,2)
   await page.locator('#closet').waitFor({state:'hidden'})
   assert.equal(await page.locator('#uxGuide').isVisible(),false,'昵称输入不应打开指引')
   await page.keyboard.press('p');await page.locator('#closet').waitFor({state:'visible'})
   assert.equal(await page.locator('#uxRoleBoot').isVisible(),false,`${how} 取消后仍保留角色引导`)
   await tap(page,'#cancelLook')
  }
  // 先离开初始机位，避免误把重置到四海湖畔当成还原原视角。
  await page.keyboard.press('=')
  await page.waitForFunction(()=>!transit&&!dirty&&!!activeLayer)
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(()=>!transit&&!dirty&&!!activeLayer)
  assert.notDeepEqual((await pose()).slice(5),initial.slice(5),'测试机位仍在初始位置')
  for(const mode of [1,2]){
   const before=await pose()
   for(let n=1;n<=mode;n++){
    await page.keyboard.press('c')
    await page.waitForFunction(m=>freeCam.mode===m,n)
   }
   await tap(page,'#uxContextBack')
   await page.waitForFunction(()=>freeCam.mode===0&&!transit)
   assert.deepEqual(await pose(),before,'返回校园未恢复视角、地形、地图位置或缩放')
  }
  await walk(page,false);await page.close()
  const embedded=await open(true);await embeddedActions(embedded);await walk(embedded,true);await embedded.close()
  assert.deepEqual(errors,[])
  console.log('搜索、北苑别名、天气、收藏、隐藏界面、换装取消和两种视角返回均通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
