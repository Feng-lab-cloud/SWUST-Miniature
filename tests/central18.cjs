// 五洲苑平台和医院直阶须能双向通过，地面与脚底共用米制高度。
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL('index.html').href
;(async()=>{
 const b=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await b.newPage({offline:true})
  await p.goto(url)
  await p.waitForFunction(()=>overview&&!busy&&!firstPaint)
  const result=await p.evaluate(()=>{
   createWalkMap()
   relief.on=true
   const routes=[
    range(0,66,660,u=>clinicStair(u,0)),
    range(9,98,890,v=>diningPlan(2.8,v)),
    range(-49,49,980,u=>practicePitch.p(u,6)),
    range(-40,40,800,v=>practicePitch.p(0,v))
   ]
   const paths=routes.map(points=>{
    const z=points.map(q=>floorZ(...q)/zPerMetre)
    const bad=points.filter((q,i)=>!canStep(...q)||i&&(!clearSegment(points[i-1],q)||!clearSegment(q,points[i-1])))
    return {drop:z[0]-z.at(-1),rise:max(...z.slice(1).map((h,i)=>abs(h-z[i]))),blocked:bad.length,first:bad[0]}
   })
   const lapLength=2*84.39+TAU*(36.5+.3)
   const courts=sportsFields.map(f=>footballCourts(f).length)
   const levels=sportsFields.map(f=>max(...range(0,TAU,72,t=>{
    const q=f.p((f.w-1)*cos(t),(f.d-1)*sin(t))
    return abs(landZ(...q)/zPerMetre+relief.base-f.elevation)
   })))
   return {paths,courts,levels,lapLength}
  })
  console.log(JSON.stringify(result))
  assert.deepEqual(result.courts,[3,1,6])
  assert.ok(Math.abs(result.lapLength-400)<.01)
  assert.ok(result.levels.every(n=>n<.05))
  result.paths.forEach(({drop,rise,blocked},i)=>{
   assert.equal(blocked,0)
   assert.ok(Math.abs(drop-[28.8,5.1,0,0][i])<.05)
   assert.ok(rise<.19)
  })
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
