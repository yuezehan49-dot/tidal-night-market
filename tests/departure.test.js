'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),N=require('../neighbors'),D=require('../departure'),S=require('../passage'),R=require('../diveLog');
const H=require('./revivalFixture');
require('./checkpoints');
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const gate=(g,plan)=>({...S.at('departure'),spot:{zone:'dock',x:g.x,floor:''},plan});
const stage=n=>read(TideReview.make(n,P));
function first(){
 const g=stage(0);
 Object.assign(g,{period:'dusk',stock:[3,1,0,0],visits:1,said:['1.1','1.2']});
 P.sell(g,1);return read(g)
}
function round(g,p){
 const before=JSON.stringify(g),resume=read({...g,passage:p});
 a.deepEqual(resume.passage,p);a.deepEqual(read(resume),resume);
 a.equal(before,JSON.stringify(g));return resume
}
test('临行前的街坊 · 第一晚下海和睡觉的选择在两段对话前、中、后都能接回',()=>{
 for(const step of ['dive','rest'])for(const reverse of [false,true])for(const pick of [0,1]){
  const g=first(),plan=D.plan(g,P,step,false,step==='dive'?-1:'scene1C');
  a.deepEqual(plan.offers,['1A','1B']);
  const before=round(g,gate(g,plan));
  a.equal(S.position(before,P),'临行 · '+(step==='rest'?'睡到明早':'明早下海'));
  if(step==='rest')a.equal(D.detail(g,P,plan),'醒来去见老食客');
  for(const id of reverse?plan.offers.slice().reverse():plan.offers){
   const parent={...S.at('shoreShort',{brief:reverse}),spot:{zone:'market',x:g.x,floor:id==='1B'?'down':''},plan};
   for(const part of ['lines','choose','reply']){
    if(part==='reply')a.ok(N.award(g,id,pick));
    const p={...parent,side:S.sideCut(g,parent,id,part,0,P.fish)};
    a.equal(S.position(round(g,p),P),N.notes[id][3]);
    a.equal(p.plan.goal,step==='rest'?'scene1C':-1)
   }
   a.equal(N.award(g,id,pick),false);
   const h=round(g,gate(g,plan));
   a.equal(h.day,1);a.equal(h.period,'dusk');a.equal(h.coins,before.coins);a.deepEqual(h.stock,before.stock)
  }
  a.deepEqual(N.farewell(g,step),[]);a.deepEqual(plan.offers,['1A','1B'])
 }
});
test('折饭补屋与现金修两层 · 听完老陈仍需确认，存读不收材料也不提前开张',()=>{
 for(const [step,barter] of [['home',true],['home',false],['shop',false]]){
  const g=step==='home'?stage(3):stage(1);
  if(step==='shop'){g.coins=100;a.ok(P.build(g,'home'))}
  g.period='day';
  const plan=D.plan(g,P,step,barter),fee=barter?P.roofTerms.materials:P.cost[step];
  a.deepEqual(plan.offers,['2A']);a.ok(N.award(g,'2A',1));
  const h=round(g,gate(g,plan)),coins=g.coins;
  a.equal(h.coins,coins);a.equal(h[step],false);a.equal(h.roof,null);h.passage=null;
  a.ok(P.build(h,step,barter));a.equal(P.build(h,step,barter),false);
  a.equal(h.coins,coins-fee);a.equal(!!h.roof,barter);
  a.throws(()=>read({...h,passage:gate(h,plan)}))
 }
});
test('临行下潜 · 补饭盒、目标鱼、预约、升级、净海、旧街证物、鱼款与海中见面都沿用玩家选择',()=>{
 const g=first();
 const goals=[-2,-1,0,1,2,3,{lunch:true},{supply:0},{supply:3},{recipe:'chest'},{recipe:'king'},{migration:true},
  ...N.water.map(meet=>({meet})),{clue:'lamp',caseTrip:'letter'},{clue:'turtle',caseTrip:'letter'},{clue:'king',caseTrip:'rescued'},
  {clue:'buckle',caseTrip:'buckle'},{clue:'giant',caseTrip:'rescued'},{pierGoal:{id:'shop',keep:true}},{pierGoal:{id:'both',keep:false}},
  {upgrade:3,rescue:'giant',first:-1,order:false},{upgrade:2,rescue:'puffer',first:1,order:false},{upgrade:3,rescue:'',first:0,order:true}];
 for(const q of goals){
  const p=D.plan(g,P,'dive',false,q);
  const h=round(g,gate(g,p));
  a.deepEqual(D.wanted(h,h.passage.plan),q);
  if(q!==-1)a.ok(D.detail(h,P,p))
 }
 a.equal(D.plan(g,P,'dive',false,{pierGoal:null}).goal,-1);
 a.equal(D.plan(g,P,'dive',false,{upgrade:3,rescue:'giant',order:false}).goal.first,-1)
});
test('临行去旧落点 · 书签只用原航迹时刻，重建位置与连续回放一致',()=>{
 const g=H.get('#play=S03'),t=g.traces.D.points.at(-1)[0]*.377;
 a.ok(N.farewell(g,'dive').length);
 const trace=R.anchor(g.traces.D,t),p=D.plan(g,P,'dive',false,{trace,at:t});
 a.deepEqual(p.goal,{at:t});
 const h=round(g,gate(g,p));
 a.deepEqual(D.wanted(h,h.passage.plan),{trace,at:t});
 for(const at of [-1,g.traces.D.points.at(-1)[0]+1,NaN,'1'])a.throws(()=>D.read(g,P,{...p,goal:{at}}))
});
test('临行记录必须对应当天能遇到的人，改日期、换故事、重复、漏项、跨场景都无效',()=>{
 const g=first(),p=D.plan(g,P,'dive',false,-1),m=gate(g,p);
 for(const v of [{day:2},{period:'day'},{step:'home'},{step:'x'},{barter:true},{offers:[]},{offers:['1A']},{offers:['1B','1A']},
  {offers:['1A','1A']},{offers:['1A','4C']},{offers:['toString']},{action:'see'}])
  a.throws(()=>read({...g,passage:{...m,plan:{...p,...v}}}));
 for(const v of [{brief:true},{page:1},{step:'room'},{spot:null},{spot:{...m.spot,floor:'down'}},{plan:null},{lunch:{choice:-1,day:1}}])
  a.throws(()=>read({...g,passage:{...m,...v}}));
 const h=stage(3);h.period='day';h.lampsAt=h.day-1;
 if(!h.said.includes('2.3'))h.said.push('2.3');
 const panel=gate(h,D.plan(h,P,'home',true));
 a.throws(()=>read({...h,passage:{...panel,step:'shoreShort',side:{id:'2C',part:'lines',page:0}}}));
 a.throws(()=>read({...h,coins:15,passage:panel}));
 a.throws(()=>read({...g,period:'day',day:2,passage:m}))
});
test('不读任意脚本、航迹坐标、目标字符串或不可用的修缮选项',()=>{
 const g=first(),p=D.plan(g,P,'dive',false,0),rest=D.plan(g,P,'rest',false,'');
 for(const goal of [-3,4,1.1,'0',null,[],{}, {at:0},{trace:{x:1,y:2}}, {meet:'1B'},{recipe:'win'},{pierGoal:{id:'crew',keep:true}},
  {pierGoal:{id:'tank',keep:1}},{lunch:true,action:'step'},{upgrade:2,rescue:'giant',first:0,order:false},{supply:-1},
  {clue:'giant',caseTrip:'buckle'},{clue:'king',caseTrip:'constructor'},{migration:1}])
  a.throws(()=>read({...g,passage:gate(g,{...p,goal})}));
 for(const goal of ['constructor','toString','scene5A','fish/32','fish/-1','fish/012',{},'scene4C'])
  a.throws(()=>read({...g,passage:gate(g,{...rest,goal})}));
 for(const goal of ['scene1C','goal','fish/0','fish/31','stock','deep','letters'])a.equal(round(g,gate(g,D.plan(g,P,'rest',false,goal))).passage.plan.goal,goal)
});
