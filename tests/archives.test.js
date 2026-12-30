'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model.js'),Store=require('../archives.js');
require('./checkpoints.js');
const sample=i=>TideReview.make(i,P);
function mock(){
 const data=new Map(),err=new Set();
 const db={
  getItem(k){if(err.has('read'))throw Error('blocked');return data.get(k)??null},
  setItem(k,v){if(err.has(k))throw Error('full');data.set(k,v)}
 };
 const open=key=>Store.create({key,backend:()=>db,parse:P.readProgress});
 return {open,err,data}
}
test('分章验收不访问存储，即使误触保存也不覆盖用户档案',()=>{
 let calls=0;
 const a=Store.create({key:'main',backend:()=>{calls++;throw Error()},parse:P.readProgress,temporary:true});
 assert.ok(a.auto(sample(15)));assert.equal(a.slot('one',sample(6)),false);assert.equal(a.load().state,'temporary');
 assert.equal(a.recover().state,'temporary');assert.equal(calls,0)
});
test('三个手动位置、自动记录、换日备份与换档副本分别独立保存',()=>{
 const db=mock(),a=db.open('game');const g=sample(15);
 assert.ok(a.auto(g));assert.equal(a.load('dawn').state,'empty');
 assert.ok(a.slot('one',g));assert.ok(a.slot('two',sample(6)));assert.ok(a.slot('three',sample(9)));
 P.sleep(g);assert.ok(a.auto(g));assert.equal(a.load('dawn').value.day,9);
 assert.equal(a.load().value.day,10);assert.equal(a.load('one').value.day,9);
 assert.ok(a.auto(a.load('two').value,true));assert.equal(a.load('last').value.day,10);
 const loaded=db.open('game');assert.equal(loaded.recover().value.day,6);
 assert.equal(loaded.load('three').value.feast,true);assert.equal(loaded.load('three').value.route,'');
 assert.ok(loaded.auto(loaded.load('last').value,true));assert.equal(loaded.load('last').value.day,6);
 assert.equal(loaded.load().value.day,10);assert.equal(loaded.load('one').value.day,9);
 assert.equal(db.open('development').load().state,'empty')
});
test('当前进度损坏时读取最近有效副本，坏存档与非法位置都不能覆盖已有记录',()=>{
 const {open,data}=mock(),a=open('g');assert.ok(a.auto(sample(6)));assert.ok(a.auto(sample(9)));
 data.set('g','{broken');const next=open('g').recover();assert.equal(next.source,'safety');assert.equal(next.value.day,6);
 assert.equal(a.slot('one',{day:-1}),false);assert.equal(a.slot('auto',sample(15)),false);
 assert.equal(a.auto({version:5}),false);assert.equal(a.load().state,'corrupt');
 data.set('g.safety','null');assert.equal(a.recover().source,'dawn');data.set('g.dawn','[]');
 assert.equal(a.recover().state,'corrupt')
});
test('浏览器拒绝写入时保留旧进度，回退副本未写入前禁止替换有效主档',()=>{
 const {open,err}=mock(),a=open('g');assert.ok(a.auto(sample(6)));
 err.add('g.last');assert.equal(a.auto(sample(10),true),false);assert.deepEqual(a.load().value,sample(6));
 err.add('g');assert.equal(a.auto(sample(12)),false);assert.equal(a.load().value.traced,true);
 err.add('read');assert.equal(open('g').recover().state,'blocked');
 assert.equal(a.load().value.traced,true)
});


test('两个窗口同开，旧窗口不得覆盖新进度或调换副本，可另存并重读',()=>{
 const {open,data}=mock(),a=open('g'),b=open('g');
 assert.ok(a.auto(sample(6)));assert.ok(a.watch());assert.ok(b.watch());
 assert.equal(b.status(),'ready');assert.ok(a.auto(sample(9),true));
 assert.equal(a.status(),'ready');assert.equal(b.status(),'changed');
 const before=new Map(data);
 assert.ok(!b.auto(sample(10)));assert.ok(!b.auto(sample(0),true));assert.deepEqual(data,before);
 const empty=b.load('three');assert.ok(b.slot('three',sample(10),empty));
 assert.ok(!a.slot('three',sample(3),empty));assert.deepEqual(a.load('three').value,sample(10));
 assert.ok(b.watch());assert.equal(b.status(),'ready');assert.ok(b.auto(sample(5)));
 assert.equal(a.status(),'changed');assert.deepEqual(a.load().value,sample(5))
});
test('临时页不读存储，读权限暂时撤回时不覆盖其他窗口的新记录',()=>{
 const {open,err}=mock(),a=open('x'),b=open('x');
 err.add('read');assert.ok(!a.watch());assert.equal(a.status(),'blocked');assert.ok(!a.auto(sample(5)));
 err.delete('read');assert.ok(b.auto(sample(6)));assert.equal(a.status(),'changed');assert.ok(!a.auto(sample(7)));
 let calls=0;
 const t=Store.create({key:'x',temporary:true,backend:()=>{calls++;throw Error()},parse:P.readProgress});
 t.watch();assert.equal(t.status(),'idle');t.auto(sample(8));assert.equal(calls,0)
});

test('同日余额相同的手动档和换档备份也能按时段、库存、经验分辨，不改动记录',()=>{
 const a=P.newGame(),b={...a,period:'dusk',stock:[6,2,0,0],xp:18};
 const snapshot=structuredClone([a,b]);
 assert.match(Store.describe(a),/白昼.*0 尾.*0 XP/);
 assert.match(Store.describe(b),/黄昏.*8 尾.*18 XP/);
 for(const route of ['A','B','C'])assert.ok(Store.describe({...b,route}).includes(P.routes[route]));
 assert.ok(Store.describe(a).includes(P.chapterNames[P.chapter(a)]));
 assert.deepEqual([a,b],snapshot);
})
