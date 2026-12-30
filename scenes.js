/* 触发式场景。海面和灯光由局部粒子绘制，镜头不拉伸角色或背景。 */
window.TideScenes=(()=>{
'use strict';
const ship=new Image();ship.src='art/rust.jpg';
const {sin,cos,round}=Math;
function reveal(c,view,cue,t){
 const {light,r,star}=view;
 if(!ship.naturalWidth){r(0,0,640,360,'#291e39');return}
 c.save();
 // 在上方留给烟囱和警示灯，画面下方让出对白框。
 c.drawImage(ship,0,0,640,360);
 const lit=sin(t*4)>.2;
 for(const [x,y]of [[311,24],[513,59],[136,89]]){
  light(x,y,lit?15:8,lit?'#ff4529bd':'#ff52136d');
  if(lit)star(x,y,'#ff6a3a',2)
 }
 for(const [x,y]of [[271,97],[308,100],[352,96]])light(x,y,15+sin(1.3*t+x)*5,'#ffad3555');
 for(let j=0;j<52;j++){
  const a=j*42.85,life=(j*.143+t*.15)%1;
  const x=216+(j%2)*44-36*life+4*sin(t+a),y=(j%2?58:72)-63*life;
  c.globalAlpha=(1-life)*.32;
  for(let u=0;u<4;u++)r(x-4-u*1.6,y+2*u,9+4*u+life*15,4,'#201a27')
 }
 c.globalAlpha=1;
 for(const [x,y,delta]of [[166,210,32],[269,204,39],[302,212,32]]){
  for(let i=0;i<27;i++){
   const u=(t*1.31+i/27)%1;
   r(x-(i%7)-10*(1-(1-u)**3),y+u*delta,2,3,i%3?'#282637af':'#746577c7');
   if(i%2===0){const h=Math.abs(sin(t*4+i));
    r(x-22+(i*17)%31,y+delta-5*h,2,1,'#d8d2c7ac')
   }
  }
 }
 for(let i=0;i<69;i++){
  const x=(211*i+5*sin(t+i))%640,y=242+i*17%71+sin(1.2*t+i)*2;
  r(x,y,3+i%9,1,i%4?'#f1a58942':'#86acf46a')
 }
 if(cue.index>=2){
  const x=385,y=169;
  light(x,153,38,'#ff8c5ebf');
  Art.person(c,'owner',x,y,-1,t,'idle',1.08);
  r(x-20,163,40,3,'#402431');r(x-19,163,38,1,'#c07743');
  for(let j=-1;j<=1;j+=2)r(x+j*18,162,2,9,'#372636');
  if(cue.index===3){r(x-5,114,10,14,'#3d2032');r(x-4,115,8,12,'#ed5433');r(x-1,116,2,6,'#fff59b');r(x-1,124,2,2,'#fff59b')}
 }
 c.restore()
}
// 返航次日。以真实码头为底，木栈桥、水线和人物分层，长钩与网绳跟着手臂走。
function cleanup(c,view,g,cue,now){
 const {person,r,light,steam,star,planks}=view;
 const age=now-cue.start,t=cue.still?1.74:now;
 const part=cue.index-(cue.brief?2:1);
 const line=(x,y,a,b,col,w=1)=>{
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(a-x),Math.abs(b-y))));
  for(let i=0;i<=n;i++)r(x+(a-x)*i/n,y+(b-y)*i/n,w,w,col)
 };
 const ring=(x,y,w,h,color)=>{
  for(let j=-h;j<=h;j++){const ww=round(w*Math.sqrt(1-(j*j)/(h*h)));r(x-ww,y+j,ww*2+1,1,color)}
 };
 c.save();
 if(part<0){
  // 潮汐之心的一圈余波，接在实际出招之后。
  const sky=c.createLinearGradient(0,0,0,360);sky.addColorStop(0,'#49cfc7');sky.addColorStop(.55,'#117799');sky.addColorStop(1,'#092548');
  r(0,0,640,360,sky);
  for(let k=0;k<16;k++){
   const x=(k*89%731)+8*sin(t*.6+k);
   c.beginPath();c.moveTo(x,0);c.lineTo(x+9+k%4*11,0);c.lineTo(x-70,350);c.lineTo(x-170,350);c.fillStyle='#c0ffe316';c.fill()
  }
  for(let i=0;i<37;i++)r(i*97%641,12+4*sin(t*1.5+i),i%3?41:16,3,'#d9ffe6ac');
  for(let j=0;j<24;j++){
   const d=j%3===1?-1:1,fy=42+(j*63)%192+sin(j+t*2)*4,fx=(j*193+t*d*26+999999)%738-48;
   if(Math.abs(fx-307)>74||fy<91||fy>189)Art.fish(c,j%4,fx,fy,d,t+j,.78+(j%3)*.19)
  }
  const p=cue.still?.48:(t*.32)%1;
  if(!cue.still)TidePaint.frame(c,'tidal',319,143,p,495,.63);
  light(319,143,142,'#ffe9a86f');
  for(let j=0;j<76;j++){
   const a=j*.083+1.6*p,d=56+226*p+4*sin(7*a+t),x=319+d*cos(a),y=143+d*.47*sin(a);
   star(x,y,j%4?'#acefef':'#fff4a7',j%4?1:2)
  }
  Art.diver(c,307,144+sin(t)*3,1,t,2.02);
  const u=359,v=127+3*sin(t*2);
  light(u,v,32,'#ffde83');const relic=TidePaint.image('weapons');
  if(relic.naturalWidth)c.drawImage(relic,192,0,64,64,u-23,round(v)-23,46,46);
  star(u+12,v-12,'#fff2a4',3);
  c.restore();return
 }
 view.port({...g,period:'day'},t,false,1,null,false,true);
 const sky=c.createLinearGradient(0,20,0,213);sky.addColorStop(0,'#ffb66d61');sky.addColorStop(.55,'#fff0b013');sky.addColorStop(1,'#fab36318');
 r(0,0,640,221,sky);light(46,91,102,'#ffde878a');
 ring(46,91,16,16,'#fff4b7');r(18,98,34,2,'#ffe0a6');
 const water=c.createLinearGradient(0,207,0,360);
 water.addColorStop(0,part<2?'#457379':'#237f8d');water.addColorStop(.38,'#195069');water.addColorStop(1,'#112946');
 r(0,205,640,155,water);
 for(let k=0;k<121;k++){
  const y=206+(k*47)%96,x=(k*101%642)+6*sin(k+1.27*t);
  r(x,y+(k%2)*sin(k+t),3+k%12,1,x<112?'#ffdd8f9f':k%3?'#8bede073':'#ecfef1c9')
 }
 for(let j=0;j<5;j++){
  const x=[85,208,333,462,578][j];
  r(x-7,190,15,54,'#312638');r(x-3,201,4,37,'#854536');r(x-6,221,13,5,'#35526a')
 }
 planks(53,190,579,12);
 for(let i=0;i<12;i++)r(67+49*i,198,2,2,'#ffbe73');
 const h=sin(t*1.24);
 // 木匠从桥边钩回一块漂木。
 person('carpenter',78,192,-1,t,'cook',1.38);
 const u=23+h*8,v=211-11*h;
 line(77,169,u,v,'#2c2034',3);line(77,169,u,v,'#ffd397',1);
 line(u,v,u+4,v+3,'#dceaea',2);planks(u-12,v+4,31,5);
 // 同一张网的两个上角分别握在船工和父亲手里。绳结在水面有重量，提网时向中间收拢。
 const left=g.family==='skip'?127:145,right=g.family==='skip'?245:229;
 person('sailor',left,191,1,t,'cook',1.37);person('father',right,191,-1,t+.32,'cook',1.41);
 const a=left+11,b=right-12,lift=part>1?6:0;
 const point=(s,p)=>[a+(b-a)*s+(1-2*s)*p*18,175+sin(Math.PI*s)*15+p*(36-6*h-lift)+2*sin(t+s*4)];
 for(let j=0;j<=8;j++){
  const col=!j||j===8?'#ffdc8c':'#7ce2cb';
  for(let k=0;k<4;k++){
   const l=j/8,y=k*.25;
   if(j<8){line(...point(l,y),...point(l+.125,y+.25),'#143e50',2);line(...point(l,y+.25),...point(l+.125,y),'#93d6c1')}
   if(!j||j===8)line(...point(l,y),...point(l,y+.25),col,2)
  }
  const [fx,fy]=point(j/8,0);if(j<8)line(fx,fy,...point((j+1)/8,0),'#4a2c37',2);
  if(j%2===0)ring(fx,fy,3,2,'#ff8b43')
 }
 for(let k=0;k<8;k++)r(162+6*k,219-4*h+5*sin(k+4*t)-lift,3,1,'#b7ffef')
 // 守灯人拎茶路过。老摊主从叠好的网中抽出一把抛给主角。
 const tea=291+Math.sin(t*.9)*8;person('aunt',tea,191,1,t,'walk',1.24);
 ring(tea+14,183,10,7,'#452535');r(tea+5,177,18,10,'#c96a33');r(tea+6,178,16,3,'#f3b943');ring(tea+14,176,9,2,'#ffedb0');
 steam(tea+14,173,t,5);
 person('chef',370,191,1,t,'cook',1.53);
 for(let k=0;k<3;k++){
  const x=k===2?340:321+30*k,y=k===2?173:185;
  ring(x,y,14,6,'#162d3c');ring(x,y,12,4,'#3d7777');
  for(let j=-2;j<=2;j++){line(x+j*4-3,y+3,x+j*4+2,y-4,'#91b59c');line(x+j*4-3,y-4,x+j*4+2,y+2,'#224459')}
  r(x-1,y-6,3,12,'#eec688')
 }
 const s=cue.still?1:Math.min(1,age/1.25);
 const hero=part<=1?511:part===2?511-69*(1-(1-s)**2):442;
 person('hero',hero,192,-1,t,part===2&&s<1?'walk':'idle',1.46);
 if(part===1)star(385,135,'#fff484',4);
 const q=part<3?0:Math.min(1,s*1.6);
 const wx=385+40*q,wy=167-110*q*(1-q)+(part<3?sin(t*2)*2:0);
 Art.icon(c,'net',wx,wy,1.72);
 if(q>0&&q<1)star(wx-6,wy+5,'#fff389',2);
 const helper=g.crew?'crew':'girl';
 person(helper,575,192,-1,t,'cook',1.29);planks(541,180,28,10);
 for(let j=0;j<4;j++)r(542+8*j,181,2,10,'#e9a34c');
 Art.fish(c,0,556,177,-1,t,.92);
 if(part>=2)for(let k=0;k<9;k++){
  const p=(k*.24+t*.55)%1,x=447+k*21-44*p,y=231-21*4*p*(1-p)+3*(k%3);
  Art.fish(c,k%2,x,y,-1,t+k,.65);if(p>.82)star(x,y+4,'#cdfdff',1)
 }
 for(let j=0;j<20;j++)r((j*117+sin(t+j)*5)%637,54+(29*j+4*t)%125,1,1,'#ffeda3db');
 c.restore()
}
// 街心点灯。玩家沿码头前缘靠近人群，背后的灯与次日手记共用同一条线索。
function square(c,v,g,t){
 const {r,light}=v;
 v.port(g,t,0,1,null,false,true);
 for(const [i,type] of ['chef','carpenter','girl','father','sailor','aunt'].entries()){
  const x=[242,295,318,454,488,532][i];
  Art.person(c,type,x,205+(i%3)*3,x<375?1:-1,t+.24*i,'idle',1.26)
 }
 Art.person(c,'owner',375,199,-1,t,'idle',1.63);
 v.planks(349,199,61,16);Art.icon(c,'net',382,194,1.63);
 light(377,184,47,'#def6fc53');
 for(let i=0;i<3;i++){
  const x=306+69*i,y=116+i%2*6;
  r(x,92,2,y-92,'#141431');r(x-6,y-5,14,7,'#284966');
  r(x-8,y,17,8,'#96b8cd');r(x-6,y+2,13,8,'#f7fffe');r(x-4,y+9,9,3,'#cceffa');
  light(x,y+7,49+2*sin(t*3+i),'#caf4ff99')
 }
}
// 新灯下的第二天清晨。旧事回看固定重现当时水色，不改之后已经完成的清理进度。
function greyDawn(c,v,cue,clock){
 const t=cue.still?1.21:clock;
 const {r,light,star}=v;
 const sky=c.createLinearGradient(0,35,0,360);
 sky.addColorStop(0,'#4db2a9');sky.addColorStop(.3,'#305f72');sky.addColorStop(1,'#182b49');
 r(0,0,640,360,sky);
 // 码头向海伸出去的木板底部。
 v.planks(-2,-4,541,29);
 r(0,24,539,7,'#182c40');r(0,26,537,2,'#814634');r(0,31,536,2,'#193a48');
 for(let x=24;x<538;x+=92){
  r(x,0,20,36,'#1f3544');r(x+3,0,13,33,'#753e31');r(x+4,0,3,30,'#a1613c');
  r(x+10,23,4,4,'#302734')
 }
 for(let j=0;j<18;j++){
  const x=j*44-75+8*sin(t*.67+j*.55);
  c.beginPath();c.moveTo(x,0);c.lineTo(x+11,0);c.lineTo(x-100,360);c.lineTo(x-184,360);
  c.fillStyle='#c9efc717';c.fill()
 }
 for(let j=0;j<65;j++){
  const x=(j*67+t*61)%657-10,y=53+sin(j+3*t)*3;
  r(x,y,8+j%26,1,j%4?'#9fe1d2a1':'#dcdbad')
 }
 // 两根木桩与真实潜点木梯的缩放、朝向一致。
 c.save();c.translate(-12,54);c.scale(1.26,1.26);
 TidePier.paint(c,{zone:'D',camera:0,entering:1},t,0);
 c.restore();
 for(const [j,x] of [213,486].entries()){
  const y=37;
  r(x-2,0,5,24,'#142740');r(x-14,17,28,8,'#315171');r(x-11,21,22,13,'#aff0ff');
  r(x-8,24,16,9,'#f5ffff');light(x,y,60+sin(t+j)*2,'#ecffff9b');
  for(let i=0;i<11;i++){
   const u=x+sin(i*67+t*3)*8;
   r(u,56+5*i,18-i,2,'#caf8f177')
  }
 }
 TidePier.tangle(c,213,116,t,1.94,false);TidePier.tangle(c,486,91,t+.3,1.76,true);
 for(let i=0;i<164;i++)r((37*i+t*11)%659-12,64+(i*19)%214+sin(i+t)*4,i%4?1:3,i%7?1:2,'#d8dfc85c');
 const shadow=c.createLinearGradient(0,105,0,282);shadow.addColorStop(0,'#4a443727');shadow.addColorStop(.91,'#463b496c');shadow.addColorStop(1,'#15243282');
 r(0,105,640,255,shadow);
 for(let j=0;j<2;j++){
  const x=135+j*221+50*sin(.78*t+j),y=197+11*sin(t+j);
  Art.fish(c,0,x,y,cos(.78*t+j)>0?1:-1,t+j,1.45-j*.51);
  star(x+7,y-7,'#b6fbeb',2)
 }
 for(let i=0;i<12;i++){
  const x=193+sin(t*.7+i)*21,y=128-(34*t+i*13)%75;
  r(x,y,4,4,'#d4fffad4');r(x+1,y+1,2,2,'#2f8491')
 }
}
return {reveal,cleanup,square,greyDawn}
})();

