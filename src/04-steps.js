// 台阶的局部坐标统一从上平台向下。地图、近看与角色共用梯段和标高。
// 每一项依次为顶端、底端、上标高、下标高、踏步数，标高按画面比例估计。
const gateRise=9.72;
const eastFlights=[[13,27.06,gateRise,6.48,9],[30.8,45.44,6.48,3.24,9],[49.06,64,3.24,0,9]];
const innerFlights=[[13,26,gateRise,6.48,9],[29.24,42.35,6.48,3.24,9],[45.61,59,3.24,0,9]];
const libFlights=[[34.4,38.06,4.67,2.5146,6],[38.94,43.24,2.5146,0,7]];
const westFlights=[[23.01,34.71,3.69,1.75,11],[37.35,50.1,1.75,0,10]];
const labFlights=[[13,15.98,1.06,0,5]];
const gymFlights=[[55.95,62.82,5.5,2.93333,7],[64.22,72,2.93333,0,8]];
const stoneSteps={
 rose:['#d4ad92','#ab7e6d','#875f54','#5c504c','#ffe7cb'],
 ochre:['#d6c8b3','#aea08d','#887e71','#49464a','#fff2d9'],
 coal:['#9e887c','#846e64','#554743','#372f34','#e6cdb3'],
 moss:['#97837a','#756258','#4e4440','#2f3030','#d5b69e'],
 frost:['#f6f7ed','#dde4e3','#98a7ad','#75828a','#fffef8']
};
function stepPalette(tone){return stoneSteps[season===3?'frost':tone]}
function stepZ(flights,d){
 for(const [a,b,hi,lo,n] of flights){
  if(d<=a)return hi;
  if(d<b){
   // 在跨越踏鼻的一小段做接触过渡，低速行走时鞋底仍能在每一级停稳。
   const q=(d-a)*n/(b-a),k=floor(q),s=clamp((q-k-.58)/.42);
   return lerp(hi,lo,(k+s*s*(3-2*s))/n)
  }
 }
 return flights[flights.length-1][3]
}
function stepFace(p,d1,d2,l,r,z,tone='ochre',seed=1,landing=false){
 const [light,muted,,dark,rim]=stepPalette(tone);
 const q=[p(d1,l,z),p(d1,r,z),p(d2,r,z),p(d2,l,z)];
 polygon(q,color(light,muted,landing?.32:.12+.29*hash(seed*971+117)));
 if(quality>1.38){
  const n=max(1,round((r-l)/3.41)),span=(r-l)/n;
  for(let i=1;i<n;i++){
   const k=l+span*i;
   line([p(d1,k,z+.009),p(d2,k,z+.009)],.073,dark+'76')
  }
  if(landing){
   for(let a=d1+1.26;a<d2-.25;a+=1.26)line([p(a,l,z),p(a,r,z)],.08,dark+'55')
  }else{
   line([p(d1+.03,l,z),p(d1+.03,r,z)],.175,dark+'52');
   if(quality>2.15)line([p(d2-.22,l,z),p(d2-.22,r,z)],.069,dark+'50')
  }
 }
 line([p(d2,l,z),p(d2,r,z)],quality>1?.108:.16,rim+'df')
}
// 同一跑梯的踏面和踢面分别投影。背向观察者的踢面会被上一级挡住。
function stoneFlight(p,flights,l,r,tone='ochre',sideWalls=true){
 const [light,muted,stone,dark,rim]=stepPalette(tone);
 const facing=p(1,0)[1]>=p(0,0)[1],outward=p(0,1)[1]>=p(0,0)[1];
 const edge=outward?r:l;
 let run=[],last=flights[0][0];
 for(const [a,b,hi,lo,n] of flights){
  if(a>last+.001)run.push([last,a,hi,hi,true]);
  for(let k=0;k<n;k++)run.push([lerp(a,b,k/n),lerp(a,b,(k+1)/n),lerp(hi,lo,k/n),lerp(hi,lo,(k+1)/n),false]);
  last=b
 }
 if(sideWalls){
  const contour=[];
  for(const [a,b,z,h] of run)contour.push(p(a,edge,z),p(b,edge,z),p(b,edge,h));
  const start=run[0][0],end=run[run.length-1][1];
  polygon([...contour,p(end,edge),p(start,edge)],color(stone,dark,.235));
  line([p(start,edge),p(end,edge)],.58,'#37364455')
 }
 const indices=run.map((_,i)=>i);if(!facing)indices.reverse();
 for(let k of indices){
  const [a,b,z,h,isRest]=run[k];
  stepFace(p,a,b,l,r,z,tone,k+3,isRest);
  if(!isRest&&facing){
   const t=[p(b,l,h),p(b,r,h),p(b,r,z),p(b,l,z)];
   polygon(t,color(stone,dark,.24+.21*hash(k*195+332)));
   if(quality>1.45){
    line([t[0],t[1]],min(.18,(z-h)*.47),dark+'b8');
    for(let j=l+4.18;j<r;j+=4.18)line([p(b,j,z),p(b,j,h)],.085,dark+'84')
   }
   line([t[2],t[3]],.093,rim+'eb')
  }
 }
}
function stoneCurb(p,flights,v,w,tone='ochre',lift=.29){
 const [light,muted,wallColor,dark,rim]=stepPalette(tone),l=v-w/2,r=v+w/2;
 const side=p(0,1)[1]>=p(0,0)[1]?r:l;
 let end=flights[0][0];
 const part=(a,b,hi,lo)=>{
  const c=hi+lift,d=lo+lift;
  polygon([p(a,side,c),p(b,side,d),p(b,side,lo-.13),p(a,side,hi-.13)],wallColor);
  polygon([p(a,l,c),p(a,r,c),p(b,r,d),p(b,l,d)],muted);
  line([p(a,side,c),p(b,side,d)],.205,rim);
  line([p(a,side,c-.23),p(b,side,d-.23)],.174,dark+'98')
 };
 for(const [a,b,hi,lo] of flights){
  if(a>end)part(end,a,hi,hi);
  part(a,b,hi,lo);end=b
 }
 wall(p(end,l),p(end,r),lift,wallColor)
}
function stairMetal(p,flights,v,h=1.54,bottom=.11){
 const stroke=(a,b,t)=>{
  line([a,b],t,'#48565f');
  line([rise(a,t*.23),rise(b,t*.23)],t*.53,'#f0f1db')
 };
 let prev;
 for(const [a,b,hi,lo,n] of flights){
  const start=p(a,v,hi+h+bottom),end=p(b,v,lo+h+bottom);
  if(prev)stroke(prev,start,.266);
  const m=ceil(n/3.5);
  for(let j=0;j<=m;j++){
   const d=lerp(a,b,j/m),z=lerp(hi,lo,j/m);
   const base=p(d,v,z+bottom-.05);
   line([base,p(d+.91,v+.42,z+bottom)],.24,'#3e444860');
   stroke(base,p(d,v,z+h+bottom),.223);
   line([base,rise(base,.21)],.35,'#65615a')
  }
  stroke(rise(start,-h*.56),rise(end,-h*.56),.152);
  stroke(start,end,.264);
  prev=end
 }
}

