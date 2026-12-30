'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),L=require('../living'),E=require('./entry'),news=require('../gazette'),A=require('../acts');
function at(id){return E.at('#play='+id,P).record}
test('晚报只演出已解锁的近六期，载入旧档、重复查看都不改变进度',()=>{
 const g=at('S11');
 for(const k of ['A','B','C','X','constructor','__proto__',null]){
  a.equal(L.issue(g,k),null);a.deepEqual(L.pages(g,k),[])
 }
 L.finish(g,'B',9);
 const before=structuredClone(g);
 a.equal(L.issue(g,'B').article,news.B1);
 a.equal(L.issue(g,'A'),null);a.equal(L.issue(g,'C'),null);
 for(const n of [1,2,-1,.1,NaN,Infinity,'0',null,{}]){
  a.equal(L.issue(g,'B',n),null);a.deepEqual(L.pages(g,'B',n),[])
 }
 const pages=L.pages(g,'B'),text=news.B1.lines[0][1];
 pages[0][1]='不能写回';a.equal(news.B1.lines[0][1],text);
 a.deepEqual(L.pages(g,'B'),L.pages(P.readProgress(JSON.parse(JSON.stringify(g))),'B'));
 a.deepEqual(before,g)
});
test('三线各六期都按原稿分句，过第六期轮换题材，真实期号和报酬保持',()=>{
 const g=at('A09'),all=structuredClone(news),before=structuredClone(g);
 for(const k of L.routes){
  const list=L.news(g,k);
  a.equal(list.length,6);
  for(let i=0;i<6;i++){
   const page=L.issue(g,k,i);
   a.equal(page.n,6-i);a.equal(page.key,k+(6-i));a.equal(page.article,list[i]);
   const lines=A.pages(L.pages(g,k,i));
   a.deepEqual(lines.map(([who,text])=>[who,text]),list[i].lines);
   for(let j=0;j<lines.length;j++)a.deepEqual(lines[j].slice(2),['晚报'+page.key,j,page.n])
  }
 }
 a.deepEqual(g,before);a.deepEqual(news,all);
 for(let n=7;n<=25;n++){
  g.day++;
  for(const k of L.routes){
   const payment=L.finish(g,k,k==='A'?2:7);a.ok(payment.payment>0);
   const {key,article}=L.issue(g,k);
   a.equal(key,k+(1+(n-1)%6));a.equal(article,payment.article);
   a.equal(L.pages(g,k,5)[0][4],n-5);a.deepEqual(L.pages(g,k,6),[]);
   const balance=g.coins;
   const repeat=L.finish(g,k,k==='A'?3:14);a.equal(repeat.article,null);a.equal(repeat.payment,0);
   a.equal(L.issue(g,k).n,n);a.equal(g.coins,balance)
  }
 }
 a.deepEqual(news,all)
});
global.window={};
Object.assign(global,{TideActs:A,TideGazette:news,TidePaint:{scene:()=>false}});
require('../sprites');global.Art=window.Art;
require('../marketArt');require('../harbor');require('../gazetteArt');
const stage=global.TideGazetteArt;
function render(key,index,t,quiet=false,picture=true){
 let depth=0,ops=0;
 const list=[],small=index===null;
 function draw(...args){
  for(const x of args)if(typeof x==='number'&&!Number.isFinite(x))throw Error(key+' 坐标错误');
  ops++;if(quiet||small)list.push(args)
 }
 const grad={addColorStop:draw};
 const c={save(){depth++},restore(){a.ok(--depth>=0)},translate:draw,rotate:draw,scale:draw,
  createRadialGradient(...args){draw(...args);return grad},drawImage:draw,fillRect(...args){draw(this.fillStyle===grad?'光晕':this.fillStyle,...args)},fillText:draw};
 if(small)stage.cut(c,key);
 else stage.scene(c,window.TideArt.ctx(c),{paper:key,index,clock:t,still:quiet,who:news[key].lines[index][0]},picture?{naturalWidth:720}:null);
 a.equal(depth,0);a.ok(ops>(small?12:100),key+' 图形不完整');
 return list
}
test('十八张目录小图彼此可分，三十六格演出保留各自的道具和说话人',()=>{
 const thumbs=new Set(),cards=new Set();
 for(const key of Object.keys(news)){
  thumbs.add(JSON.stringify(render(key,null,0)));
  for(let i=0;i<2;i++){
   const still=render(key,i,0,true);
   a.deepEqual(still,render(key,i,63.21,true));
   cards.add(JSON.stringify(still));
   for(let j=0;j<25;j++)render(key,i,j/12,false,!!(j%3))
  }
 }
 a.equal(thumbs.size,18);a.equal(cards.size,36)
});
