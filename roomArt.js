/* 老屋二楼。家具各自在原来的柜面、桌面和地板上绘制，鱼沿玻璃缸内的路径游动。 */
window.TideRoomArt=(()=>{
'use strict';
const {round,sin,cos,abs,floor}=Math;
const backdrop=new Image();backdrop.src='art/loft.jpg';
function background(c,view){
 if(backdrop.naturalWidth)c.drawImage(backdrop,0,0,640,360);else view.r(0,0,640,360,'#543832')
}
// 一楼切面右侧原来是水面。把脚下固定的横向步行线接到楼梯和门，不改变房间热点。
function porch(view){
 const {r}=view,edge='#302434',shadow='#553835',rim='#d69b5c';
 for(const x of [447,533,619]){
  if(x!==619)for(let i=0;i<86;i+=2){
   const y=257+round(12*sin(i*Math.PI/86));
   r(x+i,y,2,3,edge);r(x+i,y,2,1,'#deb472')
  }
  r(x-6,250,12,51,edge);r(x-4,254,8,40,'#714637');r(x-4,254,2,40,rim);
  r(x-7,249,14,6,edge);r(x-5,250,10,2,'#e8b670');
  for(const y of [257,260])r(x-6,y,12,2,'#d7aa6b')
 }
 for(const x of [28,89,431,515,597]){
  r(x-8,310,16,48,edge);r(x-6,318,12,37,'#634139');r(x-5,324,2,27,'#8d6241');
  for(let i=0;i<22;i++){
   r(x+5+i,338-i,6,6,edge);r(x+6+i,338-i,4,3,'#77503b')
  }
 }
 r(7,284,626,35,edge);r(9,310,622,6,shadow);r(9,309,622,2,'#ab6c45');
 for(let j=0;j<3;j++){
  const y=286+j*8;
  r(9,y,622,7,['#88563c','#a16c45','#986242'][j]);r(9,y,622,1,rim);
  for(let x=11+27*j;x<628;x+=81){
   r(x,y,2,7,shadow);r(x+4,y+2,2,2,edge);
   if(x<556){r(x+13,y+4,20+j*4,1,'#643d316e');r(x+48,y+2,14-j*2,1,'#efb6688a')}
  }
 }
}
function walker(c,view,t,actor){
 const {r}=view,x=round(actor.x),y=298;
 r(x-18,y-1,36,4,'#27172d99');r(x-12,y-2,24,3,'#21132e66');
 Art.person(c,'hero',x,y,actor.dir,actor.walking?actor.stride:t,actor.walking?'walk':'idle',1.77)
}
function draw(c,view,g,t,focus,activity,framed=null,actor=true){
 const {r,light,star}=view,L=TideLoft,R=g.room,has=k=>L.owned(g,k);
 const cream='#faedbb',brown='#5b2d30',ink='#281b30',yellow='#ffbd4b',white='#fffbe3';
 c.save();
 background(c,view);
 const night=g.period==='night',dusk=g.period==='dusk';
 if(night){
  r(0,0,640,360,'#19143f66');
  light(363,191,206+sin(t*1.8)*4,'#ffb23054');
  light(363,191,82,'#ffe49636');
  light(137,218,112+cos(t*2.1)*3,'#ffa72c44');
  light(316,158,64,'#92d6ff28');
  for(let j=0;j<15;j++){
   const x=252+j*7,y=182+5*sin(j*5);
   r(x,y,2,2,sin(t*2.4+j)>.3?'#fff3c2':'#d4c49a');
  }
  // 窗外夜潮微光涟漪
  for(let j=0;j<10;j++){
   const wy=168+j*3,wx=278+((j*23)%54)+3*sin(t*1.6+j);
   r(wx,wy,6+j%4,1,'#a9e4ff4d');
  }
 }else if(dusk){
  r(0,0,640,360,'#e86f2c1c');
  light(316,156,128+sin(t*1.4)*5,'#ffba5c4a');
  for(let k=0;k<11;k++)r(244+k*4,196+k*11,134-k*3,8,'#ffcb6f14');
  r(258,187,114,2,'#ffe19c94');
 }else{
  // 白天窗光斜洒地板与柔和海天反射
  for(let k=0;k<10;k++)r(248+k*3,196+k*11,126-k*2,8,'#fff4c212');
  r(258,187,114,2,'#fff7cf7a');
 }
 // 屋角柔和压暗与木地板高光纹理，增强室内纵深层次
 r(0,0,640,18,'#1b122830');r(0,336,640,24,'#1b12282a');
 for(let i=0;i<6;i++)r(84+i*88,266+(i%2)*14,44,1,night?'#ffb96024':'#fff0ba2e');
 if(TideBonds.tokens(g).length>=3){
  r(252,60,124,28,ink);r(254,62,120,24,brown);r(255,64,118,20,'#183a49');
  TideBonds.keys.forEach((k,i)=>{
   const x=268+i*23;
   if(g.bonds[k].done||g.memory?.wall.includes(k))TideBondArt.relic(c,k,x,74,t,.65);
   else{r(x-3,71,7,7,ink);r(x-2,72,4,4,'#8b6555')}
  })
 }
 if(g.revival?.level>=5){
  r(206,60,40,3,ink);r(212,63,29,53,brown);r(214,63,25,50,'#b7322b');
  for(let i=0;i<7;i++)r(215+i*3.42,109,2,6+(3-abs(i-3))*2,yellow);
  c.fillStyle=cream;c.font='bold 11px sans-serif';c.textAlign='center';
  Array.from('潮汐食神').forEach((s,i)=>c.fillText(s,226,73+i*11))
 }
 light(316,160,55+sin(t)*7,'#ffde815e');
 for(let i=0;i<7;i++)r(294+(i*17)%39+5*cos(i+t),183+i*2,7+i%5,1,'#ffe9b292');
 for(let i=0;i<29;i++){
  const u=(.233*i+.038*t)%1;
  r(231+168*u+8*cos(i+t),129+(37*i)%122+7*sin(.9*t+i),1+i%2,1,'#fff5be96')
 }
 if(has('rug')){
  const [base,edge,pattern]=[['#b5453a','#ffaf4f',cream],['#12646d','#71e4c2',cream],['#43426d','#9b8cd2','#fff3b5']][R.rug];
  for(let k=0;k<41;k++){
   const w=103+round(k*.51),y=278+k;
   r(317-w,y,w*2,2,brown);r(318-w,y,w*2-3,1,[1,4,36,39].includes(k)?edge:base);
   for(const sign of [-1,1]){r(317+(w-6)*sign,y,2,1,edge);if(k%3===0)r(315+w*sign,y,6,1,pattern)}
   for(let j=-3;j<=3;j++){
    const off=abs(k-20),outer=13-off,inner=8-off,x=317+round(j*(31+k*.12));
    if(outer>=0)r(x-outer,y,outer*2+1,1,edge);
    if(inner>=0)r(x-inner,y,inner*2+1,1,inner>5?pattern:base)
   }
  }
 }
 if(has('frame')){
  r(116,123,68,49,ink);r(118,125,64,45,'#b16638');r(121,128,58,39,'#fcde92');r(123,130,54,35,'#7ab1b9');
  const print=R.picture?TidePaint.image(R.picture):framed;
  if(print&&(print.naturalWidth||framed)){
   c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   const portrait=!framed&&print.naturalWidth===print.naturalHeight;
   const rect=TidePaint.printRect(R.picture);
   r(123,130,54,35,portrait?'#e0ac66':brown);
   if(rect)c.drawImage(print,...rect,123,133,54,28);
   else if(portrait)c.drawImage(print,133,130,34,34);
   else c.drawImage(print,123,132,54,30);
   c.restore()
  }else{
   // 默认合影也用街坊本人的像素形象。相框的自选照片和底片保持原样。
   c.save();c.beginPath();c.rect(123,130,54,35);c.clip();
   r(123,130,54,13,'#f1a968');r(123,143,54,12,'#edce88');r(123,155,54,10,'#6f9d99');
   for(let i=0;i<6;i++)r(124+i*10,131,2,4,i%2?'#cc5940':'#ffe9ad');
   Art.person(c,'granny',133,168,1,0,'idle',.94,true);
   Art.person(c,'chef',167,169,-1,.66,'idle',.95,true);
   Art.person(c,'hero',150,171,-1,.1,'idle',.83,true);
   r(123,130,54,35,'#d9793219');c.restore()
  }
  r(123,164,54,1,'#844432');if(sin(t)>.6)star(170,133,white,2);
  if(!g.fishBook?.wood&&TideFishBook.crowned(g)){
   // 可拆下的金框仅环绕冲印件，保留照片原有的取景。
   r(117,124,66,4,'#ffca58');r(117,167,66,4,'#d78c3e');
   for(const x of [116,178]){
    r(x,123,6,48,'#d79033');r(x+1,124,3,46,'#ffdc68');
    for(const y of [122,163]){r(x-1,y,8,9,ink);r(x,y+1,6,7,'#ffbe48');r(x+1,y+2,4,4,'#3ddccc');r(x+1,y+2,2,2,white)}
   }
   r(137,116,26,11,ink);r(139,117,22,9,'#ad631d');r(140,118,20,6,yellow);
   for(const i of [-1,0,1]){
    const x=150+i*11,y=i?112:108;
    r(x-3,y,6,13,ink);r(x-2,y+1,4,11,'#fee17c');r(x-1,y+2,2,3,white)
   }
   r(140,121,20,4,'#fdb437');r(148,120,4,4,'#d84930');r(149,120,2,2,'#fff7bd');
   if(cos(t*2)>.3)star(178,124,white,2);else star(117,166,white,2)
  }
 }
 if(has('mail')){
  const waiting=TideVoyages.badges(g).mail>0;
  r(456,142,40,32,ink);r(458,144,36,27,'#ac4130');r(461,149,30,5,ink);r(464,150,23,1,'#f6723a');r(469,159,14,8,cream);
  r(454,141,44,5,ink);r(456,141,40,3,'#f96438');
  if(waiting){r(495,123,2,28,'#542632');r(496,122,12,9,'#ee4135');star(501,118,'#fffcde',2)}
 }
 if(has('green')){
  r(194,235,34,6,'#371e31');r(190,224,41,13,ink);r(192,226,37,10,'#abcaca');r(194,227,33,7,'#f7e6ae');
  r(190,223,42,3,'#5988a4');r(192,224,38,1,'#ffefc3');
  for(let j=0;j<17;j++){const h=R.cut===g.day?4+j%4:12+j*11%13;
   for(let i=0;i<h;i++)r(196+1.73*j+sin(j*7+t*.7)*i*.22,223-i,2,1,i<3?'#dbe795':j%3?'#539241':'#91cd4f')}
 }
 if(has('tank')){
  light(405,199,66+sin(t*2)*3,'#58f7f07c');
  light(405,232,36,'#58f7f028');
  r(367,181,81,47,ink);r(369,182,77,43,'#1d5469');
  for(let j=0;j<38;j++)r(371,185+j,73,1,j<3?'#c1fbef':j<19?'#42bfc0':'#2f90a7');
  // 鱼缸水面折射波纹
  for(let j=0;j<6;j++)r(374+j*11+round(sin(t*2.4+j)*2),186+(j%2),7,1,'#f2fffcc4');
  for(let j=0;j<18;j++)r(370+j*4,219+sin(j)*2,5,4,j%2?cream:'#b17d4a');
  for(let j=0;j<6;j++)for(let h=0;h<9+j%4*3;h++)r(373+(j%3)*3+floor(j/3)*59+sin(h*.3+t)*2,221-h,2,2,j%2?'#76dd7d':'#268f65');
  for(const [i,f] of R.fish.entries()){
   const phase=t*(.73-.05*f)+i*2.15;
   Art.fish(c,f,407+25*sin(phase),195+6*i+sin(t*2+i)*3,cos(phase)>0?1:-1,t+i,.67)
  }
  r(365,179,84,5,ink);r(366,180,82,2,'#dab365');r(367,223,81,3,'#914733');r(373,187,2,28,'#f0ffeb96');r(377,189,1,18,'#ffffff55');
  for(let i=0;i<5;i++)r(431+sin(t+i)*3,218-(i*11+t*8)%31,2,2,white)
 }
 if(!actor){c.restore();return}
 if(has('cat'))cat(c,view,t,78,248,activity);
 if(typeof actor==='object'){walker(c,view,t,actor);c.restore();return}
 const x=focus==='rug'?284:319,y=283;
 r(x-21,y-1,42,4,'#29172177');Art.person(c,'hero',x,y,['cat','green','frame'].includes(focus)?-1:1,t,'idle',1.74);
 c.restore()
}
function cat(c,view,t,start,level,activity=0){
 const {r}=view,cream='#faedbb',ink='#281b30',white='#fffbe3';
  const x=start,y=level+round(sin(3*t)),open=sin(t*1.52)>.41||activity>0;
  for(let i=0;i<15;i++){r(x-13-i,y-2+sin(i*.25+t)*4,5,5,ink);r(x-12-i,y-1+sin(i*.25+t)*4,3,3,'#f97726')}
  r(x-17,y-16,29,19,ink);r(x-14,y-18,23,21,ink);r(x-15,y-14,25,15,'#ef812a');r(x-9,y-6,18,6,cream);
  for(let i=0;i<3;i++)r(x-13+5*i,y-14,2,7,'#b64824');
  for(const u of [x+3,x+18])for(let i=0;i<9;i++){r(u-i*.53,y-25+i,2+i,2,ink);if(i>2)r(u-i*.5+2,y-25+i,i-2,2,'#f57d24')}
  r(x-1,y-17,23,17,ink);r(x+1,y-16,19,14,'#ff962b');
  for(const k of [4,15]){r(x+k,y-10,3,open?5:1,ink);if(open)r(x+k,y-9,1,1,white)}
  r(x+7,y-6,7,5,cream);r(x+9,y-7,3,2,'#772f36');r(x-9,y,7,3,white);r(x+3,y,7,3,cream);
  if(activity>0)Art.icon(c,'heart',x+18,y-27-9*(1-activity),.96)
}
// 二楼故事保留原来的物件位置。对白时把镜头停在物件旁，角色站在字幕上方。
function scene(c,view,g,q){
 const k=q.room,pet=k==='cat'||k.startsWith('pet'),t=q.still?(k==='pet2'?2.17:1.18):q.clock;
 if(pet){catStory(c,view,g,q,t);return}
 const crop={
  upstairs:[320,146,1.35],green:[232,224,2.65],tank:[382,201,2.4],
  rug:[317,280,1.58],frame:[171,148,3.25],mail:[455,154,3.2]
 }[k]||[320,160,1.5];
 const [cx,cy,z]=crop;
 const x=Math.min(0,Math.max(640-640*z,round(320-cx*z))),y=k==='rug'?round(126-cy*z):Math.min(0,Math.max(360-360*z,round(121-cy*z)));
 const room=k==='frame'?{...g.room,picture:'',photo:null,portrait:null}:k==='green'?{...g.room,cut:g.day}:g.room;
 c.save();c.imageSmoothingEnabled=false;c.translate(x,y);c.scale(z,z);
 draw(c,view,room===g.room?g:{...g,room},t,k,0,null,false);c.restore();
 const left=k==='mail'||k==='tank',step=k==='upstairs'&&t<.85;
 const rug=k==='rug',fx=rug?322:left?130:k==='upstairs'?470+Math.max(0,.85-t)*99:500;
 if(rug){
  const bottom=round(360*z)+y-1;
  for(let j=bottom;j<360;j+=27){
   view.r(0,j,640,27,'#76524d');view.r(0,j,640,2,'#402d35');
   view.r(0,j+3,640,2,'#966654');view.r((j*7)%522,j,3,27,'#543840')
  }
  view.r(fx-31,151,62,5,'#291c346c')
 }
 // 旧记录未记首尾的品种。已经取空时只在水面留下光影。
 if(k==='tank'&&!g.room.fish.length){
  for(let i=0;i<7;i++){
   const dx=368+42*sin(t*1.4)-i*cos(t*1.4)*5,dy=122+i*1.6+4*sin(i*.7+t*2);
   view.r(dx,dy,16-i*2,2,'#dafcff78');
   if(i===0)view.star(dx,dy,'#fff9ce',4)
  }
 }
 Art.person(c,'hero',fx,rug?154:310,left?1:-1,t,step?'walk':'idle',rug?3.45:6.35);
 if(k==='green'){
  for(let i=0;i<4;i++){
   const u=(t*.53+i*.27)%1;
   view.star(245+i*20,99-42*u,i%2?'#fff29a':'#cefa97',1+round(3*sin(Math.PI*u)))
  }
 }
}
// 桌边的四个动作共用同一只橘猫。动作跟对白时钟走，不向存档补写互动。
function catStory(c,view,g,q,t){
 const {r,light,star}=view,k=q.room;
 const belly=k==='pet1',pen=k==='pet2',ears=k==='pet3',first=k==='cat';
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>(x=clamp(x),x*x*(3-2*x));
 const beat=(a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
 const ink='#251c32',ginger='#f68b32',sun='#ffbf50',chest='#ffe1a4',paw='#fff1cb',rust='#b74a28';
 const reach=belly?beat(.19,.78,1.37,1.72):0,bat=pen?beat(.65,.94,1.05,1.27):reach;
 const alert=ears?ease((t-.48)*6):0;
 c.save();c.imageSmoothingEnabled=false;c.translate(-408,-130);c.scale(2.25,2.25);
 background(c,view);c.restore();
 if(g.period==='night')r(0,0,640,360,'#25182e67');
 light(295,99,179,'#ffce754f');
 // 桌沿及长凳上的斑驳晚霞。
 const end=pen?321:370;
 for(const x of [52,end-68]){
  r(x-5,180,44,152,ink);r(x,181,34,156,'#713b37');r(x+5,182,7,146,'#a15b36')
 }
 r(-5,161,end+5,51,ink);r(0,165,end-5,39,'#814236');r(0,166,end-6,16,'#d9934f');
 r(0,182,end-4,4,'#ffdb8a');r(0,190,end-5,6,'#99553b');
 for(let i=0;i<10;i++)r((36*i+14)%(end-53),168+(i*8)%11,15+i*2,3,'#ba6b3e');
 r(87,166,192,8,'#68233894');
 const hx=belly?458:480;
 Art.person(c,'hero',hx,307,-1,t,'idle',6.45);
 if(belly&&reach>0){
  const tip=hx-69-112*reach;
  const arm=(x,y,color,w,h)=>r(x,y+round(51-30*reach),w,h,color);
  arm(tip+15,184,ink,428-tip,35);arm(tip+17,189,'#185484',420-tip,23);
  arm(tip+17,189,'#49b7d7',415-tip,5);arm(tip+19,206,'#123365',415-tip,6);
  arm(tip+17,187,'#f8be7b',19,27);arm(tip+13,183,ink,8,35);
  arm(tip-3,172,ink,25,47);arm(tip-17,176,ink,34,18);
  arm(tip,178,'#ffcc8b',16,35);arm(tip-12,179,'#ffe9b8',28,9);
  arm(tip+1,209,'#e68758',16,5)
 }
 // 猫的前掌够到铅笔时才离开桌面，落地后有一次很短的回弹。
 if(pen){
  const v=clamp((t-.92)/.57),hop=clamp((t-1.49)/.23);
  const x=293+49*ease((t-.77)/.31)+36*v+14*hop,y=171+60*v*v-7*4*hop*(1-hop);
  c.save();c.translate(round(x),round(y));c.rotate((.05+v*2-.05*hop)*Math.PI);
  r(-32,-6,63,13,ink);r(-29,-3,56,7,'#ed7a38');r(-28,-3,55,3,'#ffdc72');
  r(22,-5,6,11,'#f0c3a2');r(-35,-4,10,9,ink);r(-32,-2,8,5,paw);r(-36,-1,4,3,ink);c.restore();
  if(v===1&&hop<1)star(x-32,221,'#ffe787',6)
 }
 c.save();c.translate(177,159);c.scale(4,4);
 // 尾尖先抬起，再带动靠近尾根的弯曲。腹部和前后脚各有独立轮廓。
 for(const rim of [true,false])for(let i=0;i<26;i++){
  const ty=-5+4*sin(.156*i+t*2)-i*i*(.018+.007*sin(4*t)+.016*alert),sx=-12-i;
  if(rim)r(sx-1,ty-1,6,7,ink);else r(sx,ty,4,5,i>22?paw:floor(i/4)%2?rust:ginger)
 }
 const breath=round(.6*sin(3*t));
 for(let j=0;j<22;j++){
  const w=round(19*Math.sqrt(Math.max(0,1-((j-11)/11)**2)));
  r(-5-w,j-18+breath,2*w+3,2,ink);
  if(j>1&&j<21)r(-3-w,j-18+breath,Math.max(1,2*w-1),1,j<6?sun:j>17?rust:ginger)
 }
 for(let i=0;i<3;i++){
  r(-17+i*6,-14+breath-(i?2:0),3,6+i%2, rust);r(-16+i*6,-10+breath,2,4,rust)
 }
 if(belly){
  r(-15,-14,22,13,chest);r(-13,-16,16,16,paw);
  r(-17,-15,7,8,ink);r(-16,-18,7,7,ink);r(-15,-17,5,6,paw);r(-14,-16,3,2,'#e88674');
  r(-3,-15,8,7,ink);r(-2,-19,7,8,ink);r(-1,-18,5,6,paw);r(0,-17,3,2,'#e88674')
 }else{
  r(-10,-5,21,7,chest);r(-18,-1,10,6,ink);r(-17,0,8,4,paw);r(-15,2,1,2,'#e79652')
 }
 // 耳朵和脸。锅铲响时耳尖先竖起，随后扭头。拍完铅笔把眼皮合上。
 const headX=10+round(alert*2),tilt=pen?ease((t-1.15)*3)*.13:0;
 const yawn=pen&&t<.69,closed=yawn||pen&&t>2.12||sin(3*t+2)>.99;
 c.save();c.translate(headX,-13+breath-round(alert*4)+(belly?3:0));c.rotate(tilt);
 for(const sign of [-1,1]){
  for(let j=0;j<10;j++){
   const w=1+floor(.65*j),x=sign*(10-floor(.3*j)),y=-12+j-round(alert*(4-j*.3));
   r(x-w,y,w*2+1,2.5,ink);
   if(j>0)r(x-w+1,y+1,w*2-1,1.6,j<4?sun:ginger)
  }
  r(9*sign-1,-8-round(2*alert),3,5,'#ffac8b')
 }
 // 先铺轮廓层再铺毛色，斜着歪头时也不露出前一行深色的接缝。
 for(const rim of [true,false])for(let j=0;j<22;j++){
  const w=j<4?7+j*2:j<18?14:j===18?13:j===19?11:j===20?9:7;
  if(rim)r(-w-1,j-7,2*w+2,2,ink);
  else if(j>0&&j<21)r(-w,j-7,2*w,1.55,j<=2?sun:j>14?chest:ginger)
 }
 for(const i of [-6,-1,4])r(i,-6,3,i===-1?6:4,rust);
 for(const i of [-6,6]){
  if(closed){r(i-2,4,5,1,ink);r(i-1,3,3,1,ink)}
  else{r(i-2,1,4,6,ink);r(i-1,1,3,2,'#f5ffff');r(i,6,2,1,'#81413c')}
  r(i-2,8,4,1,'#f56e4e');
  r((i<0?-16:10),8,6,1,'#713335');r((i<0?-17:11),10,6,1,'#713335')
 }
 r(-4,8,9,5,paw);r(-2,7,4,2,'#903747');r(-1,9,2,2,ink);
 if(yawn){r(-3,9,6,6,ink);r(-2,12,4,2,'#f48686')}
 else{r(-3,11,2,1,ink);r(1,11,2,1,ink)}
 c.restore();
 const bx=10+(belly?12:18)*bat,by=3+5*reach+breath;
 for(const rim of [true,false])for(let j=0;j<=round(bx-4);j++){
  const y=round(2+(by-breath-1)*Math.min(1,j/(bx-6)))+breath;
  if(rim)r(2+j,y-3,5,6,ink);else r(3+j,y-2,3,4,j<3?chest:ginger)
 }
 r(bx-2,by-3,9,7,ink);r(bx-1,by-2,7,5,paw);
 for(const i of [1,3])r(bx+i,by+1,1,2,'#dd8851');
 c.restore();
 if(first||belly)Art.icon(c,'heart',299,62+3*sin(t*3),1.45);
 if(ears){
  const wave=(t+.48)%2;
  if(wave<1.36)for(let j=0;j<3;j++){
   const x=325+j*16,y=39+3*j;
   for(let i=0;i<9;i++)r(x+9*sin(i*.38),y+5*i,5,6,wave>=.12*j?'#fff9aa':'#e9963b')
  }
 }
}
return {draw,cat,background,scene,walker,porch}
})();

