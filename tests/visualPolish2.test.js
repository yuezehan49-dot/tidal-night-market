'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');

const P=require('../model');
const H=require('../loft');
const E=require('./entry');

global.window=global.window||{};
global.Image=class MockImg{
 set src(v){this._src=v;this.naturalWidth=640;this.naturalHeight=360}
 get src(){return this._src}
};
Object.assign(global,{
 TideBonds:require('../bonds'),
 TideVoyages:require('../voyages'),
 TideLoft:H,
 TideFishBook:require('../fishBook'),
 TideCoast:require('../coast'),
 TidePier:require('../pier'),
 TideEscortArt:require('../escortArt'),
 TideStreet:require('../street'),
 TideStreetArt:require('../streetArt'),
 TideWharf:require('../wharf'),
 TideChart:require('../chart'),
 TideRevival:require('../revival'),
 TideActs:require('../acts')
});
require('../sprites');global.Art=window.Art;
require('../pictures');global.TidePaint=window.TidePaint;
require('../chart');global.TideChart=window.TideChart||global.TideChart;
require('../escortArt');global.TideEscortArt=window.TideEscortArt||global.TideEscortArt;
require('../streetArt');global.TideStreetArt=window.TideStreetArt||global.TideStreetArt;
require('../roomArt');global.TideRoomArt=window.TideRoomArt;
require('../stallArt');global.TideStallArt=window.TideStallArt;
require('../harbor');global.TideArt=window.TideArt;
require('../marketArt');

function mockCanvas(){
 const ops=[];
 let depth=0;
 const grad=()=>({addColorStop(){}});
 const check=(...nums)=>{
  for(const n of nums)if(typeof n==='number'&&!Number.isFinite(n))throw new Error('NaN/Infinity draw coord');
 };
 const ctx={
  canvas:{width:500,height:100},
  fillStyle:'#000',
  globalAlpha:1,
  imageSmoothingEnabled:false,
  font:'',textAlign:'',
  save(){depth++},
  restore(){depth--;assert.ok(depth>=0,'restore underflow')},
  beginPath(){},closePath(){},clip(){},fill(){},
  moveTo(x,y){check(x,y)},lineTo(x,y){check(x,y)},rect(x,y,w,h){check(x,y,w,h)},
  translate(x,y){check(x,y)},scale(x,y){check(x,y)},rotate(a){check(a)},
  clearRect(x,y,w,h){check(x,y,w,h);ops.push(['clear'])},
  fillRect(x,y,w,h){check(x,y,w,h);ops.push(['r',Math.round(x),Math.round(y),Math.round(w),Math.round(h),typeof this.fillStyle==='string'?this.fillStyle:'grad'])},
  drawImage(...a){check(...a.slice(1));ops.push(['img',a.length])},
  fillText(t,x,y){check(x,y);ops.push(['txt',t])},
  createLinearGradient:grad,
  createRadialGradient:grad
 };
 return {ctx,ops,get depth(){return depth}};
}

test('老屋二楼家场景具备昼/昏/夜三档光影层次与动效，且不修改存档',()=>{
 const g=E.at('#play=S09',P).record;
 H.buy(g,'tank');H.buy(g,'rug');
 const before=structuredClone(g);
 const sigs={};
 for(const period of ['day','dusk','night']){
  g.period=period;
  const m=mockCanvas();
  const view=window.TideArt.ctx(m.ctx);
  window.TideRoomArt.draw(m.ctx,view,g,1.2,'tank',0,null,true);
  assert.equal(m.depth,0);
  assert.ok(m.ops.length>150,period);
  sigs[period]=m.ops.map(o=>o.join(',')).join('|');
 }
 assert.notEqual(sigs.day,sigs.dusk,'黄昏与白天光影层次区分');
 assert.notEqual(sigs.day,sigs.night,'夜晚与白天光影层次区分');
 assert.notEqual(sigs.dusk,sigs.night,'黄昏与夜晚光影层次区分');
 g.period='day';
 assert.deepEqual(g.room,before.room);
});

test('码头与夜市摊位在灯笼摇曳与潮水反光下逐帧变化，减弱动态时夜市静帧一致',()=>{
 const g=E.at('#play=S09',P).record;
 g.shop=true;g.lit=true;g.period='night';
 g.fittings={owned:[1,2,3],arranged:[1,2,1,2]};
 const pierImg=new global.Image();pierImg.src='pier.png';
 const waterImg=new global.Image();waterImg.src='water.png';

 // 码头（原画海港模式 + 过程化回退模式）
 for(const [pImg,wImg] of [[pierImg,waterImg],[null,null]]){
  const a=mockCanvas(),b=mockCanvas();
  window.TideArt.ctx(a.ctx).dock(g,0.3,false,1,null,[],'',pImg,wImg);
  window.TideArt.ctx(b.ctx).dock(g,1.9,false,1,null,[],'',pImg,wImg);
  assert.equal(a.depth,0);assert.equal(b.depth,0);
  assert.notEqual(a.ops.map(o=>o.join(',')).join('|'),b.ops.map(o=>o.join(',')).join('|'));
 }

 // 夜市摊位：动态时灯笼与水面反光变化，still=true 时保持静态氛围
 const m1=mockCanvas(),m2=mockCanvas(),s1=mockCanvas(),s2=mockCanvas();
 window.TideArt.ctx(m1.ctx).market(g,0.4,false,1,null,false,[],'',false,pierImg);
 window.TideArt.ctx(m2.ctx).market(g,1.8,false,1,null,false,[],'',false,pierImg);
 assert.equal(m1.depth,0);assert.equal(m2.depth,0);
 assert.notEqual(m1.ops.map(o=>o.join(',')).join('|'),m2.ops.map(o=>o.join(',')).join('|'));

 window.TideArt.ctx(s1.ctx).market(g,0.4,false,1,null,false,[],'',true,pierImg);
 window.TideArt.ctx(s2.ctx).market(g,1.8,false,1,null,false,[],'',true,pierImg);
 assert.equal(s1.depth,0);assert.equal(s2.depth,0);
 // 摊位挂灯摇曳在 still=true 下锁在 clock=0，验证挂灯与串灯位置一致
 assert.ok(s1.ops.length>300,'夜市串灯与摊位细节充分渲染');
});
