/* 港口小事的十二幕手绘像素舞台。纪念封面只使用本地角色与画笔。 */
((root)=>{
'use strict';
const {sin,cos,round,abs,min,max,floor,PI}=Math;
const ink='#281c38',red='#ee4e3d',brass='#9e5539',gold='#ffc355',paper='#fff4c7',mint='#9df4bf';
const paint=c=>TideMarketArt.paint(c),actor=(...args)=>TideBondArt.face(...args);
function neon(c,x,y,t,scare=false){
 const {r,line,star,sun}=paint(c),glow=sin(t*2)>.18?'#92ffe7':'#fff297';
 c.save();c.translate(round(x),round(y));
 if(scare){
  r(-2,-7,5,34,ink);r(-1,1,3,26,brass);line(-14,24,0,10,ink);line(0,10,12,22,ink);
  for(let i=-20;i<22;i++)r(i,5+abs(i)*.3,1,5,i%3?'#cb5239':gold)
 }
 r(-22,-10,45,19,ink);r(-21,-9,43,17,'#932268');r(-20,-8,41,15,'#ff96b4');r(-19,-7,39,13,'#282251');
 for(const k of [-17,17]){star(k,-1,1,glow);r(k-2,-4,1,1,paper)}
 for(let j=-5;j<=5;j++){
  const h=round(10*Math.sqrt(1-(j/5)**2));r(-h,j-1,h*2+1,1,glow);r(-13,j-1,5-abs(j),1,'#fd687c')
 }
 r(4,-3,3,3,ink);r(5,-3,1,1,paper);r(-5,1,5,2,'#309493');
 for(let j=0;j<8;j++)for(const a of [-1,1])r(-17+5*j,a*8-1,2,1,j%2?gold:glow);
 if(scare){r(-13,-13,27,4,ink);r(-8,-18,16,6,ink);r(-7,-17,14,6,gold);r(-11,-13,23,2,paper)}
 c.restore()
}
function table(c,x,y,w){
 const {r}=paint(c);
 r(x-w/2,y,w,32,ink);r(x-w/2+2,y+2,w-4,7,'#edab6b');r(x-w/2+2,y+3,w-4,1,paper);
 r(x-w/2+3,y+11,w-6,17,'#813e48');
 for(let j=5;j<w-8;j+=10){r(x-w/2+j,y+11,8,16,'#bb523e');r(x-w/2+j,y+11,1,14,'#e8814c')}
}
function bowl(c,x,y,t,kind=0){
 const {r,line}=paint(c);
 for(let j=0;j<8;j++){
  const h=13-floor(j*.6);r(x-h,y-9+j,h*2,1,ink);if(j<7)r(x-h+1,y-9+j,h*2-2,1,j===4?'#3eb2ae':paper)
 }
 r(x-13,y-10,26,2,ink);r(x-10,y-10,20,2,kind?'#1f2d4f':gold);
 r(x-6,y-12,8,3,kind?'#83484b':paper);r(x+1,y-11,4,2,'#66b32b');r(x-5,y-13,2,3,red);
 line(x+3,y-10,x+12,y-19,brass);line(x+6,y-9,x+15,y-17,brass);
 for(let k=0;k<3;k++)for(let j=1;j<9;j++)r(x-8+k*5+sin(j*.66-t*4+k)*2,y-15-j+(t*3%2),1,1,'#fffbd1bd')
}
function fireworks(c,t,x,y,shift){
 const {r,star}=paint(c),u=(t*.57+shift)%1;
 if(u<.29){star(x,y+40-135*u,1,gold);return}
 for(let i=0;i<13;i++){
  const a=i*PI*2/13+shift,b=24*(1-(1-u)**4),col=[red,gold,paper,mint][(i+shift*10|0)%4];
  for(let j=0;j<4;j++){
   const d=(b-16)*(2.9-j*.24),k=y+d*sin(a)+17*(u-.46)**2;
   r(x+d*cos(a),k,u>.85?1:2,1,col)
  }
 }
}
function chef(c,x,y,t,p,scale=1){
 const {r,line,sun}=paint(c);
 c.save();c.translate(x,y);c.scale(scale,scale);
 Art.person(c,'chef',0,0,1,t,p===1?'cook':'idle',1.66,true);
 if(p===0){
  c.save();c.translate(9,-13);c.scale(.84,.84);TideRoomArt.cat(c,paint(c),t,0,0,.93);c.restore();
  r(-5,-18,10,8,ink);r(-5,-17,4,5,'#a0c2c3');r(-1,-17,5,5,'#ffcd90');r(-1,-17,4,1,paper);r(8,-15,7,5,ink);r(9,-14,5,3,'#ffca84')
 }else if(p===1){
  const u=sin(t*4.8),h=abs(u)*29;
  r(12,-20,29,4,ink);r(23,-22,31,5,ink);r(27,-18,24,5,ink);r(30,-14,18,2,'#6e5979');
  line(18,-19,31,-34,'#ced2e8');line(19,-19,32,-34,ink);r(29,-39,6,7,'#f9efdf');
  c.save();c.translate(39+u*3,-29-h);c.rotate(u*.7);Art.fish(c,0,0,0,1,t,1.16);c.restore();
  for(let j=0;j<6;j++)sun(29+(j*11)%22,-24-(t*26+j*15)%26,1,j%2?red:gold)
 }
 c.restore()
}
function deck(c,t,night,fog,party){
 const v=paint(c),{r,line}=v;
 TideMarketArt.sky(c,v,306,131,t,night,fog);
 if(fog)for(let j=0;j<33;j++)r((j*41+t*(2+j%4))%390-78,18+j*23%81,38+j*11%42,4+j%4,'#eefaff47');
 if(party){fireworks(c,t,48,42,.2);fireworks(c,t,257,40,.7)}
 for(const x of [12,292]){r(x-4,3,8,124,ink);r(x-3,6,6,111,brass);r(x-4,35,8,4,'#ffc970')}
 for(let j=0;j<=306;j++){
  const y=4+10*sin(PI*j/306);r(j,y,1,1,ink);
  if(j%31===13){line(j,y,j+sin(t),y+5,ink);TideMarketArt.lamp(v,j+sin(t),y+8,j%2,1)}
 }
 r(0,101,306,32,ink);
 for(let i=0;i<3;i++){
  r(0,103+i*10,306,8,['#95513b','#78413e','#502f39'][i]);r(0,103+i*10,306,1,'#fcb16c');
  for(let j=0;j<9;j++)r(j*53+(i%2)*24,103+i*10,2,9,ink)
 }
}
function scene(c,g,q,row,t,speaker=-1){
 const v=paint(c),{r,line,sun,star}=v,p=row?.pick??-1,n=q.id,night=q.night||n===8||n===11||g.period==='night';
 c.save();c.clearRect(0,0,306,132);
 deck(c,t,night,n===9,n===11);
 const hero=(x=86,dir=1)=>Art.person(c,'hero',x,112,dir,t,'idle',1.66);
 const face=(i,x,dir=-1,scale=1.7,y=112)=>actor(c,i,x,y,t,scale,dir);
 switch(n){
 case 0:
  face(0,91,1);hero(249,-1);table(c,116,86,105);bowl(c,128,88,t);face(10,171,-1,1.18,114);
  r(197,105,19,10,ink);r(198,106,17,7,gold);r(212,106,3,8,paper);Art.fish(c,0,171,117,1,t,.9);break;
 case 1:
  hero(84);face(8,231,-1,1.8,91);table(c,139,94,95);bowl(c,118,95,t,1);bowl(c,156,95,t,1);
  if(p===1)face(9,202,1,1.18,121);else TideBondArt.relic(c,'case',151,57+sin(t*2)*2,t,1.03);break;
 case 2:
  face(2,91,1);face(3,209);table(c,150,92,156);bowl(c,101,93,t);bowl(c,197,93,t);
  for(let j=0;j<7;j++){
   const x=132+j*6+(j%2?1:-1)*(1+sin(t*2.1+j))*10,y=83+sin(t*3+j)*4+j%2*5;
   sun(x,y,5,red);sun(x+1,y+2,3,paper);r(x-4,y-3,2,2,ink);r(x+3,y+3,4,2,red)
  }break;
 case 3:
  hero();face(0,209);table(c,144,92,88);
  r(132,58,26,35,ink);r(134,59,22,32,mint);r(136,66,18,24,'#596331');r(131,55,28,5,paper);r(149,39,4,20,red);
  for(let j=0;j<9;j++)sun(139+j*4%14,86-(j*11)%16,2,ink);
  for(let j=0;j<3;j++)r(139+6*j+sin(j+t*5),51-(t*10+j*5)%15,2,4,'#ddf363');break;
 case 4:
  hero(66);face(4,232);table(c,147,100,114);
  for(let i=0;i<3;i++)TideMarketArt.crop(c,v,2,104+i*42,103,1,t);
  for(let j=0;j<38;j++){const x=147+13*sin(j*.09),h=round(13-j*.32);r(x-h,52+j,2*h+1,1,'#79184d');r(x-h+2,52+j,2*h-1,1,red);if(j<23)r(x+h-5,54+j,3,1,'#ffd079')}
  r(136,49,22,6,'#268855');r(142,41,6,10,'#6dc34b');r(137,40,10,4,'#236147');break;
 case 5:{
  hero(59);const x=p===0?184+79*sin(t*3.3):174+41*sin(t*.8),y=88+5*sin(5*t),d=p===0?Math.sign(cos(t*3.3))||1:1;
  if(p===0)for(let j=0;j<13;j++)r(x-d*(24+j*3),y+(j*14)%29-15,18,1,j%3?paper:gold);
  actor(c,9,x,y+20,t,p===0?1.8:2.04,d);star(x,y-29,3+sin(t*6),paper);break
 }
 case 6:
  face(1,88,1);hero(228,-1);r(149,59,5,51,ink);r(150,58,3,49,brass);
  c.save();c.translate(152,61);c.scale(1.7,1.7);neon(c,0,0,t,p===0);c.restore();break;
 case 7:
  hero(80);TideDeepArt.fish(c,19,211,76+sin(t*2)*6,-1,t,1.85);TideBondArt.relic(c,'keeper',155,78,t,1.23);
  if(p===1)Art.icon(c,'heart',222,41+2*sin(t*5),1.3);break;
 case 8:
  chef(c,144,112,t,p,1.22);
  for(const i of [-1,1])for(const j of [-1,1]){
   const x=146+i*76,y=72+j*43;r(x,y,-i*14,2,paper);r(x,y,2,-j*11,paper)
  }
  sun(253,37,4,red);r(263,35,14,3,paper);break;
 case 9:
  hero(78);Art.person(c,'father',222,112,-1,t,'eat',1.8,true);
  r(204,55,33,6,'#273850');r(212,50,25,6,paper);r(223,52,4,4,gold);table(c,148,96,98);bowl(c,158,97,t);
  if(p===0)TideBondArt.relic(c,'case',127,76,t,1.02);break;
 case 10:
  hero(90);face(5,209);Art.icon(c,'heart',153,49+sin(t*2)*3,1.7);
  if(p===1){for(let j=0;j<5;j++){const x=133+j*8,y=78+(j%3)*4;line(x,y,150,113,'#204f3b');sun(x,y,6,j%2?red:'#e6427c');sun(x,y,2,gold)}}
  else{table(c,149,98,79);Art.fish(c,0,149,86,1,t,1.5)}break;
 case 11:{
  const list=row?TideStreet.guests(row.mask):TideStreet.cast.filter(i=>TideBonds.met(g,i)),x=153-(list.length-1)*12;
  for(const [j,i]of list.entries()){const a=x+24*j;if(i===speaker)Art.person(c,'hero',a,88,a<153?1:-1,t,'idle',1);else face(i,a,a<153?1:-1,i===10?.79:1,86+(j%2)*9)}
  table(c,153,89,248);for(let j=0;j<6;j++)bowl(c,53+39*j,92,t+j,j%2);
  if(speaker>=0)face(speaker,149,1,speaker===10?1.85:2.4,125);
  else hero(147);
  for(let j=0;j<25;j++)r(20+(j*41)%270,(t*47+j*37)%110,2,3,[gold,mint,paper,red][j%4]);break
 }
 }
 if(p!==-1&&n!==11)for(let j=0;j<6;j++)star(38+j*43,31+(j*17)%64,1+2*abs(sin(t*2+j)),j%2?gold:paper);
 c.restore()
}
function cover(c,row){
 const A=TideMarketArt,v=paint(c),{r,sun,line,star}=v;
 c.save();c.scale(5,5);
 r(0,0,216,270,paper);r(4,4,208,262,ink);r(6,6,204,258,'#f2bb62');r(8,8,200,254,'#fff5cc');
 c.save();c.beginPath();c.rect(11,12,194,210);c.clip();c.translate(11,12);A.sky(c,v,194,211,.67,true,false,false);
 sun(108,113,65,'#ef8049');sun(108,109,60,'#ffbd62');sun(108,108,53,'#ffe58e');
 for(const x of [16,177]){line(x,0,x,56,ink);A.lamp(v,x,62,0,2)}
 chef(c,row.pick?76:88,201,.39,row.pick,2.24);table(c,97,188,197);bowl(c,147,191,.3);bowl(c,39,193,.15);
 for(let j=0;j<8;j++)star(9+22*j,50+(j*41)%119,2,j%2?gold:paper);
 c.restore();r(11,207,194,17,ink);r(11,224,194,1,red);
 const title=(y,h,v,col,x=108)=>{
  c.font='900 '+h+'px "PingFang SC", sans-serif';c.fillStyle=col;c.textAlign='center';if(y<60){c.strokeStyle='#182042';c.lineJoin='round';c.lineWidth=h*.115;c.strokeText(v,x,y)}c.fillText(v,x,y)
 };
 title(36,25,'潮汐夜市',paper);title(51,8,'海 港 风 味 志   /   第 '+row.day+' 天',gold);
 title(219,9,'一 条 鱼 ， 两 碗 面',paper);title(246,18,row.pick?'锅铲上场，主厨归位':'灶台下的小食客',ink);
 title(257,7,'★    岛  上  人  物    ·    老  摊  主    ★',brass);c.restore()
}
root.TideStreetArt={scene,neon,cover}
})(globalThis);
