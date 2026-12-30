/* 可溯回的失物下潜。松手保留原地进度，主动离开只重置这次航标。 */
((root)=>{
'use strict';
const moves=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'];
function open(g,k,{panel,player,waters,sfx,relaxed,steady,save},returnTo){
 const meal=k==='supper',verb=meal?'交餐':'打捞';
 const run=TideRecovery.begin(g,k,{relaxed,steady,change(kind,s){
  if(kind==='found')save(meal?'送达两份墨汁面，收到 4 件珍珠零件':'捞到'+s.job.item,'good');else sfx('tap')
 }});
 if(!run){returnTo();return}
 const {s}=run,name=meal?'15 米礁石':TideFishBook.layers[s.job.depth].name,zone=meal?'D':s.job.depth===3?'D':'B';
 const keys=new Set();
 let held=null,finished=false,start=0;
 panel(s.job.item+(meal?' · 深夜外卖':' · 失物打捞'),'anchor','<div id="deep-swim" class="bf-recover">'+
  '<canvas width="640" height="360" aria-label="点水面游动，点发光的标记跟游"></canvas>'+
  '<div class="dp-head"><div><b>'+name+'</b><span data-read="count"></span></div>'+
  '<div class="dp-air"><span data-read="air"></span><i><b></b></i></div>'+
  '<button data-recover="pause">暂停</button><button data-recover="return">返航</button></div>'+
  '<div class="dp-readout"><div><b>'+s.job.item+'</b><span data-read="command"></span></div>'+
  '<div class="dp-meter" hidden><i></i></div></div>'+
  '<div class="dp-foot"><button class="action blue" data-recover="guide">跟着航标</button>'+
  '<button class="action gold" data-recover="raise">长按'+verb+'</button></div>'+
  '<div role="status" class="dp-news" hidden></div>'+
  '<div class="dp-shade" hidden><section><h3>暂停'+verb+'</h3><p>依次点亮两处航标，沿光点找到'+(meal?'海王':'失物')+'。点水面游动，或用「跟着航标」。进圈后长按或连点「'+verb+'」。</p>'+
  '<p>方向键或 WASD 游动，F 跟标，空格'+verb+'，P 暂停，R 返航。完成即存档，提前返航可以重新下水。</p>'+
  '<div><button data-recover="resume" class="action gold">继续'+verb+'</button><button class="action blue" data-recover="leave">先回岸上</button></div></section></div></div>',
  ()=>pause(!s.paused),true);
 const box=document.getElementById('deep-swim'),q=sel=>box.querySelector(sel),canvas=q('canvas'),c=canvas.getContext('2d');
 const btn=id=>q('[data-recover="'+id+'"]'),screen=q('.dp-shade'),raise=btn('raise'),meter=q('.dp-meter'),notice=q('.dp-news');
 const info=Object.fromEntries([...box.querySelectorAll('[data-read]')].map(el=>[el.dataset.read,el]));
 const put=(el,v)=>{if(el.textContent!==v)el.textContent=v};
 function render(){
  if(finished||!box.isConnected)return;
  TideBondArt.recover(c,run,waters[zone],g.period);
  put(info.air,'氧气 '+Math.ceil(s.air)+' 秒');put(info.count,'航标 '+s.stage+' / 2');
  const left=s.air/s.maxAir;
  q('.dp-air b').style.width=100*left+'%';q('.dp-air').classList.toggle('low',left<.25);
  notice.hidden=s.cool<=0||s.near;if(!notice.hidden)put(notice,s.status);
  put(info.command,s.near?'原地长按或连点　'+Math.floor(s.hold*100)+'%':s.auto?'正在跟标，方向键可接管':s.stage===2?meal?'靠近海王，交出保温食盒':'去发光的失物旁打捞':'点水面游动，沿光点依次靠近两处航标');
  put(btn('guide'),s.near?'已就位':s.auto?'跟标中…':'跟着航标');
  put(raise,s.near?s.held?verb+'中…':'长按'+verb:meal?'靠近海王':'靠近失物');
  meter.hidden=!s.near;meter.querySelector('i').style.width=100*s.hold+'%';
  raise.classList.toggle('ready',s.near)
 }
 function done(){
  if(finished)return;
  finished=true;held=null;keys.clear();run.close();returnTo(s.done)
 }
 function pause(flag=true){
  if(finished||s.done)return;
  held=null;keys.clear();run.pause(flag);screen.hidden=!s.paused;
  for(const el of box.querySelectorAll('.dp-head,.dp-foot,canvas'))el.inert=s.paused;
  if(s.paused)btn('resume').focus({preventScroll:true});
  render()
 }
 function down(key){
  if(held!==null||s.paused||s.done||finished)return;
  if(run.press(true)){held=key;start=s.hold;sfx('net')}
  render()
 }
 function up(key,cancel=false){
  if(key!==held)return;
  held=null;run.press(false);
  if(!cancel&&s.near&&s.hold-start<.21)run.raise((.21-(s.hold-start))*(s.relaxed?.74:1.18));
  if(s.done)done();else render()
 }
 function keydown(e){
  const key=e.code;
  if(key==='Escape'||key==='KeyP'){if(!e.repeat)pause(!s.paused);return true}
  if(key==='KeyR'){if(!e.repeat)done();return true}
  if(s.paused){
   if(['Enter','Space','KeyE'].includes(key)&&!e.repeat){if(document.activeElement===btn('leave'))done();else pause(false)}
   return key!=='Tab'
  }
  if(key==='Tab')return false;
  if(moves.includes(key))keys.add(key);
  if(!e.repeat){
   if(key==='KeyF')run.guide();
   if(['Space','Enter','KeyE'].includes(key)){
    const focus=document.activeElement;
    if(key==='Enter'&&box.contains(focus)&&focus.matches('button')&&focus!==raise)focus.click();else down(key)
   }
  }
  return true
 }
 const dir=(a,b)=>Number(keys.has(a)||keys.has(b));
 function tick(dt){
  if(s.paused||finished)return;
  run.step(dt,{x:dir('ArrowRight','KeyD')-dir('ArrowLeft','KeyA'),y:dir('ArrowDown','KeyS')-dir('ArrowUp','KeyW')});
  if(s.done)done();else render()
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||s.paused||finished)return;
  const v=TidePad.point(e,canvas);run.point(v.x*640-32,v.y*360-44);render()
 };
 btn('pause').onclick=()=>pause();btn('resume').onclick=()=>pause(false);
 btn('guide').onclick=()=>{run.guide();render()};
 btn('return').onclick=btn('leave').onclick=done;
 raise.onpointerdown=e=>{
  if(e.button!==0||s.paused||finished||held!==null)return;
  e.preventDefault();raise.setPointerCapture(e.pointerId);down(e.pointerId)
 };
 raise.onpointerup=e=>up(e.pointerId);
 raise.onpointercancel=raise.onlostpointercapture=e=>up(e.pointerId,true);
 raise.onclick=e=>{if(e.detail===0&&!e.pointerType){down('tap');up('tap')}};
 render();player({pause,tick,keydown,keyup(e){keys.delete(e.code);up(e.code)}})
}
root.TideRecoveryUI={open}
})(globalThis);
