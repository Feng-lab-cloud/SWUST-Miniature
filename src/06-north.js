// 训练场和花坛均为示意。只在场内布置小车与标线。
const practiceRoad='M1213 360 L1192 317 Q1188 311 1196 310 L1246 303 Q1254 302 1257 309 L1274 343 Q1277 350 1269 351 L1213 360Z';
function practiceGround(){
 occupied.push(practiceStrip);
 ground(1231,331,76,56,()=>{
  fill(practiceStrip,season===3?'#bbbeb9':'#929b9d');line(practiceStrip,2.6,'#f3e1c5');
  clip(practiceStrip,()=>{
   fill(practiceStrip,pattern(noiseCanvas,.51));line(practiceRoad,6.9,'#838d8b');dash(practiceRoad,.4,'#faf3c8',[2.4,2]);
   local(1230,330,-.239,1,.57,()=>{
    for(let i=-2;i<3;i++){
     let x=i*10-3;line([[x,-26],[x,-14],[x+5.1,-14],[x+5.1,-26]],.46,'#fff7d1');
     line([[x,26],[x,14],[x+5.1,14],[x+5.1,26]],.46,'#fff7d1')
    }
    for(let y of [-5.5,5.5])line('M-26 '+y+' Q-18 '+(y+8)+' -5 '+y+' Q6 '+(y-8)+' 25 '+y,.53,'#fff2c8');
   })
  })
 });
 for(let i=-2;i<=2;i++){
  let P=project(1230,330,-.239);
  for(let s of [-1,1]){
   let [x,y]=P(i*10+3.6,s*14.8);
   item(x,y,3,5,()=>{oval(x+.3,y,.92,.49,'#424d5277');polygon([[x-.74,y],[x,y-2.43],[x+.7,y]],'#e66c3e');rect(x-.44,y-1.1,.88,.42,'#ffedd1')});
  }
 }
 for(let [x,y] of [[1069,325],[1073,333],[1089,326],[1092,334],[1111,329],[1130,327]]){
  let wide=x>1100?9.3:6.75;
  let a=new Path2D();a.ellipse(x,y,wide,wide*.58,0,0,TAU);occupied.push(a);
  ground(x,y,12,8,()=>{
   oval(x,y,wide+1.1,(wide+1.1)*.58,'#e2d1b6');oval(x,y,wide,wide*.58,'#738544');
   oval(x-.34,y-.36,wide-.88,(wide-.88)*.58,season===3?'#e0e7dd':'#81a443');
   for(let k=0;k<29;k++){
    let f=k*2.4,r=wide*(.12+.58*sqrt(k/29)),dx=r*cos(f),dy=r*sin(f)*.58;
    oval(x+dx,y+dy,.8,.57,season===3?'#f7fcfd':pick(['#ffea87','#ffad71','#d75245','#f4836c']))
   }
  })
 }
 block(1237,372,28,9,1,-.2,2,'tile');
 block(1518,306,27,12,2,.55,6,'shed');
 block(1544,358,17,11,1,.42,6,'shed');
 for(let k=0;k<11;k++)tree(1075+7.8*k,302-k*.67,3.1,5);
 for(let d of ['M858 225 Q980 244 1105 229','M1114 229 Q1170 236 1220 212 L1357 183','M1320 279 Q1376 256 1407 286 Q1421 304 1379 337','M864 265 Q972 278 1088 276 L1228 267']){
  along(d,6.8,(x,y,r,j)=>tree(x,y,3.5+hash(j*82)*2.5,j%4<.7?5:2))
 }
}
function trainingCars(t,{h,n}){
 if(h<7||h>19||!visible(1230,331,88,60))return;
 let d=curve(practiceRoad);
 for(let i=0;i<4;i++){
  let [x,y,a]=d.at(mod(t*6.2+d.len*i/4,d.len));
  if(!blocked(x,y))vehicle(x,y,a,{color:i%2?'#f6d375':'#f9f4dc'},n)
 }
}
