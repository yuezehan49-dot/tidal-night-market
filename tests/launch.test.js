'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {course,headings,lengthMode}=require('../launch'),Coast=require('../coast');
test('出海偏好随整簿转移，旧簿不改设置，精简对白与减弱动态分开处理',()=>{
 const B=require('../saveBook');
 const old=Object.fromEntries(B.fields.map(k=>[k,false]));
 a.deepEqual(B.settings(old),old);
 a.equal(B.settings({...old,fullLaunch:1}),null);
 for(const brief of [false,true])for(const fullLaunch of [false,true]){
  const opts=B.settings({...old,brief,fullLaunch});
  a.equal(opts.fullLaunch,fullLaunch);
  a.equal(lengthMode(opts,0),'full');
  a.equal(lengthMode(opts,2),fullLaunch?'full':'brief');
  opts.steady=true;
  a.equal(lengthMode(opts,0),'skip');a.equal(lengthMode(opts,2),'skip');
  a.equal(lengthMode(opts,2,true),'full')
 }
});
test('潜航仪式 · 三片海域使用原海图，长版和短版都完整经历四个动作',()=>{
 a.deepEqual(Object.keys(headings),Coast.zones);
 for(const z of Coast.zones)for(const brief of [true,false])for(const rate of [12,30,60,120]){
  const run=course(z,brief),legs=new Set(),start=run.state();
  a.equal(start.full,brief?2.92:5.85);
  let last=start;
  for(let i=0;i<=rate*7&&!last.ended;i++){
   const s=run.tick(1/rate);legs.add(s.phase);
   for(const name of ['t','board','sail','leap','under'])a.ok(s[name]>=last[name]&&s[name]<=1);
   a.equal(s.zone,z);last=s
  }
  a.deepEqual([...legs],['board','sail','jump','water','end']);
  a.equal(last.under,1);a.deepEqual(run.tick(10),last);a.equal(run.skip(),false)
 }
 for(const z of ['A','x','__proto__','constructor',''])a.throws(()=>course(z),TypeError)
});
test('潜航仪式 · 切到后台保持在原帧，暂停和跳过不重复进入海底',()=>{
 for(let n=0;n<58;n++){
  const r=course('B');for(let j=0;j<n;j++)r.tick(.1);
  r.pause();const frozen=r.state();a.equal(frozen.paused,true);
  a.deepEqual(r.tick(30),frozen);r.pause(false);
  const time=r.state().age;
  r.tick(-1);r.tick(Infinity);r.tick(NaN);a.equal(r.state().age,time);
  a.ok(r.tick(100).age-time<=.100001);
  if(!r.state().ended)a.equal(r.skip(),true);
  a.equal(r.skip(),false);a.equal(r.state().phase,'end')
 }
});

test('潜航演出 · 实际舞台逐帧渲染，三段音效只响一次，跳过和暂停后只能交接一次',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 let depth=0,stamps=0,sea='',arrivals=0,hero=false,diving=false;
 const sound=[];
 const finite=(...p)=>{if(!p.every(Number.isFinite))throw Error('画布坐标异常')};
 const ctx={save(){depth++},restore(){a.ok(--depth>=0)},translate:finite,scale:finite,rotate:finite,drawImage(_, ...p){finite(...p)},
  createRadialGradient(...p){finite(...p);return {addColorStop(){}}},
  fillRect(...p){stamps++;finite(...p)}
 };
 const canvas=()=>({getContext:()=>ctx});
 const sandbox=vm.createContext({
  document:{createElement:canvas},TideCoast:Coast,
  Art:{person(_,id){if(id==='hero')hero=true},diver(){diving=true},fish(){}},
  paintDiveWater(c,w,{zone}){sea=zone}
 });
 for(const file of ['littoral','launch'])vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),sandbox);
 for(const zone of Object.keys(headings))for(const skip of [false,true]){
  const meter={style:{}},caption={},pause={addEventListener(_,fn){pause.flip=fn}};
  const elements={'canvas':canvas(),'.launch-pause':pause,'.launch-foot i':meter,'.launch-foot span':caption};
  const stage={querySelector:q=>elements[q],classList:{toggle(){}},dataset:{}};
  const overlay={firstElementChild:stage};
  stamps=arrivals=sound.length=0;hero=diving=false;sea='';
  const start=sandbox.TideLaunch.play({zone,day:2,brief:zone==='C',pics:{},overlay,sound:n=>sound.push(n),finish:()=>arrivals++});
  a.match(overlay.innerHTML,/跳过/);a.equal(hero,true);a.equal(stage.dataset.phase,'board');
  pause.flip();a.equal(pause.textContent,'继续');const old=stamps;
  start.tick(1);a.equal(stamps,old);start.keydown({code:'KeyP'});a.equal(pause.textContent,'暂停');
  if(skip)start.keydown({code:'Escape'});
  for(let i=0;i<64;i++)start.tick(.1);
  start.skip();start.tick(1);
  a.equal(arrivals,1);a.equal(depth,0);a.ok(stamps>1000);
  a.equal(diving,!skip);a.equal(sea,skip?'':zone);
  a.deepEqual(sound,skip?['bell','dive']:['bell','horn','dive'])
 }
});
