// 截图由 sunshots / compare6 / landmarks-check 输出。生成离线单文件，另输出一份按需加载图片的页面。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/^\uFEFF/,'')
const shell=read('audit-shell.html'),data=JSON.parse(read('audit-data.json')),base=path.resolve('work/audit-site')
const app=process.argv[2]||'campus.html',images={}
fs.mkdirSync('outputs',{recursive:true})
fs.mkdirSync(base,{recursive:true})
const src=(p)=>{const ref='img/'+path.basename(p);assert(fs.statSync(p).size>2000);images[ref]=path.resolve(p);return ref}
for(const [name,stack] of [['model',data.model],['light',data.light]]){
 for(const row of stack){
  const key=row[0],light=name==='light'
  const [m,w]=light?key.split('-')[1].split('w').map(Number):[615,0]
  const p=which=>src('work/'+(light?'light-review/'+(which?'final-':'v7-'):'review/'+(which?'new-':'old-'))+key+'.jpg')
  assert(row[7].every(k=>!!data.refs[k]))
  const t=Number((m/60).toFixed(5))
  row.push(p(false),p(true),{t,w:w||0,l:Number(['pool','dorm'].includes(key))})
 }
}
data.walk=['out','normal','in'].map(k=>src('work/tests/v6-'+k+'.png'))
data.local=['sunset','rain','lamp'].map(k=>src('work/tests/lighting-'+k+'.png'))
const out=(dat,url)=>shell.replace('__DATA__',()=>JSON.stringify(dat).replaceAll('<','\\u003c')).replace('__APP__',url)
const packed=JSON.parse(JSON.stringify(data,(k,v)=>typeof v==='string'&&Object.hasOwn(images,v)?'data:image/'+(v.endsWith('.jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(images[v]).toString('base64'):v))
const file='outputs/SWUST-Audit.html'
fs.writeFileSync(file,out(packed,'campus.html'))
fs.writeFileSync(base+'/index.html',out(data,app))
fs.writeFileSync(base+'/images.json',JSON.stringify(images,null,1))
if(fs.existsSync('index.html')&&fs.existsSync('src/shell.html'))fs.copyFileSync('index.html','outputs/campus.html')
console.log('Comparisons',data.light.length,'+',data.model.length,'Photos',Object.keys(images).length,'Offline HTML',fs.statSync(file).size)
