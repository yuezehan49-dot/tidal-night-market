/* 代做只负责选择和计时。上桌、扣料、任务和小票仍走原厨房。 */
((root)=>{
'use strict';
const C=root.TideChef;
function choose(g,i,dish,guest,back,start,ops){
 const {icon,panel,bar,action}=ops,price=ops.price||(q=>root.Port.dishQuote(g,dish,q,true));
 const compare=C.compare(g,i,price);
 if(!compare)return start(null);
 const {options,rank,next,remaining,faster}=compare,plate=guest.plate||root.Port.food[dish];
 const fav=guest.fav==='spicy'?'香辣':'清淡';
 const title='<div class="cf-guest">'+icon('dish'+dish)+'<div><b>'+plate+'　·　已上桌 '+options[0].work.number+' 份</b><small>'+
  guest.name+'　想吃'+fav+(ops.ingredient?'　·　用 '+ops.ingredient+' × 1':'')+'</small></div></div>';
 const progress=next?'再做 '+remaining+' 份升为'+next.name+'　'+next.seconds+' 秒 / '+next.fee+' 枚':'满级　每份 '+rank.seconds+' 秒 / '+rank.fee+' 枚';
 const track='<div class="cf-rank"><div><b>'+rank.name+' Lv.'+rank.level+' · 已做 '+rank.n+' 份</b><span>'+progress+'</span></div>'+
  '<i>'+Array.from({length:C.levels.at(-1).from},(_,n)=>'<em class="'+(n<rank.n?'cf-full':'')+'"></em>').join('')+'</i></div>';
 const make=({work,net},k)=>'<section><h3>'+icon(k?'coin':'book')+(k?'雇厨师':'自动做')+'<span class="keys-only">'+(k+1)+'</span></h3>'+
  '<p><strong>'+work.seconds+' 秒</strong><span>'+'★'.repeat(work.quality)+'☆'.repeat(3-work.quality)+'</span></p>'+
  '<div class="cf-net">净收 '+net+' 枚</div><small>'+(k?'工钱已计入 · 快 '+faster+' 秒':'按配方做 · 自动调味')+'</small>'+
  action(k?(work.affordable?'雇人做 · '+work.fee+' 枚':'还差 '+(work.fee-g.coins)+' 枚'):'自动做 · 免费',()=>start(work),k?'gold':'teal',!work.affordable)+'</section>';
 panel('这道菜交给谁？','dish'+dish,title+'<div class="cf-pick">'+options.map(make).join('')+'</div>'+track+
  '<div class="cf-note">同菜上桌 3 次解锁。上菜才扣料付钱，赏钱和任务奖励另算。</div>'+
  bar(action('亲自掌勺',()=>start(null),'blue'),action('返回',back,'blue')),back);
 ops.player({pause(){},tick(){},keydown(e){
  if(e.altKey||e.ctrlKey||e.metaKey)return false;
  const k=['Digit1','Numpad1'].includes(e.code)?0:['Digit2','Numpad2'].includes(e.code)?1:-1;
  if(k<0)return false;
  const work=options[k].work;
  if(!e.repeat&&work.affordable)start(work);
  return true
 }})
}
function cook(work,dish,guest,mark,restore,finish,cancel,ops){
 const {panel,icon,bar,action,save,sound,player}=ops,limit=Math.round(work.seconds*1000);
 let age=mark?.assist?.ms||0,closed=false,paused=restore,chapter=Math.floor(age/700);
 const sync=()=>{
  if(!mark)return;
  mark.assist={mode:work.mode,ms:Math.min(limit-1,Math.floor(age))};save()
 };
 const stop=()=>{
  if(closed)return;
  closed=true;cancel()
 };
 const pause=flag=>{
  if(closed||paused===flag)return;
  paused=flag;render();sync()
 };
 panel(work.name+' · '+(guest.plate||root.Port.food[dish]),'dish'+dish,
  '<div class="cf-cook">'+icon('dish'+dish)+'<b></b><div class="cf-line"><i></i></div><span></span></div>'+
  bar(action('暂停',()=>pause(!paused),'teal cf-pause'),action('取消 · 不扣料',stop,'blue')),stop);
 const pane=document.querySelector('.cf-cook'),label=pane.querySelector('b'),line=pane.querySelector('i'),clock=pane.querySelector('span'),button=document.querySelector('.cf-pause');
 function render(){
  label.textContent=paused?'已暂停':age<limit*.26?'备料':age<limit*.8?'掌勺':'按客人口味调味';
  line.style.width=Math.min(100,age*100/limit)+'%';button.textContent=paused?'继续':'暂停';
  clock.textContent='还需 '+(Math.ceil(Math.max(0,limit-age)/100)/10).toFixed(1)+' 秒　·　'+(work.fee?'上桌付 '+work.fee+' 枚':'免工钱')
 }
 render();if(!restore)sound('cook');
 player({
  pause(){pause(true)},
  keydown(e){
   if(e.code==='KeyP'){if(!e.repeat)pause(!paused);return true}
   if(e.code==='Escape'){if(!e.repeat)stop();return true}
   return false
  },
  tick(dt){
   if(closed||paused||document.hidden||!pane.isConnected)return;
   age+=dt*1000;
   if(age>=limit){
    closed=true;
    finish({quality:work.quality,taste:guest.fav,waited:work.seconds,work});return
   }
   render();
   if(Math.floor(age/700)>chapter){chapter++;sync()}
  }
 })
}
root.TideChefUI={choose,cook}
})(window);
