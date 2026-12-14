const {chromium}=require('playwright-core'),{pathToFileURL}=require('url')
;(async()=>{
const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
try{
 const page=await browser.newPage({viewport:{width:1152,height:795}})
 page.on('pageerror',e=>console.log('ERROR',e.message,e.stack))
 await page.goto(pathToFileURL('index.html').href)
 console.log(await page.evaluate(()=>{
 sportsPlan();campusBlocks();let g=use(makeCanvas(W,H),true);g.translate(-leftEdge,0);for(let b of buildings)fill(b.footprint,'#000',g)
 const b=g.getImageData(0,0,W,H).data
 let issues=[];for(let list of [roads,alleys,walks]){
 list.forEach((d,i)=>{let last=-10,pairs=[];
 along(d,1,(x,y,r,t)=>{if(b[(gridIndex(x,y))*4+3]>127){if(last<t-3)pairs.push([round(x),round(y),1]);else pairs.at(-1)[2]++;last=t}},0)
 if(pairs.some(a=>a[2]>3))issues.push([(list===roads?'R':list===alleys?'A':'W')+i,d.slice(0,35),pairs.filter(a=>a[2]>3)])})
 }
 return JSON.stringify(issues)
 }))
}finally{await browser.close()}
})()

