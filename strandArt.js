/* 海平线、远岛、实景与近岸波纹分层位移。两块可复用的像素布景不含人物及拾取物。 */
((host)=>{
'use strict';
const P=host.TidePierPaint,S=host.TideStrand;
const {ink,ivory,wine,brass,tar}=P,{PI,round,sin,cos,abs,max,min,sqrt,floor}=Math;
function windowFrame(p,x,y,w,h,div=1){
 const {r}=p;
 r(x-2,y-2,w+4,h+5,ink);r(x-1,y-1,w+2,h+2,'#bf7745');
 r(x,y,w,h,tar);r(x+2,y+1,w-3,h-2,'#ffc25a');r(x+3,y+2,w-6,h-6,'#fff39b');
 r(x,y+h,w+1,1,'#ffc479');
 for(let j=1;j<=div;j++)r(x+round(j*w/(div+1)),y,2,h,'#82403b');
 r(x+1,y+round(h*.54),w-2,2,'#995035')
}
function eaves(p,x,y,w,h,blue=true){
 const {r,line,poly,log}=p;
 const a=blue?['#1c3450','#265875','#417e89','#74bda8']:['#7e3040','#b53c32','#e85a2a','#ffb559'];
 log(x+4,y+h-4,w-8,8,1);
 poly([x-2,y+h+2,x+10,y-2,x+w-10,y-2,x+w+2,y+h+2],ink);
 poly([x,y+h,x+12,y,x+w-12,y,x+w,y+h],a[1]);
 for(let j=1;j<h;j+=5){
  const step=round(12*(1-j/h));
  r(x+step,y+j,w-2*step+1,1,a[0]);r(x+step,y+j+1,w-2*step+1,1,a[2])
 }
 for(let j=2;j<w-1;j+=7){
  const roof=x+12+j*(w-24)/w;
  line(roof,y,x+j,y+h-1,a[0],2);line(roof-1,y,x+j-1,y+h-2,a[2]);r(x+j-2,y+h-1,5,3,a[0]);r(x+j-2,y+h-2,4,1,a[3])
 }
 r(x+8,y-3,w-16,4,ink);r(x+10,y-3,w-20,1,a[3]);r(x+10,y-2,w-20,2,a[2]);
 for(const d of [x+7,x+w-13]){r(d,y-6,6,5,ink);r(d+1,y-5,3,2,a[3])}
}
function bushes(p,x,y,w,h,rnd,flowers=false){
 const {oval,r}=p;
 for(let j=0;j<w/4;j++){
  const xx=x+rnd()*w,yy=y-rnd()*h,k=round(3+rnd()*9);
  oval(xx,yy,k,round(k*.76),'#163c3d');oval(xx,yy-2,k-1,round(k*.65),'#216855');
  oval(xx-2,yy-4,k*.7,k*.35,'#659444');
  for(let i=0;i<8;i++)r(xx+(rnd()-.5)*k*1.6,yy-3-rnd()*k*.6,1+rnd()*3,1,rnd()<.4?'#b2c951':'#83ae41');
  if(flowers&&rnd()<.63){
   const col=rnd()<.4?'#f66263':'#ffd34f';
   r(xx-1,yy-8,3,4,col);r(xx-2,yy-7,5,2,col);r(xx,yy-7,1,2,ivory)
  }
 }
}
function rocks(p,x,y,sz,rnd){
 const {poly,line,r}=p;
 for(let i=0;i<sz;i+=9){
  const px=x+i,h=round(5+rnd()*24),w=round(8+rnd()*17);
  const top=y-h-6*cos(i*.12);
  poly([px-w,y+2,px-w+4,top+7,px+2,top,px+w-5,top+6,px+w,y+2],'#153548');
  poly([px-w+2,y,px-w+5,top+8,px,top+1,px+3,top+6,px-1,y],'#376079');
  poly([px-w+5,top+8,px,top+1,px+w-6,top+6,px-3,top+8],'#759698');
  line(px-w+5,top+8,px,top+2,'#c6c09a');
  for(let j=0;j<5;j++)r(px+rnd()*8,top+9+rnd()*h*.6,rnd()*3+1,1,'#57657a');
 }
}
function tower(p,rnd){
 const {r,poly,line,oval,log,brassBar}=p;
 rocks(p,-3,203,290,rnd);bushes(p,0,196,290,14,rnd);
 const x=120;
 for(let y=63;y<208;y++){
  const radius=22+floor((y-63)*.14),red=y<81||y>=114&&y<138||y>180;
  const colors=red?['#6a2939','#b93736','#e24b33','#ff8754']:['#625264','#c38d72','#f3d89d','#fff0c1'];
  r(x-radius-2,y,radius*2+5,1,ink);r(x-radius,y,radius*2+1,1,colors[0]);r(x-radius+1,y,radius*1.75,1,colors[1]);
  r(x-radius+1,y,radius*1.3,1,colors[2]);r(x-radius+3,y,radius*.48,1,colors[3]);
  if(!(y%7)){
   r(x-radius,y,2*radius,1,'#7229383b');
   for(let k=(y%2)*8;k<radius*2-5;k+=16){r(x-radius+2+k,y-6,1,6,'#6b344025');r(x-radius+k+1,y-6,9,1,'#fff4a135')}
  }
 }
 for(const y of [81,138,180,201]){const w=round(22+(y-63)*.14);r(x-w-2,y,2*w+5,4,wine);r(x-w-2,y,2*w+5,1,'#ffe6aa')}
 for(const y of [86,147])windowFrame(p,x-13,y,12,19);
 log(x-12,179,25,31);r(x-9,180,19,30,tar);r(x-7,182,13,25,'#225f60');r(x+1,194,3,2,brass);
 for(let i=0;i<4;i++)r(x-16-i*2,202+3*i,32+i*4,2,'#b98559');
 for(const s of [-1,1])line(x+17*s,76,x+s*34,55,ink,3);
 r(x-37,56,75,9,ink);brassBar(x-36,56,73,4);
 r(x-22,28,45,28,ink);r(x-20,30,41,26,'#17475b');r(x-12,32,23,22,'#238d97');oval(x,43,8,10,ivory);
 for(let j=-2;j<=2;j++){r(x+j*9-1,30,2,25,tar);r(x+j*9,33,1,18,'#ffc054')}
 for(let j=-4;j<=4;j++)r(x+j*9,45,2,11,ink);r(x-37,45,75,2,tar);r(x-37,44,75,1,brass);
 poly([x-29,29,x-20,17,x-7,13,x,8,x+8,13,x+20,17,x+29,29],ink);
 poly([x-25,27,x-19,18,x,11,x+20,19,x+24,27],'#ac3036');
 for(let j=0;j<7;j++)line(x-24+8*j,26,x,12,j<4?'#ff9055':'#78243d');
 r(x-30,26,61,5,ink);r(x-29,27,59,2,'#e75233');r(x-1,2,3,11,ink);oval(x,4,2,2,brass);
 // 守塔人的低屋、望远镜和花篱
 log(166,155,79,51);eaves(p,152,131,106,26);windowFrame(p,176,166,27,19,2);
 log(215,164,21,44);r(218,166,15,35,'#29676c');r(218,184,3,3,brass);bushes(p,179,209,111,15,rnd,true);
 bushes(p,-6,208,85,18,rnd,true);
}
function western(p,rnd){
 const {r,line,log,oval,brassBar,poly,rope}=p;
 tower(p,rnd);
 // 海图架附带潮钟
 for(const x of [425,508])log(x,124,9,85);
 log(418,138,105,48,1);r(421,141,100,41,'#4f2c33');r(423,143,96,37,'#edcb87');
 for(let j=0;j<28;j++){
  const a=424+rnd()*86,b=148+rnd()*25;
  r(a,b,3+rnd()*4,2,'#c79058')
 }
 const x=472,y=158;
 for(const [rad,col] of [[26,ink],[25,'#9b4533'],[23,brass],[21,tar],[19,'#17666b']])oval(x,y,rad,rad,col);
 for(let j=0;j<24;j++){
  const a=PI*j/12,length=j%3?17:14;
  line(x+length*cos(a),y+length*sin(a),x+18*cos(a),y+18*sin(a),ivory)
 }
 poly([x,y-17,x+5,y,x-5,y],'#ff6634');poly([x,y+17,x-5,y,x+5,y],ivory);oval(x,y,2,2,brass);
 eaves(p,400,109,139,22);brassBar(413,186,112,4);
 // 钓台，帆布和搁在护栏上的两根鱼竿
 for(const x of [778,893]){
  log(x,103,11,108);brassBar(x-2,109,16,5);
  for(let j=0;j<5;j++)r(x-1,164+j*4,14,2,'#ffda83')
 }
 rope(752,121,929,108,14);rope(783,89,899,96,12);
 poly([754,112,788,91,848,98,900,94,927,108,881,125,802,119],ink);
 poly([757,111,788,93,849,100,900,96,924,108,881,121,801,117],'#e8763d');
 for(let j=0;j<7;j++){
  const x=760+j*23;
  poly([x,112,x+12,99,x+20,99,x+11,115],j%2?'#ffc168':'#f4a255')
 }
 log(785,185,85,19,1);r(787,187,81,11,'#26777a');brassBar(795,187,5,16);brassBar(851,187,5,16);
 for(let j=0;j<2;j++){
  const x=879+j*9;line(x,205,x+36,137+j*16,ink,3);line(x+1,205,x+37,137+j*16,brass,1);
  line(x+36,137+j*16,x+53,184,'#bae1cb');oval(x+53,182,2,4,'#e83c29');r(x+51,179,5,2,ivory)
 }
 for(let i=0;i<4;i++)oval(754+i*7,205,8,3,'#c99573')
}
function eastern(p,rnd){
 const {r,line,log,oval,poly,brassBar}=p;
 // 瓦街背面和沿街的香料铺
 for(const [x,w,top] of [[-29,139,92],[106,126,67],[227,117,96],[344,124,129],[476,150,102]]){
  r(x,top,w,209-top,'#6b3839');log(x+5,top+6,w-10,196-top);
  r(x+11,top+8,w-22,189-top,'#b57955');
  for(let j=top+8;j<200;j+=8)r(x+9,j,w-20,2,'#71353870');
  for(let j=0;j<3;j++)windowFrame(p,x+16+31*j,top+17,21,21);
  eaves(p,x-10,top-22,w+21,27);log(x,top+43,w,5,1)
 }
 log(104,102,172,109);r(111,108,158,91,ink);
 for(let j=0;j<7;j++){r(113+j*22,111,21,68,j%2?'#763e3a':'#683633');r(117+j*22,113,1,59,'#8c4a41')}
 eaves(p,85,80,211,31,false);
 for(let j=0;j<9;j++){
  const x=111+j*18;
  r(x,115,17,18+j%3*3,'#142945');r(x+1,115,14,16+j%3*3,'#12757b');r(x+2,131+j%3*3,13,1,'#77cec0');
  oval(x+8,122,3,3,ivory);r(x+8,119,1,5,wine)
 }
 const colors=['#ef5127','#d09943','#9db53b','#ffaf30','#a24533'];
 for(let row=0;row<2;row++){
  log(111,156+row*22,159,6,1);
  for(let j=0;j<7;j++){
   const x=126+21*j,y=152+row*22,col=colors[(row*3+j)%5];
   oval(x,y,9,8,ink);oval(x,y,8,7,'#ce8038');r(x-7,y-5,14,3,'#f7b25c');
   oval(x,y-5,7,4,col);
   for(let i=0;i<14;i++)r(x-6+rnd()*12,y-6-rnd()*3,2,2,i%3?col:'#ffd274')
  }
 }
 log(100,181,181,28,1);for(let j=0;j<14;j++)log(105+j*12,187,10,21);
 for(const x of [96,272]){log(x,109,12,102);brassBar(x-1,177,15,6)}
 for(let j=0;j<74;j++){
  const x=rnd()*407;
  if(x>91&&x<283)continue;
  r(x,140,1,65,'#4d4231');oval(x,200,5,7,'#4f7444')
 }
 bushes(p,0,207,80,18,rnd,true);bushes(p,303,209,135,24,rnd,true);
 // 日光菜圃。番茄架与豆藤，风向标
 for(const x of [450,597,669]){
  log(x,116,6,97);brassBar(x-1,116,8,4)
 }
 for(let y=136;y<=178;y+=16)log(451,y,220,3,1);
 for(let i=0;i<13;i++)line(451+i*17,124,489+i*15,191,'#dfa360',2);
 for(let i=0;i<16;i++)bushes(p,449+i*14,154+round(sin(i)*12),15,31,rnd);
 for(let j=0;j<34;j++){
  const x=451+rnd()*218,y=137+rnd()*36;
  oval(x,y,4,5,'#993b29');oval(x-1,y-1,3,4,'#f56733');r(x-2,y-3,2,2,'#ffe783');r(x-2,y-6,5,2,'#448a40')
 }
 for(let i=0;i<4;i++){
  const x=439+61*i;bushes(p,x+3,194,49,17,rnd,i%2);
  log(x,192,55,18,1);r(x+4,202,47,2,'#f6ad56');brassBar(x+5,191,4,18);brassBar(x+46,191,4,18)
 }
 log(692,68,5,145);
 // 面向外海的灯棚
 for(const x of [859,1001]){
  log(x,91,14,118);brassBar(x-2,180,18,6);brassBar(x-2,109,18,6);
  r(x+4,117,6,58,'#d13e30');r(x+3,134,7,3,'#f6ab41')
 }
 log(851,93,175,8,1);
 for(const x of [862,982])for(let k=0;k<2;k++)line(x+k,129-k,x+28+k,98+k,ink,4);
 eaves(p,833,55,210,36,true);
 r(912,90,53,24,ink);r(914,92,49,20,brass);r(916,94,45,16,'#8f3432');
 for(let j=0;j<3;j++){oval(924+j*14,102,5,5,'#ffcd55');r(921+j*14,102,7,1,'#d86a30')}
 for(let j=0;j<5;j++){
  const x=881+j*24;
  log(x,192,18,17,1);oval(x+9,188,9,6,'#ff9c39');oval(x+9,187,5,5,'#ffdc73');oval(x+9,183,2,4,ivory)
 }
 log(872,194,129,6,1)
}
function stage(west,source){
 const rnd=P.random(29);
 return P.layer(S.width,360,(p,c)=>{
  const {log,rope,r,brassBar}=p;
  for(let j=0;j<12;j++){
   const x=j*98;
   if(j<11)rope(x+4,181,x+102,181,9);
   log(x,176,9,42);brassBar(x-1,174,11,4);
   for(let k=0;k<4;k++)r(x-2,184+k*3,13,2,k%2?'#fabf6d':'#d7914d')
  }
  if(west)western(p,rnd);else eastern(p,rnd);
  for(let x=12;x<S.width;x+=78){
   const h=49+round(8*rnd());log(x,232,12,h);
   for(let j=0;j<6;j++)r(x-2,238+4*j,16,3,j%2?'#705053':'#aa775c');
   p.line(x+10,266,x+44,232,ink,6);p.line(x+10,266,x+44,232,'#854447',3);
   p.oval(x+6,232+h,13,2,'#1726448a');r(x-3,h+231,21,1,'#74bfb7')
  }
  r(0,210,S.width,26,ink);
  if(source?.naturalWidth){
   for(let j=0;j<2;j++)c.drawImage(source,round(source.naturalWidth*70/640),round(source.naturalHeight*218/360),round(source.naturalWidth*560/640),round(source.naturalHeight*22/360),j*544,211,544,22)
  }else for(let x=0;x<S.width;x+=48)log(x,211,47,20,1);
  r(0,211,S.width,1,'#ffe196d4');r(0,219,S.width,2,'#6a2c3478');
  for(let i=0;i<89;i++)r(rnd()*S.width,211+rnd()*9,6+rnd()*15,1,i%3?'#552c342a':'#ffedb86b');
  for(let x=0;x<S.width;x+=68){
   log(x+2,225,63,6,1);r(x+4,227,2,2,ivory);r(x+59,227,2,2,ivory)
  }
 })
}
function whale(c,p,x,y,t){
 const {poly,r,oval}=p;
 c.save();c.translate(round(x),round(y));c.rotate((t-.5)*1.42);
 const h=round(9*sin(t*PI*2));
 poly([-40,0,-68,-8+h,-82,h-22,-73,h-22,-53,h-13,-45,h-26,-38,h-16,-49,h+1],ink);
 poly([-40,0,-68,-9+h,-77,h-20,-53,h-11,-44,h-22,-41,h-16,-47,h-2],'#3383a4');
 poly([-65,h-8,-20,-16,-28,-24,-16,-23,-8,-18,39,-18,50,-9,55,0,51,9,33,17,-7,15,-33,6,-65,h-2],ink);
 oval(20,0,34,20,ink);oval(18,-1,34,18,'#205279');
 poly([-63,h-7,-20,-13,-22,-20,-8,-16,19,-16,32,4,4,13,-61,h-3],'#205279');
 poly([-56,h-7,2,-16,21,-18,39,-14,47,-10,30,-10,15,-12,-20,-8],'#458fa6');
 poly([-36,3,10,4,28,8,52,1,47,10,32,17,11,17],'#c6e6d0');
 for(let j=0;j<8;j++)r(16+3*j,9,1,round(6-abs(j-4)*.63),'#82babc');
 poly([11,2,-18,13,-32,26,-12,22,21,5],ink);poly([11,4,-14,14,-25,23,-12,20,17,5],'#3186a6');
 for(let j=0;j<7;j++)r(-25+5*j,-7+sin(j*3.65)*2,3,1,'#9cddda');
 oval(29,0,2,2,ink);r(30,-1,1,1,'#ffffff');c.restore()
}
function breach(c,p,t,steady){
 const k=steady?.51:max(0,min(1,(t-.7)/3.4)),x=258+241*k,y=205-119*4*k*(1-k);
 c.save();c.beginPath();c.rect(0,0,640,161);c.clip();
 if(t>.58&&t<4.2)whale(c,p,x,y,k);
 c.restore();
 for(let j=0;j<2;j++){
  const a=(t-(j?3.51:.64))/1.3;if(a<0||a>1||steady)continue;
  const xx=j?470:291,w=round(83*a);
  p.oval(xx,163,w,3,'#d1fffbb8');p.oval(xx,163,w*.9,2,'#35aebbcc');
  for(let i=0;i<73;i++){
   const z=abs(sin(i*19.8)),h=z*46*4*a*(1-a);
   p.r(xx+sin(i*7)*w,160-h,round(4-2*a),1+round(h*.08),i%4?'#fff9da':'#82eade')
  }
 }
}
function flies(p,t,phase,cam,bright){
 const {glow,r,oval}=p;
 for(let j=0;j<(bright?24:12);j++){
  const k=(phase*.11+j*.382)%1,w=3+round(j%3),color=bright?['#fa8242','#5bdfcd','#fc799a'][j%3]:'#f9852c';
  const x=935-cam-12-k*(53+33*(j%11))+12*cos(.74*t+j*2.1),y=188-k*217;
  glow(x,y,5*w,color+'87');oval(x,y,w,w+1,color);
  r(x-1,y-2,3,5,ivory);r(x-2,y+w,5,2,wine);r(x,y+w+1,1,3,brass)
 }
}
function create(c,piers,backdrop){
 const p=P.paint(c);
 let scene,isWest,loaded;
 function draw(g,view,t,walk,dir,target,flash,festival,steady){
  const q=g.strand,west=q.side==='west',night=g.period==='night',dusk=g.period==='dusk';
  const cam=S.camera(q.x),x=q.x-cam,heroY=222,lit=S.ready(g);
  const {r,oval,star,glow,poly,line,lantern}=p;
  if(!scene||isWest!==west||!!piers.naturalWidth!==loaded){
   scene=stage(west,piers);isWest=west;loaded=!!piers.naturalWidth
  }
  c.save();c.imageSmoothingEnabled=false;
  P.sea(c,p,night||dusk?backdrop.B:backdrop.C,g.period,t,cam);
  for(let i=0;i<3;i++){
   const fx=(i*371+t*(3+i*2)+101)%911-90-cam*.22;
   rootBoat(c,fx,142+7*i+sin(t+i)*1.4,t,i)
  }
  if(west&&q.lamp&&lit&&cam<250)breach(c,p,flash,steady);
  // 浪沿和灯光倒影，覆盖到近处木排脚下
  for(let j=0;j<13;j++){
   const a=j*82-48-cam*.66;
   for(let i=0;i<7;i++)r(a+5*cos(t*2.1+j+i*7.8)-i*.71,269+(j*17)%21+i*4,7+5*sin(j*41+i*4-t*3),1,i%2?'#1358766f':'#b4ffff8b')
  }
  c.drawImage(scene,-cam,0);
  if(night||dusk){
   c.save();c.globalCompositeOperation='source-atop';
   r(0,0,640,360,night?'#0e104953':'#b4432c18');c.restore()
  }
  c.save();c.translate(-cam,0);
  if(west){
   const beam=steady?0:cos(t*.67);
   if(q.lamp){
    const end=beam*725;
    poly([120,42,120+end,39-abs(end)*.045,120+end,51+abs(end)*.156,120,46],night?'#fff8bf4d':'#fffbad60');
    poly([120,42,120+end,46,120+end,51+abs(end)*.083,120,46],'#fff6bc42');
    glow(120,43,night?75:42,'#ffd663e5');oval(120,43,6,7,'#fffbe4');star(120,42,'#fffdbd',11)
   }
   lantern(233,158,t);lantern(787,121,t,true);lantern(896,121,t);
   if(night){glow(181,172,30,'#ffbe5686');glow(456,148,29,'#ffb55c3b')}
  }else{
   // 两列灯笼和街口的纸风车
   for(const x of [96,275,861,1004]){
    lantern(x+5,113,t,(x===275||x===1004));if(night)glow(x+5,126,29,'#ffae44ac')
   }
   for(let j=0;j<4;j++){
    const a=t*1.83+j*PI*.5,v=cos(a),w=sin(a);
    poly([694,74,694+25*v,74+25*w,694+15*v-10*w,74+15*w+10*v],j%2?'#e55738':'#198d90');
    line(694,74,694+25*v,74+25*w,ivory)
   }
   oval(694,74,4,4,ink);oval(694,74,2,2,brass);
   for(let j=0;j<9;j++){
    const x=284+j*70,y=48+sin(j*1.79)*7;
    if(j<8)p.rope(x,y,x+70,48+sin((j+1)*1.79)*7,12);
    lantern(x,y,t,j%3===1);if(night)glow(x,y+12,32,'#ff98369b')
   }
  }
  for(let j=0;j<14;j++){
   const xx=j*77+15;
   if(xx<cam-25||xx>cam+667)continue;
   if(j%2){lantern(xx+14,234,t);if(night||dusk)glow(xx+14,249,27,'#ffac639d')}
   const sx=xx+round(sin(t*2+j)*5),sy=282+(j%3)*2;
   for(let i=0;i<4;i++)r(sx+cos(t+i)*5-i,sy+i*2,7+i*2,1,i%2?'#c3f3eb':'#298598')
  }
  if(west){
   view.person('aunt',223,210,-1,t,'idle',1.06);
   if(!night)view.person('sailor',756,212,-1,t,'idle',1.04);
   for(const x of [321,979]){p.log(x,195,24,14,1);p.log(x+5,181,17,12,1);line(x,195,x+22,208,brass,2)}
  }else{
   view.person('owner',243,205,-1,t,'idle',1.16);
   p.log(215,187,53,22,1);
   for(let j=0;j<5;j++){oval(222+j*10,185,5,4,'#9b4023');oval(221+j*10,183,4,3,'#ef8838');r(220+j*10,182,2,1,ivory)}
   p.brassBar(221,188,5,20);p.brassBar(258,188,5,20);
   view.person('neighbor',620,213,-1,t,'idle',1.17);
   view.person('girl',866,214,1,t,'idle',.99);
   if(!night){
    for(let i=0;i<5;i++){
     const bx=490+37*i+34*sin(t*.75+i),by=163+sin(t*1.2+i*9)*16,d=round(2+2*sin(t*7+i));
     r(bx-d,by,2+d,2,'#ffd655');r(bx,by-1,2,d,'#ffeeae');r(bx+1,by,1,3,ink)
    }
   }
  }
  for(const glass of S.shells(g)){
   const x=glass.x,y=205+sin(t*2.6+glass.bit)*3;
   const color=glass.bit===1?'#78ffea':glass.bit===2?'#ff9cad':'#ffdb62';
   glow(x,y,20,color+'cf');poly([x,y-11,x+8,y-1,x,y+11,x-8,y],ink);
   poly([x,y-9,x+6,y-1,x,y+9,x-6,y],color);
   poly([x,y-9,x-1,y+2,x-6,y],ivory);star(x+7,y-9,ivory,3)
  }
  c.restore();
  if(!west&&q.glow===g.day)flies(p,t,steady?4:festival,cam,lit);
  if(target!=null&&target-cam>0&&target-cam<640)star(target-cam,218,ivory,5);
  view.person('hero',x,heroY,dir,t,walk?'walk':'idle',1.35);
  for(let i=0;i<4;i++){r(x-5+i,heroY-57+i+sin(t*3),10-2*i,1,ink);r(x-4+i,heroY-57+i+sin(t*3),8-2*i,1,'#ffe67a')}
  for(let i=0;i<5;i++){
   const fx=694-((t*(16+i%2*8)+i*169+cam*1.25)%768),fy=308+(jitter(i)*29)+2*sin(t+i);
   c.globalAlpha=.66;host.Art.fish(c,i%2,fx,fy,-1,t+i,.9);c.globalAlpha=1
  }
  view.seaSpark(299,t,640,night||dusk);c.restore()
 }
 function fishing(ctx,g,q,idle,steady){
  const field=P.paint(ctx),{r,oval,line,glow,star}=field,t=steady?0:q.age,b=q.stage==='bite',reel=q.stage==='reel';
  const pic=g.period==='day'?backdrop.C:backdrop.B;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(pic.naturalWidth)ctx.drawImage(pic,0,-66,492,279);else r(0,0,492,112,'#1b7086');
  r(0,0,492,112,g.period==='night'?'#062244a1':'#06416232');
  for(let i=0;i<37;i++)r(i*131%495+6*cos(t+i),43+i*19%67,2+sin(t+i*9)*2,1,'#fff8cba9');
  const cast=idle?0:steady?1:min(1,t/.42);
  const pull=reel&&q.pull,tell=reel&&q.beat==='tell',snap=steady?0:q.bounce,force=reel?q.kick:0;
  const dx=reel&&!steady?(q.id===0?force*.64:q.id===1?force*.12:q.id===2?force*.43+sin(14*t)*8:force*.49):0;
  const dy=reel&&!steady?(q.id===1?max(0,force)*.46:q.id===2?sin(15*t)*10:sin(5*t)*5):0;
  const nibble=!steady&&q.stage==='float'&&t>q.strike-.42?6*sin((q.strike-t)*29):0;
  const x=idle?168:round(168+185*cast-183*q.haul+dx);
  const y=b?85:reel?58+dy:idle?30:30+20*cast-27*sin(cast*PI)+sin(t*4)*2+nibble;
  const bend=reel?q.tension/100:0;
  const end=reel?148+14*bend-7*Number(q.held):152,top=reel?7+30*bend-7*Number(q.held)+snap*7:8;
  field.log(-2,69,104,13,1);field.log(77,76,11,38);
  host.Art.person(ctx,'hero',62,67,1,t,'idle',1.37);
  const rod=(w,color,offset)=>{
   let px=68,py=55;
   for(let i=1;i<=10;i++){
    const a=i/10,k=1-a;
    const rx=k*k*68+2*k*a*(118+12*bend)+a*a*end;
    const ry=k*k*55+2*k*a*(27-34*bend)+a*a*top;
    line(px,py+offset,rx,ry+offset,color,w);px=rx;py=ry
   }
  };
  rod(3,ink,0);rod(1,q.tension>80?'#ff7953':brass,-1);
  ctx.strokeStyle=q.tension>80?'#ff7654':ivory;
  ctx.beginPath();ctx.moveTo(end,top);
  ctx.quadraticCurveTo((end+x)/2,(y+top)/2+(reel?max(0,26-48*bend):18),x,y);ctx.stroke();
  if(tell){glow(x,y,39,'#ffc03c8a');for(let i=-1;i<=1;i++)star(x+i*11,y-23-3*cos(t*9),ivory,2)}
  if(reel&&q.flash>0)glow(end,top,14,'#ffe06ca6');
  if(reel&&q.miss>0)glow(end,top,15,'#ff774fa6');
  if(!idle){
   const fx=(reel?x+1:353+23*sin(t*1.5)),fy=reel?y+3:81+8*cos(t*1.3);
   glow(fx,fy,38,'#35c0b944');host.Art.fish(ctx,q.id,fx,fy,force>6?1:-1,t+(steady?0:.19*force/64),1.78)
  }
  if(!reel){
   oval(x,y,4,10,ink);oval(x,y,3,9,'#ed542b');r(x-3,y,7,6,ivory);
   if(b){glow(x,y-34,27,'#ffc944a0');r(x-3,y-52,7,16,ivory);r(x-2,y-33,5,5,ivory)}
  }
  if(!idle)for(let i=0;i<4;i++)r(x-12-i*4+sin(i+t*3)*5,y+5+i*3,24+i*7,1,i%2?'#acf0f4':'#f2fdff');
  if(reel&&q.pull)for(let i=0;i<5;i++)star(x+i*8-15,y-13+sin(i*4+t)*6,ivory,1);
  ctx.restore()
 }
 return {draw,fishing}
}
const jitter=i=>abs(sin(i*4.2+3.1));
function rootBoat(c,x,y,t,i){
 host.TideChart.boat(c,x,y,1,t,.73+.32*(i%2),i%2?'#ae412a':'#197a90')
}
// 俯瞰整段海堤的横向导览图。金色指针标记实地位置。
function chart(canvas,plan,g){
 const c=canvas.getContext('2d'),p=P.paint(c),{r,line,poly,oval,glow,brassBar,log}=p;
 c.imageSmoothingEnabled=false;
 const night=g.period==='night',dusk=g.period==='dusk';
 const sky=c.createLinearGradient(0,0,0,82);
 sky.addColorStop(0,night?'#122047':dusk?'#6c4766':'#3d9ec6');
 sky.addColorStop(1,night?'#36718b':dusk?'#ffbc75':'#fee6ac');r(0,0,512,103,sky);
 glow(278,28,47,night?'#ffffc675':'#ffdf639b');oval(278,28,12,12,ivory);
 for(let i=0;i<40;i++){
  const x=(i*141)%520,y=4+(i*37)%54;
  if(night)p.star(x,y,ivory,i%3?0:1);
  else if(i%5===4){r(x,y,16,2,'#ffefc1c2');r(x+3,y-2,8,2,'#fff8e1b0')}
 }
 for(let i=0;i<13;i++){
  const x=round(i*47-20),y=round(16*sin(i*8.91));
  poly([x-53,72,x-8,48+y,x+9,46+y,x+59,72],night?'#172c53':'#50809b')
 }
 r(0,65,512,41,night?'#225072':'#2187a5');
 for(let i=0;i<57;i++)r((231*i)%512,67+i%8,i%5+3,1,night?'#457f9b':'#8cd2ce');
 // 灯塔、港船、红棚和灯市
 poly([47,74,55,28,72,28,82,74],ink);poly([50,73,57,29,70,29,79,73],ivory);
 for(let y of [38,56])r(56-(y-30)/5,y,16+(y-30)*.4,6,'#cd412d');
 windowFrame(p,61,58,6,14,0);log(46,29,34,4,1);windowFrame(p,55,15,17,12,1);
 poly([47,14,64,4,80,14],wine);poly([51,12,64,5,75,12],'#ef6736');
 glow(62,21,21,'#ffba4ec2');p.star(63,21,ivory,4);
 log(193,22,3,44);p.flag(192,22,25,12,0,'#bd392c',-1);
 p.rope(192,26,152,52,5);p.rope(193,26,237,44,5);windowFrame(p,180,43,25,17,2);
 brassBar(174,40,37,4);poly([146,52,204,54,242,43,226,73,160,73],ink);
 poly([151,55,203,56,238,47,225,70,162,70],'#167686');line(158,62,228,58,ivory,3);
 oval(175,62,6,6,ink);oval(175,62,4,4,'#387b85');
 for(let x of [320,448]){
  for(const d of [-1,1])log(x-3+30*d,40,6,33);
  eaves(p,x-40,26,80,13,x===448);
  log(x-33,62,66,12,1);p.rope(x-27,45,x+26,45,9);
  if(x===320){for(let i=0;i<8;i++)r(x-31+i*8,46,7,10,i%2?'#c63c32':'#fff3b7')}
  else for(let j=-1;j<=1;j++)p.lantern(x+j*18,43,j,!j)
 }
 log(5,74,502,6,1);
 for(let x=16;x<510;x+=32)log(x,80,5,10);
 r(0,87,512,19,tar);r(19,94,475,3,'#0e1e35');r(19,94,475,1,'#71abbe');
 const x=max(19,min(493,128*plan.pin));
 r(19,94,x-19,2,brass);
 for(const j of [64,192,320,448]){
  oval(j,94,4,4,ink);oval(j,94,2,2,ivory)
 }
 oval(x,94,7,7,ink);oval(x,94,5,5,brass);p.star(x,94,ivory,3)
}
host.TideStrandArt={create,chart}
})(globalThis);
