// 旋转帧的静态顶点缓冲。转镜头只改相机矩阵，换季才重建底图与树冠。
function orbitGL(){
 const canvas=makeCanvas(8,8),gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false,premultipliedAlpha:false});
 if(!gl)return null;
 const check=(type,source)=>{
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  return s
 };
 const program=gl.createProgram();
 for(const [t,src] of [[gl.VERTEX_SHADER,mapVertex],[gl.FRAGMENT_SHADER,mapPixel]]){
  const s=check(t,src);gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const uniforms={};
 for(let name of ['camera','turn','clip','sun','pass','clock','air','seasonSnow','base','atlas','depthMap','waterMap','reflection','walker','radius','lens3','inverseView','landConfig','nearGrove','followRay'])uniforms[name]=gl.getUniformLocation(program,name);
 const tex=(unit,name,smooth)=>{
  gl.activeTexture(gl.TEXTURE0+unit);
  const obj=gl.createTexture(),t=gl.TEXTURE_2D;
  gl.bindTexture(t,obj);gl.uniform1i(uniforms[name],unit);
  gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,smooth?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);
  gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,smooth?gl.LINEAR:gl.NEAREST);
  return obj
 };
 const ground=tex(0,'base',true),atlas=tex(1,'atlas',true),depth=tex(2,'depthMap',false);
 const fb=gl.createFramebuffer(),q=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),2048);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,q,q,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('光照贴图未就绪');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 // 镜像只绘制静态建筑和树。水面涟漪另算，镜头不动时可重复利用倒影视图。
 const coast=tex(3,'waterMap',false);
 const wetMask=new Uint8Array(W*H);
 for(let i=0;i<wetMask.length;i++)wetMask[i]=waterMask[4*i+3];
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,wetMask);
 const mirror=tex(4,'reflection',false);
 const refl=gl.createFramebuffer(),zBuffer=gl.createRenderbuffer(),rw=640,rh=512;
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,refl);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,zBuffer);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,zBuffer);
 const hasMirror=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
 let reflectionKey='';
 const chunk=()=>{
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  let idx=0,offset=0;
  for(let size of [3,3,3,2,2]){
   gl.enableVertexAttribArray(idx);
   gl.vertexAttribPointer(idx,size,gl.FLOAT,false,orbitStride*4,offset*4);idx++;offset+=size
  }
  let n=0,indices=null;
  return {load(data,dynamic=false,idx=null){
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,data,dynamic?gl.STREAM_DRAW:gl.STATIC_DRAW);
   n=data.length/orbitStride;
   if(idx){
    indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);n=idx.length
   }
  },draw(){if(n){gl.bindVertexArray(vao);if(indices)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,0);else gl.drawArrays(gl.TRIANGLES,0,n)}}}
 };
 const fixed=chunk(),forest=chunk(),field=chunk(),people=chunk(),poles=chunk(),glows=chunk(),feet=chunk(),sky=chunk();
 const dome=orbitMesh();
 for(const v of [[-1,-1],[3,-1],[-1,3]])dome.send(v,0,[0,0,1],[1,1,1],0,0,23,0);
 sky.load(new Float32Array(dome.data));
 const plane=orbitMesh();
 orbitRim(plane);
 for(let [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])plane.send([leftEdge+W*u,H*v],-6.8,[0,0,1],[1,1,1],u,v,18,0);
 for(let [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])plane.send([leftEdge+W*u,H*v],0,[0,0,1],[1,1,1],u,v,7,0);
 field.load(new Float32Array(plane.data));
 let sunKey='',built=null,unit=1,hills=null;
 const bank=chunk(),grove=chunk();
 let groveKey='';
 function upload(surface,model){
  if(built!==relief.on){
   fixed.load(relief.on?raisedCampus(model).data:model.data);built=relief.on;
   if(relief.on&&!hills){
    const geo=buildHills();
    hills=chunk();hills.load(geo.points,false,geo.idx);bank.load(geo.rim)
   }
  }
  const lights=campusLights(surface);
  poles.load(layOnGround(lights.poles));glows.load(layOnGround(lights.glows));
  const forestMesh=orbitMesh();
  for(let i=0;i<surface.trees.length;i+=6){
   const s=surface.trees,x=s[i],y=s[i+1],h=s[i+3],w=s[i+2],a=48*s[i+5]+4,b=64*s[i+4]+3;
   orbitSprite(forestMesh,x,y,landZ(x,y)+max(0,surfaceHeight(x,y)),w,h,a,b,40,58)
  }
  forest.load(new Float32Array(forestMesh.data));
  const t=gl.TEXTURE_2D;
  for(const [i,dst,img] of [[0,ground,surface.base],[1,atlas,surface.atlas]]){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(t,dst);
   gl.texImage2D(t,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   gl.generateMipmap(t)
  }
  sunKey='';reflectionKey='';unit=1;groveKey=''
 }
 function draw(p,L,live,quick){
  const u=uniforms;
  if(gl.isContextLost())throw Error('立体显示已中断');
  const factor=quick?min(unit,Math.sqrt(980000/(view.width*view.height))):1;
  const w=max(1,round(view.width*factor)),h=max(1,round(view.height*factor));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const detail=p.look&&(p.eye||p.range<156);
  if(detail){
   const r=freeCam.mode===2?98:122;
   const x=round(p.tx/42)*42,y=round(p.ty/24)*24,id=x+'/'+y+'/'+r;
   if(groveKey!==id){grove.load(closeGrove(orbit.land,x,y,r),true);groveKey=id}
   gl.uniform3f(u.nearGrove,x,y,r)
  }else gl.uniform3f(u.nearGrove,0,0,0);
  gl.uniform4f(u.landConfig,Number(relief.on),Number(relief.lines),relief.unit,relief.base);
  gl.uniform3f(u.lens3,p.look?2*p.focal/view.width:0,p.look?2*p.focal/view.height:0,p.look?(p.eye?48:max(p.range,62)):0);
  gl.uniform2f(u.inverseView,1/w,1/h);
  gl.uniform4f(u.camera,p.cx,p.cy,p.z,p.bias);
  const followTrees=detail&&roam.active&&!p.eye;
  if(followTrees){
   gl.uniform3f(u.followRay,roam.x-p.cx,(roam.y-p.cy)/AXIS_Y,(floorZ(roam.x,roam.y)+1.5-p.z)/AXIS_Z)
  }else gl.uniform3f(u.followRay,0,0,0);
  gl.uniform4f(u.turn,p.a,p.b,p.s,p.c);
  gl.uniform2f(u.clip,scale*2/view.width,-scale*2/view.height);
  gl.uniform4f(u.sun,L.dx,L.dy,L.ux,L.uy);
  gl.uniform4f(u.clock,L.n,L.sun,L.gold,L.haze);
  gl.uniform4f(u.air,simTime,L.dusk,0,0);gl.uniform1f(u.seasonSnow,season===3?1:0);
  const fresh=[season,round(minutes/(seekingLight?16:3)),weather].join(':');
  if(L.sun>.05&&fresh!==sunKey){
   sunKey=fresh;
   gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,q,q);
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1i(u.pass,1);
   fixed.draw();forest.draw();poles.draw();
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.bindTexture(gl.TEXTURE_2D,depth)
  }
  const reflect=hasMirror&&scale>.8&&!cam.overall&&(!quick||unit>.72)&&
   (visible(1215,916,212,78)||visible(1495,1018,115,78)||visible(1113,783,161,40));
  if(reflect){
   const key=[fresh,p.cx,p.cy,p.z,p.a,p.b,p.s,w,h,scale,p.look,p.focal,p.bias].join('/');
   if(reflectionKey!==key){
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,refl);gl.viewport(0,0,rw,rh);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(u.pass,2);fixed.draw();forest.draw();poles.draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,mirror);reflectionKey=key
   }
  }
  gl.uniform4f(u.air,simTime,L.dusk,reflect?p.c:0,weather===1?1:0);
  if(roam.active&&!cam.overall&&!p.eye){
   const dpr=view.width/view.clientWidth;
   const height=playerPixelSize(dpr)*30,foot=surfaceHeight(roam.x,roam.y);
   const [x,y]=p.project(roam.x,roam.y,foot);
   const d=p.depth(roam.x,roam.y,foot);
   gl.uniform4f(u.walker,x/view.width,1-(y-height*.46)/view.height,p.look?1.00006-.25/max(.25,d):.5-d/8000,1);
   gl.uniform2f(u.radius,view.width/max(height*.94,dpr*13),view.height/max(height*1.28,dpr*19))
  }else gl.uniform4f(u.walker,0,0,0,0);
  const n=L.n;
  gl.viewport(0,0,w,h);
  gl.clearColor(.945-.805*n,.885-.706*n,.75-.53*n,1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1i(u.pass,0);
  if(relief.on){hills.draw();bank.draw()}else field.draw();
  fixed.draw();forest.draw();poles.draw();
  if(detail&&!followTrees)grove.draw();
  if(live?.data?.length){
   people.load(layOnGround(new Float32Array(live.data)),true);people.draw()
  }
  if(p.look)sky.draw();
  if(followTrees){
   // 先画完远处的楼、行人与天空，再叠加近景树木，避免淡出时挡住身后的物体。
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   grove.draw();gl.disable(gl.BLEND)
  }
  if(L.n>.005||L.dusk>.015||live?.shadow?.length){
   gl.depthMask(false);gl.enable(gl.BLEND);
   if(live?.shadow?.length){
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    feet.load(layOnGround(new Float32Array(live.shadow)),true);feet.draw()
   }
   if(L.n>.005||L.dusk>.015){
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);glows.draw()
   }
   gl.disable(gl.BLEND);gl.depthMask(true)
  }
  c.imageSmoothingEnabled=true;c.drawImage(canvas,0,0,view.width,view.height);
  return factor
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();orbit.software=true;orbit.imageKey='';dirty=true});
 canvas.addEventListener('webglcontextrestored',()=>{orbit.gpu=null;orbit.software=false;orbit.ready=false;orbit.imageKey='';dirty=true});
 return {draw,upload,gl,canvas,setDensity:f=>{unit=f}}
}
function orbitSprite(m,x,y,z,w,h,u,v,du,dv,flip=false,kind=8){
 for(const i of [0,1,2,0,2,3]){
  const a=i===1||i===2?1:0,b=i>=2?1:0;
  m.send([x,y],z,[(a-.5)*w,h*b,.15],[1,1,1],(u+.45+(du-.9)*(flip?1-a:a))/512,(v+.45+(dv-.9)*(1-b))/512,kind,0)
 }
}
// 校园沙盘侧壁沿图纸边界挤出，独立于校内的地形与导航网格。
function orbitRim(m){
 const ring=curve(campus),n=ceil(ring.len/2.34);
 for(let i=0;i<n;i++){
  const a=ring.at(ring.len*i/n),b=ring.at(ring.len*(i+1)/n);
  m.face(a,b,-.91,.033,'#dfd4a6');
  m.face(a,b,-4.73,-.91,'#b99263');
  m.face(a,b,-5.87,-4.73,'#745e41')
 }
}
