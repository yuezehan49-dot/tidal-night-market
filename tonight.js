/* 码头临行页。出没与追踪取本趟同一个鱼群，标价取当下入箱后立即交货的单尾价。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const B=node?require('./fishBook'):root.TideFishBook,D=node?require('./deepCatch'):root.TideDeepCatch;
const C=node?require('./counter'):root.TideCounter,Y=node?require('./revival'):root.TideRevival;
const N=node?require('./neighbors'):root.TideNeighbors,S=node?require('./signature'):root.TideSignature;
function plan(g,P,relaxed=false){
 const plain=C.pierPlan(g,P),prep=S.plan(g).rows.filter(x=>!x.item),at=B.now(g);
 const compare=(a,b)=>b.orders-a.orders||b.money-a.money||a.id-b.id;
 const picks=[];
 for(const [layer,zone] of B.layers.entries()){
  if(!B.open(g,layer))continue;
  const chart=D.preview(g,layer);
  const group=chart.here.map(id=>{
   const f=B.list[id],known=!!B.record(g,id).n,price=B.price(g,{id,at});
   return {id,layer,zone:zone.name,from:zone.from,to:zone.to,stock:chart.available.length,here:chart.here.length,
    rank:f.rank,known,name:known?f.name:'未收录 #'+(id+1),orders:prep.filter(x=>x.d.ids.includes(id)).length,
    price,money:price.total}
  }).sort(compare);
  if(group.length)picks.push(group[0])
 }
 const weather=N.weather(g)||'晴',festival=B.festival(g),tide=festival?festival+(g.period==='night'?' · 满月':' · 今夜满月'):'下次满月 第 '+(g.day+7-g.day%7)+' 天';
 const kit=g.fishBook.suit?B.suits[g.fishBook.suit-1][0]:'基础潜衣';
 return {day:g.day,period:B.light(g),weather,festival,tide,plain,prep:prep.length,stock:P.total(g.stock),box:g.fishBook.box.length,
  space:D.capacity(g),air:D.air(g,relaxed),kit,harpoon:g.xp>=10||Y.has(g,3),picks:picks.sort(compare)}
}
function open(g,P,{panel,action,actLine,back,relaxed,track,plain,box,gear,orders}){
 const p=plan(g,P,relaxed),a=p.plain,first=a.first;
 const rows=p.picks.map((f,k)=>'<article><canvas width="120" height="76" data-species="'+f.id+'" aria-hidden="true"></canvas>'+
  '<span><b>'+f.zone+' '+f.from+'–'+f.to+'m</b><small>可追 '+f.here+' / 本潮 '+f.stock+' 种</small></span>'+
  '<span><b>'+f.name+'</b><small>'+f.rank+' '+(f.orders?'可配 '+f.orders+' 单':f.known?'已收录':'捕获可收录')+'</small></span>'+
  '<strong>'+f.money+' 枚<small>含加价 +'+f.price.bonus+'</small></strong>'+
  action(p.space?'追踪下潜':'整理鲜箱',p.space?()=>track(f.id):box,k===0?'gold':'teal')+'</article>').join('');
 const brief='<header><b>第 '+p.day+' 天 '+p.period+' · '+p.weather+'</b><span>'+p.tide+'</span><span>单尾即售价</span></header>'+
  '<div class="tn-gear">鱼篓 '+a.capacity+' 尾　家中 '+p.stock+' 尾　鲜箱 '+p.box+'/'+B.maxBox+'　'+p.kit+' · 氧气 '+p.air+' 秒'+(p.harpoon?' · 鱼叉':'')+'</div>'+
  '<div class="tn-order">家常单需 '+a.need+' 尾 · 尚缺 '+a.left+' 尾　招牌单缺鱼 '+p.prep+' 份　'+(p.space?'本趟可带 '+p.space+' 尾鲜货':'鲜箱已满，先交货')+'</div>';
 const controls=actLine(action(first?'补 '+P.fish[first.id]:'近海捕鱼',()=>plain(first?.id??-1)),action('看订单',orders,'teal'),action('装备',gear,'blue'),action('鲜箱',box,'teal'),action('返回',back,'blue'));
 panel('今晚推荐 · 出海前','net','<div id="tonight">'+brief+rows+controls+'</div>',back,true);
 for(const c of document.querySelectorAll('#tonight [data-species]')){
  const id=+c.dataset.species;root.TideDeepArt.card(c.getContext('2d'),id,!B.record(g,id).n,.5)
 }
}
const api={plan,open};
if(node)module.exports=api;else root.TideTonight=api
})(globalThis);
