// 离线 WebGL2。顶点按观察方位、俯角和高度重新投影。日照深度图以校区平面为基准。
const mapVertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 ink;
layout(location=3) in vec2 coord;
layout(location=4) in vec2 style;
uniform vec4 camera;
uniform vec4 turn;
uniform vec2 clip;
uniform vec3 followRay;
uniform vec4 landConfig;
uniform vec3 lens3;
uniform vec4 sun;
uniform highp int pass;
out vec3 shade;
out vec3 loc;
out vec2 uv;
out vec2 mapUV;
out vec2 screen;
flat out vec2 material;
out float facing;
out float foot;
const float Y=.578;
const float Z=.81603676;
void main(){
 vec2 d=(position.xy-camera.xy)*vec2(1.,1./Y);
 vec2 pan=mat2(turn.x,turn.y,-turn.y,turn.x)*d;
 float direction=pass==2?-1.:1.;
 float h=(position.z*direction-camera.z)/Z;
 vec2 p=vec2(pan.x,pan.y*turn.z-h*turn.w);
 float dep=pan.y*turn.w+h*turn.z;
 vec3 n=normal;
 bool sprite=style.x==8.||style.x==11.;
 if(style.x==14.){p+=normal.xy;dep+=.82;}
 if(sprite){
  p+=vec2(normal.x,-normal.y*direction*min(1.1,.52+.565*turn.w));
  dep+=normal.z;
  n=vec3(.0,.0,.88);
 }
 vec2 offset=position.xy+sun.xy*position.z;
 if(sprite)offset+=vec2(normal.x,0.)+sun.xy*normal.y;
 mapUV=(offset-vec2(270.,0.))/vec2(1920.,1490.);
 gl_Position=pass==1?vec4(mapUV*2.-1.,1.-(position.z+(sprite?normal.y:0.)+.1+12.*landConfig.x)/(56.+40.*landConfig.x),1.):vec4(p*clip+vec2(.0,camera.w),-dep/4000.,1.);
 if(pass!=1&&lens3.z>0.){
  float d=-dep;
  // 近裁面 .25、远裁面约 4167，齐次除法同时为立面和贴图校正透视。
  gl_Position=vec4(p.x*lens3.x,-p.y*lens3.y+camera.w*d,1.00012*d-.5,d);
  if(style.x==23.)gl_Position=vec4(position.xy,1.,1.);
 }
 screen=gl_Position.xy*.5+.5;
 shade=ink;uv=coord;loc=position;material=style;
 // 只让位于镜头与人物之间的近景树木让出视线，地面上的投影保持不变。
 if(style.x==25.||style.x==26.){
  material.y=1.;
  float len2=dot(followRay,followRay);
  if(pass==0&&len2>.01){
   vec3 center=(vec3(coord,style.y)-camera.xyz)/vec3(1.,Y,Z);
   float t=dot(center,followRay)/len2;
   float gap=length(center-followRay*clamp(t,0.,1.));
   material.y=max(smoothstep(4.65,5.85,gap),smoothstep(.95,1.1,t));
   if(material.y==0.)gl_Position=vec4(2.,2.,2.,1.);
  }
 }
 foot=position.z+(sprite?normal.y:0.);
 facing=dot(n,vec3(sun.zw,.69));
}`;
const mapPixel=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 shade;
in vec3 loc;
in vec2 uv;
in vec2 mapUV;
in vec2 screen;
uniform vec4 camera;
uniform vec4 turn;
uniform vec4 sun;
uniform vec3 lens3;
uniform vec2 inverseView;
uniform vec3 nearGrove;
uniform vec4 landConfig;
uniform sampler2D reflection;
uniform sampler2D waterMap;
flat in vec2 material;
in float facing;
in float foot;
uniform sampler2D base;
uniform sampler2D atlas;
uniform sampler2D depthMap;
uniform vec4 clock;
uniform vec4 air;
uniform highp int pass;
uniform float seasonSnow;
uniform vec4 walker;
uniform vec2 radius;
out vec4 outputColor;
float rnd(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
// 用世界方向采样天穹。转过正北时山脊、云和太阳都连续。
float mistNoise(vec2 xy){
 vec2 p=floor(xy),d=fract(xy);
 d=d*d*(3.-2.*d);
 return mix(mix(rnd(p),rnd(p+vec2(1.,0.)),d.x),mix(rnd(p+vec2(0.,1.)),rnd(p+1.),d.x),d.y);
}
vec3 horizonTint(){
 vec3 light=mix(vec3(.932,.912,.823),vec3(1.,.728,.498),clock.z);
 return mix(mix(light,vec3(.797,.846,.867),clock.w),vec3(.168,.244,.359),clock.x);
}
vec3 vault(vec2 pixel){
 vec2 q=(pixel*2.-1.-vec2(.0,camera.w))/lens3.xy;
 vec2 side=vec2(turn.x,-turn.y),back=vec2(turn.y,turn.x);
 vec3 ray=normalize(vec3(side*q.x-back*(turn.w+q.y*turn.z),-turn.z+turn.w*q.y));
 float up=ray.z,night=clock.x,gold=clock.z,haze=clock.w;
 vec3 rim=horizonTint();
 vec3 top=mix(mix(vec3(.322,.657,.891),vec3(.358,.538,.764),gold),vec3(.564,.666,.726),haze);
 top=mix(top,vec3(.033,.073,.168),night);
 vec3 tint=mix(rim,top,smoothstep(-.035,.83,max(0.,up))* .58+.42*sqrt(max(0.,up)));
 vec2 sunDir=normalize(sun.zw+vec2(.0001));
 vec3 disk=normalize(vec3(sunDir,.108+.71*clock.y*(1.-gold)));
 float alignment=max(0.,dot(ray,disk));
 if(up>.004){
  float light=pow(alignment,14.)*.39+pow(alignment,124.)*.38+smoothstep(.99949,.99968,alignment);
  tint+=vec3(1.,.77,.45)*light*(1.-night)*(1.-haze);
  if(night>.05){
   vec2 uv=ray.xy*228.;
   float star=step(.996,rnd(floor(uv)))*(1.-smoothstep(.01,.29,length(fract(uv)-.5)));
   float moon=dot(ray,normalize(vec3(-sunDir,.52)));
   tint+=night*(vec3(.91,.928,.938)*star*smoothstep(.1,.52,up)+vec3(.76,.844,.938)*(smoothstep(.99938,.99968,moon)+.095*pow(max(.0,moon),57.)));
  }
  vec2 p=ray.xy*vec2(1.26,2.56)/(up+.075)+vec2(.006*air.x,3.);
  float vapor=.65*mistNoise(p)+.23*mistNoise(2.41*p+7.3)+.12*mistNoise(5.31*p);
  float cloud=smoothstep(.46-.19*haze,.71,vapor)*smoothstep(.014,.188,up);
  tint=mix(tint,mix(vec3(1.,.98,.926),vec3(.212,.278,.377),night),cloud*(.63-.4*night));
 }
 if(up<.132){
  vec2 d=ray.xy/max(.001,length(ray.xy));
  float a=mistNoise(d*4.+6.)*.06+mistNoise(d*17.)*.023+mistNoise(d*44.)*.008;
  float b=mistNoise(d*6.-8.)*.036+mistNoise(d*21.)*.012+mistNoise(d*69.)*.006;
  vec3 ridge=mix(vec3(.558,.721,.712),vec3(.095,.155,.21),night);
  tint=mix(tint,mix(rim,ridge,.48),1.-smoothstep(a-.0015,a+.0015,up));
  tint=mix(tint,mix(rim,ridge,.77),1.-smoothstep(b-.001,b+.001,up));
  tint=mix(tint,mix(vec3(.805,.827,.671),vec3(.092,.137,.184),night),1.-smoothstep(-.164,-.008,up));
 }
 return tint;
}
float rectMask(vec2 c,vec2 halfSpan,vec2 aa){
 vec2 a=1.-smoothstep(halfSpan-aa,halfSpan+aa,abs(c));
 return a.x*a.y;
}
float shadow(){
 float z=foot+.88;
 vec2 size=vec2(textureSize(depthMap,0));
 vec2 p=mapUV*size-.5,f=fract(p),d=(floor(p)+.5)/size;
 vec2 stepUV=1./size;
 vec4 depth=vec4(texture(depthMap,d).r,texture(depthMap,d+vec2(stepUV.x,0)).r,texture(depthMap,d+vec2(0,stepUV.y)).r,texture(depthMap,d+stepUV).r);
 vec4 a=smoothstep(vec4(z-.45),vec4(z+.56),(1.-depth)*(112.+80.*landConfig.x)-12.*landConfig.x);
 return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
void main(){
 float tag=material.x,seed=material.y;
 vec3 color=shade,highlight=vec3(0.);
 float emit=0.,night=clock.x,sun=clock.y,gold=clock.z,haze=clock.w;
 float ao=1.;
 bool look=lens3.z>.0&&pass!=1;
 vec2 pixelPos=look?gl_FragCoord.xy*inverseView:screen;
 if(look){
  if(tag==23.){outputColor=vec4(vault(pixelPos),1.);return;}
  if(tag==18.)discard;
  if(tag==8.&&pass==0&&nearGrove.z>.0&&length((loc.xy-nearGrove.xy)*vec2(1.,1./.578))<nearGrove.z)discard;
  if((tag==8.||tag==11.)&&gl_FragCoord.w>.19)discard;
  if((tag==25.||tag==26.||tag==27.)&&gl_FragCoord.w>.58)discard;
  if(tag==25.){
   vec3 grain=floor(loc*vec3(3.75,6.,4.));
   color*=.937+ .15*rnd(grain.xy+grain.zz*2.39);
  }
 }
 if(tag==28.){
  vec2 stepSize=fwidth(uv);
  vec2 thread=abs(fract(uv+.5)-.5);
  // 远处不足一个像素的网丝不要遮住球场。
  if(min(stepSize.x,stepSize.y)>.47||all(greaterThan(thread,vec2(.032)+min(stepSize*.25,vec2(.083)))))discard;
 }
 if(tag==29.&&look){
  vec2 mat=loc.xy*vec2(1.,1./.578);
  float fade=1.-smoothstep(.04,.47,length(fwidth(mat)));
  float grain=rnd(floor(mat*14.))-.5;
  color+=fade*(.095*grain+.071*(mistNoise(mat*.9)-.5));
 }
 if(tag==8.||tag==11.||tag==17.){
  vec4 pixel=texture(atlas,uv);
  if(pixel.a<.34)discard;
  color=pixel.rgb*shade;
 }
 if(pass==1){outputColor=vec4(1.);return;}
 if(tag==18.){
  float a=textureLod(base,uv,3.2).a,b=textureLod(base,uv,4.77).a;
  if(a+b<.02)discard;
  vec3 clay=mix(vec3(.945,.885,.75),vec3(.14,.179,.22),night);
  outputColor=vec4(clay*(1.-.156*a-.18*b),1.);
  return;
 }
 // 跟随时，让离相机更近的树冠和墙体在小人周围逐渐让出视线。
 if(pass==0&&walker.w>.5&&tag!=7.&&(!look||tag==8.||tag==11.||tag==25.||tag==26.||tag==27.)&&gl_FragCoord.z<walker.z-(look?.000012:.00035)){
  vec2 rel=(pixelPos-walker.xy)*radius;
  if(abs(rel.x)<1.&&abs(rel.y)<1.){
   float v=dot(rel,rel);
   if(v<1.&&rnd(floor(gl_FragCoord.xy))>smoothstep(.52,1.,v))discard;
  }
 }
 if(tag==14.||tag==15.||tag==16.){
  float len=length(uv);
  float light=pow(max(0.,1.-len),2.1);
  if(len>=1.)discard;
  if(tag==16.)outputColor=vec4(shade,(1.-smoothstep(.26,1.,len))*(.42+.58*sun)*seed);
  else{
   if(tag==14.)light+=.34*exp(-55.*len*len);
   outputColor=vec4(shade,seed*light*min(1.,night*1.08+air.y*.33));
  }
  return;
 }
 if(tag==7.){
  vec4 pixel=texture(base,uv);
  if(pixel.a<.45)discard;
  if(length((loc.xy-vec2(1186.,866.5))*vec2(1.,1./.575))<35.63)discard;
  color=pixel.rgb;
  // 小水纹只加到青绿色的水面上。路网、草地及球场保留自己的纹理。
  float aqua=texture(waterMap,uv).r*smoothstep(.014,.143,color.g-color.r);
  if(aqua>.07){
   vec2 cell=floor(loc.xy*vec2(.42,1.8));
   float glint=pow(max(0.,sin(rnd(cell)*300.+air.x*1.5)),8.);
   color+=aqua*(.047*glint+smoothstep(.969,1.,glint)*.12);
   if(air.z>.1){
    float y=pixelPos.y*522.,x=pixelPos.x*102.;
    float choppy=sin(y*.63+x*.44+air.x*2.1)+.52*sin(y*1.86+x*.74-air.x*2.3);
    float wave=rnd(vec2(floor(x*.43),floor(y*1.23)))-.5;
    vec2 t=pixelPos+vec2(.0028*choppy,.0029*choppy+.0103*wave)*(1.+air.w*.51);
    vec4 refl=texture(reflection,t);
    float spark=smoothstep(.47,.89,refl.r)*night;
    float fade=aqua*air.z*min(1.,.85+.17*choppy)*refl.a;
    color=mix(color,refl.rgb*vec3(.88,1.,1.07),fade*(.42-.12*night));
    highlight=vec3(.97,.59,.25)*spark*fade*.94;
   }
  }
 }else if(tag==20.){
  // 体育馆的上层百叶在入口拱窗处让开。距离较远时按像素覆盖率合并细线。
  float t=uv.y,a=abs(uv.x),rise=.211+.214*sqrt(max(0.,1.-a*a/(.636*.636)));
  vec2 aa=max(vec2(.0004),fwidth(uv));
  float top=max(.25,rise);
  float panel=smoothstep(top-aa.y,top+aa.y,t);
  float ribs=abs(fract((t-.281)/.0387+.5)-.5);
  float bias=clamp(aa.y/.0387,.005,.48);
  float stripe=1.-smoothstep(.23-bias,.23+bias,ribs);
  float fin=mix(stripe,.46,smoothstep(.021,.055,aa.y));
  float light=rnd(vec2(floor(uv.x*14.),floor(t*9.)));
  vec3 glass=mix(vec3(.12,.20,.27),vec3(.27,.45,.5),.32+.4*light);
  vec3 foil=mix(vec3(.22,.266,.31),vec3(.79,.79,.75),fin);
  color=mix(glass,foil,panel);
  float arch=1.-smoothstep(.009-aa.y,.012+aa.y,abs(t-max(.211,rise)));
  float beams=abs(fract(uv.x*4.138+.5)-.5);
  float column=1.-smoothstep(.043-aa.x*2.,.047+aa.x*2.,beams);
  float grid=abs(fract(uv.x*21.+.5)-.5);
  float mullion=1.-smoothstep(.063-aa.x*7.,.066+aa.x*7.,grid);
  float masks=max(max(column,arch),mullion*(1.-panel)*.57)*(1.-smoothstep(.027,.098,aa.x));
  color=mix(color,vec3(.869,.877,.824),masks*.84);
  emit=(1.-panel)*(1.-masks)*smoothstep(.66,.8,light)*.86;
  ao=.76+.24*smoothstep(.0,.18,t)-.22*smoothstep(.88,.99,t);
 }else if(tag==21.||tag==22.){
  color=mix(color,vec3(.889,.927,.949),seasonSnow*.87);
 }else if(tag>0.&&tag<5.){
  vec2 xy=fract(uv)-.5,tile=floor(uv);
  vec2 aa=clamp(fwidth(uv)*.71,.006,.44);
  float variant=rnd(tile+vec2(seed,.7*seed)+floor(loc.xy*.016));
  bool glass=tag==2.,dorm=tag==3.;
  vec2 opening=glass?vec2(.459,.427):dorm?vec2(.39,.33):vec2(.345,.295);
  float recess=rectMask(xy,opening+vec2(.036,.067),aa);
  float pane=rectMask(xy,opening,aa);
  float rim=rectMask(xy,opening+vec2(.083,.113),aa);
  vec3 window=mix(vec3(.16,.248,.331),vec3(.465,.609,.653),variant*.89+.08);
  if(glass)window=mix(window,shade*vec3(.72,1.,.96),.42);
  float bar=1.-smoothstep(.021-aa.x,.031+aa.x,abs(xy.x));
  float sill=1.-smoothstep(.016-aa.y,.028+aa.y,abs(xy.y-.124));
  float thin=1.-smoothstep(.068,.33,aa.x+aa.y);
  float frame=max(bar,sill)*thin;
  window=mix(window,vec3(.88,.89,.83),.75*frame);
  color=mix(color,color*1.041,rim);
  color=mix(color,color*.66,recess);
  color=mix(color,window,pane);
  float trim=1.-smoothstep(.02-aa.y,.052+aa.y,abs(xy.y+.41));
  if(dorm)trim=max(trim,(1.-smoothstep(.009-aa.y,.029+aa.y,abs(xy.y+.181)))*thin);
  color=mix(color,vec3(.949,.873,.734),trim*.83);
  if(variant>.648)emit=pane*(.83+.17*rnd(tile.yx+seed))*(1.-frame*.89);
  ao=.82+.18*smoothstep(0.,9.,foot);
 }else if(tag==5.||tag==6.){
  vec2 grid=uv/(tag==5.?vec2(2.53,2.02):vec2(1.23,2.24));
  vec2 d=abs(fract(grid+.5)-.5),aa=clamp(fwidth(grid),.018,.41);
  vec2 seam=1.-smoothstep(vec2(.0),aa+.062,d);
  color+=.084*max(seam.x,seam.y)*(1.-smoothstep(.16,.49,max(aa.x,aa.y)));
  color=mix(color,vec3(.883,.94,.975),seasonSnow*.78);
 }else if(tag==9.)emit=1.;
 // 仅在实际看近处时补足铺地和草坪细节，远处按屏幕导数收掉格栅。
 if(tag==7.&&look){
  vec2 mat=loc.xy*vec2(1.,1./.578);
  vec2 pixels=fwidth(mat);
  float fade=1.-smoothstep(.022,.53,max(pixels.x,pixels.y));
  if(fade>.002){
   float green=smoothstep(.018,.103,color.g-color.r);
   float paved=(1.-green)*smoothstep(.43,.68,color.r)*(1.-smoothstep(.10,.22,abs(color.g-color.r)));
   vec2 blocks=mat2(.735,-.678,.678,.735)*mat/vec2(2.44,1.34);
   blocks.x+=.5*mod(floor(blocks.y),2.);
   vec2 edge=abs(fract(blocks+.5)-.5);
   vec2 border=1.-smoothstep(vec2(.0),.018+.78*fwidth(blocks),edge);
   float fine=(rnd(floor(mat*11.))-.5)*(1.-smoothstep(.015,.11,pixels.x));
   float stone=.052*(rnd(floor(blocks))-.5)-.071*max(border.x,border.y)+fine*.051;
   float grass=(.072*mistNoise(mat*1.8)+fine*.122-.035)*smoothstep(.035,.144,color.g-color.b);
   color+=fade*(paved*stone+green*grass);
  }
 }
 if(tag==24.){
  float below=uv.x-loc.z;
  float seam=abs(fract((loc.z+1.)/8.5)-.5);
  color=mix(vec3(.583,.413,.302),vec3(.811,.692,.527),clamp((loc.z+14.)*.022,0.,1.));
  color*=.94+.057*sin(.64*loc.z)+.034*sin(loc.z*2.5);
  color-=.079*(1.-smoothstep(.012,.061+fwidth(seam),seam));
  color=mix(color,vec3(.537,.631,.317),1.-smoothstep(.56,1.51,below));
  if(loc.z < -10.)color=vec3(.495,.369,.285);
 }
 float shadowAlpha=pass==0&&sun>.05&&tag!=8.&&tag!=11.&&tag!=25.&&tag!=26.?shadow():0.;
 float lit=tag==7.?1.:tag==8.||tag==11.?.97:.806+.225*clamp(facing,-.68,1.);
 if(tag==7.&&landConfig.x>.5){
  // 水平面不画等高线。等高距固定为 10 米，50 米为计曲线。
  float grade=clamp(facing-.69,-.53,.42);
  color*=1.+grade*(.37+.53*sun);
  if(landConfig.y>.5){
   float alt=(loc.z/landConfig.z+landConfig.w)*.1;
   float slope=fwidth(alt);
   float d=abs(fract(alt+.5)-.5);
   float major=1.-step(.3,mod(floor(alt+.5),5.));
   float ink=(1.-smoothstep(.22,1.14+.42*major,d/max(.0001,slope)))*smoothstep(.0001,.0015,slope);
   float tint=smoothstep(47.,55.,alt);
   vec3 hue=mix(vec3(.218,.66,.671),vec3(.975,.817,.489),smoothstep(.0,.61,tint));
   hue=mix(hue,vec3(.784,.439,.317),smoothstep(.51,1.,tint));
   color=mix(color,hue,.32);
   color=mix(color,vec3(.139,.266,.222),ink*(.49+.3*major));
  }
 }
 color*=ao*mix(1.,lit,.72+sun*.28);
 color*=mix(vec3(1.),vec3(1.094,1.021,.887),gold*.88);
 color*=mix(vec3(1.),vec3(.62,.685,.833),shadowAlpha*sun);
 color=mix(color,color*vec3(.787,.877,.97)+vec3(.059),haze*.79);
 color=mix(color,color*vec3(.235,.306,.49)+vec3(.023,.065,.105),night);
 if(tag==28.)color=mix(color,shade,.84);
 if(tag==19.)color=mix(color,vec3(1.,.915,.779),(.40+.12*gold)*(1.-night*.73));
 if(tag==17.)color=mix(color,vec3(1.,.68,.35),night*.98);
 color=mix(color,vec3(1.,.767,.411)+vec3(0.,.087,.18)*rnd(floor(uv)+seed),emit*min(1.,night*1.38+air.y*.42));
 if(look){
  float r=max(0.,(1./gl_FragCoord.w-lens3.z)*.00223);
  float mist=1.-exp(-r*r*(.73+1.85*haze));
  color=mix(color,horizonTint(),mist*.88);
 }
 outputColor=vec4(color+highlight,(tag==25.||tag==26.)?seed:1.);
}`;
