/* 尚未收到管线图时，证物板展示旧街剖面。坐标按三个地点的水层和当前鱼灯位置调整。 */
((root)=>{
'use strict';
function spots(g){
 const first=!g.lamp?[134,137]:(!g.lit||g.lit===g.day)?[208,29]:[243,71];
 return [first,!g.gift?[91,24]:g.gift==='sent'||g.reunion?[112,29]:[51,107],[279,148]]
}
function paint(canvas,g){
 const c=canvas.getContext('2d'),v=TideArt.ctx(c),{r,light,star}=v;
 const night=g.period==='night'||g.lit&&g.day<=g.lit;
 const brass='#f7b151',ink='#141a36';
 c.save();c.imageSmoothingEnabled=false;
 const sky=c.createLinearGradient(0,0,0,38);
 sky.addColorStop(0,night?'#181c4e':'#486aa3');sky.addColorStop(1,night?'#5e4885':'#f5ad75');
 r(0,0,320,42,sky);
 for(let i=0;i<24;i++)star((31*i+21)%318,3+(11*i)%26,i%2?'#ffce74':'#e0e7ff',1);
 light(161,22,32,'#ffca76b5');
 for(let j=-9;j<=9;j++){
  const w=Math.round(Math.sqrt(90-j*j));
  r(161-w,j+22,w*2,1,night?'#fff0be':'#ffd270')
 }
 for(let i=0;i<22;i++){
  const h=2+i*7%9;
  r(i*16,38-h,17,h,'#34365a');r(i*16+3,39-h,3,2,brass)
 }
 const sea=c.createLinearGradient(0,38,0,180);
 sea.addColorStop(0,'#208ba2');sea.addColorStop(.43,'#124870');sea.addColorStop(1,'#091832');
 r(0,38,320,142,sea);r(0,38,320,2,'#93d8cc');
 for(let i=0;i<70;i++)r(i*47%320,41+i%9,3+i%12,1,i%3?'#76c8cb':'#c8ead0');
 // 栈桥、岸上的摊灯和开往外海的船。
 for(const x of [26,51,77,206,246,295]){
  r(x,26,6,37,ink);r(x+1,26,3,30,'#854130');r(x+1,26,3,4,brass);
  r(x-1,42,9,2,'#89d5c5')
 }
 v.planks(0,30,89,7);v.planks(201,30,119,7);
 for(let x=230;x<299;x+=51){r(x,8,5,23,ink);r(x+1,8,2,21,'#a5452e')}
 r(223,8,69,6,ink);r(225,7,65,5,'#d23c30');r(231,5,54,3,'#f37034');
 for(let i=0;i<8;i++)r(225+i*8,11,7,4,i%2?'#e3462c':'#ffd480');
 r(251,20,27,9,ink);r(253,22,23,6,'#e57630');r(256,22,16,1,'#ffd784');
 const aboard=g.gift==='sent'||g.reunion;
 if(aboard){
  r(60,23,38,10,ink);r(63,25,33,5,'#af492c');r(66,31,29,3,'#612b30');
  r(68,14,15,10,ink);r(70,16,11,7,'#6ac8d1');r(74,17,2,6,ink);r(66,13,19,3,brass);
  r(87,16,8,7,'#ffefc3');r(86,15,10,2,'#e25431')
 }
 for(let i=0;i<42;i++)r(18+i*53%301,49+i*71%131,1+i%2,1,'#97d8e298');
 for(let i=0;i<17;i++){
  const x=i*22-5,h=5+(i*19)%25;
  r(x,180-h,28,h,'#09142f');r(x+3,181-h,9,2,'#254c68');
  if(i%2){r(x,172-h,3,13,'#188587');r(x-4,176-h,7,2,'#299889');r(x-4,172-h,2,5,'#299889')}
 }
 for(let i=0;i<4;i++){
  const y=61+i*28;
  r(0,y,6,1,'#e6d497');c.fillStyle='#ffeaa6';c.font='10px "Fusion Pixel 12px Proportional SC",sans-serif';c.textAlign='left';c.fillText((i+1)*10+'m',8,y+3)
 }
 if(g.gift&&!g.king)Art.sea(c,'king',78,64,-1,.65,1);
 if(g.lit){
  light(232,21,25,'#ffcd53de');Art.icon(c,'lamp',232,22,1.12);
  for(let i=0;i<9;i++)Art.fish(c,0,154+7*i,55+5*Math.sin(i*1.36),1,.9+i,.45);
  if(g.day>g.lit)Art.sea(c,'turtle',213,71,-1,1,1.12)
 }else if(g.lamp)Art.icon(c,'lamp',232,22,1.12);
 else{
  r(143,147,44,4,'#0a1725');r(147,151,39,5,'#8e4628');
  light(161,134,28,'#ffb33dc7');Art.icon(c,'lamp',161,135,1.32)
 }
 if(!g.gift){
  r(43,20,25,4,ink);r(44,20,23,2,brass);r(45,23,4,7,ink);r(63,23,4,7,ink);r(43,15,25,3,'#a84828');r(44,15,23,1,brass)
 }else if(!aboard){
  for(let j=0;j<7;j++)for(let k=0;k<17;k++)r(64+k*2,98+j*3+Math.sin(k)*2,2,1,j%2?'#6e9d9e':'#acc5ad');
  r(76,100,13,14,ink);r(78,101,9,11,'#f36a3f');r(80,103,5,7,ink);r(77,108,11,2,brass)
 }
 if(g.rescued){
  for(let i=0;i<3;i++){
   const x=253-i%2*7,y=123+i*12;
   r(x,y,72,11,ink);r(x+3,y+2,69,7,'#446083');r(x,y,8,11,'#f38445');r(x+1,y+1,6,9,ink)
  }
  light(212,132,40,'#66cbbb77')
 }
 Art.angler(c,212,138,1,.4,.7);
 for(let i=0;i<3;i++)Art.fish(c,i,135+i*20,87+i*9,1,1+i,.81);
 r(0,0,320,1,ink);r(0,179,320,1,ink);
 c.restore()
}
root.TideCaseArt={paint,spots}
})(globalThis);
