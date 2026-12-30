/* 长桌试演只绘制临时来客。正式宴席、货币和收件簿都留在原旅程。 */
window.TideRepriseArt=(()=>{
'use strict';
const {round,sin,cos}=Math;
function ricebox(c,v,x,y,s=1){
 c.save();c.translate(round(x),round(y));c.scale(s,s);const {r}=v;
 r(-13,-7,26,17,'#36243b');r(-11,-5,22,13,'#7791aa');r(-9,-5,17,10,'#bfdbca');
 r(-8,-11,16,6,'#342742');r(-6,-9,12,4,'#ffe7a5');r(-4,-7,8,2,'#843e32');
 r(-14,-5,28,6,'#45263a');r(-12,-4,24,3,'#f3df9b');
 r(-10,2,20,2,'#8a4b2d');r(-2,-4,4,11,'#c34c32');r(-2,0,4,3,'#ffe67f');c.restore()
}
function pepper(c,v,x,y,s=1){
 c.save();c.translate(round(x),round(y));c.scale(s,s);const {r}=v;
 r(-7,-8,14,17,'#2c2142');r(-5,-7,10,14,'#9d203b');r(-4,-4,8,9,'#ed5423');r(-4,-5,2,8,'#ffcf83');
 r(-8,-12,16,6,'#402238');r(-6,-11,12,3,'#ffcc57');r(1,2,2,1,'#ffc272');c.restore()
}
function supper(c,v,g,t,id=''){
 v.port(g,t,false,1,null,true);
 if(g.reunion)ricebox(c,v,236,181,.86);
 if(!id)return;
 const pair=g.family==='挪碗'?[140,179]:g.family==='skip'?[105,226]:[130,202];
 const x=id==='52cat'?550:['52friends','52hired'].includes(id)?486:
  ['52hot','52light','52none'].includes(id)?406:Math.round((pair[0]+pair[1])/2);
 const y=id==='52cat'?155:124;
 v.light(x,y,41,'#fdd65960');
 const key=id==='52cat'?'fish0':id==='52hired'?'net':id==='52straight'?'coin':id==='52hot'?'dish5':
  id==='52cover'?'dish4':id==='52none'?'lamp':'bowl';
 const h=round(y+2*sin(t*3));
 v.r(x-16,h-15,32,29,'#0b2341');v.r(x-14,h-13,28,25,'#ffdf94');v.r(x-12,h-11,24,21,'#245366');
 for(let j=0;j<6;j++)v.r(x-5+j,h+14+j,11-2*j,1,'#ffde93');
 if(id==='52sent')ricebox(c,v,x,h,.72);
 else if(id==='52light')pepper(c,v,x,h,.89);
 else if(id==='52cat')Art.fish(c,0,x,h,-1,t,.83);
 else Art.icon(c,key,x,h,1.19);
 v.star(x+18,h-9,'#fff4ac',2)
}
function preview(canvas,scene){
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 supper(c,TideArt.ctx(c),scene,2.7)
}
function tower(c,v,t,id){
 const {r,light,planks,steam,star}=v;
 const hot=id.endsWith('香辣')||id==='34hot',served=id!=='3.4',later=id.startsWith('34');
 c.clearRect(0,0,640,360);
 const bg=c.createLinearGradient(0,0,0,265);bg.addColorStop(0,'#10163c');bg.addColorStop(.46,'#224464');bg.addColorStop(.58,'#df7b5b');bg.addColorStop(.61,'#20436a');bg.addColorStop(1,'#168990');
 r(0,0,640,360,bg);
 for(let j=0;j<100;j++)r(j*117%640,j*19%103,1+j%2,1,j%2?'#e9ceae':'#6cb4c1');
 for(let j=0;j<104;j++)r(j*83%642+8*sin(j+t),164+j*7%54,j%13+3,1,j%4?'#62ced166':'#e68a4f69');
 const beam=round(140*cos(t*.57));
 for(let i=0;i<140;i++){
  const x=338+beam*i/140,dy=i*.16;
  r(x-1,88-dy,3,1+2*round(dy),'#fff4af18')
 }
 for(let j=0;j<69;j++){
  const s=10+Math.floor(j/8);
  r(338-s,98+j,s*2,1,'#141f3a');r(341-s,98+j,s*2-6,1,j<17||j>45?'#f4cb94':'#ad4143');
  r(338,98+j,Math.max(1,s-4),1,'#3e324f62')
 }
 r(321,94,34,6,'#231f40');r(327,77,22,18,'#451f3f');r(330,80,16,13,'#fff3aa');
 for(let j=0;j<10;j++)r(335-j,67+j,6+j*2,1,'#b34338');
 light(338,87,55,'#ffc94dc9');star(338,87,'#fff3b1',2);
 for(const x of [12,583]){
  r(x,0,43,239,'#321d33');r(x+4,0,33,239,'#8f3730');r(x+6,0,7,239,'#d06132');
  r(x-6,50,55,12,'#49223a');r(x-5,178,53,10,'#49223a')
 }
 planks(0,0,640,19);planks(0,229,640,133);
 for(let j=0;j<10;j++){
  const x=63+56*j;r(x,18,2,26+j%3*5,'#201d32');
  const y=44+j%3*5;light(x,y,32,'#fd8e4360');r(x-8,y-6,17,16,'#c9442f');r(x-6,y-8,13,20,'#eb6c2f');r(x-3,y-7,6,18,'#ffbe55');r(x-5,y-10,10,3,'#4b1e3a');r(x-5,y+11,10,3,'#4b1e3a')
 }
 if(id==='34hot'){
  Art.person(c,'girl',113,206,1,t,'idle',2.48);Art.person(c,'crew',535,206,-1,t,'eat',2.5)
 }
 const bob=hot?round(Math.abs(sin(t*2.14))*5):0;
 Art.person(c,'aunt',219,207-bob,1,t,served?'eat':'idle',3.14);Art.person(c,'hero',431,207,-1,t,'cook',3.14);
 planks(47,193,546,73);r(49,197,542,4,'#f0a058');r(49,207,542,3,'#693032');
 for(const x of [97,514])Art.icon(c,'bowl',x,193,1.7);
 const u=served?280:376;
 Art.icon(c,'dish5',u,190,2.24);steam(u,177,t,8);
 if(!served)Art.icon(c,'lamp',284,182,2.58);
 if(hot){
  for(let j=0;j<8;j++){const y=125-(j*23+t*36)%45;star(218+round(39*sin(j*7.5+t)),round(y),j%2?'#ffbe39':'#f98347',j%3+1)}
  pepper(c,v,345,191,1.42);pepper(c,v,373,189,1.16)
 }else if(later)pepper(c,v,157,181,2);
 else if(served)for(let j=0;j<3;j++){const x=242+j*12,y=114-j*10+sin(t+j)*4;r(x,y,8,2,'#ceeae4');r(x+4,y+2,3,3,'#ceeae4');r(x,y+6,8,2,'#ceeae4')}
}
function draw(c,v,replay,t,steady,cue){
 const {id,scene,seats}=replay;
 const clock=steady?1.8:t;
 if(seats[id])return supper(c,v,scene,clock,id);
 if(id==='3.3-未送'){
  if(!TidePaint.scene(c,v,'wreck',clock,steady))v.port(scene,clock,false,1,null,true);
  const x=329,y=151+5*sin(clock);
  v.light(x,y,62,'#fda3349e');Art.icon(c,'net',x-13,y+7,3.6);
  for(let i=0;i<24;i++){const b=i/12*Math.PI;v.r(x+11+13*cos(b),y+13*sin(b),4,4,i%3?'#ba4927':'#ffa25d')}
  v.star(x+24,y-6,'#fef6a5',4);return
 }
 if(id.startsWith('3.4')||id.startsWith('34'))return tower(c,v,clock,id);
 const stage=cue&&!cue.extra?cue:{id:'3.1',index:id==='33pass'?3:5,brief:false,still:steady,began:clock-2};
 drawMarketStory(c,v,stage,clock);
 if(id==='33send')ricebox(c,v,306,183,2.16)
}
const extra=id=>['33pass','33skip','33send','3.3-未送','3.4','3.4-香辣','3.4-清淡','34hot','34light'].includes(id);
return {preview,draw,extra,supper,ricebox}
})();
