/* 三种礁壁和潮眼的像素轮廓。只画镜头内的对象，静态模式没有闪烁或镜头位移。 */
((root)=>{
'use strict';
const Run=typeof module!=='undefined'?require('./tideRun'):root.TideRun;
const {round,abs,sin,cos,max,min}=Math;
function paint(c,r,t,cam=0){
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))};
 c.save();
 if(!r.pool)for(let i=1;i<=2;i++){
  const top=60+i*336,alpha=i===1?'#13275824':'#12113e36';
  if(top>cam+360)continue;
  rect(0,top,640,1080-top,alpha);
  if(top<cam-20)continue;
  for(let x=0;x<640;x+=14)rect(x,top+sin(x*.02+t)*2,8,1,'#c5e9fb66');
  rect(285,top-9,70,16,'#082142bb');
  c.fillStyle='#ace9dd';c.textAlign='center';c.font='10px "Fusion Pixel 12px Proportional SC",sans-serif';
  c.fillText(Run.layers[i].name+' '+Run.layers[i].from+'m',320,top+3)
 }
 for(const k of r.rocks){
  if(abs(k.y-cam-180)>k.h+225)continue;
  const s=Run.modes[k.style],w=k.w,h=k.h;
  c.save();c.translate(k.side===1?0:640,k.y);c.scale(k.side,1);
  for(let j=-h;j<h;j+=4){
   const size=round(Run.width(k,j+k.y)/3)*3;
   rect(0,j,size,4,j<0?s[1]:'#092740');
   rect(max(0,size-9),j,min(9,size),4,j<-10?s[2]:'#123e54');
   if(j<0)rect(max(0,size-4),j,min(size,4),3,s[3]);
   if(size>32&&((j+h)%20===0||j===-6))rect(0,j,size*.68,3,'#0826439c')
  }
  for(let i=0;i<5;i++){
   const x=round(w*(i+1)/6),y=-round(h*Math.sqrt(1-x/w))*.93;
   const len=11+(k.shape+i*41)%19;
   rect(x-6,y+2,13,5,s[2]);
   if(k.style===0){
    for(let j=0;j<len;j++)rect(x+sin(j*.15+i)*2,y-j,3,3,s[3]);
    for(const d of [1,-1]){
     rect(x+(d<0?-6:1),y-10,7,3,s[3]);rect(x+d*6,y-17,3,8,s[3]);
     rect(x+d*6-1,y-17,5,3,'#ffe0a3')
    }
   }else if(k.style===1){
    for(let j=0;j<len+10;j++){
     const bend=j*.15*sin(t*1.46+j*.14+i);
     rect(x+bend,y-j,3,2,'#3ab697');
     if(j%7===2)rect(x+bend+(j%2?1:-4),y-j-2,6,3,s[3])
    }
   }else{
    for(let j=0;j<len;j+=2){
     const a=min(5,(len-j)/2),dx=x+j*.2;
     rect(dx-a,y-j,a*2,2,s[2]);rect(dx,y-j,a,2,s[3]);rect(dx+a,y-j,1,2,'#afefff')
    }
   }
  }
  c.restore()
 }
 for(const f of r.flows){
  if(abs(f.y-cam-180)>250)continue;
  for(let n=0;n<13;n++){
   const p=(n*.618+t*.39)%1,b=sin(n*8.9),x=f.x+(p*2-1)*f.side*f.rx*Math.sqrt(1-b*b),y=f.y+b*f.ry*.87+sin(p*6+n)*2;
   rect(x,y,(n%3+2)*3*f.side,1,'#bcf7ec83');
   if(n%3===1){rect(x+13*f.side,y,2,1,'#dcfffea3');rect(x+10*f.side,y-2,3,1,'#dcfffea3');rect(x+10*f.side,y+2,3,1,'#dcfffea3')}
  }
 }
 for(const o of r.nodes){
  if(o.done||abs(o.y-cam-180)>211)continue;
  const x=round(o.x),y=round(o.y+sin(t*2+x)*1.6),sample=o.kind==='sample',
   col=sample?['#ffe292','#90e5ef','#cfb3ff'][o.band]:Run.spots[o.kind][2];
  const g=c.createRadialGradient(x,y,2,x,y,24);
  g.addColorStop(0,col+'a0');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-24,y-24,48,48);
  rect(x-10,y+6,20,4,'#0a3045');rect(x-7,y+5,14,2,col);
  if(sample){
   if(o.band===0){
    for(let j=-3;j<=3;j++){rect(x+2*j,y-6+abs(j),2,10-abs(j),j%2?'#ffad57':col);rect(x+2*j,y-6+abs(j),2,2,'#fff6d1')}
    rect(x-3,y+3,6,3,'#f9b872')
   }else for(let j=-1;j<=1;j++){
    const h=11-abs(j)*5;rect(x+5*j-2,y-h,5,h+5,col);rect(x+5*j-1,y-h-2,3,h+2,'#edfaff');
    rect(x+5*j,y-3,2,7,o.band===2?'#765fcf':'#0e97ae')
   }
  }else{
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    rect(x+cos(a)*13-1,y+sin(a)*13-1,2,2,col)
   }
   if(o.kind==='air'){
    rect(x-2,y-7,4,13,col);rect(x-6,y-2,12,4,col);
    for(let i=0;i<4;i++)rect(x+4*sin(t+i*2),y-10-(i*6+t*14)%24,2,2,'#d4ffff')
   }else if(o.kind==='quiet'){
    for(let i=-1;i<=1;i++){rect(x+4*i-1,y-5+abs(i)*3,3,9-abs(i)*3,col);rect(x+i*6-1,y-7+abs(i)*3,3,3,'#edffad')}
   }else if(o.kind==='stream'){
    for(let i=-4;i<=4;i++)for(const k of [-5,1])rect(x+k+5-abs(i),y+i,2,1,col)
   }else{rect(x-5,y-4,10,9,col);rect(x-3,y-8,6,3,col);rect(x-1,y-2,2,6,'#a05729')}
  }
  const u=x+9,v=y-9;
  rect(u-2,v,5,1,'#fffde2');rect(u,v-2,1,5,'#fffde2')
 }
 c.restore()
}
function plot(c,r,marker){
 c.save();
 for(const k of r.rocks){
  c.fillStyle=Run.modes[k.style][1];
  for(let j=-k.h;j<k.h;j+=6){
   const {x,y}=marker({x:k.side===1?0:640,y:k.y+j});
   c.fillRect(round(x),round(y),round(k.side*Run.width(k,k.y+j)*242/640),2)
  }
 }
 for(const f of r.flows){
  const {x,y}=marker(f);c.fillStyle='#99faea8c';
  for(let i=-3;i<=3;i++)c.fillRect(round(x+(3-abs(i))*f.side),round(y+i),2,1)
 }
 c.restore()
}
function pins(c,r,marker){
 for(const o of r.nodes){
  if(o.done)continue;
  const {x,y}=marker(o);c.fillStyle='#102b45';c.fillRect(round(x)-5,round(y)-5,10,10);
  c.fillStyle=o.kind==='sample'?'#ffcc70':'#8ffff2';
  for(let j=-4;j<=4;j++){const w=4-abs(j);c.fillRect(round(x)-w,round(y+j),w*2+1,1)}
  if(o.kind!=='sample'){c.fillStyle='#0c4851';c.fillRect(round(x)-2,round(y),5,1);c.fillRect(round(x),round(y)-2,1,5)}
 }
}
const api={paint,plot,pins};
if(typeof module!=='undefined')module.exports=api;else root.TideRunArt=api
})(globalThis);
