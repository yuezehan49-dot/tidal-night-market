/* 码头晚报。每期的插图和两格演出共用一组道具，报纸和存档都不在绘制时修改。 */
((root)=>{
'use strict';
const {round,sin,cos,min,max,abs,PI}=Math;
const ink='#171c37',wine='#793049',cream='#ffefbc',paper='#ffffe6',wood='#b96738',honey='#ffc345',
 red='#ef4a37',aqua='#60e8e2',teal='#117788',blue='#25659b',sage='#47b881',green='#b7e966';
function frame(c,x,y,scale,fn){
 c.save();c.translate(round(x),round(y));c.scale(scale,scale);fn();c.restore()
}
// 坐标以两位角色之间的桌面为原点。目录小图也只从这里取，不另外保存一张底图。
function prop(c,p,key,t,second,small=false){
 const {r,sun,line,star}=p,w=round(2*sin(t*3)),lift=second?min(1,t*2.8):0;
 const box=(x,y,b,h,k,a=2)=>{r(x,y,b,h,ink);r(x+a,y+a,b-2*a,h-2*a,k)};
 function stick(x,y,a,b,k,size=2){
  for(let j=-1;j<=size;j++)for(let i=-1;i<=size;i++)if(i===-1||i===size||j===-1||j===size)line(x+i,y+j,a+i,b+j,ink);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++)line(x+i,y+j,a+i,b+j,k)
 }
 function twinkle(x,y){star(x,y,5+w,honey);star(x,y,3,paper)}
 function steam(x,y){
  for(let j=0;j<3;j++)for(let i=0;i<7;i++){
   const d=(i*3+t*16+j*8)%22;
   r(x+j*12+3*sin(d*.3+j+t),y-d,3,3,d<12?'#ffffe9cd':'#ffffe990')
  }
 }
 function plate(){
  box(-42,9,84,10,cream);box(-35,15,70,9,teal);r(-37,11,74,4,paper);r(-26,18,42,2,aqua)
 }
 function crab(brown){
  const k=brown?red:teal,z=brown?'#ff9a44':sage,q=brown?honey:aqua;
  for(const d of [-1,1]){
   const a=d*w;
   for(let i=0;i<3;i++)stick(d*(11+3*i),9-i*4,d*(18+6*i),18-2*i+a,k,3);
   const j=second?-20+a:-7+a;
   stick(17*d,3,29*d,j+8,k,4);sun(30*d,j,12,ink);sun(30*d,j,10,k);
   for(let n=0;n<9;n++)r(30*d-5+n*.5,j-14+n,11-n,2,ink);
   r(30*d-6,j+2,10,3,z)
  }
  box(-22,-7,46,19,k);box(-18,-11,37,26,k);r(-17,-6,34,16,z);r(-12,8,24,5,cream);
  for(const i of [-10,10]){box(i-4,-18,10,13,paper);r(i-1,-13,4,6,ink);r(i,-3,3,2,q)}
  r(-5,1,10,2,ink);if(second)twinkle(12,-33)
 }
 function net(){
  for(let i=0;i<=7;i++){
   const x=-47+i*13;
   line(x,-10,min(47,x+28),22,'#7ca7b1');line(x-1,-10,min(47,x+28)-1,22,teal);
   line(x,-10,max(-47,x-28),22,'#7ca7b1');line(x-1,-10,max(-47,x-28)-1,22,teal)
  }
  for(let i=0;i<5;i++)box(-50+i*23,-15,12,9,i%2?honey:red)
 }
 function flap(){
  box(-40,-28,80,49,cream);r(-36,-25,72,22,paper);
  for(const d of [-1,1]){
   line(37*d,17,8*d,-8,wood);line(36*d,17,7*d,-8,wood);
   line(37*d,-25,0,0,wine);line(37*d,-24,0,1,wood)
  }
  sun(0,-2,7,wine);sun(0,-4,5,red);star(-1,-4,2,honey)
 }
 function pouch(){
  box(-33,-13,68,34,wood);box(-27,-24,56,47,'#e89c45');
  r(-29,5,6,12,wood);r(19,-2,7,21,wood);r(-14,-19,4,29,honey);
  box(-26,-29,52,14,wine);r(-19,-27,38,3,red);box(-8,-27,16,12,honey);r(-4,-24,8,5,wine);
  box(-17,-9,34,23,cream);line(-14,-5,0,6,wood);line(13,-5,0,6,wood);sun(0,4,3,red)
 }
 switch(key){
  case 'A1':{
   plate();Art.fish(c,1,0,-2,1,.48,2.59);
   for(const d of [-1,1])for(const j of [-4,4]){
    const y=second?-42+3*d*w:-32+d*6;
    stick(40*d+j,y,d*(second?8:27)+j*.67,second?-4:4,honey,2)
   }
   if(second){box(7,-25+w,16,11,'#fc7850');r(12,-23+w,3,7,cream);twinkle(1,-31)}
   break
  }
  case 'A2':{
   // 蹭饭的是一只灰背狸花，和二楼的橘猫阿葱分开。
   const grey='#948989',stripe='#433b52';
   for(let j=0;j<29;j++){const y=4-j*.92+sin(t*3+j/7)*4;sun(-28-j*.82,y,5,ink);sun(-28-j*.82,y,3,j%9<4?stripe:grey)}
   box(-39,-10,58,30,grey);box(-33,-16,44,37,grey);r(-36,-6,22,18,grey);
   for(let i=0;i<3;i++)r(-28+i*9,-14,4,10,stripe);
   for(const x of [-30,-12,7])box(x,12,13,10,cream);
   for(const a of [1,27])for(let j=0;j<16;j++){r(a-j*.55,-33+j,4+j,2,ink);if(j>4)r(a+1-j*.4,-33+j,j-2,2,'#d98e83')}
   box(-6,-23,43,36,grey);box(-10,-16,51,22,grey);r(-4,-18,37,26,grey);r(-4,1,36,9,cream);
   for(let i=0;i<3;i++)r(6+i*8,-21,4,9,stripe);
   for(const x of [1,24]){r(x,-8,6,second||cos(t*2)>.95?2:7,ink);if(!second&&cos(t*2)<=.95)r(x+1,-7,2,2,honey)}
   r(13,-2,5,4,wine);
   if(second)Art.fish(c,0,20,9+w,-1,t,1.63);else if(!small)Art.fish(c,0,63,13,-1,0,1.47);
   break
  }
  case 'A3':{
   box(-27,10,54,14,blue);box(-37,-2,74,21,'#71c0cd');box(-43,-12,86,23,cream);box(-45,-18,90,14,paper);
   r(-40,-14,80,8,honey);r(-36,1,72,4,teal);r(-18,12,36,4,aqua);
   for(let i=0;i<9;i++){
    const j=-32+8*i,y=-12-4*sin(i+t);
    r(j,y-1,10,4,'#237042');r(j+2,y,6,2,green)
   }
   if(second){
    const y=-17-16*lift+w;
    for(let n=0;n<24;n++){r(6+n*.5+5*sin(n*.21+t),y+n*.75,5,3,'#185b49');r(7+n*.5+5*sin(n*.21+t),y+n*.75,3,2,green)}
    for(const j of [-1,1])stick(48,-46+4*j,5,y+2*j,cream);
    twinkle(-10,-30)
   }else steam(-17,-19);
   break
  }
  case 'A4':{
   for(const x of [-36,-28,23]){box(x,-13,13,37,wood);r(x+2,-6,3,25,honey)}
   box(-45,-23,90,17,wood);r(-42,-20,84,4,honey);r(-31,-14,4,4,ink);
   if(second){for(let j=0;j<5;j++){box(-33+j*14,-43,15,19,j%2?cream:red)}r(-30,-30,65,2,ink)}
   else Art.icon(c,'dish0',9,-34,2.1);
   frame(c,-35,-14,1,()=>{
    c.rotate(second?-.38:.17+w*.09);
    box(-13,-6,27,12,'#88aaba');r(-6,-3,14,4,paper);box(-4,3,10,29,honey)
   });
   twinkle(-12,-4);break
  }
  case 'A5':{
   box(-44,11,88,13,wine);box(-47,-6,94,11,'#c38144');box(-36,-19,72,34,blue);
   box(-39,-21,78,13,honey);r(-32,-18,55,3,cream);r(-27,-4,39,13,teal);
   for(const x of [-25,-8,9]){r(x,-17,6,4,sage);r(x+6,17,7,4,red)}
   steam(-15,-20);
   if(second){const y=-13-13*lift+w;stick(20,y,48,y-15,cream,3);sun(19,y,11,ink);sun(19,y,9,paper);sun(19,y,7,honey)}
   break
  }
  case 'A6':{
   stick(9,-6,47,-24+2*w,wood,6);box(-43,-11,72,13,teal);box(-35,-2,56,13,blue);box(-26,8,36,9,ink);
   r(-37,-9,56,4,aqua);r(-22,10,23,3,'#657daa');
   for(let i=0;i<15;i++){
    const f=min(1,t*1.55+.01*i),d=second?1:f;
    const x=-10+((i*13)%75-35)*d,y=-12-d*(small?30:99)-i%4*4;
    box(x,y,8,7,green);r(x+2,y+2,3,3,sage)
   }
   if(!second)steam(-18,-18);else twinkle(34,-3);
   break
  }
  case 'B1':{
   flap();
   for(let i=0;i<18;i++)r(-34+(i*29)%69,-22+18*(1-abs(34-(i*29)%69)/34)+i%5,3,3,i%2?'#92b7cc':paper);
   if(second){
    const y=-17-lift*13+w;
    sun(13,y,18,wine);sun(13,y,16,'#ff8734');sun(13,y,12,cream);sun(13,y,10,honey);
    for(let j=-1;j<=1;j++)line(4,y+j*7,22,y-j*7,cream);
    for(let j=0;j<28;j++)r(-25+sin(j*.21)*11,y+j*.88,6,4,j%4?honey:'#ff8e28');
    twinkle(40,-22)
   }else twinkle(-26,-28);
   break
  }
  case 'B2':{
   r(-43,13,86,10,ink);r(-40,15,80,5,wood);
   for(const d of [-1,1])stick(7*d,0,10*d,13,honey,3);
   const y=second?w:-2;
   for(let i=0;i<31;i++){
    const a=-16+i*(second?-.72+w*.15:.52);
    r(-11-i,a,8,15,ink);r(-10-i,a+3,8,9,i>24?blue:'#c8d7de')
   }
   sun(-3,-5,18,ink);sun(-3,-6,16,paper);r(-19,-11,32,10,cream);
   for(let j=0;j<20;j++){
    const x=-17+j,b=-6+j*.14;
    r(x,b,2,9-j*.18,ink);r(x+1,b+1,2,6-j*.16,j<6?'#91aec5':'#cee5e6')
   }
   sun(14,-20+y,16,ink);sun(14,-20+y,14,paper);sun(19,-23+y,3,ink);
   box(26,-20+y,18,9,honey);box(26,-14+y,13,second?7:5,red);
   for(const j of [-1,0,1])stick(46,-19+j*7,52,-19+j*12,cream,1);
   break
  }
  case 'B3':{
   const y=second?(small?-40:-39-16*lift+w):-27;
   frame(c,-2,y,1,()=>{
    c.rotate(second?.17:-.17);box(-28,-9,56,14,'#f3813a');r(-24,-7,43,4,honey);
    for(let i=0;i<9;i++)box(-27+i*6,1,6,17-i%2*3,honey,1)
   });
   pouch();
   if(second)twinkle(39,-40);
   break
  }
  case 'B4':{
   box(-43,-34,86,56,paper);r(-39,-30,45,48,'#69c3dc');r(7,-27,2,42,wood);
   r(-39,7,45,11,teal);r(-34,11,23,3,aqua);
   r(-25,-15,16,23,paper);r(-25,-10,16,6,red);r(-26,1,18,6,red);
   box(-28,-24,22,11,honey);r(-27,-27,20,5,red);r(-23,-30,12,4,wine);
   box(19,-27,17,15,red);sun(28,-20,4,honey);
   for(let j=0;j<3;j++)r(13,-5+j*7,21-j,2,wood);
   if(second){twinkle(-17,-19);for(let j=0;j<4;j++)line(-11,-19,4,-25+3*j,cream)}
   break
  }
  case 'B5':{
   if(!small||!second)pouch();
   const size=small?1:second?.82:.53;
   frame(c,small?0:second?25+6*sin(t*2):-4,small?0:second?7:-32+w,size,()=>crab(true));
   break
  }
  case 'B6':{
   frame(c,0,0,1,()=>{
    c.rotate(-.09+w*.012);flap();sun(-22,-13,11,wine);sun(-22,-13,9,cream);sun(-22,-13,7,red);star(-22,-13,4,honey)
   });
   const y=second?-15-abs(sin(t*3))*13:-22;
   box(7,y,35,13,red);box(13,y-6,23,10,honey);sun(24,y-12,11,ink);sun(24,y-12,8,wood);
   r(20,y-18,6,4,honey);r(12,y+10,26,2,wine);
   if(second)for(let i=0;i<5;i++){r(-51+i%3*6,-26+i*8-w,4,6,i%2?aqua:paper)}
   break
  }
  case 'C1':{
   for(let pass=0;pass<2;pass++)for(let j=0;j<26;j++){
    const x=23*cos(j*PI/25),y=-9-28*sin(j*PI/25);sun(x,y,pass?3:5,pass?wood:ink)
   }
   stick(19,2,37,-8,wood,9);stick(34,-8,37,-15,honey,7);box(33,-20,14,9,wood);
   box(-31,-10,60,26,wine);box(-26,-16,51,39,wood);r(-28,-6,53,16,wood);r(-22,7,43,7,'#de7430');
   box(-24,-20,46,9,honey);box(-7,-26,12,9,red);r(-21,-8,6,16,honey);
   if(second){
    r(-14,-7,15,13,honey);twinkle(-14,-5);twinkle(17,9);steam(27,-21)
   }else for(let i=0;i<8;i++)r(-19+i*5,cos(i*1.7)*8,8,7,i%2?teal:sage);
   break
  }
  case 'C2':{
   if(second||small){
    frame(c,0,-5,1,()=>{
     c.rotate(-.69+w*.04);box(-16,-23,32,53,teal);box(-9,-33,18,14,aqua);
     box(-11,-39,22,11,red);r(-10,-16,5,37,aqua);box(-16,-6,32,20,cream);
     r(-14,0,28,6,'#3891c6');r(-10,-11,4,22,paper);r(3,-15,5,6,paper)
    })
   }else{sun(0,-7,27,ink);sun(0,-7,24,teal);sun(0,-10,21,aqua);sun(-8,-17,6,paper)}
   for(const k of [-1,1])for(let i=0;i<22;i++){
    const x=8+k*(25+sin(i/4+t)*9)-9;
    r(x,21-i*2,8,5,teal);r(x+2,21-i*2,5,4,i%4?aqua:green)
   }
   twinkle(24,-25);twinkle(-30,0);break
  }
  case 'C3':{
   net();
   const y=second?-23-w:-7;
   for(let j=0;j<29;j++){
    const x=29+j*.7+sin(j*.19+t)*3;
    r(x-1,y+j*1.2-5,7,5,wine);r(x+1,y+j*1.2-5,4,5,red)
   }
   crab(false);break
  }
  case 'C4':{
   frame(c,second?w:0,-8,1,()=>{
    c.rotate(second?w*.023:-.055);box(-53,-33,106,65,wood);box(-48,-28,96,55,paper);
    c.font='19px "Fusion Pixel 12px Proportional SC", sans-serif';c.textAlign='center';c.textBaseline='middle';
    for(const [j,char] of Array.from('今儿捞了好多').entries()){
     c.fillStyle=j>=4?blue:ink;c.fillText(char,23*(j%3-1),j<3?-11+j%2*3:10+j%3*2)
    }
    r(24,24,17,4,red);r(-39,24,23,4,teal)
   });
   if(second)stick(34,9+w,51,20+w,teal,4);break
  }
  case 'C5':{
   box(-15,-35,35,56,'#1d5866');box(-41,0,61,21,teal);box(-32,-7,51,22,teal);r(-34,2,48,9,teal);
   box(-20,-36,44,12,honey);r(-11,-21,6,21,aqua);r(-14,-5,18,5,teal);r(-23,-2,12,5,aqua);
   box(-44,13,67,10,'#413248');for(let i=-38;i<=12;i+=9)r(i,20,5,5,ink);
   for(let j=0;j<12;j++)r(8+4*sin(j*.37),-30+j*3,4,4,j%3?green:sage);
   if(second)for(let j=0;j<3;j++){const x=33+j*8;sun(x,10-(j*10+t*11)%32,4,teal);sun(x,10-(j*10+t*11)%32,2,aqua)}
   break
  }
  case 'C6':{
   if(!second){
    for(const d of [-1,1])stick(47*d,-12,82*d,-13+2*d,'#b49565',1);
    net()
   }else{
    const y=-18+w;
    r(-1,y-44,2,34,ink);TideMarketArt.lamp(p,0,y,1,3);
    for(let i=0;i<6;i++)r(-12+sin(i+t)*7,5+i*4,22+sin(i)*8,2,i%2?'#ff7935':honey);
    twinkle(34,0);twinkle(-32,15)
   }
   break
  }
 }
}
function cut(c,key){
 c.save();
 const p=TideMarketArt.paint(c),{r}=p;
 r(0,0,64,48,ink);r(2,2,60,44,key[0]==='A'?'#5e3041':key[0]==='B'?'#205380':'#163951');
 r(3,40,58,4,'#0005');r(3,3,58,1,'#fff5');
 frame(c,32,29,.53,()=>prop(c,p,key,1.91,true,true));
 c.restore()
}
function awning(c,v,p,t,key,still){
 const {r,light}=v;
 if(!TidePaint.scene(c,v,'market',t,still))TideMarketArt.sky(c,p,640,360,t,true);
 r(0,0,640,360,key==='A5'?'#0d2144a8':'#240c2084');
 if(key==='A5')for(let i=0;i<10;i++)r((i*311+t*18)%900-220,56+i*16,210,12,'#aff9f623');
 for(const x of [87,532]){
  r(x-3,0,26,240,ink);r(x,0,18,240,'#743637');r(x+2,0,5,230,wood);
  for(let j=0;j<4;j++)r(x-1,85+j*4,20,3,j%2?wood:honey)
 }
 r(69,14,499,37,ink);r(72,17,493,31,'#79392e');r(72,41,493,4,'#b45927');
 // 桌上的新锅正对这根横梁。
 if(key!=='A5')for(let j=0;j<14;j++){
  const x=68+36*j,y=j%2?29:33;
  r(x,0,36,y,ink);r(x+2,0,32,y-2,j%2?'#cb3238':'#f4562b');
  r(x+4,y-7,28,3,j%2?'#ff7a35':'#ffb63c')
 }
 for(const x of [127,513]){
  const y=80+sin(t*2+x)*2;
  r(x-1,44,2,35,ink);light(x,y,63,'#f98025a1');TideMarketArt.lamp(p,x,y,Number(key==='A5'),3.15)
 }
}
function water(c,v,p,t,key,pic){
 const {r,light}=v,{star,line}=p;
 const mail=key[0]==='B',dark=['C2','C6','B4'].includes(key);
 if(pic?.naturalWidth)c.drawImage(pic,-4+round(cos(t*.6)*3),-51,648,364);
 else TideMarketArt.sky(c,p,640,360,t,dark);
 r(0,0,640,360,dark?'#061944bb':mail?'#192b5757':'#02263f4a');
 if(dark){
  for(let i=0;i<44;i++)star(i*179%639,7+i*27%75,sin(t*2+i)>.93?2:0,paper);
  const mx=key==='B4'?437:531;
  p.sun(mx,41,21,cream);p.sun(mx+8,36,19,'#28395d');light(mx-3,42,46,'#ffefb22b')
 }
 if(key==='B4'){
  for(let j=0;j<4;j++)r(529-j*2,82+j*17,17+4*j,18,j%2?red:cream);
  r(526,67,24,18,ink);r(529,70,18,10,honey);r(523,63,30,5,wine);r(530,58,16,6,red);
  for(let i=0;i<11;i++){
   const x=501+7*i,y=150-11*sin(i*.31)+3*sin(i*3.4);
   r(x,y,12,157-y,'#0d132c');r(x+1,y,10,3,'#707e97')
  }
  r(509,157,50,2,'#8fd4e5');r(523,161,22,2,'#ffddb7');
  light(537,75,47+12*sin(t*2),'#ffcd5880');star(538,75,7+round(3*sin(t*3)),paper)
 }
 for(let n=0;n<46;n++){
  const x=(n*109+t*6)%662-14,y=117+n*13%76;
  r(x,y,5+n%12,1,dark?'#84fff94a':'#fffde99a')
 }
 if(key==='C6'){
  // 远岸的串灯在收网后才有完整的倒影。
  for(let j=0;j<9;j++){
   const x=16+j*76,y=63+round(27*abs(sin(j*PI/4)));
   if(j)line(x-76,55+round(27*abs(sin((j-1)*PI/4))),x,y-8,ink);
   light(x,y,32,'#ff8f307d');TideMarketArt.lamp(p,x,y,j%2,1.68);
   for(let i=0;i<9;i++){
    const d=12+round(sin(t*2+i+j)*8);
    r(x-d*.5+5*cos(t*2+i),125+i*7,d,3,i%3===0?'#f3d268bd':'#ff6b3caa')
   }
  }
 }
}
function side(c,v,p,t,key){
 const {r,light}=v,{line}=p;
 const mail=key[0]==='B',high=key==='C6'?191:173;
 r(0,high,640,14,ink);r(0,high+2,640,6,mail?wood:teal);r(0,high+2,640,2,mail?honey:aqua);
 for(let x=30;x<640;x+=144){r(x-6,high-4,12,52,ink);r(x-3,high-2,6,48,wood)}
 for(const d of [-1,1]){
  const x=320+246*d;
  line(x,9,x+d*98,189,ink);line(x+1,9,x+d*98+1,189,ink);
  r(x-6,-10,12,225,ink);r(x-4,-10,8,225,wood);r(x-3,-10,3,225,honey);
  for(let j=0;j<5;j++)r(x-8,127+5*j,16,4,j%2?cream:honey);
  if(mail){
   for(let j=0;j<24;j++)r(x-d*j*2,(key==='B4'?16:49)+j*.45+3*sin(t*3+j*.23),2,26-j,red);
   r(x-6*d-1,key==='B4'?21:54,3,15,honey)
  }else{
   if(d<0){r(x-34,64,36,4,ink);r(x-31,66,2,27,ink);light(x-30,99,34,'#ffc04966');TideMarketArt.lamp(p,x-30,99,0,2)}
   for(let i=0;i<9;i++){
    line(x-29,158+i*5,x+28,164+i*5,teal);
    line(x-29+i*7,162,x-12+i*6,198,'#face78')
   }
  }
 }
}
function scene(c,v,cue,pic){
 const key=cue.paper,shop=key[0]==='A',next=cue.index>0,t=cue.still?1.85:cue.clock;
 const {r,light,planks}=v,p=TideMarketArt.paint(c),story=TideGazette[key].lines;
 const pair=story.map(([who])=>who);
 // 旁白不占用角色位置。讲述时镜头仍停在文中真正的主角身上。
 if(key==='A6'||key==='B5'||key==='C6')pair[0]='你';
 if(key==='C3')pair[1]='你';
 c.save();
 if(shop)awning(c,v,p,t,key,cue.still);
 else water(c,v,p,t,key,pic);
 const dy=shop?0:round(2*sin(t*1.75));
 c.translate(0,dy);
 if(!shop)side(c,v,p,t,key);
 planks(shop?48:0,201,shop?544:640,162);
 r(0,225,640,135,'#25102f60');
 for(let i=0;i<2;i++){
  const who=pair[i],talk=who===cue.who,dir=i?-1:1;
  const offset=key==='C6'?154:130;
  const x=320-dir*offset+(talk?dir*(4+round(3*max(0,sin(min(t*5,PI))))):0);
  if(talk)light(x,144,90,'#ffda7874');
  if(who==='海王'||who==='海龟邮差'){
   const king=who==='海王';
   Art.sea(c,king?'king':'turtle',x,140+round(4*sin(t*2.3)),dir,t,king?2.65:2.94)
  }else{
   const role=TideActs.roles[who],pose=who==='你'&&key==='A1'&&next?'eat':who==='老摊主'&&key==='A6'&&!next?'cook':'idle';
   Art.person(c,role,x,203,dir,t+i*.31,pose,talk?2.95:2.8)
  }
 }
 if(shop||key!=='C6'){
  const y=key==='A2'?124:176;
  v.table(243,y,154);
  for(const x of [250,377]){
   r(x-2,y+6,16,199-y,ink);r(x+1,y+8,10,195-y,wood);r(x+2,y+12,3,189-y,honey)
  }
  r(244,y+5,152,6,ink);r(246,y+6,148,3,shop?red:teal);
  if(key==='A2')Art.icon(c,'dish0',319,y-16,2.45)
 }
 const y=key==='A2'?176:key==='C6'?(next?141:152):key==='A6'?160:152;
 light(320,y-13,77,key==='C2'?'#41ffd7a6':'#ffdd7842');
 frame(c,320,y,key==='C6'?1.32:1,()=>prop(c,p,key,t,next));
 c.restore()
}
root.TideGazetteArt={scene,cut}
})(globalThis);
