'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../playHints');
test('手指或笔切换到点触提示，实体键切回，无关修饰键与网页兼容鼠标事件不抢提示',()=>{
 for(const pointerType of ['touch','pen']){
  assert.equal(H.detect(false,{type:'pointerdown',pointerType}),true)
 }
 assert.equal(H.detect(false,{type:'pointerdown',pointerType:'mouse'}),false);
 assert.equal(H.detect(true,{type:'pointerdown',pointerType:'mouse'}),true);
 for(const code of ['Enter','Escape','KeyA','Digit1','Space','Tab','Backspace','ArrowLeft','Slash']){
  const e={type:'keydown',code};
  assert.equal(H.detect(true,e),false);
  for(const k of ['metaKey','altKey','ctrlKey','repeat'])assert.equal(H.detect(true,{...e,[k]:true}),true)
 }
 assert.equal(H.detect(true,{type:'keydown',code:'ShiftLeft'}),true)
});
const hint=(s={},overrides={})=>H.dive({touch:true,sold:0,stock:0,n:0,cap:'原提示',verb:'出招',nearby:null,s:{weapon:1,depth:4,near:0,...s},...overrides});
test('首桶先够一尾可返港，第二尾即可再交，已知鱼种、追鱼、木梯、第二次供货各有点触提示',()=>{
 assert.deepEqual(hint(),{cap:'银鳞鱼亮了 · 点下方收网',verb:'收网'});
 assert.match(hint({near:-1}).cap,/点鱼追过去/);assert.match(hint({near:1}).cap,/鱼身亮了/);
 assert.match(hint({mark:{id:1}}).cap,/按住收网/);
 assert.match(hint({mark:{id:1},markReady:true}).cap,/点收网/);
 assert.match(hint({atPier:true}).cap,/木梯/);
 assert.match(hint({},{n:1}).cap,/可返港或再捕一尾/);
 assert.match(hint({},{n:2}).cap,/够交两次/);assert.match(hint({},{n:1,stock:1}).cap,/够交两次/);
 assert.match(hint({},{sold:1}).cap,/学菜/);
 assert.equal(hint({},{sold:2}).cap,'原提示');
 assert.equal(hint({lampNear:true}).verb,'捞鱼灯');assert.equal(hint({chestNear:true}).verb,'开宝箱')
});
test('剧情、救鱼、蓄力、抛网和键盘输入不被第一桶鱼的提示覆盖，导航仍可停止或继续',()=>{
 const orig={cap:'原提示',verb:'出招'};
 for(const key of ['guard','rescue','charging','winding','hand'])assert.deepEqual(hint({[key]:true}),orig);
 assert.deepEqual(hint({},{touch:false}),orig);assert.deepEqual(hint({},{nearby:{k:'king'}}),orig);
 for(const [before,after] of [['E 沿木梯回港','点此沿木梯回港'],['备菜 · 下一尾 F','点此追下一尾'],['到净海点 · 下一处 F','点此去下一处'],['净海 · 停止 F','点此停下'],['晚霞鲷 · 6 米　停止 F','点此停下'],['交一尾鱼即可 · R 返港','看潜点图'],['↑ 木梯回港　前往 F','点此前往']]){
  assert.ok(H.heading(before).includes(after),before);
  assert.doesNotMatch(H.heading(before),/[REF]/)
 }
});
test('手记、潜点和救援的按键操作能换成对应触摸动作，原话保持原样',()=>{
 const clues=['按 R 带回收获。','按 R 返港，再打开委托簿领取酬金。','下水按空格释放潮波，收走破网，带鱼返港。','游到鱼身发亮，按空格收网。按 R 带着鱼回港。','找发亮的银鳞鱼，靠近按空格。','按 Q 切到声波炮','刺豚 · 按 Q 换鱼叉','靠近水底发光的鱼灯后按空格。','按 N 查看今日差事，M 打开海图。','按 E 或点右上木梯回港。'];
 for(const line of clues){assert.doesNotMatch(H.task(line),/按空格|按 [QERMN]/);assert.match(H.task(line),/点/)}
 assert.equal(H.task('老板，就一条鱼，你收吗？'),'老板，就一条鱼，你收吗？')
});
test('断链打开对白后松手不漏读，旧页按下不点到新页，下一次正常触摸立即翻页',()=>{
 const gate=H.presses(),button={},story={},next={},finger={pointerId:3,detail:1};
 gate.down(finger,button);assert.equal(gate.click(finger,story),false);
 gate.down(finger,story);assert.equal(gate.click(finger,story),true);
 assert.equal(gate.click(finger,story),false);
 gate.down(finger,story);assert.equal(gate.click(finger,next),false);
 gate.down(finger,next);assert.ok(gate.click(finger,next));
 assert.ok(gate.click({detail:0,pointerId:-1},next));
 gate.down(finger,null);assert.equal(gate.click(finger,next),false)
});
test('双指按键分开核对，取消、无前导事件和旧版鼠标 click 也不误翻',()=>{
 const gate=H.presses(),a={},b={},left={pointerId:4,detail:1},right={pointerId:17,detail:1};
 gate.down(left,a);gate.down(right,b);
 assert.equal(gate.click(left,b),false);assert.ok(gate.click(right,b));
 gate.down(left,a);gate.cancel(left);assert.equal(gate.click(left,a),false);
 gate.down(left,a);assert.ok(gate.click({detail:1},a));
 gate.down(left,a);assert.equal(gate.click({detail:1},{}),false)
});
test('航图、出海和通关通知在触屏下使用画面上的功能名称，二次格式化不改变内容',()=>{
 const messages=[
  ['M 看群岛海图，N 接今日差事，J 重温散席。','重温散席'],
  ['按 N 接差事，M 看海图，按 J 到归宿页重温散席。','重温散席'],
  ['带青色星光的回游鱼 · 等队形靠拢时按 C','取景'],
  ['已备齐 4 尾 · 可按 R 返港','点返港'],
  ['回港按 C 查看','手记'],
  ['刺豚摆好了姿势 · 按 K 或 C 拍照','取景'],
  ['游向 44 米 · 按 F 或手动游动可接管','点水面'],
  ['本区已清空 · 返港后按 I 查看','海域手记'],
  ['还差 2 尾 · F 追银鳞鱼，G 看清单','点航向'],
  ['接雨盆变成葱盆。按 U 上二楼剪葱。','上二楼']
 ];
 for(const [msg,key] of messages){
  const copy=H.notice(msg);assert.ok(copy.includes(key),copy);assert.doesNotMatch(copy,/[A-Z]/);assert.equal(H.notice(copy),copy)
 }
 assert.equal(H.notice('银鳞鱼 +1 · 经验 +2'),'银鳞鱼 +1 · 经验 +2');
 for(const h of ['返港 · 前往船坞','返港挂起鱼灯','潮波已释放 · R 返港','已办妥 · R 返港交委托']){
  assert.match(H.heading(h),/右上返港/);assert.match(H.heading(h),/点此看图/)
 }
});

test('简洁模式的触控说明指向工具或菜单中能实际找到的入口，切回展开恢复直达提示',()=>{
 const cases=[
 ['巨鱼与你同游。F 跟灯净海，C 取景。','水下相机'],
 ['刺豚摆好了姿势 · 按 K 或 C 拍照','工具'],
 ['带青色星光的回游鱼 · 等队形靠拢时按 C','水下相机'],
 ['M 看群岛海图，N 接今日差事，J 重温散席。','菜单'],
 ['按 N 接差事，M 看海图，按 J 到归宿页重温散席。','菜单'],
 ['按 X 查看','净海路线'],['回港按 C 查看','图鉴'],['按 N 查看今日差事，M 打开海图','菜单']
 ];
 for(const [before,want] of cases){
  const t=H.notice(before,true);
  assert.ok(t.includes(want),t);assert.equal(H.notice(t,true),t);assert.doesNotMatch(t,/[A-Z]/)
 }
 for(const before of ['巨鱼同游 · 试试取景 C','自由探索 · M 潜点图','银鳞鱼 6 尾 C 取景 · 停 F']){
  assert.match(H.heading(before,true),/工具/);assert.doesNotMatch(H.heading(before,true),/[A-Z]/)
 }
 assert.equal(H.notice('队形靠拢时按 C',false),'队形靠拢时点取景')
})

function mixed(){
 const calls={},timers=new Map();
 let style,serial=0;
 const button={closest:()=>button},sea={closest:()=>null},out={closest:()=>button};
 const source={matchMedia:()=>({matches:false}),navigator:{maxTouchPoints:0},
  addEventListener:(name,fn)=>{calls[name]=fn},
  setTimeout:fn=>{timers.set(++serial,fn);return serial},
  clearTimeout:key=>timers.delete(key)};
 const touched=H.bind({contains:t=>t!==out,classList:{toggle:(c,v)=>{style=v}}},source);
 const send=(type,args={})=>calls[type]({type,pointerId:6,detail:1,target:button,pointerType:'touch',...args});
 const tick=()=>[...timers.values()].forEach(fn=>fn());
 return {style:()=>style,send,touched,tick,sea,timers}
}
test('键盘转触屏或笔时，第一下在原按钮抬手再放大，键盘与第二根手指不冒领点击',()=>{
 for(const pointerType of ['touch','pen']){
  const {style,send,touched,timers}=mixed();
  assert.equal(style(),false);send('pointerdown',{pointerType});
  assert.equal(style(),false);assert.equal(touched(),true);
  send('pointerup',{pointerId:9});send('click',{pointerId:9});assert.equal(style(),false);
  send('pointerup');assert.equal(style(),false);assert.equal(timers.size,1);
  send('click',{detail:0});assert.equal(style(),false);
  send('click',{pointerId:pointerType==='pen'?0:6});assert.equal(style(),true);
  assert.equal(timers.size,0);send('keydown',{code:'KeyQ'});
  assert.equal(touched(),false);assert.equal(style(),false)
 }
});
test('拖走、取消、失焦以及重新按键均能解除触摸布局等待，海面触摸立即切换',()=>{
 const {style,send,touched,tick,sea,timers}=mixed();
 send('pointerdown');tick();assert.equal(style(),false);
 send('pointerup');tick();assert.equal(style(),true);assert.equal(timers.size,0);
 for(const event of ['pointercancel','blur']){
  send('keydown',{code:'Enter'});send('pointerdown');assert.equal(style(),false);
  send(event);assert.ok(style())
 }
 send('keydown',{code:'KeyZ'});send('pointerdown');send('pointerup');
 send('keydown',{code:'KeyA'});tick();assert.equal(touched(),false);assert.equal(style(),false);
 send('pointerdown',{target:sea});assert.ok(style())
});

test('家里还有鱼时空篓不催捕，跟着试算下海时保留当前动作',()=>{
 assert.match(hint({},{stock:1}).cap,/家里已有一尾/);
 assert.match(hint({},{stock:2}).cap,/家里够交两次/);
 assert.match(hint({},{stock:1,sold:1}).cap,/返港交鱼学菜/);
 assert.equal(hint({pierGoal:{id:'both'}},{stock:4,sold:1}).cap,'原提示');
 assert.match(hint({mark:{id:1}},{stock:1,sold:1}).cap,/按住收网/)
})
