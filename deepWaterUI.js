/* 点鱼自动跟游，点空处手动移动。键盘和触屏共用同一个指针和收网判定。 */
((root)=>{
'use strict';
function open(g,k,{panel,player,waters,sfx,relaxed,steady,commit,results,focus,supplyTrip=false,trail=null}){
 const B=TideFishBook,D=TideDeepCatch;
 const order=supplyTrip?TideIngredientRoute:null;
 const T=!order&&trail?TideFishTrail:null;
 const tag=trail?.mode==='discover'?'新鱼':'大鱼';
 let route=null,targets=null;
 const run=D.begin(g,k,{focus,relaxed,steady,change(kind,s){
  if(kind==='miss'){sfx('tin');return}
  if(order){
   const old=route;
   route=order.track(g,run.alive());
   const progress=order.difference(old.p,route.p);
   if(progress.added){
    const next=order.closest(run,route.hints),duration=s.noteFor;
    if(next)run.pick(next);
    s.noteFor=duration;
    s.note=B.list[s.catch.at(-1).id].name+'　·　补第 '+(progress.filled[0]+1)+' 份'+(!progress.left.length?'　·　鱼已齐':next?'　·　跟游下一尾':'　·　本群已找完')
   }
  }
  if(T){
   // 切换目标不盖掉刚才的尺寸牌，也不代玩家张网。
   const duration=s.noteFor;
   const result=T.follow(g,run,trail.mode);
   targets=result.targets;s.noteFor=duration;
   if(!s.done&&!targets.ids.size)s.note+=' · 本群已找完'
  }
  sfx(s.catch.at(-1).isNew?'rare':'net');commit(s.catch.at(-1))
 }});
 if(!run)return false;
 if(order)route=order.track(g,run.alive());
 if(T)targets=T.follow(g,run,trail.mode,focus).targets;
 commit();
 const s=run.s,name=B.layers[k].name,keys=new Set(),zone=['D','C','B','D'][k],moves=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'];
 let held=null,finished=false;
 const controls=(s.rank>1?'<button class="action teal" data-swim="equip" title="切换渔具" aria-keyshortcuts="V">渔网</button>':'')+
  '<button class="action blue" data-swim="prev" aria-label="上一尾">‹</button><button class="action blue" data-swim="next">换目标</button>'+
  '<button class="action gold" data-swim="cast">张网</button>';
 panel('深潜 · '+name,'net','<div id="deep-swim"><canvas width="640" height="360" aria-label="深潜渔场，点鱼追踪，点水面移动"></canvas>'+
  '<div class="dp-head"><div><b>'+name+'</b><span data-read="depth"></span></div>'+
  '<div class="dp-air"><span data-read="air"></span><i><b></b></i></div><div data-read="load"></div>'+
  (order?'<button data-swim="order" aria-label="追备菜目标"></button>':'')+
  (T?'<button data-swim="order" aria-label="追'+tag+'"></button>':'')+
  '<button data-swim="pause">暂停</button><button data-swim="return">返航</button></div>'+
  '<div class="dp-readout"><div><b data-read="species"></b><span data-read="command"></span></div>'+
  '<div class="dp-meter"><i><b></b></i><em></em></div></div>'+
  '<div class="dp-foot">'+controls+'</div>'+
  '<div role="status" class="dp-news" hidden></div>'+
  '<div class="dp-shade" hidden><section><h3>暂停深潜</h3><p>点鱼追踪，点空处移动。靠近后点「张网」，指针进绿区再点「收网」。停在金色中心可多得 3 秒氧气。</p>'+
  (order?'<p>补到鱼后跟游下一尾，收网仍靠你。换鱼后可点「追单」或按 F 继续补单。</p>':'')+
  (T?'<p>菱形标出'+tag+'。捕到后跟游下一尾，也可点「追'+tag+'」或按 F 继续。</p>':'')+
  (s.rank>1?'<p>V 或点渔具切换。网适合群游，鱼叉远刺巡游鱼，声波耗 2 秒氧气震停伏击和逃跑的鱼。绿环亮起时出手，绿区更宽。</p>':'')+
  '<p>礁壁会阻挡游动。蓝色十字补氧，箭头加速，绿藻让鱼群慢下来，游近即可触发。深层耗氧更快。</p>'+
  '<p>方向键或 WASD 游动，Tab 换鱼，空格张网和收网，P 暂停，R 返航。每尾捕获后即存档。</p>'+
  '<div><button data-swim="resume" class="action gold">继续深潜</button><button class="action blue" data-swim="leave">带鱼返航</button></div></section></div></div>',()=>pause(!s.paused),true);
 const box=document.getElementById('deep-swim'),canvas=box.querySelector('canvas'),c=canvas.getContext('2d'),q=sel=>box.querySelector(sel),bar=q('.dp-meter'),green=bar.querySelector('i'),cursor=bar.querySelector('em');
 const button=id=>q('[data-swim="'+id+'"]'),cast=button('cast'),notice=q('.dp-news'),screen=q('.dp-shade');
 const info=Object.fromEntries([...box.querySelectorAll('[data-read]')].map(el=>[el.dataset.read,el]));
 const put=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 function render(){
  if(finished||!box.isConnected)return;
  TideDeepArt.draw(c,run,waters[zone],g.period,targets?.group);
  const target=s.target,a=s.aim,ok=run.ready();
  put(info.depth,s.depth+' 米');put(info.air,'氧气 '+Math.ceil(100*s.air/s.maxAir)+'%');
  const fraction=s.air/s.maxAir;
  q('.dp-air b').style.width=(fraction*100)+'%';q('.dp-air').classList.toggle('low',fraction<.25);
  put(info.load,'鲜箱 '+s.catch.length+' / '+s.cap);
  if(order){
   const btn=button('order');
   btn.disabled=!!a||!route.hints.size;
   put(btn,!route.p.fishGap?'鱼已齐':route.hints.size?'追单 · 缺 '+route.p.fishGap:'本群已找完')
  }
  if(T){
   const btn=button('order'),n=targets.ids.size;
   btn.disabled=!!a||!n;
   put(btn,n?'追'+tag+' · '+n+' 种':'本群已找完')
  }
  if(target){
   const f=B.list[target.id],known=B.record(g,f.id).n>0;
   const label=known?f.name:'？？？　'+f.code;
   const needed=route?.hints.get(f.id);
   put(info.species,(a?'瞄准 · ':'')+label+(needed?'　补第 '+(needed.slot+1)+' 份':targets?.group.includes(target)?'　'+tag:'　'+f.rank));
   const style=TideHunt.names[target.ai.type];
   const verb=['','张网','瞄准','发波'][s.weapon];
   put(info.command,a?(s.weapon===1?TideDuel.pattern(a.style).name:s.weapon===2?'直刺':'回声')+(a.opening||a.fit?' · 绿区加宽':' · 进绿区出手'):ok?style+(TideHunt.isOpen(target)?' · 此刻'+verb+'有利':' · 点'+verb+'，绿区再点'):s.follow?style+' · 正在跟游':'点鱼跟游，或点下方追鱼')
  }
  if(button('equip')){button('equip').disabled=!!a;put(button('equip'),TideHunt.types[s.weapon])}
  put(cast,a?['','收网','出叉','合波'][s.weapon]:ok?['','张网','瞄准','发波'][s.weapon]:'追鱼');
  cast.classList.toggle('hit',!!a&&Math.abs(a.cursor-a.center)<=a.w);
  button('prev').disabled=button('next').disabled=!!a;
  bar.hidden=!a;
  if(a){
   green.style.left=(a.center-a.w)*100+'%';green.style.width=a.w*200+'%';cursor.style.left=a.cursor*100+'%'
  }
  notice.hidden=s.noteFor<=0||!!a;
  if(!notice.hidden)put(notice,s.note)
 }
 function done(){
  if(finished)return;
  finished=true;keys.clear();held=null;
  run.stop('主动返航');results(s)
 }
 function pause(flag=true){
  if(finished||s.done)return;
  run.pause(flag);held=null;keys.clear();screen.hidden=!s.paused;
  for(const el of box.querySelectorAll('.dp-head,.dp-foot,canvas'))el.inert=s.paused;
  if(s.paused)button('resume').focus({preventScroll:true});
  else box.closest('[role=dialog]').focus({preventScroll:true});
  render()
 }
 function cycle(d){
  if(finished||s.paused)return;
  if(run.cycle(d))sfx('tap');render()
 }
 function resumeOrder(){
  if(s.paused||finished||s.aim)return;
  const next=T?T.closest(run,targets):order?.closest(run,route.hints);
  if(next&&run.pick(next)){sfx('tap');render()}
 }
 function strike(){
  if(finished||s.paused)return;
  if(s.aim)run.release();
  else if(run.ready()){if(run.prime())sfx(['','cast','harpoon','blast'][s.weapon])}
  else if(s.target){run.pick(s.target);sfx('tap')}
  if(s.done)done();else render()
 }
 function down(key){
  if(held!==null||s.paused||s.done||finished)return;
  if(!s.aim&&run.ready())held=key;
  strike()
 }
 function up(key){
  if(held!==key)return;
  held=null;
  if(s.aim&&s.aim.age>=.24)strike()
 }
 function keydown(e){
  const key=e.code;
  if(['Escape','KeyP'].includes(key)){if(!e.repeat)pause(!s.paused);return true}
  if(key==='KeyR'){if(!e.repeat)done();return true}
  if(s.paused){
   if(['Enter','Space','KeyE'].includes(key)){
    if(!e.repeat){if(document.activeElement===button('leave'))done();else pause(false)}
    return true
   }
   return !['Tab','ArrowLeft','ArrowRight'].includes(key)
  }
  if((order||T)&&key==='KeyF'){if(!e.repeat)resumeOrder();return true}
  if(key==='KeyV'&&s.rank>1){if(!e.repeat&&run.equip()){sfx('tap');render()}return true}
  if(key==='Tab'||key==='KeyQ'){if(!e.repeat)cycle(e.shiftKey?-1:1);return true}
  if(moves.includes(key)){keys.add(key);return true}
  if(['Space','Enter','KeyE'].includes(key)){if(!e.repeat)down(key);return true}
  return true
 }
 const direction=(a,b)=>Number(keys.has(a)||keys.has(b));
 function tick(dt){
  if(s.paused||finished)return;
  run.step(dt,{x:direction('ArrowRight','KeyD')-direction('ArrowLeft','KeyA'),
   y:direction('ArrowDown','KeyS')-direction('ArrowUp','KeyW')});
  if(s.done)done();else render()
 }
 canvas.onpointerdown=e=>{
  if(s.paused||s.aim||e.button!==0)return;
  const p=TidePad.point(e,canvas);run.point(p.x*640,p.y*360);render()
 };
 if(order||T)button('order').onclick=resumeOrder;
 if(button('equip'))button('equip').onclick=()=>{if(run.equip()){sfx('tap');render()}};
 button('pause').onclick=()=>pause();button('resume').onclick=()=>pause(false);
 button('prev').onclick=()=>cycle(-1);button('next').onclick=()=>cycle(1);
 button('return').onclick=button('leave').onclick=done;
 cast.onpointerdown=e=>{
  if(held!==null||s.paused||finished||!TidePad.capture(e,cast))return;
  e.preventDefault();down(e.pointerId)
 };
 cast.onpointerup=e=>up(e.pointerId);
 cast.onpointercancel=cast.onlostpointercapture=e=>{if(e.pointerId===held)pause(true)};
 cast.onclick=e=>{if(e.detail===0&&!e.pointerType)strike()};
 render();player({soundDepth:()=>run.s.depth,pause,tick,keydown,keyup(e){keys.delete(e.code);up(e.code)}});return true
}
root.TideDeepWaterUI={open}
})(globalThis);
