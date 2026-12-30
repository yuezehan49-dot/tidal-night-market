/* 第四章互动镜头。动作时间和潜水物理解耦，对话期间氧气、捕捞与追踪均停下。 */
window.TideSeaStory=(()=>{
'use strict';
const {sin,cos,round,max,min,abs,PI}=Math;
const active=id=>['4.1','4.1-挂灯','4.2','4.3','4.3-验图'].includes(id);
const ease=t=>{const p=max(0,min(1,t));return p*p*(3-2*p)};
const map=new Image();map.src='art/pipeline.jpg';
function loop(c,x,y,s,t,drift){
 c.save();c.translate(round(x),round(y));c.rotate(drift);
 c.lineWidth=max(1,round(1.7*s));c.strokeStyle='#b4ebf0df';
 for(let i=0;i<6;i++){
  const n=i%3,a=round((n-1)*7*s),b=round(((i>2?1:-1)*3.45+sin(t*5+i)*.52)*s);
  c.beginPath();c.ellipse(a,b,3.6*s,3.2*s,0,0,PI*2);c.stroke();
  c.fillStyle='#ffffffd9';c.fillRect(a-2*s,b-3*s,3*s,1.1*s)
 }
 c.restore()
}
function tangled(c,x,y,t,steady){
 const spin=steady?0:t*5.5,dx=3*sin(spin),dy=1.7*cos(spin);
 Art.sea(c,'king',x+dx,y+dy,cos(spin)>=0?1:-1,t,1.23);
 loop(c,x-10*cos(spin),y-15+dy,.85,t,.32+sin(spin)*.55)
}
function dock(c,v,t,steady){
 const {r,light,star}=v;
 c.save();
 if(!TidePaint.scene(c,v,'market',t,steady))r(0,0,640,360,'#192653');
 r(0,0,640,360,'#12244380');
 const sea=c.createLinearGradient(0,132,0,330);
 sea.addColorStop(0,'#15466d');sea.addColorStop(.36,'#0d3556');sea.addColorStop(1,'#08192b');
 r(0,134,640,226,sea);
 for(let i=0;i<6;i++){
  const x=i*120-30;
  r(x-3,132,30,124,'#0b2138');r(x+1,133,19,124,'#203552');r(x+17,133,3,124,'#445a6a');
  for(let j=0;j<4;j++)r(x-5,145+4*j,34,3,'#806059')
 }
 for(let i=0;i<170;i++)r((i*37+12*sin(t*i*.01+i))%640,149+i*73%83,5+i%21,1,i%5?'#ffffff27':'#fcd77877');
 r(0,114,640,25,'#201b37');r(0,122,640,8,'#813f38');r(0,122,640,3,'#cc7038');
 for(let x=0;x<640;x+=29){r(x+1,112,28,9,'#a95035');r(x+1,113,28,3,'#e7a75a');r(x+2,117,2,2,'#603739')}
 // 红棚门柱和吊灯。
 for(const x of [195,425]){
  r(x-9,0,18,123,'#3f2033');r(x-7,0,12,122,'#914035');r(x-6,0,3,119,'#ef9763');
  for(let j=0;j<3;j++)r(x-10,93+6*j,21,4,'#553448')
 }
 r(155,0,312,23,'#471e32');
 for(let i=0;i<21;i++){
  const x=157+i*14.5;
  r(x,0,14,25,i%2?'#c7482f':'#932536');r(x+1,24,12,4,'#f77732');r(x+1,6,12,3,'#d75237')
 }
 r(370,25,2,35,'#3e2536');
 const p=steady?1:ease(t/.85),u=371+2*sin(t*1.8),y=63+(1-p)*24;
 Art.person(c,'hero',310,117,1,t,'idle',1.83);
 light(u,y,53+p*48,'#ff96249c');Art.icon(c,'lamp',u,y,3.3);
 light(u,y,12+13*p,'#fff9ada6');
 light(365,175,130,'#fff4a333');
 for(let j=0;j<50;j++){
  const b=165+j;
  r(357+17*sin(j*8+t),b,6+j%18,1,j%4?'#ffdc793c':'#ffeea97c')
 }
 for(let j=0;j<15;j++){
  const a=t*.72+j*PI*2/15,spread=112+62*(1-p),x=354+spread*sin(a),y=185+21*cos(a)+3*sin(4*a+t);
  light(x,y,19,'#a6fbffd6');Art.fish(c,0,x,y,cos(a)>0?1:-1,t+j,.69);
  if(j%3===0)star(x+6*sin(a),y-10,'#fff7ae',2)
 }
 c.restore()
}
// 同一排铁管来自救援场景。首见只亮灯，取到旧图后才能沿红漆管追查。
function outfall(c,v,cue,t){
 const {r,light,star}=v,match=cue.id==='4.3-验图',still=cue.still;
 const p=still?1:ease(t/.78),y=round(141+(still?0:4*sin(t*1.37)));
 const x=round(152+59*p),bulb=x+98,tip=y-40;
 r(0,0,640,360,'#07112c6b');
 for(let n=0;n<40;n++){
  const drift=(n/40+t*.019)%1;
  r((n*89+42+5*sin(t+n))%644,226*(1-drift),n%3+1,1,n%2?'#5ce7e988':'#cee7e684')
 }
 if(!match){
  light(x,y,145,'#4075e790');Art.angler(c,x,y,1,t,2.5);
  light(bulb,tip,47+20*p,'#fff9a0cb');
  Art.diver(c,71,85+(still?0:3*sin(t)),1,t,1.53);
  for(let i=0;i<6;i++){
   const u=(i/6+t*.33)%1;
   r(86+sin(t*2+i)*4,71-80*u,2+i%3,2+i%3,'#c2fcffca')
  }
 }else{
  const w=304,h=171,mx=42,my=27;
  r(mx-7,my-7,w+14,h+16,'#111b36');r(mx-5,my-5,w+10,h+10,'#e99953');
  r(mx-3,my-3,w+6,h+6,'#ffeab8');
  if(map.naturalWidth)c.drawImage(map,mx,my,w,h);
  for(const [tx,ty] of [[mx,my],[mx+w,my],[mx,my+h],[mx+w,my+h]]){
   r(tx-4,ty-4,9,10,'#56283d');r(tx-3,ty-3,7,7,'#ffad47');r(tx-2,ty-2,4,3,'#fff8b9')
  }
  const pins=[[mx+63,my+131],[mx+155,my+86],[mx+230,my+46]];
  const [ax,ay]=pins[0],[bx,by]=pins[2];
  for(let j=0;j<=27*p;j++){
   const u=j/27,px=ax+(bx-ax)*u,py=ay+(by-ay)*u;
   r(px-1,py-1,3,3,'#fff59a')
  }
  for(let i=0;i<3;i++){
   const [tx,ty]=pins[i];if(p<i/2)break;
   light(tx,ty,18,'#ffd252c9');r(tx-4,ty-4,9,9,'#6d2430');r(tx-3,ty-3,7,7,'#ff6f33');star(tx,ty,'#fffbc4',2)
  }
  const n=still?1:(t*.84)%1;
  star(ax+n*(bx-ax),ay+n*(by-ay),'#fffbe0',4)
 }
 c.save();c.translate(0,-823);
 TideRescue.pipes(c,{x:match?311:bulb-39,y:823+(match?73:tip)+16,hp:0,timer:1.4},t,false,true,false);
 c.restore();
 if(match)for(let j=0;j<3;j++){
  const [ex,ey]=[[522,74],[477,125],[536,169]][j];
  const q=ease((t-.48-.12*j)/.45);
  if(still||q>.5){light(ex,ey,29,'#ff743d95');star(ex-5,ey-5,'#fff5ae',4)}
 }
}
function show(c,v,cue){
 const {r,light,star}=v;
 const {id,index:i,brief,still}=cue;
 const t=still?1.85:cue.clock;
 if(id==='4.1-挂灯'){dock(c,v,t,still);return}
 c.save();
 if(!TidePaint.scene(c,v,'wreck',t,still))r(0,0,640,360,'#073b67');
 r(0,0,640,360,'#091d3c57');
 if(id==='4.3'||id==='4.3-验图'){outfall(c,v,cue,t);c.restore();return}
 const h=still?0:sin(t*1.7)*5;
 if(id==='4.1'){
  const theta=still?0:t*(i===0?6.8:3.8),caught=i<2;
  const x=388+(caught?12*sin(theta):0),y=126+h;
  const turn=i===0&&cos(theta)<0?1:-1;
  light(x,y,121,'#43d3e595');
  Art.sea(c,'king',x,y,turn,t,3.65);
  const pull=i===0?0:i===1?.34:.34+.66*ease(t/.83);
  if(i<3){
   const ax=x-turn*23-114*pull,ay=y-37-17*pull;
   loop(c,ax,ay,2.38,t,.4*cos(theta)+pull*.84);
   for(let k=0;k<7;k++){const b=(t*.43+k/7)%1;r(ax+22*sin(k+t),ay-b*102,2+k%3,2+k%3,'#b1f8f6be')}
  }
  const hand=i===0?174:i===1?278:213;
  Art.diver(c,hand,134-h,1,t,1.98);
  if(i===2){light(x-5,65,41,'#ffe978af');star(x-13,53,'#fffaca',4)}
 }else{
  const opening=brief?i>=2:i>=4;
  const signing=brief?i>=1:i>=2;
  const x=opening?527:403+(signing?0:24*(1-ease(t*1.3))),y=136+h;
  light(x,y,121,'#8dfff899');
  Art.sea(c,'turtle',x,y,-1,t,3.3);Art.diver(c,opening?119:201,129-h,1,t,1.85);
  if(signing&&!opening){
   const u=354-110*ease(t*.85),a=128-21*sin(ease(t*.85)*PI);
   light(u,a,42,'#fffacbb4');
   r(u-20,a-14,41,27,'#52283f');r(u-18,a-12,37,23,'#fff0ac');
   for(let k=0;k<=18;k++){r(u-18+k,a-12+k*.64,2,2,'#b57740');r(u+18-k,a-12+k*.64,2,2,'#b57740')}
   r(u-4,a-3,9,8,'#9e3542');r(u-2,a-2,4,3,'#ff8553')
  }
  if(opening&&map.naturalWidth){
   const h=144,w=round(h*map.naturalWidth/map.naturalHeight),x=320-round(w/2),y=37;
   r(x-6,y-6,w+12,h+12,'#152439');r(x-4,y-4,w+8,h+8,'#ffcf7e');c.drawImage(map,x,y,w,h);
   star(x+4,y+2,'#fff7bc',3)
  }
 }
 c.restore()
}
return {active,tangled,show,map}
})();
