/* 架在码头前景的小剧场。人物与海中伙伴沿用游戏精灵，街景取自栏目已有场景。 */
window.TideNeighborsArt=(()=>{
'use strict';
const {sin,cos,round}=Math;
const parts={
 '1A':['老摊主'],'1B':['老陈'],'1C':['老食客'],'2A':['老陈'],'2B':['阿涛'],'2C':['钱万顺'],
 '3A':['阿海'],'3B':['老罗'],'3C':['男食客','女食客'],'4A':['海王'],'4B':['海龟邮差'],'4C':['刺豚'],
 '5A':['老食客','老陈','阿涛'],'5B':['阿葱'],'5C':['老摊主']
};
function weather(c,view,type,time,steady=false,mirror=false){
 if(!type)return;
 const {r}=view,t=steady?.2:time;
 c.save();
 if(type==='小雨'){
  r(0,0,640,360,'#24356317');
  for(let i=0;i<124;i++){
   const x=(i*73+640-(t*18)%640)%640,y=(i*43.7+t*(120+i%4*11))%360;
   r(x,y,1,2+i%3,'#c5ecff6b');
   if(i%4===0)r(x-1,y+4,1,2,'#8bc4ed55')
  }
  for(let i=0;i<14;i++){
   const age=(t*1.3+.61*i)%1;
   c.globalAlpha=.56*(1-age);
   const x=(i*141)%630,y=250+i*79%108;
   r(x-6*age,y,13*age,1,'#afdaff');r(x-3*age,y+2,8*age,1,'#9edbdb')
  }
 }else{
  if(mirror)c.globalAlpha=.28;
  const mist=c.createLinearGradient(0,0,0,265);
  mist.addColorStop(0,'#afdcf233');mist.addColorStop(.61,'#c0e7ea30');mist.addColorStop(1,'#c4deef07');r(0,0,640,360,mist);
  for(let i=0;i<9;i++){
   const x=(t*7+i*227.43)%924-143,y=i%2?119:280;
   view.light(x,y+sin(t+i)*5,112,'#b4e5f123')
  }
 }
 c.restore()
}
function greens(v,x,y){
 const {r}=v;
 for(let j=0;j<7;j++){
  const w=14+j%4*3;
  r(x-w+j,y-j,18+w,2,j%2?'#5f9c45':'#badd57');
  r(x+8+j,y-j,13-j,2,'#fffada')
 }
 r(x+4,y-7,3,8,'#ca4625')
}
function token(c,v,k,t,g,reply){
 const {light,planks,r,steam}=v;
 const x=302,y=177;
 switch(k){
 case '1A':greens(v,x,y);if(reply===0)Art.icon(c,'coin',354,169-3*sin(t*3),1.65);break;
 case '1B':{
  const a=t%1;r(x-21,y-13,42,6,'#d2edda');r(x-17,y-7,34,9,'#608fa5');r(x-11,y+2,22,2,'#113456');r(x-2,y-98+82*a,3,7,'#b0f9ff');
  if(a>.79)TidePaint.particle(c,5,0,x,y-17,26,1);break
 }
 case '1C':Art.fish(c,g.firstFish,x,168,1,t,1.94);break;
 case '2A':case '2C':{
  r(x-20,145,43,31,'#543440');r(x-17,146,38,27,'#ffedb9');
  for(let i=0;i<5;i++)r(x-12,151+4*i,24-4*(i%3),1,'#9d6b4d');
  r(x+15,166,4,4,'#ba392d');
  if(k==='2C'){
   r(x+31,156,16,18,'#793b3b');r(x+33,158,12,14,'#cf6133');r(x+36,161,6,8,'#573544');
   light(x+36,158,22,'#ff853a50')
  }else{planks(329,166,28,6);r(337,149,4,18,'#dd9656');r(331,147,16,6,'#778999')}
  break
 }
 case '2B':Art.icon(c,'bag',x,162,2.34);Art.fish(c,0,x+33,169,1,t,1.42);break;
 case '3A':for(const [a,b] of [[-15,-7],[3,-9],[10,-10],[13,-19],[-5,-13]]){
   r(x+a,y+b,14,7,'#af5831');r(x+a,y+b,13,4,'#ffbd46');r(x+a+2,y+b,5,1,'#ffeb86')
  }break;
 case '3B':Art.icon(c,'dish5',x,163,2.1);steam(x,150,t,3);r(x+25,159,9,14,'#bc452c');r(x+27,156,5,4,'#ebc573');break;
 case '3C':case '5A':case '5B':
  Art.icon(c,k==='5B'?'dish5':'dish0',x,166,1.86);steam(x,154,t,2);
  if(k==='5A'&&reply===0)for(const a of [-38,38])Art.icon(c,'dish0',x+a,165,1.75);
  if(k==='3C')greens(v,228,178);break;
 case '5C':Art.icon(c,'bowl',x,167,1.9);Art.icon(c,'bowl',x+52,167,1.9);steam(x+52,154,t,2);break
 }
}
function show(c,v,g,cue,gameTime){
 const {r,light,person,table,planks}=v,{who,reply}=cue,t=cue.still?.36:gameTime;
 const k=cue.short,cast=parts[k]||[who],water=k[0]==='4'||['海王','海龟邮差'].includes(who),dinner=k[0]==='5';
 const scene=water?'wreck':k==='1B'?'kitchen':dinner||g.period==='night'?'market':'';
 if(!scene||!TidePaint.scene(c,v,scene,t,cue.still))v.port(g,t,false,1,null,dinner,true,true);
 r(0,0,640,360,water?'#07194757':'#19152865');
 if(water){
  const x=401+sin(t*1.32)*5,y=135+3*cos(2*t),friend=cast[0];
  light(334,128,156,'#82fff83b');light(207,131,67,'#fdfcac3f');
  Art.diver(c,236,136+4*sin(t*2),1,t,2.63);
  if(friend==='刺豚'){
   Art.puffer(c,x,y,-1,t,1.94);
   if(reply===0)for(let j=0;j<3;j++){const a=(t*.55+j/3)%1;Art.icon(c,'heart',x-42+8*sin(a*19),y-12-a*76,1.01-a*.56)}
  }else{
   Art.sea(c,friend==='海王'?'king':'turtle',x,y,-1,t,friend==='海王'?2.55:2.78);
   if(friend==='海王'&&reply===0)Art.fish(c,1,314,146+3*sin(t),1,t,1.25)
  }
  return
 }
 if(!dinner&&k!=='1B')weather(c,v,TideNeighbors.weather(g),t,cue.still,g.bonds?.keeper?.done);
 const group=cast.length>1,px=group?161:224;
 light(322,132,170,'#ffb14448');
 planks(67,204,505,16);person('hero',px,207,1,t,'idle',who==='你'?2.53:2.39);
 if(cast[0]==='阿葱')table(242,178,100);
 cast.forEach((name,j)=>{
  const x=group?317+j*82:409;
  const here=who===name||name==='老食客'&&who==='食客'||who==='街坊';
  if(here)light(x,135,65,'#fffbc252');
  if(name==='阿葱'){
   const shift=reply===0?-48:reply===1?-21:0;
   c.save();c.translate(x+shift,196);c.scale(-1.95,1.95);TideRoomArt.cat(c,v,t,0,0,reply===0?.7:0);c.restore()
  }else person(TideActs.roles[name]||'girl',x,205,-1,t+.41*j,'idle',group?2.02:here?2.56:2.32)
 });
 if(cast[0]!=='阿葱')table(group?210:262,178,group?319:114);
 token(c,v,k,t,g,reply)
}
return {show,weather}
})();
