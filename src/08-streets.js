function placeStreets(){
 seed(718);
 const space=(x,y)=>{
  if(x>790&&x<915&&y>595&&y<707){
   const [a,v]=localXY(x,y,827.5,641.5,hillAxis);
   if(a>=-38&&a<91&&abs(v)<23)return false
  }
  if(x>1148&&x<1224&&y>845&&y<891&&hypot(x-1186,(y-866.5)/.575)<36)return false;
  return layoutMask[(gridIndex(x,y))*4]>20
 };
 function lamp(x,y,h=8.8){
  if(!space(x,y)||abs(x-1750)<49&&abs(y-1192+(x-1750)*.5)<11.6)return;
  let tone=rand()>.42?'#ffbe52':'#ffd480';
  item(x,y-h*.5,16,16,()=>{
   rect(x-.85,y-1,1.7,1.4,'#747667');
   rect(x-.43,y-h,.86,h,'#424c4e');rect(x-.25,y-h,.25,h,'#f1dcae');
   rect(x-1.18,y-h-1.28,2.36,1.5,'#465251');
   rect(x-.83,y-h-1.13,1.66,.97,'#ffeac0');
   if(glow){halo(x,y,10,tone,glow,.51);halo(x,y-h,6.5,tone,glow,1);light(x-.88,y-h-1.25,1.78,1.5,'#fffbba')}
  });
  lampList.push([x,y,h])
 }
 for(let lineName of roads)along(lineName,31.8,(x,y)=>lamp(x,y),7.9,8);
 for(let d of [innerArc,lakeside,...alleys.slice(2,9),walks[5],walks[7],walks[22]])along(d,21.5,(x,y)=>lamp(x,y,6.55),3.68,5);
 for(let [x,y] of [[1180,844],[1147,859],[1149,871],[1207,844],[1218,889],[1132,930],[1263,972],[1325,946],[1560,1010],[1585,1028],[1635,1015],[1678,1159],[1539,1075]])lamp(x,y);
 // 矮灌木、石块与零星地被
 const batches=new Map();
 for(let i=0;i<53000;i++){
  let x=310+rand()*1840,y=120+rand()*1210;
  if(!space(x,y)||layoutMask[(gridIndex(x,y))*4]<65||x>1715&&x<1795&&y>1176&&y<1225)continue;
  let k=floor(x/80)+floor(y/80)*30;
  if(!batches.has(k))batches.set(k,[]);
  batches.get(k).push([x,y,rand()])
 }
 for(let [k,list] of batches)ground(k%30*80+40,floor(k/30)*80+40,48,48,()=>{
  let palette=[['#44794a','#6ca841','#acd452'],['#336b46','#53873a','#90bd41'],['#8f6534','#b9912d','#dcb547'],['#7a908f','#b6c8c5','#fcfff7']][season];
  if(quality<1.06)return;for(let [x,y,r] of list){
   if(r<.22){
    let size=1.3+r*6;
    oval(x+.4,y+1,size*1.32,size*.6,'#37463444');
    oval(x,y,size,size*.77,palette[0]);
    rect(x-size*.81,y-1.84,size*1.43,size*.84,palette[1]);
    rect(x-size*.56,y-2.14,size*.8,.67,palette[2]);
    if(r<.07)for(let j=0;j<7;j++)rect(x+rand()*size*1.6-size*.8,y-1.9+rand()*1.24,.69,.54,season===3?'#fbfbf4':pick(['#ffe3b0','#f47d51','#fbee8d']))
   }else if(quality>1.2){
    rect(x,y,2,.62,'#4f6a4039');rect(x+.21,y-.8,.44,1.24,palette[1]);rect(x+1.13,y-1.4,.46,1.55,palette[2]);
    if(r>.91)rect(x+.88,y-1.51,1,.68,season===3?'#fff':r>.96?'#fff3b6':'#f6b688')
   }
  }
 });
 function bench(x,y,a){
  item(x,y,7,6,()=>local(x,y,a,1,.61,()=>{
   rect(-3.6,-.8,8.7,3,'#24354a51');
   for(let i of [-2.6,2.6])rect(i,-2,.6,4.2,'#514846');
   rect(-3.7,-2.3,7.4,2.7,'#a65831');
   for(let j=0;j<3;j++)rect(-3.7,-j*1.17-1,7.4,.58,'#fbb561')
  }))
 }
 for(let a of [[1133,940,-.65],[1180,914,-.73],[1254,883,-.57],[1291,866,-.55],[1329,853,-.42],[1172,974,.13],[1233,970,0],[1053,941,-.55],[1163,846,-.58],[1209,846,.61],[1145,867,1.47],[1414,1059,-.3],[1530,1051,.2],[1134,903,-.68],[1349,829,.65]])bench(...a);
 // 观景台、步道护栏、路牌与校车站。
 ground(1313,946,22,12,()=>{
  let p=project(1313,946,-.74);
  polygon(polygonAt(p,34,11),'#c2956c','#906d53',.81);
  for(let j=-16;j<=16;j+=1.7)line([p(j,-5),p(j,5)],.6,'#f6cc99');
  line([p(-16,-5,2),p(16,-5,2)],.65,'#65443a');
  for(let j=-16;j<=16;j+=4)line([p(j,-5,2.4),p(j,-5)],.62,'#534133')
 });
 for(let [x,y,r] of [[1116,750,-.02],[1305,794,.45],[1125,1007,.53],[1474,918,-.03],[755,500,.51],[1755,975,-.5],[1415,1129,-.55],[700,506,.57],[880,516,.03],[1030,669,-.68]]){
  item(x,y,12,12,()=>{
   let p=project(x,y,r);for(let a of [-7,7])line([p(a,0),p(a,0,6)],.55,'#4c5e5a');
   polygon(polygonAt(p,17,5.8,6),'#5e9d9b','#f7eecc',.42);
   line([p(-8.2,2.8,5.6),p(8.2,2.8,5.6)],.94,'#26625d');
   rect(x+8,y-6,.63,6,'#57483a');rect(x+7.4,y-7.8,2.3,3.5,'#f9e6b7');rect(x+7.4,y-7.8,2.3,1.3,'#b65333');
   if(glow)halo(x,y-2,5,'#ffba54')
  })
 }
 // 操场高杆灯。
 for(const {p,w,d} of sportsFields){
  for(let a of [-1,1])for(let b of [-1,1]){
   let [X,Y]=p(a*(w-15),b*(d+3));
   item(X,Y-10,12,23,()=>{
    line([[X,Y],[X,Y-20]],.7,'#565a5b');line([[X+.4,Y],[X+.4,Y-20]],.38,'#f7eee0');
    rect(X-3,Y-21,6,2.65,'#4c6068');
    for(let i=0;i<4;i++)rect(X-2.6+i*1.35,Y-20.6,1,1.56,'#d6e2e3');
    if(glow){halo(X,Y-20,10,'#ffeab2');light(X-2.6,Y-20.6,5.2,1.49,'#fffbe1')}
   })
  }
 }
 // 不规则细石岸线和菖蒲
 for(let name of [bigLake,islet,libraryLake,backPond]){
  const points=[];
  along(name,1.35,(x,y,a)=>points.push([x,y,a,rand()]),-.24);
  ground(name===libraryLake?1500:name===backPond?1060:1250,name===libraryLake?1020:name===backPond?804:925,158,85,()=>{
   for(let [x,y,a,k] of points){
    if(name===libraryLake&&x>1560&&y<1023)continue;
    if(k<.55)oval(x,y,.68+k*1.85,.45+k,pick(['#7c7964','#b69b70','#ded4b1','#9f9b84']),a);
    if(k>.87){for(let j=0;j<6;j++)rect(x+rand()*3-1.5,y-1.5+rand(),.48,rand()*1.8+.69,season===3?'#ccded9':pick(['#789848','#528050','#c2c75a']))}
   }
  })
 }
 layoutMask=null
}

