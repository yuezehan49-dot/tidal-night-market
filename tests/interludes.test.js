'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const I=require('../interludes'),P=require('../model'),A=require('../acts'),S=require('../passage'),L=require('../loft'),T=require('../interludeText');
require('./checkpoints');
const stage=i=>TideReview.make(i,P);
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const talk=(g,n)=>I.scene(g,n).lines.map(x=>x[1]).join('');
const begin=(g,n)=>assert.equal(I.record(g,n,P.cost),true);
test('章间扩展稿有五场 22 句，角色可绘制，断句保留镜头、分支和原字',()=>{
 assert.deepEqual(T.map(t=>t.lines.length),[6,5,4,3,4]);
 for(const [n,i] of [[1,1],[2,3],[3,4],[4,6],[5,8]]){
  const g=stage(i);begin(g,n);
  const {lines}=I.scene(g,n),pages=A.pages(lines);
  for(const [role,t,id,j,v] of pages){
   assert.ok(A.roles[role]||role==='海王');assert.ok([...t].length<=64);
   assert.doesNotMatch(t,/\*\*|\[画面\]|第 2 章|再摆一副碗筷|老板，就一条鱼/);
   assert.equal(id,'转场'+n);assert.equal(v,g.interludes[n]);assert.ok(j<T[n-1].lines.length)
  }
  assert.equal(pages.map(x=>x[1]).join(''),talk(g,n))
 }
});
test('同日偷师、第二天学会和攒够两层的对白跟随实账，回看不受以后存款影响',()=>{
 for(const day of [1,2,4])for(const coins of [0,28,35,36,48,83,84,170]){
  const g=Object.assign(stage(1),{day,coins});
  begin(g,1);const s=talk(g,1);
  assert.equal(s.includes('开局两天'),day===2);
  assert.equal(s.includes('只够修一层楼'),coins>=36&&coins<84);
  g.day=8;g.coins=579;g.home=g.shop=true;
  assert.equal(talk(read(g),1),s);assert.equal(I.record(g,1,P.cost),false)
 }
});
test('新灯当晚不提前报次日，也不锁住同晚去找父子的走法',()=>{
 for(const d of [0,1,2]){
  const g=Object.assign(stage(3),{lampsAt:3,day:3+d});
  begin(g,2);const lines=talk(g,2);
  assert.equal(lines.includes('第二天'),d===1);
  assert.doesNotMatch(lines,/明晚要是/);
  assert.equal(P.objective(g)[0],'guest');assert.equal(g.family,'');assert.equal(g.gift,'')
 }
});
test('跳过父子或目送船出港只听海王回声，海底旧街捡回网扣也不会改写路线',()=>{
 for(const family of ['skip','直说','挪碗','圆场']){
  const g=Object.assign(stage(4),{family});begin(g,3);
  const line=talk(g,3);assert.match(line,/金冠/);assert.doesNotMatch(line,/阿海|螺旋桨|网扣|阿葱/);
  g.buckle=true;g.king=true;g.home=true;L.buy(g,'cat');
  assert.equal(talk(read(g),3),line);
  assert.doesNotMatch(I.scene(g,3).title,/网扣/)
 }
});
test('送饭后等到还盒，猫只在养过时上桌，已经见过海王就不会假装第一次听见',()=>{
 for(const cat of [false,true])for(const king of [false,true]){
  const g=Object.assign(stage(4),{family:'圆场',gift:'sent',giftDay:4,king,home:true});
  if(cat)L.buy(g,'cat');
  assert.equal(I.record(g,3,P.cost),false);assert.equal(I.scene(g,3),null);
  P.sleep(g);assert.ok(g.buckle&&g.reunion);assert.equal(I.record(g,3,P.cost),false);
  g.said.push('3.3-送饭');begin(g,3);const line=talk(g,3);
  assert.match(line,/阿海的货船/);assert.equal(line.includes('阿葱'),cat);assert.equal(line.includes('本王'),!king);
  g.king=true;if(!cat)L.buy(g,'cat');
  assert.equal(talk(read(g),3),line)
 }
});
test('战前热汤只在核对线索后触发，不能充当武器升级、补甲或重开关卡',()=>{
 const g=stage(6);assert.equal(I.record(stage(12),4,P.cost),false);
 const data=JSON.stringify({...g,interludes:undefined});
 begin(g,4);assert.match(talk(g,4),/亮着灯等你回来/);
 assert.equal(I.record(g,4,P.cost),false);
 assert.equal(JSON.stringify({...g,interludes:undefined}),data);
 for(const n of [1,2])assert.equal(I.current({...g,bossStage:n},4),false);
 assert.equal(I.current(stage(7),4),false)
});
test('洗滩不替玩家拼桌或收客，阿涛只在当时已受雇的版本出现',()=>{
 assert.notEqual(A.roles['老陈'],A.roles['阿涛']);assert.equal(A.roles['木匠'],A.roles['老陈']);
 for(const hire of [false,true]){
  const g=stage(hire?13:8);begin(g,5);const s=talk(g,5);
  assert.equal(s.includes('老板！鱼群'),hire);
  assert.doesNotMatch(s,/拼好了|再摆一副碗筷|老板，就一条鱼/);
  assert.equal(g.feast,false);assert.equal(g.route,'');
  g.crew=true;g.feast=true;
  for(const k of ['A','B','C']){
   const h=read(g);assert.ok(P.finish(h,k));
   assert.equal(talk(read(h),5),s);assert.equal(h.route,k);assert.equal(I.current(h,5),false)
  }
 }
});
test('五段逐页书签都能跨存档恢复，不能越级调用、伪造额外角色或吞掉另一段对白',()=>{
 for(const [n,i] of [[1,1],[2,3],[3,4],[4,6],[5,8]]){
  const g=stage(i);begin(g,n);
  for(let page=0;page<A.pages(I.scene(g,n).lines).length;page++){
   const p=S.at('interlude',{n,page});
   assert.deepEqual(read({...g,passage:p}).passage,p)
  }
  const p=S.at('interlude',{n});
  assert.throws(()=>read({...g,passage:{...p,brief:true}}));
  assert.throws(()=>read({...g,passage:{...p,n:6}}));
  assert.throws(()=>read({...g,passage:p,pending:['1.1']}));
  assert.throws(()=>read({...g,passage:p,interludes:{}}));
  assert.throws(()=>read({...stage(0),passage:p,interludes:{[n]:g.interludes[n]}}))
 }
 for(const interludes of [{1:'hello'},{2:'later'},{3:'netEcho'},{3:'catEcho'},{5:'crew'},{0:'two'},{'01':'two'},{'constructor':'same'},null,[]]){
  assert.throws(()=>read({...stage(8),interludes}))
 }
});
test('旧旅程只回看已有进度，不倒推首日存款、猫或用工日期，预览不写回',()=>{
 const g=stage(13);delete g.interludes;
 const h=read(g),copy=JSON.stringify(h);
 assert.deepEqual(h.interludes,{});
 assert.doesNotMatch(talk(h,1),/开局两天|只够修一层楼/);
 assert.doesNotMatch(talk(h,3),/阿葱/);assert.doesNotMatch(talk(h,5),/老板！鱼群/);
 for(const n of I.ids)assert.ok(I.scene(h,n));
 assert.equal(JSON.stringify(h),copy);
 const pre=stage(3);assert.equal(I.scene(pre,3),null);assert.equal(I.scene(pre,5),null)
});
