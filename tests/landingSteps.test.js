'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const L=require('../landing'),S=require('../scenesSplit'),P=require('../model');
const pier=(o={},unread=false)=>L.steps({destination:'pier',optional:true,unread},o);
const names=list=>list.map(q=>q.id);
test('初来返航优先看面摊，空手先回码头，继续捕鱼须自己点明早下海',()=>{
 const lesson={learning:true,stock:1,unit:1,goal:'chef',night:true,trace:true};
 a.deepEqual(names(pier(lesson)),['market','after','home','trace']);
 a.deepEqual(pier(lesson)[0],{id:'market',color:'gold',label:'去卖鱼'});
 a.equal(pier({...lesson,unit:0})[0].id,'market');
 const empty={...lesson,unit:0,stock:0,goal:'dive'};
 a.deepEqual(names(pier(empty)),['after','fish','home','trace']);
 a.equal(pier(empty)[1].label,'明早下海');
 a.equal(pier({...empty,night:false})[1].label,'去捕鱼')
});
test('试用、携带委托物与主动回家可以串在一次返航中，交付和回家不互相覆盖',()=>{
 for(const trial of [true,false])for(const deliveries of [[],['D3'],['B1','B2']])for(const home of [true,false]){
  const order=L.stops(trial,deliveries,home);
  a.deepEqual(order,[trial?'chapter':'',deliveries.length?'board':'',home?'home':''].filter(Boolean));
  if(!order.length)continue;
  for(const trace of [true,false])for(const unread of [true,false]){
   const route=L.onward({trial,deliveries,scenes:unread?['终4']:[]},home,[],{'终4':[]});
   a.equal(route.destination,order[0]);a.equal(route.optional,false);
   const list=L.steps(route,{home,trace,shop:true,unit:8,stock:20,opening:'cook',goal:'chef',evidence:'all',tin:true,readyOrders:true,quote:true});
   a.deepEqual(names(list),trace?['after','trace']:['after']);
   a.equal(list[0].color,'gold');
   if(trial&&home)a.equal(list[0].label,'看完回家')
  }
 }
});
test('进入面摊前的动作针对第一笔和第二笔。空桶没有卖鱼提示，身边的摊主仍可交谈',()=>{
 const g=P.newGame(),spot=()=>S.primary(g,'chef',P.objective(g)[0]);
 a.deepEqual(spot(),{id:'chef',label:''});g.stock[0]=2;
 a.equal(spot().label,'卖第一条鱼');P.sell(g,0);
 a.equal(spot().label,'再交一尾学菜');P.sell(g,0);
 a.equal(spot().label,'')
});
test('按出海目的排列返航入口，不默认卖掉预订鱼。保留接委托、听对白及返回码头的选择',()=>{
 const trip={shop:true,stock:3,unit:1,goal:'chef'};
 for(const [o,first] of [[{},'market'],[{evidence:'all'},'evidence'],[{tin:true},'lunch'],[{quote:true},'budget'],
  [{opening:'build',repair:true,shop:false},'repair'],[{opening:'sell'},'plan'],[{opening:'cook'},'cook'],
  [{readyOrders:true},'after'],[{opening:'cook',readyOrders:true},'after']]){
  for(const unread of [true,false]){
   const list=pier({...trip,...o},unread);a.equal(list[0].id,first);a.ok(names(list).includes('after'));
   a.equal(list.filter(q=>q.color==='gold').length,o.readyOrders?0:1);
   a.equal(new Set(names(list)).size,list.length);
   if(unread){
    a.ok(list.every(q=>q.id==='after'||q.label.startsWith('读完')));
    a.ok(!names(list).includes('home'))
   }
  }
 }
});
test('枚举空手、携鱼、首桌、证物和订单，返航选项不重复、无死路、无空库存售卖',()=>{
 let count=0;
 for(const evidence of ['','all','letter'])for(const opening of ['','fish','cook','sell','build'])
 for(let mask=0;mask<512;mask++){
  const bit=n=>!!(mask&(1<<n)),o={stock:+bit(0),unit:+bit(0),evidence,opening,learning:bit(1),
   trace:bit(2),shop:bit(3),readyOrders:bit(4),tin:bit(5),quote:bit(6),repair:bit(7)};
  const list=pier(o,bit(8)),ids=names(list);
  a.equal(new Set(ids).size,ids.length);a.ok(ids.includes('after'));
  a.equal(ids.includes('trace'),o.trace);
  a.equal(list.filter(q=>q.color==='gold').length,o.readyOrders?0:1);
  if(!o.stock){a.ok(!ids.includes('market'));a.ok(!ids.includes('cook'))}
  if(o.trace)a.equal(ids.at(-1),'trace');
  count++
 }
 a.equal(count,7680)
});
