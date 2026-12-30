/* 幕间沿用码头角色和原场景。物件只在镜头里运动，不参与经营交易。 */
window.TideInterludeArt=(()=>{
'use strict';
const {sin,cos,min,max,PI}=Math,Art=window.Art;
function draw(c,v,cue){
 const {interlude:n,who,index:i,variant,still}=cue;
 const {r,planks,light,steam,table}=v,t=still?2.46:cue.clock;
 const plate=['','kitchen','market',i<2?'loft':'wreck','storm','banquet'][n];
 const actor=(name,x,y,d=1,s=2.25,act='idle')=>{
  const front=who===name;
  if(front)light(x,y-55,86,'#fff2a157');
  v.person(TideActs.roles[name],x,y,d,t+x*.01,act,s+(front?.11:0))
 };
 const wood=(x=53,w=534)=>{planks(x,201,w,15);r(x,218,w,8,'#190c2b9e')};
 c.save();
 if(plate==='loft')TideRoomArt.background(c,v);
 else if(!TidePaint.scene(c,v,plate,t,still))r(0,0,640,360,'#1c314a');
 const grad=c.createLinearGradient(0,0,0,350);
 grad.addColorStop(0,'#1711271c');grad.addColorStop(.55,n===2?'#071e39b0':'#170c2aad');grad.addColorStop(1,'#130f23d0');
 r(0,0,640,360,grad);
 if(n===1){
  wood(90,467);actor('你',202,201);
  if(i>0)actor('老摊主',403+max(0,.47-t)*(i===1?58:0),201,-1);
  if(i>=4){
   const x=494+(i===4?max(0,.49-t)*124:0);
   actor('老陈',x,199,-1,2.01);
   r(x-30,111,6,85,'#572f34');r(x-29,113,4,81,'#f3b556');
   for(let j=0;j<11;j++)r(x-29,119+j*7,j%2?2:3,1,'#542938')
  }
  table(241,180,120);light(303,160,69,'#ffc84c3d');
  for(let j=0;j<4;j++){
   const u=i===0?min(1,max(0,(t-j*.18)*3)):1;
   if(u>0)Art.icon(c,'coin',264+25*j,169-41*(1-u)**2-5*sin(u*PI*3),1.57)
  }
 }else if(n===2){
  wood();actor('你',134,201);actor('老摊主',228,201,-1,2.07);
  for(let j=0;j<3;j++){
   const x=321+j*102,y=53+(j%2)*14;
   r(x-1,0,3,y,'#152436');r(x-11,y-6,23,9,'#2e4c62');r(x-8,y+3,17,8,'#d7fff9');
   light(x,y+9,55+sin(t*2+j)*4,'#e3ffffc9');
   c.fillStyle='#bdffff29';c.beginPath();c.moveTo(x-8,y+9);c.lineTo(x+8,y+9);c.lineTo(x+44,202);c.lineTo(x-47,202);c.fill()
  }
  if(i>=3){
   const u=i===3?min(1,t*.63):1;
   actor('老周',324+68*u,199,u>.65?-1:1,1.91,u<1?'walk':'idle');
   actor('阿海',546-90*u,202,u>.65?1:-1,1.94,u<1?'walk':'idle')
  }
 }else if(n===3&&i<2){
  wood(98,446);actor('你',178,201);table(230,179,228);
  Art.icon(c,'bowl',267,166,2.1);
  const a=i?min(1,t*2.8):0,x=353-a*46,y=167-sin(PI*a)*29;
  light(x,y,39,'#e44f225d');
  r(x-13,y-9,26,20,'#461f25');r(x-11,y-7,22,16,'#b04b27');r(x-6,y-3,12,9,'#341d20');
  r(x-9,y-7,15,3,'#f7a642');r(x-2,y-5,4,13,'#d16535');
  if(i===1){
   c.save();c.translate(406,176);c.scale(-1.95,1.95);TideRoomArt.cat(c,v,t,0,0,a<1?.83:0);c.restore()
  }
 }else if(n===3){
  r(0,0,640,360,'#07163365');
  for(let j=0;j<3;j++){
   const u=(t*.43+j/3)%1;
   c.lineWidth=2;c.strokeStyle='rgba(163,241,255,'+(.58*(1-u))+')';
   c.beginPath();c.ellipse(366,148,54+u*181,14+u*54,0,0,2*PI);c.stroke()
  }
  light(361,139,83,'#8cdffc45');
  for(let j=0;j<17;j++){
   const y=177-((t*(16+j%4)+j*53)%144);
   r(357+17*sin(t*.9+j)+8*cos(j*3),y,2+j%2,2+j%2,'#befbffa8')
  }
  if(i===3){wood(43,189);actor('你',149,201)}
 }else if(n===4){
  wood(49,332);actor('你',119,201);actor('老摊主',315,201,-1);table(162,177,115);
  const a=i===0?min(1,t*1.23):1,x=249-a*60;
  light(x,148,64,'#feb25477');Art.icon(c,i?'bowl':'dish3',x,163,2.33);steam(x,149,t,i?2:6)
 }else{
  wood();actor('老陈',145,201,1,2.06);actor('老罗',238,201,1,2.04);
  if(variant==='crew')actor('阿涛',384,201,-1,2.04);
  actor('你',494,201,-1,2.25);
  for(let j=0;j<5;j++){
   table(125+80*j,182,65);
   Art.icon(c,'bowl',157+j*80,171,1.51)
  }
  for(let j=0;j<5;j++){
   const x=125+92*j,y=40+sin(j*.9)*13;
   r(x,0,2,y,'#582a39');light(x,y+11,42+sin(t+j)*3,'#ffbd52ad');
   Art.icon(c,'lamp',x,y+11,1.74)
  }
  if(i>=2){const u=(t*.52)%1;Art.fish(c,0,519+86*u,201-56*sin(u*PI),1,t,1.72)}
 }
 c.restore()
}
return {draw}
})();
