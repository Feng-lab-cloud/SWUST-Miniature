// 保留旧视角和漫游存档的兼容入口。原西侧外伸地块已移除，旧坐标回到主校区西苑。
function retiredWestPoint(x,y){
 return y>=575&&y<958&&x>=-425&&x<397&&!pathContainsWest(x,y)
}
function pathContainsWest(x,y){
 return x>=leftEdge&&hitCtx.isPointInPath(path(campus),x,y,'evenodd')
}
