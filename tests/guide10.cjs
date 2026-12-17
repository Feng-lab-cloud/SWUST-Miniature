// 导览命中测试。使用真实鼠标、触摸和键盘，验证照片参考版的分区、楼体与角色联动。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 const errors=[]
 try{
  for(const [width,height] of [[1344,830],[375,740],[320,568],[740,354]]){
   const mobile=width<850,page=await browser.newPage({viewport:{width,height},offline:true,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',locale:'zh-CN'})
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,330))})
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   page.setDefaultTimeout(24000)
   const ev=(f,a)=>page.evaluate(f,a),tap=s=>page.locator(s).click(),click=pt=>mobile?page.touchscreen.tap(...pt):page.mouse.click(...pt)
   const visible=()=>ev(()=>!$('buildingCard').hidden&&!$('buildingMark').hidden)
   const ready=()=>page.waitForFunction(()=>!firstPaint&&!transit&&activeLayer&&!dirty&&!activeLayer.mini&&canDraw(activeLayer))
   const snap=k=>page.screenshot({path:'work/tests/pick-'+width+'-'+k+'.png'})
   await page.addInitScript(()=>localStorage.setItem('swust-ux-welcome-seen-v1','1'))
   await page.goto(pathToFileURL('index.html').href+'#1194,866,1.235&t=17.1833&s=0&w=0&d=1&l=0&o=0');await ready()
   const test=await ev(()=>{
    const start=performance.now();indexBuildings();const took=performance.now()-start;
    const points=[],missing=[],mismatch=[],collide=[],badAlias=[];
    for(const [i,[name,x,y,z,u,v]] of sites.entries()){
     let found=null,d=Infinity;
     if(i!==8)for(const b of buildingOutlines.filter(b=>b.name===name)){
      for(let q=b.left+.8;q<b.right;q+=2)for(let j=b.top+.8;j<b.bottom;j+=1.8){
       let delta=hypot(u-q,v-j)
       if(delta>=d||buildingAt(q,j)!==i)continue;
       if([[-1,0],[1,0],[0,-1],[0,1]].some(([a,c])=>buildingAt(q+a,j+c)!==i))continue;
       d=delta;found=[q,j]
      }
     }
     if(!found&&buildingAt(u,v)===i)found=[u,v]
     if(!found&&i!==8)missing.push(name)
     if(found)points[i]=found
     let poi=buildingAt(u,v);
     if(poi>=0&&poi!==i&&i!==8)mismatch.push([name,sites[poi][0]])
     const short=name.replace('号楼','');
     if(i>=tourTotal){
      const matches=placeTerms.filter(t=>t.words.some(w=>matchesPlace(w,normalizePlace(short))));
      if(matches.length!==1)badAlias.push(short)
     }
     const spot=startingSpots[i];
     for(let k=0;k<i;k++)if(hypot(startingSpots[k][0]-spot[0],startingSpots[k][1]-spot[1])<1)collide.push([i,k])
    }
    return {took,points,missing,mismatch,collide,badAlias,sites:sites.map(t=>t[0]),total:tourTotal}
   })
   console.log(width,'index',test.took,'missing',JSON.stringify(test.missing),'wrong pin',JSON.stringify(test.mismatch),'aliases',JSON.stringify(test.badAlias))
   assert.deepEqual(test.missing,[]);assert.deepEqual(test.mismatch,[]);assert.deepEqual(test.collide,[]);assert.deepEqual(test.badAlias,[]);assert.equal(test.total,49)
   const point=async i=>ev(([x,y])=>[(x-worldLeft)*innerWidth/worldWidth,(y-worldTop)*innerHeight/worldHeight],test.points[i])
   const go=async name=>{
    let i=test.sites.indexOf(name);assert(i>=0)
    await ev(i=>jump(i,false),i);await ready()
    let pt=await point(i);assert(await ev(([x,y])=>document.elementFromPoint(x,y)===view,pt),'unreachable '+name+' '+pt)
    await click(pt);assert(await visible(),'miss '+name)
    assert.equal(await ev(()=>$('buildingName').textContent),name)
    assert(await ev(()=>{
     const r=$('buildingCard').getBoundingClientRect();
     const visibleActions=[...$('buildingCard').querySelectorAll('button:not([hidden])')];
     const hasView=studies.some(([k])=>sites[k][0]===$('buildingName').textContent);
     const expected=['circleBuilding','closeBuilding','seeBuilding',...(hasView?['showFront']:[]),'walkFrom'];
     if(visibleActions.length!==expected.length||!expected.every(id=>visibleActions.includes($(id))))return false;
     return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
      visibleActions.every(el=>{
       const a=el.getBoundingClientRect();
       return !el.disabled&&a.width>0&&a.height>0&&a.left>=r.left-1&&a.top>=r.top-1&&a.bottom<=r.bottom+1&&
        el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))&&a.right<=r.right+1
      })
    }),'unavailable action or misplaced card '+name+' '+width)
    return i
   }
   await page.waitForFunction(()=>!!overview);await tap('#uxNav [data-uxact="tour"]')
   await tap('#kinds button:nth-child(3)');assert.equal(await page.locator('#places button:visible').count(),6)
   await snap('dining');await tap('#kinds button:nth-child(4)');assert.equal(await page.locator('#places button:visible').count(),51)
   await page.fill('#placeQuery','西苑七号楼Ａ')
   assert.equal(await page.locator('#places button:visible').count(),1)
   assert(await ev(()=>$('placeHint').textContent.includes('龙山苑')))
   await page.fill('#placeQuery','东苑二十五');assert.equal(await page.locator('#places button:visible').count(),1)
   await snap('dorm');assert(await ev(()=>!$('startFound').hidden))
   await tap('#startFound');assert.equal(await page.locator('#spawn').inputValue(),String(test.sites.indexOf('东苑25号楼')))
   await page.keyboard.press('Escape');await tap('#uxNav [data-uxact="tour"]');await tap('#kinds button:first-child');assert.equal(await page.locator('#places button:visible').count(),105)
   assert(await ev(()=>$('tour').scrollWidth<=$('tour').clientWidth+1&&[...$('places').children].every(b=>b.scrollWidth<=b.clientWidth+1)))
   await tap('#tour [data-close]')
   await go('西9201实训车间');await snap('west')
   await page.keyboard.press('Escape');assert(!await visible())
   await go('东苑3号楼');await snap('home')
   const before=await ev(()=>cam.zoom);await tap('#seeBuilding');await ready();assert(await ev(()=>cam.zoom)>before);assert(!await visible())
   if(width<=320||height<=360){await page.close();continue}
   let i=await go('龙山苑');await snap('lsy')
   await tap('#walkFrom');assert.equal(await page.locator('#spawn').inputValue(),String(i))
   await tap('#beginWalk');await ready()
   assert(await ev(i=>roam.active&&roam.nearest===i&&canStep(roam.x,roam.y),i))
   await tap('#chooseGoal');await page.fill('#placeQuery','西苑七号楼B座')
   assert.equal(await page.locator('#places button:visible').count(),1);assert(await ev(()=>$('startFound').hidden))
   await tap('#tour [data-close]')
   const j=test.sites.indexOf('西区图书馆')
   await page.keyboard.press('-');await page.keyboard.press('-');await ready()
   const aim=await point(j)
   assert(await ev(([x,y])=>document.elementFromPoint(x,y)===view,aim),'target hidden '+width+' '+aim)
   await click(aim);await page.waitForFunction(()=>roam.moving&&roam.goalTitle==='西区图书馆')
   assert(await ev(i=>roam.goal.every((x,k)=>x===siteSpot(i)[k]),j))
   await page.keyboard.press('Escape');await page.keyboard.press('Escape');await ready()
   assert(await ev(()=>!roam.active))
   const m=await go('清华楼');await tap('#closeBuilding')
   let [x,y]=await point(m)
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+32,y+6,{steps:6});await page.mouse.up();assert(!await visible())
   if(!mobile){
    const n=await go('东9B');await tap('#closeBuilding')
    const [a,b]=await point(n),initial=await ev(()=>cam.zoom)
    await page.mouse.dblclick(a,b);await ready()
    assert(await ev(()=>cam.zoom)>initial&&!(await visible()))
    await go('东8楼');await page.keyboard.press('=');assert(!await visible())
    await tap('#uxNav [data-uxact="tour"]');await tap('#walkTour');await tap('#routeBack')
    assert(await ev(()=>tourHandle===1&&destination===48&&$('chapter').textContent.includes('49 / 49')))
    await tap('#routeNext');assert(await ev(()=>destination===0));await tap('#routeExit')
   }
   await page.close()
  }
  assert.deepEqual(errors,[]);console.log('Guide, sites, building taps, handoff to walking, gestures and responsive controls passed.')
 }finally{await browser.close()}
})()

