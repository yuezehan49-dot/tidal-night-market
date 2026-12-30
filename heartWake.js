// 锈潮号返航水道。两片碎网来自当天真实的漂网，旧街固定点、瓶子和别处的海域照常入账。
((root)=>{
'use strict';
const {sin,cos,hypot,round,max,min,cbrt,PI}=Math;
const sat=x=>max(0,min(1,x));
const rise=x=>x*x*(3-2*x);
const front=(radius,p)=>radius*(1-(1-sat(p))**3);
const impact=(distance,radius)=>.56*(1-cbrt(1-sat(distance/radius)));
const square=(c,x,y,w=1,h=1)=>c.fillRect(round(x),round(y),w,h);
function stroke(c,x,y,u,v,w=1){
 const n=max(1,Math.ceil(max(Math.abs(u-x),Math.abs(v-y))));
 for(let i=0;i<=n;i++)square(c,x+(u-x)*i/n,y+(v-y)*i/n,w,w)
}
function create(s,waste,steady=false,prior=0){
 const pieces=waste.filter(p=>p.drift!=null&&!p.bottle&&!p.done).map(item=>({item,start:null,until:0,pulse:false}));
 const log=s.wake={total:prior+pieces.length,prior,cleared:prior,byWave:0};
 // 先由潜水层完成唯一一次打捞。明灭跟随水圈扫到实物的时刻，手捡也能立即看到缺口。
 function collect(item,time,radius=0){
  const p=pieces.find(v=>v.item===item);
  if(!p||p.start!==null)return;
  ++log.cleared;p.pulse=radius>0;
  if(p.pulse)++log.byWave;
  p.start=time+(p.pulse&&!steady?impact(hypot(s.x-item.x,s.worldY-item.y),radius):0);
  p.until=p.start+(steady?0:p.pulse?1.35:.42);
  p.x=s.x;p.y=s.worldY;p.full=s.charge===1
 }
 function pending(now){
  return pieces.some(p=>p.pulse&&p.until>now)
 }
 function draw(c,t,now){
  if(s.camera>294)return;
  for(const p of pieces){
   if(p.start!==null&&p.until<=now)continue;
   const age=p.start===null?0:max(0,now-p.start);
   const r=age?sat(age/(p.until-p.start)):0;
   c.save();mesh(c,p,steady?0:t,r,s.charging?s.charge:0);c.restore()
  }
 }
 // 优先点到上层的鱼、木梯与物件。点空余网眼则沿着这一张网找到实物。
 function pick(x,y,t,touch=false){
  if(y<62||y>269)return null;
  for(const p of pieces)if(p.start===null&&!p.item.done){
   const {grid}=weave(p,steady?0:t,0);
   for(const row of grid)for(const node of row){
    if(node&&hypot(node[0]-x,node[1]-y)<(touch?12:8))return p.item
   }
  }
  return null
 }
 return {collect,pending,draw,pick}
}
// 浮子在上，铅坠在下。两幅渔网有不同的破洞、垂度和水流方向。
function weave(p,t,r){
 const {x,y,drift}=p.item,side=drift?1:-1;
 const k=rise(sat(r*1.42)),tug=1-.95*k;
 const cx=x+(drift?32:-73)*tug+(p.x===undefined?0:(p.x-x)*k*.86);
 const cy=y+(drift?11:5)*tug-48*sin(k*PI)+(p.y===undefined?0:(p.y-y)*k*.88);
 const span=(drift?182:165)*tug,rows=9,cols=14;
 // 受力时网眼沿缆绳向中心合拢，网孔下缘有缺口。
 const grid=[];
 for(let j=0;j<=rows;j++){
  const v=j/rows,row=[];
  for(let i=0;i<=cols;i++){
   const u=(i+(j%2)*.5)/cols,a=u*PI;
   const sweep=sin(t*1.5+i*.49+v*2)*(2+v*3)+v*(8+4*sin(t));
   const px=cx+span*(u-.5)*(1-.18*v)+tug*side*sweep+5*sin(k*PI*2+v*3)*k;
   const drop=drift?69:58;
   const py=cy+(-16+(drift?1:-1)*(u-.5)*29+v*drop+
     (13+11*v)*sin(a)+4*sin(a*3+t*1.58+v*1.7))*tug+3*k*cos(a*2);
   const gap=j>2&&(drift?(i-5)**2+(j-5)**2<=2||j>6&&i>8:(i-9)**2+(j-4)**2<3||j>4&&i<4);
   row.push(!gap&&j<=rows-(i*13+drift)%4?[px,py]:null)
  }
  grid.push(row)
 }
 return {k,cx,cy,tug,rows,cols,grid}
}
function mesh(c,p,t,r,charge){
 const {x,y,drift}=p.item,side=drift?1:-1;
 const {k,cx,cy,tug,rows,cols,grid}=weave(p,t,r);
 const veil=c.createRadialGradient(x+side*46,y+22,9,x+side*46,y+22,184);
 veil.addColorStop(0,'#27334388');veil.addColorStop(1,'#1b344000');
 c.globalAlpha=1-k;c.fillStyle=veil;square(c,x+side*46-184,y-162,368,368);
 c.globalAlpha=sat((1-r)*3);
 for(let j=1;j<=rows;j++){
  for(let i=0;i<=cols;i++){
   const a=grid[j][i];if(!a)continue;
   for(const prev of [i,i+(j%2?1:-1)]){
    const b=grid[j-1][prev];if(!b)continue;
    c.fillStyle=r>0?'#144563':'#192f46';
    stroke(c,...a,...b);
    c.fillStyle=r>0?'#77fee6':charge>.18&&i%4===1?'#ffdc83':'#a1beba9c';
    stroke(c,a[0]+1,a[1],b[0]+1,b[1])
   }
   if(j>3&&!grid[j+1]?.[i]&&i%2===0){
    c.fillStyle='#15223d';square(c,a[0]-2,a[1],5,6);
    c.fillStyle='#887765';square(c,a[0]-1,a[1]+1,3,3)
   }
  }
 }
 // 双股上纲和朱红白漆浮球。网头的标记仍然指向可以靠近的实物。
 for(let i=0;i<cols;i++){
  const [a,b]=grid[0][i],[u,v]=grid[0][i+1];
  c.fillStyle='#19314b';stroke(c,a,b,u,v,4);
  c.fillStyle=r||charge>.74?'#ffefaf':'#c08852';stroke(c,a+1,b+1,u+1,v+1,2)
 }
 for(let i=0;i<=cols;i+=2){
  const [a,b]=grid[0][i];
  c.fillStyle='#172740';square(c,a-4,b-4,10,11);square(c,a-5,b-2,12,7);
  c.fillStyle=r?'#ffd366':charge>.68?'#ffb637':'#d5503f';square(c,a-3,b-3,8,8);
  c.fillStyle='#fff4c7';square(c,a-3,b-1,8,3);square(c,a-2,b-3,3,1)
 }
 if(r&&p.pulse){
  // 只有潮波卷起的碎网才有回游的小鱼剪影，不再创建可捕捉的实体。
  c.globalAlpha=sat((1-r)*5);
  for(let i=0;i<(p.full?24:12);i++){
   const a=i*2.31,d=(34+i%5*13)*tug;
   const xx=cx+cos(a+r*4)*d,yy=cy+sin(a+r*4)*d*.65;
   c.fillStyle=i%2?'#fff5b6':'#94ffff';square(c,xx-1,yy,5,1);square(c,xx+1,yy-2,1,5)
  }
  for(let i=0;i<(p.full?7:4);i++){
   const f=sat((r-.03-i*.035)*1.33);
   if(!f||f===1)continue;
   const px=x+side*(14+i*9+124*f),py=y+33-i*6-118*f+sin(f*PI*3+i)*8;
   c.globalAlpha=sat(f*8)*sat((1-f)*4);
   c.fillStyle='#1e5368';square(c,px-6,py-2,13,5);square(c,px-3,py-3,8,7);
   square(c,px-side*5,py-3+sin(f*17)*2,-side*4,6);
   c.fillStyle=i%2?'#ffe99f':'#a9ffed';square(c,px-4,py-1,10,3);
   c.fillStyle='#fffde6';square(c,px-2,py-2,6);square(c,px+side*5,py-1,2,2)
  }
 }
}
function prompt(s,touch){
 if(!s.wake||s.pulses)return '';
 const target=s.wake.total>s.wake.cleared&&s.camera<196?'卷起碎网':'释放潮波';
 return (touch?'按住出招':'按住空格')+' · 蓄满'+target
}
function result(s){
 if(!s.wake||!s.pulses)return '';
 const {byWave,prior,cleared}=s.wake,manual=cleared-prior-byWave;
 const rows=[s.chargedPulses?'满蓄力 '+s.chargedPulses+' 次':'释放 '+s.pulses+' 次'];
 if(byWave)rows.push('卷起 '+byWave+' 张碎网');
 if(manual)rows.push('另捞 '+manual+' 张碎网');
 return '潮汐之心 · '+rows.join(' · ')
}
const api={create,front,impact,prompt,result};
if(typeof module!=='undefined')module.exports=api;else root.TideHeartWake=api
})(globalThis);
