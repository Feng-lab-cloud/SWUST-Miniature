// 生成静态站点的入口和社交预览图。完成后，dist 可交给任意静态站点服务。
const fs=require('node:fs'),path=require('node:path')
const base=path.resolve(__dirname,'..'),dir=path.join(base,'dist')
let html=fs.readFileSync(path.join(base,'index.html'),'utf8')
const ref=html.match(/const campusLink='([^']+)'/)
if(!ref)throw Error('找不到 src/13-share.js 中的 campusLink')
const link=new URL(ref[1])
if(!['http:','https:'].includes(link.protocol)||link.username||link.password||link.hash||link.search||!link.pathname.endsWith('/'))throw Error('campusLink 应填写以 / 结尾的网页根路径')
const site=link.href.slice(0,-1)
if(!html.includes('og:image')){
 const desc='去西南科技大学青义校区逛一逛。登上林间台阶，穿过东6和东7的玻璃连廊，走进东八舞池。支持电脑和手机，非官方微缩创作。'
 const head=['<meta name="description" content="'+desc+'">','<meta property="og:title" content="西科校园 · 青义湖畔">','<meta property="og:type" content="website">','<meta property="og:description" content="'+desc+'">','<meta property="og:image" content="'+site+'/cover.jpg">','<meta property="og:image:width" content="1200">','<meta property="og:image:height" content="630">','<meta name="twitter:card" content="summary_large_image">']
 html=html.replace('</title>','</title>\n'+head.join('\n'))

}
new Function(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')))

fs.mkdirSync(dir,{recursive:true})
fs.writeFileSync(path.join(dir,'index.html'),html)
fs.copyFileSync(path.join(__dirname,'cover.jpg'),path.join(dir,'cover.jpg'))
console.log('dist/index.html 与 dist/cover.jpg 已就绪。分享链接指向 '+link.href)

