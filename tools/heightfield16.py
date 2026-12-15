"""从指定的青义校区地形图取数，生成离线地形高程表。只读参考图，输出数值，不把图像打包。"""
from PIL import Image
import numpy as np
from scipy import interpolate as si,ndimage as nd,spatial as ss
import shapely as shp
import base64, json, re, sys, pathlib

def load_source(file):
    im=Image.open(file)
    if im.size!=(1280,1047): raise ValueError("需用原尺寸 1280×1047 的青义校区地形图")
    return np.asarray(im.convert("RGB"),np.float32)

src=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8"))
color=load_source(sys.argv[1])
# 模型沿东西、南北轴的斜投影转到正北。红线拐点 15 对，使用带光滑项的薄板样条。
R=np.array([[.735,-.678],[.678/.578,.735/.578]])
centers=np.array([np.array(re.findall(r"\d+",a),dtype=float)[-2:] for a in re.findall(r"[MLQT][0-9 ]+",src['boundary'])])
anchors=np.array([[473,793],[385,674],[326,562],[226,363],[315,178],[510,181],[644,285],[695,305],[984,352],[976,626],[960,677],[700,748],[635,851],[597,857],[522,801]],dtype=float)
fit=si.RBFInterpolator(centers[[0,1,4,5,6,7,10,12,15,16,17,18,19,20,21]]@R,anchors,smoothing=1.25e5)
# 从图中的 450–560 米色标恢复数值，色相和亮度联合匹配以减少晕渲偏差。
bar=color[140:894,1102,:].astype(float)
elev=np.linspace(560,450,len(bar))
def feature(x):
    chroma=x-x.mean(axis=1,keepdims=True)
    return np.c_[chroma*205/np.maximum(np.linalg.norm(chroma,axis=1,keepdims=True),42.), x*.58]
def sample(xy):
    xy=np.rint(xy).astype(int)
    x=xy[:,0].clip(145,1061)
    y=xy[:,1].clip(79,952)
    rgb=color[y,x,:].astype(float)
    expected=bar*.805+np.full((1,3),31)
    # 深褐和灰白对应高地。让色标暗部保留实际亮度的变化。
    expected[bar[:,0]>130]=bar[bar[:,0]>130]*.908+12
    dist,i=ss.cKDTree(feature(expected)).query(feature(rgb))
    values=elev[i]
    invalid=(dist>65)|((rgb[:,0]>160)&(rgb[:,1]<80))|(rgb.max(axis=1)<84)
    if invalid.any():
        near=ss.cKDTree(xy[~invalid]).query(xy[invalid])[1]
        values[invalid]=values[~invalid][near]
    return values
cols,rows=241,321
U=np.linspace(270,2190,cols)
V=np.linspace(0,1490,rows)/.578
x,y=np.meshgrid(U,V)
xy=np.c_[x.ravel(),y.ravel()*.578]
raw=sample(fit(xy@R)).reshape(x.shape)
# 过滤注记、等高线与像元量化，原图的 10 米等高距约束了准确度。
raw=nd.gaussian_filter(nd.median_filter(raw,5),2.3)
campus=shp.Polygon(np.array(src['campus'])/[1,.578]).buffer(0)
mask=shp.contains_xy(campus,x,y)
def xygrid(u,v):return (v/1490*(rows-1),(u-270)/1920*(cols-1))
def read(values,u,v):
    return nd.map_coordinates(values,np.array(xygrid(np.asarray(u),np.asarray(v))).reshape((2,-1)),order=1,mode='nearest')
def stats(values):
    print("海拔范围",np.percentile(values[mask],[0,15,50,85,100]).round(1),"最大坡度",np.percentile(np.hypot(*np.gradient(values,V[1]-V[0],U[1]-U[0]))[mask],[50,95,99,100]).round(2))
    for i in [0,1,2,5,9,10,11,13,15,16,17,19,26,29,35,37,44]:
        n,u,v,a,b=src['sites'][i]
        print(n,read(values,[u,a],[v,b]).round(1))
    print('台阶',read(values,[824,844,865,886,904],[639,651,664,675,688]).round(1))
    print("湖",np.array([np.percentile(read(values,*np.array(pt).T),[0,50,100]) for pt in src['lakes']]).round(1))
# 约 8 米的规则网格。对水体、球场和建筑基脚做局部整平，校图仍是寻路依据。
physical=lambda a: np.array(a)/[1,.578]
def segment(ax,ay,bx,by,r):
    return shp.LineString(physical([[ax,ay],[bx,by]])).buffer(r)
def spread(poly,extra):
    u,v,a,b=poly.bounds
    crop=np.s_[max(0,np.searchsorted(V,v-extra)):np.searchsorted(V,b+extra),max(0,np.searchsorted(U,u-extra)):np.searchsorted(U,a+extra)]
    dist=shp.distance(poly,shp.points(x[crop],y[crop]))
    return crop,dist
def smooth(t):
    d=np.clip(t,0.,1.)
    return d*d*(3.-2.*d)
def level(values,poly,alt,ramp=65,apron=8):
    at,d=spread(poly,ramp+apron)
    values[at]+=smooth(1-(d-apron)/ramp)*(alt-values[at])
grade=raw.copy()
# 主区湖畔、东八与围合的下沉舞池，台阶由独立局部模型承担。
fields=[
 (segment(1095,805,1173,849,46),474,68),
 (segment(1186,866.5,1186,866.6,39),474,45),
 (segment(1500,1083,1800,1215,102),471,64),
 (segment(1457,970,1627,999,52),470,56),
 (segment(1820,952,1980,1044,91),470,82),
 (segment(1180,309,1265,351,52),550,51),
 (segment(588,552,661,582,23),532,53),
 (segment(626,465,668,487,17),516,44),
 (segment(781,529,895,591,53),528,72),
]
for area,alt,fade in fields: level(grade,area,alt,fade)
lakes=[]
for j,ring in enumerate(src['lakes']):
    a=shp.Polygon(physical(ring)).buffer(0)
    if a.is_empty:continue
    h=round(float(np.median(read(grade,*np.array(ring).T))))
    if j in (0,1,10):h=470
    if j in (3,13):h=533
    lakes.append((a,h))
    level(grade,a,h,52)
# 整平楼群周围的坡地。相邻平台重叠时，按到各幢楼轮廓的距离加权过渡。
total=np.zeros_like(raw)
weights=np.zeros_like(raw)
pads=[]
for u,v,r,h,lo,key,ring in src['parts']:
    if h<5 or h-lo<3.7 or lo>5:continue
    a=shp.Polygon(physical(ring)).buffer(0)
    if a.area<29:continue
    at,d=spread(a,31)
    alt=float(np.median(read(grade,*np.array(ring).T)))
    weight=smooth((31.-d)/25.)**2
    total[at]+=alt*weight
    weights[at]+=weight
    pads.append((ring,alt))
plate=total/np.maximum(weights,1.e-9)
field=grade+(plate-grade)*np.minimum(weights,1)
field=nd.gaussian_filter(field,1.02)
for area,alt,fade in fields:level(field,area,alt,fade*.68)
# 西区阶梯从上部校道接到山脚步道。原模型已含逐级抬升，运行时在台阶下扣除同一段坡。
i=(x-827.5)*np.cos(.783)+(y-641.5/.578)*np.sin(.783)
j=-(x-827.5)*np.sin(.783)+(y-641.5/.578)*np.cos(.783)
footprint=np.hypot(np.clip(-19.-i,0,None)+np.clip(i-83.,0,None),np.maximum(0,np.abs(j)-20.))
field+=(505.+22.235*np.clip((83.-i)/80.,0.,1.)-field)*smooth(1.-footprint/43.)
for a,h in lakes:level(field,a,h,28,12)
# 以扩散约束孤立尖峰，在疏密不同的楼群间留下连续坡面。
for _ in range(15):
    diff=np.zeros_like(field)
    for axis in [0,1]:
        delta=np.diff(field,axis=axis)
        q=np.sign(delta)*np.maximum(0.,abs(delta)-2.83)*.225
        if axis==0:diff[:-1]+=q;diff[1:]-=q
        else:diff[:,:-1]+=q;diff[:,1:]-=q
    field+=diff
for a,h in lakes:level(field,a,h,19,12)
# 用 0.4 米量化高程差分，量化单位不代表原图测量精度。
grid=np.clip(np.rint((field-460.)*2.5),0,255).astype(np.uint8)
deltas=np.diff(grid,axis=1,prepend=np.zeros_like(grid[:,:1])).astype(np.uint8)
# 横向差值通常落在 [-10,10]，用 64 个字符直接编码，首列独立保存。
codes='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
assert abs(deltas[:,1:].view(np.int8)).max()<32
lines=[''.join(codes[q%64] for q in row) for row in deltas[:,1:].tolist()]
dst=pathlib.Path(sys.argv[3])
dst.write_text("// 青义校区参考地形。列方向为校图 x，行方向为校图 y。高程是插值估算，非官方测量值。\nconst reliefFirst='"+base64.b64encode(grid[:,0].tobytes()).decode('ascii')+"';\nconst reliefSteps=`"+'\n'.join(lines)+"`;\n",encoding='utf-8',newline='\n')
if __name__=='__main__':
    result=grid.astype(float)*.4+460
    stats(result)
    ranges=[np.ptp(read(result,*np.array(ring).T)) for ring,h in pads]
    print(len(pads),'楼基轮廓的高程极差',np.percentile(ranges,[0,50,90,99,100]).round(2))
