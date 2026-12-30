'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),O=require('../singleOrder'),S=require('../stovetop'),M=require('../passage');
const R=require('../regulars'),C=require('../counter'),L=require('../living'),V=require('../voyages'),Store=require('../archives');
require('./checkpoints');
const again=g=>P.readProgress(JSON.parse(JSON.stringify(g))),stage=i=>again(TideReview.make(i,P));
function begin(g,dish,fish,options={},practice=S.practice(0,0),zone='market'){
 const order=O.make(g,P,dish,fish,options),spot={zone,x:g.x,floor:''};
 const bookmark={...M.at('singleStove'),order,practice,spot};
 const v=again({...g,passage:bookmark});a.deepEqual(v.passage,bookmark);
 a.ok(Store.describe(v).includes(O.name(order)+' · '+S.practiceName(practice)));
 a.deepEqual(again(v),v);a.deepEqual(again({...v,passage:null}),again(g));
 return v
}
function finish(p){
 const {order:q,practice}=p.passage;
 const s=S.resumePractice(practice,q.relaxed,q.dish);
 a.equal(s.step,5);p.passage=null;return s
}
const served=S.practice(5,3,1.5,'light');
test('六种单灶在两种速度、去程和回程保持真实位置，恢复后按各道菜自己的速度移动',()=>{
 for(let dish=0;dish<6;dish++)for(const relaxed of [false,true]){
  for(let i=0;i<720;i++){
   const t=i/90,heat=S.heat(t,dish,relaxed),phase=S.beat(t,dish,relaxed);
   const pan=S.resumePractice(S.practice(2,3,phase),relaxed,dish);
   a.deepEqual(S.atBeat(pan.phase),heat);
   const next=S.heat(pan.elapsed+.09,dish,relaxed),expected=S.heat(t+.09,dish,relaxed);
   a.ok(Math.abs(next.aim-expected.aim)<1e-9);
   a.equal(S.resumePractice(S.practice(4,3,phase,'light'),relaxed,dish).quality,heat.quality)
  }
 }
});
test('红棚摊和食谱页保留六道菜用料、刀数、火候和调味，反复读档不会暗中结账',()=>{
 const g=stage(16);g.said.push('3.4');
 for(let dish=0;dish<6;dish++)for(const back of [false,true]){
  const fish=dish>0&&dish<4?dish:2;
  for(const p of [S.practice(0,0),S.practice(0,2),S.practice(2,3,1.25),S.practice(4,3,.44,'spicy'),served]){
   const v=begin(g,dish,fish,{back,relaxed:back},p);
   a.equal(v.passage.order.source,back?'recipe':'');
   a.equal(v.passage.order.fish,fish);a.equal(v.passage.order.relaxed,back)
  }
 }
});
test('熟客簿、清单、街坊和分鱼明细返回原客，熟客只领一份菜、一次小费',()=>{
 const g=stage(10);
 Object.assign(g.regulars[0],{visits:1,lastDay:g.day-1,order:{dish:1,fish:1,day:g.day}});
 for(const [source,route] of [['book',{}],['pier',{fromPier:true}],['list',{fromList:true}],['fish',{fromFish:true}]]){
  const v=begin(g,1,1,{booking:{...R.get(g,0),...route}},served,'dock'),m=v.passage;
  const b=O.booking(v,m.order);a.equal(b.id,0);a.equal(m.order.source,source);
  for(const k of Object.keys(route))a.equal(b[k],true);
  const {quality,taste}=finish(v),plate=R.serve(v,P,b.id,b.dish,b.fish,quality,taste,b.day);
  a.equal(plate.tip,10);a.equal(v.coins,g.coins+68);a.equal(v.stock[1],g.stock[1]-1);
  a.throws(()=>again({...v,passage:m}));a.equal(again(v).regulars[0].repeats,1)
 }
});
test('预留月光鱿只用在原委托，上菜和交酬两步独立',()=>{
 const g=stage(10);a.ok(V.take(g,'D2',1));a.ok(C.reserve(g,P,'D2',2));
 const q=begin(g,0,2,{job:'D2',back:true},S.practice(5,3,.5,'spicy'));
 const m=q.passage,{quality,taste}=finish(q),result=P.serve(q,0,2,quality,taste,'spicy');
 a.ok(V.mark(q,'D2','kitchen',0));a.equal(result.earned,49);
 a.equal(q.coins,g.coins+49);a.equal(q.stock[2],g.stock[2]-1);a.equal(q.prep.D2,undefined);
 a.throws(()=>again({...q,passage:m}));a.ok(V.deliver(q,'D2'));a.equal(V.deliver(q,'D2'),null);
 a.equal(again(q).coins,g.coins+66)
});
test('日常头盘的菜钱、当班报酬与报纸一起结算，吃过的旧单不可复原',()=>{
 const g=stage(10);a.ok(C.reserve(g,P,'A',1));
 const v=begin(g,1,1,{daily:true},served),m=v.passage,{quality,taste}=finish(v);
 const result=P.serve(v,1,1,quality,taste,L.menu(v,P).fav);
 a.equal(L.finish(v,'A',L.scoreDish(quality,result.matched)).payment,23);
 a.equal(again(v).coins,g.coins+81);a.ok(L.paid(v,'A'));a.equal(v.paper.A.count,1);
 a.throws(()=>again({...v,passage:m}))
});
test('姜汁鱼饭不收钱，折饭券零库存仍可盖一枚章',()=>{
 const g=stage(3);g.family='挪碗';
 const v=begin(g,4,1,{gift:true},served),gift=v.passage;
 const s=finish(v);a.ok(P.serve(v,4,1,s.quality,s.taste,'light',true));v.gift='sent';v.giftDay=v.day;
 a.equal(again(v).coins,g.coins);a.equal(v.stock[1],g.stock[1]-1);a.equal(v.served,g.served);
 a.throws(()=>again({...v,passage:gift}));
 const k=stage(10);k.stock.fill(0);a.ok(P.build(k,'home',true));
 const roof=begin(k,0,0,{roof:true},served),m=roof.passage,meal=finish(roof);
 a.equal(P.serveRoof(roof,meal.quality,meal.taste).n,1);a.equal(P.serveRoof(roof,3,'light'),null);
 a.equal(again(roof).coins,k.coins);a.deepEqual(roof.stock,k.stock);a.throws(()=>again({...roof,passage:m}))
});
test('拒绝跨天、改客单、伪造成本或火候、缺货、冲突对白及越界位置',()=>{
 const g=stage(10),v=begin(g,1,1),m=v.passage;
 for(const d of [{kind:'constructor'},{day:12},{served:20},{count:101},{dish:0.5},{fish:2},{ref:'A1'},{source:'daily'},
  {relaxed:1},{kind:'roof'},{kind:'gift'},{kind:'regular',ref:0,source:'book'},{kind:'job',ref:'D2'},{earned:78}]){
  a.throws(()=>again({...v,passage:{...m,order:{...m.order,...d}}}),TypeError)
 }
 for(const d of [{order:null},{practice:null},{practice:{part:'cut',chops:3}},{practice:{...served,quality:3}},
  {practice:{part:'heat',phase:2}},{page:1},{step:'board'},{spot:{...m.spot,zone:'sea'}},{spot:{...m.spot,x:615}}]){
  a.throws(()=>again({...v,passage:{...m,...d}}),TypeError)
 }
 a.throws(()=>again({...v,stock:[4,0,0,0]}));a.throws(()=>again({...v,pending:['3.4']}));
 a.throws(()=>begin(stage(1),0,0));a.throws(()=>begin(stage(3),5,0));
 a.equal(again(g).passage,null)
});
