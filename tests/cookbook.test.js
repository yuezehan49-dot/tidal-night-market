'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),C=require('../cookbook'),R=require('../regulars'),A=require('../acts'),Shop=require('../counter');
global.window={};require('../story');require('../drama');require('./checkpoints');
const full=A.expanded(window.TideStory,window.TideDrama);
const game=i=>TideReview.make(i,P);
test('六张食谱依据真实学菜、图纸、海王和饭盒进度给出引导，待学菜不能试做',()=>{
 const g=P.newGame();
 for(let i=0;i<6;i++){
  const v=C.card(g,i);assert.equal(v.known,false);assert.equal(v.ready,false);assert.ok(v.link.hint.length);
  assert.equal(C.trial(g,i,0,{quality:2,taste:'light'}),null)
 }
 assert.equal(C.card(g,2).link.spot,'chest');assert.notEqual(C.card(g,3).link.spot,'king');
 g.sold=2;assert.ok(C.card(g,0).known);assert.equal(C.card(g,0).ready,false);
 assert.ok(C.trial(g,0,3,{quality:3,taste:'light'}).matched);
 const shop=game(3);assert.equal(C.card(shop,4).link.spot,'guest');
 const past=game(4);assert.equal(C.card(past,3).link.spot,'king');
 const missed=game(10);assert.equal(C.card(missed,4).link.spot,'shop');
 missed.ginger=true;assert.ok(C.card(missed,4).known);
 for(const i of [-1,6,1.4,undefined,'3'])assert.equal(C.card(shop,i),null)
});
test('每道菜的三星和最低估价与实际出菜一致，试做不扣预订鱼、添葱或增加明日预约',()=>{
 for(const dish of [0,1,2,3,4,5])for(const taste of ['light','spicy'])for(const quality of [1,2,3])for(const herbs of [0,1,2]){
  const g=game(16);g.room.herbs=herbs>0?1:0;g.neighbors.herb=herbs===2?1:0;
  const before=JSON.stringify(g),q=C.card(g,dish,3),who=dish===5?4:g.served%4;
  assert.ok(q.ready);assert.equal(q.guest,R.patrons[who]);
  assert.equal(q.fish,dish>=1&&dish<=3?dish:3);
  const {bill,matched,missed}=C.trial(g,dish,3,{quality,taste});
  assert.equal(JSON.stringify(g),before);
  const plate=R.serve(g,P,who,dish,q.fish,quality,taste);
  assert.equal(plate.earned,bill.earned);assert.equal(plate.matched,matched);
  assert.equal(plate.earned+missed,q.top.earned);assert.equal(q.top.earned-q.low.earned,20);
  assert.equal(q.top.herbs,herbs?5:0);assert.equal(g.room.herbs,herbs===2?1:0);
  assert.equal(matched,taste===q.guest.fav)
 }
});
test('家常菜能指定尚未捕到的鱼来练手，正式出菜仍需库存并标记预留',()=>{
 const g=game(16);
 g.regulars[0].order={day:g.day,dish:0,fish:0};g.stock=[1,0,2,1];
 const q=C.card(g,0);assert.equal(q.fish,Shop.ingredient(g,0).used);assert.equal(q.fish,2);
 assert.equal(q.held,false);assert.ok(C.card(g,0,0).held);assert.equal(C.card(g,0,0).stock.held[0],1);
 const f=C.card(g,0,1);assert.ok(f.known);assert.equal(f.available,false);assert.equal(f.ready,false);assert.equal(f.fish,1);
 const before=JSON.stringify(g);
 assert.ok(C.trial(g,0,1,{quality:1,taste:'spicy'}));
 assert.equal(P.serve(g,0,1,3,'spicy','light'),null);
 assert.equal(JSON.stringify(g),before);
 assert.equal(C.card(g,1,2).fish,1);assert.equal(C.card(g,1,2).available,false);
 for(const result of [null,{quality:0,taste:'light'},{quality:4,taste:'light'},{quality:3,taste:'cold'}])assert.equal(C.trial(g,0,1,result),null)
});
test('开张第一单保留菜和原料，墨汁面去掉鱼皮评价，十顿煎鱼的约定原样保留',()=>{
 const id='2.1-先开摊';
 for(const [dish,fish] of [[2,2],[0,0],[0,1],[0,2],[0,3]]){
  const g=game(1);g.chest=true;g.stock=[3,3,3,3];assert.ok(P.build(g,'shop'));
  assert.ok(R.serve(g,P,0,dish,fish,3,'light'));assert.ok(P.canBarter(g));
  const plate={dish,fish};assert.deepEqual(g.openingPlate,plate);
  assert.ok(R.serve(g,P,1,0,3,1,'light'));
  const read=P.readProgress(g);assert.deepEqual(read.openingPlate,plate);
  const live=A.lineGroup(full,id,0,undefined,'',plate);
  assert.deepEqual(A.recollection(full,id,read,P),live);
  assert.equal(live[0][1].includes('鱼皮'),fish!==2);
  assert.ok(live[4][1].includes('十顿葱香煎鱼'));
  assert.ok(full[id][0][1].includes('鱼皮'))
 }
});
test('旧档只在能确认第一单时恢复信息，拒绝与鱼种、食谱、出菜记录冲突的首单',()=>{
 const g=game(1);g.chest=true;g.stock[2]=1;P.build(g,'shop');P.serve(g,2,2,3,'light','light');
 delete g.openingPlate;assert.deepEqual(P.readProgress(g).openingPlate,{dish:2,fish:2});
 for(const [dish,fish] of [[2,1],[1,1],[2,5],[-1,0],[6,1],[2,null],[2,1.5]]){
  assert.throws(()=>P.readProgress({...g,openingPlate:{dish,fish}}))
 }
 P.serve(g,0,0,3,'light','light');assert.equal(P.readProgress(g).openingPlate,null);
 assert.throws(()=>P.readProgress({...P.newGame(),openingPlate:{dish:0,fish:0}}))
});

const Shift=require('../living');
test('六班头盘的味道、星章、收入与正式出菜完全一致，试做对鱼货和当班没有副作用',()=>{
 for(let day=0;day<6;day++)for(const taste of ['light','spicy'])for(const quality of [1,2,3])for(const herbs of [0,1,2]){
  const g=game(10);
  for(let k=0;k<day;k++){Shift.finish(g,'A',3);P.sleep(g)}
  g.room.herbs=+!!herbs;g.neighbors.herb=+(herbs===2);
  const snapshot=JSON.stringify(g),v=C.headline(g),menu=Shift.menu(g,P);
  assert.equal(v.i,[1,3,0,0,5,2][day]);assert.equal(menu.fish,v.fish);
  assert.equal(v.guest.fav,['light','light','spicy','light','spicy','spicy'][day]);
  assert.equal(v.guest.name,menu.client);assert.equal(v.guest.id,menu.role);
  assert.ok(v.guest.request.includes(v.guest.fav==='light'?'清淡':'香辣'));
  const p=C.previewHeadline(g,v.fish,{quality,taste});
  assert.equal(snapshot,JSON.stringify(g));
  const bill=P.serve(g,v.i,v.fish,quality,taste,menu.fav,false,menu.omitHerbs);
  if(day===2){assert.equal(v.name,'免葱煎鱼');assert.equal(bill.herbs,0);assert.equal(g.room.herbs,+!!herbs);assert.equal(g.neighbors.herb,+(herbs===2))}
  else assert.equal(bill.herbs,herbs?5:0);
  const shift=Shift.finish(g,'A',Shift.scoreDish(quality,bill.matched));
  assert.equal(bill.earned,p.bill.earned);assert.equal(shift.rating,p.rating);
  assert.equal(shift.payment,p.payment);assert.equal(p.total,g.coins-JSON.parse(snapshot).coins);
  assert.equal(v.maximum,p.total+p.missed);assert.equal(v.maximum-v.minimum,30);
  assert.ok(p.total>=v.minimum&&p.total<=v.maximum);
  assert.equal(C.headline(g),null);assert.equal(C.previewHeadline(g,v.fish,{quality,taste}),null);
 }
});
test('头盘避让预订、空仓仍可试做，缺图纸适配煎鱼且不开放未走的归宿',()=>{
 const g=game(10);
 assert.equal(C.headline(P.newGame()),null);
 g.endings=['B'];g.route='B';assert.equal(C.headline(g),null);
 g.endings.push('A');g.stock.fill(0);assert.equal(C.headline(g).ready,false);
 assert.equal(C.previewHeadline(g,1,{taste:'light',quality:3}).total,81);
 for(const result of [null,{quality:0,taste:'light'},{quality:4,taste:'spicy'},{quality:3,taste:'warm'}])assert.equal(C.previewHeadline(g,1,result),null);
 for(let i=0;i<5;i++){Shift.finish(g,'A',1);P.sleep(g)}
 g.chest=false;g.regulars[0].order={day:g.day,dish:0,fish:0};g.stock=[1,0,2,0];
 assert.equal(C.headline(g).i,0);assert.equal(C.headline(g).fish,2);assert.equal(Shift.menu(g,P).fish,2);
 assert.ok(C.headline(g,0).held);assert.equal(C.headline(g,1).ready,false);
 assert.equal(C.headline(g,3).available,false);assert.equal(C.headline(g,2).ready,true)
});

test('六张食谱的来源都可阅读，备菜来源参数不覆盖学法',()=>{
 const g=P.newGame();
 for(const source of ['', 'A','D2']){
  const hints=P.food.map((_,i)=>C.card(g,i,-1,source).source);
  assert.deepEqual(hints,['给老摊主交两次鱼','自家摊位开张一次','取回沉船宝箱里的图纸','到浅海拜访海王','替船工父子捎话','自家摊位开张一次'])
 }
});
test('红棚菜牌在 90 个起点与烹饪核对一致，缺鱼、余鱼、预订、来客按选定鱼货刷新',()=>{
 const E=require('./entry');
 for(const {code} of E.list(P)){
  const g=E.at('#play='+code,P).record,copy=structuredClone(g);
  for(const choice of [-1,0,1,2,3,4]){
   const b=C.board(g,choice),open=P.recipes(g);
   assert.equal(b.current,Shop.ingredient(g,0,choice).used);
   assert.deepEqual(b.held,Shop.pantry(g).held);
   assert.equal(b.dishes.length,6);assert.deepEqual(b.dishes.map(q=>q.known),open.slice().sort((a,b)=>Number(b)-Number(a)));
   for(const q of b.dishes){
    const a=Shop.ingredient(g,q.i,choice);
    assert.equal(q.available,a.enough);assert.equal(q.held,a.held);
    if(q.available)assert.equal(q.fish,a.used);
    assert.equal(q.known,open[q.i]);
    assert.equal(q.guest,R.patrons[q.i===5?4:g.served%4]);assert.equal(q.top.base,P.menuPrice(g,q.i))
   }
  }
  assert.deepEqual(g,copy)
 }
})

test('头盘轮值的食客、试做和上菜角色与当期晚报相符，第四班木匠穿围裙',()=>{
 const L=require('../living'),g=game(10);
 const roster=['girl','chef','girl','carpenter','aunt','chef'];
 for(let n=0;n<12;n++){
  const m=L.menu(g,P),v=C.headline(g);
  assert.equal(m.role,roster[n%6]);assert.equal(v.guest.id,m.role);
  assert.equal(v.guest.role,A.roles[m.client]);assert.equal(v.guest.name,m.client);
  const r=L.finish(g,'A',3);
  assert.ok(r.article.lines.some(([who])=>who===v.guest.name));
  P.sleep(g);
 }
});
