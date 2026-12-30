/* 深潜渔场、图鉴与鲜箱共用同一批像素鱼。先绘制运动帧，再依轮廓生成未发现的剪影。 */
((root)=>{
'use strict';
const {PI,sin,cos,abs,round,max,min,sqrt}=Math,TAU=PI*2;
const palettes=[
 ['#bef7ff','#5394d1','#fff2a0'],['#d7fff7','#357cb1','#51f6d0'],['#2fd6ba','#155f85','#ffdb66'],['#f5b774','#984249','#ffe09d'],
 ['#ff946b','#c74f65','#ffef9d'],['#80f59d','#0c927f','#ffda63'],['#ff8a32','#ce323b','#fff7e2'],['#51a19f','#30506f','#f9ec6a'],
 ['#8eeaff','#165da2','#003961'],['#fff7dd','#94b7c7','#edbca5'],['#ffef4b','#f08a31','#ffeec5'],['#ba7def','#532e96','#ffe28d'],
 ['#ffd282','#cd5637','#673655'],['#bee7ff','#3b73a2','#123b78'],['#a2eaff','#3875d8','#fff7cf'],['#ffbf39','#b85322','#fff89b'],
 ['#fd7253','#b12250','#ffcf9f'],['#4080c9','#232d82','#abcfff'],['#cb9aff','#682474','#fcf1ff'],['#8ad1b9','#2a4667','#ffbe59'],
 ['#fce487','#e07843','#df394b'],['#409bd5','#233587','#ffef5c'],['#c1ffed','#2784af','#fff166'],['#5dfacc','#335eab','#fff0aa'],
 ['#a574d5','#4d337f','#85fffb'],['#fe773a','#a82946','#ffda82'],['#7479b1','#332269','#ffec6b'],['#43c0b5','#32688a','#d4febc'],
 ['#fbc047','#d46723','#fff1b6'],['#e999ff','#5544d2','#63fff6'],['#438ee3','#40278f','#ffdf60'],['#ffda50','#da5a21','#fff9ae']
];
const frames=new Map(),ink='#101e39',cream='#fffadf';
function sprite(id,phase,shadow){
 const key=id*16+phase*2+Number(shadow);
 if(frames.has(key))return frames.get(key);
 const canvas=document.createElement('canvas');canvas.width=80;canvas.height=48;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const [base,dark,trim]=palettes[id],wave=sin(phase*TAU/8),bob=round(wave*2);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(40+round(x),24+round(y),w,h)};
 const oval=(x,y,w,h,color)=>{
  for(let k=-h;k<=h;k++){const a=round(sqrt(max(0,1-(k/(h+.35))**2))*w);r(x-a,y+k,2*a+1,1,color)}
 };
 const line=(x,y,X,Y,col,z=1)=>{
  const n=max(1,round(max(abs(X-x),abs(Y-y))));
  for(let i=0;i<=n;i++)r(x+(X-x)*i/n,y+(Y-y)*i/n,z,z,col)
 };
 const eye=(x,y,size=1)=>{
  oval(x,y,size+1,size+1,ink);r(x-size,y-size,2*size,2*size,cream);r(x,y,2,2,ink);r(x-1,y-1,1,1,'white')
 };
 const fin=(x,y,w,h,col)=>{
  for(let i=0;i<abs(w);i++){
   const height=round(abs(h)*(1-i/abs(w)));
   r(x+Math.sign(w)*i,y-(h>0?height:0),1,height+1,i%4===3?dark:col)
  }
 };
 if(id===0||id===4){
  root.Art.fish(c,id===0?0:1,40,24,1,phase*.125,1.08)
 }else if(id===2||id===25){
  for(const d of [-1,1]){
   for(let j=0;j<3;j++){
    const y=j*3-3;
    line(d*5,y,d*(11+j),y+3,ink,3);line(d*6,y,d*(11+j),y+3,dark,2);
    line(d*(11+j),y+3,d*(14+j),y+8+d*bob,base,2)
   }
   const h=-8+d*bob;
   line(d*6,0,d*13,h,ink,4);line(d*6,0,d*13,h,base,3);
   oval(d*14,h,5,4,dark);oval(d*14,h-1,4,3,base);fin(d*16,h-3,-d*3,4,trim);fin(d*11,h-2,d*2,3,trim)
  }
  oval(0,1,10,7,dark);oval(0,-1,10,5,base);r(-5,-3,11,1,trim);r(-2,3,5,1,ink);
  eye(-5,-6);eye(5,-6);
  if(id===25)for(let j=-2;j<=2;j++)fin(j*4,-5,3,4,base)
 }else if([7,14,24,28].includes(id)){
  const len=id===28?52:39;
  for(let i=len;i>=0;i--){
   const x=round(len/2-i),y=round(4*sin((i/len*1.3+phase/8)*TAU)*i/len);
   const h=max(1,round((1-i/len)*4));
   r(x,y-h-1,2,2*h+3,ink);r(x,y-h,2,h*2+1,dark);r(x,y-h,2,h+1,base);
   r(x,y-1,2,1,trim);
   // SR 银带鱼/金尾鳗与 SSR 鎏金皇带鱼：背脊鳞光与流动王冠流苏
   if(id===14&&i%5===phase%5)r(x,y-h,2,1,cream);
   if(id===7&&i>len-12)r(x,y-h,2,2,trim);
   if(id===28){
    r(x,y-h-3,2,3,i%3===0?'#ff5944':trim);
    if(i%4===(phase%4))r(x,y-h-1,2,1,cream);
   }
   if(i===len)fin(x,y,-5,4+abs(bob),trim)
  }
  const x=round(len/2);
  oval(x-2,0,7,5,ink);oval(x-2,0,6,4,base);r(x-1,2,6,1,dark);eye(x,-1);fin(x-7,1,-5,-5,trim);
  if(id===24){r(x+1,1,1,3,cream);r(x+3,1,1,2,cream)}
  if(id===28){
   for(let j=0;j<4;j++)line(x-4,-4,x-14-j*3,-10-j+bob,j%2?'#ff5d42':'#ffe880');
   r(x-3,-6,3,2,cream);
  }
 }else if([11,18,22].includes(id)){
  const h=id===11?7:6;
  for(let j=-3;j<=3;j++){
   for(let i=0;i<14;i++){
    const y=j*1.5+sin(i*.46+phase*PI/4+j*.5)*i*.24;
    r(-i-3,y,2,2,j%2?base:dark)
   }
  }
  if(id!==11){fin(7,-3,-6,7+bob,dark);fin(7,3,-6,-7+bob,dark)}
  oval(4,0,(id===11?7:11)+1,h+1,ink);oval(4,0,id===11?7:11,h,dark);oval(4,-1,id===11?7:11,h-1,base);
  for(let j=0;j<4;j++)r(4+2*j,j%2?1:-4,2,1,trim);
  // SR 玻璃灯笼鱿：半透明体腔内发光灯核与玻璃高光弧
  if(id===22){
   oval(10,-1,4,3,trim);oval(10,-1,2,2,phase%4<2?cream:'#fff4a8');
   r(2,-5,9,1,cream);r(4,-4,5,1,'#dfffff');
  }
  eye(0,-1,2);
 }else if(id===29){
  // SSR 霓虹海马：暗描边卷尾、荧光青紫脉动背鳍节点与精致冠羽
  for(let j=0;j<28;j++){
   const ang=j*.305,radius=1+j*.21;
   r(1+radius*cos(ang)-1,10+radius*sin(ang)-1,5,5,ink);
  }
  for(let j=0;j<28;j++){
   const ang=j*.305,radius=1+j*.21;
   r(1+radius*cos(ang),10+radius*sin(ang),3,3,j%5===0?trim:j%3?base:dark)
  }
  oval(-2,0,6,8,ink);oval(-2,0,5,7,dark);oval(-1,0,4,6,base);fin(-7,2,-5,-5+bob,trim);
  for(let j=0;j<4;j++){
   r(-3,2*j-4,5,1,trim);
   if((j+phase)%2===0)r(-2,2*j-4,2,1,cream);
  }
  oval(-3,-8,5,7,ink);oval(-3,-8,4,6,dark);oval(1,-10,7,6,ink);oval(1,-10,6,5,base);
  r(5,-11,8,6,ink);r(5,-10,7,4,dark);r(4,-10,7,2,base);r(6,-10,4,1,cream);
  eye(3,-11);
  for(let j=0;j<4;j++)fin(j*3-5,-14,2,4+j%2,j%2?trim:cream)
 }else if(id===30){
  // SSR 潮汐幻影鳐：干净暗边轮廓、双翼星潮流光纹与星点尾鞭
  for(let j=0;j<28;j++){
   const ty=2*sin(phase*.76+j*.22);
   r(-7-j,ty-1,2,4,ink);r(-7-j,ty,2,2,j%4?trim:j%8===0?cream:base);
  }
  for(let d of [-1,1])for(let j=0;j<17;j++){
   const w=round(13*(1-j/17)),x=round(-j*(.3+wave*.23));
   r(x-w-1,j*d,2*w+3,1,ink);r(x-w,j*d,2*w+1,1,dark);r(x-w+1,j*d,2*w,1,base);
   r(x+w-1,j*d,2,1,trim);
   if(j%3===0)r(x-3,j*d,3,1,trim);
   if(j%5===(phase%5))r(x+2,j*d,2,1,cream);
  }
  oval(5,0,9,5,ink);oval(5,0,8,4,base);r(2,-1,8,2,trim);r(4,-1,4,1,cream);eye(7,3);eye(7,-3)
 }else{
  const fat=[6,10,12,15,19,23,26].includes(id),long=[1,8,13,17,21].includes(id);
  const w=fat?11:long?15:13,h=fat?8:long?4:6;
  const tail=-w-7;
  for(let z=-6;z<=6;z++){
   r(tail+4-min(abs(z),5),z+bob-1,6+min(3,6-abs(z)),3,ink);
  }
  for(let z=-6;z<=6;z++)r(tail+5-min(abs(z),5),z+bob,4+min(3,6-abs(z)),1,abs(z)>4?trim:dark);
  fin(0,-h+1,-w+3,id===17?11:4+abs(bob),dark);
  fin(0,h-1,-7,-3,dark);
  oval(0,0,w+1,h+1,ink);oval(0,0,w,h,dark);oval(0,-1,w,h-1,base);
  if(id===9||id===27){fin(-w+1,0,-6,5,base);fin(-w+1,0,-6,-5,base)}
  r(-w+4,h-3,w*2-7,2,id===26?dark:cream);
  if(id===6||id===10||id===20||id===31){
   for(const x of [-6,2])for(let j=-h+2;j<=h-2;j++){
    if(id===6)r(x-1+sin(j*.3)*1.5,j,5,1,ink);
    r(x+sin(j*.3)*1.5,j,3,1,trim);
   }
  }else if(id===8||id===13||id===21||id===5){
   r(-w+1,0,w*2-6,1,trim);
   if(id===13||id===21)r(-w+3,-2,w*2-10,1,cream);
   for(let x=-w+4;x<4;x+=4)line(x,-h+1,x+2,-1,dark)
  }else{
   for(let j=0;j<11;j++)r((j*7)%14-10,(j*5)%7-4,1+j%2,1,j%3?trim:dark)
  }
  fin(-3,0,-7,-4-bob,trim);
  if(id===19)for(let j=-2;j<=2;j++)for(const d of [-1,1])fin(j*4,d*(h-1),3,-d*4,trim);
  if(id===26){
   // SR 鬼面鮟鱇鱼：提亮诱饵灯珠与尖牙轮廓
   line(4,-5,9,-15,ink,2);line(4,-5,9,-15,trim);line(9,-15,15,-13,trim);
   oval(15,-12+bob,4,4,ink);oval(15,-12+bob,3,3,trim);r(14,-13+bob,2,2,cream);
   for(let f=0;f<3;f++)r(w-5+f*2,2,1,2,cream);
  }
  if(id===27){
   // SR 龙纹腔棘鱼：古老鳞甲菱纹高光
   for(let sx=-8;sx<=2;sx+=5){r(sx,-2,3,1,trim);r(sx+1,-1,2,1,cream);r(sx,1,3,1,trim)}
  }
  if(id===15){
   // SSR 皇冠金鲷：三叉金冠 + 红宝微闪 + 菱形金鳞高光
   for(let j=-1;j<=1;j++)fin(j*5,-h+1,4,6-abs(j),trim);
   r(1,-h-5,9,5,ink);r(2,-h-4,7,3,'#ffbe3b');r(2,-h-5,2,2,cream);r(5,-h-6,2,3,cream);r(7,-h-5,2,2,cream);
   r(5,-h-3,2,2,phase%4<2?'#ff5247':cream);
   for(let sx=-6;sx<=2;sx+=4)r(sx,-2+(sx%2),2,2,cream);
  }
  if(id===23){
   // SSR 星潮荧光斑：星辰荧光斑点随相位明灭 + 荧光背鳍尖
   for(const [sx,sy] of [[-7,-2],[-2,-4],[3,-1],[-4,2],[1,3]]){
    const lit=(sx+sy+phase)%3===0;
    r(sx-1,sy,3,1,trim);r(sx,sy-1,1,3,trim);if(lit)r(sx,sy,1,1,cream);
   }
   for(let j=-1;j<=1;j++)fin(j*4,-h+1,3,5-abs(j),cream);
  }
  if(id===31){
   // SSR 沧海龙王鱼：龙王冠鳍 + 飘逸龙须 + 双尾金流苏 + 鳞甲高光
   for(let j=-1;j<=1;j++)fin(j*5,-h+1,5,7-abs(j),trim);
   r(-2,-h-5,3,3,cream);r(3,-h-6,3,4,'#ff6642');r(4,-h-5,1,2,cream);
   line(w-1,1,w+7,3+bob,trim);line(w-1,0,w+6,-2-bob,cream);
   line(tail,bob-4,tail-7,bob-7,trim);line(tail,bob+4,tail-7,bob+7,trim);
   for(let sx=-7;sx<=3;sx+=5)r(sx,-2,2,2,cream);
  }
  if(id===17)line(13,0,30,0,cream,1);
  eye(w-4,-2,[3,19,26,31].includes(id)?2:1);
  r(w-2,1,3,1,ink);if(id===26)r(w-4,2,5,1,cream)
 }
 if(shadow){c.globalCompositeOperation='source-in';c.fillStyle='#102f44';c.fillRect(0,0,80,48)}
 frames.set(key,canvas);return canvas
}
function fish(c,id,x,y,d,t,scale=1,shadow=false){
 const frame=sprite(id,Math.floor(t*7)%8,shadow);
 c.save();c.translate(round(x),round(y));c.scale(d<0?-scale:scale,scale);
 c.imageSmoothingEnabled=false;c.drawImage(frame,-40,-24);c.restore()
}
const tones=[['#3ad9cb','#11527d'],['#16aeb5','#103364'],['#117fa5','#171349'],['#213c75','#0e103b']];
function water(c,k,bg,t,period){
 const gradient=c.createLinearGradient(0,0,0,360);
 gradient.addColorStop(0,tones[k][0]);gradient.addColorStop(1,tones[k][1]);c.fillStyle=gradient;c.fillRect(0,0,640,360);
 if(bg?.naturalWidth){
  c.globalAlpha=k===3?.57:.71;
  c.drawImage(bg,0,-[10,312,607,751][k],640,1120);c.globalAlpha=1
 }
 c.fillStyle=period==='night'?'#130f465e':period==='dusk'?'#4e284632':'#06285415';c.fillRect(0,0,640,360);
 for(let i=0;i<9;i++){
  const x=10+i*94+12*sin(t*.39+i*2),y=0;
  c.fillStyle=k>1?'#86d3ff0b':'#d5faff15';c.beginPath();c.moveTo(x,y);c.lineTo(x+12+15*sin(i),0);c.lineTo(x-49,317);c.lineTo(x-106,317);c.fill()
 }
 for(let i=0;i<91;i++){
  c.fillStyle=i%4===0?'#b4fcff83':'#eeffe950';
  const x=round((i*79.21+9*sin(i+t))%640),y=round(343-(i*37+t*(3+i%6))%348);
  c.fillRect(x,y,i%3===0?2:1,1);
  if(i%11===0){c.fillRect(x-1,y-2,1,2);c.fillRect(x+2,y-2,1,2);c.fillRect(x,y-3,2,1)}
 }
 for(let j=0;j<14;j++){
  const x=round(640-((t*8+14*j+18*cos(j))%722)),y=round(63+9*sin(j*2)+13*cos(t*.4+j*.5));
  c.fillStyle='#091f4057';c.fillRect(x,y,6,2);c.fillRect(x+6,y-1,2,4)
 }
}
function glow(c,x,y,w,col){
 const grad=c.createRadialGradient(x,y,0,x,y,w);
 grad.addColorStop(0,col);grad.addColorStop(1,'rgba(71,223,245,0)');
 c.fillStyle=grad;c.fillRect(x-w,y-w,w*2,w*2)
}
function card(c,id,shadow,t=0){
 const k=Math.floor(id/8),w=c.canvas.width,h=c.canvas.height;
 c.clearRect(0,0,w,h);
 const scale=min(w/(id===28||id===30?70:52),h/(id===29||id===30?43:34));
 const rank=root.TideDeepCatch?.rank?.(id)||0;
 c.save();
 if(!shadow){
  glow(c,w*.5,h*.5,h*(rank===3?.68:.55),rank===3?'#ffcf5c78':rank===2?'#b98aff62':['#94eaf845','#75ffe945','#ffc64b51','#ffab4753'][k]);
  if(rank===3)glow(c,w*.5,h*.5,h*.36,'#fff8c454');
 }
 fish(c,id,w*.5,h*.53,1,t,scale,shadow);
 if(!shadow&&rank>=2){
  const sp=(x,y,sz,col)=>{c.fillStyle=col;c.fillRect(round(x-sz),round(y),sz*2+1,1);c.fillRect(round(x),round(y-sz),1,sz*2+1)};
  sp(w*.78,h*.26,rank===3?3:2,rank===3?'#fff4a3':'#e8c6ff');
  if(rank===3)sp(w*.22,h*.74,2,'#9efeff');
 }
 c.restore()
}
function draw(c,run,bg,period,targets){
 const s=run.s,k=s.layer,p=s.p,target=s.target,t=s.steady?.48:s.t;
 c.save();c.imageSmoothingEnabled=false;water(c,k,bg,t,s.mirror&&k>0?'day':period);
 if(s.mirror&&(k>1||period==='night'))glow(c,p.x,p.y,230,'#adffe529');
 const ready=run.ready(),mark=ready?'#c0ff83':'#ffd669';
 if(s.point){
  c.strokeStyle='#ddffec9f';c.beginPath();c.arc(s.point.x,s.point.y,9,0,TAU);c.stroke()
 }
 if(target){
  c.save();c.strokeStyle=ready?'#a7ffbfa8':'#ffdc855a';c.lineWidth=1.25;c.setLineDash([3,6]);
  c.lineDashOffset=-t*13;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(target.x,target.y);c.stroke();
  c.restore()
 }
 for(const f of s.fish){
  if(f.caught)continue;
  const r=TideDeepCatch.rank(f.id),x=round(f.x),y=round(f.y);
  if(f===target||r>=2){
   glow(c,x,y,f===target?40:r===3?34:27,f===target?'#fef4a382':r===3?'#ffbf4f88':'#a975ff72');
   if(r===3)glow(c,x,y,18,'#fff8c448');
  }
  fish(c,f.id,x,y,f.dir,t+f.phase,1.04+r*.093);
  if(r>1){
   c.fillStyle=r===3?'#ffe478':'#e5bcff';
   const h=round(2.6+1.2*sin(t*5+f.slot));
   c.fillRect(x+19,y-7,1,h*2+1);c.fillRect(x+19-h,y-7+h,h*2+1,1);
   if(r===3){
    const ox=round(cos(t*2.4+f.slot)*22),oy=round(sin(t*2.4+f.slot)*12);
    c.fillStyle='#a8fff8';
    c.fillRect(x+ox-2,y+oy,5,1);c.fillRect(x+ox,y+oy-2,1,5);
   }
  }
 }
 const px=round(p.x),py=round(p.y+sin(t*3)*1.7);
 if(target&&s.aim)glow(c,target.x,target.y,44,'#fff19573');
 if(s.puffer){
  const ax=s.puffer.x,ay=s.puffer.y+sin(t*3)*4;
  glow(c,ax,ay,19,'#88ffe954');fish(c,19,ax,ay,s.puffer.dir,t,.72);
  root.Art.icon(c,'heart',ax,ay-14+2*sin(t*2),.5)
 }
 root.Art.diver(c,px,py,p.dir,t,1.28,s.aim?'cast':'swim');
 for(let j=0;j<4;j++){
  const a=(t*.72+j/4)%1;
  c.fillStyle='#cdfff9ba';c.fillRect(round(px-p.dir*9+sin(t*3+j)*3),round(py-9-a*28),2,2)
 }
 if(target){
  const x=round(target.x),y=round(target.y),r=round((s.aim?23:28)+1.6*sin(t*4));
  for(const d of [-1,1])for(const q of [-1,1]){
   c.fillStyle='#0b203e';c.fillRect(x+d*r-2,y+q*18-(q>0?7:1),5,10);c.fillRect(x+d*r-(d>0?9:2),y+q*18-2,12,5);
   c.fillStyle=mark;c.fillRect(x+d*r-1,y+q*18-(q>0?6:0),3,7);c.fillRect(x+d*r-(d>0?8:1),y+q*18-1,10,3)
  }
  if(s.aim){
   c.save();c.strokeStyle='#fff0a4cb';c.lineWidth=1.25;c.beginPath();c.ellipse(x,y,r+6,23,0,0,TAU);c.stroke();c.clip();
   c.strokeStyle='#fbefca5b';for(let j=-5;j<6;j++)for(const d of [-1,1]){
    c.beginPath();c.moveTo(x+j*11-19*d,y-24);c.lineTo(x+j*11+19*d,y+24);c.stroke()
   }
   c.restore()
  }
 }
 if(targets&&!s.aim){
  for(const f of targets){
   const x=round(f.x),y=Math.max(45,round(f.y)-17);
   // 留出鱼身和瞄准框。外圈用深色压住不同水层的反光。
   for(let d=-5;d<=5;d++){
    const n=5-Math.abs(d);
    c.fillStyle='#0b2336';c.fillRect(x-n-1,y+d,2*n+3,1);
    if(n>0){c.fillStyle=f===target?'#ffdf59':'#89ffe6';c.fillRect(x-n+1,y+d,2*n-1,1)}
   }
   c.fillStyle='#143d48';c.fillRect(x-1,y-1,3,3)
  }
 }
 if(s.effect&&!s.steady){
  const u=(s.t-s.effect.start)*1.6;
  if(u<1){
   const e=s.effect;
   c.save();c.globalAlpha=1-u;
   c.fillStyle=e.perfect?'#fff389':'#bffdf3';
   for(let j=0;j<20;j++){
    const a=TAU*j/20,w=12+(j%3+2)*u*14;
    c.fillRect(round(e.x+w*cos(a)),round(e.y+w*sin(a)),3,2)
   }
   c.restore()
  }
 }
 c.restore()
}
root.TideDeepArt={card,fish,water,draw}
})(globalThis);
