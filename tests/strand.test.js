'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const S=require('../strand'),P=require('../model'),E=require('./entry'),L=require('../ledger');
function play(){return E.at('#play=H10',P).record}
const walk=(g,to)=>{const z=S.stroll(g);z.aim(to);for(let i=0;i<460&&z.target!=null;i++)z.tick(1/60,0);a.equal(g.strand.x,to)};
test('横版 · 90 个旧入口读档完全相同，原主线码头坐标留在有效范围内',()=>{
 for(const card of E.list(P)){
  const g=E.at(card.hash,P).record,p=P.readProgress(g);
  a.deepEqual(p,g);a.equal(S.active(g),false);
  for(const side of ['west','east']){
   const first=structuredClone(g);
   a.equal(S.enter(first,side),true);a.equal(S.active(first),true);
   a.deepEqual(P.readProgress(first),first);a.ok(first.x>=25&&first.x<=610);
   S.leave(first);a.deepEqual(P.readProgress(first),first)
  }
 }
});
test('横版 · 两侧全程只改变水平位置，接驳口朝内返回，点地与手动能接管',()=>{
 const g=play();
 for(const side of ['west','east']){
  S.enter(g,side);
  const {gate,spots}=S.area(side);
  const r=S.stroll(g);
  const to=gate>0?S.left:S.right; r.aim(to);
  let end;
  for(let i=0;i<410;i++)end=r.tick(1/45,-gate,true);
  a.ok(!end.walk);a.equal(r.target,null);a.equal(g.strand.x,to);
  a.equal(S.camera(to),gate>0?0:S.width-640);
  for(const p of spots){
   walk(g,p.x);a.equal(S.near(g).id,p.id)
  }
  const back=S.stroll(g);back.aim(gate>0?S.right:S.left,'back');
  for(let i=0;i<500;i++){const event=back.tick(1/60,0);if(event.back){end=event;break}}
  a.ok(end.back);S.leave(g);a.equal(S.active(g),false)
 }
});
test('水平沿岸 · 三片海玻璃分布在两端，每日刷新，慢帧、换向和读档均不重复',()=>{
 for(let day=1;day<=9;day++){
  const g=P.newGame();g.day=day;
  for(const side of ['west','east']){
   S.enter(g,side);const cursor=S.stroll(g);
   const way=S.area(side).gate;
   for(let i=0;i<80;i++)cursor.tick(.1,-way,true);
   a.equal(S.shells(g).length,0);a.deepEqual(P.readProgress(g),g);
   S.leave(g)
  }
  a.equal(S.count(g),3);a.equal(S.ready(g),true);
  g.day++;a.equal(S.count(g),0);a.equal(S.ready(g),false)
 }
});
function win(g,fps=30,relaxed=false){
 const r=S.cast(g,relaxed);
 const tick=()=>S.play(r,1/fps);
 while(r.stage==='float')tick();
 a.equal(r.stage,'bite');S.take(r,true);
 for(let i=0;i<fps*8&&r.stage==='reel';i++){
  if(r.tension>=68)S.take(r,false);
  if(r.tension<=43)S.take(r,true);
  tick()
 }
 a.equal(r.stage,'land');return r
}
test('横版岸钓 · 鱼漂、鱼线两段分别存在抢早、错失、绷断与脱钩',()=>{
 const g=P.newGame(),early=S.cast(g);S.take(early,true);a.equal(early.stage,'early');
 for(const name of ['late','snap','loose']){
  const r=S.cast(g);
  for(let i=0;i<260;i++){
   S.play(r,1/30);
   if(r.stage==='bite'&&name!=='late'){S.take(r,true);if(name==='loose')S.take(r,false)}
  }
  a.equal(r.stage,name);a.equal(S.land(g,r),false)
 }
});
test('横版岸钓 · 首潜前练习，达成后每日首尾进鱼篓和当日账本，续档与重试不重领',()=>{
 for(const fps of [15,30,60,120]){
  for(const g of [P.newGame(),play()]){
   const before=structuredClone(g);
   S.enter(g,'west');walk(g,836);
   const r=win(g,fps),paid=!!g.visits;
   a.equal(S.land(g,r),paid);a.equal(S.land(g,r),false);
   a.equal(g.stock[r.id],before.stock[r.id]+Number(paid));
   a.equal(g.caught[r.id],before.caught[r.id]+Number(paid));
   if(paid)a.equal(L.report(g)[0].quantities.sea,L.report(before)[0].quantities.sea+1);
   a.equal(g.xp,before.xp);a.equal(g.day,before.day);
   a.deepEqual(P.readProgress(g),g);
   const same=P.readProgress(g);
   a.equal(S.land(same,win(same,fps,true)),false);a.deepEqual(same,g);
   same.day++;a.equal(S.available(same),paid)
  }
 }
});
test('沿岸存档 · 拒绝越界、未来日期、伪造区域和不完整数据',()=>{
 const g=play();S.enter(g,'east');
 for(const bad of [{x:Infinity},{x:13},{x:100.8},{side:'__proto__'},{side:'town'},{lamp:5},{glass:3},{catchDay:g.day+1},{glow:-1},{bad:1}]){
  a.throws(()=>P.readProgress({...g,strand:{...g.strand,...bad}}))
 }
});

test('沿岸图 · 四段路的 16 种起终组合都能按方向走到，低帧不会来回摆动',()=>{
 for(const dt of [.075,1/30,1/60])for(const from of S.ports)for(const to of S.ports){
  let g=play(),zone=from.id;
  if(S.area(zone))S.enter(g,zone);else g.x=245;
  if(S.active(g))g.strand.x=from.id==='east'?92:931;
  let w=S.active(g)?S.stroll(g):null;
  let prev,done=false;
  for(let j=0;j<1300;j++){
   const r=S.route(g,zone,to.id);
   a.ok(r.along>=0&&r.along<=1);
   if(!r.dir){a.equal(S.ports[r.index].id,to.id);a.ok(Math.abs((S.active(g)?g.strand.x:g.x)-to.x)<=11);done=true;break}
   if(prev)a.notEqual(r.dir,-prev.dir);prev=r;
   let cross=false;
   if(w)cross=w.tick(dt,r.dir,true).back;
   else{g.x+=r.dir*248*dt;cross=g.x>=606||g.x<=30}
   if(!cross)continue;
   S.leave(g);zone=S.ports[r.index+r.dir].id;
   if(S.area(zone)){S.enter(g,zone);w=S.stroll(g)}
   else{g.x=r.dir>0?41:596;w=null}
  }
  a.ok(done,from.id+' → '+to.id)
 }
 a.equal(S.route(play(),'dock','unknown'),null)
});

test('横版试玩 · 导航的九个快捷入口分别重建临时旅程，不能覆盖原有分章编号',()=>{
 const fs=require('node:fs');
 const page=fs.readFileSync(require.resolve('../tools/desk/page.html'),'utf8');
 const ids=Array.from(page.matchAll(/data-coast="([^"]+)"/g),m=>m[1]);
 a.deepEqual(ids.sort(),['afterdark','atlas','east','launch','post','quay','reef','sea','west']);
 a.equal(E.list(P).length,90);
 for(const id of ids){
  const hash='#walk='+id;
  const review=E.coast(hash,P);
  a.equal(review.open,'walk-'+id);
  a.equal(E.locate(hash),null);
  review.record.coins=0;
  a.deepEqual(E.coast(hash,P).record,play());
 }
 for(const hash of [5,null,'#walk=','__proto__','#walk=constructor','#play=H10','#walk=sea&commit=true','#walk=west/'])a.equal(E.coast(hash,P),null)
});

test('灯塔岬 · 仅白昼换西岸音轨，夜市、节庆、屋内和潜水仍用原场景',()=>{
 const sound=require('../soundscape');
 const choose=(mode='harbor',day='day',room=false,panel='',side='west')=>sound.scene(mode,day,room,panel,side);
 a.equal(choose(),'tower');a.equal(choose('harbor','day',false,'','east'),'harbor');
 a.equal(choose('harbor','day',true),'home');
 a.equal(choose('harbor','night'),'market');a.equal(choose('harbor','dusk'),'market');
 a.equal(choose('harbor','night',false,'festival'),'festival');a.equal(choose('dive'),'sea');
 const fallback=sound.create({bank:{harbor:'local'},legacy:false});
 fallback.update('tower');a.equal(fallback.status.scene,'harbor');
 const direct=sound.create({bank:{tower:'local'},legacy:false});
 direct.update('tower');a.equal(direct.status.scene,'tower')
});
test('横版旧记录只读，复制进度不串改旧版、试玩或开发页，临时入口不读存储',()=>{
 const Z=require('../archives'),B=require('../saveBook'),data=new Map(),touches=[];
 const backend=()=>({getItem(k){touches.push(k);return data.get(k)??null},setItem(k,s){data.set(k,s)},removeItem(k){data.delete(k)}});
 const editions=[{offline:true},{offline:true,demo:true},{}].map(p=>Z.edition({...p,backend}));
 a.equal(new Set(editions.flatMap(q=>[q.key,q.settings])).size,6);
 const prior='tide.market.offline.save.v1',record=JSON.stringify(play());
 data.set(prior,record);data.set(prior+'.two',record);data.set(prior+'.three','bad');
 const [full,trial,source]=editions;
 a.equal(full.available(),true);a.equal(trial.available(),false);a.equal(source.available(),false);
 a.equal(full.older.auto,undefined);a.equal(full.older.slot,undefined);
 const before=Array.from(data),book=B.previous(full.older);
 a.equal(book.previous,true);a.equal(book.options,null);a.deepEqual(book.ignored,[B.labels.three]);
 a.deepEqual(Object.keys(book.pages),['auto','two']);a.deepEqual(Array.from(data),before);
 const modern=Z.create({key:full.key,backend,parse:P.readProgress});modern.watch();
 a.equal(modern.load().state,'empty');
 a.ok(modern.restore(book,modern.vacant(book,true),true));
 a.equal(modern.load().state,'ok');a.equal(modern.load('two').state,'ok');
 const fork=modern.load().value;S.enter(fork,'east');a.ok(modern.auto(fork));a.equal(modern.load().value.strand.side,'east');
 for(const [key,value] of before)a.equal(data.get(key),value);
 data.set(prior,JSON.stringify(P.newGame()));
 a.equal(modern.status(),'ready');
 a.equal(modern.load().value.day,play().day);
 touches.length=0;
 const temp=Z.edition({backend,offline:true,temporary:true});
 a.equal(temp.available(),false);a.equal(B.previous(temp.older),null);a.deepEqual(touches,[]);
 const forbidden=Z.edition({backend:()=>{throw new Error('存储不可用')}});
 a.equal(forbidden.available(),false);a.equal(B.previous(forbidden.older),null)
});
