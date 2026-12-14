const {chromium}=require('playwright-core'),fs=require('fs'),preview=process.argv.includes('preview')
;(async()=>{
 let browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1600,height:960},deviceScaleFactor:1})
  page.on('pageerror',e=>console.error(e.message))
  await page.setContent(fs.readFileSync('index.html','utf8').replace('\nstart();','\n'))
  await page.addScriptTag({content:fs.readFileSync('tools/poster-draw.js','utf8')})
  console.log('counts',await page.evaluate(q=>paintPoster(q),preview?1:2))
  const proof=await page.evaluate(()=>{
   const el=makeCanvas(1600,960),ctx=use(el);ctx.imageSmoothingQuality='high';ctx.drawImage(posterSheet,0,0,1600,960);return el.toDataURL('image/jpeg',.946).split(',')[1]
  })
  fs.writeFileSync('work/tests/poster-sample.jpg',Buffer.from(proof,'base64'))
  if(!preview){
   let data=await page.evaluate(()=>posterSheet.toDataURL('image/png').split(',')[1])
   if(!data)throw Error('Empty image')
   fs.writeFileSync('outputs/西科校园-春日全景.png',Buffer.from(data,'base64'))
  }
 }finally{await browser.close()}
})()
