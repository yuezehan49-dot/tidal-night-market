/* 航路、浮标和可交互物件。场景与目标保留各自的坐标。 */
window.TideChart=(()=>{
'use strict';
const {sin,cos,abs,round,PI,max,min,hypot}=Math;
const dark='#122039',paper='#fff2b1',red='#f05b35',sky='#77f6e0';
function primitives(c){
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))};
 const line=(x,y,a,b,k,col)=>{const n=max(1,Math.ceil(max(abs(x-a),abs(y-b))));for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,k,k,col)};
 const dot=(x,y,k,col)=>{for(let d=-k;d<=k;d++){const u=round(Math.sqrt((k+.25)**2-d*d));rect(x-u,y+d,2*u+1,1,col)}};
 return {rect,line,dot}
}
function parcel(c,o,y,t,highlight=false){
 const {rect:r,line,dot}=primitives(c);
 c.save();c.translate(round(o.x),round(y));const ink='#303451';
 const g=c.createRadialGradient(0,0,5,0,0,38);g.addColorStop(0,highlight?'#ffea70ab':'#72eeffa6');g.addColorStop(1,'#3beeff00');r(-40,-40,80,80,g);
 if(o.skin==='glass'){
  dot(0,3,10,dark);dot(0,3,8,'#54cdcc');dot(1,4,6,'#216c91');
  r(-5,-10,10,7,dark);r(-3,-9,6,5,sky);r(-5,-12,10,5,dark);r(-3,-11,6,3,'#fcad45');
  r(-6,0,11,8,paper);r(-3,2,5,1,red);r(-3,5,5,1,red);r(-6,-2,3,2,'#ffffff')
 }else if(o.skin==='post'){
  r(-3,5,6,15,dark);r(-1,7,2,12,'#fdc660');r(-13,-10,26,23,dark);r(-10,-13,20,24,dark);
  r(-11,-8,22,18,red);r(-9,-11,18,6,'#ff7932');r(-8,-6,16,4,dark);r(-7,-7,14,1,paper);
  r(-6,1,12,7,paper);line(-6,1,0,5,1,red);line(0,5,5,1,1,red)
 }else if(o.skin==='bell'){
  Art.icon(c,'lamp',0,0,1.7);r(-11,5,23,4,dark);r(-10,6,21,2,'#ffd564');dot(1,10,2,'#ffb74e');
  for(const a of [-1,1])for(let i=0;i<3;i++)r((13+i*3)*a,-3+i,1,8-i*2,paper)
 }else if(o.skin==='mesh'){
  for(let j=-12;j<=12;j+=4){line(j,-10,j+4,12,2,dark);line(-14,j,15,j-2,1,paper)}
  r(-16,-14,33,4,dark);for(let j=-14;j<=14;j+=7)dot(j,-12,2,red);
  r(-3,-4,4,4,'#fafbef');r(4,-4,4,4,'#fafbef');r(-2,-3,2,2,ink);r(5,-3,2,2,ink)
 }else if(o.skin==='weight'){
  dot(0,-8,6,dark);dot(0,-8,4,'#86a8ac');dot(0,-8,2,dark);
  for(let j=0;j<13;j++){const w=7+round(j/2);r(-w,j-4,2*w+1,1,dark);r(2-w,j-3,w*2-4,1,'#5f7885')}
  r(-12,8,25,3,dark);r(-7,2,14,1,paper)
 }else{
  r(-2,-14,4,26,dark);dot(0,-14,4,red);dot(0,-15,2,paper);
  for(let j=0;j<10;j++){let w=4+round(j*.55);r(-w-2,j-7,2*w+4,1,dark);r(-w,j-7,2*w,1,j<3||j>6?red:paper)}
  r(-14,2,28,7,dark);r(-12,3,24,3,'#f0762d');r(-1,9,2,7,paper)
 }
 const lineY=-19+2*sin(t*4);
 for(let i=0;i<4;i++)r(i-4,lineY+i,8-2*i,1,highlight?paper:sky);
 c.restore()
}
function draw(c,t,visited,point){
 c.clearRect(0,0,640,360);
 const {rect:r,line,dot}=primitives(c);
 function bez(q){
  const [a,b,d,e,f,g]=q;
  return u=>[a*(1-u)**2+2*u*(1-u)*d+f*u*u,b*(1-u)**2+2*u*(1-u)*e+g*u*u]
 }
 const mail=bez([205,201,263,149,392,134]),clean=bez([243,270,340,335,468,267]);
 for(const [index,path] of [mail,clean].entries()){
  const bright=visited||point===index;
  for(let i=0;i<28;i++){const [x,y]=path(i/28);dot(x,y,2,'#09273f9a');dot(x,y,1,bright?'#fff597':'#fffff1ba')}
  const u=((t/19+index*.42)%2),p=u<1?u:2-u;
  const [x,y]=path(p);boat(c,x,y+sin(t*3),u<1?1:-1,t,1,index?'#4bd5af':'#ff6034')
 }
 for(let i=0;i<50;i++){
  const x=238+(i*59)%180,y=169+(i*19)%112;
  if(sin(t*2+.75*i)>.7){r(x-3,y,7,1,'#9cfffaaa');r(x,y-1,1,3,paper)}
 }
}
function boat(c,x,y,dir,t,k,col){
 c.save();c.translate(round(x),round(y));c.scale(dir*k,k);
 const {rect:r,line}=primitives(c);
 for(let i=0;i<5;i++)r(-16-i*3,2+3*sin(t*6+i*.7),3+i,1,'#fcffdbce');
 r(-7,-13,2,13,dark);r(-13,-13,8,5,col);r(-10,-6,13,8,dark);r(-8,-5,9,4,paper);r(-6,-4,2,2,'#0d70a3');r(-2,-4,2,2,'#0d70a3');
 for(let i=0;i<6;i++){r(-12+i,i,27-2*i,1,dark);if(i<4)r(-10+i,i,23-2*i,1,i<2?paper:col)}
 c.restore()
}
return {parcel,draw,boat}
})();

