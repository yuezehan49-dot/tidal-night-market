/* 鱼灯引路。背景取自当前潜点，网门、水母、灯影、领游轨迹与返港的鱼群按实况绘制。 */
((root)=>{
'use strict';
const {sin,cos,min,max,abs,PI,round}=Math,TAU=2*PI;
const tones={D:['#88fbe9','#1ecacc','#143955'],B:['#bbfaff','#82aaf6','#19295b'],C:['#ffe99e','#f87a88','#171e58']};
const wrap=(x,n)=>(x%n+n)%n;
function draw(c,run,bg,steady=false,finish=0){
 const s=run.state,{h,r,z}=s,q=run.report(),cam=round(s.cam),t=s.t+finish,beat=steady?0:t;
 const [bright,accent,dark]=tones[z];
 const rect=(x,y,w,height,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(height))};
 const line=(a,b,x,y,color,size=1)=>{
  const d=max(1,abs(x-a),abs(y-b));c.fillStyle=color;
  for(let j=0;j<=d;j++)c.fillRect(round(a+(x-a)*j/d),round(b+(y-b)*j/d),size,size)
 };
 const glow=(x,y,radius,col)=>{
  const grad=c.createRadialGradient(x,y,0,x,y,radius);
  grad.addColorStop(0,col);grad.addColorStop(1,'#27b0b500');
  rect(x-radius,y-radius,radius*2,radius*2,grad)
 };
 const halo=(x,y,radius,col,dots,wide=1,phase=0)=>{
  for(let i=0;i<dots;++i){
   const angle=phase+TAU*i/dots;rect(x+cos(angle)*radius,y+sin(angle)*radius,wide,wide,col)
  }
 };
 const sparkle=(x,y,size,col)=>{rect(x-size,y,2*size+1,1,col);rect(x,y-size,1,2*size+1,col)};
 const flag=(x,y,col)=>{
  for(let j=0;j<5;j++){rect(x-4+j,y+j,9-2*j,1,'#17253e');if(j<3)rect(x-2+j,y+j,5-2*j,1,col)}
 };
 function net(g,down){
  const sep=g.y+down*g.half,edge=round(sep);
  const x=g.x;
  c.save();c.translate(x,edge);c.scale(1,down);
  const length=down<0?edge:360-edge;
  rect(-9,0,19,length,'#0d1838a1');
  const strip=6;
  for(let j=0;j<length;j+=12){
   const fray=(j%36===0);
   line(-8,j,8,j+12,'#448598',1);line(8,j,-8,j+12,'#315377',1);
   rect(-9,j,2,12,'#082846');rect(8,j,2,12,'#092440');
   if(fray){rect(-10,j,5,3,'#749498');rect(6,j,5,3,'#517283')}
  }
  rect(-13,-2,27,8,'#142341');rect(-11,0,23,4,'#bf602e');
  for(const dx of [-8,0,8])rect(dx-2,-1,5,4,'#ffe97b');
  rect(-4,6,9,5,'#491b31');rect(-3,6,7,3,'#fa9a54');
  glow(0,0,23,'#ffbd517e');
  if(length>42)for(let i=0;i<3;i++)rect(-2,24+i*strip,5,2,'#80c0ab8f');
  c.restore()
 }
 function jelly(j,index){
  const beat=sin(t*4.4+index);const x=round(j.x),y=round(j.y);
  glow(x,y,46,'#ff256e69');
  halo(x,y,s.relaxed?13:23,'#ff90a3ad',18,1,-t*.6);
  for(let i=-2;i<=2;i++)for(let k=0;k<16+(i%2?0:5);k++){
   const u=x+i*5+.17*k*sin(k*.39+t*4+i);
   rect(u,y+k,2,2,k%5===1?'#ffe6d6':i%2?'#ca4380':'#ff7597')
  }
  for(let k=0;k<9;k++){
   const w=round(Math.sqrt(1-((k-8)/9)**2)*(16-beat*2));
   rect(x-w-1,y-15+k*2,w*2+2,3,'#5e244a');
   rect(x-w,y-15+k*2,w*2,2,k<2?'#ffb7a1':k<6?'#ff6487':'#cb3372')
  }
  rect(x-7,y-11,5,2,'#fff9d8');rect(x-10,y-9,3,3,'#ffdda7');
  for(let i=-2;i<3;i++){rect(x+i*5-1,y-1,4,4,'#922959');rect(x+i*5,y-1,2,2,'#ffcc9c')}
  rect(x-1,y-10,3,5,'#fff3d7');rect(x-1,y-4,3,2,'#fff3d7')
 }
 function flow(x,end,v){
  const arrow=Math.sign(v);
  c.save();c.beginPath();c.rect(x,38,end-x,280);c.clip();
  const col=c.createLinearGradient(x,0,end,0);
  col.addColorStop(0,'#54cefd00');col.addColorStop(.5,'#67ead832');col.addColorStop(1,'#54cefd00');
  rect(x,44,end-x,274,col);
  for(let i=0;i<42;i++){
   const y=43+wrap(t*v*1.23+37*i,284);
   const u=x+wrap(47.7*i,end-x);
   rect(u,y,1,9+i%17,'#a1fce591')
  }
  for(let j=0;j<4;++j){
   const u=x+(end-x)/2;const y=wrap(65*j+beat*16*arrow+8,259)+48;
   for(let i=-7;i<=7;i++)rect(u+i,y-abs(i)*arrow,2,2,'#b0ffe5a8')
  }
  c.restore()
 }
 function arch(){
  const {x,y}=s.goals;
  glow(x,y,105,'#b8ff9e6f');glow(x,y,56,'#fff8987c');
  for(let i=0;i<17;i++){
   const a=PI+PI*i/16,u=x+cos(a)*47,v=y+sin(a)*59;
   rect(u-6,v-5,14,15,'#10243f');rect(u-5,v-5,11,11,dark);rect(u-5,v-5,11,3,accent);
   if(i%3===0)rect(u-2,v+2,5,3,'#ffe989')
  }
  for(const dx of [-47,47]){
   for(let j=5;j<335-y;j+=19){
    rect(x+dx-7,y+j,16,21,'#15213e');rect(x+dx-6,y+j,13,17,dark);rect(x+dx-6,y+j,3,15,accent)
   }
   glow(x+dx,y,19,'#ffca465d');root.Art.icon(c,'lamp',x+dx,y-2,1)
  }
  for(let i=0;i<5;i++){
   const a=t*1.63+i*1.22;
   root.Art.fish(c,(i+1)%4,x+24*sin(a),y+16*cos(a)+i*4,cos(a)>0?1:-1,t+i,.52)
  }
  for(let i=0;i<24;i++){
   const a=i*177.4;
   rect(x-28+wrap(a,58),y+40-wrap(i*17+t*19,84),2,2,i%2?'#fffbac':'#bbfff0')
  }
  rect(x-33,y-78,66,21,'#172442');rect(x-32,y-77,64,19,'#edc479');rect(x-30,y-75,60,15,'#163d51');
  c.fillStyle='#fff3b3';c.textAlign='center';c.textBaseline='middle';c.font='12px "Fusion Pixel 12px Proportional SC",sans-serif';c.fillText('回游口',x,y-67)
 }
 c.save();c.imageSmoothingEnabled=false;
 c.save();c.translate(-s.cam/(r.length-640)*74,-3);c.scale(1.12,1.02);
 root.paintDiveWater(c,bg,{t:beat*100,cam:r.depth+9*sin(beat*.4)+s.cam*.024,zone:z,clarity:1});c.restore();
 const tint=c.createLinearGradient(0,0,0,360);tint.addColorStop(0,'#091d40ab');tint.addColorStop(.46,'#0815363e');tint.addColorStop(1,'#0b1833ad');
 rect(0,0,640,360,tint);
 // 相对慢速的断墙和珊瑚丛在网门后，一眼区分可穿越的背景。
 for(let i=0;i<15;i++){
  const x=wrap(i*107-cam*.36+31.9*i,765)-64,y=306+25*sin(11*i);
  rect(x,y,49,360-y,'#0a264aa3');rect(x-3,y,51,4,'#268c9c65');
  for(let j=0;j<6;j++){
   const u=x+8*j+3*sin(j+beat+i),v=y-25-11*cos(i+j);
   line(u,v,x+j*8,y,'#135573c4',3);rect(u,v,3,4,accent+'77')
  }
 }
 c.translate(-cam,0);
 for(const a of s.flow)if(a[0]<cam+640&&a[1]>cam)flow(...a);
 if(s.goals.x<cam+710)arch();
 for(const g of s.gates)if(g.x>cam-25&&g.x<cam+665){
  net(g,-1);net(g,1);
  for(const sign of [-1,1]){
   for(let i=1;i<g.half-9;i+=8)rect(g.x-1,g.y+sign*i,2,3,'#ffe8985b')
  }
  for(let i=-6;i<=6;i++)rect(g.x+5-abs(i),g.y+i,2,2,'#fee18cb7')
 }
 for(const [i,j] of s.jellies.entries())if(abs(j.x-cam-320)<360)jelly(j,i);
 if(s.course||s.pointer){
  const dest=s.course||s.pointer,g=s.course?q.gate:(dest.x<h.x?s.gates.slice().reverse():s.gates).find(g=>min(h.x,dest.x)<g.x&&g.x<max(h.x,dest.x)),p=g||dest;
  for(let i=0;i<18;i++){const a=wrap(i/18+beat*.34,1);rect(h.x+(p.x-h.x)*a,h.y+(p.y-h.y)*a,2,2,'#bffed2a6')}
  if(s.pointer)halo(dest.x,dest.y,6,'#9effed',12,1,t)
 }
 if(!s.done){
  halo(h.x,h.y,s.radius,s.light?'#ffed8e87':'#cdffed4c',82,1,beat*.12);
  if(s.light){glow(h.x,h.y,s.radius*1.25,'#ffe57654');halo(h.x,h.y,36+2*sin(t*7),'#fff7aaad',30,2,beat)}
 }
 for(const f of s.fish){
  if(f.home)continue;
  if(abs(f.x-cam-320)>370)continue;
  const ready=run.reaches(f),selected=f===q.target,col=f.lost?'#ffaf8c':ready?'#ffe979':'#a3fff0';
  if(!f.follow){
   glow(f.x,f.y,ready?34:28,ready?'#ffe465ab':'#72f7e3ab');
   halo(f.x,f.y,16+1.5*sin(beat*4+f.i),col,12,selected||ready?2:1,beat*.58);
   if(f.lost)flag(f.x,f.y-26,'#ff9a7c');
   else if(selected||ready)flag(f.x,f.y-24+2*sin(beat*4),col)
  }else{
   glow(f.x,f.y,19,s.light?'#ffe06fbe':'#7ff8ef6e');
   sparkle(f.x-12*f.dir,f.y,1,'#ffffaa')
  }
  root.Art.fish(c,f.id,round(f.x),round(f.y),f.dir,beat+f.i,f.follow?.73:.9)
 }
 if(!s.done)for(const o of s.rings){
  const r=o.style==='lamp'?s.radius:26;
  halo(o.x,o.y,(1-Math.pow(1-o.age/.72,3))*r,o.style==='drop'?'#ff9c8f':'#fff7ba',steady?10:46,1,t)
 }
 for(let j=0;j<8;j++){
  const p=wrap(beat*1.24+j*.138,1);
  halo(h.x-21*h.dir-p*31*h.dir,h.y-28*p-4*sin(p*7+j),1.2+p*1.8,'#b2f5ff99',7)
 }
 const heroY=round(h.y+1.5*sin(beat*3));
 root.Art.diver(c,round(h.x),heroY,h.dir,beat,1.12);
 const x=round(h.x+26*h.dir),y=heroY+7+2*sin(beat*4);
 line(x-8*h.dir,heroY+5,x,y-6,'#df9152',2);
 glow(x,y,s.light?46:27,'#ffe275b3');root.Art.icon(c,'lamp',x,y,1);
 if(s.light)sparkle(x+7,h.y-5,3,'#fffaad');
 if(s.done)for(let i=0;i<s.fish.length;i++){
  const f=s.fish[i],lane=i%3,row=Math.floor(i/3);
  const d=steady?1:1-Math.exp(-finish*2.9);
  const x=s.goals.x-48-31*row-(steady?25:98*finish)*(1.15-lane*.15)-i*6*d;
  const y=s.goals.y+((lane-1)*39+15*sin(i*1.2+beat*2.9))*(.63+.37*d);
  glow(x,y,25,'#bfffd477');root.Art.fish(c,f.id,x,y,-1,beat+i,.96);sparkle(x+15,y-3,1.5,'#fff8a8')
 }
 c.restore();
}
function harbor(c,g,t){
 if(!g.escort||!g.route)return;
 let line=0;
 for(const [z,row] of Object.entries(g.escort)){
  if(!row.count)continue;
  const y=311+11*line,dir=line%2?-1:1,x=wrap(t*(29+line*8)+124+236*line,802)-70;
  for(let i=0;i<4;i++){
   const p=(dir<0?640-x:x)-dir*i*17,u=y+3.3*sin(t*2+i*.9);
   root.Art.fish(c,({D:[0,0,1,0],B:[1,2,1,2],C:[3,3,1,3]})[z][i],p,u,dir,t+i,.61);
   if(i===0||row.intact){c.fillStyle='#fff6a8';c.fillRect(round(p+6),round(u-5),2,2)}
  }
  line++
 }
}
root.TideEscortArt={draw,harbor};
})(globalThis);

