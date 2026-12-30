/* 同时服务源码页和单文件版。原 PNG 只读，按场景首次使用时解码。 */
window.TidePaint=(()=>{
 'use strict';
 const files={
  first:'素材/封面/cover-01-一把旧钥匙.png',second:'素材/封面/cover-02-先修灶还是先修屋顶.png',
  third:'素材/封面/cover-03-捎句话.png',fourth:'素材/封面/cover-04-海王丢了王冠.png',
  fifth:'素材/封面/cover-05-一条鱼两碗面.png',storm:'素材/场景/04-锈潮号决战海域.png',
  banquet:'素材/场景/05-码头长桌宴.png',counter:'素材/场景/06-柜台内视角两碗面.png',
  friends:'素材/立绘/海王与海龟邮差.png',keeper:'素材/立绘/守灯人与橘猫阿葱.png',
  boss:'素材/封面/cover-boss-锈潮号终战.png',market:'素材/场景/02-潮汐夜市街景.png',
  kitchen:'素材/场景/01-老屋漏雨夜.png',wreck:'素材/场景/03-海底旧街与沉船.png',
  hero:'素材/立绘/主角-橘红头巾.png',chef:'素材/立绘/老摊主.png',family:'素材/立绘/船工父子.png',owner:'素材/立绘/清运老板-钱万顺.png',
  weapons:'素材/UI/icons-weapons.png',items:'素材/UI/icons-items-dishes.png',
  sonic:'素材/特效/vfx-shockwave-sonic.png',tidal:'素材/特效/vfx-shockwave-tidal.png',hit:'素材/特效/vfx-sparks-hit.png',
  cook:'素材/特效/vfx-sparks-cook.png',small:'素材/特效/vfx-particles-pack.png',sludge:'素材/特效/vfx-sludge-splash.png'
 };
 const chapters=['first','second','third','fourth','boss','fifth'];
 const cache={};
 function image(id){
  if(!cache[id]){
   const img=new Image();img.src=files[id];cache[id]=img
  }
  return cache[id]
 }
 function paint(id,canvas,rect){
  const src=image(id);
  function go(){
   const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
   c.save();c.clearRect(0,0,w,h);c.imageSmoothingEnabled=w>72;
   if(rect)c.drawImage(src,...rect,0,0,w,h);
   else c.drawImage(src,0,0,w,h);
   c.restore()
  }
  if(src.naturalWidth)go();else src.addEventListener('load',go,{once:true})
 }
 const faces={king:['friends',9,245,243],turtle:['friends',270,256,239],aunt:['keeper',20,244,245],cat:['keeper',273,264,232],
  hero:['hero',76,0,355],chef:['chef',83,0,355],owner:['owner',41,0,400],sailor:['family',43,62,223],father:['family',246,44,238]};
 // 两张组合人物原稿的上半幅是透明留白。只裁展示区域，不改变源文件。
 function printRect(id){
  return id==='friends'||id==='keeper'?[0,242,512,270]:null
 }
 function face(canvas,id){
  const rect=faces[id];if(!rect)return false;
  const [name,x,y,w]=rect;canvas.width=canvas.height=160;
  paint(name,canvas,[x,y,w,w]);return true
 }
 function frame(c,id,x,y,progress,size,alpha=1){
  if(progress<0||progress>=1||alpha<=0)return;
  const src=image(id);if(!src.naturalWidth)return;
  const w=src.naturalHeight,k=Math.floor(progress*src.naturalWidth/w);
  c.save();c.globalAlpha*=alpha;
  if(id!=='sludge')c.globalCompositeOperation='lighter';
  c.drawImage(src,k*w,0,w,w,Math.round(x-size/2),Math.round(y-size/2),Math.round(size),Math.round(size));c.restore()
 }
 function particle(c,col,row,x,y,w,alpha){
  const src=image('small');if(!src.naturalWidth)return;
  c.save();c.globalAlpha*=alpha;c.drawImage(src,col*32,row*32,32,32,Math.round(x-w/2),Math.round(y-w/2),w,w);c.restore()
 }
 // 补图用于没有碰撞判定的对白远景或尾声。只加警示灯、浪沫、灯影和热气。
 function detail(c,view,id,time,still){
  const {r,light,steam}=view;
  const t=still?1.34:time,{sin,cos,round,PI}=Math;
  const flare=(x,y,radius)=>{
   const pulse=.7+.18*sin(t*2.5+x*.31)+.12*sin(t*3.66+y*.47);
   light(x,y,radius*pulse,'#fff5975f')
  };
  const shine=(x,y,w,h,n,tone)=>{
   for(let i=0;i<n;i++){
    const k=i*2.375,op=sin(t*2.16+k*7.4);
    if(op<.08)continue;
    c.globalAlpha=op*.87;
    r(x+w*(.5+.42*cos(k)) + 4*cos(t*1.15+k),y+(i*77.5)%h,round(2+op*6),1,tone)
   }
   c.globalAlpha=1
  };
  c.save();
  if(id==='storm'){
   for(const [x,y] of [[407,96],[446,21],[426,37],[460,48],[441,80],[492,88],[531,114],[448,182],[334,120],[425,162]]){
    const pulse=Math.max(0,sin(t*3.2-x*.032));
    light(x,y,7+13*pulse,'#ff373395');
    r(x-.5,y-.5,2,2,pulse>.62?'#fff1d8':'#ff705d')
   }
   for(let i=0;i<85;i++){
    const step=(t*(.64+(i%5)*.056)+i*.081)%1;
    const x=(i*317.1+98-95*step)%656,y=-10+365*step;
    for(let j=0;j<3;j++)r(x-j,y+3*j,1,3,'#96c3dc47')
   }
   for(const [x,y] of [[299,265],[455,298],[497,309]]){
    for(let i=0;i<11;i++){
     const u=(t*(1.09+.07*(i%4))+i/11)%1;
     const sign=i%2?-1:1;
     r(x+sign*(6+u*(9+i%5)),y+2+i%4-9*sin(u*PI),2,1,'#e9e8d883')
    }
   }
   shine(83,232,103,71,24,'#dad6f8')
  }else if(id==='banquet'){
   for(const [x,y] of [[63,86],[136,88],[220,74],[289,80],[364,76],[392,65],[439,64],[471,73],[512,86],[559,91],[615,90]])flare(x,y,32);
   for(const [x,y] of [[477,214],[378,195],[339,188],[416,210]])steam(x,y,t+x,3);
   shine(429,125,74,44,30,'#fff5ad');shine(25,257,66,63,18,'#b7ffff');
   for(let j=0;j<17;j++){
    const u=(t*.79+j/17)%1;
    r(564+22*cos(j*6.7+u*.4),166-14*sin(u*PI)+j%3,1,1,'#e0ffffb7')
   }
  }else if(id==='counter'){
   for(const [x,y] of [[100,71],[167,61],[358,73],[513,98]])flare(x,y,41);
   light(368,129,18+4*cos(3.6*t),'#fff7b98f');
   for(let j=0;j<75;j++){
    const x=(j*95.37)%436+95,y=98+(t*(92+j%3*17)+j*39)%142;
    if(x>172&&x<305||x>457&&y>196)continue;
    r(x,y,1,4,'#d7efff68');r(x-1,y+4,1,4,'#b8e2ff4f')
   }
   for(const [x,y] of [[286,282],[394,273],[565,232],[581,236]])steam(x,y,t*.91+x,3);
   shine(86,167,69,53,22,'#ffcba1');shine(328,165,65,45,17,'#f9e9ad')
  }
  c.restore()
 }
 function scene(c,view,id,t,still){
  const pic=image(id);if(!pic.naturalWidth)return false;
  const {r,light}=view;
  c.drawImage(pic,0,0,640,360);
  if(id==='storm'||id==='banquet'||id==='counter')detail(c,view,id,t,still);
  else if(id==='kitchen'){
   const clock=still ? .15 : t;
   for(let j=0;j<86;j++){
    const u=(j*37)%650,w=89+(j*59)%165;
    if(u>8&&u<392)continue;
    const y=(clock*w+21*j)%354;
    r(u,y,1,6,'#86ddff76');r(u-1,y+6,1,5,'#86ddff66')
   }
   const drop=clock%1;
   r(125,25+drop*112,2,5,'#bbecff');
   if(drop>.79){
    const rw=Math.round((drop-.79)*48);
    r(125-rw,137,rw*2+2,1,'#d6f7ff88');
    particle(c,4+Math.floor((drop-.79)*18),0,125,137,22,1);
   }
   light(99,285,48+Math.sin(5*clock)*4,'#ff8c244f');
   light(99,285,24+Math.sin(7*clock)*2,'#ffcf6488');
   light(231,319,30+Math.sin(3*clock)*3,'#ffe28d7a');
   light(495,126,38+Math.cos(2.4*clock)*3,'#ffba5242');
   view.steam?.(99,246,clock*.8,3)
  }else if(id==='wreck'){
   light(505,281,48,'#ffe57966');
   if(!still)for(let i=0;i<24;i++)particle(c,i%4,0,38+((i*93)%556)+6*Math.sin(.8*t+i),331-(i*53+t*(9+i%8))%316,7+i%10,.46)
  }
  return true
 }
 return {image,paint,face,frame,particle,scene,chapters,printRect}
})();
