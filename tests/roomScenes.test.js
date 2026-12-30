'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),SH=require('../safeHome'),H=require('../loft'),E=require('./entry');
global.window={};
global.Image=class{naturalWidth=0};
Object.assign(global,{TideBonds:require('../bonds'),TideVoyages:require('../voyages'),TideLoft:H,TideFishBook:require('../fishBook')});
require('../sprites');global.Art=window.Art;
require('../roomArt');
const room=window.TideRoomArt;
function home(){
 const g=E.at('#play=S09',P).record;
 for(const id of ['tank','rug','frame','mail']){H.buy(g,id);H.mark(g,id)}
 return g
}
function render(g,id,clock,still=false){
 const ops=[];let depth=0;
 const measure=kind=>(...values)=>{
  if(values.some(x=>typeof x==='number'&&!Number.isFinite(x)))throw Error(id+' 有无效坐标');
  ops.push([kind,...values])
 };
 const view={r:measure('r'),light:measure('light'),star:measure('star')};
 const c={save(){depth++},restore(){a.ok(--depth>=0)},beginPath(){},clip(){},rect:measure('clip'),translate:measure('move'),
  scale:measure('scale'),rotate:measure('turn'),fillRect:measure('fill')};
 room.scene(c,view,g,{room:id,clock,still});
 a.equal(depth,0);a.ok(ops.length>80,id);
 return ops
}
test('二楼十幕每帧绘制都有完整的坐标和成对的画布变换，减弱动态时保持静帧',()=>{
 const g=home(),old=structuredClone(g),ids=SH.roomMemories(g).map(it=>it.id);
 a.equal(ids.length,10);
 for(const id of ids){
  for(let i=0;i<60;i++)render(g,id,i/24);
  a.deepEqual(render(g,id,0,true),render(g,id,33,true));
 }
 a.deepEqual(g,old)
});
test('阿葱抓手、拍铅笔和竖耳的中间帧可区分，回看不会在已经取空的鱼缸里放鱼',()=>{
 const g=home(),old=structuredClone(g);
 const at=id=>[0,.41,.82,1.17,1.45,2.8].map(t=>render(g,id,t));
 const [catchHand,pencil,ear]=['pet1','pet2','pet3'].map(at);
 const hand=frame=>frame.some(op=>op.at(-1)==='#49b7d7');
 a.ok(!hand(catchHand[0])&&hand(catchHand[2])&&!hand(catchHand.at(-1)));
 const turns=frame=>frame.filter(op=>op[0]==='turn').map(op=>op[1]);
 a.notDeepEqual(turns(pencil[0]),turns(pencil[4]));a.equal(turns(pencil[0]).length,2);
 a.notDeepEqual(ear[0],ear[2]);
 const empty=render(g,'tank',.5);a.ok(H.fish(g,3,true));const full=render(g,'tank',.5);
 a.notDeepEqual(full,empty);a.ok(H.fish(g,3,false));a.deepEqual(render(g,'tank',.5),empty);
 a.deepEqual(g.room,old.room);a.deepEqual(g.stock,old.stock)
});
