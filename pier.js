/* 老街栈桥。木梯、镜头、F 航向和返港按键共享同一处坐标。 */
((root)=>{
'use strict';
const {sin,cos,round,min,max,hypot}=Math;
const ladder=Object.freeze({x:286,y:65,range:27,depth:0,key:'pier',name:'栈桥木梯',icon:'anchor',tip:'按 E 或点右上木梯回港。'});
const duration=2.15;
const near=s=>s.zone==='D'&&!s.entering&&hypot(s.x-ladder.x,s.worldY-ladder.y)<=ladder.range+2;
function animation(time){
 const p=min(1,max(0,1-time/duration));
 const x=min(1,max(0,(p-.24)/.76));
 const y=min(1,max(0,(p-.18)/.82));
 return {
  cam:0-round(130*(1-x*x*(3-2*x))),
  head:round(-11+155*y*y*(3-2*y)),
  walking:p<.44
 }
}
// 附着在桥桩的网线。只反映旧街固定清理点，不产生可重复领取的掉落。
function hanging(s,x,y){
 if(s.zone!=='D'||!s.coast?.pressure||s.coast.fixed.length>=5)return -1;
 for(const [id,u,v] of [[0,414,42],[1,194,74]]){
  if(!s.coast.fixed.includes(id)&&Math.abs(x-u)<31&&Math.abs(y-v)<22)return id
 }
 return -1
}
function tangle(c,x,y,t,scale=1,flotsam=true){
 c.save();c.translate(round(x),round(y));c.scale(scale,scale);
 const bit=(u,v,w,h,color)=>{c.fillStyle=color;c.fillRect(round(u),round(v),w,h)};
 for(let j=0;j<3;j++){
  bit(-11,-8+j*4,26,4,'#173449');bit(-11,-7+j*4,26,2,j%2?'#876440':'#8e9689')
 }
 const points=[];
 for(let i=0;i<9;i++){
  const row=[];
  for(let j=0;j<6;j++){
   const drag=sin(2*t+i*.33+j*.42)*4*j/6;
   row.push([-11+i*6+drag+1.5*j,2+j*5+sin(i*.46)*5+6*sin(i*.42+j*.23+t)*j/7]);
  }
  points.push(row)
 }
 const edge=(a,b,col)=>{
  for(let n=0;n<6;n++)bit(a[0]+(b[0]-a[0])*n/6,a[1]+(b[1]-a[1])*n/6,2,2,col)
 };
 for(let i=0;i<8;i++)for(let j=0;j<5;j++){
  if((i===3||i>5)&&j>2||i<1&&j>3)continue;
  edge(points[i][j],points[i+1][j+1],'#314451');
  edge(points[i+1][j],points[i][j+1],(i+j)%3?'#809995':'#bdba89')
 }
 if(flotsam){
  c.save();c.translate(24,7+sin(t*2)*2);c.rotate(.76+.1*sin(t*.8));
  bit(-7,-11,14,22,'#1e414c');bit(-5,-10,10,19,'#b9d2cf');bit(-4,-15,8,7,'#96c3c4');
  bit(-5,-16,10,4,'#cc512d');bit(-5,-5,10,6,'#599fa0');
  bit(-3,-9,2,15,'#dcfbf8');c.restore()
 }
 c.restore()
}
function paint(c,s,t,offset=0){
 if(s.zone!=='D'||s.camera>188)return;
 const x=ladder.x,dark='#162b44',copper='#d98144',wood='#743939',sand='#ffc469';
 function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
 function glow(x,y,size,color){
  const gradient=c.createRadialGradient(x,y,1,x,y,size);gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent');
  r(x-size,y-size,size*2,size*2,gradient)
 }
 c.save();
 if(offset<0){
  const sky=c.createLinearGradient(0,-138,0,0);sky.addColorStop(0,'#134c79');sky.addColorStop(.58,'#477f96');sky.addColorStop(1,'#ffc592');r(0,-138,640,138,sky);
  for(let i=0;i<19;i++){
   const u=i*39-16,y=-14-(i*17)%32;
   r(u,y,36,0-y,'#244f6a');r(u-2,y-4,40,6,'#213c5d');
   for(let j=0;j<5;j++)r(u+2+j*7,y+5,4,6,(j+i)%2?'#f8c16a':'#926d5e')
  }
  for(let j=0;j<5;j++){
   const u=j*120-10,y=-101+12*sin(j);r(u,y,60,3,'#ffcbb884');r(u+21,y-3,17,3,'#ffcbb884')
  }
  for(let u=5;u<437;u+=78){r(u,-57,7,47,dark);r(u+1,-54,3,37,copper)}
  r(0,-51,403,4,dark);r(0,-37,403,4,dark);
  r(0,-20,437,22,dark);r(0,-19,435,4,sand);r(0,-14,433,9,wood);
  for(let u=0;u<436;u+=19){r(u,-19,2,5,dark);r(u+5,-15,2,2,copper)}
  for(const u of [177,395]){
   r(u-3,-112,7,99,dark);r(u-1,-108,2,93,copper);
   r(u-24,-106,48,6,dark);r(u+18,-102,2,21,wood);
   glow(u+18,-73,46,'#ffcd678f');r(u+10,-89,18,33,dark);r(u+7,-84,24,23,'#ba4335');
   r(u+10,-82,18,19,'#ff7932');r(u+14,-82,9,18,'#ffdc74');
   r(u+7,-78,24,1,copper);r(u+7,-68,24,1,copper);r(u+17,-56,3,7,sand)
  }
 }
 // 木板底下的暗影、下沉的桩和灯笼的倒影。
 r(0,0,437,6,dark);r(0,5,436,5,'#164357ab');
 for(const u of [180,397]){
  r(u-12,-20,24,95,dark);r(u-10,-18,18,91,'#224e5b');r(u-6,-15,3,86,'#346868');
  for(let j=0;j<4;j++)r(u-14,7+j*3,27,2,'#89725a');
  for(let j=0;j<52;j++){
   const v=17+2*j,w=round(6+(j%6)*2+6*cos(j*7+t*3));
   r(u+18+6*sin(t*2+j*2.1)-w/2,v,w,1,j%3?'#ffcb664b':'#ffe7ae82')
  }
  glow(u+20,34,51,'#ffb54870');
  for(let j=0;j<7;j++)r(u-13+j*4,69,4,6+(j*7)%27,'#18445ccc')
 }
 if(s.coast?.pressure&&s.coast.fixed.length<5){
  if(!s.coast.fixed.includes(0))tangle(c,397,30,t,1.15,true);
  if(!s.coast.fixed.includes(1))tangle(c,180,61,t,1,false)
 }
 for(let i=0;i<44;i++){const u=(i*173+21*t)%430;r(u,11+i%12,9+i%19,1,i%3?'#e1f2db56':'#ffdf9ca8')}
 for(let j=0;j<7;j++){
  const y=-16+14*j;r(x-17,y,34,7,dark);r(x-15,y+1,30,4,wood);r(x-15,y+1,30,2,sand)
 }
 for(const u of [x-17,x+17]){
  r(u-4,-27,8,110,dark);r(u-2,-25,4,104,copper);r(u-2,-24,1,102,sand);
  for(let j=0;j<6;j++)r(u-3,1+j*14,7,2,'#5d392c')
 }
 if(!s.entering){
  const active=near(s);if(active)glow(x,63,42,'#fff28b9f');
  const y=40;
  r(x-99,y,73,17,dark);r(x-99,y,73,1,active?'#ffcf60':'#82efed');
  c.fillStyle=active?'#ffdc6f':'#d9fff6';c.font='11px "Fusion Pixel 12px Proportional SC",sans-serif';c.textAlign='center';
  c.fillText(active?'E 回到栈桥':'木梯 ›',x-62,y+13)
 }
 c.restore()
}
// 银鱼来自本次潜水的实际鱼群。领路鱼可捕捞，签收后剩余的鱼儿散开。
function pilot(f,n,t,post){
 const wave=sin(n*2+t*2.2),phase=.85*t-n;
 const [x,y]=[[317,170],[337,198],[351,226],[372,254],[398,285],[425,311],[386,308],[427,274]][n];
 f.x=x+post.x-458+5*sin(phase)+2*wave;
 f.y=y+post.y-376+4*cos(phase*2)+3*wave;f.dir=1
}
function setPilots(fish,post){
 if(!post)return;
 let i=0;
 for(const f of fish){
  if(f.first||f.caught||f.migrant!=null||f.id!==0||i===8)continue;
  f.lampIndex=i;pilot(f,i++,0,post)
 }
}
function scatter(fish){
 for(const f of fish){
  if(f.lampIndex==null)continue;
  delete f.lampIndex;f.homeX=f.x;f.homeY=f.y;f.phase=0
 }
}
function shine(c,s,t){
 if(!s.post||s.camera>426)return;
 const u=s.post.x-458,v=s.post.y-376;
 c.save();c.translate(round(u),round(v));
 const from=c.createLinearGradient(296,128,453,368);
 from.addColorStop(0,'#a6fff516');from.addColorStop(.57,'#fff9be64');from.addColorStop(1,'#ffd67c17');
 c.strokeStyle=from;c.lineCap='round';c.lineWidth=14;c.beginPath();c.moveTo(293,115);
 c.bezierCurveTo(342,164,352,270,427,314);c.stroke();
 c.strokeStyle='#fffbd578';c.lineWidth=2;
 c.beginPath();c.moveTo(389,306);c.lineTo(428,315);c.lineTo(426,275);c.stroke();
 for(let i=0;i<58;i++){
  const p=(i/58+t*.18)%1;
  const x=round(296+84*p+48*p*p+8*sin(i*6+t)),y=round(121+194*p+7*cos(i*3+t));
  c.fillStyle=i%2?'#fff5b9':'#fcffff';
  c.fillRect(x,y,2,2);
  if(i%7===0){c.fillRect(x-2,y,6,1);c.fillRect(x,y-2,1,6)}
 }
 c.restore()
}
const api={ladder,duration,near,animation,paint,tangle,hanging,pilot,setPilots,scatter,shine};
if(typeof module!=='undefined')module.exports=api;else root.TidePier=api
})(globalThis);
