'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const E=require('./entry'),P=require('../model'),B=require('../fishBook'),D=require('../deepCatch');
const N=require('../neighbors'),C=require('../counter'),T=require('../tonight'),S=require('../signature');
test('分章验收每份旅程，今晚推荐与实际水层、鲜箱、图鉴、潮汐、订单和装备同源且不花资源',()=>{
 const cards=E.list(P);
 for(const {hash} of cards){
  const g=E.at(hash,P).record,before=structuredClone(g),p=T.plan(g,P);
  a.equal(p.weather,N.weather(g)||'晴');a.equal(p.festival,B.festival(g));a.equal(p.period,B.light(g));
  a.deepEqual(p.plain,C.pierPlan(g,P));a.equal(p.prep,S.plan(g).rows.filter(x=>!x.item).length);
  a.equal(p.picks.length,B.layers.filter((_,i)=>B.open(g,i)&&B.route(g,i).length).length);
  for(const f of p.picks){
   a.ok(B.visible(g,f.id));a.equal(f.here,D.preview(g,f.layer).here.length);
   a.deepEqual(f.price,B.price(g,{id:f.id,at:B.now(g)}));a.equal(f.money,f.price.total);
   a.equal(f.stock,B.route(g,f.layer).length);a.equal(f.known,B.record(g,f.id).n>0);
   if(p.space){
    const s=D.begin(structuredClone(g),f.layer,{focus:f.id}).s;a.equal(s.target.id,f.id);
    a.ok(s.fish.some(x=>x.id===f.id));a.equal(s.maxAir,p.air);a.equal(s.cap,p.space)
   }
  }
  a.deepEqual(g,before)
 }
});
test('未解锁层不会推荐，满箱禁止再装，缺料鱼优先于高价鱼，天气与舒缓氧气会重算',()=>{
 const g=P.newGame(),q=T.plan(g,P);
 a.equal(q.picks.length,1);a.equal(q.picks[0].layer,0);
 g.revival.prep=[1];g.day=14;g.period='night';
 const t=T.plan(g,P,true);a.equal(t.picks[0].orders,1);a.equal(t.air,q.air+36);
 a.match(t.tide,/海王诞.*满月/);a.equal(t.weather,'小雨');
 g.fishBook.box=Array.from({length:B.maxBox},()=>({at:B.now(g),id:2,cm:20}));
 a.equal(T.plan(g,P).space,0);a.equal(D.begin(g,0),null)
});
