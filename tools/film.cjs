const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),fs=require('fs'),cp=require('child_process'),{once}=require('events')
const preview=process.argv.includes('preview'),fps=30,size=preview?1040:1920;
// 片段按地点与日照推进。过场重叠 12 帧。
let shots=[
 [0,0,1186,848,1170,845,540,446,427,548,2,180,'东八舞池'],
 [0,0,1215,919,1260,911,256,237,592,616,10,150,'湖心小岛'],
 [1,0,817,553,862,562,287,306,662,692,18,150,'西区运动场'],
 [2,0,1701,1157,1689,1150,266,326,935,1027,27,150,'东门'],
 [2,1,1170,848,1180,844,320,296,1048,1114,36,150,'暮雨'],
 [3,2,1201,863,1197,879,489,526,948,1040,45,150,'初雪'],
 [0,0,1535,994,1551,989,375,337,1090,1252,55,186,'逸夫图书馆'],
 [0,0,1181,856,1185,855,374,576,1255,1270,66,198,'校园灯火']
];
const total=shots.reduce((a,s)=>a+s[11],0)-(shots.length-1)*12;
console.log('total',total,total/fps)
;(async()=>{
 const browser=await chromium.launch({executablePath:require('../tools/browser.cjs'),headless:true,args:['--disable-background-timer-throttling']})
 try{
  let page=await browser.newPage({viewport:{width:size,height:size*9/16},deviceScaleFactor:1})
  page.on('pageerror',e=>console.error('ERROR',e))
  const html=fs.readFileSync('history/v3/campus.html','utf8').replace('\nstart();','\n')
  await page.setContent(html);
  await page.evaluate(()=>{
    view.width=innerWidth;view.height=innerHeight;
    prepareWorld();seed(662);initLife();clearUi(true);
    window.makeShot=shot=>{
     let [s,w,x1,y1,x2,y2,a,b]=shot;
     season=s;weather=w;textures();spriteBank.clear();
     let width=Math.max(a,b)+Math.abs(x2-x1)+46,height=Math.max(a,b)*9/16+Math.abs(y2-y1)+60;
     let region={x:floor((x1+x2-width)/2),y:floor((y1+y2-height)/2),w:ceil(width),h:ceil(height)};
     if(activeLayer)release(activeLayer);
     let q=view.width/Math.min(a,b);
     activeLayer=bake(region,q,false);
    };
    window.filmFrame=(shot,t)=>{
     let [s,w,x1,y1,x2,y2,a,b,m1,m2,offset,duration,place]=shot;
     let u=t/(duration-1),r=u*u*(3-2*u),k=.22*u+.78*r;
     let x=lerp(x1,x2,k),y=lerp(y1,y2,k);
     worldWidth=lerp(a,b,k);scale=view.width/worldWidth;worldHeight=view.height/scale;worldLeft=x-worldWidth*.5;worldTop=y-worldHeight*.5;
     quality=scale;box={x:worldLeft,y:worldTop,w:worldWidth,h:worldHeight};
     let T=offset+t/30;
     minutes=lerp(m1,m2,r);
     let L=lighting();
     c=screenCtx;c.setTransform(scale,0,0,scale,-worldLeft*scale,-worldTop*scale);
     c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
     const layer=activeLayer,base=layer.base,night=layer.night,at=layer.area;
     c.drawImage(base,at.x,at.y,base.width/layer.q,base.height/layer.q);
     drawLife(T,L);drawGames(T,L);drawBirds(T,L);
     const tint=(color,alpha)=>{if(alpha<.003)return;c.globalAlpha=alpha;rect(worldLeft,worldTop,worldWidth,worldHeight,color);c.globalAlpha=1};
     tint(L.h<12?'#ff9763':'#ff873d',L.gold*.28);tint('#233e61',w===1?.135:w===2?.045:0);tint('#101f48',L.n*.73);
     if(L.gold>.03){c.globalAlpha=L.gold*.25;halo(worldLeft+worldWidth*(L.h<12?.13:.83),worldTop,worldWidth*.81,'#ffdd89',c,.75);c.globalAlpha=1}
     if(L.n>.02){c.globalAlpha=clamp(L.n*1.32);c.drawImage(night,at.x,at.y,night.width/layer.lq,night.height/layer.lq);c.globalAlpha=1}
     drawAfterDark(T,L);c.resetTransform();paintWeather(T,L);
     let f=view.width/1920;
     c.save();c.scale(f,f);
     let vignette=c.createRadialGradient(960,530,380,960,530,1160);
     vignette.addColorStop(0,'#141f4000');vignette.addColorStop(1,'#121a3734');rect(0,0,1920,1080,vignette);
     let intro=place==='东八舞池',last=place==='校园灯火';
     let opacity=clamp((t-4)/19)*clamp((duration-11-t)/26);
     if(opacity>.01){
      c.globalAlpha=opacity;
      let h=100,ox=68,oy=920;
      const big=intro?'微缩西科大':place,small=intro?'SWUST   /   青义校区':S0[s]+'  ·  '+[floor(minutes/60),floor(minutes%60)].map(n=>('0'+n).slice(-2)).join(':');
      c.font='bold 38px Microsoft YaHei, sans-serif';
      let len=max(c.measureText(big).width,intro?204:132)+60;
      c.fillStyle='#173d35ea';c.beginPath();c.roundRect(ox,oy,len,h,13);c.fill();
      rect(ox+19,oy+21,5,58,'#ffc464');c.fillStyle='#fff7df';c.fillText(big,ox+35,oy+49);
      c.fillStyle='#ffdb8d';c.font='bold 19px Consolas, Microsoft YaHei';c.fillText(small,ox+36,oy+78)
     }
     if(last&&t>duration-32){c.globalAlpha=clamp((t-duration+32)/31);rect(0,0,1920,1080,'#122832')}
     c.restore();
     return view.toDataURL('image/jpeg',.962).split(',')[1]
    }
  })
  let proc,finished;
  if(!preview){
   proc=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-an','-vf','scale=out_color_matrix=bt709:in_range=full:out_range=limited,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-preset','fast','-threads','4','-crf','16','work/frames.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']})
   finished=once(proc,'close');proc.stdin.on('error',console.error)
  }
  for(let i=0;i<shots.length;i++){
   const shot=shots[i],duration=shot[11],time=Date.now();
   await page.evaluate(s=>makeShot(s),shot)
   for(let t of preview?[Math.floor(duration*.55)]:Array.from({length:duration},(_,k)=>k)){
    let data=await page.evaluate(({shot,t})=>filmFrame(shot,t),{shot,t})
    const jpg=Buffer.from(data,'base64')
    if(preview)fs.writeFileSync('work/tests/clip'+i+'.jpg',jpg)
    else if(!proc.stdin.write(jpg))await once(proc.stdin,'drain')
   }
   console.log(i,shot[12],(Date.now()-time)/1000)
  }
  if(proc){proc.stdin.end();const r=await finished;if(r[0])throw Error('encoder failed '+r[0]);fs.writeFileSync('work/segments.json',JSON.stringify(shots.map(s=>s[11])))}
 }finally{await browser.close()}
})()

