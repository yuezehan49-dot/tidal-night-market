'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),C=require('../marketCycle'),B=require('../counter'),R=require('../rush'),K=require('../sousChef');
const E=require('./entry'),N=require('../navigation'),Q=require('../runChart'),J=require('../diveLog'),L=require('../landing');
const Coast=require('../coast'),T=require('../tideRun'),S=require('../revival');
global.window={};require('../dive');require('../story');
function load(g){return P.readProgress(JSON.parse(JSON.stringify(g)))}
function enter(g,seed,zone='D'){
 const d=window.createDive({seed,zone,expedition:g,landmarks:N.points(g,{zone,cargo:[],rank:P.rank(g.xp),chest:g.chest,found:g.lamp}),stamp:g.bonds.turtle.done,
  coast:Coast.survey(g,zone),xp:g.xp,harpoon:S.has(g,3),level:g.tank?1:0,capacity:P.capacity(g),chest:g.chest,hasLamp:g.lamp,
  elite:g.elite,rescued:g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart});
 d.state.cargo=[];J.start(d.state,g.day);d.skipEntry();
 return d
}
function simulate(seed,frequency,mode) {
 let g=E.coast('#tune=calendar',P).record;
 C.begin(g);const p={day:g.day+1,dish:2,rate:2,qty:3};
 const view=structuredClone(g);P.sleep(view);
 const q=C.compare(view,P,p,B.pantry(view),R.plan).picked;
 a.ok(C.plan(g,P,p.day,p));P.sleep(g);g=load(g);
 const d=enter(g,seed),s=d.state,r=s.run;
 // 不挪动鱼或人物。先照海图采集深水样本，再用追踪和鱼叉补齐明晚的主打。
 const dt=1/frequency;
 const track=()=>{d.update(dt,N.steering(s,N.tracking(s,P))||{stop:true});J.watch(s,d.elapsed)};
 const target=r.nodes[6],preview=Q.preview(s,target,d.motion);
 a.ok(preview.arrived);
 for(let i=0;i<frequency*18&&!target.done;i++){d.update(dt,N.steering(s,target)||{stop:true});J.watch(s,d.elapsed)}
 a.ok(target.done);
 a.ok(d.equipWeapon(2));
 for(let n=2;n>0;n--){
  const goal=C.atSea(g,P,B.pantry,s);
  a.equal(goal.missing,n);
  a.ok(d.mark(goal.id));
  for(let i=0;i<20*frequency&&!s.charging;i++){
   track();if(s.markReady&&N.dist(s,s.mark.ref)<70)d.startCharge()
  }
  a.ok(s.charging);
  for(let i=0;i<Math.round(.54*frequency);i++){track();d.advanceCharge(dt)}
  a.ok(d.cast());a.equal(s.bag[2],3-n)
 }
 a.equal(C.atSea(g,P,B.pantry,s).missing,0);
 a.equal(s.run.earned.perfect,2);
 const start=g.coins,ending=load(L.prepare(g,s,true,window.TideStory,'','manual').next);
 a.equal(g.stock[2],1);a.equal(ending.stock[2],3);
 a.equal(ending.coins-start,T.value(r.earned));
 const game=R.create(ending,P,{count:6,pool:B.pantry(ending).extra});
 a.ok(game.delegate(0,mode,true));a.ok(game.delegate(1,'auto',true));
 for(let i=0;i<24*frequency&&!game.state.ended;i++)game.update(dt);
 const receipts=game.state.receipts;
 a.equal(receipts.length,3);
 a.equal(receipts.reduce((n,item)=>n+item.quote.base,0),q.filled.base);
 const result=load(ending);a.equal(result.stock[2],0);
 a.equal(result.coins-start,T.value(r.earned)+K.shiftNet(game.state));
 a.equal(K.shiftNet(game.state),mode==='hire'?329:345);
 a.equal(K.chef(result).n,mode==='hire'?2:0);
 a.equal(result.drift.haul.reduce((n,m)=>n+m),2);
 const depth=result.coast.D.maxDepth;
 a.ok(depth>=32);
 P.sleep(result);
 const again=enter(load(result),seed+17);
 a.equal(again.state.run.best,depth);
 a.equal(again.state.run.seen,0);a.deepEqual(again.state.run.earned,T.fresh())
}

test('预定 → 读档 → 海沟寻宝 → 追两尾月光鱿 → 返港 → 双灶连做 → 跨日再潜，收据与进度一致',()=>{
 // 日常回归只跑一小组。TIDE_SOAK=1 时遍历 256 张地图和四种步长。
 const count=process.env.TIDE_SOAK==='1'?256:3;
 for(const rate of [15,30,60,120])for(let seed=0;seed<count;seed++){
  for(const mode of ['auto','hire'])simulate(seed,rate,mode)
 }
});

test('离线成绩单的五个入口都能生成临时旅程，截图、跳转、验收计数和正式版链接均有效',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const root=path.resolve(__dirname,'..'),base=path.join(root,'材料');
 const html=fs.readFileSync(path.join(base,'四项试玩与成绩单.html'),'utf8');
 a.doesNotMatch(html,/https?:|file:\/\/|\/Users\/|<script[ >]/i);
 const counts=fs.readFileSync(path.join(base,'潮汐夜市-任务分工与验收.md'),'utf8');
 const passed=counts.match(/已通过 (\d+) 项自动测试/)[1];
 a.ok(html.includes(passed+' 项测试通过'));
 const jumps=[],shots=new Set();
 for(const [,ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(ref.startsWith('#')){a.ok(html.includes('id="'+ref.slice(1)+'"'));continue}
  if(ref.startsWith('data:'))continue;
  const [file,hash]=ref.split('#');
  const full=path.resolve(base,file);
  a.ok(full.startsWith(root+path.sep));
  if(hash){
   a.equal(file,'../分章验收.html');a.ok(E.coast('#'+hash,P)?.record);
   jumps.push(hash.slice('tune='.length))
  }
  // 生成物由 verify_release 核对。单独运行源码测试时不要求先打包。
  if(['../分章验收.html','../潮汐夜市-直接玩.html','潮汐夜市-试玩导航.html'].includes(file))continue;
  a.ok(fs.statSync(full).isFile(),file);
  if(file.endsWith('.png')){
   const png=fs.readFileSync(full);
   a.equal(png.readUInt32BE(),0x89504e47);a.equal(png.subarray(-8,-4).toString(),'IEND');shots.add(file)
  }
 }
 a.deepEqual(jumps,['drift','galley','score','hunt','calendar']);
 a.ok(shots.size>=25);a.ok(html.includes('href="../潮汐夜市-直接玩.html"'))
});
