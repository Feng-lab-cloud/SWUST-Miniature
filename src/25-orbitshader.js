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
 gl_Position=pass==1?vec4(mapUV*2.-1.,1.-(position.z+(sprite?normal.y:0.)+.1)/56.,1.):vec4(p*clip+vec2(.0,camera.w),-dep/4000.,1.);
 screen=gl_Position.xy*.5+.5;
 shade=ink;uv=coord;loc=position;material=style;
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
 vec4 a=smoothstep(vec4(z-.45),vec4(z+.56),(1.-depth)*112.);
 return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
void main(){
 float tag=material.x,seed=material.y;
 vec3 color=shade,highlight=vec3(0.);
 float emit=0.,night=clock.x,sun=clock.y,gold=clock.z,haze=clock.w;
 float ao=1.;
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
 if(pass==0&&walker.w>.5&&tag!=7.&&gl_FragCoord.z<walker.z-.00035){
  vec2 rel=(screen-walker.xy)*radius;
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
    float y=screen.y*522.,x=screen.x*102.;
    float choppy=sin(y*.63+x*.44+air.x*2.1)+.52*sin(y*1.86+x*.74-air.x*2.3);
    float wave=rnd(vec2(floor(x*.43),floor(y*1.23)))-.5;
    vec2 t=screen+vec2(.0028*choppy,.0029*choppy+.0103*wave)*(1.+air.w*.51);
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
 float shadowAlpha=pass==0&&sun>.05&&tag!=8.&&tag!=11.?shadow():0.;
 float lit=tag==7.?1.:tag==8.||tag==11.?.97:.806+.225*clamp(facing,-.68,1.);
 color*=ao*mix(1.,lit,.72+sun*.28);
 color*=mix(vec3(1.),vec3(1.094,1.021,.887),gold*.88);
 color*=mix(vec3(1.),vec3(.62,.685,.833),shadowAlpha*sun);
 color=mix(color,color*vec3(.787,.877,.97)+vec3(.059),haze*.79);
 color=mix(color,color*vec3(.235,.306,.49)+vec3(.023,.065,.105),night);
 if(tag==19.)color=mix(color,vec3(1.,.915,.779),(.40+.12*gold)*(1.-night*.73));
 if(tag==17.)color=mix(color,vec3(1.,.68,.35),night*.98);
 color=mix(color,vec3(1.,.767,.411)+vec3(0.,.087,.18)*rnd(floor(uv)+seed),emit*min(1.,night*1.38+air.y*.42));
 outputColor=vec4(color+highlight,1.);
}`;
