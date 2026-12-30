/* 沿用栈桥的楼层、灯光、水面与街坊精灵。相机隔离任务按钮和头顶菜牌。 */
((root)=>{
'use strict';
const T=TidePortrait;
const type='"Fusion Pixel 12px Proportional SC",sans-serif';
const make=(w=640,h=360)=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas
};
function create(bg){
 const layers=make(),s=layers.getContext('2d'),v=TideArt.ctx(s),cache={};
 s.imageSmoothingEnabled=false;
 function sky(period){
  if(!bg.naturalWidth)return null;
  if(cache[period])return cache[period];
  const canvas=make(1280,720),c=canvas.getContext('2d');
  const f=Math.max(1280/bg.naturalWidth,720/bg.naturalHeight),w=bg.naturalWidth*f,h=bg.naturalHeight*f;
  c.filter=period==='night'?'brightness(.61) saturate(1.16) hue-rotate(8deg)':period==='dusk'?'sepia(.3) saturate(1.35) brightness(.84)':'none';
  c.drawImage(bg,(1280-w)/2,(720-h)/2,w,h);
  cache[period]=canvas;return canvas
 }
 function paint(canvas,p,clock){
  const back=sky(p.period),t=clock??p.t/100,a=T.stage(p);
  if(!back){
   const draw=()=>{if(canvas.isConnected)paint(canvas,p)};
   if(!canvas.dataset.waiting){canvas.dataset.waiting='1';bg.addEventListener('load',draw,{once:true})}
   return false
  }
  const ctx=canvas.getContext('2d'),f=T.frame(p);
  s.save();
  v.port(a,t,false,1,null,false,false,false,[],'',true);
  for(const model of T.arrange(p)){
   const {id,x,y,dir,role,motion,size}=model,phase=t+x*.014;
   if(id==='cat'){
    v.r(x-17,y-1,34,3,'#2919376e');TideRoomArt.cat(s,v,phase,x,y-3,p.pose===1)
   }else v.person(role,x,y,dir,phase,motion,size,clock===undefined)
  }
  TideNeighborsArt.weather(s,v,T.weather(p),t,false);
  s.restore();
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(back,f.x*2,f.y*2,f.w*2,f.h*2,0,0,canvas.width,canvas.height);
  ctx.drawImage(layers,f.x,f.y,f.w,f.h,0,0,canvas.width,canvas.height);
  ctx.restore();return true
 }
 function print(p,meta=true){
  const picture=make(1280,720);
  if(!paint(picture,p))return null;
  if(!meta)return picture;
  const card=make(1360,884),c=card.getContext('2d');
  c.fillStyle='#12293c';c.fillRect(0,0,1360,884);c.fillStyle='#ffe2a7';c.fillRect(8,8,1344,868);
  c.fillStyle='#fff1cc';c.fillRect(16,16,1328,852);
  c.fillStyle='#102c43';c.fillRect(36,36,1288,728);c.drawImage(picture,40,40);
  c.fillStyle='#13445a';c.font='34px '+type;c.textAlign='left';c.textBaseline='middle';
  c.fillText('潮汐夜市　·　'+T.place(p),43,803,484);
  c.font='23px '+type;c.fillStyle='#8b4b39';
  c.fillText(T.date(p)+'　'+(T.weather(p)||'晴')+'　·　'+T.poses[p.pose][0],44,842,598);
  c.fillStyle='#125c61';c.font='32px '+type;c.textAlign='right';c.fillText(T.names(p),1310,821,692);
  for(let j=0;j<3;j++){c.fillStyle=['#de6240','#eda446','#59ada9'][j];c.fillRect(664+j*15,803,11,23)}
  return card
 }
 function download(p,toast,meta=true){
  const name='潮汐夜市-第'+p.day+'天-'+T.place(p)+(meta?'合影':'原片')+'.png';
  const fail=()=>toast('合影暂时无法下载，请稍后重试。',3100);
  try{
   const card=print(p,meta);
   if(!card){fail();return}
   card.toBlob(blob=>{
    if(!blob){fail();return}
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
   },'image/png')
  }catch{fail()}
 }
 return {paint,print,download}
}
root.TidePortraitArt={create}
})(globalThis);
