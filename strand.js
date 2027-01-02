/* 以横版港口为中段。西侧灯塔岬、东侧风铃街各用一条水平坐标轴，
   港口的 g.x 留在原接驳口，剧情、返航和老存档仍只识别原来的两个分屏。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',ledger=node?require('./ledger'):root.TideLedger;
const D=node?require('./rodDuel'):root.TideDuel;
const {min,max,round,abs}=Math;
const width=1088,left=24,right=width-left,view=640;
const areas={
 west:{title:'灯塔岬',parent:'dock',back:'港湾码头',gate:1,spots:[
  {id:'light',name:'灯塔',icon:'lamp',x:138,y:131},
  {id:'tides',name:'潮汐表',icon:'moon',x:470,y:138},
  {id:'rod',name:'礁岸垂钓',icon:'fish0',x:836,y:143}
 ]},
 east:{title:'风铃街',parent:'market',back:'潮汐夜市',gate:-1,spots:[
  {id:'spice',name:'香料铺',icon:'bowl',x:193,y:111},
  {id:'garden',name:'后院菜地',icon:'sun',x:552,y:130},
  {id:'lantern',name:'放花灯',icon:'shell',x:943,y:129}
 ]}
};
const ports=[
 {id:'west',name:'灯塔岬',x:138},{id:'dock',name:'港湾码头',x:142},
 {id:'market',name:'潮汐夜市',x:320},{id:'east',name:'风铃街',x:943}
];
// 导航只给出左右方向，过街、镜头和拾取都走普通的步行逻辑。
function route(g,centre,to){
 const current=active(g)?g.strand.side:centre;
 const index=ports.findIndex(o=>o.id===current),target=ports.findIndex(o=>o.id===to);
 if(index<0||target<0)return null;
 const x=active(g)?g.strand.x:g.x;
 const fraction=active(g)?(x-left)/(right-left):(x-25)/585;
 const delta=ports[target].x-x;
 const stop=ports[index].x;
 const p=active(g)?(stop-left)/(right-left):(stop-25)/585;
 const local=fraction<p ? .5*fraction/p : .5+.5*(fraction-p)/(1-p);
 return {index,target,along:(index+fraction)/4,pin:abs(x-stop)<=11?index+.5:index+local,
  dir:index!==target?Math.sign(target-index):abs(delta)<=11?0:Math.sign(delta)}
}
const area=side=>Object.hasOwn(areas,side)?areas[side]:null;
const fresh=()=>({side:'',x:0,lamp:false,glow:0,glassDay:0,glass:0,catchDay:0});
const records=g=>g.strand??=fresh();
const active=g=>!!area(g.strand?.side);
const camera=x=>max(0,min(width-view,round(x-view/2)));
const parent=g=>area(g.strand?.side)?.parent;
const dayMask=g=>g.strand?.glassDay===g.day?g.strand.glass:0;
const count=g=>[1,2,4].reduce((n,b)=>n+Number(!!(dayMask(g)&b)),0);
const ready=g=>dayMask(g)===7;
function read(raw,g){
 const fail=()=>{throw TypeError('沿岸进度与当前旅程不符')};
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==(Object.hasOwn(raw,'rod')?8:7))fail();
 const {side,x,lamp,glow,glassDay,glass,catchDay}=raw;
 if(typeof side!=='string'||typeof lamp!=='boolean'||!Number.isSafeInteger(x)||
    (side?!area(side)||x<left||x>right:x!==0))fail();
 if([glow,glassDay,catchDay].some(d=>!Number.isSafeInteger(d)||d<0||d>g.day)||
  !Number.isInteger(glass)||glass<0||glass>7||!!glassDay!==!!glass||
  catchDay&&(!g.visits||!g.caught.some(Boolean)))fail();
 const result={side,x,lamp,glow,glassDay,glass,catchDay};
 if(Object.hasOwn(raw,'rod')){
  const v=raw.rod;
  if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==2||
     !D.validBait(v.bait)||!Number.isInteger(v.turn)||v.turn<0||v.turn>99)fail();
  result.rod={bait:v.bait,turn:v.turn}
 }
 return result
}
function enter(g,side){
 const o=area(side);if(!o)return false;
 const q=records(g);q.side=side;q.x=o.gate===1?right-36:left+36;
 g.x=o.gate===1?38:598;return true
}
function leave(g){
 if(!active(g))return false;
 g.strand.side='';g.strand.x=0;return true
}
function shells(g){
 const side=active(g)&&g.strand.side;if(!side)return [];
 const day=g.day,extra=day%2?'east':'west';
 const ps=side==='west'?[[286,354,666],[636,739,321]]:[[371,694,264],[769,316,804]];
 const pos=[ps[0][day%3]];
 if(side===extra)pos.push(ps[1][day%3]);
 const mask=dayMask(g);
 return pos.flatMap((x,j)=>{
  const bit=j===1?4:side==='west'?1:2;
  return bit&mask?[]:[{x,bit}]
 })
}
function near(g){
 if(!active(g))return;
 return areas[g.strand.side].spots.find(p=>abs(p.x-g.strand.x)<47)
}
function stroll(g){
 const q=records(g);
 let x=q.x,dest=null;
 const stop=()=>{dest=null};
 function aim(n,action=''){
  if(!Number.isFinite(n)||!active(g))return false;
  dest={x:max(left,min(right,n)),action};return true
 }
 function tick(dt,axis=0,fast=false){
  if(!active(g)||!Number.isFinite(dt)||dt<=0)return;
  const o=areas[q.side];
  if(axis)stop();
  const delta=dest?dest.x-x:Math.sign(axis)*width;
  const speed=dest?210:fast?248:159;
  const d=min(abs(delta),min(.1,dt)*speed),prev=x;
  x=min(right,max(left,x+Math.sign(delta)*d));q.x=round(x);
  const picked=shells(g).find(v=>abs(x-v.x)<=19);
  if(picked){q.glass=dayMask(g)|picked.bit;q.glassDay=g.day}
  const gate=o.gate===1?right:left;
  const back=x===gate&&(axis===o.gate||dest?.action==='back');
  let action='';
  if(dest&&abs(dest.x-x)<.01){action=dest.action;stop()}
  return {walk:prev!==x,dir:Math.sign(x-prev),picked:!!picked,back,action}
 }
 return {aim,tick,stop,get target(){return dest?.x??null}}
}
// 鱼漂被拖没后提竿。绷紧的线会把鱼拉向岸边，太紧与全松都会惊走它。
const available=g=>!!g.visits&&g.strand?.catchDay!==g.day;
const {cast,take,play}=D;
function recordCast(g,q){
 if(!q||near(g)?.id!=='rod'||q.day!==g.day||q.stage!=='float'||q.age!==0||
    q.turn!==(g.strand.rod?.turn??0)||!D.validBait(q.bait)||q.id!==D.fishAt(g,q.bait,q.turn))return false;
 g.strand.rod={bait:q.bait,turn:(q.turn+1)%100};return true
}
function land(g,q){
 if(!q||q.stage!=='land'||q.settled||g.day!==q.day||near(g)?.id!=='rod'||![0,1,2,3].includes(q.id)||q.id!==D.fishAt(g,q.bait,q.turn))return false;
 q.settled=true;
 if(!available(g)||g.stock[q.id]>=999999999||g.caught[q.id]>=999999999)return false;
 ledger.move(g,'sea',q.id,1);g.caught[q.id]++;g.strand.catchDay=g.day;
 return true
}
const api={width,left,right,ports,route,areas,area,active,parent,enter,leave,read,near,stroll,shells,ready,count,camera,available,cast,take,play,recordCast,land};
if(node)module.exports=api;else root.TideStrand=api
})(globalThis);
