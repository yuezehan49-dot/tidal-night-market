/* 栈桥底片只收录当天的布景和人物，不能通过一张照片招人、解锁地点或带回鱼货。 */
((root)=>{
'use strict';
const Wharf=typeof module!=='undefined'?require('./wharf'):root.TideWharf;
const NN=typeof module!=='undefined'?require('./neighbors'):root.TideNeighbors;
const limit=9,spots=[['木梯',102],['长凳',161],['红棚',271],['老屋',360],['面摊',449],['船坞',538]];
const poses=[['并肩','idle'],['端碗','eat'],['散步','walk']];
const zooms=[1,1.5,2,2.5];
const phases={day:'白天',dusk:'黄昏',night:'夜晚'};
const actors={
 hero:['你','hero'],customer:['食客','girl'],chef:['老摊主','chef'],sailor:['阿海','sailor'],father:['老周','father'],
 elder:['老食客','father'],walker:['食客','girl'],crew:['阿涛','crew'],hand:['船坞伙计','crew'],cat:['阿葱','cat'],
 neighbor:['街坊','neighbor'],keeper:['老罗','aunt']
};
const unique=a=>new Set(a).size===a.length;
const integer=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const identifier=a=>a.id==='walker'&&a.role==='father'?'elder':a.id==='crew'&&a.name==='船坞伙计'?'hand':a.id;
const company=g=>Wharf.cast(g,0).map(identifier);
const place=p=>p.spot===2&&!p.shop?'旧灶台':spots[p.spot][0];
const date=p=>'第 '+p.day+' 天　'+phases[p.period];
const names=p=>arrange(p).map(a=>actors[a.id][0]).join('、');
const exists=(g,n)=>g.escort?.[n]?.count>0;
const tags=['home','shop','sold','served','lit','heart','paid','returned'];
function snapshot(g){
 const base={day:g.day,period:g.period,lampsAt:g.lampsAt,waste:g.waste.slice(),style:g.fittings.arranged.slice(),
  trails:['D','B','C'].filter(n=>exists(g,n)),paid:g.said.includes('2.3'),returned:!!g.route};
 for(const k of tags.slice(0,-2))base[k]=!!g[k];
 return base
}
function start(g){
 let spot=0;
 spots.forEach((a,i)=>{if(Math.abs(a[1]-g.x)<Math.abs(spots[spot][1]-g.x))spot=i});
 return {...snapshot(g),spot,pose:0,zoom:1,people:[],t:0}
}
function select(g,d,id){
 if(!company(g).includes(id))return false;
 const i=d.people.indexOf(id);
 if(i>=0){d.people.splice(i,1);return true}
 if(d.people.length>=3)return false;
 d.people.push(id);return true
}
function stage(p){
 const escort=Object.fromEntries(p.trails.map(k=>[k,{count:1}]));
 return {...p,route:p.returned?'A':'',said:p.paid?['2.3']:[],fittings:{arranged:p.style},escort}
}
function weather(p){return NN.weather(stage(p))}
function frame(p){
 const scale=zooms[p.zoom],w=640/scale,h=360/scale;
 const x=Math.max(0,Math.min(640-w,spots[p.spot][1]-w/2));
 const y=Math.max(0,Math.min(360-h,181-h/2));
 return {x,y,w,h,scale}
}
function arrange(p){
 const total=1+p.people.length,ids=p.people.slice();
 ids.splice(Math.floor(total/2),0,'hero');
 return ids.map((id,i)=>{
  const offset=(i-(total-1)/2)*44;
  return {id,x:spots[p.spot][1]+offset,y:222,dir:p.pose===2?1:offset>0?-1:1,role:actors[id][1],
   motion:poses[p.pose][1],size:id==='hero'?1.39:1.3}
 })
}
function read(list,g){
 const bad=()=>{throw new TypeError('栈桥相册记录不完整')};
 if(!Array.isArray(list)||list.length>limit)bad();
 return Array.from(list,o=>{
  if(!o||!integer(o.day,g.day+1)||!o.day||typeof o.period!=='string'||!Object.hasOwn(phases,o.period)||
    !integer(o.lampsAt,o.day+1)||!integer(o.t,8640001)||!integer(o.spot,spots.length)||!integer(o.pose,poses.length)||!integer(o.zoom,zooms.length))bad();
  const {day,period,lampsAt,t,spot,pose,zoom}=o;
  const p={day,period,lampsAt,t,spot,pose,zoom};
  for(const k of tags){
   if(typeof o[k]!=='boolean')bad();p[k]=o[k]
  }
  if(p.served&&!p.shop||p.returned&&!p.heart||p.lit&&!p.shop||p.heart&&!g.heart||p.home&&!g.home||p.shop&&!g.shop||
   p.sold&&!g.sold||p.served&&!g.served||p.lit&&!g.lit||p.returned&&!g.endings.length)bad();
  for(const [k,n] of [['style',4],['trails',3],['people',3],['waste',6]]){
   if(!Array.isArray(o[k])||o[k].length>n||k!=='style'&&!unique(o[k]))bad();
   p[k]=Array.from(o[k])
  }
  if(p.style.length!==4||p.style.some((n,i)=>!integer(n,4)||n&&!p.shop||!(g.fittings.owned[i]&(1<<n)))||
   p.trails.some(k=>!['D','B','C'].includes(k)||!p.returned||!exists(g,k))||
   p.waste.some(n=>!integer(n,6)||!g.waste.includes(n)))bad();
  for(const id of p.people){
   if(typeof id!=='string'||!Object.hasOwn(actors,id)||id==='hero'||id==='cat'&&(!p.home||!g.room.owned.includes('cat'))||
    ['customer','neighbor','keeper'].includes(id)&&!p.shop||
    ['sailor','father','crew','neighbor','keeper'].includes(id)&&!p.served||
    ['hand','walker','elder'].includes(id)&&p.served)bad()
  }
  if(p.people.includes('walker')&&p.people.includes('elder'))bad();
  return p
 })
}
function shoot(g,d,time){
 if(!Number.isFinite(time)||time<0||!Array.isArray(d?.people)||!d.people.every(k=>company(g).includes(k)))return null;
 try{return read([{...d,...snapshot(g),t:Math.round((time%86400)*100)%8640000}],g)[0]}catch{return null}
}
function leaving(list,index,next){
 const before=list[index];
 if(!before||!next)return '';
 const after=list.map((p,i)=>i===index?next:p);
 const names=new Set(after.flatMap(p=>p.people.map(k=>actors[k][0])));
 const missed=before.people.map(k=>actors[k][0]).filter(n=>!names.has(n));
 const scene=after.some(p=>place(p)===place(before));
 return [missed.length?'仅这张拍到'+missed.join('、'):'',scene?'':'最后一张'+place(before)+'合影'].filter(Boolean).join('，')
}
function keep(g,p,i=g.portraits.length){
 if(!integer(i,limit)||i>g.portraits.length)return false;
 let single;try{single=read([p],g)[0]}catch{return false}
 if(!same(single,shoot(g,single,single.t/100))||g.portraits.some(q=>same(q,single)))return false;
 g.portraits[i]=single;return true
}
const api={limit,spots,poses,zooms,phases,actors,company,place,date,names,start,select,stage,weather,frame,arrange,read,shoot,keep,leaving};
if(typeof module!=='undefined')module.exports=api;else root.TidePortrait=api
})(globalThis);
