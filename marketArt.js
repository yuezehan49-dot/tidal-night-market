/* 三畦菜地共用同一块海港背景。用游戏内日期、时段和作物状态绘制，不在绘制时改档。 */
((root)=>{
'use strict';
const {sin,cos,round,floor,abs,PI,min,max}=Math;
const ink='#20213b',gold='#ffb935',cream='#fff8bf',pale='#ffdb91',wood='#985040';
function paint(c){
 c.imageSmoothingEnabled=false;
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))};
 const sun=(x,y,a,col)=>{
  for(let j=-a;j<=a;j++){
   const w=round(Math.sqrt(a*a-j*j));r(x-w,y+j,2*w+1,1,col)
  }
 };
 const star=(x,y,k,col)=>{r(x-k,y,2*k+1,1,col);r(x,y-k,1,2*k+1,col)};
 const line=(x,y,a,b,col)=>{
  const n=max(abs(b-y),abs(a-x));for(let j=0;j<=n;j++)r(x+(a-x)*j/n,y+(b-y)*j/n,1,1,col)
 };
 return {r,sun,star,line}
}
function sky(c,v,w,h,t,night,rain=false,moon=true){
 const {r,sun,star}=v,at=Math.floor(h*.52),x=w*.72;
 const bands=night?['#181e49','#213361','#304877','#3e6390','#4b7190']:rain?['#46627c','#688799','#79a6af','#9bc1bf','#bccbc5']:['#438dd2','#65b3dc','#85cde0','#f2e3ac','#ffc488'];
 for(let i=0;i<5;i++)r(0,at*i/5,w,at/5+2,bands[i]);
 if(night)for(let j=0;j<90;j++){
  const a=(j*353+5)%w,b=(j*j*5+7*j+7)%at;
  star(a,b,cos(t*1.9+j)>.91?1:0,j%3?'#88ecf9':cream)
 }
 if(!rain&&moon){sun(x,at*.49,Math.round(h*.178),night?'#addfe8':'#ffd990');sun(x,at*.49-1,Math.round(h*.16),night?'#fffada':'#fffee2')}
 for(let a=0;a<5;a++){
  const cx=(w+44+a*109+t*(a%2+1)*1.3)%(w+90)-42,y=8+a%3*9;
  r(cx,y,36,2,night?'#5071a0':rain?'#60728b':'#e1f3e7');
  r(cx+12,y-3,11,3,night?'#456598':rain?'#60728b':'#fffbc6')
 }
 for(let a=0;a<w;a+=3){
  const y=at-4-9*(sin(a*.037+1.5)+.8*sin(a*.065)+1)*.55;
  r(a,y,3,at-y+2,night?'#244567':'#608b8e')
 }
 for(let a=0;a<w;a+=18){
  const y=at-3-(13*a%11);
  r(a,y,16,at-y+1,night?'#172c46':'#52767b');r(a-1,y-2,18,3,night?'#1c2040':'#84556c');
  for(let j=0;j<3;j++)if((a+j)%4)r(a+1+j*5,y+2,2,3,night?gold:'#ffdd91')
 }
 r(0,at,w,h-at,night?'#143a59':rain?'#427e8c':'#318baf');
 for(let i=0;i<w;i+=2)r(i,at,1+(i%7),3,night?'#506687':'#89caca');
 for(let j=0;j<165;j++){
  const px=(j*j*47+j*31)%w,py=at+3+(j*41+j*j*7)%(h-at-4);
  const shimmer=sin(t*2.2+j);
  r(px+5*sin(j+t),py,2+(j*7)%13,1,abs(px-x)<26&&j%2?cream:night?(shimmer>.5?'#85e8f590':j%2?'#1e657c':'#2c8a9b'):(shimmer>.7?'#fff8d6a8':'#87ced2'))
 }
}
function crop(c,v,id,x,y,stage,t){
 const {r,line}=v,k=stage>.98?3:stage>.36?2:1;
 r(x-9,y-1,19,3,'#48263d');r(x-5,y-3,12,3,'#663638');
 if(stage<.1){r(x-3,y-4,5,3,pale);return}
 const lean=sin(t*1.7+x)*1.2;
 for(let n=0;n<2+k;n++){
  const u=n%2?-1:1,w=(4+n*1.6)*u,tip=y-7-k*4+n*1.46;
  for(let j=0;j<y-tip;j++){
   const p=j/(y-tip),a=x+lean*p+w*p*p;
   r(a-1,y-j-1,3,1,j<4&&id===0?'#a0c569':'#20644a');r(a,y-j-1,2,1,j<5?'#f0ed97':n%2?'#5cb052':'#9cd34f')
  }
  if(id>0){r(x+w+lean-3,tip,7,4,'#347848');r(x+w+lean-2,tip-1,5,3,'#a9d248')}
 }
 if(id===2&&k>1)for(const d of [-1,1]){
  const u=x+5*d;r(u-2,y-14,5,7,'#922c3c');r(u-1,y-15,4,6,'#fe5433');r(u,y-14,1,2,cream);r(u+d,y-9,2,3,'#fb7134')
 }
 if(id===1&&k===3){
  r(x-7,y-5,12,5,'#ab6133');r(x-4,y-7,9,6,gold);r(x+3,y-5,5,4,pale);r(x-6,y-4,4,3,cream)
 }
 if(id===0&&k===3)line(x,y-3,x+lean,y-22,'#cbea60')
}
function garden(c,g,t,focus=-1){
 const v=paint(c),{r,line,star}=v,Y=TideRevival,night=g.period==='night',rain=Y.rain(g),w=c.canvas.width,h=c.canvas.height;
 sky(c,v,w,h,t,night,rain);
 r(0,56,w,h-56,'#693b38');r(0,57,w,h-58,'#b87948');
 for(let i=0;i<w;i+=16){r(i,42+(i%3),6,21,ink);r(i+1,43+i%3,4,17,wood);r(i+1,43+i%3,4,2,pale)}
 r(0,51,w,5,ink);r(0,52,w,2,'#e7ac68');
 for(let i=0;i<3;i++){
  const x=11+i*164,q=Y.inspect(g,i),open=!!q;
  r(x-2,65,146,22,ink);r(x,66,142,17,open?'#cd8f4b':'#966350');
  r(x+3,68,136,12,q?.water?'#5e3b45':open?'#854734':'#5b4a40');
  r(x+1,81,140,2,q?.ready?gold:open?'#fbd171':'#695341');
  for(let j=0;j<34;j++)r(x+6+(j*j*11)%125,69+(j*17)%10,4,1,j%3?'#6a3539':'#d19656');
  for(let j=0;j<5;j++){
   const a=x+18+j*26,y=75+j%2*2;
   if(!q){r(a-6,y-5,12,5,'#373944');r(a-4,y-7,7,4,'#757075')}
   else if(q.empty){r(a-3,y-3,7,3,'#412842');r(a-3,y,7,1,'#b67146')}
   else{
    crop(c,v,q.id,a,y,q.ratio,t);
    if(q.ready&&sin(t*3+j)>.4)star(a+6,y-20,2,cream)
   }
  }
  if(Y.has(g,0)){r(x,63,142,2,'#90b5bd');r(x+4,61,4,8,ink);r(x+133,61,4,8,ink)}
  if(i===focus){r(x,84,142,2,gold);r(x,65,2,20,cream);r(x+140,65,2,20,cream)}
 }
 if(TideStreet.effects(g).scare)TideStreetArt.neon(c,160,33,t,true);
 if(rain)for(let j=0;j<45;j++){const y=(j*43+t*68)%h,x=(j*59-y*.23+w)%w;line(x,y,x-1,y+4,'#c6f1ef')}
}
function lamp(v,x,y,kind=0,scale=1){
 const box=(i,j,w,h,col)=>v.r(x+i*scale,y+j*scale,max(1,w*scale),max(1,h*scale),col);
 box(-5,-3,10,6,ink);box(-3,-5,6,10,ink);box(-4,-3,8,6,kind?'#e89224':'#cf3651');
 box(-3,-4,6,8,kind?'#feca39':'#ff6035');box(-1,-3,2,6,cream);box(-2,-5,4,1,'#fce297');
 box(-2,4,4,2,ink);box(0,6,1,3,gold);box(-1,8,3,2,'#ee442b')
}
function street(c,g,t,burst=false){
 const v=paint(c),{r,line,star}=v,w=c.canvas.width,h=c.canvas.height;
 sky(c,v,w,h,t,true);
 const lit=g.revival.level+Math.min(2,Number(TideRevival.eventOn(g))*2);
 for(let k=0;k<=w;k++){
  const y=3+12*abs(sin(k*2*PI/w));r(k,y,1,1,ink);
  if(k%21===10&&k%5<lit)lamp(v,k+sin(t+k)*1.2,y+5,k%2,.82)
 }
 for(let a=0;a<2;a++){
  const x=a?w-82:6;r(x,42,76,h-42,ink);
  for(let i=0;i<9;i++){r(x+i*8+2,46,7,34,i%2?'#a54541':'#7c3b41');r(x+i*8+3,55,5,17,i%2?'#fbc260':'#ef8a38')}
  r(x-5,40,86,6,ink);r(x-4,41,84,3,'#bd3a47');r(x,36,76,5,'#e55044');r(x+5,34,66,3,'#ff8853');
  lamp(v,x+8,49,1);lamp(v,x+68,49,1)
 }
 for(let j=0;j<lit*4;j++){
  const x=98+(j*137+t*4)%(w-186),y=49+j*31%(h-52)+sin(j+t*1.7)*1.5;
  r(x-6,y,13,2,'#fa9b3e');r(x-4,y+2,9,1,'#95333c');r(x-2,y-3,5,3,cream);r(x,y-5,1,3,gold);
  r(x-3,y+6,6,1,'#d18441');r(x-2,y+9,3,1,gold)
 }
 if(burst)for(let j=0;j<14;j++){
  const x=100+(j*199)%Math.max(40,w-200)+4*sin(j+t),y=h+10-(j*43+12*t)%(h+29);
  lamp(v,x,y,j%2,1.06);if(sin(2*t+j)>.72)star(x+6,y-7,2,pale)
 }
 for(const [x,id,s] of [[23,'chef',1],[57,'hero',-1],[w-58,'sailor',1],[w-24,'father',-1]])Art.person(c,id,x,h-1,s,t,'idle',.96)
}
function judge(c,x,y,t,scale=1){
 c.save();c.translate(round(x),round(y));c.scale(scale,scale);const v=paint(c),{r,line}=v;
 Art.person(c,'owner',0,0,-1,t,'idle',1.18);
 const b=sin(t*3)>.7?1:0;
 r(-16,-39+b,27,23,ink);r(-13,-42+b,21,6,'#41354f');r(-15,-36+b,23,13,'#a54d3e');r(-11,-34+b,17,10,'#f5ba7c');
 r(-15,-32+b,22,2,ink);r(-14,-32+b,8,6,ink);r(-4,-32+b,9,6,ink);r(-12,-31+b,4,1,cream);r(-2,-31+b,4,1,cream);
 for(let j=-3;j<=3;j++){
  const a=j*3-3;r(a,-23+b,4,7+round(5*cos(j*.6)),ink);r(a,-24+b,3,6+round(5*cos(j*.6)),'#228979')
 }
 r(-7,-23+b,6,2,'#673949');r(-16,-38+b,22,4,'#392f43');r(3,-44+b,3,8,gold);r(5,-45+b,3,3,cream);
 c.restore()
}
function scene(c,v,g,cue){
 const {r,light,planks}=v,p=paint(c),t=cue.still?2.6:cue.clock,n=cue.id,i=cue.index;
 const crowd=n==='节庆1'||n==='复兴4',food=n==='节庆2'||n==='复兴3';
 const person=(id,x,dir=1,y=203,scale=2.1,pose='idle')=>{
  if(TideActs.roles[cue.who]===id)light(x,y-44,75,'#ffee745a');
  Art.person(c,id,round(x),y,dir,t+x/1000,pose,scale)
 };
 c.save();
 if(!TidePaint.scene(c,v,crowd?'banquet':'market',t,cue.still))r(0,0,640,360,'#153149');
 r(0,0,640,360,'#13162f70');
 planks(48,201,544,22);r(48,223,544,10,'#160c2299');
 if(crowd||n==='节庆2'){
  for(let j=0;j<27;j++){
   const x=12+j*24,y=17+abs(sin(x/78))*27;
   if(j>0)p.line(x-24,17+abs(sin((x-24)/78))*27,x,y,ink);
   light(x,y,23,'#ffb75075');lamp(p,x,y+5,j%2,1.36)
  }
 }
 if(n==='节庆2'){
  const jump=i===5?min(1,t*.54):0;
  person('carpenter',119,1);person('hero',218,1,203,2.25,'cook');person('aunt',325,1);person('chef',511,-1);
  judge(c,420+jump*69,203+jump*142-abs(sin(jump*PI))*67,t,2.15);
  r(262,169,291,33,ink);r(265,172,284,25,'#9e5142');r(264,170,286,5,gold);Art.icon(c,'dish0',301,156,2.15);
  const y=83+3*sin(t*3);r(366,y,107,32,ink);r(369,y+3,101,26,'#ffe7a0');
  c.font='bold 19px monospace';c.fillStyle='#a23728';c.textAlign='center';c.fillText('10000',420,y+22);
  if(jump>.18)for(let j=0;j<16;j++){r(435+j*5,202-abs(sin(j+t*6))*40,4,5,'#bafafa')}
 }else if(crowd){
  for(const [id,x] of [['father',89],['sailor',160],['hero',261],['chef',352],['aunt',456],['carpenter',536]])person(id,x,x<320?1:-1);
  if(n==='复兴4'){
   r(172,59,296,48,ink);r(174,61,292,43,gold);r(178,65,284,35,'#772e2a');
   c.font='bold 20px sans-serif';c.textAlign='center';c.fillStyle=cream;c.fillText('潮汐夜市 · 烟火不息',320,91)
  }
  if(n==='节庆1'){
   for(let j=0;j<32;j++){
    const x=(23+j*167+sin(j+t)*11)%640,y=225-(t*17+j*41)%258;
    if(y>115&&y<204)continue;
    light(x,y,31,'#ffc46565');lamp(p,x,y,j%2,.73+j%4*.27)
   }
   Art.sea(c,'turtle',585,188,-1,t,1.07)
  }else Art.sea(c,'king',577,188,-1,t,1)
 }else if(n==='复兴2'){
  person('carpenter',135);person('hero',279);person('chef',471,-1);
  for(let k=0;k<3;k++){
   const x=82+k*160;r(x,189,152,26,ink);r(x+2,191,148,20,wood);r(x+5,193,142,9,'#50283a');
   for(let j=0;j<5;j++)crop(c,p,k,x+18+j*29,198,1,t)
  }
 }else if(n==='复兴3'){
  person('hero',199,1,201,2.3,'cook');person('owner',394,-1,201,2.46,i>=2?'eat':'idle');person('neighbor',483,-1);person('girl',541,-1);
  r(363,137+(i>1?10:0),48,8,ink);r(368,140+(i>1?10:0),7,1,cream);
  r(196,178,184,22,wood);Art.icon(c,'dish0',245,160,2.3);Art.icon(c,'dish3',322,159,2.6)
 }else{
  person('hero',173);person('girl',452,-1);person('sailor',529,-1);
  r(243,68,147,109,ink);r(246,71,141,102,wood);r(256,79,120,85,'#ffecbf');
  c.textAlign='center';c.fillStyle='#902e30';c.font='bold 17px sans-serif';c.fillText(i>=3?'街坊好评':'码头告示',316,102);
  for(let k=0;k<4;k++)r(265,111+k*9,96-k%2*22,3,'#905139');
  if(i>1)Art.fish(c,0,215,137,1,t,1.7);if(i>=3)for(let j=0;j<5;j++)p.star(271+j*22,150,6,'#eb8f26')
 }
 c.restore()
}
root.TideMarketArt={garden,street,sky,lamp,paint,crop,judge,scene}
})(globalThis);
