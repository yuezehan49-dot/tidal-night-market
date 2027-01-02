/* 深潜渔场、图鉴与鲜箱共用同一批像素鱼。先绘制运动帧，再依轮廓生成未发现的剪影。 */
((root)=>{
'use strict';
const {PI,sin,cos,abs,round,max,min,sqrt}=Math,TAU=PI*2;
const marine=typeof module!=='undefined'?require('./marine'):root.TideMarine;
const fish=marine.draw;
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
 const scale=min(w/({14:59,17:68,24:57,28:64,30:78,31:56}[id]||51),
   h/({11:54,15:40,17:39,23:38,26:43,28:39,29:47,30:50,31:40}[id]||36));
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
 if(s.run)root.TideRunArt.paint(c,s.run,t);
 const ready=run.ready(),mark=ready?'#c0ff83':'#ffd669';
 if(s.point){
  c.strokeStyle='#ddffec9f';c.beginPath();c.arc(s.point.x,s.point.y,9,0,TAU);c.stroke()
 }
 if(target){
  c.save();c.strokeStyle=ready?'#a7ffbfa8':'#ffdc855a';c.lineWidth=1.25;c.setLineDash([3,6]);
  c.lineDashOffset=-t*13;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(target.x,target.y);c.stroke();
  c.restore()
 }
 for(let i=0;i<=s.fish.length;i++){
  const f=i===s.fish.length?target:s.fish[i];
  if(!f||f.caught||i<s.fish.length&&f===target)continue;
  const r=TideDeepCatch.rank(f.id),x=round(f.x),y=round(f.y);
  if(f===target||r>=2){
   glow(c,x,y,f===target?40:r===3?34:27,f===target?'#fef4a382':r===3?'#ffbf4f88':'#a975ff72');
   if(r===3)glow(c,x,y,18,'#fff8c448');
  }
  marine.swim(c,f,f.id,x,y,t,s.steady,1+r*.061);
  if(f.ai&&!s.aim&&root.TideHunt)root.TideHunt.rings(c,f,x,y,t,s.steady,f===target);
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
  const x=round(target.x),y=round(target.y),r=round((s.aim?23:28)+1.6*sin(t*4)),ry=([11,19,25,26,29,30,31].includes(target.id)?23:18);
  for(const d of [-1,1])for(const q of [-1,1]){
   c.fillStyle='#0b203e';c.fillRect(x+d*r-2,y+q*ry-(q>0?7:1),5,10);c.fillRect(x+d*r-(d>0?9:2),y+q*ry-2,12,5);
   c.fillStyle=mark;c.fillRect(x+d*r-1,y+q*ry-(q>0?6:0),3,7);c.fillRect(x+d*r-(d>0?8:1),y+q*ry-1,10,3)
  }
  if(s.aim&&s.weapon===2){
   const on=abs(s.aim.cursor-s.aim.center)<=s.aim.w;
   c.save();c.strokeStyle=on?'#81ffb8':'#ffeeb1';c.lineWidth=2;
   c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.stroke();
   const d=6+round(26*abs(s.aim.cursor-s.aim.center));
   c.strokeRect(x-d,y-d,d*2,d*2);c.restore()
  }else if(s.aim&&s.weapon===3){
   c.save();c.strokeStyle='#93fff4';c.lineWidth=1.6;
   for(let n=0;n<3;n++){c.beginPath();c.arc(x,y,20+(n+s.aim.cursor)*24,0,TAU);c.stroke()}
   c.restore()
  }else if(s.aim){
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
