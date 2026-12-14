// 由同一套镜头参数输出的页面画布。全景图分别按两个版本的边界居中。
const {chromium}=require('playwright-core'),fs=require('node:fs')
const pairs=[
 ['mainland','主校区西侧','删去向西伸出的矩形地块，校界沿西苑外侧道路收合。'],
 ['eight','东8楼','四翼围合中央圆厅，连廊中部保留透空的圆形天窗。'],
 ['library','逸夫图书馆','弧形绿玻璃幕墙、入口拱窗与双层环廊相互衔接。'],
 ['gym','东区体育馆','金属屋盖中部低、两端高，下方是分层百叶、拱窗和草坡。'],
 ['teaching','东1至东4教学楼','临湖短立面增加蓝绿玻璃、弧形挑廊和斜支撑。'],
 ['admin','东5行政楼','主楼与低层裙楼之间增加圆弧玻璃转角和入口雨篷。'],
 ['west1','西1教学楼','中央门厅采用蓝色玻璃，浅色外框内保留砖红窗间墙。'],
 ['west','西区图书馆','屋顶留出两处天井，入口一侧配置宽台阶和蓝色雨篷。']
]
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true})
 try{
  const p=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:1780,height:1080}})
  await p.evaluate(rows=>{
   document.documentElement.lang='zh-CN'
   document.head.innerHTML='<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#f7f3e6;color:#163c35;font:22px/1.45 "Microsoft YaHei",sans-serif;padding:60px 67px 44px}h1{margin:0;font-size:50px;letter-spacing:4px}header,.row,aside,footer{display:flex;align-items:baseline;justify-content:space-between}header{padding-bottom:19px;border-bottom:3px solid #395f52}small{font-size:21px;color:#517367}b{color:#b36630;font:600 24px Consolas,monospace;margin-right:17px}h2{margin:0;font-size:28px}section{padding:24px 0 30px;border-bottom:1px solid #b5bcaa}aside{justify-content:flex-start;gap:28px;margin-bottom:13px}.images{display:grid;grid-template-columns:1fr 1fr;gap:22px}article{position:relative}img{display:block;width:100%;border-radius:15px;height:auto}span{position:absolute;left:15px;top:15px;color:#fffced;font-size:19px;padding:5px 16px;background:#334a47eb;border-radius:8px;line-height:1.52}article:last-child span{background:#12594dec}footer{margin-top:26px}</style>'
   document.body.innerHTML='<header><h1>西科校园 · 校界与建筑</h1><small>西南科技大学　/　青义校区</small></header>'+rows.map(([,name,text],i)=>'<section><aside><h2><b>'+String(i+1).padStart(2,'0')+'</b>'+name+'</h2><small>'+text+'</small></aside><div class="images"><article><img><span>调整前</span></article><article><img><span>调整后</span></article></div></section>').join('')+'<footer><small>全校鸟瞰按各版边界居中。建筑近景使用相同机位、倍率与时刻。</small><small>程序绘制　/　微缩示意</small></footer>'
  },pairs)
  for(const [i,[name]] of pairs.entries())for(const [k,stage] of ['before','after'].entries()){
   const src='data:image/png;base64,'+fs.readFileSync('work/architecture12/'+stage+'/'+name+'.png').toString('base64')
   await p.evaluate(async([i,src])=>{const img=document.images[i];img.src=src;await img.decode()},[2*i+k,src])
  }
  await p.evaluate(()=>document.fonts.ready)
  fs.mkdirSync('outputs',{recursive:true})
  const size=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight])
  await p.screenshot({path:'outputs/西科校园-建筑对比.png',fullPage:true})
  const small=await p.evaluate(async()=>{
   document.body.style.width='1780px';document.body.style.zoom='.45'
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   return document.body.getBoundingClientRect().height
  })
  await p.setViewportSize({width:801,height:Math.ceil(small)})
  const preview=await p.screenshot({clip:{x:0,y:0,width:801,height:Math.ceil(small)},type:'jpeg',quality:88})
  fs.writeFileSync('work/architecture12/comparison.jpg',preview)
  console.log('Comparison',size,small)
 }finally{await browser.close()}
})()

