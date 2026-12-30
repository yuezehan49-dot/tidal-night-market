'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const C=require('../casebook'),P=require('../model'),E=require('./entry'),N=require('../navigation'),G=require('../guidebook'),L=require('../landing');
global.window={};require('../dive');require('../caseArt');
const sample=code=>E.at('#play='+code,P).record;
const dive=g=>{const s=window.createDive({zone:'D',xp:g.xp,hasLamp:g.lamp,elite:g.elite,rescued:g.rescued,ultimate:g.heart}).state;s.cargo=[];return s};
test('全部 90 个起点查看三件证物不改存档，水下路线都能在当前潜点图上找到',()=>{
 let count=0;
 for(const {code} of E.list(P)){
  const g=sample(code),s=dive(g),before=structuredClone(g);
  for(const key of ['','letter','buckle','rescued'])for(const live of [null,s]){
   const info=C.inspect(g,key,live),route=info.route;
   if(key)a.equal(info.id,key);
   a.equal(info.known,+g.letter+Number(g.buckle)+Number(g.rescued));
   if(route.type==='seek'){
    const target=N.points(g,s).find(p=>p.key===route.key);
    a.ok(target,JSON.stringify([code,route]));a.ok(!target.rank||s.rank>=target.rank)
   }
   if(route.type==='trace')a.ok(!live&&g.lit&&g.king&&info.known===3&&!g.traced);
   if(route.type==='dock')a.ok(!live);
   if(route.type==='return')a.ok(live);
   if(route.type==='upgrade')a.ok(g.xp<30&&info.id==='rescued');
   count++
  }
  a.deepEqual(g,before)
 }
 a.equal(count,720)
});
test('灯在水下、灯已捞、挂灯当晚和次晨四态，任务地点与时辰对应',()=>{
 const g=sample('C05'),s=dive(g);
 const here=()=>C.inspect(g,'letter').route;
 a.equal(here().key,'lamp');s.found=true;
 a.equal(C.inspect(L.readout(g,s),'letter',s).route.type,'return');a.equal(g.lamp,false);
 g.lamp=true;a.equal(here().key,'shop');g.lit=g.day;g.period='night';a.equal(here().key,'house');
 P.sleep(g);a.equal(here().key,'turtle');a.equal(here().label,'去找邮差');
 P.evening(g);a.equal(here().label,'明早去找邮差')
});
test('网扣两条来源，见过、已拾取和等饭盒不混淆',()=>{
 const wait=sample('S04'),street=sample('C05');
 const scan=g=>C.inspect(g,'buckle');
 a.ok(scan(street).seen&&!scan(street).found);a.equal(scan(street).route.key,'buckle');
 street.buckle=true;a.match(scan(street).desc,/旧街断网/);a.equal(scan(street).seen,false);
 a.equal(scan(wait).route.key,'house');a.match(scan(wait).desc,/饭盒还在船上/);
 P.sleep(wait);a.ok(scan(wait).found);a.match(scan(wait).desc,/饭盒夹层/);
 a.equal(scan(sample('S03')).route.key,'guest')
});
test('三件证物到齐仍须找到海王，水下与岸上都不提前触发取证',()=>{
 const g=sample('S06');g.king=false;
 for(const [key] of C.rows){
  a.equal(C.ready(g),false);a.equal(C.inspect(g,key).route.key,'king');
  a.equal(C.inspect(g,key,dive(g)).route.key,'king')
 }
 g.king=true;a.ok(C.ready(g));a.equal(C.inspect(g).route.type,'trace');
 a.equal(C.inspect(g,'',dive(g)).route.type,'return');
 g.traced=true;a.equal(C.inspect(g).route.type,'')
});
test('经验不足与捞灯途中打开手记，不替玩家出招、离场或自动开战',()=>{
 const g=sample('T02'),s=dive(g);a.equal(g.xp,28);
 a.equal(C.inspect(g,'rescued').route.type,'upgrade');
 s.xp=30;s.rank=3;a.equal(C.inspect(L.readout(g,s),'rescued',s).route.key,'giant');
 s.hand={};a.match(C.inspect(g,'letter',s).desc,/手抛网/);
 s.hand=null;s.zone='C';a.equal(C.inspect(g,'rescued',s).route.type,'');
 a.equal(g.xp,28);a.equal(g.rescued,false)
});
test('返港仅在本趟寻证或获得证物时给入口，外海和通关后不追加',()=>{
 const g=sample('C05'),s=dive(g);a.equal(C.arrival(g,s),'');
 s.boss=1;g.rescued=true;a.equal(C.arrival(g,s),'letter');
 s.boss=0;g.letter=true;s.clues=['letter'];a.equal(C.arrival(g,s),'buckle');
 g.buckle=true;g.king=true;g.lit=3;a.equal(C.arrival(g,s),'all');
 s.zone='C';a.equal(C.arrival(g,s),'');s.zone='D';g.traced=true;a.equal(C.arrival(g,s),'')
});
test('搜索支持证物名称和船坞常用词，保留旧街鱼灯和救援练习的原入口',()=>{
 for(const word of ['锈红网扣','证物带路','旧图与管口','海龟邮差','管线图'])a.equal(G.find(word)[0].route,'evidence',word);
 a.equal(G.find('旧街 鱼灯')[0].id,'lamp');a.equal(G.find('巨鱼救援')[0].id,'rescue')
});
