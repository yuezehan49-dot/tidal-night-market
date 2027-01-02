/* 从码头到第一口气。演出不占用潜水时间，不创建第二份鱼获或存档。 */
((root)=>{
'use strict';
const {min,max,round,sin,cos,abs,PI,sqrt}=Math;
const unit=x=>max(0,min(x,1)),smooth=x=>unit(x)**2*(3-2*unit(x));
const headings=(typeof module!=='undefined'?require('./coast'):root.TideCoast).tags;
// 首航保留完整礼仪。后续出海时长独立于对白精简设置。
function lengthMode(prefs,visits,preview=false){
 if(preview)return 'full';
 if(prefs.steady)return 'skip';
 return visits>0&&!prefs.fullLaunch?'brief':'full'
}
function course(zone,short=false){
 if(!Object.hasOwn(headings,zone))throw TypeError('海域不存在');
 const full=short?2.92:5.85;
 let age=0,paused=false,ended=false;
 function state(){
  const t=age/full;
  return {zone,age,full,t,paused,ended,phase:ended?'end':t<.28?'board':t<.61?'sail':t<.785?'jump':'water',
   board:smooth(t/.26),sail:smooth((t-.215)/.465),leap:unit((t-.61)/.175),under:smooth((t-.785)/.215)}
 }
 function tick(dt){
  if(!ended&&!paused&&Number.isFinite(dt)&&dt>0){age=min(full,age+min(dt,.1));if(age===full)ended=true}
  return state()
 }
 function skip(){if(ended)return false;ended=true;age=full;return true}
 function pause(on=true){if(!ended)paused=on}
 return {tick,skip,pause,state}
}
if(typeof module!=='undefined'){module.exports={course,headings,lengthMode};return}
const P=root.TidePierPaint,{ink,wine,tar,ivory,brass}=P;
let gateArt,vesselArt;
// 旧式潜水盔与海浪铜翼
function crest(p,x,y){
 const {r,oval,poly,line}=p;
 for(const d of [-1,1])for(let j=0;j<3;j++){
  const end=64-j*11,h=y-11+j*8;
  poly([x+14*d,h,x+end*d,h-7,x+(end-7)*d,h+1,x+16*d,h+7],ink);
  poly([x+14*d,h+1,x+(end-4)*d,h-5,x+(end-8)*d,h,x+15*d,h+4],brass);
  line(x+21*d,h+1,x+(end-5)*d,h-5,ivory)
 }
 for(const [w,col] of [[23,ink],[21,'#c07837'],[19,ivory],[18,'#8f4a2e'],[16,'#086074']])oval(x,y,w,w,col);
 r(x-4,y-17,9,4,brass);oval(x,y-1,11,12,ink);oval(x,y-2,10,10,brass);
 for(const d of [-1,1]){
  r(x+d*11-2,y-4,5,8,wine);r(x+d*11-2,y-3,4,6,ivory);
  r(x+d*11-1,y-3,2,5,brass)
 }
 for(const [w,col] of [[9,'#773f33'],[7,'#fff2b0'],[6,tar],[4,'#1c8b93']])oval(x,y,w,w,col);
 r(x-5,y-3,6,2,'#9ffbfc');r(x-5,y-1,2,2,ivory);r(x-1,y+3,4,1,'#44e3ea');
 r(x-10,y+9,21,5,ink);r(x-8,y+9,17,3,brass);r(x-7,y+9,8,1,ivory)
}
function gate(p){
 const {r,log,poly,brassBar,line,oval,rope}=p;
 for(const x of [24,174]){
  const d=x===24?1:-1;
  r(x-11,25,23,117,ink);r(x-9,26,19,111,'#702d32');r(x-7,26,10,106,'#b9422b');r(x-6,28,3,101,'#f67a35');
  r(x-2,29,2,103,'#ed5b2a');
  for(const [y,w] of [[24,26],[51,24],[110,22],[130,28]]){
   brassBar(x-w/2,y,w,5);r(x-w/2+2,y+5,w-4,3,ink)
  }
  log(x-14,135,29,7,1);
  poly([x,72,x+39*d,40,x+29*d,39,x,57],ink);
  line(x,63,x+27*d,41,'#ba5832',4);line(x,61,x+27*d,39,brass,2);
  for(let j=0;j<3;j++)r(x-4,118+j*3,9,2,'#ffcf74');
  // 浪纹立旗，左青右赤
  const u=x-14*d;
  r(u-5,49,11,47,ink);r(u-4,50,9,44,d===1?'#117788':'#ba392d');
  for(let j=0;j<5;j++){
   line(u-4,84+j*2,u,81+j*2,ivory);line(u,81+j*2,u+4,84+j*2,ivory)
  }
  oval(u,66,3,3,brass);
  for(let j=0;j<5;j++)r(u-4+j*2,96,1,j%2?7:4,brass)
 }
 poly([3,23,44,23,68,16,99,10,130,16,155,23,196,23,190,35,167,40,31,40,8,35],ink);
 poly([9,25,44,25,98,12,160,25,190,25,184,33,146,35,37,35,12,32],'#2d6772');
 for(let i=0;i<23;i++){
  const x=12+i*8,h=max(0,1-abs(x-99)/62)*12;
  line(x,24-h,x-3,34,tar,3);line(x-1,24-h,x-4,32,'#59998e');r(x-6,32,6,2,'#a7c99f')
 }
 for(let j=0;j<2;j++){
  const x=j?179:13;r(x,18,7,8,ink);r(x+2,16,3,8,brass);oval(x+3,16,3,3,ivory)
 }
 log(11,37,176,7,1);brassBar(16,37,166,3);r(26,44,142,3,ink);
 rope(41,47,156,47,17);crest(p,99,29);
 for(const x of [43,153]){
  log(x-5,120,10,21);brassBar(x-9,118,18,4);
  for(let j=0;j<3;j++)r(x-6,125+4*j,13,2,ivory)
 }
 r(13,141,173,4,ink);r(13,141,172,2,brass)
}
function portal(c,x,y,k,t,power=0){
 if(!gateArt)gateArt=P.layer(200,150,gate);
 c.save();c.translate(round(x-99*k),round(y-143*k));c.scale(k,k);c.drawImage(gateArt,0,0);
 const p=P.paint(c);
 for(const side of [-1,1]){
  const dx=side*46;
  p.lantern(99+dx,46,t,false);p.glow(99+dx,58,17+3*power,'#ffae469f');
  for(let j=0;j<3;j++){
   const v=1+sin(t*3.1+j*1.8);
   p.oval(99+side*75,78+j*10,3,3,ink);
   p.oval(99+side*75,78+j*10,2,2,v>.64||power?'#85ffeb':'#258083')
  }
 }
 p.glow(99,29,21+16*power,'#ffb23e25');
 if(power>.1)p.star(97,27,ivory,2+round(power*3));
 c.restore()
}

// “潮汐”号。船底水线 y=150，水平原点在船身中间。桅杆、缆索和水密舱都适配栈桥的近景尺寸。
const coral='#c43f31',jade='#1d8590',deep='#164561',foam='#adf9ef';
function build(p){
 const {r,oval,poly,line,rope,brassBar,log}=p;
 // 两组桅索间悬挂三角信号旗。
 log(128,9,5,99);brassBar(124,13,13,3);oval(130,6,4,4,ink);oval(130,6,3,3,brass);
 log(23,59,3,51);log(256,69,3,32);
 for(const [x,y,n] of [[24,59,10],[257,69,12]]){
  rope(130,17,x,y,9);line(130,25,x,100,tar);
  for(let i=1;i<n;i++){
   const a=i/n,u=130+(x-130)*a,v=17+(y-17)*a+36*a*(1-a);
   poly([u-4,v,u+4,v,u+2,v+9],ink);poly([u-3,v+1,u+3,v+1,u+2,v+7],[ivory,coral,'#42d9cd',brass][i%4])
  }
 }
 // 绞盘、卷绳与救生桶
 for(let x of [41,63]){
  log(x-6,83,12,22);brassBar(x-7,82,14,3);
  for(let i=0;i<4;i++)r(x-6,88+i*4,13,2,i%2?'#e08e42':'#f8cc83')
 }
 for(let x of [204,218]){
  r(x,87,11,22,ink);r(x+2,88,7,19,jade);r(x+3,88,3,18,foam);brassBar(x+2,85,7,3)
 }
 // 烟囱与铜喇叭
 log(79,50,22,54);r(80,53,20,36,tar);r(82,57,3,27,'#486472');r(80,60,20,9,coral);r(80,64,20,2,ivory);
 brassBar(77,49,26,5);r(78,47,24,2,ink);
 log(156,34,4,31);poly([149,38,164,36,176,31,176,48,164,43,149,42],ink);
 poly([151,39,165,37,174,34,174,45,165,41,151,41],brass);line(152,39,173,35,ivory);r(172,32,3,15,ivory);
 // 轮机舱、驾驶舱及迎浪玻璃
 r(92,76,102,37,ink);r(95,78,96,35,'#b66440');r(96,80,95,26,'#f2a655');
 r(96,82,95,2,'#ffdc93');r(98,85,94,4,'#884131');
 poly([104,80,108,53,178,53,187,81],ink);poly([106,78,110,55,176,55,184,79],ivory);
 for(let i=0;i<4;i++){
  const x=111+17*i,y=59;
  r(x,y,15,18,ink);r(x+2,y+2,11,14,'#225578');r(x+2,y+8,11,8,'#369498');
  line(x+3,y+11,x+10,y+3,'#87ecdd',2);line(x+7,y+13,x+12,y+8,'#a8fccf')
 }
 r(101,79,87,4,ink);r(104,79,81,2,ivory);brassBar(100,53,84,4);
 poly([96,53,110,46,174,46,189,53],ink);r(105,49,74,3,coral);r(111,47,62,2,'#ff8042');
 for(let x=102;x<180;x+=20){
  oval(x,96,7,7,ink);oval(x,96,6,6,ivory);oval(x,96,5,5,'#1a4259');oval(x+1,97,3,3,jade);r(x-3,93,5,2,foam)
 }
 log(174,85,13,24);r(176,86,9,13,tar);r(177,86,7,8,jade);r(176,99,3,2,ivory);
 // 船首外挑，甲板两头上翘，铜边铆钉和分色吃水线
 for(const x of [14,31,48,65,82,203,220,237,254]){
  r(x,88,3,22,ink);r(x,89,1,21,ivory)
 }
 for(const x of [13,202]){r(x,85,73,4,ink);r(x+1,86,71,1,ivory)}
 poly([4,94,60,104,174,104,277,88,272,107,258,117,239,147,220,153,40,153,19,139,9,110],ink);
 poly([9,98,59,107,175,107,273,92,268,105,254,115,236,144,217,150,41,150,23,137,13,110],deep);
 poly([12,100,71,107,163,107,249,97,214,111,57,112,16,109],jade);
 poly([18,118,66,123,173,123,256,111,253,115,173,129,68,129,19,124],'#3ba698');
 poly([19,124,68,129,173,129,253,115,250,120,172,133,67,133,22,128],ivory);
 poly([23,131,65,136,172,136,248,123,236,143,215,149,43,149,27,139],coral);
 poly([29,137,82,143,174,143,239,136,231,144,214,150,44,150],'#803341');
 line(9,97,60,105,brass,3);line(59,105,174,105,brass,3);line(174,105,273,90,brass,3);
 line(9,97,60,105,ivory);line(59,105,174,105,ivory);line(174,105,273,90,ivory);
 for(let i=28;i<238;i+=9)r(i,116-max(0,(i-172)*.15),2,2,brass);
 // 护舷轮与小型船籍徽章
 for(const x of [45,89,193]){
  const y=x===193?119:123;
  rope(x-8,104,x,116,1);
  for(const [w,col] of [[12,ink],[10,'#486179'],[8,tar],[6,ink],[4,deep]])oval(x,y,w,w,col);
  line(x-8,y-5,x-4,y-9,ivory);r(x+8,y-1,1,5,'#92aac1')
 }
 for(const [w,col] of [[15,ink],[13,'#dc7433'],[11,ivory],[9,tar]])oval(139,122,w,w,col);
 r(138,116,3,13,brass);r(134,120,11,2,brass);oval(139,116,2,2,ivory);
 for(const d of [-1,1]){line(139,128,139+d*6,124,brass,2);r(138+d*6,123,3,3,ivory)}
 for(const [w,col] of [[7,ink],[5,brass],[4,ink],[2,ivory]])oval(247,104,w,w,col);
 // 船尾救生圈
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
  const d=i*i+j*j;
  if(d>=30&&d<=108)r(77+i,92+j,1,1,d>91||d<38?ink:abs(i)<4||abs(j)<4?ivory:coral)
 }
}
function vessel(c,x,y,k,t,v=0,night=false){
 if(!vesselArt)vesselArt=P.layer(282,158,build);
 c.save();c.translate(round(x),round(y));c.rotate((.004+.011*v)*sin(t*2.54)-.022*v);c.scale(k,k);c.translate(-140,-150);
 const p=P.paint(c),{oval,r,glow}=p;
 for(let i=0;i<7;i++){
  const a=(i/7+t*.59)%1;
  oval(89-a*(39+39*v),46-31*a-4*sin(a*8),4+a*6,3+a*4,night?'#c4dcea44':'#fff7d693')
 }
 c.drawImage(vesselArt,0,0);
 p.flag(127,10,50,18,t,coral,-1);p.flag(23,59,23,12,t+.13,'#16b7ac',-1);
 p.flag(258,69,21,10,t+.6,coral,1);
 p.lantern(101,55,t,true);p.lantern(190,55,t,false);
 for(const [u,w] of [[130,6],[101,67],[190,67],[259,74]]){
  glow(u,w,16+sin(3*t)*2,night?'#ffb739cc':'#fff99466');p.star(u,w,ivory,2)
 }
 if(night)for(let x=113;x<=164;x+=17){r(x,61,11,14,'#ffb455b8');glow(x+6,68,15,'#ffb73e6c')}
 c.restore()
}
function ripples(c,x,y,k,t,v=0){
 const p=P.paint(c);
 for(let i=0;i<29;i++){
  const a=((t*(v*2+.6)+i/5)%5)*.2;
  const u=x+k*(125-a*255),w=y+k*(2+2*sin(7*t+i*5)+i%4*2);
  p.r(u,w,k*(5+i%11),1,i%3?'#d1fff5':'#78e6de');
  if(i%3&&v)p.oval(u,w-abs(sin(i+t*4))*v*6,3,1,foam)
 }
}
function moor(c,g,t){
 const p=P.paint(c),high=g.period!=='day',x=333,y=192+2*sin(1.84*t);
 p.oval(x,y+3,81,6,'#12335288');
 vessel(c,x,y,.71,t,0,high);ripples(c,x,y,.71,t);
 p.rope(186,176,267,y-36,7);p.rope(409,y-39,446,187,10);
 portal(c,142,205,.91,t);
 // 码头下海台铺一条暖色引路毯，与登船画面衔接
 p.r(107,206,70,18,wine);p.r(109,206,66,17,'#bc4335');
 for(const j of [110,115,167,172])p.r(j,206,2,18,brass);
 for(const d of [-1,1])for(let i=0;i<3;i++)p.line(142,207+5*i,142+d*6,210+5*i,ivory)
}

function jetty(c,p,x,t,power,day){
 // 平台跟随近景向左离开，缆绳落在栈桥上。
 const {r,line,log,brassBar,lantern,rope}=p;
 for(const u of [x-97,x-58,x+66,x+92]){
  log(u,191,12,69);r(u-2,245,16,21,'#1038569c');brassBar(u-2,205,16,6);
  line(u-19,263,u+13,263,'#d5fff6aa',2)
 }
 log(x-123,184,234,25,1);log(x-126,184,240,8,1);
 r(x-122,188,236,4,wine);r(x-120,187,232,3,brass);r(x-116,192,224,6,'#ae4134');
 for(let i=-104;i<112;i+=16)r(x+i,202,3,2,brass);
 for(const u of [x-54,x+53])lantern(u,205,t);
 portal(c,x,187,1.02,t,power);
 if(day){
  root.Art.person(c,'crew',x-50,195,1,t,'idle',1.04);
  root.Art.person(c,'sailor',x+51,195,1,t,'idle',1.02);
  const h=162-8*power,u=x+66+4*sin(t*5);
  line(x+59,183,u,h,ink,2);line(x+59,183,u,h,brass);
  p.flag(u,h,15,9,t+.24,coral,1)
 }
 rope(x+77,171,x+107,198,5)
}
// 防波堤外两艘引航艇在鸣笛时送出水门礼。远处的船与水柱随镜头缓慢后退。
function salute(p,t,clock,follow,dusk){
 const {r,oval,poly,line,glow,star}=p;
 const centre=472-255*smooth((t-.23)/.57)-.72*follow;
 const start=max(0,(t-.576)/.127),end=min(1.75,(t-.248)/.138);
 for(const d of [-1,1]){
  const x=centre+d*234,y=190+round(1.2*sin(3.8*clock+d));
  const hull=dusk?'#363555':'#245576',trim=d===1?'#b74332':'#18797b';
  if(x>=-44&&x<=684){
   // 低矮船舱和接近水面的反光。
   for(let j=0;j<7;j++)r(x-21+j*2+3*sin(clock*4+j),y+1+j*2,42-j*4,1,j%2?'#dffffaab':'#16507977');
   r(x-24,y-2,49,3,'#a8f3f5');
   poly([x-22,y-8,x+20,y-8,x+14,y-1,x-18,y-1],hull);
   r(x-18,y-6,34,2,trim);r(x-20,y-9,40,2,ivory);
   r(x+6*d-8,y-18,16,10,hull);r(x+6*d-7,y-17,14,8,'#d7e7c7');
   for(let i=0;i<3;i++)r(x+6*d-6+4*i,y-16,3,4,'#277787');
   r(x+6*d-9,y-20,18,3,trim);r(x+6*d,y-23,2,3,hull);
   const bright=sin(clock*9+d)>0;
   glow(x+6*d,y-24,bright?10:6,d===1?'#ff773fb5':'#56ffeba0');
   oval(x+6*d,y-24,2,2,bright?ivory:trim);
   line(x-11*d,y-9,x-15*d,y-15,hull,3);
   r(x-15*d-2,y-16,6,3,'#ea9e55')
  }
  if(end<=start)continue;
  // 发射和收束各沿同一条重力抛物线推进，射流末梢破成独立的水珠。
  for(let i=0;i<182;i++){
   const a=((i/182+clock*.29)%1)*1.76;
   if(a<start||a>end)continue;
   const loose=a*a;
   const u=round(x-d*(14+257*a)-loose*14+sin(71*i)*loose*16);
   const h=round(y-16-121*a*(2-a)+cos(89*i)*loose*20);
   if(u<0||u>639)continue;
   if(a<.8)r(u-2,h,5,4,'#78ddea94');
   const bright=i%4===1;
   r(u,h,loose>1?1+i%2:3,1+i%3,bright?'#fffdf0':'#d7fffece');
   if(bright&&i%9===1&&a>.42&&a<1.25)star(u+4,h-3,ivory,2);
   if(i%3===0)r(u-8*d,h+7*a+8*sin(i*7)*loose,2,2,'#d1fffece')
  }
 }
}
function fan(p,x,y,t,v){
 const {r}=p;
 for(let i=0;i<60;i++){
  const a=(i/60+v+t*.51)%1;
  const d=v*(6+42*abs(sin(83*i))),u=x-95-229*a*v+i%7,h=y+a*(2*i%4?1:-1)*d;
  const shade=i%4===0?'#0e82a7a3':'#aafffbab';
  r(u,h,4+v*18*(1-a),2+i%4,shade);r(u+2,h,v*(11+23*sin(i)**2),2,ivory);
  if(i%3===0&&v>.02){
   const wave=(i*.281+t*1.95)%1;
   const px=x+130+v*(wave*39+sin(i)*4),py=y-4*v*wave*(1-wave)*(9+13*abs(sin(i*9)));
   r(px,py,1+v*(1+i%4),1+i%2,i%4?'#dffff5':'#5fe2ed')
  }
 }
}
function splash(p,x,y,a){
 if(a<0||a>1)return;
 for(let i=0;i<58;i++){
  const d=i%2?-1:1,z=abs(sin(i*57));
  const u=x+d*(3+80*a*(.33+z)),h=y-a*(1-a)*285*(.37+abs(cos(i*8))*.65)+18*a;
  const w=1+(i%5)*(1-a);
  p.oval(u,h,w,w*1.4,i%2?'#98f8f1':'#dafaf6');p.r(u-2,h-w,3,3,'white')
 }
 for(let i=0;i<5;i++){
  p.oval(x,y+i*2,(70+i*3)*a,max(1,8-14*a),i%2?'#6cf3df77':'#f6fffcaa')
 }
}
function descend(c,p,s,x,y,water){
 const {t,under,zone,age}=s,dy=round(under*244);
 c.save();c.translate(0,y-dy);
 root.paintDiveWater(c,water,{zone,t:100*age,cam:0,clarity:0});
 // 切面随镜头往上走。近处的气泡分层上浮。
 for(let i=0;i<80;i++){
  const u=i*8,v=sin(i*2.33+age*8)*1.7;
  p.r(u,v-1,8,4,'#b4fdfbc4');p.r(u,v+3,8,2,'#59e6e99b')
 }
 for(let i=0;i<5;i++){
  const dir=i%2?1:-1,u=(i*157+235)+dir*under*(38+i*8);
  root.Art.fish(c,i%2,u,86+45*i+9*sin(i+age*4),dir,age+i,1.25)
 }
 const h=under*144;
 c.save();c.translate(round(x),round(h));c.rotate(.85*(1-under));root.Art.diver(c,0,0,1,age,1.39-under*.39);c.restore();
 for(let i=0;i<47;i++){
  const a=(i*.619+age)%1,h2=h+9-a*(90+80*abs(sin(i)));
  if(h2<3)continue;
  const w=1+round((i%5)*a);
  const u=x-10+(2.1+12*a)*sin(i*35)+a*31*cos(age*4+i);
  p.oval(u,h2,w,w,'#96ecff9a');p.oval(u,h2,w-.7,w-.7,'#2378ad72');p.r(u-w*.5,h2-w*.6,2,1,'#fff')
 }
 c.restore();
 splash(p,x,y-dy,(t-.785)/.137)
}
function paint(c,s,pics,water){
 const p=P.paint(c),{board,sail,leap,under,t,age,zone}=s;
 const sunset=zone==='B',clock=age+3;
 const follow=288*smooth(leap)+24*under;
 const x=340+53*sail-follow,y=248+round(2*sin(1.84*clock)),k=1.12;
 const gate=103-round(412*sail),surface=248;
 c.save();c.imageSmoothingEnabled=false;
 if(under<1){
  c.save();c.translate(0,-round(under*244));
  P.sea(c,p,pics[sunset?'B':'C'],sunset?'dusk':'day',clock,min(500,sail*412+follow));
  const halo=sunset?338:111;
  p.glow(halo,91,118,'#ffdc7799');
  for(let i=0;i<46;i++){
   const a=sin(clock*2.8+3*i);
   if(a>.27)p.r(halo+(i%2?1:-1)*55*cos(i),132+i*4,12*a,2,'#fff7bdb3')
  }
  salute(p,t,clock,follow,sunset);
  const speed=smooth(sail*4);
  p.oval(x-5,y+7,148,15,'#10446867');fan(p,x,y,clock,speed);
  vessel(c,x,y,k,clock,speed,sunset);ripples(c,x,y,1.04,clock,speed);
  if(gate>-134){
   jetty(c,p,gate,clock,sin(PI*board),true);
   const w=min(x-96-gate-77,96)*(1-smooth((t-.24)/.098));
   if(w>2){
    p.line(gate+77,188,gate+77+w,y-44,ink,9);
    p.line(gate+78,189,gate+78+w,y-44,brass,5);
    for(let i=0;i<w;i+=7)p.r(gate+81+i,190+(y-234)*i/w,1,5,wine)
   }
  }
  if(t<.61){
   const z=smooth((t-.26)/.333);
   // 栈桥、舷梯和上翘的船首各有自己的落脚高度。甲板随船俯仰。
   const stride=-96+215*z,u=(gate-12)*(1-board)+(x+stride)*board;
   const pitch=(.004+.011*speed)*sin(clock*2.54)-.022*speed;
   const deck=y-45-5*smooth(z/.21)-13*smooth((z-.58)/.42)+pitch*stride;
   const h=round(192*(1-board)+deck*board);
   p.oval(u,h+1,15,3,'#1324368a');
   if(t<.544)root.Art.person(c,'hero',u,h,1,clock*1.22,'walk',1.3);
   else root.Art.person(c,'hero',u,h+round(sin(PI*(t-.544)/.066)*4),1,clock,'idle',1.3)
  }else if(t<.785){
   // 以船首为起跳点，镜头跟跳。重力抛物线末端与水线相交。
   c.save();c.translate(round(x+119+86*leap),round(y-84+84*leap-228*leap*(1-leap)));
   c.rotate(-.64+1.71*leap);root.Art.diver(c,0,0,1,clock,1.39);c.restore()
  }
  // 把出发的彩纸与海鸟分为两层，随风散开。
  if(t>.13&&t<.56)for(let i=0;i<58;i++){
   const a=(t-.13)/.43,u=gate+sin(57*i)*66+(151+113*cos(i))*a;
   const h=121+48*cos(i*5)-a*(1-a)*362+a*a*173;
   if(h>193)continue;
   p.r(u,h,1+3*abs(sin(i+clock*7)),4,[ivory,brass,'#eb5b3e','#49fce0'][i%4])
  }
  c.restore()
 }
 if(t>=.785)descend(c,p,s,x+205,surface,water);
 c.restore()
}

function play({overlay,pics,water,sound,finish,day,zone,brief}){
 const run=course(zone,brief);
 overlay.innerHTML='<section class="launch-stage" role="dialog" aria-modal="true" aria-label="从港湾码头前往'+headings[zone]+'">'+
  '<canvas aria-hidden="true" width="640" height="360"></canvas>'+
  '<div class="launch-day">第 '+day+' 天 <i></i> 港湾码头</div>'+
  '<div class="launch-control"><button type="button" class="launch-pause" aria-keyshortcuts="P">暂停</button>'+
  '<button type="button" data-cmd="skip" aria-keyshortcuts="Escape"><span class="keys-only">Esc　</span>跳过 ›</button></div>'+
  '<div class="launch-foot"><span></span><b>'+headings[zone]+'</b><span></span><i></i></div></section>';
 const el=overlay.firstElementChild,c=el.querySelector('canvas').getContext('2d');
 const btn=el.querySelector('.launch-pause'),caption=el.querySelector('.launch-foot span'),meter=el.querySelector('.launch-foot i');
 let previous='',closed=false;
 function arrive(){
  if(closed)return;closed=true;
  if(previous!=='water')sound('dive');
  finish()
 }
 function draw(s){
  if(s.ended){arrive();return}
  if(s.t<.78)root.TideMarine?.prepare?.();
  if(previous!==s.phase){
   previous=el.dataset.phase=s.phase;
   caption.textContent={board:'登 船',sail:'鸣 笛',jump:'跃 海',water:'下 潜'}[s.phase];
   const bell={board:'bell',sail:'horn',water:'dive'}[s.phase];
   if(bell)sound(bell)
  }
  meter.style.transform='scaleX('+s.t+')';
  paint(c,s,pics,water)
 }
 const pause=(on=true)=>{
  if(closed)return;
  run.pause(on);btn.textContent=on?'继续':'暂停';
  el.classList.toggle('la-paused',on)
 };
 const toggle=()=>pause(!run.state().paused);
 btn.addEventListener('click',toggle);
 const skip=()=>{if(run.skip())arrive()};
 const keydown=e=>{
  if(e.code==='Tab')return false;
  if(e.repeat)return true;
  if(e.code==='KeyP'||e.target===btn&&['Enter','Space','KeyE'].includes(e.code))toggle();
  else if(['Space','Enter','Escape','KeyE'].includes(e.code))skip();
  return true
 };
 draw(run.state());
 return {launch:true,pause,skip,keydown,tick(dt){if(!closed&&!run.state().paused)draw(run.tick(dt))}}
}
root.TideLaunch={moor,paint,course,headings,play,lengthMode}
})(globalThis);
