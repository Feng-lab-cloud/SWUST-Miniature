// 复制离线程序及其本地预览图。
const fs=require('node:fs'),path=require('node:path')
const base=path.resolve(__dirname,'..'),dir=path.join(base,'dist')
let html=fs.readFileSync(path.join(base,'index.html'),'utf8')
html=html.replace('</title>','</title>\n<meta property="og:image" content="cover.jpg">')
new Function(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')))

fs.mkdirSync(dir,{recursive:true})
fs.writeFileSync(path.join(dir,'index.html'),html)
fs.copyFileSync(path.join(__dirname,'cover.jpg'),path.join(dir,'cover.jpg'))
console.log('dist/index.html 和 dist/cover.jpg 已生成。')
