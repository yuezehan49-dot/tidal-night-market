'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const H=require('../houseWalk'),P=require('../model'),Safe=require('../safeHome'),Decor=require('../loft'),E=require('./entry');
const Input=require('../playHints'),Controls=require('../controls');
test('住处 · 只改房内横坐标，逐帧走到两端，外面的港口坐标与家具存档不变',()=>{
 const g=E.coast('#tune=home',P).record,before=structuredClone(g);
 for(const fps of [15,30,60,120]){
  const p=H.start(),m=H.motion(p);
  m.press('KeyA',-1);for(let i=0;i<fps*3;i++)m.tick(1/fps);
  a.equal(p.x,H.left);a.equal(p.dir,-1);a.equal(p.walking,false);
  m.release('KeyA');m.press('ArrowRight',1);m.press('ShiftLeft',0);
  for(let i=0;i<fps*3;i++)m.tick(1/fps);
  a.equal(p.x,H.right);a.equal(p.dir,1);a.ok(!('y' in p));a.deepEqual(g,before)
 }
});
test('住处 · 点地面不越界不抖动，楼上六件家具和楼下五处设施全能走到',()=>{
 const g=E.coast('#tune=home',P).record;
 for(const group of [Safe.downstairsSpots(g),Object.values(Decor.catalogue)]){
  const p=H.start(),m=H.motion(p);
  for(const place of group){
   m.aim(place.x);for(let n=0;n<66&&p.goal!=null;n++)m.tick(.075);
   a.equal(p.x,place.x);a.equal(p.goal,null);a.equal(H.nearest(p.x,group),place);
   m.tick(.016);a.ok(!p.walking)
  }
  m.aim(-50);a.equal(p.goal,H.left);m.aim(9000);a.equal(p.goal,H.right);
  m.aim(NaN);a.equal(p.goal,H.right)
 }
});
test('住处 · 多指松开按各自方向处理，实体键接管点地，后台与家具面板无粘键',()=>{
 const p=H.start(),m=H.motion(p);m.aim(540);m.tick(.06);const first=p.x;
 m.press(3,-1);m.press(5,1);m.tick(.05);a.equal(p.x,first);
 m.release(5);m.tick(.05);a.ok(p.x<first);a.equal(p.goal,null);
 m.cancel();const stopped=structuredClone(p);
 m.tick(19);m.release(3);a.deepEqual(p,stopped);
 m.press(6,-1);m.release(6,true);a.deepEqual(p,stopped);
 m.press('KeyD',1);m.release('KeyD');a.ok(p.x>stopped.x);
 m.aim(41);m.cancel();a.ok(!p.walking);a.equal(p.goal,null)
});
test('住处 · 横屏和竖屏旋转的地面落点相同，按键命中附近一件家具',()=>{
 const pos=Controls.local({left:20,top:5,width:640,height:360},495,256,false);
 const turned=Controls.local({left:20,top:5,width:360,height:640},129,480,true);
 a.equal(pos.x,turned.x);a.equal(pos.x*640,475);
 a.equal(H.nearest(pos.x*640,Object.values(Decor.catalogue)),Decor.catalogue.mail);
 a.equal(H.nearest(310,[{x:120},{x:520}]),null)
});
test('输入布局 · 窄桌面、宽手机、触屏笔记本按硬件和实际操作切换，不按窗口宽度猜测',()=>{
 const callbacks={},matches={'(pointer:fine)':true,'(pointer:coarse)':false,'(hover:hover)':true};
 const instance={innerWidth:420,navigator:{maxTouchPoints:10},addEventListener:(k,f)=>{callbacks[k]=f},
  matchMedia:q=>({get matches(){return matches[q]},addEventListener(){}})};
 let touch;
 const root={classList:{toggle:(k,v)=>{if(k==='touch-hints')touch=v}},contains:()=>false};
 Input.bind(root,instance);a.equal(touch,false);
 for(const width of [312,1536,480,752]){
  instance.innerWidth=width;callbacks.resize();a.equal(touch,false)
 }
 matches['(pointer:fine)']=false;matches['(pointer:coarse)']=true;callbacks.orientationchange();a.equal(touch,true);
 callbacks.keydown({type:'keydown',code:'KeyD'});a.equal(touch,false);callbacks.resize();a.equal(touch,false);
 callbacks.pointerdown({type:'pointerdown',pointerType:'touch'});a.equal(touch,true);
 callbacks.pointerdown({type:'pointerdown',pointerType:'mouse',isTrusted:true,sourceCapabilities:{firesTouchEvents:true}});a.equal(touch,true);
 callbacks.pointerdown({type:'pointerdown',pointerType:'mouse',isTrusted:true});a.equal(touch,false)
});
