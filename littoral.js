/* 岸线与登船台的像素绘制工具。静态地标只在进场时画一次。 */
((root)=>{
'use strict';
const {min,max,abs,round,cos,sin,sqrt,PI,ceil,floor}=Math;
const ink='#201e37',wine='#612f38',brass='#eca94d',ivory='#fff3c3',tar='#172e46';
function paint(c){
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))};
 function line(x,y,X,Y,color,w=1){
  const n=max(1,ceil(max(abs(X-x),abs(Y-y))));
  for(let j=0;j<=n;j++)r(x+(X-x)*j/n,y+(Y-y)*j/n,w,w,color)
 }
 function oval(x,y,w,h,col){
  h=max(1,round(h));for(let j=-h;j<=h;j++){
   const dx=round(w*sqrt(max(0,1-(j/(h+.23))**2)));r(x-dx,y+j,2*dx+1,1,col)
  }
 }
 function poly(a,color){
  let top=1e5,bottom=-1e5;
  for(let i=1;i<a.length;i+=2){top=min(top,a[i]);bottom=max(bottom,a[i])}
  for(let y=ceil(top);y<ceil(bottom);y++){
   const xs=[];
   for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
    const l=a[i+1],h=a[j+1];if((l>y)===(h>y))continue;
    xs.push(round(a[i]+(y-l)/(h-l)*(a[j]-a[i])))
   }
   xs.sort((a,b)=>a-b);
   for(let k=1;k<xs.length;k+=2)r(xs[k-1],y,xs[k]-xs[k-1]+1,1,color)
  }
 }
 function glow(x,y,w,color){
  const g=c.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  r(x-w,y-w,2*w,2*w,g)
 }
 function log(x,y,w,h,dir=0){
  r(x-1,y-1,w+2,h+2,ink);r(x,y,w,h,wine);
  r(x,y,w-1,h-1,'#965033');
  if(dir){
   r(x,y,w,1,'#ffca75');r(x+2,y+2,w-3,1,'#b06a3a');
   for(let j=0;j<w/11;j++)r(x+j*11,y+h-2,min(7,w-j*11),1,'#6a3b37')
  }else{
   r(x,y,2,h,'#f7b561');r(x+3,y,1,h,'#bb7448');
   for(let j=0;j<h/9;j++)r(x+w-3,y+j*9,1,min(6,h-j*9),'#6a3b37')
  }
 }
 function brassBar(x,y,w,h){
  r(x-1,y-1,w+2,h+2,ink);r(x,y,w,h,'#b2592e');r(x+1,y,w-2,max(1,h-2),brass);
  r(x+2,y,w-6,1,ivory);r(x+3,y+2,1,1,'#82402a');r(x+w-4,y+2,1,1,'#82402a')
 }
 function rope(x,y,X,Y,fall,col='#ffe196'){
  const n=max(2,round(abs(X-x)));
  for(let j=0;j<=n;j++){
   const a=j/n,h=y+(Y-y)*a+4*fall*a*(1-a);
   r(x+(X-x)*a,h,1,3,ink);r(x+(X-x)*a,h,1,1,j%4===1?'#ab6751':col)
  }
 }
 function lantern(x,y,t,lucky=false){
  const k=round(sin(2*t+x)*2);
  line(x,y,x+k,y+6,ink);x+=k;y+=13;
  r(x-2,y+8,5,2,ink);r(x+k-1,y+10,2,5,'#c73235');
  oval(x,y,7,8,ink);oval(x,y,6,7,lucky?'#167681':'#b63631');
  oval(x-1,y-1,4,6,lucky?'#5de8df':'#ff942f');
  r(x-3,y-5,2,6,ivory);r(x-4,y-9,9,2,ink);r(x-3,y-8,7,1,brass);
  r(x-4,y+6,9,2,ink);r(x-3,y+6,7,1,brass);
  r(x-5,y+3,11,1,'#9937337d');r(x-5,y-3,11,1,'#fffaab9c')
 }
 function flag(x,y,w,h,t,col='#e85639',sign=1){
  for(let j=0;j<w;j++){
   const sway=round(2.9*sin(j*.19-t*4.4)*j/w),a=x+sign*j,b=y+sway;
   const length=max(1,round(h*(1-j/w)));
   r(a,b,1,length,ink);r(a,b+1,1,max(1,length-2),col);
   if(j<w*.75)r(a,b+1,1,1,ivory);
   if(j>3&&j<8&&length>6)r(a,b+length/2-1,1,3,ivory)
  }
 }
 const star=(x,y,col=ivory,size=2)=>{r(x-size,y,1+2*size,1,col);r(x,y-size,1,1+size*2,col);r(x,y,1,1,'#fff')};
 return {r,line,oval,poly,glow,log,brassBar,rope,lantern,flag,star}
}
function layer(w,h,draw){
 const b=document.createElement('canvas');b.width=w;b.height=h;
 const c=b.getContext('2d');c.imageSmoothingEnabled=false;draw(paint(c),c);return b
}
function wind(c,p,t,sky){
 for(let j=0;j<6;j++){
  const x=round(((t*(17+j)+93*j)%800)-80),y=round(67+sin(t*1.2+j)*6+j%3*9);
  const wing=round(sin(6*t+j)*4);
  for(let d of [-1,1]){
   p.line(x,y,x+d*3,y-2+wing,sky,1);p.line(x+d*3,y-2+wing,x+d*7,y-1+2*wing,sky,1)
  }
 }
}
function sea(c,p,pic,period,t,scroll=0){
 const night=period==='night';
 if(pic?.naturalWidth)c.drawImage(pic,-round(scroll*.09),0,688,380);
 else{p.r(0,0,640,130,'#9adaed');p.r(0,130,640,230,'#216d8c')}
 if(night){
  const d=c.createLinearGradient(0,0,0,264);
  d.addColorStop(0,'#051936f0');d.addColorStop(.51,'#0f27579e');d.addColorStop(1,'#1019426e');p.r(0,0,640,360,d);
  for(let i=0;i<48;i++){const x=(i*117+70)%641,y=(i*137)%88;
   p.r(x,y,1,1,'#affffe');if(sin(i*7+t)>.9&&i%3===0)p.star(x,y,'#c3d6e7',1)}
  const x=345-round(scroll*.09);
  p.glow(x,78,53,'#ffebba90');p.oval(x,78,16,16,'#fff2c0');p.oval(x-4,73,4,3,'#f8dcaad9')
 }else wind(c,p,t,period==='day'?'#365977':'#4c3450');
 for(let i=0;i<91;i++){
  const y=144+(i*1949)%216,x=((i*37)%641)+8*cos(t+i);
  const k=sin(i*3.14+t*1.9+x*.8);
  if(k<0)continue;
  p.r(x,y,1+k*7,1,night?'#aeeafc79':'#edfcf791');if(k>.987)p.star(x+1,y,'#ffecc5',2)
 }
}
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
root.TidePierPaint={ink,wine,brass,ivory,tar,paint,layer,wind,sea,random}
})(globalThis);
