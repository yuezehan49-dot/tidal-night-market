/* Close-up of the night market counter. The whole scene uses a 352 × 128 grid. */
(() => {
  'use strict';
  const dishes = ['葱香煎鱼','柚子鲷鱼饭','墨汁面','金汤鱼羹','姜汁鱼饭','怪味汤'];
  const prep = ['鱼身划三刀，煎得更香','鲷鱼改刀，留住鲜味','鱿鱼切圈，墨汁留下','鱼肉切丁，慢火煨汤','鱼片切薄，好吸姜汁','切成三刀，别让鱼认出来'];
  const heating = ['翻面','收汁','捞面','关火','收汁','起锅'];
  function prepFor(dish,fish,freshName='') {
    if(freshName){
      const cut=['划花刀，煎出脆皮','改刀，留住鲜味','切薄片，配热面','切丁，慢火煨汤','切片，拌姜汁','切片，轻轻煨'];
      return freshName+' · '+cut[dish]
    }
    if(fish===2) {
      if(dish===0)return '鱿鱼划花刀，煎得更香';
      if(dish===4)return '鱿鱼切薄，好吸姜汁';
      if(dish===5)return '鱿鱼切圈，别让它认出来';
    }
    return prep[dish]
  }
  window.TidePantryText={prep,heating,prepFor};
  const ink = '#181932', wood = '#753641', red = '#ef5239', white = '#fffad0', gold = '#ffbf42';
  const { sin, cos, PI, abs, round, floor, max, min, random } = Math;
  const clamp = n => min(1,max(0,n));

  function paint(c) {
    c.imageSmoothingEnabled = false;
    const r = (x,y,w,h,col) => { c.fillStyle=col; c.fillRect(round(x),round(y),round(w),round(h)); };
    function oval(x,y,rx,ry,col) {
      for(let d=-ry; d<=ry; d++) {
        const w = round(rx*Math.sqrt(1-(d/(ry+.4))**2));
        r(x-w,y+d,w*2+1,1,col);
      }
    }
    function star(x,y,s,color) {
      r(x-s,y,1+s*2,1,color); r(x,y-s,1,1+s*2,color);
      if(s>2) r(x-1,y-1,3,3,color);
    }
    function bowl(x,y) {
      r(x-10,y,21,4,ink); r(x-8,y+4,17,3,ink); r(x-6,y+7,13,2,ink);
      r(x-9,y+1,19,2,white); r(x-7,y+3,15,3,'#c9dce6'); r(x-6,y+6,13,1,'#708cba');
      for(let i=-6;i<8;i+=4) r(x+i,y+3,2,2,'#2f5694');
      r(x-5,y+7,11,1,'#335487');
    }
    function jar(x,y,col,shine,h=17) {
      r(x-4,y-h-5,9,6,ink); r(x-3,y-h-4,7,3,'#c87646'); r(x-3,y-h-3,5,1,gold);
      r(x-6,y-h,13,h,ink); r(x-7,y-h+2,15,h-4,ink);
      r(x-5,y-h+1,11,h-2,col); r(x-6,y-h+3,12,h-6,col);
      r(x-4,y-h+2,2,h-6,shine); r(x-3,y-h+2,6,1,shine);
      r(x-2,y-h+4,7,h-8,'#ffdb86'); r(x,y-h+6,3,h-12,wood);
    }
    function chili(x,y) {
      r(x+2,y-3,2,5,'#658939'); r(x,y,5,5,ink); r(x+1,y+1,3,5,red);
      r(x+1,y+1,1,3,'#ff9d42'); r(x+2,y+5,3,2,'#c13232'); r(x+4,y+7,2,1,red);
    }
    function backdrop() {
      r(0,0,352,128,ink);
      for(let x=0;x<352;x+=13) {
        r(x,0,12,79,'#254962'); r(x,0,2,79,'#326073');
        r(x+6,(x*7)%48,1,24,'#204056'); r(x+9,(x*3)%37,1,9,'#417586');
      }
      // Shop window. A distant lighthouse and reflected windows.
      r(73,0,206,78,ink); r(76,0,200,72,'#83423b'); r(79,0,194,70,'#2e3774');
      r(79,17,194,21,'#3e5698'); r(79,38,194,15,'#8271b1');
      r(79,53,194,15,'#196487'); r(79,53,194,2,'#57b6bd');
      oval(105,26,9,9,'#fff0af'); oval(109,23,8,8,'#3e5698');
      for(let i=0;i<20;i++) r(82+i*10,(i*41)%22+10,1,1,'#ffebbd');
      for(let i=0;i<22;i++) {
        const w=5+(i*7)%9, x=79+i*9, y=40-(i*31)%13;
        const color=i%3===0?'#334475':'#2a3866';
        r(x,y,w,53-y,color);
        for(let j=0;j<4;j++) {
          if((i+j)%3!==1) r(x+1+(j%2)*4,y+3+floor(j/2)*4,2,2,(i+j)%2?gold:'#ff8857');
          r(x+1-(j%2)*3,55+j*3,3+j%3,1,['#ff8964','#fbba71','#57a9bc'][i%3]);
        }
      }
      r(211,23,9,22,'#ceb3a4'); r(211,31,9,6,'#be565e'); r(211,23,2,22,'#8c6881');
      r(209,22,13,2,ink); r(211,16,9,6,ink); r(212,17,7,5,white);
      r(209,15,13,2,ink); r(211,13,9,2,'#d44943');r(213,11,5,2,red);
      r(81,46,10,6,'#1c385e'); r(79,66,194,3,'#733741');
      for(const x of [78,269]) {r(x,0,4,72,'#6f3741'); r(x+2,0,1,70,'#e1773f');}
      // Side wall: stacked porcelain bowls, spice rack and hanging utensils.
      for(let j=0;j<3;j++) {
        bowl(16,14-j*4); bowl(38,14-j*3);
      }
      jar(59,23,'#d54a38','#ff9d56',13);
      jar(292,24,'#4a906c','#99d650',16); jar(311,24,'#b64f38','#f58f4d',12);
      jar(329,24,'#235587','#73dfd4',17); jar(345,24,'#d97738','#ffc764',13);
      for(const x of [0,278]) {
        r(x,22,74,7,ink); r(x,22,74,2,'#ffab5b'); r(x,24,74,3,'#9d4735');
        r(x+7,24,9,1,'#ce6a40'); r(x+4,29,4,9,wood); r(x+67,29,4,9,wood);
      }
      for(const x of [14,32,53]) {
        r(x-1,28,3,8,ink); r(x,29,1,5,'#e39753'); r(x-2,34,5,16,ink);
        r(x-1,34,3,13,'#d4d8d7'); r(x-1,35,1,10,'#f8e9be');
        if(x===32){
          r(x-5,46,11,13,ink); r(x-4,47,9,10,'#afb7c7');
          for(let i=-2;i<=2;i+=2) r(x+i,49,1,6,'#4d506a');
        } else {
          oval(x,54,x===53?9:6,x===53?10:7,ink);
          oval(x,54,x===53?7:5,x===53?8:5,x===53?'#3e485d':'#b4c9d0');
          r(x-3,50,4,1,'#f3d5a3');
          r(x-4,51,1,3,'#91a8c0');
        }
      }
      for(const x of [293,332]) {
        r(x,28,1,26,'#d68c46');
        for(let j=0;j<5;j++) chili(x-4+(j%2)*4,34+j*5);
      }
      r(305,29,14,29,ink); r(306,30,12,26,'#ffe5b2'); r(312,30,3,26,'#c7b6ab'); r(306,51,12,2,red);
      // A split noren with light on the bottom hem.
      for(let i=0;i<10;i++){
        const x=79+i*19, h=8+(i%3);
        r(x,0,19,h+2,ink); r(x+1,0,17,h,'#a3353e'); r(x+1,0,12,h,'#dc4933');
        r(x+1,h-3,17,1,'#ffb046'); r(x+3,0,2,h-3,'#ec6631');
      }
    }
    function boards() {
      r(0,70,352,58,ink); r(0,71,352,2,'#ffca63'); r(0,73,352,3,'#933d32');
      for(let i=0;i<4;i++){
        let y=77+i*11;
        r(0,y,352,10,['#be5c37','#dc7d42','#cd6335','#ba5032'][i]);
        r(0,y,352,1,'#f69b46');
        for(let j=0;j<18;j++) r((j*83+i*11)%348,y+2+(j*19+i)%8,3+(j*i+5)%14,1,j%2?'#a84738':'#ef9048');
      }
      r(0,121,352,7,wood); r(0,121,352,1,'#ffbf64'); r(0,126,352,2,ink);
    }
    function counter() {
      boards();
      // Cutting board with a ring, knife marks, sliced lime and scallions.
      oval(69,112,54,7,wood); r(16,88,102,28,ink); r(13,91,108,22,ink);
      r(17,90,100,24,'#b45a33'); r(15,92,104,19,'#b45a33');
      r(17,88,100,22,'#ffcb6d'); r(15,91,104,17,'#f7ad52'); r(18,90,98,19,'#ffbc5d');
      for(let i=0;i<10;i++) r(21+(i*27)%89,92+(i*5)%15,i%5+3,1,'#e89141');
      r(18,110,99,1,'#ffde81'); r(19,92,6,4,wood); r(20,92,5,3,ink);
      for(let i=0;i<5;i++) {
        r(17+i*5,78+i,9,3,'#527530'); r(17+i*5,78+i,8,1,'#bef048');
        r(18+i*5,81+i,9,1,'#7baf32');
      }
      r(38,82,9,3,'#fff6bd');
      oval(110,83,8,5,'#806035'); oval(110,81,8,5,'#8fc641'); oval(110,81,6,4,'#fff38f'); oval(110,81,5,3,'#f5b540');
      r(110,78,1,7,white);r(105,81,11,1,white);
      burner(179);
      for(let i=0;i<4;i++) bowl(335,95-i*5);
      for(let i=0;i<4;i++) r(321+i*4,111+i,11,2,i%2?'#682835':'#c91e31');
      oval(286,106,34,5,wood);r(253,101,67,4,ink);r(254,101,65,2,'#ffac43');
      for(let i=0;i<3;i++) chili(250+i*4,107+i%2);
    }
    function burner(x){
      c.save();c.translate(x-179,0);
      // Portable enamel burner.
      oval(179,116,53,7,wood); r(137,101,84,20,ink); r(134,105,90,13,ink);
      r(137,104,84,13,'#146378'); r(139,102,80,2,'#63d2c4'); r(137,108,84,7,'#1e9ea2');
      r(139,108,9,7,'#4bc3ba'); r(216,108,4,7,'#225477');
      for(let x=151;x<167;x+=4) r(x,109,2,5,ink);
      r(190,110,12,3,'#f9e3ad'); oval(206,111,5,5,ink); oval(206,111,4,4,'#b8ccd1'); r(205,107,2,4,ink);
      r(142,99,74,7,ink); r(150,100,58,3,'#414960');
      c.restore();
    }
    function lamp(x,y) {
      r(x-1,0,2,y-10,ink);
      r(x-5,y-14,11,28,ink); r(x-3,y-13,7,26,gold);
      oval(x,y,10,11,ink); oval(x,y,9,10,red); oval(x-2,y,6,9,'#ff943c'); oval(x-2,y,4,8,'#ffe16b');
      for(let i=-6;i<=6;i+=4) r(x-7,y+i,15,1,'#d85131');
      r(x-1,y+14,3,6,red); r(x-1,y+13,3,2,gold);
    }
    function bit(x,y,id) {
      const shades=[['#d77a68','#ffc09a','#438db0'],['#d55536','#ffaf73','#ff5d42'],['#924799','#f5b1ea','#704091'],['#e57933','#ffd85b','#df9227']][id];
      r(x-6,y-3,12,8,ink); r(x-7,y-1,14,4,ink);
      r(x-5,y-2,10,6,shades[0]); r(x-5,y-2,10,3,shades[1]);r(x-5,y+2,10,2,shades[2]);
      r(x-3,y-2,2,3,white);r(x+2,y-2,1,3,white);r(x-4,y-2,8,1,'#ffeabc');
      if(id===2) r(x-2,y,5,2,'#6b3263');
    }
    function knife(x,y) {
      r(x-21,y-17,30,17,ink);r(x-20,y-16,28,15,'#8596ae');
      r(x-20,y-14,22,12,'#bfd7de');r(x-19,y-15,26,2,'#d6eded');
      for(let j=0;j<5;j++)r(x-14+j*2,y-3-j*2,4,2,'#edf8de');
      r(x-20,y-3,28,2,white);r(x-18,y-13,3,3,ink);
      r(x+8,y-16,23,7,ink);r(x+9,y-15,20,5,'#a14432'); r(x+10,y-15,18,2,'#d36b35');
      r(x+9,y-15,3,5,gold); r(x+17,y-14,2,2,gold); r(x+25,y-14,2,2,gold);
    }
    // 第三刀落下后，利用食材飞向锅里的空档，在原案板上用刀背拍姜。
    function ginger(elapsed,steady) {
      if(elapsed<.24)return;
      const smashed=elapsed>=.48,impact=clamp((elapsed-.48)/.18);
      const p=clamp((elapsed-.48)/.41);
      const x=45,y=99;
      oval(x,y+3,18,4,'#bf6734');
      for(const [dx,dy,w] of [[6,-6,5],[-9,-3,5],[0,0,9],[10,2,5]]) {
        const xx=x+dx+(smashed?Math.sign(dx)*2:0),yy=y+(smashed?round(dy/2):dy);
        const h=smashed?3:5;
        oval(xx,yy,w+1,h+1,'#552631');oval(xx,yy,w,h,'#b2652d');
        oval(xx,yy-1,w-1,h-1,smashed?'#ffdb4a':'#f6a637');
        r(xx-2,yy-h,4,2,white);
      }
      if(!steady&&elapsed<.79){
        const down=clamp((elapsed-.26)/.22),lift=clamp((elapsed-.51)/.24);
        const yy=round(96-33*(1-down*down)-25*lift);
        c.save();c.translate(50,yy);c.scale(1,-1);knife(0,0);c.restore()
      }
      if(!smashed)return;
      r(x-4,y-2,2,3,wood);r(x-6,y-1,3,1,wood);r(x+5,y,2,3,wood);
      if(steady)return;
      if(impact<1)for(const side of [-1,1])for(let j=0;j<3;j++){
        const xx=x+side*(16+7*impact+j*3),yy=y-1-(3+j*6)*impact;
        r(xx,yy,2,4,white);r(xx-1,yy+1,4,2,white)
      }
      for(let i=0;i<5;i++){
        const f=clamp(p*1.36-i*.09);
        if(f<=0||f>=1)continue;
        const xx=x+10+(116+i*4)*f,yy=y-17*f-(38+i%3*8)*sin(PI*f);
        oval(xx,yy,3,3,wood);oval(xx,yy,2,2,'#ffd039');r(xx-1,yy-1,2,2,white);
        r(xx-6,yy+2*cos(PI*f),2,2,gold)
      }
    }
    function wok(x,y,t,hot,food,fish,dish) {
      if(hot) for(let k=0;k<11;k++){
        const j=round((sin(t*16+k*5)+1)*4), xx=x-28+k*5;
        r(xx,91-j,4,11+j,red);r(xx-1,94-j,6,8+j,'#ff9025');r(xx,98-j,4,5+j,'#ffe364');
      }
      for(let i=0;i<9;i++){
        r(x+29+i*4,y-6-i,6,8,ink); r(x+31+i*4,y-4-i,3,3,'#ae5e34');
      }
      r(x+32,y-6,5,5,'#9ab5c8');
      for(let i=0;i<9;i++){
        const w=38-round(i*i*.34);
        r(x-w,y+i*2,w*2,3,ink);r(x-w+3,y+i*2,w*2-6,2,i<5?'#465372':'#263653');
        r(x-w+5,y+i*2,5,2,i<5?'#bdb6a0':'#5d6585');
      }
      oval(x,y,39,8,ink); oval(x,y,37,7,'#9babb6'); oval(x,y,35,5,'#302339');
      if(food) {
        oval(x,y,31,4,['#c06534','#d78728','#35233f','#ffc237','#a55d30','#8556ad'][dish]);
        for(let j=-1;j<=1;j++) bit(x+j*16,y-2-abs(sin(t*5+j)*3),fish);
        for(let j=0;j<14;j++) r(x-27+(j*19)%54,y+(j%5)-3+sin(t*8+j),2,2,[white,'#a6e648','#ffd45c',red][j%4]);
      }
    }
    return {r,oval,star,jar,chili,bowl,backdrop,boards,burner,counter,lamp,bit,knife,ginger,wok};
  }

  window.TideKitchenArt=paint;
  // 用厨房本身的景片演出，来客与物件随场次和台词变化。
  let scenery;
  window.drawMarketStory=(c,view,cue,t)=>{
    const {r,light,steam,planks,star}=view;
    const {id,index}=cue;
    if(!scenery){
      scenery=document.createElement('canvas');scenery.width=352;scenery.height=128;
      const p=paint(scenery.getContext('2d'));p.backdrop();p.lamp(90,32);p.lamp(261,27)
    }
    c.clearRect(0,0,640,360);c.drawImage(scenery,0,0,352,70,0,0,640,178);
    r(0,178,640,182,'#3a2837');planks(0,237,640,121);
    for(const x of [26,565]){
      r(x,0,48,244,'#502037');r(x+4,0,37,244,'#8f392b');r(x+5,0,6,244,'#bb6030');
      r(x-4,32,55,8,'#2c1930');r(x-4,167,55,8,'#2c1930');
    }
    light(166,84,66,'#ffba3380');light(473,74,63,'#ffae3180');
    const resident=(k,x,d,act='idle',size=3.25)=>Art.person(c,k,x,201,d,t,act,size);
    const counter=()=>{planks(0,175,640,69);r(0,175,640,5,'#ffce75');r(0,239,640,12,'#4c1f2e')};
    const noodle=(x,y=201,k=3)=>{
     r(x-8*k,y+4*k,16*k,3,'#501e32');Art.icon(c,'bowl',x,y,k);
     steam(x-7,y-k*5,t,4);steam(x+6,y-k*5,t+.3,4)
    };
    // 空碗口有一处月牙小缺。盛上热面后才出现蒸汽。
    function porcelain(x,y,upsideDown=false,hot=false){
     c.save();c.translate(Math.round(x),Math.round(y));if(upsideDown)c.scale(1,-1);
     for(let j=0;j<6;j++){
      const w=24-Math.floor(j*j*.54);
      r(-w-2,-7+j*3,2*w+4,5,'#132642');r(-w,-7+j*3,2*w,3,j===1?'#317dc0':j>3?'#88afcf':'#f6edcb');
      if(j>1)r(w-8,-7+j*3,6,3,'#84a8cc')
     }
     r(-10,10,20,5,'#1e3855');r(-8,10,16,3,'#bdd5df');
     r(-26,-12,52,5,'#222c48');r(-24,-11,48,4,'#55aee0');
     if(hot){r(-19,-12,38,3,'#ffad4f');for(let j=0;j<7;j++)r(-18+5*j,-14+(j%3),3,3,j%2?'#71bf3d':'#fff2ae')}
     r(7,-12,8,3,'#382433');r(9,-10,4,3,'#382433');r(5,-10,2,2,'#fffadd');
     c.restore();if(hot){steam(x-7,y-14,t,4);steam(x+6,y-14,t+.26,4)}
    }
    if(id==='1.1'){
      // 灶膛倒烟，屋顶漏水。钥匙出现在纸条上。
      r(0,0,640,183,'#143c608a');
      for(let j=0;j<52;j++)r(150+(j*41)%339,(j*7+t*80)%172,1,7,'#bae4ff75');
      const spot=cue.spot??(index<2?0:index===2?1:2);
      resident('hero',[207,365,289][spot],spot===0?-1:1);counter();r(395,176,83,40,'#211b32');r(398,177,77,33,'#455568');
      r(408,184,55,21,'#211b32');r(414,191,44,11,'#401c26');
      if(cue.brief||index>=2&&(!cue.waiting||spot===2))for(let i=0;i<11;i++){
       let f=(t*.55+i/11)%1;c.globalAlpha=(1-f)*.82;
       const u=433-58*f+8*Math.sin(t+f*7),v=181-120*f;
       r(u,v,13+19*f,11+9*f,'#233149');r(u+4,v-4,11+17*f,8+10*f,'#324563')
      }
      c.globalAlpha=1;
      const drop=(t*.9)%1;r(134,10+drop*171,3,7,'#a6f4ff');
      r(95,191,83,27,'#162742');r(99,192,75,23,'#708eab');r(92,186,89,12,'#ffecc4');r(96,188,82,7,'#62aec0');
      if(drop>.87)star(135,190,'#c2ffff',7);
      r(254,188,93,32,'#532735');r(252,185,93,32,'#ffedaf');for(let j=0;j<4;j++)r(257,191+6*j,38,2,'#ac804e');
      if(index>=3&&!cue.waiting){
       r(296,194,13,13,'#844b31');r(298,193,12,11,gold);r(301,195,6,7,'#b56437');r(309,197,26,5,gold);r(325,201,4,6,gold);r(331,201,4,7,gold);
       light(319,201,40,'#ffdc3c87');star(335,194,white,4)
      }
      porcelain(index>=3?230:312,192,index<3);
    }else if(id==='1.2'||id==='1.3'){
      const learn=id==='1.3',served=!learn&&index>=(cue.brief?4:9);
      resident('chef',392,-1,served?'idle':'cook',3.9);resident('hero',238,1,'idle',3.3);counter();
      r(119,165,39,50,'#28223b');r(122,169,33,41,'#688ba8');r(124,169,8,41,'#adccc4');r(116,164,45,5,'#1c2d4f');
      if(served){
       noodle(255);noodle(392);
       Art.icon(c,'coin',189,198,1.8)
      }else{
       r(272,187,109,31,'#421c2f');r(275,188,103,25,'#ffb459');
       Art.fish(c,learn?0:cue.fish||0,324,196,-1,t,2.55);
       if(learn&&index>=(cue.brief?2:5))for(let i=0;i<3;i++)for(let a=0;a<8;a++)r(317+6*i-a*.38,192+a,2,2,'#914331')
      }
      for(let j=0;j<7;j++)r(467+j*5,187+2*j,29,4,j%2?'#8dcb49':'#cde362');
      if(learn&&index>=(cue.brief?3:10)){
       r(442,89,107,9,'#4b2131');r(442,89,107,3,'#f7a15c');porcelain(496,74);light(496,74,42,'#ffd98956');star(520,63,'#fff8c8',5)
      }
    }else if(id==='5.1'||id==='5.2'){
      const delivered=id==='5.2',free=delivered||index>=1;
      const reach=cue.phase==='reach',plate=cue.phase==='meal',m=cue.motion;
      const host=cue.walker,x=(host?host.x:reach?470:238)+(m?.step||0);
      const arm=(a,b,u,v)=>{
       const n=max(abs(a-u),abs(b-v),1);
       for(let i=0;i<=n;i++)r(a+(u-a)*i/n-6,b+(v-b)*i/n-6,13,13,ink);
       for(let i=0;i<=n;i++){
        const p=i/n;
        r(a+(u-a)*p-4,b+(v-b)*p-4,9,9,p<.4?'#2e8395':p<.53?'#18456a':'#e99456')
       }
       r(u-6,v-6,13,12,ink);r(u-4,v-4,9,9,'#efac68');r(u-4,v-3,8,4,'#ffd288')
      };
      function cloth(u,v,fold=0){
       const h=round(37-25*fold);
       r(u-21,v-2,43,h+4,ink);r(u-19,v,39,h,'#a5442d');r(u-16,v+2,33,h-4,'#f9dd93');
       r(u-20,v+round(h*.35),41,6,'#d28752');r(u-9,v+round(h*.56),18,round(h*.28),'#b45732');
       for(const dir of [-1,1])for(let j=0;j<=13;j++){
        const yy=(fold?16*fold:0)+sin(j*.32+fold*5)*fold*6;
        r(u+dir*(16+j),v+h*.36+yy,2,4,'#f9ca71')
       }
      }
      const sitting=free?1:m?.fold||0;
      Art.person(c,'chef',389,201+round(11*sitting),-1,t,delivered?'eat':'idle',3.4);
      Art.person(c,'hero',round(x),201-(m?.tip||0),m?1:host?.dir||1,t,host?.walking?'walk':'idle',3.35);
      if(free||m?.fold>.1)for(let i=0;i<2;i++)r(369+i*5,153,2,34,'#ffd060');
      r(445,78,104,9,ink);r(445,78,104,4,'#ffa551');
      if(reach&&m)arm(x+20,141-m.tip,m.handX,m.handY);
      if(!delivered&&!plate&&!(reach&&m)){
       porcelain(498,63);light(499,65,41,'#ffe59379');star(518,53,white,4)
      }
      counter();
      if(!free||plate){
       const left=plate?123:269;
       r(left-8,184,99,10,ink);r(left,176,83,33,ink);r(left+7,207,69,7,ink);
       r(left+4,181,75,24,'#526279');r(left+11,202,61,8,'#526279');r(left+10,189,6,12,'#9fabb0');
       r(left+2,177,79,7,'#a7c0bf');r(left+7,177,68,4,'#f6a84e');
       for(let j=0;j<6;j++)r(left+13+9*j,177+round(sin(t*6+j)),6,2,j%2?'#fff297':'#87cc72');
       steam(left+41,174,t,5)
      }
      if(!free){
       if(m)arm(x+17,144,m.handX,m.handY);
       cloth(m?.x??386,m?.y??140,m?.fold||0)
      }
      if(reach&&m){porcelain(m.x,m.y);star(m.x+16,m.y-17,white,3)}
      if(delivered){porcelain(253,196,false,true);c.save();c.translate(754,0);c.scale(-1,1);porcelain(377,196,false,true);c.restore();light(315,189,79,'#ffcf566b');star(371,177,'#ffffd0',4)}
      if(plate){
       const carry=clamp((x-244)/142);
       const bx=m?.x??231+carry*(x-247),by=m?.y??198-39*carry;
       if(m||carry>.02)arm(x+(bx>=x?18:-18),150,bx+(bx>=x?-21:21),by+1);
       porcelain(bx,by,false,!!m||carry<.35);
       if(m?.p>.79)light(374,177,51,'#ffe48064')
      }
    }else if(id==='2.3'){
      const age=max(0,t-(cue.began??t)),tight=cue.brief?0:3,gone=cue.brief?3:8;
      const tie=index>=tight&&index<gone,after=index>=gone;
      const lit=cue.still?1:clamp(age*1.95);
      for(const [i,x] of [146,302,497].entries()){
       const y=i===1?46:57;
       r(x-1,0,3,y,ink);r(x-11,y,21,9,'#162e48');r(x-9,y+2,17,6,'#7989a0');
       r(x-14,y+7,28,14,'#35658d');r(x-11,y+9,22,11,'#bcf4ff');
       r(x-9,y+13,18,10,white);r(x-5,y+23,10,3,'#99cbe1');
       light(x,y+21,73+sin(t*2+i)*2,'#b8f7ff93')
      }
      if(after){
       resident('chef',252,1,'idle',3.36);resident('hero',386,-1,'idle',3.22);counter();
       r(170,75,139,100,'#12204852');
       r(299,195,93,7,'#733b35');r(301,194,89,4,'#edcb82');steam(327,189,t,4)
      }else{
       resident('owner',277,1,'idle',3.62);resident('hero',439,-1,'idle',3.14);
       counter();
       const bound=cue.still||index>tight?1:clamp((age-.1)*1.45);
       const pressure=tie?bound:0;
       const w=145-round(29*pressure),boundX=355;
       const rope=(x,y,k)=>{r(x-2,y-2,5,6,ink);r(x-1,y-1,3,3,k)};
       r(boundX-w/2-6,177,w+12,40,ink);r(boundX-w/2-3,181,w+6,30,'#1c5057');
       for(let j=0;j<w;j+=2){
        const x=boundX-w/2+j;
        for(const dir of [-1,1]){
         const wave=12*sin(dir*.16*j+dir*.01*t+.6);
         rope(x,194+wave,dir>0?'#85c2ac':'#487d74')
        }
       }
       for(let j=-1;j<=1;j++){
        const x=boundX+j*(44-pressure*13);
        r(x-5,174,10,45,ink);r(x-3,176,6,41,'#b5753d');r(x-2,177,2,40,'#e7b76a')
       }
       if(tie){
        const x=boundX,y=round(145+44*bound);
        c.save();c.translate(x,y);c.rotate((1-bound)*-.83);
        r(-18,-8,36,21,ink);r(-14,-16,28,16,ink);r(-9,-20,18,7,ink);
        r(-16,-7,32,17,'#9b3825');r(-12,-13,24,14,'#bf4f29');r(-7,-17,14,6,'#dd7134');
        r(-10,-10,6,8,'#ff9453');r(-6,-15,11,3,'#ffb15e');
        r(-8,-6,16,15,'#133639');r(-4,-10,8,9,'#133639');
        r(-3,-8,6,16,'#aa7149');r(-1,-8,3,16,'#deb06c');
        r(-20,7,42,11,ink);r(-17,9,36,6,'#b44928');r(-15,9,31,2,'#ffae5b');
        r(14,6,8,14,'#62261e');r(16,8,6,8,'#e27b42');r(17,9,4,2,'#ffdfa2');
        c.restore();
        const hold=cue.still||index!==tight?0:1-clamp((age-.84)*2.75);
        if(hold){
         const u=round(272+(x-19-272)*hold),v=round(153+(y-12-153)*hold);
         for(const edge of [true,false])for(let j=0;j<=44;j++){
          const a=280+(u-280)*j/44,b=143+(v-143)*j/44+11*sin(j*PI/44);
          if(edge)r(a-10,b-10,21,21,ink);
          else{r(a-7,b-7,15,15,j<22?'#633a85':j<29?'#e8b762':'#c67d44');r(a-7,b-6,15,4,j<22?'#a981b9':'#ffc965')}
         }
         r(u-4,v-8,18,17,ink);r(u-2,v-5,14,12,'#eda963');r(u-1,v,12,2,'#a7522a')
        }
        light(x,y,41,'#fe7b434c');
        if(bound>.91)star(x+13,y-14,'#ffe493',4)
       }else if(lit>.6){star(156,80,white,3)}
      }
    }else{
      const f=TideWalk.familyPose(id,index,t-(cue.began??t),!!cue.brief,!!cue.still);
      const {gap:b}=f;
      if(f.stools)for(const x of [265,367]){planks(x-22,143,44,18);r(x-20,159,5,20,ink);r(x+15,159,5,20,ink)}
      resident('sailor',320-b,1);resident('father',320+b,-1);
      counter();
      for(const {x,y} of f.bowls){
       if(f.noodle)noodle(x,y);
       else{
        r(x-9,y-15,18,22,ink);r(x-7,y-14,14,18,'#bed7d6');
        r(x-6,y-10,12,12,'#5098ab');r(x-5,y-12,3,14,'#d1faf1')
       }
      }
      if(f.coins){
       for(let j=0;j<6;j++){
        const x=311+(j%3)*20,y=195-(j>=3?7:0)-round(37*(1-f.coins));
        r(x-10,y,21,7,ink);r(x-8,y+1,17,4,'#b46922');r(x-7,y,15,2,gold)
       }
       const x=302+105*f.refund,y=201-12*Math.sin(f.refund*PI);
       Art.icon(c,'coin',x,y,1.95);
       if(f.clink)star(x+12,y-12,white,3)
      }
      function sleeve(ax,ay,endX,endY,face){
       const len=max(abs(ax-endX),abs(ay-endY),1);
       for(const edge of [true,false])for(let j=0;j<=len;j++){
        const z=j/len,u=ax+z*(endX-ax),v=ay+(endY-ay)*z+6*sin(PI*z);
        if(edge)r(u-8,v-9,17,18,ink);
        else{
         r(u-5,v-6,11,12,z<.53?'#247a9c':z<.64?'#e9c676':face);
         r(u-4,v-6,9,3,z<.53?'#5bb5c2':z<.64?'#fff29b':'#ffc189');
         r(u-4,v+4,10,2,z<.6?'#214b75':'#a84f32')
        }
       }
      }
      if(f.slices){
       const offer=id==='3.2-圆场';
       const x=offer?226+round(38*f.slices):302,y=offer?162-round(10*sin(PI*f.slices)):196;
       if(offer){
        sleeve(188,154,x-10,y+5,'#e79355');
        r(x-21,y-9,12,21,ink);r(x-18,y-7,6,16,'#ef9c56')
       }
       r(x-17,y+1,66,15,ink);r(x-13,y+3,58,10,'#dc875c');r(x-10,y,52,8,'#ffc474');
       for(let j=0;j<2;j++){
        const u=x+23*j;
        r(u-3,y-9,21,12,'#944217');r(u,y-12,15,17,'#ad541d');
        r(u-1,y-9,17,10,gold);r(u+2,y-10,11,13,gold);
        r(u+3,y-6,4,3,'#fff3ac');r(u+9,y-3,5,2,'#e08d2b')
       }
       star(x+38,y-15,white,3)
      }
      if(f.sticks){
       const y=round(183-38*(1-f.sticks));
       for(const dx of [-4,4]){r(318+dx,y-25,5,46,ink);r(319+dx,y-23,3,40,'#f9d796')}
       planks(309,y,22,30);
       if(f.reach){
        for(const dir of [-1,1]){
         const u=round(276+34*f.reach),x=dir===1?u:640-u;
         sleeve(dir===1?265:375,157,x,164,dir===1?'#d88345':'#ffbf79');
         r(x-9,156,19,18,ink);r(x-7,158,15,14,dir===1?'#d88345':'#ffbf79');
         r(x-6,159,12,4,'#ffdf96');r(x-4,165,9,2,'#a45f41');r(x-4,169,9,2,'#b86b40')
        }
        if(f.clink)star(320,147,white,6)
       }
      }
    }
  };

  window.createKitchen = ({ root, dish, fish, guest, onDone, onCancel, sound, relaxed=false, steady=false, drillHeat=false, practice=null, onPractice=null, orderName='', patience=0, waitMs=0, free=false }) => {
    window.TidePaint?.image('cook');
    const panel = document.createElement('div');
    panel.className = 'kt-shade';
    panel.innerHTML = `
      <div class="kt-window" role="dialog" aria-label="料理台" aria-modal="true">
        <div class="kt-head">
          <div class="kt-title"><canvas width="18" height="18" aria-hidden="true"></canvas>${dishes[dish]}</div>
          <div class="kt-steps"><span><b>1</b>备菜</span><span><b>2</b>火候</span><span><b>3</b>调味</span></div>
          <button type="button" class="kt-pause" title="暂停烹饪（P）">暂停<span class="keys-only"> P</span></button>
          <button type="button" class="kt-close" aria-label="取消烹饪" title="取消烹饪（Esc）"></button>
        </div>
        <div class="kt-stage">
          <canvas class="kt-scene" width="352" height="128" aria-hidden="true"></canvas>
          <div class="kt-speech"><b></b><span></span></div>
        </div>
        <div class="kt-bar">
          <div class="kt-left" aria-live="polite"><div class="kt-note"></div><div class="kt-detail"></div></div>
          <div class="kt-actions"></div>
        </div>
      </div>
      <div class="kt-break" hidden><section><b>料理台已暂停</b><span>火候保持在暂停的位置。</span><button type="button" class="kt-action kt-resume">继续掌勺</button></section></div>`;
    root.replaceChildren(panel);
    const $ = s => panel.querySelector(s);
    const note=$('.kt-note'), detail=$('.kt-detail'), actions=$('.kt-actions'),
      bubble=$('.kt-speech'), close=$('.kt-close'), scene=$('.kt-scene');
    const ctx=scene.getContext('2d'), {r,oval,star,jar,chili,lamp,bit,knife,ginger,wok}=paint(ctx);
    const art = window.Art;
    art.icon($('.kt-title canvas').getContext('2d'),'dish'+dish,9,9);
    if(guest.plate)$('.kt-title').lastChild.textContent=guest.plate;
    if(drillHeat){
      panel.classList.add('kt-drill');
      $('.kt-title').prepend('单练 ');
      $('.kt-steps').setAttribute('aria-label','连续练习三锅');
      close.setAttribute('aria-label','结束练习')
    }
    $('.kt-speech b').textContent=guest.name;
    $('.kt-speech span').textContent=guest.request;
    function layer(draw) {
      const el=document.createElement('canvas');
      el.width=352; el.height=128;
      paint(el.getContext('2d'))[draw]();
      return el;
    }
    const timer=window.TidePatience;
    let waited=waitMs/1000;
    if(patience)$('.kt-stage').insertAdjacentHTML('beforeend',timer.bar);
    const counter=$('.guest-clock');
    const showTime=()=>timer.paint(counter,patience,waited,false,free);
    showTime();
    const back = layer('backdrop'), front = layer('counter');
    const pauseButton=$('.kt-pause'),resume=$('.kt-resume'),cover=$('.kt-break'),work=$('.kt-window');
    const stroke=window.TideSlicing.create(),pan=window.TideStovetop.create();
    let heat=null,pour=null;
    const rounds=[];
    let paused=false;
    function pause(value){
      if(ended||step===5||value===paused)return;
      resetHands();paused=value;cover.hidden=!value;work.inert=value;
      if(value){remember();resume.focus()}
      else{prior=performance.now();document.activeElement?.blur();cover.querySelector('b').textContent='料理台已暂停';cover.querySelector('span').textContent='火候保持在暂停的位置。'}
    }
    const onBlur=()=>pause(true),onHidden=()=>{if(document.hidden)pause(true)};
    // 普通窗口微调仅中断正在划动的手指。转屏、系统切走时连同火候和耐心一起暂停。
    const onLayout=()=>{if(pan.path||stroke.path)pause(true)};
    const parts = [];
    let step=0, elapsed=0, t=0, chops=0, chopTime=-2, quality=0, taste='light';
    let raf=0, prior=performance.now(), ended=false, pointer;
    const stove=window.TideStovetop;
    const canSave=typeof onPractice==='function'&&!drillHeat;
    let phase=0,lastClock=waitMs,lastPractice=practice&&JSON.stringify(practice);
    function remember(){
      if(!canSave||ended)return;
      const p=stove.practice(step,chops,phase,taste),key=JSON.stringify(p);
      const ms=Math.floor(waited*1000);
      if(lastPractice!==key||lastClock!==ms){lastPractice=key;lastClock=ms;onPractice(p,ms)}
    }
    function cuts(){
      detail.querySelectorAll('i').forEach((line,i)=>line.classList.toggle('kt-lit',i<chops));
      detail.querySelector('span').textContent=chops+' / 3 刀'
    }
    function showHeat(){
      heat=stove.atBeat(phase);
      pointer.style.left=heat.aim*100+'%';
      pointer.parentElement.classList.toggle('kt-inside',heat.quality===3);
      pointer.classList.toggle('kt-return',heat.dir<0)
    }
    const play=name=>sound?.(name);
    const button = (name,cl,txt) => `<button type="button" class="kt-action ${cl}" data-kt="${name}">${txt}</button>`;
    const hotkey = '<span class="kt-key">空格</span>';
    const summary = () => '<div class="kt-summary" aria-label="火候 ' + quality + ' 星">' +
      [1,2,3].map(n=>`<i class="kt-star ${quality>=n?'kt-lit':''}"></i>`).join('')+'</div>';
    const review = () => ['','火候再练练','火候不错','火候正好！'][quality];

    function seasoning() {
      const current=pan.path?.taste||taste;
      for(const b of actions.querySelectorAll('button')) {
        b.classList.toggle('kt-picked',b.dataset.kt===current);
        b.setAttribute('aria-pressed',String(b.dataset.kt===current));
      }
    }
    function show(next) {
      resetHands();step=next; elapsed=0;scene.classList.toggle('kt-board',step===0||step===2||step===4);
      const current = step<2 ? 0 : step<4 ? 1 : 2;
      panel.querySelectorAll('.kt-steps span').forEach((el,i)=>{
        el.className=i<current||step===5?'kt-passed':i===current?'kt-current':'';
      });
      if(drillHeat){
        $('.kt-steps').innerHTML=[0,1,2].map(i=>'<span class="'+(rounds[i]?'kt-passed':i===rounds.length?'kt-current':'')+'"><b>'+(i+1)+'</b>'+(rounds[i]?rounds[i].quality+'星':'锅')+'</span>').join('');
        $('.kt-speech b').textContent='第 '+min(3,rounds.length+1)+' 锅 · '+(relaxed?'舒缓':'标准');
        $('.kt-speech span').textContent=rounds.length?'看指针方向，进框松手':'只练火候，不扣食材。';
      }
      // The taste clue stays visible at the two choice points.
      bubble.classList.toggle('kt-hidden',step===1||step===3||step===5);
      if(step===0) {
        const fresh=Number.isInteger(guest.fresh)?TideFishBook.list[guest.fresh].name:'';
        note.textContent=prepFor(dish,fish,fresh);
        detail.innerHTML='<i></i><i></i><i></i><span>0 / 3 刀</span><span class="kt-cut-cue">沿亮线下划</span>';
        actions.innerHTML=button('cut','','切菜'+hotkey);
      } else if(step===1) {
        actions.innerHTML='';
        $('.kt-cut-cue').remove();
        note.textContent=dish===4?'刀背拍姜，姜汁下锅！':'食材下锅！';
      } else if(step===2) {
        note.textContent='指针进绿框时'+heating[dish];
        heat=window.TideStovetop.heat(0,dish,relaxed);
        detail.innerHTML='<span class="kt-track"><span class="kt-pointer"></span></span><span class="kt-hint">点锅或上划</span>';
        pointer=$('.kt-pointer'); pointer.style.left='0%';
        actions.innerHTML=button('heat','',heating[dish]+hotkey);
      } else if(step===3) {
        note.textContent=review()+(heat.side==='hit'?'':heat.side==='early'?' · 这次早了':' · 这次晚了');
        $('.kt-hint').textContent=heat.side==='hit'?'正中绿框':heat.side==='early'?'再等一等':'提前一点';
        actions.innerHTML=summary();
      } else if(step===4) {
        note.textContent='按客人口味调味';
        detail.innerHTML='<span class="keys-only">拖罐入锅，或左右选味、空格确认</span><span class="touch-only">拖罐入锅，或点下方口味</span>';
        actions.innerHTML=button('light','kt-mild','清淡')+button('spicy','kt-hot','香辣');
        seasoning();
      } else {
        close.disabled=true;pauseButton.disabled=true;
        note.textContent=(guest.plate||dishes[dish])+'，上菜！';
        detail.textContent=(taste==='light'?'清淡':'香辣')+'  ·  '+(taste===guest.fav?'正合口味':guest.fav==='light'?'客人要清淡':'客人要香辣');
        actions.innerHTML=summary();
      }
      scene.style.cursor=step===0||step===2||step===4?'pointer':'default';
    }
    function scatter(x,y,count,colors) {
      for(let i=0;i<count;i++){
        const a=random()*PI, v=25+random()*56;
        parts.push({x,y,vx:v*cos(a),vy:-v*sin(a),ttl:.22+.36*random(),size:random()>.7?2:1,col:colors[i%colors.length]});
      }
    }
    function act(choice) {
      if(ended||paused) return;
      if(step===0 && t-chopTime>.17) {
        stroke.cancel();
        const label=$('.kt-cut-cue');label.textContent='沿亮线下划';label.classList.remove('kt-offline');
        chopTime=t;actions.querySelector('button').disabled=true;
        play('chop');
        scatter(51+chops*17,94,9,[white,gold,'#a3db4e']);
        chops++;
        cuts();
        if(chops===3) show(1);
        remember();
      } else if(step===2) {
        quality=heat.quality;
        if(drillHeat)rounds.push(heat);
        play(quality===3?'perfect':quality===2?'good':'miss');
        scatter(179,80,quality*9,[white,gold,red]); show(3); remember();
      } else if(step===4) {
        if(choice==='light'||choice==='spicy') taste=choice;
        show(5); remember(); play('cook');
      }
    }
    function stop() {
      ended=true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown',keydown,true);
      window.removeEventListener('blur',onBlur);
      window.removeEventListener('resize',onLayout);
      root.removeEventListener('tide-turn',onBlur);
      document.removeEventListener('visibilitychange',onHidden);
      window.removeEventListener('pagehide',onBlur);
      resetHands();
      scene.removeEventListener('pointerdown',startStroke);
      scene.removeEventListener('pointermove',moveStroke);
      scene.removeEventListener('pointerup',endStroke);
      scene.removeEventListener('pointercancel',cancelStroke);
      scene.removeEventListener('lostpointercapture',cancelStroke);
      panel.removeEventListener('click',click);
    }
    function cancel() {
      if(!ended && step!==5){ stop(); onCancel(); }
    }
    function boardPoint(e){
      const p=window.TidePad.point(e,scene);
      return [p.x*352,p.y*128]
    }
    function resetHands(){
      stroke.cancel();
      if(pan.cancel())panHint();
    }
    function panHint(retry=false){
      const p=pan.path;
      if(step===2){
        const tip=$('.kt-hint');
        if(!tip)return;
        const text=retry?'从锅边上划':p?.ready?'松手'+heating[dish]:p?.pan?'向上划':'点锅或上划';
        if(tip.textContent!==text)tip.textContent=text
      }
      if(step===4){
        const taste=p?.taste==='light'?'清淡':'香辣';
        const next=retry?'对准锅口松手':p?(p.ready?'松手调成'+taste:'拖到锅里 · '+taste):'按客人口味调味';
        if(note.textContent!==next){note.textContent=next;seasoning()}
      }
    }
    function startStroke(e){
      if(ended||paused||e.button!==0||e.isPrimary===false)return;
      const [x,y]=boardPoint(e);
      if(step===0){
        if(!stroke.begin(e.pointerId,x,y,chops,e.pointerType!=='mouse'))return;
        const line=$('.kt-cut-cue');
        line.textContent='沿亮线下划';line.classList.remove('kt-offline')
      }else{
        if(!pan.begin(e.pointerId,x,y,step))return;
        panHint()
      }
      e.preventDefault();
      if(!window.TidePad.capture(e,scene))cancelStroke(e);
    }
    function moveStroke(e){
      if(pan.path&&pan.move(e.pointerId,...boardPoint(e))){panHint();e.preventDefault()}
      else if(stroke.path&&stroke.move(e.pointerId,...boardPoint(e)))e.preventDefault()
    }
    function endStroke(e){
      if(pan.path?.id===e.pointerId){
        const p=pan.path,result=pan.end(e.pointerId,...boardPoint(e));
        e.preventDefault();
        if(paused||ended||step!==p.step)return;
        if(result==='retry'){panHint(true);return}
        if(result==='light'||result==='spicy'){
          if(p.ready)pour={x:p.u,y:p.v};
          act(result)
        }else if(result==='heat')act();
        return
      }
      if(!stroke.path||stroke.path.id!==e.pointerId)return;
      const n=stroke.path.n,result=stroke.end(e.pointerId,...boardPoint(e));
      e.preventDefault();
      if(paused||ended||step!==0||n!==chops)return;
      if(result==='slice'||result==='tap'){act();return}
      if(result==='retry'){
        const label=$('.kt-cut-cue');
        label.textContent='从箭头向下划';label.classList.add('kt-offline')
      }
    }
    function cancelStroke(e){
      stroke.cancel(e.pointerId);
      if(pan.cancel(e.pointerId))panHint()
    }
    scene.addEventListener('pointerdown',startStroke);
    scene.addEventListener('pointermove',moveStroke);
    scene.addEventListener('pointerup',endStroke);
    scene.addEventListener('pointercancel',cancelStroke);
    scene.addEventListener('lostpointercapture',cancelStroke);
    function click(e) {
      e.stopPropagation();
      const btn=e.target.closest('button');
      if(btn===resume) return pause(false);
      if(paused)return;
      if(btn===pauseButton)return pause(true);
      if(btn===close) return cancel();
      if(pan.path||stroke.path)return;
      if(btn) return act(btn.dataset.kt);
      // 触摸、鼠标和笔只在 pointerup 时结算。浏览器补出的 click 不能落到下一步。
      if(e.target===scene&&e.detail===0&&!e.pointerType&&step!==4)act();
    }
    function keydown(e) {
      if(ended||e.metaKey||e.ctrlKey||e.altKey) return;
      if(e.code==='Tab'){
        e.preventDefault();e.stopImmediatePropagation();
        if(paused){resume.focus();return}
        const list=[...work.querySelectorAll('button:not(:disabled)')],i=list.indexOf(document.activeElement);
        list[i<0?0:(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus();
        return
      }
      if(!['KeyP','Escape','Enter','Space','ArrowLeft','ArrowRight','KeyA','KeyD','Digit1','Digit2'].includes(e.code)) return;
      e.preventDefault(); e.stopPropagation();
      if(e.repeat) return;
      if(paused){if(['KeyP','Escape','Enter','Space'].includes(e.code))pause(false);return}
      if(e.code==='KeyP')return pause(true);
      if(e.code==='Escape') return cancel();
      if(pan.path||stroke.path)return;
      if(e.code==='Space'||e.code==='Enter') {
        if(document.activeElement===pauseButton)return pause(true);
        if(document.activeElement===close) return cancel();
        const key=document.activeElement?.dataset?.kt;
        return act(key==='spicy'||key==='light'?key:undefined);
      }
      if(step!==4) return;
      if(e.code==='Digit1'||e.code==='Digit2') return act(e.code==='Digit1'?'light':'spicy');
      taste=e.code==='ArrowLeft'||e.code==='KeyA'?'light':'spicy';
      if(panel.contains(document.activeElement)) document.activeElement.blur();
      seasoning(); remember(); play('tap');
    }

    function draw(dt) {
      ctx.drawImage(back,0,0);
      for(let i=0;i<14;i++) r(84+(i*97)%182+sin(t*1.2+i)*2,55+i%10,3,1,i%2?'#6fe6d6':'#ffb952');
      if(guest.judge)TideMarketArt.judge(ctx,247,76,t,1.17);else art.person(ctx,guest.id,247,76,-1,t,step===5&&elapsed>.72?'eat':'idle',1.45);
      lamp(85,31);lamp(272,31);
      ctx.drawImage(front,0,0);
      const toss = step===3 ? sin(PI*clamp(elapsed/.76)) : 0;
      const fire = step===2||step===3||step===1&&elapsed>.25;
      const cooking = step>=2 && (step!==5||elapsed<.58);
      const py=84-6*toss-(step===2&&pan.path?.pan?pan.path.lift*(steady?2:7):0);
      wok(179+sin(t*35)*toss,py,t,fire,cooking&&toss<.14,fish,dish);
      if(step===0||step===1) {
        const cut=clamp((t-chopTime)/.25),fall=clamp((t-chopTime)/.12);
        const n=clamp((elapsed-.22)/.65);
        if(chops<3) {
          ctx.save();
          const left=31+chops*19; ctx.beginPath(); ctx.rect(left,68,109-left,42); ctx.clip();
          if(Number.isInteger(guest.fresh))TideDeepArt.fish(ctx,guest.fresh,70,93,1,t,1.08);else art.fish(ctx,fish,67,95,1,t,2);
          ctx.restore();
        }
        for(let i=0;i<chops;i++) {
          const p=step===0?0:clamp(n*1.3-i*.15);
          if(p<1) bit(40+i*19+p*(123-i*3),98-15*p-47*sin(PI*p),fish);
        }
        const gesture=stroke.path,sliding=step===0&&gesture?.aligned,progress=sliding?gesture.progress:0;
        if(step===0||cut<1){
          const kx=window.TideSlicing.line(max(0,chops-1))+7+(chops>0?19*cut:0);
          knife(kx,79+(sliding?20*progress:18*sin(cut*PI))+(steady?0:sin(t*3)*2));
        }
        if(step===1&&dish===4)ginger(elapsed,steady);
        if(step===0&&fall===1) {
          const x=window.TideSlicing.line(chops), y=49+(steady?0:sin(t*5)*2);
          const ready=gesture&&gesture.aligned,off=gesture&&!gesture.aligned&&gesture.max>5;
          const color=off?red:ready?'#6bffda':gold;
          for(let k=0;k<6;k++){
            const j=80+k*5;
            r(x-1,j,4,4,ink);r(x,j,2,3,ready&&progress>k/6?'#61e9b5':white)
          }
          if(ready){r(x-1,80,4,30*progress,'#237b77');r(x,80,2,30*progress,'#8bffe5')}
          r(x-7,y,15,3,ink);r(x-6,y+1,13,2,color);
          for(let i=0;i<5;i++){r(x-5+i,y+3+i,11-i*2,2,ink);r(x-4+i,y+3+i,9-i*2,1,color)}
          r(x-2,111,6,2,ink);r(x-1,111,4,1,color);
        }
      } else {
        knife(71,103);
      }
      if(toss>.14) for(let j=-1;j<=1;j++) bit(179+j*(15+7*toss),py-3-(j===0?46:32)*toss,fish);
      if(cooking) {
        for(let j=0;j<7;j++) {
          const p=(t*.85+j/7)%1;
          ctx.globalAlpha=.6*(1-p);
          const x=153+(j*11)%54+sin(p*8+j)*3,y=77-p*30;
          r(x,y,3,4,white); r(x+1,y-3,3,4,white);r(x-1,y-5,3,3,white);
        }
        ctx.globalAlpha=1;
      }
      // 罐子落在锅口以内才出料。拖回或离开锅口仍保留调味选择。
      const seasoningDrag=step===4&&pan.path?.max>5?pan.path:null;
      if(seasoningDrag||step===2&&pan.path?.pan){
        const ok=seasoningDrag?seasoningDrag.ready:pan.path.ready;
        const color=ok?'#90ffe8':'#ffe388';
        const y=round(py);
        for(const sign of [-1,1]){
          const x=179+sign*44;
          r(x-2,y-10,5,21,ink);r(x-1,y-9,3,19,color);
          r(sign<0?x:x-8,y-10,10,3,ink);r(sign<0?x:x-7,y-9,9,2,color);
          r(sign<0?x:x-8,y+9,10,3,ink);r(sign<0?x:x-7,y+9,9,2,color)
        }
      }
      for(let j=0;j<2;j++) {
        const spicy=j===1, flavor=spicy?'spicy':'light', selected=taste===flavor;
        let x=277+j*25, y=101;
        const moving=seasoningDrag?.taste===flavor;
        if(step===4&&selected&&!pan.path) {
          y-=5+(steady?0:sin(t*5)*2);
          star(x,y-29,3,white);
        }
        if(moving){
          x=max(9,min(343,seasoningDrag.u));y=max(27,min(124,seasoningDrag.v-4));
          if(seasoningDrag.ready)star(x,y-29,3,'#9dfdd4')
        }
        if(step===5&&selected){
          if(pour){
            const reach=clamp(elapsed/.26),back=clamp((elapsed-.4)/.32);
            x=(1-back)*(pour.x+(183-pour.x)*reach)+x*back;
            y=(1-back)*(pour.y-4+(47-pour.y)*reach)+y*back;
          }else{
            const p=sin(PI*clamp(elapsed/.72));
            x-=p*(81+j*25); y-=p*57;
          }
          if(elapsed>.2&&elapsed<.58)for(let i=0;i<12;i++)r(x-11+(i*17)%17,44+(elapsed*87+i*3)%36,2,2,spicy?red:white);
        }
        jar(x,y,spicy?'#dc392b':'#48b2bf',spicy?'#ff9b42':'#ccfffe',19);
        if(spicy) chili(x-1,y-14);
        else { r(x-2,y-13,6,7,white); r(x-1,y-9,3,2,'#75bbe2'); }
      }
      for(let j=parts.length-1;j>=0;j--){
        const p=parts[j]; p.ttl-=dt; p.vy+=dt*155; p.x+=dt*p.vx; p.y+=dt*p.vy;
        if(p.ttl<=0) parts.splice(j,1);
        else r(p.x,p.y,p.size,p.size,p.col);
      }
      if(!steady&&step===3&&quality===3)window.TidePaint?.frame(ctx,'cook',177,71,elapsed/.49,101,.86);
      if(step===5&&elapsed>.55) {
        const p=clamp((elapsed-.55)/.33);
        r(0,0,352,128,'rgba(14,14,34,.42)');
        const y=82-22*p-7*sin(PI*p);
        for(let i=0;i<11;i++){
          const a=i*PI*2/11+t*.47, radius=37+5*sin(t*3+i);
          star(179+cos(a)*radius*1.35,y+sin(a)*radius,round(2+sin(t*6+i)*1.6),i%2?gold:white);
        }
        oval(179,103,33,4,'#281d31');
        art.icon(ctx,'dish'+dish,179,round(y),3+p);
        if(elapsed>.78){
          if(guest.judge)TideMarketArt.judge(ctx,247,76,t,1.17);else art.person(ctx,guest.id,247,76,-1,t,'eat',1.45);
          const lift=steady?0:round(2*sin(t*6));
          if(guest.fav===taste)art.icon(ctx,'heart',263,20+lift,1.28);
          else if(guest.fav==='spicy'){jar(263,33+lift,red,'#ff9b42',14);chili(261,21+lift)}
          else{r(263,17+lift,3,6,'#d5fffe');r(261,21+lift,7,5,'#76dbff');r(263,26+lift,3,2,'#1670c6')}
        }
      }
    }
    function frame(now) {
      if(ended) return;
      if(paused){prior=now;raf=requestAnimationFrame(frame);return}
      const dt=min(.075,max(0,(now-prior)*.001));
      prior=now; t+=dt; elapsed+=dt;
      if(patience&&step!==5&&waited<patience){
        waited=Math.min(patience,waited+dt);
        showTime();
        if(waited===patience||waited*1000-lastClock>=5000)remember()
      }
      if(step===0&&chops>0&&t-chopTime>.17){const cut=actions.querySelector('button');if(cut.disabled)cut.disabled=false}
      if(step===1&&dish===4&&elapsed>=.48&&elapsed-dt<.48)play('tap');
      if(step===1&&elapsed>=.9){ play('cook'); show(2); }
      if(step===2){
        if(dt>0||!canSave||!practice)phase=stove.beat(elapsed,dish,relaxed);
        showHeat();
      }
      if(step===3&&elapsed>=.85){
        if(!drillHeat)show(4);
        else if(rounds.length<3)show(2);
        else{stop();onDone(window.TideStovetop.report(rounds));return}
      }
      if(step===5&&elapsed>=1.55){
        stop();
        onDone({quality,taste,waited:patience?waited:null});
        return;
      }
      draw(dt);
      raf=requestAnimationFrame(frame);
    }
    panel.addEventListener('click',click);
    window.addEventListener('keydown',keydown,true);
    window.addEventListener('blur',onBlur);
    window.addEventListener('resize',onLayout);
    root.addEventListener('tide-turn',onBlur);
    document.addEventListener('visibilitychange',onHidden);
    window.addEventListener('pagehide',onBlur);
    if(canSave&&practice){
      const last=stove.resumePractice(practice,relaxed,dish);
      ({chops,quality,taste,phase}=last);
      show(last.step);elapsed=last.elapsed;
      if(step===0)cuts();
      if(step===2)showHeat();
      if(step!==5){
        draw(0);
        cover.querySelector('b').textContent=(orderName||'接着偷师')+' · '+stove.practiceName(practice);
        cover.querySelector('span').textContent=step===0?(orderName?'还差 '+(3-chops)+' 刀。取消这锅不扣鱼。':'练习的鱼由老摊主出，接着划刀。'):
         step===2?'火候已停住，继续后指针才会动。':'刚才火候 '+quality+' 星 · 已选'+(taste==='light'?'清淡':'香辣')+'，还可以改。';
        pause(true)
      }
    }else show(drillHeat?2:0);
    frame(prior);
    return {destroy(){stop(); panel.remove();}};
  };
})();
