'use strict';
const a=require('node:assert/strict'),test=require('node:test');
const T=require('../fishTrail'),D=require('../deepCatch'),B=require('../fishBook'),G=require('../guidebook');
const P=require('../model'),E=require('./entry'),H=require('./revivalFixture');
const get=code=>E.at('#play='+code,P).record;
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function net(run){
 const until=fn=>{for(let i=0;i<480&&!fn();i++)run.step(1/60);a.ok(fn())};
 until(run.ready);a.ok(run.prime());
 until(()=>Math.abs(run.s.aim.cursor-run.s.aim.center)<.01);a.ok(run.release());
 return run.s.catch.at(-1)
}
test('90 个进度两种寻鱼条件只读图鉴，和当趟实际鱼群一致',()=>{
 for(const {code} of E.list(P)){
  const g=get(code),old=structuredClone(g);
  for(const mode of ['discover','length']){
   const {list,layers,here}=T.review(g,mode);
   a.equal(here,layers.reduce((s,x)=>s+x.here,0));
   a.equal(list.length,layers.reduce((s,x)=>s+x.left,0));
   for(const [k,layer] of layers.entries()){
    const group=D.shoal(g,k);
    const set=new Set(group.filter(f=>{
     const r=B.record(g,f.id);
     return mode==='discover'?!r.n:r.n&&f.cm>r.best
    }).map(f=>f.id));
    a.equal(layer.here,set.size);
    a.deepEqual(new Set(list.filter(v=>v.layer===k&&v.can).map(v=>v.id)),set)
   }
  }
  a.deepEqual(g,old)
 }
});
test('新局锁区、满月、海王诞和切换时段都按真实条件预告',()=>{
 const g=get('S01'),book=T.review(g);
 a.ok(book.list.filter(v=>v.layer).every(v=>v.stage==='locked'));
 a.equal(book.list.find(v=>v.id===7).next.period,'night');
 const a9=get('A09');a9.day=15;
 const rows=T.review(a9).list,when=id=>rows.find(v=>v.id===id).next;
 a.equal(when(14).day,21);a.equal(when(23).period,'night');a.equal(when(29).day,28);
 a9.day=28;a9.period='night';
 for(const id of [14,23,29])a.ok(T.review(a9).list.find(v=>v.id===id).can);
 a.equal(T.review(a9,'other'),null)
});
test('一趟只追还没点亮的鱼，按鱼群换层，最后集齐三十二种',()=>{
 let g=get('A09'),total=0;
 for(const phase of ['day','night']){
  if(phase==='night')P.evening(g,'night');
  const original=g.stock.slice();
  for(let trip=0;trip<90;trip++){
   const rows=T.review(g).list;
   const v=rows.find(x=>x.can)||rows.find(x=>x.stage==='away');
   if(!v)break;
   const run=D.begin(g,v.layer,{focus:v.id});
   let {next}=T.follow(g,run,'discover',v.id);
   a.equal(!!next,v.can);
   if(v.can)a.equal(next.id,v.id);
   while(next){
    a.equal(B.record(g,next.id).n,0);a.equal(run.s.target,next);
    const item=net(run);a.equal(item.isNew,true);a.equal(item.id,next.id);total++;
    const follow=T.follow(g,run,'discover');
    a.ok(!follow.targets.ids.has(next.id));next=follow.next
   }
   run.stop();g=read(g);a.deepEqual(g.stock,original)
  }
 }
 a.equal(total,30);a.equal(B.count(g),32);a.deepEqual(T.review(g).list,[]);
 a.equal(g.fishBook.box.length,total)
});
test('同种多尾只标超过尺寸的个体，纪录更新后即时去掉原来较短的目标',()=>{
 const g=get('A09');g.fishBook.regular[0]=21;
 const f=(cm,x)=>({cm,x,y:0,id:0,caught:false}),small=f(17,1),tied=f(21,4),large=f(24,14),best=f(32,37);
 const fish=[small,tied,large,best,{...best,caught:true}],run={s:{p:{x:0,y:0}}};
 const t=T.goals(g,'length',fish);
 a.deepEqual(t.group,[large,best]);a.equal(t.ids.size,1);
 a.equal(T.closest(run,t),large);a.equal(T.closest(run,t,1),null);
 g.fishBook.regular[0]=25;
 a.equal(T.closest(run,T.goals(g,'length',fish)),best);
 g.fishBook.regular[0]=32;a.equal(T.closest(run,T.goals(g,'length',fish)),null);
 g.fishBook.regular[0]=B.list[0].hi;a.ok(!T.review(g,'length').list.some(v=>v.id===0))
});
test('旧档首次测量和超过旧尺寸的记录分开提示，捕获后保存但不重复发放',()=>{
 const g=get('A09');
 const id=0;
 for(const old of [0,18]){
  g.fishBook.regular[0]=old;
  const h=structuredClone(g);
  for(let i=0;i<9;i++){
   const run=D.begin(h,0);
   if(!T.follow(h,run,'length',id).next){run.stop();continue}
   const item=net(run);
   a.equal(item.firstSize,!old);a.equal(item.record,!!old);a.equal(item.isNew,false);
   a.equal(item.was,old);a.equal(run.release(),false);
   a.equal(B.record(read(h),id).best,item.cm);break
  }
  a.equal(h.fishBook.box.length,1)
 }
});
test('暂停和瞄准都不接受新目标，脱网没有入箱或提升纪录，关掉渔场无法补领',()=>{
 const g=get('S01'),run=D.begin(g,0);
 const {next}=T.follow(g,run,'discover');a.ok(next);
 run.pause();a.equal(T.follow(g,run,'discover').next,null);run.pause(false);
 for(let i=0;!run.ready()&&i<360;i++)run.step(1/60);
 a.ok(run.prime());a.equal(T.follow(g,run,'discover').next,null);a.equal(run.release(),false);
 a.equal(g.fishBook.box.length,0);a.equal(B.record(g,next.id).n,0);a.equal(run.s.target,next);
 run.stop();a.equal(T.follow(g,run,'discover').next,null)
});
test('鲜箱剩一格收满就返航，腾位恢复，预报不突破出海上限',()=>{
 const g=get('A09');
 while(g.fishBook.box.length<B.maxBox-1)H.chase(g,0);
 const r=T.review(g),v=r.list.find(x=>x.can);
 a.equal(r.cap,1);const run=D.begin(g,v.layer,{focus:v.id});
 a.ok(T.follow(g,run,'discover',v.id).next);
 net(run);a.equal(run.s.done,'鲜箱已满');
 const h=read(g);a.equal(T.review(h).cap,0);a.ok(!T.review(h).list.some(v=>v.can));
 a.equal(D.begin(h,0),null);a.ok(B.sell(h,[h.fishBook.box[0]]));
 a.ok(T.review(read(h)).list.some(v=>v.can));
 h.fishBook.trips=999999998;a.ok(!T.review(h).list.some(v=>v.can))
});
test('搜索区分找新鱼和找大鱼，普通潜水只读普通图鉴',()=>{
 const g=get('S01');
 for(const [query,goal] of Object.entries({'未发现':'discover','补图鉴':'discover','追大鱼':'length','破纪录':'length','寻鱼册':'trail'})){
  const row=G.find(query)[0];a.equal(row.id,'trail');
  const ctx={query,g,available:new Map(),mode:'harbor'};
  a.equal(G.resolve(row,ctx).goal,goal);
  for(const mode of ['title','sail','guide','boss','dive'])a.notEqual(G.resolve(row,{...ctx,mode}).to,'deep')
 }
});
