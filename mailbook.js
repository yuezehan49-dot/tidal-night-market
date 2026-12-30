/* 拆过的回信，按委托地点归档。这里只读现场选择，取另一份原稿时也不写入进度。 */
((host)=>{
'use strict';
const V=typeof module!=='undefined'?require('./voyages.js'):host.TideVoyages;
function collected(g){
 return V.ids.filter(id=>V.status(g,id)==='read')
}
function read(g,id,other=false){
 const ids=collected(g),index=ids.indexOf(id);
 if(index<0)return null;
 const {title,client,group,opening,options}=V.entries[id];
 const {pick,day}=g.jobs.events[id],active=other?1-pick:pick,option=options[active];
 return {id,group,title,client,sender:V.sender(g,id),site:V.regions[V.region(id)],set:V.groups[group],day,pick,active,other:!!other,
  index,count:ids.length,previous:ids[(index+ids.length-1)%ids.length],next:ids[(index+1)%ids.length],
  choices:[options[pick].text,options[1-pick].text],
  lines:[...opening,['你',option.text],option.finish,option.next].map(line=>line.slice())}
}
const palette={
 D:['#213453','#397e83','#ef7749','#ffe297'],
 A:['#3e2547','#713d57','#e25539','#ffce59'],
 B:['#132a54','#247d98','#45b3bc','#c7f3e4'],
 C:['#113b59','#14686e','#24a090','#a3eeb8']
};
const stamps={
 D1:'coin',D2:'bowl',D3:'king',A1:'dish0',A2:'fish1',A3:'dish5',
 B1:'turtle',B2:'lamp',B3:'book',C1:'net',C2:'anchor',C3:'shell'
};
function stamp(c,id,art=host.Art){
 const [ink,dark,mid,pale]=palette[id[0]],key=stamps[id],n=+id[1];
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
 c.save();c.imageSmoothingEnabled=false;
 r(2,2,60,68,'#fff1c9');
 for(let i=0;i<8;i++){r(1+i*8,0,5,72,'#fff1c9');r(0,5+i*8,64,5,'#fff1c9')}
 r(4,4,56,64,ink);r(6,6,52,60,pale);r(7,7,50,58,dark);
 for(let i=0;i<16;i++){
  const x=10+(i*23+n*7)%43,y=12+(i*7+n*3)%32;
  r(x,y,1,1,i%2?mid:pale)
 }
 r(8,45,48,9,mid);
 for(let i=0;i<8;i++){
  r(9+i*6,47+i%3,4,1,pale);
  r(11+i*6,49+i%3,3,1,dark)
 }
 r(10,11,5,1,pale);r(12,9,1,5,pale);r(49,39,5,1,pale);r(51,37,1,5,pale);
 if(key==='turtle'||key==='king')art.sea(c,key,32,30,1,.2,.84);
 else if(key==='coin'){art.icon(c,key,25,26,1.7);art.icon(c,key,39,34,1.7)}
 else if(key==='fish1')art.fish(c,1,32,31,-1,.5,1.36);
 else art.icon(c,key,32,30,2.24);
 r(9,56,46,7,ink);
 for(let i=0;i<n;i++)r(31-(n-1)*4+i*8,58,3,3,pale);
 c.restore()
}
function miniature(canvas,id){
 const c=canvas.getContext('2d');
 c.save();c.scale(canvas.width/64,canvas.height/72);stamp(c,id);c.restore()
}
// 卡片只含这份委托的文字、日期与港口图章。不读文件路径、设备信息或其他游戏记录。
function paint(c,q,art=host.Art){
 const {id,day,group,title,set,site,other,lines}=q;
 const [ink,dark,mid,pale]=palette[group],red='#af4e34';
 const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const font='"Fusion Pixel 12px Proportional SC",sans-serif';
 const text=(s,x,y,size,col,align='left',width=720)=>{
  c.font=size+'px '+font;c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y,width)
 };
 c.save();c.imageSmoothingEnabled=false;
 fill(0,0,768,440,'#fee8b3');fill(6,6,756,428,ink);fill(8,8,752,424,'#fff3ce');
 c.save();c.beginPath();c.rect(11,11,746,418);c.clip();
 for(let i=-40;i<790;i+=42)for(const y of [11,420]){
  for(let j=0;j<9;j++){fill(i+j,y+j,11,1,red);fill(i+21+j,y+j,11,1,dark)}
 }
 c.restore();
 fill(24,32,199,376,ink);fill(28,36,191,368,dark);
 for(let i=0;i<100;i++)fill(36+(101*i)%175,42+(67*i)%351,i%3?1:2,i%4?1:2,i%3?mid:pale);
 text('潮汐夜市',123,76,27,'#fff5cc','center');text('海 港 回 信 册',124,101,14,pale,'center');
 c.save();c.translate(43,116);c.scale(2.5,2.5);stamp(c,id,art);c.restore();
 fill(40,319,167,2,pale);text(set,123,348,17,'#fff2c2','center');
 text(site+'　·　第 '+day+' 天交付',123,378,14,'#fff2c2','center',177);
 for(let i=0;i<35;i++)fill(240,31+i*11,2,5,'#c69a6b');
 text(title,261,72,29,ink,'left',326);
 const shade=other?red:dark;
 fill(590,41,149,38,shade);fill(592,43,145,34,'#fff3ce');
 text(other?'假如这样回答':'收到的原信',664,66,17,shade,'center');
 fill(262,90,476,2,'#c5925c');
 text('当初的委托',262,122,15,red);
 for(const [i,[who,line]] of lines.slice(0,2).entries()){
  text(who,262,152+i*30,15,dark);text(line,337,152+i*30,17,ink,'left',399)
 }
 fill(260,200,478,39,'#f5dab0');text('你',270,225,17,red);text(lines[2][1],337,225,19,ink,'left',380);
 text(lines[3][0],262,266,15,dark);text(lines[3][1],337,266,16,ink,'left',399);
 for(let i=0;i<47;i++)fill(262+i*10,289,6,1,'#c5925c');
 text('次日回信　/　'+lines[4][0],262,325,16,red);
 text(lines[4][1],262,365,21,ink,'left',476);
 fill(262,379,476,1,'#d8ac77');
 text(other?'另一种回答的回信，原信保留':'已拆阅',736,402,13,dark,'right');
 c.restore()
}
async function exportCard(q,toast){
 try{
  await document.fonts?.ready;
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=880;
  const c=canvas.getContext('2d');c.scale(2,2);paint(c,q);
  const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!image)throw Error('PNG');
  const a=document.createElement('a'),url=URL.createObjectURL(image);
  a.href=url;a.download='潮汐夜市-'+q.id+'-'+q.title+'-'+(q.other?'另一种回信':'原信')+'.png';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
 }catch{toast('这次没能导出图片，信还在回信册里。',3000)}
}
const api={collected,read,miniature,paint,exportCard};
if(typeof module!=='undefined')module.exports=api;else host.TideMail=api
})(globalThis);
