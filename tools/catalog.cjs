// 从页面同一份地点资料生成便于核对的 UTF-8 表。仅使用本项目的本地声明。
const fs=require('node:fs'),assert=require('node:assert/strict'),root=fs.existsSync('src/11-controls.js')?'src/':'work/src/'
const read=name=>fs.readFileSync(root+name+'.js','utf8')
function block(name,start,end){
 const source=read(name),a=source.indexOf(start),b=source.indexOf(end,a)
 assert(a>=0&&b>a,'找不到视角数据 '+name+' '+start)
 return source.slice(a,b)
}
// 直接复用页面中的编号、观察方向、时段及编解码，避免维护第二份对应表。
const {sites,placeNotes,tourTotal,stairSite,annexSites,timesOfDay,studies,roomAngles,encodeStudy,parseStudy}=new Function([
 read('06-districts'),read('11-catalog'),block('11-controls','const sites=','function siteInfo('),
 block('11-moments','const timesOfDay=','function phaseMinutes('),
 block('12-study','const studies=','function studyProjection('),
 block('12-study','const roomAngles=',',angleNames=')+';',
 'const season=0;',block('13-share','const stepPages=','let pendingScene='),
 'return {sites,placeNotes,tourTotal,stairSite,annexSites,timesOfDay,studies,roomAngles,encodeStudy,parseStudy}'
].join('\n'))()
assert.equal(sites.length,new Set(sites.map(([n])=>n)).size)
assert.equal(Object.keys(placeNotes).length,sites.length)
const table=[['导览编号','地点','类别','食堂旧称','相对位置与建筑特征（微缩示意）','默认漫游落点','地图视角码（按 B 在「我的视角」中粘贴）']]
for(const [i,[name,x,y,z]] of sites.entries()){
 const [kind,note]=placeNotes[name]
 const dining=kind==='食堂'?note.match(/原(学生[一二三四五六七八九十]+食堂)/)?.[1]:''
 assert(kind!=='食堂'||dining)
 const view='#'+[x,y,z].join(',')+'&t=16&s=0&w=0&d=1&l=0&o=0'
 const spot=name.endsWith('附楼')?'临湖侧门前铺装':name==='台阶路口'?'林间台阶下方':name==='东门叠水台阶'?'东门一侧的坡脚':name==='东八舞池'?'下沉舞池中央':name==='四海湖心岛'?'四海湖观景台':name==='九洲湖'?'湖边步道':name.includes('游泳池')?'池畔':name==='东苑宿舍区'?'楼间道路':['食堂','宿舍','行政','学校','教学','实训','实验','图书馆','商店','校内服务','西区','东区','教学区','住宿','住宅'].includes(kind)?'楼外':'场地附近'
 table.push([i+1,name,kind,dining,note.replace(/^原学生[一二三四五六七八九十]+食堂，/,''),spot,view])
}
const safeCell=a=>'"'+String(a).replace(/"/g,'""')+'"'
const closeups=[['近看序号','导览编号','地点','正面朝向或特征',...timesOfDay.map(([name])=>name)]]
const unique=new Set()
for(const [k,[id,,,feature]] of studies.entries()){
 const codes=timesOfDay.map((_,h)=>{
  const code=encodeStudy({k,h,angle:0,slope:roomAngles[0][1],zoom:1})
  const v=parseStudy(code)
  assert(v&&v.id===id&&v.h===h&&v.s===0&&!unique.has(code),'近看码不匹配 '+code)
  unique.add(code)
  return code
 })
 closeups.push([k+1,id+1,sites[id][0],feature,...codes])
}
function exportRows(name,rows){
 const csv='\ufeff'+rows.map(row=>row.map(safeCell).join(',')).join('\r\n')+'\r\n'
 if(process.argv.includes('--check')){
  assert(fs.readFileSync(name,'utf8')===csv,name+' 已过期，请执行 npm run catalog 后核对导出表')
 }else{
  fs.mkdirSync('outputs',{recursive:true})
  fs.writeFileSync('outputs/'+name,csv)
 }
}
exportRows('西科校园-地点索引.csv',table)
exportRows('西科校园-近看视角.csv',closeups)
console.log(studies.length,'处近看',timesOfDay.length,'个时段',unique.size,'个有效视角码')
console.log(sites.length,'地点',tourTotal,'个巡游地标',table.filter(a=>a[2]==='宿舍'&&/\d/.test(a[1])).length,'栋分楼号宿舍',sites.filter((_,i)=>stairSite(i)).length,'处台阶',annexSites.length,'座附楼',table.filter(a=>a[2]==='食堂').length,'个食堂旧称')
