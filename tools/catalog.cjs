// 从页面同一份地点资料生成便于核对的 UTF-8 表。仅使用本项目的本地声明。
const fs=require('node:fs'),assert=require('node:assert/strict'),root=fs.existsSync('src/11-controls.js')?'src/':'work/src/'
const read=name=>fs.readFileSync(root+name+'.js','utf8')
const declarations=read('11-controls')
const data=declarations.slice(declarations.indexOf('const sites='),declarations.indexOf('function siteInfo('))
const {sites,placeNotes,tourTotal}=new Function(read('06-districts')+'\n'+read('11-catalog')+'\n'+data+'\nreturn {sites,placeNotes,tourTotal}')()
assert.equal(sites.length,new Set(sites.map(([n])=>n)).size)
assert.equal(Object.keys(placeNotes).length,sites.length)
const table=[['导览编号','地点','类别','食堂旧称','相对位置与建筑特征（微缩示意）','默认漫游落点','视角码（在关于面板中载入）']]
for(const [i,[name,x,y,z]] of sites.entries()){
 const [kind,note]=placeNotes[name]
 const dining=kind==='食堂'?note.match(/原(学生[一二三四五六七八九十]+食堂)/)?.[1]:''
 assert(kind!=='食堂'||dining)
 const view='#'+[x,y,z].join(',')+'&t=16&s=0&w=0&d=1&l=0&o=0'
 const spot=name==='台阶路口'?'林间台阶下方':name==='东门叠水台阶'?'东门一侧的坡脚':name==='东八舞池'?'下沉舞池中央':name==='四海湖心岛'?'四海湖观景台':name==='九洲湖'?'湖边步道':name.includes('游泳池')?'池畔':name==='东苑宿舍区'?'楼间道路':['食堂','宿舍','行政','学校','教学','实训','实验','图书馆','商店','校内服务','西区','东区','教学区','住宿','住宅'].includes(kind)?'楼外':'场地附近'
 table.push([i+1,name,kind,dining,note.replace(/^原学生[一二三四五六七八九十]+食堂，/,''),spot,view])
}
const safeCell=a=>'"'+String(a).replace(/"/g,'""')+'"'
const csv='\ufeff'+table.map(row=>row.map(safeCell).join(',')).join('\r\n')+'\r\n'
fs.mkdirSync('outputs',{recursive:true})
fs.writeFileSync('outputs/西科校园-地点索引.csv',csv)
console.log(sites.length,'地点',tourTotal,'个巡游地标',table.filter(a=>a[2]==='宿舍'&&/\d/.test(a[1])).length,'栋分楼号宿舍',2,'处台阶',table.filter(a=>a[2]==='食堂').length,'个食堂旧称')
