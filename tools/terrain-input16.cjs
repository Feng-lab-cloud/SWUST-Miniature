const {chromium}=require('playwright-core'),fs=require('node:fs')
const home=require('node:url').pathToFileURL('index.html').href
;(async()=>{const browser=await chromium.launch({executablePath:require('./browser.cjs'),headless:true})
try{
 const p=await browser.newPage({offline:true,viewport:{width:1290,height:780}})
 p.on('pageerror',e=>console.error(e.stack))
 fs.mkdirSync('work',{recursive:true})
 p.setDefaultTimeout(45000)
 const ev=(f,x)=>p.evaluate(f,x)
 await p.goto(home+'#1194,866,1.23&t=13&s=1&r=23&p=34')
 await p.waitForFunction(()=>orbit.ready&&!firstPaint&&!dirty&&!busy)
 const data=await ev(()=>{
  const sample=(s,n)=>{const d=curve(s);return range(0,d.len,n,t=>d.at(t).slice(0,2).map(short))}
  createWalkMap()
  return {campus:sample(campus,760),sites:sites.map(([name,x,y],i)=>[name,x,y,...siteSpot(i)]),lakes:waters.map((v,i)=>sample(i===0?bigLake:v,110)),boundary:campus,parts:orbit.scene.flat.filter(f=>f.h-f.lo>1).map(f=>[f.x,f.y,f.r,f.h,f.lo,f.id,f.base])}
 })
 fs.writeFileSync('work/dem-campus16.json',JSON.stringify(data))
 console.log('地形参考网格输入就绪，地点数',data.sites.length,'楼体及构件数',data.parts.length)

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
