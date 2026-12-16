// 入口细部沿用主图的校名石轮廓、拱窗和柱距。字样生成在本机图集的空白列。
const orbitSigns=[
 {label:'西南科技大学',u:439,v:5,w:265,h:47,weight:42,font:'"KaiTi","STKaiti","Microsoft YaHei"',ink:'#ad2922'},
 {label:'西南科技大学图书馆',u:490,v:5,w:208,h:20,weight:19,font:'"Microsoft YaHei"',ink:'#664425'},
 {label:'图 书 馆',u:487,v:238,w:135,h:22,weight:22,font:'"KaiTi","STKaiti","Microsoft YaHei"',ink:'#ac2920'},
 {label:'五 洲 苑',u:438,v:277,w:100,h:25,weight:23,font:'"Microsoft YaHei"',ink:'#b53823'},
 {label:'西南科技大学医院',u:467,v:274,w:108,h:17,weight:13,font:'"Microsoft YaHei"',ink:'#b12624',vertical:true}
];
function orbitLettering(ctx){
 for(const {label,u,v,w,h,weight,font,ink,vertical} of orbitSigns){
  if(vertical){
   ctx.save();ctx.font='bold '+weight+'px '+font+',sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;
   [...label].forEach((ch,i)=>ctx.fillText(ch,u+h*.5,v+(i+.5)*w/label.length,h-1));
   ctx.restore();continue
  }
  ctx.save();ctx.translate(u+h*.5,v+w*.5);ctx.rotate(PI*.5);
  ctx.font='bold '+weight+'px '+font+',sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=ink;ctx.fillText(label,0,0,w-5);ctx.restore()
 }
}
function stoneText(mesh,p,y,width,low,high,index){
 const {u,v,w,h,vertical}=orbitSigns[index];
 const a=p(-width*.5,y),b=p(width*.5,y);
 for(const i of [0,1,2,0,2,3]){
  const s=i===1||i===2?1:0,t=i>=2?1:0;
  const sx=vertical?s:t,sy=vertical?1-t:s;
  mesh.send(s?b:a,t?high:low,[0,0,1],[1,1,1],(u+.5+(h-1)*sx)/512,(v+.5+(w-1)*sy)/512,17,index)
 }
}
function orbitGateStone(mesh,p){
 const {tile,gable}=mesh;
 tile(p,0,0,43.7,6.13,0,1.36,'#817359','#ad9a78');
 tile(p,0,0,39.52,3.56,1.35,7.53,'#cfbc92','#dfcda5');
 const point=([u,h],v=2)=>[...p(u,v),h];
 const corners=gateProfile.map(v=>point(v));
 const rear=gateProfile.map(v=>point(v,-2.14));
 const plan=cleanFoot(gateProfile),tris=roofTriangles(plan);
 for(let j=0;j<tris.length;j+=3){
  const l=tris.slice(j,j+3).map(k=>plan[k]);
  const norm=[.6556,.7551,0],ink=orbitRGB('#f8e6bd');
  for(const v of l)mesh.send(p(v[0],2),v[1],norm,ink,0,0,19,0);
  gable(l.map(v=>point(v,-2.14)).reverse(),'#c5b48c')
 }
 for(let i=0;i<corners.length;i++){
  const k=(i+1)%corners.length;
  gable([corners[i],corners[k],rear[k],rear[i]],i%2?'#d8c69d':'#e8d9b1')
 }
 for(let j of [3,7,12,14,17]){
  const [u,h]=gateProfile[j];
  gable([[u,h],[u+.96,h-.92],[u+.23,h-1.55],[u-1.15,h-.84]].map(v=>point(v,2.02)),'#d4be98')
 }
 stoneText(mesh,p,2.08,37.25,2.77,8.68,0);
 for(let i=0;i<40;i++){
  tile(p,(i-19.5)*1.08,3.78,1.1,1.23,0,1.02+hash(i)*.42,'#6e813e',i%3?'#7f9c4e':i%2?'#ffbd46':'#dc6242',0,1,0,true)
 }
}
function orbitLibraryPorch(mesh,p){
 const {tile,circle,gable}=mesh;
 const ivory='#f4e5c6',stone='#bca37b',st=4.67;
 tile(p,0,32.34,15.62,2.2,st,11.14,'#78aaa2','#96a9ad',2,1);
 for(const s of [-1,1]){
  for(let v of [31.81,34.18])circle(...p(s*6.69,v),.84,st,12.25,ivory,ivory,0,1,8);
  circle(...p(s*8.11,31.48),.74,.19,15.27,ivory,ivory,0,1,8)
 }
 tile(p,0,33.81,15.66,2.58,11.1,12.84,ivory,stone);
 stoneText(mesh,p,35.14,14.69,11.32,12.69,1);
 const pt=(a,r=1,d=0)=>[...p(7.58*r*cos(a),34.84-d),12.64+7.5*r*sin(a)];
 for(let i=0;i<36;i++){
  const a=PI*i/36,b=PI*(i+1)/36;
  gable([pt(a),pt(b),pt(b,1,7.28),pt(a,1,7.28)],color('#9c7954','#e7bf97',sin(a)*.93));
  gable([pt(a,0),pt(b),pt(a)],color('#438681','#c4dbd1',.42+.22*sin(i*.39)));
  if(i%3===0)gable([pt(a,0,-.07),pt(a,1,-.07),pt(a+.022,1,-.07)],'#345d65');
  for(const r of [.296,.553,.759,.96,1.015]){
   gable([pt(a,r,-.1),pt(b,r,-.1),pt(b,r-.024,-.1),pt(a,r-.024,-.1)],r>1?ivory:'#3e6469')
  }
 }
}
