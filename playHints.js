/* 提示跟随实际输入方式。显示摇杆是独立偏好，混合设备仍可随时拿起键盘。 */
((host)=>{
'use strict';
function detect(before,e){
 if(e.type==='pointerdown')return e.pointerType==='touch'||e.pointerType==='pen'?true:before;
 if(e.type!=='keydown'||e.metaKey||e.altKey||e.ctrlKey||!e.code||e.repeat)return before;
 return /^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space|Enter|Escape|Tab|Backspace|Slash)$/.test(e.code)?false:before
}
// 触摸按下可立即打开对话。浏览器把松手合成为 click 时，不能把这个 click 递给新控件。
function presses(){
 const ids=new WeakMap(),starts=new Map();let serial=0,recent=null;
 const idOf=el=>{
  if(!el)return 0;
  if(!ids.has(el))ids.set(el,++serial);
  return ids.get(el)
 };
 function down(event,el){
  const id=event.pointerId??0;
  if(starts.size>=10)starts.delete(starts.keys().next().value);
  starts.delete(id);starts.set(id,idOf(el));recent=id
 }
 function cancel(event){starts.delete(event.pointerId??0)}
 function click(event,el){
  // 辅助技术、键盘和程序化的原生按钮激活没有前导的 pointerdown。
  if(!event.detail)return true;
  const id=event.pointerId>0?event.pointerId:recent;
  const src=starts.get(id);starts.delete(id);
  return !!src&&src===idOf(el)
 }
 return {down,cancel,click}
}
// 窗口变窄只改变排版。优先看主指针，防止带触点的笔记本默认出现摇杆。
function preferred({fine,coarse,hover,points}){
 if(fine)return false;
 return !!(coarse||(!hover&&points>0))
}
function bind(root,source=host,onChange=null){
 const queries=['(pointer:coarse)','(pointer:fine)','(hover:hover)'].map(q=>source.matchMedia(q));
 const hardware=()=>preferred({coarse:queries[0].matches,fine:queries[1].matches,hover:queries[2].matches,
  points:source.navigator?.maxTouchPoints||0});
 let primary=hardware(),finger=primary,shown=finger;

 let held=null,timer=null;
 const sync=()=>{
  if(timer!==null)source.clearTimeout(timer);
  timer=null;held=null;root.classList.toggle('touch-hints',finger);
  if(shown!==finger){shown=finger;onChange?.(shown)}
 };
 function input(e){
  const mouse=e.pointerType==='mouse'&&e.isTrusted&&!e.sourceCapabilities?.firesTouchEvents;
  const now=mouse?false:detect(finger,e);
  if(finger===now)return;
  finger=now;
  // 键盘转触屏时，先记住当前输入。让浏览器确定这次点击的目标后再放大控件，
  // 否则按下和松手之间的重排会让原按钮从指下滑走。
  if(e.type==='pointerdown'&&root.contains(e.target)&&e.target.closest?.('button,[role="button"],a,input,select,textarea')){
   held=e.pointerId??0;return
  }
  sync()
 }
 function release(e){
  if(held!==(e.pointerId??0))return;
  if(e.type==='pointercancel'){sync();return}
  // 拖出按钮或长按菜单可能没有 click。松手以后才启用兜底。
  if(timer===null)timer=source.setTimeout(sync,420)
 }
 sync();
 function changed(){
  const next=hardware();
  if(next===primary)return;
  primary=next;finger=next;
  if(held===null)sync()
 }
 for(const m of queries){
  if(m.addEventListener)m.addEventListener('change',changed);
  else m.addListener?.(changed)
 }
 for(const name of ['resize','orientationchange','pageshow'])source.addEventListener(name,changed);
 source.addEventListener('pointerdown',input,true);source.addEventListener('keydown',input,true);
 source.addEventListener('pointerup',release,true);source.addEventListener('pointercancel',release,true);
 source.addEventListener('click',e=>{
  if(held!==null&&e.detail&&(!(e.pointerId>0)||held===e.pointerId))sync()
 },true);
 source.addEventListener('blur',()=>{if(held!==null)sync()});
 return ()=>finger
}
// 第一桌的原料齐了。保留宝箱、救援、追踪和回港木梯的现有操作。
function firstCatch(s,n,nearby,touch){
 if(!n||nearby||s.depth>=10||s.entering||s.atPier||s.guard||s.rescue||s.charging||s.winding||s.mark||s.hand||s.pierGoal||s.chestNear||s.lampNear)return '';
 return touch?'第一桌有鱼了 · 右上返港':'第一桌有鱼了 · 按 R 返港'
}
function dive({s,n,sold,stock,touch,nearby,cap,verb}){
 const still=!nearby&&!s.guard&&!s.rescue&&!s.charging&&!s.winding&&!s.hand;
 if(!touch||!still)return {cap,verb};
 if(s.entering)return {cap:'沿木梯下潜 · 点水面直接入水',verb};
 if(s.chestNear)return {cap:'沉船宝箱 · 点下方打开',verb:'开宝箱'};
 if(s.lampNear)return {cap:'旧鱼灯 · 点下方捞起',verb:'捞鱼灯'};
 if(s.weapon===1)verb='收网';
 if(s.mark){
  if(s.mark.id<0)return {cap,verb};
  const name=s.markReady?'已锁定 · 点'+verb:'正追过去 · 可以按住'+verb;
  return {cap:name,verb}
 }
 if(s.atPier)return {cap:'点右上方的木梯回港，也可继续捕鱼',verb};
 if(!sold&&s.depth<10){
  if(!n&&stock)return {cap:stock>=2?'家里够交两次了 · 可返港':'家里已有一尾 · 可返港或再捕一尾',verb};
  if(n)return {cap:n+stock>=2?'够交两次了 · 可点右上角返港':'够交第一条了 · 可返港或再捕一尾',verb};
  if(s.near>=0)return {cap:(s.near===0?'银鳞鱼':'鱼身')+'亮了 · 点下方'+verb,verb};
  return {cap:'点鱼追过去，等鱼身发亮再点'+verb,verb}
 }
 if(sold===1&&n&&s.depth<10&&!s.pierGoal)return {cap:'鱼够了 · 返港再交一尾学菜',verb};
 if(sold===1&&!n&&s.depth<10&&stock)return {cap:s.pierGoal?cap:'家里已有鱼 · 可返港交鱼学菜',verb};
 if(sold===1&&!n&&s.depth<10)return {cap:s.near>=0?'再捕一条就能学菜 · 点'+verb:'点鱼靠近，再捕一条学菜',verb};
 return {cap,verb}
}
// 只给系统操作说明换称呼，剧情、食客原话与打开故事的条件保持不变。
function task(text,compact=false){
 return text.replace('靠近后按出招打捞','靠近后点捞鱼灯').replace('出招打开','点开宝箱').replace('出招打捞','点捞鱼灯').replace('按空格收网','点收网').replace('游到鱼身发亮，点收网','点鱼靠近，鱼身发亮时点收网')
  .replace('靠近按空格','靠近点收网').replace('按 R 带着鱼回港','点右上角返港').replace('按 R 带回收获','点返港带回收获')
  .replace('按 R 返港','点返港').replace('按 Q 切到','点渔具切到').replace('按 Q 换','点渔具换')
  .replace('下水按住空格蓄力','下水按住出招蓄力').replace('下水按空格释放潮波','下水点出招释放潮波').replace('鱼灯后按空格','鱼灯后点捞鱼灯')
  .replace('按 M 选择潜点和鱼群',compact?'打开工具，点潜点图追踪':'点潜点图选择潜点和鱼群').replace('按 N 查看今日差事，M 打开海图',compact?'点菜单查看今日差事和群岛海图':'点今日差事或群岛海图')
  .replace('按 E 或点右上木梯回港','点右上方的木梯回港')
}
// 只转换游戏系统通知。对话和故事原句进入各自的阅读界面。
function notice(text,compact=false){
 if(typeof text!=='string')return text;
 if(text==='按 N 接差事，M 看海图，按 J 到归宿页重温散席。')return compact?'菜单里看今日差事 · 在夜市点重温散席':'点今日差事接活 · 在夜市点重温散席';
 if(text==='M 看群岛海图，N 接今日差事，J 重温散席。')return compact?'菜单里接「今日差事」，长凳旁可「重温散席」。':'点「今日差事」接活，点「重温散席」再选归宿。';
 const lens=compact?'打开工具里的水下相机':'点取景';
 return task(text,compact)
  .replace('F 跟灯净海，C 取景','点航向跟灯，'+lens)
  .replace('按 K 或 C 拍照',lens+'拍照').replace('队形靠拢时按 C','队形靠拢时'+lens)
  .replace('按 X 查看',compact?'点工具里的净海路线查看':'打开潜点图查看').replace('返港后按 I 查看',compact?'返港后从菜单查看海域手记':'返港后看海域手记')
  .replace('按 F 或手动游动可接管','点水面可接管').replace('回港按 C 查看',compact?'回港在菜单的图鉴里查看':'回港进手记查看')
  .replace('按 U 上二楼剪葱','到老屋上二楼剪葱')
  .replace('F 追','点航向追').replace('G 看清单','在潜点图看备菜')
  .replace('等你按 F','等你点航向')
}
function heading(text,compact=false){
 if(text==='一尾能卖，两尾学菜 · M 潜点图')return '一尾能卖，两尾学菜 · 点此看图';
 if(text==='再捕一尾学菜 · M 潜点图')return '再捕一尾学菜 · 点此看图';
 if(text==='家里鱼已够 · R 返港学菜')return '家里鱼已够 · 右上返港学菜';
 if(compact)text=text.replace(' C 取景',' · 工具里拍照').replace('试试取景 C','工具里拍照').replace('M 潜点图','工具里看图').replace('潜点图 M','工具里看图');
 if(text==='E 沿木梯回港')return '点此沿木梯回港';
 if(text==='交一尾鱼即可 · R 返港')return '交一尾鱼即可 · 点此看潜点图';
 if(text==='返港 · 前往船坞')return '右上返港去船坞 · 点此看图';
 if(text==='返港挂起鱼灯')return '右上返港挂灯 · 点此看图';
 if(text==='潮波已释放 · R 返港')return '潮波已放 · 右上返港 · 点此看图';
 if(text==='已办妥 · R 返港交委托')return '右上返港交差 · 点此看图';
 return text.replace(/(^|\s)停止 F$/,'$1点此停下').replace('前往 F','点此前往').replace('下一尾 F','点此追下一尾')
   .replace('下一处 F','点此去下一处').replace('跟上 F','点此跟上').replace('停 F','点此停下')
   .replace('游向光圈 F','点此游向光圈').replace(' C 取景',' · 点取景').replace('试试取景 C','试试取景')
   .replace('按 Q 切回潮汐之心','点渔具切回潮汐之心').replace('Q 切换渔具','点渔具切换')
   .replace('R 返港','点返港').replace('M 潜点图','点潜点图').replace('潜点图 M','潜点图').replace(/　F$/,'　点此前往')
}
const api={detect,preferred,bind,firstCatch,dive,heading,task,notice,presses};
if(typeof module!=='undefined')module.exports=api;else host.TidePlayHints=api
})(globalThis);
