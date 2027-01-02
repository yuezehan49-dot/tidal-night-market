/* 双灶的两侧均可独立按键或触摸。同一实例只绑定一组输入，离开后撤下。 */
(()=>{
'use strict';
const tone=t=>t==='light'?'清淡':'香辣',sides=['左灶','右灶'];
function drawKitchen(ctx,state,steady,feedback){
 const a=TideKitchenArt(ctx),layer=fn=>{
  const c=document.createElement('canvas');c.width=352;c.height=128;
  fn(TideKitchenArt(c.getContext('2d')));return c
 };
 const back=layer(b=>b.backdrop());
 const front=layer(b=>{
  b.boards();
  b.burner(88);b.burner(264);
  for(let n=0;n<5;n++){b.bowl(21,108-n*5);b.bowl(332,110-n*5)}
  b.oval(176,114,31,6,'#873638');
  b.jar(158,112,'#418b8b','#6af9ef',21);b.jar(193,112,'#d54a38','#ff9d56',21);
  b.jar(175,117,'#b28346','#faeea5',16);b.chili(187,119);b.chili(193,118);
  for(let i=0;i<4;i++)b.r(13+i*6,116+i%2,8,2,i%2?'#8cd258':'#d7f274')
 });
 return ()=>{
  const t=steady?0:state.time;
  ctx.drawImage(back,0,0);
  for(let i=0;i<18;i++)a.r(79+i*31%197+Math.sin(t+i)*2,55+i%10,4,1,i%2?'#ffad55':'#60dfbf');
  // 候桌用尚未上灶的实际客单，一人一位，缺鱼或收桌时队伍会缩短。
  if(!state.trial)for(let i=state.next;i<state.orders.length;i++){
   const n=i-state.next,left=n%2===0;
   Art.person(ctx,state.orders[i].role,left?32+n*16:320-(n-1)*16,74,left?1:-1,t,'idle',1.04)
  }
  for(const k of [0,1]){
   const f=feedback[k],o=state.stoves[k]?.order;
   const serving=f&&f.until>=state.time;
   const role=serving?f.order.role:o?.role;
   if(role)Art.person(ctx,role,k?237:115,77,k?-1:1,t,serving?'eat':'idle',1.36);
   if(serving)Art.icon(ctx,f.good?'heart':'bowl',k?208:144,42+Math.sin(t)*2,1.26)
  }
  a.lamp(80,33);a.lamp(272,33);a.lamp(177,31);
  ctx.drawImage(front,0,0);
  for(const k of [0,1]){
   const s=state.stoves[k],x=k?264:88,heat=s?.heat||0,hot=s?.stage==='hot';
   const f=feedback[k];
   a.wok(x,84,t,hot,hot,s?.order.fish||0,s?.order.dish||0);
   if(s&&!hot)Art.fish(ctx,s.order.fish,x,82,k?1:-1,t,1.51);
   if(s?.taste==='spicy'){a.chili(x+23,73);a.chili(x+29,75)}
   if(hot){
    for(let j=0;j<8;j++){
     const p=(t*.69+j/8)%1;
     const sx=x-22+(j*9)%49+Math.sin(t*3+j)*3,sy=79-p*29;
     ctx.globalAlpha=(1-p)*.57;
     a.r(sx,sy,2,5,!s.assist&&heat>=.92?'#182643':'#fffabf');a.r(sx+1,sy-2,3,3,!s.assist&&heat>=.92?'#19294c':'#fff8db');
    }
    ctx.globalAlpha=1;
    if(!s.assist&&TideRush.quality(heat)===3)for(let j=0;j<5;j++)a.star(x-34+j*16,70+Math.sin(t*11+j)*6,1+(j%2),'#ffef86')
   }
   if(f&&f.until>=state.time)Art.icon(ctx,'dish'+f.order.dish,k?221:131,111,1.65)
  }
 }
}

window.createTideRush=({root,game,steady,onPay,onFinish,sound,restored=false,checkpoint=null})=>{
 const state=game.state,feedback=[],armed=[false,false],autofocus=document.activeElement;
 const ui=document.createElement('div');
 const cell=k=>'<section class="rs-side" aria-label="'+sides[k]+'">'+
 '<div class="rs-ticket"><span></span><b></b><strong></strong></div>'+TidePatience.bar+'<span class="rs-paid" aria-live="polite"></span><div class="rs-link" aria-hidden="true"></div>'+
 '<div class="rs-take" hidden><button class="action teal" data-rs="auto'+k+'"><span class="key">'+(k+1)+'</span><b>自动做</b></button>'+
 '<button class="action blue" data-rs="hire'+k+'"><span class="key">'+(k?'X':'Z')+'</span><b></b></button>'+
 '<button class="action blue rs-repeat" data-rs="repeat'+k+'"><span class="key">'+(k?'N':'B')+'</span><b></b></button></div>'+
 '<div class="rs-tools"><div class="rs-meter"><div><i></i></div><em></em></div><div class="rs-buttons">'+
 '<button class="action gold" data-rs="use'+k+'"><span class="key">'+(k?'D':'A')+'</span><b></b></button>'+
 '<button class="action blue" data-rs="season'+k+'"><span class="key">'+(k?'E':'Q')+'</span><b></b></button></div></div></section>';
 ui.className='rs-market';ui.setAttribute('role','dialog');ui.setAttribute('aria-label',state.trial?'双灶试做':state.tour?'游客船班':state.regular?'熟客双灶':'双灶晚市');ui.setAttribute('aria-modal','true');
 ui.innerHTML='<canvas width="352" height="128" class="rs-scene" aria-hidden="true"></canvas>'+
 '<div class="rs-board"><span>'+(state.trial?'双灶试做':state.tour?'游客船班':state.regular?'熟客双灶':state.scheduled?'按单开火':'双灶晚市')+'</span><b id="rsNext"></b><b id="rsSold"></b><b id="rsChain"></b><b id="rsMoney"></b><button class="action blue" data-rs="pause">暂停<i class="keys-only"> Esc</i></button></div>'+
 '<div class="rs-stations">'+cell(0)+cell(1)+'</div>'+
 '<div class="rs-back" hidden><div><h2>双灶已暂停</h2><p>先起锅的一边先接新桌。每次开火看清客单，<span class="keys-only">按 Q 或 E 换味</span><span class="touch-only">点调味键换味</span>，打勾就合口味。</p><p>计时已停。'+(state.limit?'耐心归零降一星，糊锅无口味赏，每日合计至多 3 次。':'')+''+(state.trial?'试做不扣鱼、不入账，随时可看火候复盘。':'已上桌的菜已收款，未上桌的鱼留在家里。')+'</p><div class="actions"><button class="action gold" data-rs="resume">继续掌勺</button><button class="action teal" data-rs="stop">'+(state.trial?'结束试做':'提前收摊')+'</button></div></div></div>';
 root.replaceChildren(ui);
 const canvas=ui.querySelector('canvas'),screen=canvas.getContext('2d'),draw=drawKitchen(screen,state,steady,feedback);
 const el=s=>ui.querySelector(s);
 const pop=el('.rs-back'),stations=el('.rs-stations'),header=el('.rs-board');
 const slots=[...ui.querySelectorAll('.rs-side')].map(side=>{
  const ref=s=>side.querySelector(s);return {side,take:ref('.rs-take'),repeat:ref('.rs-repeat'),auto:ref('[data-rs^="auto"]'),hire:ref('[data-rs^="hire"]'),clock:ref('.guest-clock'),num:ref('.rs-ticket span'),name:ref('.rs-ticket b'),fav:ref('.rs-ticket strong'),paid:ref('.rs-paid'),link:ref('.rs-link'),heat:ref('.rs-meter i'),q:ref('.rs-meter em'),cook:ref('[data-rs^="use"]'),taste:ref('[data-rs^="season"]')}
 });
 let prior=performance.now(),endedTime=0,raf=0,done=false;
 function updateText(target,text){if(target.textContent!==text)target.textContent=text}
 function resetInfo(){
  const upcoming=state.orders[state.next];
  updateText(el('#rsNext'),upcoming?(state.crowd===1.5?'满月 ×1.5 · ':'')+'候 '+(state.orders.length-state.next)+' · '+(state.tour?upcoming.slot%6+1:upcoming.id)+'　'+Port.food[upcoming.dish]+' · '+tone(upcoming.fav):state.ended?'全部上齐':'最后一轮');
  updateText(el('#rsSold'),'出菜 '+state.receipts.length+' / '+state.orders.length);
  updateText(el('#rsChain'),'连中 '+state.chain);
  updateText(el('#rsMoney'),state.trial?'不扣鱼、不入账':(state.fees?'净收 ':'收入 ')+TideChef.shiftNet(state)+' 枚');
  for(const [k,slot] of slots.entries()){
   const p=state.stoves[k],o=p?.order;
   updateText(slot.num,o?(state.tour?o.slot%6+1:o.id)+' 桌 · '+o.client:sides[k]);
   updateText(slot.name,o?Port.food[o.dish]:'已经出齐');
   updateText(slot.fav,o?'要'+tone(o.fav):'✓');
   slot.fav.classList.toggle('hot',o?.fav==='spicy');
   const offered=game.offer(k),running=game.repeating(k),more=state.next<state.orders.length;
   if(!offered||!more)armed[k]=false;
   slot.take.hidden=!offered&&!running;
   slot.auto.hidden=slot.hire.hidden=slot.auto.disabled=!offered;
   slot.hire.disabled=!offered||offered.occupied||!offered.job.affordable;
   slot.repeat.hidden=slot.repeat.disabled=!running&&(!offered||!more);
   slot.repeat.setAttribute('aria-pressed',String(!!running||armed[k]));
   const label=running?'停连做':armed[k]?'连做 ✓':'开启连做';
   updateText(slot.repeat.querySelector('b'),label);
   slot.repeat.title=running?'当前这份照做，下一桌停止连做':'开启后选做法，本灶接着做熟练菜，雇人按份付钱';
   slot.repeat.setAttribute('aria-label',sides[k]+label+' · '+slot.repeat.title);
   if(offered){
    const {job,occupied}=offered;
    const autoText=armed[k]?'自动连做':'自动做';
    const auto=autoText+' · 免工钱 · '+tenths(TideChef.auto.seconds*state.pace)+' 秒 · 二星';
    const hire=occupied?'厨师忙':job.affordable?(armed[k]?'雇厨 −'+job.fee+'/份':job.name+' −'+job.fee):'差 '+(offered.short)+' 枚';
    updateText(slot.auto.querySelector('b'),autoText);
    updateText(slot.hire.querySelector('b'),hire);
    slot.auto.title=auto;slot.auto.setAttribute('aria-label',sides[k]+auto);
    slot.hire.title=hire+' · '+tenths(job.seconds*state.pace)+' 秒 · '+'★'.repeat(job.quality);
    slot.hire.setAttribute('aria-label',sides[k]+slot.hire.title)
   }
   slot.cook.disabled=slot.taste.disabled=!p||!!p.assist;
   slot.side.classList.toggle('rs-auto',!!p?.assist);
   slot.side.classList.toggle('rs-clear',!p);
   updateText(slot.cook.querySelector('b'),p?.assist?p.assist.name+(running?' · 连做中':' · 掌勺中'):sides[k]+(!p?'空闲':p.stage==='hot'?'起锅':'开火'));
   const same=o?.fav===p?.taste;
   updateText(slot.taste.querySelector('b'),!p?'调味':same?tone(p.taste)+' ✓ 合口味':tone(p.taste)+' → '+tone(o.fav));
   slot.taste.classList.toggle('rs-mismatch',!!p&&!same);
   slot.taste.setAttribute('aria-label',sides[k]+(p?'现为'+tone(p.taste)+(same?'，已合口味':'，点此换成'+tone(o.fav)):'调味'));
   slot.taste.classList.toggle('red',p?.taste==='spicy');slot.taste.classList.toggle('blue',p?.taste!=='spicy')
  }
  heatInfo()
 }
 const tenths=s=>Math.max(.1,Math.ceil((s-1e-7)*10)/10).toFixed(1);
 function heatInfo(){
  for(const [k,slot] of slots.entries()){
   const p=state.stoves[k],h=p?.heat||0,cue=TideRush.signals(state,k);
   if(state.limit)TidePatience.paint(slot.clock,p?state.limit:0,p?state.time-p.since:0,TideRush.burnt(state,p),state.free);
   slot.heat.style.left=(h*100).toFixed(2)+'%';
   const green=cue?.stage==='ready';
   const str=!cue?'已上桌':p.assist?tenths(cue.untilDone)+' 秒上菜':green?'起锅 '+tenths(cue.untilLate):cue.stage==='late'?'快起锅':tenths(cue.untilGreen)+' 秒入绿';
   updateText(slot.q,str);
   updateText(slot.link,cue?.pair>0?(state.trial?'双锅　':'双锅 +6　')+tenths(cue.pair)+' 秒':'');
   slot.side.classList.toggle('rs-late',cue?.stage==='late');
   if(slot.green!==green){
    if(green)sound('tap');
    slot.side.classList.toggle('rs-ready',green);slot.green=green
   }

   const notice=feedback[k];
   if(notice&&notice.until<state.time){slot.paid.textContent='';feedback[k]=null}
  }
 }
 function finish(){
  if(done)return;
  done=true;game.close();cancelAnimationFrame(raf);
  window.removeEventListener('keydown',keyControl,true);
  window.removeEventListener('blur',onBlur);
  window.removeEventListener('pagehide',onBlur);
  root.removeEventListener?.('tide-turn',onBlur);
  document.removeEventListener('visibilitychange',onHidden);
  ui.remove();onFinish(state)
 }
 // 继续前先认锅和调味。这里与炉边读同一帧，停在绿区时不会损失连桌时间。
 function explainPause(initial){
  if(!checkpoint)return;
  pop.classList.add('rs-check');
  pop.querySelector('h2').textContent=(initial?'接着掌勺':'双灶已暂停')+' · 已出 '+
   state.receipts.length+' / '+state.orders.length+' 桌　净收 '+TideChef.shiftNet(state)+' 枚';
  const notes=pop.querySelectorAll('p');
  notes[0].className='rs-status';
  notes[0].innerHTML=state.stoves.map((p,k)=>{
   const cue=TideRush.signals(state,k),which=sides[k];
   if(!p)return '<span class="empty"><b>'+which+'</b>这一边已上齐</span>';
   const order=p.order,action=p.assist?p.assist.name+' · '+tenths(cue.untilDone)+' 秒上菜':cue.stage==='cold'?'还没开火':cue.stage==='warm'?tenths(cue.untilGreen)+' 秒入绿':
    cue.stage==='ready'?'起锅还剩 '+tenths(cue.untilLate)+' 秒':'已过绿区，尽快起锅';
   const taste=cue.matched?tone(p.taste)+' ✓':'需要'+tone(order.fav);
   return '<span class="'+cue.stage+'"><b>'+which+' · '+Port.food[order.dish]+'</b><strong>'+action+'</strong>'+
    '<em class="'+(cue.matched?'':'change')+'">'+taste+'</em></span>'
  }).join('');
  const pairs=state.stoves.map((p,i)=>TideRush.signals(state,i)?.pair||0),k=pairs.findIndex(t=>t>0);
  const running=[0,1].filter(i=>game.repeating(i)).map(i=>sides[i]+(game.repeating(i)==='hire'?'逐份雇人':'自动连做'));
  notes[1].textContent=initial&&state.stoves.some(p=>p?.assist)?'已开火的菜继续做，读档后不自动接下一桌。':running.length?running.join('，')+'。停连做会做完当前这份。':k<0?'火候已停住。提前收摊只结已上桌的菜。':
   '双锅倒计时 '+tenths(pairs[k])+' 秒，'+sides[k]+'绿区起锅、口味合意再加 6 枚。'
 }
 function keep(){if(!done&&!state.trial)checkpoint?.()}
 function pause(value,initial=false){
  if(!game.pause(value))return;
  pop.hidden=!value;stations.inert=value;header.inert=value;
  if(value){fingers.clear();explainPause(initial);if(!initial)keep();el('[data-rs="resume"]').focus()}
  else{pop.querySelector('h2').textContent='双灶已暂停';document.activeElement?.blur();prior=performance.now()}
 }
 function paid(bill){
  const k=bill.pot;
  feedback[k]={...bill,until:state.time+1.25};
  const note=bill.wait?.reason==='late'?'超时':bill.wait?.reason==='burnt'?'糊锅':bill.pair?'双锅齐出':bill.assist?.promoted?'升为'+bill.assist.promoted:bill.assist?.name||(bill.matched?'合口味':'口味偏了');
  const net=TideChef.net(bill)+bill.tip;
  slots[k].paid.textContent='★'.repeat(TideRush.rating(bill))+' '+note+(state.trial?'':'  '+(net>=0?'+':'')+net);
  onPay(bill);sound(bill.good?'coin':'bowl')
 }
 function act(cmd){
  if(done||state.ended)return;
  if(cmd==='pause'||cmd==='resume'){pause(!state.paused);return}
  if(cmd==='stop'&&state.paused){finish();return}
  if(state.paused)return;
  const k=Number(cmd.at(-1));
  if(cmd.startsWith('season')){
   if(game.season(k)){sound('tap');resetInfo();keep()}
   return
  }
  const kind=cmd.slice(0,-1);
  if(kind==='repeat'){
   if(slots[k].repeat.disabled)return;
   if(!game.stopRepeat(k))armed[k]=!armed[k];
   sound('tap');resetInfo();return
  }
  const bill=kind==='use'?game.use(k):game.delegate(k,kind,armed[k]);
  if(!bill)return;
  if(bill.type==='started'){sound('cook');keep()}
  else paid(bill);
  resetInfo();draw()
 }
 const codes={KeyB:'repeat0',KeyN:'repeat1',Digit1:'auto0',Digit2:'auto1',KeyZ:'hire0',KeyX:'hire1',KeyA:'use0',KeyD:'use1',KeyQ:'season0',KeyE:'season1',Escape:'pause',KeyP:'pause'};
 function keyControl(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Tab'){
   const targets=[...ui.querySelectorAll(state.paused?'.rs-back button':'.rs-board button,.rs-side button:not(:disabled)')];
   const at=targets.indexOf(document.activeElement);
   e.preventDefault();e.stopImmediatePropagation();
   targets[at<0?0:(at+(e.shiftKey?-1:1)+targets.length)%targets.length]?.focus();return
  }
  if(!Object.hasOwn(codes,e.code))return;
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)act(codes[e.code])
 }
 const onBlur=()=>{if(!state.paused)pause(true)},onHidden=()=>{if(document.hidden)onBlur()};
 // 同一按键只认按住它的手指。左右灶与调味仍可同时按，松开、取消或暂停后重新接管。
 const fingers=new Map();
 function release(e){
  for(const [cmd,id] of fingers)if(e.pointerId===id)fingers.delete(cmd)
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(name,release);
 ui.addEventListener('pointerdown',e=>{
  const target=e.target.closest('.rs-side [data-rs]');
  if(!target||e.button!==0||target.disabled||state.paused||state.ended||done)return;
  e.preventDefault();
  const cmd=target.dataset.rs;
  if(fingers.has(cmd))return;
  if(e.pointerId!=null){
   try{target.setPointerCapture?.(e.pointerId)}catch{return}
   fingers.set(cmd,e.pointerId)
  }
  act(cmd)
 });
 ui.addEventListener('click',e=>{
  e.stopPropagation();const target=e.target.closest('[data-rs]');
  if(!target||target.disabled||target.closest('.rs-side')&&(e.detail>0||e.pointerType))return;
  act(target.dataset.rs)
 });
 function drawFrame(now){
  if(done)return;
  const dt=Math.max(0,Math.min(.075,(now-prior)/1000));prior=now;
  if(!state.paused){
   if(state.ended){
    endedTime+=dt;
    if(endedTime>.92){finish();return}
   }else{
    const bills=game.update(dt);
    if(bills){for(const bill of bills)paid(bill);resetInfo()}else heatInfo()
   }
   draw()
  }
  raf=requestAnimationFrame(drawFrame)
 }
 autofocus?.blur();
 window.addEventListener('keydown',keyControl,true);
 window.addEventListener('blur',onBlur);document.addEventListener('visibilitychange',onHidden);
 window.addEventListener('pagehide',onBlur);
 root.addEventListener?.('tide-turn',onBlur);
 resetInfo();
 if(restored&&!state.ended){draw();pause(true,true)}
 drawFrame(prior);
 return {finish}
}
})();
