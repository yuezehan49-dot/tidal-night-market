/* 锈潮号本场回看。复盘与再练只使用独立的画布和指针。 */
((root)=>{
'use strict';
function open(b,{panel,back,close,index}){
 const coach=TideDodgeCoach.open(b);if(!coach)return null;
 if(Number.isInteger(index))coach.select(index);
 const {r}=coach,stage=b.state.stage;
 const btn=(id,label,theme='blue')=>'<button type="button" class="action '+theme+'" data-dg="'+id+'">'+label+'</button>';
 panel('受击复盘 · '+stageInfo[stage].name,'anchor',
 '<div id="dodge-room"><div class="reel-panes"><div class="reel-window">'+
 '<canvas role="img" aria-label="受击前的海底现场，点自己躲一次后可在这里选落点" width="640" height="360"></canvas>'+
 '<b id="dg-phase"></b><span id="dg-armor"></span><div id="dg-help"></div></div>'+
 '<aside><div class="dg-caption"><span>本场受击</span><b id="dg-pos"></b></div>'+
 '<div class="dg-flip">'+btn('prev','‹ 上一处')+btn('next','下一处 ›')+'</div>'+
 '<div class="dg-injury"><b id="dg-why"></b><span id="dg-loss"></span></div>'+
 '<div id="dg-note"></div>'+btn('assist','隐藏提示点','teal')+'</aside></div>'+
 '<button role="slider" aria-label="受击回放进度" aria-valuemin="0" aria-valuemax="100" class="reel-slider"><span class="reel-axis"><i></i><b></b></span></button>'+
 '<div class="actions">'+btn('try','自己躲一次','gold')+btn('play','暂停')+btn('speed','半速','teal')+btn('watch','看原片')+btn('back',close)+'</div></div>',back,true);
 const el=document.getElementById('dodge-room'),$=q=>el.querySelector(q);
 const button=id=>$('[data-dg="'+id+'"]'),canvas=$('canvas'),ctx=canvas.getContext('2d'),bar=$('.reel-slider'),axis=$('.reel-axis');
 const held=new Set(),keyDir={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
 let drag=null,swim=null;
 function put(node,text){if(node.textContent!==text)node.textContent=text}
 function target(p,color,radius,aim=false){
  const x=Math.round(p.x),y=Math.round(p.y);
  ctx.save();ctx.lineWidth=4;ctx.strokeStyle='#0a243c';
  ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke();
  if(aim){
   ctx.fillStyle='#0c2948';ctx.fillRect(x-7,y-7,15,15);
   ctx.fillStyle=color;ctx.fillRect(x-5,y-1,11,3);ctx.fillRect(x-1,y-5,3,11)
  }else{
   ctx.fillStyle=color;
   for(const dir of [-1,1]){
    ctx.fillRect(x+dir*(radius+5)-3,y-1,7,3);ctx.fillRect(x-1,y+dir*(radius+5)-3,3,7)
   }
  }
  ctx.restore()
 }
 function draw(){
  const {s,live,f,progress,duration}=coach.current(),clip=r.clip,watch=!live,ready=r.mode==='ready',done=r.mode==='won'||r.mode==='lost';
  const speed=r.speed===.5?'半速':r.speed===.25?'¼ 速':'原速';
  const atEnd=watch&&r.time>=clip.at,marker=clip.frames.at(-1).state;
  const left=Math.max(0,(watch?clip.at:clip.until)-r.time);
  const state=watch?atEnd?'受击一刻':r.paused?'暂停回看':'原局回看':ready?'准备闪避':r.mode==='won'?'成功避开':r.mode==='lost'?'练习中受击':r.paused?'练习暂停':'闪避练习';
  const help=watch?(atEnd?'橙圈是这次受击的位置':'拖动下方时间线查看原局'):
   ready?r.guided&&r.point?'点蓝圈或按方向键开始':'点水面或按方向键开始':
   done?'本次练习不计入关卡或成绩':r.paused?'点继续，或按空格':r.focus?'继续点水面可改方向':'点水面或用方向键游动';
  if(watch)b.watch(f,ctx);else r.test.draw(ctx);
  if(watch&&left<.4)target(marker,'#ff9959',24);
  if(live&&r.guided&&r.point&&!done)target(r.point,'#59edff',20,true);
  put($('#dg-phase'),state+(done||atEnd?'':' · '+left.toFixed(1)+' 秒'));
  put($('#dg-armor'),'护甲 '+s.hp+' / '+s.maxHp);
  put($('#dg-help'),help);
  put($('#dg-pos'),(r.index+1)+' / '+r.count);
  put($('#dg-why'),r.note.name+' · −'+r.note.loss);
  put($('#dg-loss'),clip.at.toFixed(2)+' 秒　护甲 '+clip.before+' → '+clip.after);
  put($('#dg-note'),done?(r.mode==='won'?'这次避开了。可关掉提示点，按原速再试一次。':'刚才这次没有躲开。先看原片，留意红灯或废铁的方向。'):r.note.hint);
  put(button('play'),done||atEnd?'重播':ready?'原地试试':r.paused?'继续':'暂停');
  put(button('speed'),speed);
  put(button('try'),watch?'自己躲一次':'重新练习');
  put(button('assist'),!r.point?'自由练习':r.guided?'隐藏提示点':'显示提示点');
  button('assist').disabled=!r.point;button('assist').setAttribute('aria-pressed',String(!!r.point&&r.guided));
  button('prev').disabled=r.index===0;button('next').disabled=r.index===r.count-1;
  button('watch').disabled=watch&&!r.paused;
  axis.style.setProperty('--cursor',100*progress+'%');bar.disabled=live;
  bar.setAttribute('aria-valuenow',Math.round(progress*100));bar.setAttribute('aria-valuetext',((r.time-clip.start).toFixed(2))+' / '+duration.toFixed(2)+' 秒');
  canvas.style.cursor=live?'crosshair':'pointer'
 }
 function clear(){held.clear();swim=null;drag=null}
 function execute(code){
  if(code==='back'){clear();back();return}
  if((code==='prev'&&r.index===0)||(code==='next'&&r.index===r.count-1)||(code==='assist'&&!r.point))return;
  if(code==='assist')r.guided=!r.guided;
  if(code==='speed')coach.speed();
  if(!['assist','speed'].includes(code))clear();
  if(code==='prev'||code==='next')coach.select(r.index+(code==='prev'?-1:1));
  else if(code==='watch'||code==='play'&&['won','lost'].includes(r.mode))coach.select(r.index);
  else if(code==='play')coach.toggle();
  else if(code==='try')coach.prepare();
  else if(code==='start'||code==='end')coach.seek(code==='start'?0:1);
  draw()
 }
 el.addEventListener('click',e=>{
  const t=e.target.closest('[data-dg]');if(t&&!t.disabled)execute(t.dataset.dg)
 });
 function scrub(e){
  if(e.pointerId!==drag)return;
  coach.seek(TidePad.point(e,axis).x);draw()
 }
 bar.addEventListener('pointerdown',e=>{
  if(bar.disabled||e.button!==0||drag!==null)return;
  e.preventDefault();drag=e.pointerId;bar.setPointerCapture(drag);scrub(e)
 });
 bar.addEventListener('pointermove',scrub);
 function fly(e){
  if(e.pointerId!==swim)return;
  const p=TidePad.point(e,canvas);held.clear();coach.aim(p.x*640,p.y*360);draw()
 }
 canvas.addEventListener('pointerdown',e=>{
  if(swim!==null||drag!==null||e.button!==0)return;
  e.preventDefault();
  if(r.mode==='watch'){execute('play');return}
  if(r.mode==='won'||r.mode==='lost')coach.prepare();
  swim=e.pointerId;canvas.setPointerCapture(swim);fly(e)
 });
 canvas.addEventListener('pointermove',fly);
 for(const key of ['pointercancel','pointerup','lostpointercapture']){
  bar.addEventListener(key,e=>{if(e.pointerId===drag)drag=null});
  canvas.addEventListener(key,e=>{if(e.pointerId===swim)swim=null})
 }
 function keydown(e){
  const key=e.code,cmd={KeyP:'play',Space:'play',KeyR:'try',KeyV:'watch',KeyH:'assist',KeyT:'speed',BracketLeft:'prev',BracketRight:'next',Home:'start',End:'end'}[key];
  if(cmd){if(!e.repeat)execute(cmd);return true}
  if(key==='Enter'&&!document.activeElement?.matches('button:not(:disabled)')){if(!e.repeat)execute('play');return true}
  if(!keyDir[key])return false;
  if(r.mode==='watch'){
   if(['ArrowLeft','ArrowRight'].includes(key)){coach.seek(coach.current().progress+(key==='ArrowLeft'?-.06:.06));draw();return true}
   if(!e.repeat&&['KeyA','KeyD'].includes(key))execute(key==='KeyA'?'prev':'next');
   return true
  }
  // 暂停、换片段、切走窗口都会清空按键。等到手指松开再按，系统自动连发不能解除暂停。
  if(!e.repeat&&(r.mode==='ready'||r.mode==='try')){held.add(key);coach.move();draw()}
  return true
 }
 const has=dir=>Number([...held].some(k=>keyDir[k]===dir));
 draw();
 return {keydown,keyup:e=>held.delete(e.code),pause(){clear();coach.pause();draw()},tick(dt){
  if(coach.tick(dt,has('right')-has('left'),has('down')-has('up')))draw()
 }}
}
root.TideDodgeUI={open}
})(globalThis);
