/* 三个尾声在同一张 640 × 360 画布上演出，最后一次操作改变场景。 */
window.TideFinale=(c,view,shot,clock)=>{
 'use strict';
 const {r,light,star,steam,seaSpark,planks}=view;
 const {sin,cos,round,min,max,abs,PI}=Math;
 const done=shot.finalAt!=null,beat=shot.beat||{},steady=shot.steady;
 const {span,ease}=TideEpilogue;
 const t=steady?.27:clock-shot.start,elapsed=done?clock-shot.finalAt:0;
 const position=steady||shot.waiting||done?1:ease(span(clock-shot.start,0,1.25));
 const phase=steady?4:clock-shot.began;
 const mix=(a,b,u)=>a+(b-a)*u;
 const local=(a,b,y)=>steady?Number(y>=a):ease(span(y,a,b));
 const ink='#192238',gold='#ffce5e',paper='#fff1bc',burn='#b4452e';
 const route=shot.route;
 function disc(x,y,R,color){
  for(let j=-R;j<=R;j++){const w=round(Math.sqrt((R+.2)**2-j*j));r(x-w,y+j,w*2+1,1,color)}
 }
 function path(x1,y1,x2,y2,w,col){
  const N=max(1,Math.ceil(max(abs(x1-x2),abs(y1-y2))));
  for(let i=0;i<=N;i++)r(x1+(x2-x1)*i/N,y1+(y2-y1)*i/N,w,w,col)
 }
 function gradient(y,h,cols){
  const grad=c.createLinearGradient(0,y,0,y+h);
  cols.forEach((k,i)=>grad.addColorStop(i/(cols.length-1),k));r(0,y,640,h,grad)
 }
 function lamp(x,y,k){
  r(x-1,0,3,y,ink);r(x-2,y,4,6,ink);
  Art.icon(c,'lamp',x,y+19*k,k*2.6);light(x,y+18*k,54*k,'#ffd04477')
 }
 function clouds(x,y,u){
  for(let i=0;i<7;i++){
   let n=2+(i*5%7),w=24+i*4;
   r(x+i*14,y-n*u,w,n*u,'#ffbc8799');r(x+i*14+2,y-n*u-1,w-6,1,'#ffe5a8eb')
  }
 }
 c.save();c.clearRect(0,0,640,360);c.imageSmoothingEnabled=false;
 if(route==='A'){
  // 玩家站在柜台里面，面对带着铁桶的年轻人。
  r(0,0,640,360,'#061235a8');
  gradient(145,55,['#19344e','#143659','#1d4f65']);
  for(let i=0;i<87;i++){
   const x=(i*173+t*7)%658,y=148+(i*61%43);
   const lightest=abs(x-515)<27||abs(x-128)<40;
   r(x,y,6+6*sin(i+t*1.5),1,lightest?'#f7b849bd':'#86e3e461')
  }
  for(const x of [123,493])for(let i=0;i<17;i++)r(x+sin(i+t*1.65)*13,147+i*2,7+round(8*(1+sin(i*2.4+t*2))),1,i%2?'#efa33f9f':'#ffdf6b84');
  for(let i=0;i<90;i++){
   const x=(i*43+t*7)%640,y=(i*94+t*142)%248;
   r(x,y,1,5,'#97edff85')
  }
  r(0,186,640,13,'#241839');r(0,186,640,3,'#e7923f');
  for(let i=0;i<10;i++)r(i*71-2,198,10,32,'#2a1b32');
  for(const x of [31,550]){
   r(x,0,54,250,'#2e1930');r(x+5,0,43,250,'#592737');r(x+8,0,6,250,'#ab4a2c');
   for(let i=0;i<6;i++)r(x+18+i*3,50+i*18,3,35,'#722936');
   r(x-5,74,64,12,'#291930');r(x-1,74,57,4,'#efa847')
  }
  for(let j=0;j<13;j++){
   const x=-4+j*52,y=40+round(5*sin(t*1.5+j*.6));
   r(x,0,52,y+5,ink);r(x+1,0,50,y+2,'#902239');r(x+2,0,44,y,'#d74030');r(x+3,y-6,44,3,'#faac4f');
   r(x+3,0,4,y-8,'#f16438');r(x+16,0,10,y-9,'#b92f34');
   if(j%2){r(x+16,15,22,3,paper);r(x+20,21,16,3,paper)}
  }
  r(0,0,640,12,ink);r(0,4,640,4,'#a34727');
  lamp(114,41,1.65);lamp(517,41,1.65);
  light(322,151,155,'#ffbf346a');
  const personX=round(313+(1-position)*97+(done?-58*local(.9,1,beat.ratio):0));
  const settled=done&&beat.ratio>.91;
  if(!settled){
   planks(196,193,59,8);r(199,201,8,21,ink);r(242,201,8,21,ink)
  }
  Art.person(c,'youth',personX,settled?241:232,1,t,position<1?'walk':settled?'eat':'idle',4.1);
  if(!settled)for(let j=0;j<6;j++){const yy=(t*56+j*13)%48;r(personX-21+j*12,114+yy,2,3,'#b5e8ffa7')}
  const X=402+round((1-position)*97+(done?69*local(.22,.49,beat.ratio):0));
  path(X-27,190,X,155,3,'#251e31');path(X,155,X+27,190,3,'#251e31');
  path(X-25,189,X+1,155,1,'#c9e5de');path(X+1,155,X+26,189,1,'#c9e5de');
  if(!done||beat.ratio<.39)Art.fish(c,0,X+8,190-max(0,12*sin(7*t)-4),-1,t,1.9);
  for(let j=0;j<36;j++){const w=30-Math.floor(j/7);r(X-w,188+j,2*w,1,'#2d3750');r(X-w+3,188+j,2*w-6,1,'#567686');r(X-w+8,188+j,6,1,'#bed7ca')}
  r(X-32,186,64,6,'#19203c');r(X-29,186,58,3,'#dbdbb1');
  // 案板上，从一只蓝边碗到两只。
  planks(-1,221,642,141);r(0,221,640,5,'#ffc768');r(0,270,640,90,'#29153280');
  // 第一人称柜台。把铜板送到掌心，捞起面条，两次落碗，再用筷子轻敲空凳。
  if(done&&beat.ratio<.44){
   const u=steady?1:beat.pay;
   const px=mix(465,347,u),py=mix(272,186,u)-14*sin(u*PI);
   path(px,py+8,516,355,31,ink);path(px+3,py+10,519,358,24,burn);
   path(px+8,py+18,524,358,5,'#df682a');
   path(px+2,py+14,px+18,py+29,26,ink);path(px+5,py+15,px+19,py+31,22,'#f89a39');
   r(px-19,py-3,49,25,ink);r(px-17,py,45,18,'#ec9d6b');r(px-13,py,37,10,'#ffda92');
   for(let j=0;j<3;j++){
    r(px-20-j,py+j*6,15,4,'#c67359');r(px-21-j,py+j*6,12,3,'#ffd381')
   }
   r(px+12,py-6,12,13,ink);r(px+13,py-4,9,14,'#ffca7a');
   for(let j=0;j<3;j++)Art.icon(c,'coin',px+j*9-6,py-3-j*3,1.25)
  }
  const basket=done?beat.pour:0;
  const lift=steady?0:sin(PI*basket);
  r(41,222,93,35,ink);r(46,227,83,25,'#485a76');r(32,215,109,11,ink);r(38,217,95,4,'#efb24f');
  r(53,227,10,24,'#778b97');r(68,227,3,24,'#9cb3a7');r(113,227,16,25,'#344459');
  for(const x of [24,126]){r(x,227,25,10,ink);r(x+3,229,19,3,'#a5634a')}
  r(47,252,82,3,'#aa5936');r(57,257,7,4,ink);r(109,257,7,4,ink);
  for(let j=0;j<6;j++)r(47+j*16,220+sin(j+t*7),3,2,'#ffefb2');
  if(lift>.01){
   for(let u=0;u<9;u++)for(let j=0;j<45*lift;j++)
    r(69+u*4+2*sin(u*.5+j*.28),216-j,2,1,u%2?'#fff2a7':'#eea73f');
   for(const u of [0,5])path(67+u,216-45*lift,154+u,181-45*lift,3,gold)
  }
  steam(85,213,t,6);steam(114,213,t+.26,4);
  if(done)for(const x of [213,370]){
   const u=x===213?local(.52,.77,beat.ratio):local(.65,.96,beat.ratio);
   if(!u)continue;
   const y=234+round(77*(1-u));
   light(x,y,50,'#ffb23e89');
   r(x-37,y+13,76,5,'#441a30');Art.icon(c,'bowl',x,y-2,4.4);
   for(let j=0;j<3;j++)steam(x-14+j*13,y-25,t+j*.33,5);
   path(x+42,y-5,x+56,y+16,3,'#ffe096');path(x+47,y-5,x+61,y+16,3,'#ffe096')
  }
  if(done&&beat.tap>0&&beat.tap<1&&!steady){
   const tap=8*abs(sin(2*PI*beat.tap));for(const u of [0,5])path(270+u,207-tap,326+u,242,3,'#ffd99a')
  }
  Art.icon(c,'lamp',562,215,3.3);light(564,220,87,'#ffa92b75');
 }else{
  const post=route==='B',sunX=post?158:467;
  gradient(0,182,['#526aa7','#ff9b78','#ffde93']);disc(sunX,117,39,'#fff2ab');light(sunX,106,90,'#fff5b66e');
  for(let i=0;i<9;i++)clouds((i*207+t*(3+i%4))%800-135,34+(i*47)%87,1.5);
  for(let layer=0;layer<3;layer++)for(let x=0;x<640;x+=2){
   const y=128+layer*18+13*sin(.019*x+layer*4)+7*sin(.051*x+layer)+3*sin(.14*x);
   r(x,y,2,185-y,['#93678b','#715880','#344b6e'][layer])
  }
  for(let i=0;i<8;i++){
   const x=round((i*39+t*19)%830-78),y=43+14*sin(i)+6*cos(t*1.2+i),h=3*sin(t*5+i);
   path(x-6,y-h,x,y+1,1,paper);path(x,y+1,x+6,y-h,1,paper)
  }
  gradient(173,187,['#fdbe68','#529ba3','#176288','#123d66']);
  for(let i=0;i<125;i++){
   const y=176+i%107,x=sunX+(30+(y-176)*.62)*sin(3.97*i+sin(t*.9));
   r(x,y,round(9+7*cos(i+t)),i%3===0?2:1,'#ffe191a7')
  }
  seaSpark(173,t);
  function tower(x){
   r(x-36,169,72,7,'#24304d');r(x-21,163,47,7,'#434566');
   for(let j=0;j<52;j++){
    let w=9+Math.floor(j/13);r(x-w,111+j,2*w,1,Math.floor(j/11)%2?burn:'#ffe1a6');r(x-w,111+j,4,1,'#57284b70')
   }
   r(x-13,106,26,6,ink);r(x-9,91,18,15,ink);r(x-6,93,12,11,gold);r(x-1,79,2,10,ink);
   for(let j=0;j<8;j++)r(x-j*2,84+j,4*j,1,burn);light(x,99,33,'#fff7afaa')
  }
  tower(post?544:597);
  function boat(x,y,k,mail=false,id='crew'){
   c.save();c.translate(round(x),round(y+2.25*sin(t*2+x/68)));c.scale(k,k);
   path(-64,-20,-64,-94,3,ink);path(-64,-92,33,-23,1,'#532943');r(-65,-95,4,3,paper);
   for(let u=0;u<37;u++)r(-64-u,-88+2*sin(6*t-u*.13),1,12-u%6,mail?'#ed553c':'#4cd4ab');
   r(-82,-66,44,45,ink);r(-79,-62,39,38,'#ffd682');r(-85,-68,49,6,ink);r(-84,-68,47,3,mail?'#f15d32':'#10ac99');
   for(let u=0;u<2;u++){r(-76+17*u,-58,15,16,ink);r(-74+17*u,-56,11,11,'#8ed9dd')}
   r(-72,-88,10,19,ink);r(-70,-84,5,13,'#913344');r(-74,-89,14,4,ink);
   if(done)for(let u=0;u<5;u++){const v=(t+u/5)%1;disc(-68-v*31,-94-v*24,3+round(v*7),'#fff0cb65')}
   Art.person(c,id,2,-23,1,t,'idle',1.6);
   if(mail){
    r(30,-47,34,25,ink);r(32,-45,30,20,burn);r(38,-52,17,7,ink);r(40,-50,13,5,'#e79947');
    r(39,-42,16,10,paper);path(40,-42,47,-36,1,'#753e34');path(47,-36,53,-42,1,'#753e34')
   }else Art.icon(c,'net',49,-37,2.1);
   for(let u=0;u<29;u++){
    const a=103-round(.6*u),b=113-round(1.2*u);
    r(-a,-27+u,a+b,1,u<3||u>26?ink:u<7?gold:u<16?'#fff1b6':mail?'#cf462b':'#1b6b83')
   }
   r(-87,-7,163,2,ink);r(-67,-21,34,9,ink);r(-64,-20,29,3,'#f2ffcd');
   for(let j=-1;j<=1;j++){disc(j*30,-14,6,ink);disc(j*30,-14,3,'#3e88a0')}
   for(let j=0;j<17;j++)r(-132+15*j+6*sin(t+j),2+j%5,9+6*cos(3*t+j),2,'#c3ffe4');
   c.restore()
  }
  // 海湾上的光随着落幕变化，海鸟和跃出水面的鱼保持各自的航向。
  function schools(x,y,n,size=1){
   if(steady)return;
   for(let j=0;j<n;j++){
    const a=(t*.45+j*.264)%1;if(a>.39)continue;
    const f=a/.39,v=sin(f*PI),u=x+j*41+61*f;
    const base=y+(j%3)*5;
    if(v<.49)for(let q=1;q<=4;q++)r(u+(q-2.5)*5,base-7*sin(q*1.9+f),3,2,'#abfffb');
    if(v>.12){
     c.save();c.translate(round(u),round(base-(21+3*j)*v));c.rotate((f-.5)*1.4);
     Art.fish(c,0,0,0,1,t+j,size);c.restore()
    }
   }
  }
  function envelope(x,y,scale=1,opened=0,sealed=false){
   c.save();c.translate(round(x),round(y));c.scale(scale,scale);
   r(-17,-11,34,23,ink);r(-15,-9,30,19,'#e2bf80');
   if(opened>0){
    r(-14,-8-opened*16,28,18,'#93593c');r(-13,-7-opened*16,26,16,paper);
    for(let j=0;j<3;j++)r(-10,-5-opened*16+j*3,17-j*2,1,'#85614c')
   }
   r(-15,-6,30,16,paper);
   path(-15,-8,0,2,1,burn);path(0,2,14,-8,1,burn);path(-14,9,-6,1,1,'#c99b6b');path(7,1,14,9,1,'#c99b6b');
   if(sealed){
    disc(5,2,7,'#b0352e');disc(5,2,5,'#ffeab0');disc(5,2,4,'#b43531');
    r(2,1,6,3,paper);r(1,0,1,5,paper);r(6,1,1,1,burn);r(4,-2,2,2,paper)
   }
   c.restore()
  }
  if(post){
   const atDock=done||shot.waiting||steady?1:shot.line===shot.lines-1?ease(span(phase,0,1.6)):0;
   const out=beat.depart||0,harborX=round(720-267*atDock+out*152);
   if(out>0){c.save();c.globalAlpha=.27*out;r(0,0,640,180,'#e67568');c.restore()}
   if(atDock||out){
    for(let i=0;i<5;i++){
     const x=harborX+11+i*49;
     r(x,213,13,46,ink);r(x+3,215,7,42,'#783b38');r(x-2,224,17,5,gold);
     r(x-1,259,19,1,'#d9f1bd');r(x+3*sin(i+t*2),262,11,1,'#ffffb175');
    }
    planks(harborX,209,222,14);
    const citizen=harborX+41;
    Art.person(c,'father',citizen,209,-1,t,done&&beat.open>0?'eat':'idle',1.92);
    if(done&&beat.open>.12&&beat.letter<.85){
     light(citizen-16,168,42,'#fff9bc67');
     const tear=steady?0:span(elapsed,1.34,2.7);
     if(tear>0&&tear<1)r(citizen-8,166+tear*13,2,3,'#b8ffff')
    }
    if(!done||beat.deliver<1){
     r(harborX+105,153,6,55,ink);r(harborX+89,153,45,23,'#703539');r(harborX+91,155,41,18,gold);
     Art.icon(c,'lamp',harborX+111,163,1.19)
    }
   }
   const boatX=round(250-33*(1-position)+37*atDock-138*out);
   const turning=out>.04;
   if(turning){c.save();c.translate(boatX*2,0);c.scale(-1,1)}
   boat(boatX,228,1.22,true,'hero');
   Art.sea(c,'turtle',boatX+83,179+2*sin(t*2),-1,t,1.21);
   if(turning)c.restore();
   if(!done){
    envelope(boatX+52,153+2*sin(t*3),1.06);
    if(!atDock)schools(386,213,4,.89)
   }else{
    const u=beat.deliver,v=beat.letter;
    if(v<.94){
     const x=mix(boatX+52,harborX+21,u),y=mix(153,184,u)-53*sin(PI*u);
     envelope(x,y,1+sin(u*PI)*.35,beat.open)
    }
    if(v>0&&out<.18){
     const x=mix(harborX+27,386,v),y=mix(182,120,v)-43*sin(v*PI);
     const stamp=beat.stamp,down=span(stamp,0,1);
     light(x,y,82,'#fff5ae77');
     envelope(x,y,1.03+1.43*v,0,stamp>=.96);
     if(stamp>0&&elapsed<shot.plan.last+1.39){
      const age=span(elapsed,shot.plan.last+.82,shot.plan.last+1.39);
      const stampY=y-96+94*ease(down)-148*age;
      const sx=x+13;
      r(sx-17,stampY-7,34,11,ink);r(sx-16,stampY-6,32,8,'#c5512e');
      r(sx-6,stampY-23,12,16,ink);r(sx-3,stampY-23,6,17,'#ac5531');
      disc(sx,stampY-24,10,ink);disc(sx,stampY-24,8,'#d97933');
      if(stamp>=.96)for(let j=0;j<6;j++)star(sx+cos(j*PI/3)*(24+age*21),y+sin(j*PI/3)*(24+age*21),paper,3)
     }
    }
    if(out>.03)schools(177,245,6,.85)
   }
  }else{
   const wake=beat.wake||0,turn=beat.turn||0;
   const board=!done&&!shot.waiting&&(shot.line<2||shot.speaker==='木匠'||shot.speaker==='老陈');
   if(board){
    // 码头旧鱼价与今日要清的海湾写在同一块白板上。字样来自实际鱼种与海域。
    planks(41,209,560,19);
    r(151,55,298,141,ink);r(154,58,292,135,'#a05936');r(161,65,278,119,'#ffe6ae');
    for(const x of [166,427]){r(x,195,8,14,ink);r(x,195,5,13,'#b26f3b')}
    r(299,67,2,114,'#c88e58');r(166,95,269,2,'#c88e58');
    c.save();c.textAlign='left';c.font='14px "Fusion Pixel 12px Proportional SC",sans-serif';
    c.fillStyle=burn;c.fillText('今日鱼价',191,86);c.fillText('一起净海',342,86);
    for(let j=0;j<3;j++){
     const y=113+j*25;
     c.fillStyle=ink;c.fillText(Port.fish[j],180,y+3);c.fillText(String(Port.price[j]),260,y+3);
     r(317,y-7,9,9,'#367579');r(319,y-5,5,5,'#ffe6ae');c.fillStyle=ink;
     c.fillText(['旧街桥桩','邮灯站','珊瑚湾'][j],337,y+3)
    }
    c.restore();Art.person(c,'carpenter',130,210,1,t,'cook',2.02);Art.person(c,'hero',483,209,-1,t,'idle',2.18);
    Art.person(c,'chef',562,209,-1,t,'idle',1.72);
    r(46,194,53,5,ink);r(49,197,47,11,'#d75633');disc(71,202,8,ink);disc(71,202,6,paper);path(71,202,74,199,2,burn);
    Art.icon(c,'net',65,181,2.02);
    schools(290,248,5,.76)
   }else{
    const x=340+wake*110;
    // 船头一声汽笛，后排分批应答，再排成人字形。
    const unit=(i,px,py,k,id)=>{
     const offset=[0,.73,1.16,1.61,1.61][i];
     boat(px,py,k,false,id);
     if(done&&!steady){
      const a=span(elapsed,offset,offset+.85);
      if(a>0&&a<1){
       c.save();c.globalAlpha=1-a;
       for(let j=0;j<3;j++){
        const u=px-64*k+(11+31*a)*cos(-1.52+j*.39),v=py-90*k-(11+31*a)*.74;
        path(u,v,u+(j-1)*8,v-6,2,gold)
       }
       c.restore()
      }
      for(let j=0;j<7;j++){
       const wave=(j/7+t*1.5)%1,width=40*k*wave;
       r(px-k*(90+72*wave),py+5+sin(j+t)*2,width,1+j%2,j%2?'#b0fcff':'#f8c55f')
      }
     }
    };
    unit(4,x-278-57*turn,180+2*turn,.46,'chef');
    unit(1,x-165-14*turn,199-2*turn,.54,'sailor');
    unit(2,x-147-27*turn,254+3*turn,.61,'crew');
    unit(3,x-276-64*turn,270+17*turn,.67,'girl');
    unit(0,x,225-14*turn,1.03,'hero');
    const arc=steady?1:done||shot.waiting?1:ease(span(phase,0,.78));
    const share=shot.speaker==='老摊主'&&!done&&!shot.waiting;
    const bx=x+14-(share?289*(1-arc):0),by=183-15*turn-(share?69*sin(arc*PI)+51*(1-arc):0);
    if(share){
     disc(bx,by,7,ink);disc(bx,by,5,gold);r(bx+2,by-4,11,5,'#bf5a29');r(bx+3,by-3,8,2,paper);
     r(bx-2,by-3,2,4,ink);light(bx,by,26,'#ffcd5da6')
    }else{
     Art.icon(c,'heart',bx,by,1.28);light(bx,by,23,'#a5fdff9c')
    }
    if(done)for(let w=0;w<4;w++){
     const a=(t*.53+w*.25)%1;
     for(let j=0;j<30;j++){
      const u=j*.157;
      r(x-38+cos(u)*153*a,232+sin(u)*18*a,6,1,w%2?'#6cffffb0':'#ffdd7990')
     }
    }
    const rise=steady||done||shot.waiting?1:span(phase,0,1.11);
    const yy=253+33*(1-rise)-37*sin(rise*PI);
    const guideX=445+70*wake;
    for(let j=0;j<19;j++){
     const a=(t+j*.137)%1;r(guideX+15*j-65,243-19*sin(a*PI)+j%4,3,1,j%2?'#fff2a9':'#53e7e8')
    }
    Art.angler(c,guideX+83-11*turn,yy+3*cos(t*1.5),1,t,.92);
    Art.sea(c,'king',guideX-11,yy-6+3*sin(t*2),1,t,1.27);
    if(wake>.04)schools(224,284,6,.78)
   }
  }
 }
 c.restore()
};
