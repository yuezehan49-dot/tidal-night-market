/* 人物册、失物打捞、街坊小戏共用同一套人物和信物像素。 */
((root)=>{
'use strict';
const {PI,sin,cos,abs,round,min,max}=Math;
const ink='#231c36',brass='#c17138',gold='#ffbd45',cream='#fff3b9',coral='#f44745',mint='#7ff6cf';
const paint=c=>TideMarketArt.paint(c);
function relic(c,k,x,y,t=1,scale=1,phase=3){
 const {sun,r,line,star}=paint(c);
 c.save();c.translate(round(x),round(y));c.scale(scale,scale);
 switch(k){
 case 'king':
  sun(0,0,13,ink);sun(0,0,11,brass);sun(0,-1,10,gold);sun(0,-1,8,ink);
  r(-9,-2,4,6,'#b13242');r(-7,1,15,4,coral);r(6,-6,4,9,coral);r(5,-8,3,4,'#ffa175');
  r(-2,-13,4,18,coral);r(1,-6,7,3,coral);r(-7,-9,4,7,coral);r(-5,-5,6,3,coral);
  r(-1,-13,2,6,'#ffba7c');r(-6,-9,2,2,cream);sun(0,5,4,'#9c2c37');sun(0,4,3,'#f44734');r(-1,2,3,2,cream);break;
 case 'turtle':
  c.rotate(-.16);r(-14,-10,29,23,ink);r(-12,-8,25,19,brass);r(-11,-7,23,16,'#9a5135');r(-8,-9,20,20,cream);
  for(const j of [-8,-5,-2])r(j,-7,1,16,'#edaa59');
  r(-5,-8,17,17,'#8c543b');r(-4,-7,15,14,'#276168');r(-1,-3,9,1,cream);r(0,3,7,1,cream);
  r(-3,10,16,1,'#8c543b');r(6,5,3,10,coral);star(4,0,2,gold);
  for(let i=0;i<3;i++){r(-15,-6+i*6,7,3,ink);r(-14,-6+i*6,5,1,gold)}break;
 case 'keeper':{
  sun(0,-11,5,ink);sun(0,-11,4,gold);sun(0,-11,2,ink);r(-3,-11,7,5,brass);
  sun(0,2,13,ink);sun(0,2,12,brass);sun(0,1,11,gold);sun(0,1,9,ink);sun(0,1,8,cream);
  for(let j=0;j<12;j++){const a=j*PI/6;r(7*cos(a),1+7*sin(a),1,1,brass)}
  line(0,1,-4,-2,ink);line(0,1,1,-5,ink);sun(0,1,1,ink);
  if(phase===3)line(0,1,6*sin(floorSec(t)),1-6*cos(floorSec(t)),coral);
  if(phase<2)for(let i=0;i<16-phase*8;i++){const a=i*23;sun(sin(a)*8,1+cos(a)*9,i%2+1,i%2===0?'#975032':'#3a7869')}
  break
 }
 case 'cat':
  for(const [u,v,a] of [[-10,-4,3],[-4,-9,3],[4,-9,3],[10,-4,3],[0,3,5],[-5,6,4],[5,6,4]]){
   sun(u,v,a+1,ink);sun(u,v,a,gold);sun(u,v-1,1,cream)
  }
  r(-6,2,13,7,gold);break;
 case 'case':
  r(-10,-14,21,29,ink);r(-8,-12,17,25,cream);r(-5,-9,11,2,brass);
  for(let j=0;j<4;j++)r(-5,-4+3*j,11,1,j===2?coral:'#93532e');
  sun(5,8,4,coral);r(3,6,4,4,cream);r(4,7,2,2,coral);break
 }
 c.restore()
}
const floorSec=t=>Math.floor(t)*PI/30;
function face(c,id,x,y,t,scale=1,dir=1){
 const k=TideBonds.portraits[id];
 if(k==='king'||k==='turtle')Art.sea(c,k,x,y-16*scale,dir,t,scale*.88);
 else if(k==='cat'){
  c.save();c.translate(round(x),round(y-3));c.scale(dir*scale,scale);TideRoomArt.cat(c,paint(c),t,0,0);c.restore()
 }else Art.person(c,k,x,y,dir,t,'idle',scale)
}
function portrait(c,id,t){
 const {r,star}=paint(c),w=c.canvas.width,h=c.canvas.height;
 r(0,0,w,h,ink);r(2,2,w-4,h-4,['#235267','#306f77','#294463','#844438'][id%4]||'#38344e');
 if(id<0){
  c.fillStyle='#ffa669';c.textAlign='center';c.font='bold 32px monospace';c.fillText('?',w/2,h*.79);return
 }
 for(let j=0;j<4;j++)star(7+j%2*(w-15),8+35*(j>>1)+3*sin(t+j),1+j%2,'#ffdb7d');
 r(2,h-8,w-4,6,'#101e37');
 face(c,id,w/2,h-5,t,[8,9,10].includes(id)?1.11:1.28)
}
function envelope(c,x,y,scale){
 const {r,line,sun}=paint(c);
 c.save();c.translate(x,y);c.scale(scale,scale);
 r(-16,-11,32,22,ink);r(-14,-9,28,18,cream);
 line(-14,-8,0,2,brass);line(0,2,13,-8,brass);sun(0,2,3,coral);
 r(9,-7,3,4,'#37a993');c.restore()
}
function scene(c,v,g,cue){
 const {r,planks,light}=v,{line,sun,star}=paint(c),{bond:k,act:n,who,index:i}=cue,t=cue.still?1.5:cue.clock;
 const wet=k==='king'&&!n||k==='turtle'&&n!==2,kit=k==='keeper',room=k==='cat'&&!n;
 c.save();
 if(room)TideRoomArt.background(c,v);
 else if(!TidePaint.scene(c,v,wet?'wreck':kit||k==='king'?'kitchen':k==='case'&&n===2?'banquet':'market',t,cue.still))r(0,0,640,360,'#124256');
 r(0,0,640,360,wet?'#011c4070':room?'#10163898':'#190f256e');
 const person=(name,id,x,dir=1,size=2.2,pose='idle')=>{
  if(who===name||who==='全街街坊')light(x,157,68,'#ffdc7354');
  Art.person(c,id,x,203,dir,t+x*.001,pose,size)
 };
 if(wet){
  light(304,127,159,'#4df7db44');Art.diver(c,212,137+6*sin(t),1,t,2.55);
  Art.sea(c,k,423+5*cos(t),126+6*sin(t*1.6),-1,t,2.62);
  if(k==='turtle'&&n===0){
   r(304,118,33,87,ink);r(310,119,19,83,'#407d75');r(287,91,65,62,ink);r(291,95,57,54,'#bd4339');r(294,99,51,3,'#ff8975');
   r(298,106,42,10,ink);envelope(c,319,131,1)
  }else relic(c,k,315,133+4*cos(t),t,1.48);
  for(let j=0;j<27;j++){const x=50+j*19,y=188-(j*27+t*28)%191;r(x,y,3,3,'#e4fffda6');r(x+1,y-1,1,1,'#7feff9')}
 }else{
  planks(53,201,530,23);
  if(kit){
   for(let j=0;j<8;j++){const x=(j*127+t*19)%840-166;r(x,53+j*21,181,14,'#d3fffc22')}
   person('你','hero',209,1,2.36,n===2?'cook':'idle');person('老罗','aunt',419,-1,2.41,n===2&&i===1?'eat':'idle');
   v.table(266,180,110);
   if(n===1)relic(c,k,320,148,t,2.2);
   else{Art.icon(c,n===2?'dish2':'dish0',321,165,2.4);for(let j=0;j<7;j++)r(303+6*j+3*sin(t*3+j),146-(t*24+j*12)%39,4,7,'#ffffcc9c')}
  }else if(k==='king'){
   person('你','hero',198,1,2.35,'cook');TideMarketArt.judge(c,433,202+sin(t*5)*2,t,2.45);v.table(250,183,151);
   if(n===1){
    for(let j=0;j<(i>=3?3:1);j++)Art.icon(c,'dish0',279+j*47,169,2.07);
    if(i>=2)for(const x of [412,440]){light(x,134,19,'#fffca67c');star(x,134,6,cream)}
   }else relic(c,k,323,132+sin(t*2)*4,t,2.32)
  }else if(k==='turtle'){
   person('你','hero',208);Art.sea(c,k,412,161+sin(t*3)*2,-1,t,2.4);
   envelope(c,306,134,2.1);for(let j=0;j<5;j++)star(269+j*24,94+abs(j-2)*4,5+sin(j+t),gold)
  }else if(k==='cat'){
   person('你','hero',171);
   if(!n){
    light(332,118,131,'#6ed3ff62');
    for(let j=0;j<6;j++)relic(c,'cat',246+39*j,173-13*j+6*sin(j*4),t,.69);
    r(280,135,7,42,'#78c96a');line(284,136,318,130,'#72ff98')
   }else{
    if(n===1)person('老陈','carpenter',493,-1);
    r(232,153,123,50,ink);r(237,158,113,42,brass);
    for(let j=0;j<4;j++)r(240+j*27,158,4,42,'#743136');
    face(c,10,296,154,t,2.13);
    for(let j=0;j<3;j++)face(c,10,366+j*43,202,t+j*.5,.92,-1);
    Art.fish(c,1,348,158+4*sin(t),1,t,1.11)
   }
  }else{
   person('老摊主','chef',121);person('你','hero',231,1,2.42);
   if(n===2){
    person('全街街坊','girl',395,-1);person('全街街坊','aunt',472,-1);person('全街街坊','carpenter',543,-1);
    for(let j=0;j<42;j++){const x=60+j*13,y=(23*j+t*20)%223;r(x,y,3,5,[gold,mint,coral][j%3])}
    Art.icon(c,'coin',299,128,3.2)
   }else{
    person('二狗','owner',413,-1,2.45);person('瘦猴','youth',518,-1);
    relic(c,k,321,143,t,2.14)
   }
  }
 }
 c.restore()
}
function recover(c,run,bg,period){
 const {s,range}=run,t=s.steady?.7:s.t,{r,line,star,sun}=paint(c);
 c.save();TideDeepArt.water(c,s.job.depth,bg,t,period);c.translate(32,44);
 const circle=(x,y,radius,col,width=2)=>{
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(round(x),round(y),radius,0,PI*2);c.stroke()
 };
 const light=(x,y,radius,color)=>{
  const a=c.createRadialGradient(x,y,0,x,y,radius);a.addColorStop(0,color);a.addColorStop(1,'#54daff00');c.fillStyle=a;c.fillRect(x-radius,y-radius,2*radius,2*radius)
 };
 let from={x:56,y:129};
 for(let j=0;j<3;j++){
  const a=s.target[j],current=j===s.stage,clear=j<s.stage,col=clear?mint:current?gold:'#c3f4ff7c';
  for(let f=.06;f<.99;f+=.06)r(from.x+(a.x-from.x)*f,from.y+(a.y-from.y)*f,3,2,col);
  from=a
 }
 for(const e of s.eddies){
  for(let j=0;j<3;j++)for(let i=0;i<28;i++){
   const a=i*.105+j*2*PI/3-t*2,d=27-i*.67;r(e.x+cos(a)*d,e.y+sin(a)*d,2,2,i%3?'#82c9ed93':'#d0edff9a')
  }
 }
 for(const [i,a] of s.target.entries()){
  const {x,y}=a,current=i===s.stage,clear=i<s.stage,col=clear?mint:current?gold:'#c3f4ff82';
  if(current){light(x,y,63,'#ffcc5291');circle(x,y,range()+4*sin(t*3),'#ffe9a647',6)}
  circle(x,y,i===2?range():26,col,current?2.8:1.4);
  if(i<2){
   const b=y+3*sin(t*3+i);r(x-2,b-16,4,27,ink);r(x-1,b-16,2,21,cream);r(x+1,b-15,12,8,clear?mint:coral);
   r(x-12,b+3,25,9,ink);r(x-10,b+4,21,6,col);r(x-4,b+4,8,6,cream);
   sun(x-16,b-18,9,ink);c.fillStyle=col;c.font='bold 14px monospace';c.textAlign='center';c.fillText(clear?'✓':i+1,x-16,b-13)
  }else{
   if(s.meal){
    r(x-35,y+22,71,6,'#174667');r(x-30,y+20,53,4,'#5eabb7');
    face(c,8,x+8,y+20,t,1.7,-1);
    c.textAlign='center';c.fillStyle=cream;c.font='bold 13px sans-serif';c.fillText('海王 · 15 m',x,y+43)
   }else relic(c,s.key,x,y,t,1.49);
   star(x+18,y-15,3+sin(t*4)*2,cream);star(x-16,y+16,4+cos(t*4),gold)
  }
 }
 if(s.marker){circle(s.marker.x,s.marker.y,8,mint);star(s.marker.x,s.marker.y,4,mint)}
 const {x,y,dir}=s.p;
 light(x,y,50,'#fffd8880');Art.diver(c,x,y,dir,t,1.41);
 if(s.meal){
  const u=x+dir*14,v=y+9+sin(t*4);
  r(u-4,v-4,9,6,ink);r(u-3,v-3,7,6,gold);r(u-2,v-2,5,5,ink);
  r(u-9,v,19,14,ink);r(u-8,v+1,17,11,'#ab364d');r(u-8,v+1,17,2,coral);
  for(const j of [4,9]){r(u-8,v+j,17,1,gold);r(u-1,v+j,3,3,cream)}
 }
 for(let j=0;j<5;j++)circle(x-dir*16+5*sin(j+t*4),y-11-(j*19+t*23)%57,1+j%2,'#d4ffff9e',1);
 if(s.hold){
  const a=run.anchor();c.lineWidth=6;c.strokeStyle=mint;c.beginPath();c.arc(a.x,a.y,range()-3,-PI/2,s.hold*PI*2-PI/2);c.stroke()
 }
 c.restore()
}
root.TideBondArt={portrait,relic,scene,recover,face}
})(globalThis);
