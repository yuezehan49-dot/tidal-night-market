/* 640 × 360 的舞台，脚下栈桥与水面在同一条水平线上。 */
window.TideArt=(()=>{
'use strict';
const {sin,cos,round,PI,abs}=Math;
const places={
 dive:{x:49,y:149,label:'下海',icon:'net'},
 guest:{x:161,y:145,label:'长凳',icon:'bowl'},
 shop:{x:271,y:126,label:'自家摊位',icon:'dish0'},
 house:{x:368,y:84,label:'老屋',icon:'sun'},
 chef:{x:449,y:122,label:'老摊主',icon:'fish0'},
 ship:{x:581,y:150,label:'船坞',icon:'anchor'}
};
function ctx(c){
 function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),w,h)}
 function light(x,y,radius,col){
  const grad=c.createRadialGradient(x,y,0,x,y,radius);
  grad.addColorStop(0,col);grad.addColorStop(1,'rgba(255,170,42,0)');
  r(x-radius,y-radius,2*radius,2*radius,grad);
 }
 function star(x,y,col='#fffacd',sz=2){
  r(x-sz,y,sz*2+1,1,col);r(x,y-sz,1,sz*2+1,col);r(x,y,1,1,'#fff');
 }
 function steam(x,y,t,n=4){
  for(let i=0;i<n;i++){
   const w=(t*.54+i/n)%1;
   c.globalAlpha=(1-w)*.85;
   r(x+sin(8*w+i)*3,y-19*w,3,3,'#fff5d8');
   r(x+sin(8*w+i)*3+1,y-19*w-2,2,3,'#fffefa');
  }
  c.globalAlpha=1;
 }
 function seaSpark(y,t,xmax=640,warm=false){
  // 岸线潮汐细沫随潮呼吸起伏
  for(let k=0;k<18;k++){
   const fx=(k*39+round(sin(t*1.1+k*1.7)*4))%xmax,fy=y+2+(k%3)*3;
   r(fx,fy,8+(k%4)*3,1,warm?'#ffe9bd52':'#d8fbff58');
  }
  for(let i=0;i<76;i++){
   const v=sin(t*2.4+i*7.41);
   const x=(i*119.6)%xmax+5*cos(i+t*1.46),sy=y+(i*93.1)%(360-y);
   if(v>.34){
    const col=warm&&i%3===0?'#ffe59ca6':'#e8ffffa4';
    r(x,sy,round(3+v*5),1,col);
    if(v>.95)star(x+2,sy,warm&&i%2?'#fff2b2':'#fffacd')
   }
   if(sin(i+t*1.3)<-.58)r(x+12,sy+2,round(8-v*4),1,'#12475856');
  }
 }
 function swayLantern(x,y,t,i,night,dusk=false,scale=1){
  const sway=round(sin(t*2.1+i*1.35)*1.6*scale);
  const lx=round(x+sway),ly=round(y),s=scale;
  r(x,ly-3*s,1,4*s,'#261b38');
  r(lx-4*s,ly+1*s,8*s,10*s,'#261b38');
  r(lx-3*s,ly+1*s,6*s,2*s,'#5e2b33');
  r(lx-4*s,ly+3*s,8*s,6*s,i%2?'#f46a46':'#ffba42');
  r(lx-2*s,ly+3*s,4*s,6*s,night||dusk?'#ffea9e':'#ffe08e');
  r(lx-1*s,ly+4*s,2*s,3*s,'#fffce0');
  r(lx-3*s,ly+9*s,6*s,2*s,'#5e2b33');
  // 底部灯穗随风轻摆
  const tail=round(sin(t*2.7+i*1.35-.7)*1.8*s);
  r(lx+tail,ly+11*s,1,3*s,'#f79a3e');r(lx+tail,ly+14*s,2,1,'#ffe088');
  if(night||dusk){
   const rad=(night?26:16)*s+sin(t*2.6+i)*2;
   light(lx,ly+6*s,rad,night?(i%2?'#ff98486e':'#ffca4f78'):'#ffd4783e');
  }
 }
 function waterReflect(x,y,t,col='#ffd976',w=14,rows=6){
  for(let j=0;j<rows;j++){
   const drift=round(sin(t*2.8+j*1.25+x*.07)*(2.5+j*.7));
   const rw=Math.max(3,round(w*(1-j/(rows+2))+sin(t*3.5+j)*2));
   c.globalAlpha=.56-j*.07;
   r(x-rw/2+drift,y+j*5,rw,2,col);
  }
  c.globalAlpha=1;
 }
 function gulls(x,y,t,span){
  for(let i=0;i<5;i++){
   const fx=x+((t*13+span+37*i)%span),fy=y+16*sin(i*3.7)+3*sin(t*.92+i);
   const wing=round(1.65*sin(i+t*4));
   for(let j=-4;j<=4;j++){const dy=round(Math.sin(abs(j)*.66)*(-1)+wing*abs(j)*.59);r(fx+j,fy+dy,1,1,'#fffbe0')}
  }
 }
 function shadow(x,y,w){r(x-w/2,y-2,w,4,'#301d3970');r(x-w/2+4,y+1,w-8,2,'#36212f67')}
 function person(key,x,y,dir,t,act='idle',sz=1.15,portrait=false){
  shadow(x,y,24*sz);
  if(key==='king'){Art.sea(c,key,round(x),round(y-21),dir,t,sz);return}
  Art.person(c,key,round(x),round(y),dir,t,act,sz,portrait)
 }
 function planks(x,y,w,h){
  r(x-1,y-1,w+2,h+3,'#302037');
  for(let j=0;j<h;j+=6){
   r(x,y+j,w,6,j%12?'#8c4636':'#a95733');r(x,y+j,w,1,'#d58747');r(x,y+j+5,w,1,'#462639');
   r(x+3,y+j+2,1,2,'#412433');r(x+w-4,y+j+2,1,2,'#412433');
  }
 }
 function table(x,y,w){
  for(let X of [x+5,x+w-12]){r(X-2,y,10,22,'#312036');r(X,y,5,20,'#b45c38')}
  planks(x,y,w,6);r(x+1,y+1,w-2,2,'#ffdf80')
 }
 function title(t){
  c.clearRect(0,0,640,360);
  seaSpark(249,t,286);gulls(20,116,t,269);
  light(399,37,25+sin(t*2)*3,'#fff69888');
  for(const [x,y] of [[585,188],[500,208],[461,203],[407,201],[626,180]])light(x,y,24+sin(t+x)*2,'#ffb33c61');
  steam(547,208,t);steam(563,208,t+.32)
 }
 function port(g,t,walk,dir,marker,festive=false,quiet=false,visiting=false,crowd=null,interest='',portrait=false){
  c.clearRect(0,0,640,360);
  const night=g.period==='night'||festive,dusk=!night&&g.period==='dusk';
  if(night){
   const sky=c.createLinearGradient(0,0,0,350);
   sky.addColorStop(0,'rgba(12,20,75,.8)');sky.addColorStop(.47,'rgba(31,33,83,.24)');sky.addColorStop(1,'rgba(12,27,65,.38)');
   r(0,0,640,360,sky);
   for(let i=0;i<27;i++){if(sin(t+i)>0)r((i*19.9)%166,8+(i*31.24)%78,1,1,'#fffbc7')}
   light(112,77,32,'#fffcc563');
   for(let j=-9;j<=9;j++){const w=round(Math.sqrt(82-j*j));r(112-w,77+j,w*2,1,'#fff5c2')}
  }else{
   if(dusk)r(0,0,640,360,'#eb642512');
   gulls(-12,76,t,175);
  }
  seaSpark(303,t);
  const tide=TideCoast.shore(g);
  if(tide.grey){
   r(0,303,640,57,'#59505769');
   if(!g.waste.includes(0))TidePier.tangle(c,415,287,t,.91,true);
   if(!g.waste.includes(1))TidePier.tangle(c,190,285,t,.84,false);
   for(let j=0;j<72;j++)r((j*119+t*12)%656,305+j%46+2*sin(t+j),j%5+1,1,'#b8bda67f')
  }
  for(let i=0;i<tide.fish;i++){
   const fx=(t*(16+i%3*7)+i*126)%740-44,fy=327+(i*43)%30+2*sin(t+i*6);
   c.globalAlpha=.66;Art.fish(c,i%2,fx,fy,1,t+i,.67);c.globalAlpha=1
  }
  if(g.route&&!quiet&&!festive)TideEscortArt.harbor(c,g,t);
  if(!g.home){
   r(283,40,64,42,'#191d32a6');
   planks(287,56,57,6);planks(292,70,49,6);
   const u=(t*.72)%1;
   r(202,119+70*u,2,4,'#9af3ff');r(194,191,19,4,'#e8e4bc');r(196,195,15,4,'#5281a2');
   if(u>.82)star(202,190,'#dcffff',2)
  }else{
   light(313,55,46,'#ffd55c7a');
   r(195,190,18,5,'#ffdd93');r(197,195,14,4,'#468788');
   for(let i=0;i<16;i++)r(196+i,184+3*sin(i*7+t),1,7,i%3?'#a2d35b':'#4e9140')
  }
  if(!g.shop){
   r(219,142,108,52,'#171a30b5');
   for(let i=0;i<7;i++)planks(222+i*15,145,13,43);
   c.save();c.translate(237,158);c.rotate(-.07);planks(0,0,74,17);c.fillStyle='#ffeabb';c.font='12px "Fusion Pixel 12px Proportional SC", sans-serif';c.textAlign='center';c.fillText('待修缮',37,13);c.restore()
  }else{
   TideStallArt.dress(c,{r,star,light},g.fittings?.arranged,t,festive?'night':g.period);
   if(TideStreet.effects(g).sign&&!festive)TideStreetArt.neon(c,220,123,t);
   for(let i=0;i<3;i++)steam(242+i*29,176,t+i*.42,3);
   if(!festive&&!quiet)Art.icon(c,'dish0',284,182,.94)
  }
  if(g.lit){
   Art.icon(c,'lamp',343,145,1.82);light(343,145,34,'#ffbd3199');
   for(let i=0;i<4;i++)Art.fish(c,0,313+28*sin(.8*t+i*1.35),318+i*7,cos(.8*t+i*1.35)>0?1:-1,t+i,.62)
  }
  if(!festive&&!quiet){
   const actors=crowd||TideWharf.cast(g,t);
   for(const a of actors){
    const {role,x,y,face,size,motion}=a;
    if(a.id==='chef')Art.person(c,role,x,y,face,t,motion,size);
    else if(a.id==='cat'){shadow(x,y+5,36);TideRoomArt.cat(c,{r},t,x,y)}
    else person(role,x,y,face,t,motion,size)
   }
   r(424,173,32,6,'#e5a659');r(424,175,32,4,'#975229');steam(459,166,t+.2);
   if(g.sold)Art.fish(c,0,455,174,1,0,.67);
   if(g.served){
    table(124,193,60);
    if(actors.some(a=>a.id==='sailor'))Art.icon(c,'bowl',134,187,.9);
    Art.icon(c,'bowl',174,187,.9)
   }
  }else if(festive){
   const pair=g.family==='挪碗'?[140,179]:g.family==='skip'?[105,226]:[130,202];
   const people=[['sailor',pair[0]],['father',pair[1]],['chef',275],['hero',338],['aunt',406],[g.crew?'crew':'girl',486]];
   people.forEach(([id,x],i)=>{if(!visiting||id!=='hero')person(id,x,209,i<3?1:-1,t,id==='hero'?'cook':'eat',1.31)});
   table(86,191,432);
   for(let k=0;k<12;k++){
    Art.icon(c,k===5||k===6?'bowl':'dish'+(k%6),101+k*36,184,1.12);
    if(k%2===0||k===5)steam(101+k*36,179,t+.2*k,3)
   }
   if(g.family==='直说')Art.icon(c,'coin',168+sin(t*1.7)*9,185,1);
   if(g.family==='圆场')for(let j of [-1,1]){const x=165+28*cos(2*t)*j;r(x,178,5,3,'#ffbd47');r(x,177,4,1,'#fff28b')}
   if(!g.soup)Art.icon(c,'lamp',443,177,1.45);
   else if(g.soup==='spicy')Art.icon(c,'dish5',385+sin(1.5*t)*4,175,1.4);
   else{r(426,174,7,12,'#99252f');r(427,176,5,6,'#f74c29');r(425,172,9,3,'#ffb843')}
   if(g.home&&TideLoft.owned(g,'cat')){planks(529,207,43,8);TideRoomArt.cat(c,{r},t,549,205)}
   if(g.crew){planks(494,205,32,12);Art.fish(c,0,512,205,1,t,1)}
  }
  for(const [x,y]of [[206,155],[336,156],[280,150],[475,160],[134,268],[285,272],[447,263],[560,274]]){
   if((x===280&&g.fittings?.arranged[2])||((x===206||x===336)&&g.fittings?.arranged[1]))continue;
   light(x,y,(night?48:21)+sin(3*t+x)*2,night?'#ffb85aa4':'#ffcc753c');
   if(y>250&&night)r(x+3*sin(t+x),316+5*sin(t*2+x),11,2,'#ffdc7669')
  }
  if(night || festive){
   for(let i=0;i<51;i++)r((i*117.6+sin(t+i)*9)%638,80+(i*23.37+t*3)%165,1,1,'#ffea88b0');
   for(let i=0;i<15;i++){
    const x=8+i*45,y=79+13*sin(i*.76);
    for(let j=0;j<45;j++)r(x+j,round(79+13*sin((i+j/45)*.76)),1,1,'#261b38');
    swayLantern(x,y+2,t,i,true,false,1)
   }
  }
  if(!quiet&&!festive&&!g.heart&&g.said.includes('2.3')){
   // 灯钱来处尚未查清时，初晨的冷白灯仍亮着。
   for(let i=0;i<3;i++){
    const x=306+69*i,y=116+i%2*6;
    r(x,92,2,y-92,'#202238');r(x-6,y-4,14,5,'#274864');r(x-8,y,17,8,'#97bcca');
    r(x-6,y+2,13,8,'#f7fffe');r(x-4,y+9,9,3,'#cceffa');
    light(x,y+7,night?44:25,night?'#b7f1ff7a':'#cbf7ff53')
   }
  }
  if(crowd)for(const a of crowd){
   if(a.order){
    const {x,y}=TideWharf.ticket(a),food=a.order;
    const shade=interest===a.id?'#ffde77':food.stocked?'#fff0bc':'#dbd6d5';
    const dir=x<a.x?1:-1;
    r(x-16,y-11,32,23,'#16213a');r(x-14,y-9,28,19,shade);
    r(x+dir*8-3,y+11,7,5,'#16213a');r(x+dir*8-2,y+9,5,5,shade);
    r(x+dir*11-1,y+15,4,2,'#152338');
    Art.icon(c,'dish'+food.dish,x-4,y,1.02);
    if(food.stocked){
     const spicy=food.client.fav==='spicy';
     r(x+6,y-5,6,11,spicy?'#993543':'#136071');
     r(x+7,y-4,4,9,spicy?'#f56b3e':'#6ce4d1');
     r(x+7,y-3,2,4,'#fffac8')
    }else{
     r(x+6,y-4,6,9,'#783451');r(x+8,y-3,2,4,'#ffecae');r(x+8,y+2,2,2,'#ffecae')
    }
   }
   if(!a.scene&&(a.id!==interest||a.order))continue;
   const {x,y}=TideWharf.bubble(a);
   const hot=interest===a.id,col=hot?'#ffefae':'#7effdb';
   r(x-11,y-7,22,14,'#112438');r(x-10,y-6,20,12,col);r(x-7,y+5,5,5,'#112438');r(x-6,y+4,3,5,col);
   for(let j=-1;j<=1;j++)r(x-1+5*j,y-1,2,3,'#17314a')
  }
  if(marker!=null){r(marker-6,217,12,2,'#fff092');star(marker,215,'#fff99d',3)}
  if(!festive&&!quiet&&!portrait){person('hero',g.x,222,dir,t,walk?'walk':'idle',1.35);
   const y=165+1.7*sin(t*3);
   for(let k=0;k<4;k++){r(g.x-5+k,y+k,10-2*k,1,'#261d36');r(g.x-3+k,y+k,6-2*k,1,'#fff595')}}
  const focus=crowd?.find(a=>a.id===interest);
  if(focus){
   const text=focus.name+(focus.order?' · '+(focus.order.stocked?'等上菜':'缺鱼'):'')+(focus.scene?' · 新故事':''),w=text.length*12+18,tx=Math.max(w/2+4,Math.min(636-w/2,focus.x)),ty=234;
   r(tx-w/2,ty,w,20,'#10293f');r(tx-w/2,ty+19,w,2,'#ffe697');
   c.save();c.font='12px "Fusion Pixel 12px Proportional SC", sans-serif';c.fillStyle='#fff4cd';c.textAlign='center';c.fillText(text,tx,ty+14);c.restore()
  }
 }
 function drawActorsAndHero(g,t,walk,dir,marker,crowd,interest,heroY=224){
  if(crowd){
   for(const a of crowd){
    const {role,x,y,face,size,motion}=a;
    if(a.id==='chef')Art.person(c,role,x,y,face,t,motion,size);
    else if(a.id==='cat'){shadow(x,y+5,36);TideRoomArt.cat(c,{r},t,x,y)}
    else person(role,x,y,face,t,motion,size)
   }
   for(const a of crowd){
    if(a.order){
     const {x,y}=TideWharf.ticket(a),food=a.order;
     const shade=interest===a.id?'#ffde77':food.stocked?'#fff0bc':'#dbd6d5';
     const d2=x<a.x?1:-1;
     r(x-16,y-11,32,23,'#16213a');r(x-14,y-9,28,19,shade);
     r(x+d2*8-3,y+11,7,5,'#16213a');r(x+d2*8-2,y+9,5,5,shade);
     r(x+d2*11-1,y+15,4,2,'#152338');
     Art.icon(c,'dish'+food.dish,x-4,y,1.02);
     if(food.stocked){
      const spicy=food.client.fav==='spicy';
      r(x+6,y-5,6,11,spicy?'#993543':'#136071');
      r(x+7,y-4,4,9,spicy?'#f56b3e':'#6ce4d1');
      r(x+7,y-3,2,4,'#fffac8')
     }else{
      r(x+6,y-4,6,9,'#783451');r(x+8,y-3,2,4,'#ffecae');r(x+8,y+2,2,2,'#ffecae')
     }
    }
    if(!a.scene&&(a.id!==interest||a.order))continue;
    const {x,y}=TideWharf.bubble(a);
    const hot=interest===a.id,col=hot?'#ffefae':'#7effdb';
    r(x-11,y-7,22,14,'#112438');r(x-10,y-6,20,12,col);r(x-7,y+5,5,5,'#112438');r(x-6,y+4,3,5,col);
    for(let j=-1;j<=1;j++)r(x-1+5*j,y-1,2,3,'#17314a')
   }
  }
  if(marker!=null){r(marker-6,heroY-5,12,2,'#fff092');star(marker,heroY-7,'#fff99d',3)}
  person('hero',g.x,heroY,dir,t,walk?'walk':'idle',1.35);
  const py=heroY-57+1.7*sin(t*3);
  for(let k=0;k<4;k++){r(g.x-5+k,py+k,10-2*k,1,'#261d36');r(g.x-3+k,py+k,6-2*k,1,'#fff595')}
  const focus=crowd?.find(a=>a.id===interest);
  if(focus){
   const text=focus.name+(focus.order?' · '+(focus.order.stocked?'等上菜':'缺鱼'):'')+(focus.scene?' · 新故事':''),w=text.length*12+18,tx=Math.max(w/2+4,Math.min(636-w/2,focus.x)),ty=238;
   r(tx-w/2,ty,w,20,'#10293f');r(tx-w/2,ty+19,w,2,'#ffe697');
   c.save();c.font='12px "Fusion Pixel 12px Proportional SC", sans-serif';c.fillStyle='#fff4cd';c.textAlign='center';c.fillText(text,tx,ty+14);c.restore()
  }
 }
 /* 独立分屏场景：港湾码头（只聚焦栈桥下海梯、船坞与海面波光） */
 // 栈桥、摊棚和船坞取自同一张已内嵌的原画，按舞台坐标取景，素材文件保持原样。
 function piece(pic,x,y,w,h,left,top,width=w,height=h){
  if(!pic?.naturalWidth)return false;
  const sx=pic.naturalWidth/640,sy=pic.naturalHeight/360;
  c.drawImage(pic,x*sx,y*sy,w*sx,h*sy,left,top,width,height);return true
 }
 function deck(pic,y,night,dusk,t=0){
  if(!pic?.naturalWidth){planks(0,y,640,24);return}
  for(let i=0;i<8;i++){
   const x=i*83+26,h=i<4?24:70;
   r(x-2,y+19,14,h,'#201828b0');
   piece(pic,10,240,10,58,x,y+18,10,h);
   if(i>3){
    const foam=round(sin(t*1.9+i*1.4)*2);
    r(x-4,y+h+15,19,2,'#12243ecd');
    r(x-2+foam,y+h+17,18,1,'#7bd6ccbe');
    r(x-3-foam,y+h+19,9,1,'#b8f6eb99')
   }
  }
  // 取原画中不含水梯和道具的木板段。背光压暗立面，留出脚下的亮边。
  r(0,y-2,640,3,'#281c2a');
  piece(pic,70,218,570,27,0,y,640,27);
  r(0,y+1,640,26,night?'#140f3c72':dusk?'#8f453345':'#69394e21');
  r(0,y+1,640,1,night?'#ffd98a36':dusk?'#ffca7b4a':'#fff3c442');
  r(0,y+24,640,4,'#100e21ad');
  for(let x=13;x<640;x+=83){
   r(x,y+15,35,3,'#3a232c');r(x+1,y+15,33,1,'#b27847');
   for(const n of [4,28])r(x+n,y+15,2,2,'#ffe1a4')
  }
 }
 function counter(pic,g,t,night,dusk){
  if(!pic?.naturalWidth)return;
  c.save();c.translate(48,-6);
  c.beginPath();c.moveTo(190,135);c.lineTo(202,106);c.lineTo(357,104);c.lineTo(357,216);c.lineTo(205,216);c.lineTo(205,135);c.closePath();c.clip();
  piece(pic,189,103,170,114,189,103);
  if(!g.shop){
   r(203,106,155,110,'#14152894');
   for(let i=0;i<10;i++){
    const x=209+i*14;r(x,141,13,66,'#563432');r(x+1,141,1,64,'#8a6248');r(x+4,145,2,40,'#34202c45')
   }
   planks(209,147,138,6);planks(209,188,138,6)
  }
  r(190,103,168,114,night?'#15204c4d':dusk?'#752e2726':'#4930340d');
  c.restore();
  if(g.shop){c.save();c.translate(48,-6);TideStallArt.dress(c,{r,star,light},g.fittings?.arranged,t,g.period);if(TideStreet.effects(g).sign)TideStreetArt.neon(c,220,123,t);c.restore()}
  c.save();c.translate(73,-6);c.beginPath();c.moveTo(405,150);c.lineTo(418,135);c.lineTo(481,135);c.lineTo(485,151);c.lineTo(485,216);c.lineTo(405,216);c.closePath();c.clip();
  piece(pic,404,134,82,83,404,134);r(404,134,82,83,night?'#16234847':'#622d2424');c.restore()
 }
 // 航线上同一片海在岸上也随时段换光。梯口、船坞和当前活动的人物保持各自的点击位置。
 function harborWater(pic,water,g,t,night,dusk){
  if(!pic?.naturalWidth||!water?.naturalWidth)return false;
  c.drawImage(water,0,0,640,360);
  if(night){
   const shade=c.createLinearGradient(0,0,0,250);
   shade.addColorStop(0,'#06123ded');shade.addColorStop(.53,'#1f2647ad');shade.addColorStop(1,'#072748bf');
   r(0,0,640,255,shade);
   for(let i=0;i<56;i++)if(sin(t*.86+i)>.02)r((i*47)%625,9+(i*61)%74,1+i%2,1,'#fff6c4');
   light(320,86,55,'#ffedb781');
   for(let j=-13;j<=13;j++){const w=round(Math.sqrt(180-j*j));r(320-w,86+j,w*2,1,'#ffefc5')}
  }else gulls(42,66,t,367);
  for(let i=0;i<38;i++){
   const k=sin(t*1.3+i*4.2);
   if(k>.4)r((night||dusk?320:90)+sin(i*12)*((i%8)*7+10),124+(i*37)%70,4+k*9,1,night?'#d4dff390':'#fff9ce88')
  }
  // 远处渔船和排污船的信号。躲开主角及栈桥人物的交互带。
  const ferry=g.traced&&!g.heart,fx=ferry?420:((t*5.1+190)%460)-30;
  TideChart.boat(c,fx,132+sin(t*.7)*1.4,1,t,ferry?1.25:.83,ferry?'#963633':'#167c97');
  if(ferry)light(fx-11,116,13+sin(t*5)*4,'#ff4524da');
  // 原图左侧的木梯平移至场景的下海点。水面和桥脚只拼一次，保留栈桥下方的灯笼。
  piece(pic,544,217,96,143,0,204,96,156);
  piece(pic,0,217,544,143,96,204,544,156);
  r(0,204,640,156,night?'#080f3d72':dusk?'#68315347':'#24406e0f');
  // 右侧船坞轮廓沿着原画屋檐。
  c.save();c.beginPath();c.moveTo(452,92);c.lineTo(640,50);c.lineTo(640,205);c.lineTo(452,205);c.closePath();c.clip();
  piece(pic,497,84,143,133,452,50,188,155);
  r(452,50,188,155,night?'#06153987':dusk?'#66344538':'#24446e15');c.restore();
  r(451,93,3,112,'#3c2931');r(454,95,2,107,'#be8f68');
  // 船坞屋檐悬挂暖灯（随海风微摆）+ 暖光晕
  swayLantern(591,100,t,3,night,dusk,1);
  light(591,104,night?44:22,night?'#ffa038c2':'#ffe7a173');
  // 远海月光/夕阳倒影波柱
  if(night||dusk)waterReflect(320,126,t,night?'#dcebff':'#ffd58a',night?22:28,7);
  // 木梯两侧的护栏以及救生圈。结构留出中间通往海面的缺口。
  for(const x of [21,103,179,375,444]){
   r(x-2,179,12,28,'#301d30');r(x,181,8,24,'#794330');r(x+1,180,2,24,'#dd9150');
   r(x-3,178,14,5,'#402439');r(x-2,178,12,2,'#fac06b');
   for(let j=0;j<3;j++)r(x-2,191+j*3,13,2,'#d8aa6d')
  }
  for(const [x,w] of [[25,82],[383,62]])for(let j=0;j<w;j++){
   const h=180+sin(Math.PI*j/w)*13;
   r(x+j,h,1,3,'#392433');r(x+j,h,1,1,j%4?'#e3b677':'#ae7240')
  }
  const ringX=70,ringY=188;
  for(let j=-14;j<=14;j++)for(let i=-14;i<=14;i++){
   const d=i*i+j*j;if(d>202||d<57)continue;
   r(ringX+i,ringY+j,1,1,d>171||d<77?'#5c2d37':abs(i)<4||abs(j)<4?'#fff8d9':j<0?'#ff6338':'#be312e')
  }
  // 下海梯口水线泡沫轻拍
  for(let k=0;k<4;k++){
   const fw=10+k*3,fx=24+k*17+round(sin(t*1.8+k)*2);
   r(fx,301+k*2,fw,1,'#cffcf788');
  }
  if(night||dusk){
   for(const [idx,x] of [30,274,414,556].entries()){
    light(x,270,26+sin(t*1.4+idx)*2,night?'#f9943266':'#ffb44a42');
    waterReflect(x,306,t,night?'#ffca62':'#ffda88',14,6);
   }
  }
  seaSpark(303,t,640,night||dusk);
  const tide=TideCoast.shore(g);
  if(tide.grey){
   r(0,298,640,62,'#51454e73');
   if(!g.waste.includes(0))TidePier.tangle(c,430,302,t,.9,true);
   if(!g.waste.includes(1))TidePier.tangle(c,180,306,t,.84,false)
  }
  for(let i=0;i<tide.fish;i++){
   const fx=(t*(18+i%3*6)+i*130)%720-40,fy=313+(i*37)%36+2*sin(t+i*5);
   c.globalAlpha=.83;Art.fish(c,i%2,fx,fy,1,t+i,.72);c.globalAlpha=1
  }
  if(g.route)TideEscortArt.harbor(c,g,t);
  globalThis.TideLaunch?.moor(c,g,t);
  return true
 }
 function dock(g,t,walk,dir,marker,crowd=null,interest='',pier=null,water=null){
  if(harborWater(pier,water,g,t,g.period==='night',g.period==='dusk')){
   drawActorsAndHero(g,t,walk,dir,marker,crowd,interest,216);return
  }
  c.clearRect(0,0,640,360);
  const night=g.period==='night',dusk=!night&&g.period==='dusk';
  // 清爽的开阔海天与木栈桥前景，留出宽广海景
  const sky=c.createLinearGradient(0,0,0,225);
  if(night){sky.addColorStop(0,'#0b1838');sky.addColorStop(.55,'#162c54');sky.addColorStop(1,'#184266')}
  else if(dusk){sky.addColorStop(0,'#243d6b');sky.addColorStop(.52,'#a85a5e');sky.addColorStop(1,'#f2a863')}
  else{sky.addColorStop(0,'#1c7ab8');sky.addColorStop(.55,'#5bc0de');sky.addColorStop(1,'#bcebf5')}
  r(0,0,640,225,sky);
  if(night){
   for(let i=0;i<36;i++){if(sin(t+i*1.7)>-.2)r((i*47.3)%620,10+(i*29.1)%110,1+(i%2),1,'#fffbc7')}
   light(130,68,42,'#fffcc566');
   for(let j=-10;j<=10;j++){const w=round(Math.sqrt(104-j*j));r(130-w,68+j,w*2,1,'#fff5c2')}
  }else{
   if(dusk){light(320,165,92,'#ffd07388');for(let j=-14;j<=14;j++){const w=round(Math.sqrt(200-j*j));r(320-w,165+j,w*2,1,'#ffe99e')}}
   gulls(20,56,t,580);
  }
  // 远山与灯塔剪影
  c.fillStyle=night?'#132a47':dusk?'#4f4466':'#357e9c';
  c.beginPath();c.moveTo(0,185);c.lineTo(75,152);c.lineTo(155,172);c.lineTo(240,145);c.lineTo(350,182);c.lineTo(470,158);c.lineTo(575,168);c.lineTo(640,150);c.lineTo(640,225);c.lineTo(0,225);c.closePath();c.fill();
  // 远方灯塔与旋转光柱
  r(554,116,12,48,'#e8e2d0');r(556,116,3,48,'#fff8e6');r(552,112,16,6,'#c4453a');r(555,104,10,8,'#fff4b8');
  if(night||dusk){
   const sweep=sin(t*.7)*38;
   c.save();c.fillStyle=night?'#ffef9e24':'#ffef9e16';
   c.beginPath();c.moveTo(560,108);c.lineTo(490+sweep,90);c.lineTo(490+sweep,126);c.closePath();c.fill();c.restore();
  }
  light(560,108,night?44:20,'#ffea8a88');
  // 开阔海面与月光/落日倒影
  const sea=c.createLinearGradient(0,225,0,360);
  if(night){sea.addColorStop(0,'#113754');sea.addColorStop(1,'#092038')}
  else if(dusk){sea.addColorStop(0,'#216b84');sea.addColorStop(1,'#0e3e58')}
  else{sea.addColorStop(0,'#178fa8');sea.addColorStop(1,'#0b5472')}
  r(0,225,640,135,sea);
  if(night)waterReflect(130,232,t,'#e4eeff',20,9);
  else if(dusk)waterReflect(320,230,t,'#ffd680',34,9);
  seaSpark(235,t,640,night||dusk);
  const tide=TideCoast.shore(g);
  if(tide.grey){
   r(0,255,640,105,'#59505769');
   if(!g.waste.includes(0))TidePier.tangle(c,430,285,t,.9,true);
   if(!g.waste.includes(1))TidePier.tangle(c,180,288,t,.84,false);
  }
  for(let i=0;i<tide.fish;i++){
   const fx=(t*(18+i%3*6)+i*130)%720-40,fy=302+(i*37)%44+2*sin(t+i*5);
   c.globalAlpha=.72;Art.fish(c,i%2,fx,fy,1,t+i,.72);c.globalAlpha=1
  }
  if(g.route)TideEscortArt.harbor(c,g,t);
  // 宽阔栈桥与桥桩（带水线苔藓与浪沫反光）
  for(let px=38;px<620;px+=88){
   r(px,226,12,118,'#422634');r(px+2,226,7,118,'#6d3b32');r(px+2,226,2,118,'#9e5c3e');r(px+2,286,7,12,'#2d6e62');
   r(px-3+round(sin(t*2+px)*2),304,18,1,'#b8f6ec8c');
  }
  planks(0,210,640,22);
  // 左侧木梯（下海入口）
  for(let lx of [126,154]){r(lx,212,5,108,'#3a2132');r(lx+1,212,3,108,'#b56b3d')}
  for(let ly=222;ly<314;ly+=14){r(126,ly,33,4,'#3a2132');r(127,ly+1,31,2,'#dca05a')}
  // 左侧暖灯杆（随风微摆灯笼 + 水面倒影）
  r(82,138,4,74,'#2d2438');r(82,138,16,3,'#2d2438');
  swayLantern(97,140,t,1,night,dusk,1);
  if(night||dusk)waterReflect(97,248,t,'#ffcb64',14,6);
  // 右侧船坞木棚与系缆桩
  r(456,122,126,88,'#262034');r(460,126,118,82,'#3c676b');
  for(let i=0;i<8;i++)r(464+i*15,126,2,82,'#284b52');
  r(448,112,142,14,'#8f4038');r(448,112,142,4,'#c9694a');
  r(482,150,48,58,'#1b2e42');r(536,156,28,22,'#ffe399');light(550,167,night?50:22,'#ffcb5e66');
  // 船坞停泊小渔船（近水摇曳 + 船身水波倒影）
  const bob=round(sin(t*1.8)*2);
  r(476,266-bob,76,4,'#142a4288');
  r(470,248+bob,88,16,'#243b5c');r(474,244+bob,80,8,'#d96242');r(496,228+bob,28,16,'#fff1cc');r(502,232+bob,14,8,'#2a6282');
  if(g.traced&&!g.heart){light(512,132,26+sin(t*5)*6,'#ff4a3699');star(512,132,'#ff7a52',3)}
  globalThis.TideLaunch?.moor(c,g,t);
  drawActorsAndHero(g,t,walk,dir,marker,crowd,interest,216)
 }
 /* 独立分屏场景：潮汐夜市（专用 02-潮汐夜市街景 背景 + 夜市专属摊位与人物） */
 function market(g,t,walk,dir,marker,festive=false,crowd=null,interest='',still=false,pier=null){
  c.clearRect(0,0,640,360);
  const bgId=festive?'banquet':'market';
  const pic=TidePaint.image(bgId);
  if(pic.naturalWidth){
   c.drawImage(pic,0,0,640,360);
   if(festive){
    TidePaint.scene(c,{r,light,steam},'banquet',t,still);
    return
   }
  }else{
   r(0,0,640,360,'#172d49');
  }
  const night=g.period==='night',day=g.period==='day',dusk=!night&&!day,clock=still?0:t;
  if(day)r(0,0,640,360,'#6bd3f524');
  else if(night)r(0,0,640,360,'#08143038');
  else r(0,0,640,360,'#e86f3416');
  // 柔和栈桥步行带阴影，确保角色脚下清晰稳固
  const walkway=c.createLinearGradient(0,192,0,246);
  walkway.addColorStop(0,'rgba(12,24,42,0)');walkway.addColorStop(.5,'rgba(18,30,48,0.48)');walkway.addColorStop(1,'rgba(12,24,42,0.18)');
  r(0,192,640,54,walkway);
  deck(pier,210,night,dusk,clock);
  counter(pier,g,clock,night,dusk);
  // 夜市顶部弧线灯笼串：随海风分段摇曳，夜晚点亮暖色光晕
  for(let i=0;i<11;i++){
   const x=32+i*58,sag=round(10*sin((i%5)/4*PI));
   if(i<10){
    const nx=x+58,nsag=round(10*sin(((i+1)%5)/4*PI));
    for(let s=0;s<14;s++){
     const u=s/14,wx=x+u*58,wy=64+sag+(nsag-sag)*u+round(4*sin(u*PI));
     r(wx,wy,5,1,'#241a34');
    }
   }
   swayLantern(x,68+sag,clock,i,night,dusk,1);
  }
  // 夜市招牌灯笼暖光、栈桥暖色光斑与水面灯影倒映
  for(const [idx,[lx,ly]] of [[124,96],[228,108],[322,102],[422,108],[518,98]].entries()){
   light(lx,ly,(night?46:dusk?30:18)+sin(clock*2.4+lx)*3,night?'#ffbd5288':dusk?'#ffca6c58':'#ffd47a34');
   if(night||dusk){
    light(lx,218,32,night?'#ffb94e26':'#ffca6a1a');
    waterReflect(lx,296+(idx%2)*8,clock,idx%2?'#ffad54':'#ffe080',16,6);
   }
  }
  if(g.shop){
   // 自家灶台炭火暖光与上升火星烟火气
   light(318,188,36+sin(clock*4.2)*3,night?'#ff8f3458':'#ffaa4832');
   for(let i=0;i<3;i++)steam(298+i*22,174,clock+i*.4,3);
   if(night||dusk){
    for(let k=0;k<4;k++){
     const u=(clock*.48+k*.27)%1;
     r(304+k*12+round(sin(u*9+k)*3),180-round(u*26),2,2,u<.5?'#ffe68a':'#ff8a3d');
    }
   }
   Art.icon(c,'dish0',320,180,.95)
  }
  steam(502,168,clock+.25,4);
  if(g.lit){
   r(401,122,14,3,'#462736');r(412,124,2,15,'#45293b');
   light(413,145,38+sin(clock*2.5)*3,'#ffbd31a4');Art.icon(c,'lamp',413,145,1.85);
   if(night||dusk)waterReflect(413,304,clock,'#ffdd74',13,5);
  }
  if(g.served){
   table(108,195,62);
   Art.icon(c,'bowl',122,189,.9);Art.icon(c,'bowl',156,189,.9)
  }
  if(!g.heart&&g.said.includes('2.3')){
   for(const lx of [266,376,466])light(lx,96,night?32:18,'#bdf4ff5c')
  }
  seaSpark(286,clock,640,night||dusk);
  drawActorsAndHero(g,t,walk,dir,marker,crowd,interest,224)
 }
 return {title,port,dock,market,light,r,steam,star,table,person,seaSpark,planks}
}
return {ctx,places}
})();
