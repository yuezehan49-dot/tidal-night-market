/* 两班渡船按岛屿换船身配色。客票盖章后，甲板上相应的客人离船。 */
((root)=>{
'use strict';
const {sin,cos,round,abs}=Math;
const ink='#13213c',paper='#fff6cd',gold='#ffbf42';
function boat(c,x,y,t,day,wave,left,festival=false){
 const {r,line,star,sun}=TideMarketArt.paint(c);
 const color=['#d4463c','#118388','#504699'][(day+2*wave)%3];
 c.save();c.translate(round(x),round(y+sin(t*2)*1.25));
 for(let i=0;i<13;i++){
  const dx=round(110-i*10+4*sin(t+i)),dy=i%4+1;
  r(dx,dy,3+i%6,1,i%3===1?'#eefbf0':'#56cfc9')
 }
 // 船桥、桅灯和迎风的信号旗。
 r(29,-38,2,25,ink);r(30,-38,1,23,paper);r(65,-49,2,32,ink);
 for(let i=0;i<12;i++)r(66+i,-48+round(sin(i*.4-4*t)),1,7-Math.floor(i/3),i<3?paper:'#f04e42');
 for(let j=0;j<2;j++){
  const a=j?67:30,b=j?103:66;
  line(a,-38,b,-23,ink);
  for(let i=0;i<6;i++){
   const u=a+4+i*6,v=-36+i*2.5;
   if(festival){sun(u,v+2,2,'#fcc760');r(u,v+5,1,2,'#ff5340')}
   else{r(u,v,3,3,i%2?gold:'#e74735');r(u+1,v+3,1,2,gold)}
  }
 }
 r(11,-25,46,15,ink);r(13,-24,41,13,paper);r(10,-27,50,3,ink);r(10,-26,48,2,color);
 r(20,-36,10,10,ink);r(21,-35,8,8,'#b54130');r(19,-37,12,3,ink);
 for(let i=0;i<4;i++){const u=16+i*9;r(u,-22,7,8,ink);r(u+1,-21,5,5,'#68cee7');r(u+1,-20,3,2,'#ffffd3')}
 for(let i=0;i<5;i++){
  const f=(i*.2+t*.49)%1;
  c.globalAlpha=(1-f)*.78;sun(24-f*23,-40-f*11,1+round(f*3),'#e8f6ff')
 }
 c.globalAlpha=1;
 for(let i=0;i<6;i++){
  if(!left.includes(i))continue;
  const u=58+i*8,v=-13+sin(t*3+i);
  r(u,v-4,6,5,ink);r(u+1,v-3,4,4,'#ffbd71');r(u,v-5,5,2,i%2?ink:'#984533');
  r(u-1,v+1,7,6,ink);r(u,v+1,5,4,[gold,'#74ebbd','#f16240'][i%3]);r(u+4,v-2,1,1,ink)
 }
 r(5,-10,109,3,ink);r(9,-9,101,2,paper);
 for(let j=0;j<7;j++){
  r(6+j,-7+j,107-3*j,1,ink);
  if(j<6)r(9+j,-7+j,100-3*j,1,j===3?gold:color)
 }
 for(let i=0;i<3;i++){sun(24+28*i,-6,3,paper);sun(24+28*i,-6,1,ink)}
 if(festival)for(let i=0;i<5;i++)star(9+23*i,-14-6*sin(i+t),1,gold);
 c.restore()
}
function banner(c,g,wave,t){
 const {r,sun,star}=TideMarketArt.paint(c),V=TideVisitors,night=g.period==='night',festival=TideRevival.eventOn(g);
 const grad=c.createLinearGradient(0,0,0,55);
 grad.addColorStop(0,night?'#191738':'#14659a');grad.addColorStop(1,night?'#ce6863':'#fce09c');
 r(0,0,202,64,grad);
 const x=wave?26:170;
 sun(x,16,10,paper);sun(x,16,8,night?'#ffe89c':'#ffc860');
 if(!festival&&night)sun(x+5,13,7,'#452d52');
 for(let j=0;j<26;j++)star((37*j)%204,2+(j*13)%31,1,night?'#fff5b1':'#fff9b557');
 for(let i=0;i<20;i++){
  const a=11*i,h=5+(i*7)%16;
  r(a,42-h,12,h+3,'#203550');r(a+1,44-h,10,h+2,'#28516a');
  for(let j=0;j<3;j++)r(a+2+j*3,46-h,1,3,j%2?gold:'#90e6ff')
 }
 r(0,42,202,22,'#165875');
 for(let j=0;j<85;j++)r((53*j+t*5)%202,42+(j*17)%21,2+j%6,1,j%3?'#238ea0':'#9bddd6');
 for(let j=0;j<6;j++)r(x-8+sin(j+t*3)*4,44+j*3,13-j,1,'#ffd489');
 const left=[0,1,2,3,4,5].filter(i=>!g.visitors.today.some(q=>q.slot===wave*6+i));
 boat(c,35+sin(.7*t)*5,53,t,g.day,wave,left,festival);
 for(let j=0;j<3;j++){
  const a=wave?8+14*j:157+14*j;
  r(a,49,5,15,ink);r(a,50,3,14,'#9c5142');r(a-2,48,9,4,ink);r(a-1,48,7,2,'#ffc98e')
 }
}
function face(c,role,t,paid){
 const {r,star}=TideMarketArt.paint(c);
 r(0,0,47,46,ink);r(2,2,43,42,paid?'#3d7567':'#225264');
 r(2,35,43,9,'#163146');Art.person(c,role,23,41,1,t,'idle',1.04);
 if(paid)star(37,9,4,gold)
}
root.TideVisitorArt={boat,banner,face}
})(globalThis);
