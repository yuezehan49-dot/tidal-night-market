/* 双灶试做和火候复盘。只读本场票据，跳转到练习时把正式回执留在闭包里。 */
((host)=>{
'use strict';
function open({panel,action,icon,overlay,orders,actual,paid,back,practice,relaxed,touchHints=()=>false}){
 const C=host.TideRushCoach,P=host.Port,R=host.TideRush;
 const example=C.demo(P,orders,relaxed);
 if(!example)throw Error('试做菜单不可用');
 const books=[];
 if(actual)books.push({name:actual.trial?'试做结果':'本场出菜',...C.analyze(actual)});
 if(paid&&paid!==actual)books.push({name:'本场出菜',...C.analyze(paid)});
 books.push({name:'双灶示范',...C.analyze(example)});
 let touch=touchHints();
 let book=books[0],index=0,playing=false,at=book.length;
 const query=s=>overlay.querySelector(s);
 const row=(order,i)=>action('<b>'+order.id+'</b>'+icon('dish'+order.dish)+'<span>'+P.food[order.dish]+'</span><span>'+order.client+'</span>'+
  '<span class="rc-taste"></span><strong></strong><span class="rc-rail" aria-hidden="true"><i></i></span><span class="rc-mark"></span><em></em>',
  ()=>select(i),'rc-row');
 const tabs=books.map(b=>action(b.name,()=>pick(b),'rc-tab blue')).join('');
 const play=action('回放全单',toggle,'rc-play blue');
 const jump=action('看这锅',revisit,'rc-jump blue');
 const start=slow=>action(slow?'舒缓试做':'标准试做',()=>practice(slow),slow===relaxed?'gold':'teal');
 const html='<section id="pot-notes"><div class="rc-head">'+tabs+'<span></span><strong></strong></div>'+
  '<div class="rc-stack">'+orders.map(row).join('')+'</div>'+
  '<div class="rc-card" aria-live="polite"><b></b><span></span><span></span><span></span><span></span></div>'+
  '<div class="rc-keys">'+play+jump+'<small>点菜看火候 · 试做不扣鱼、不入账</small>'+start(false)+start(true)+action('返回',back,'blue')+'</div></section>';
 panel('双灶 · 火候复盘','dish0',html,back,true);
 const root=query('#pot-notes');
 root.style.setProperty('--enter',R.greenAt*100+'%');root.style.setProperty('--leave',R.greenEnd*100+'%');
 const all=s=>[...overlay.querySelectorAll(s)];
 const cards=all('.rc-row').map(el=>({el,side:el.querySelector('strong'),taste:el.querySelector('.rc-taste'),pointer:el.querySelector('i'),status:el.querySelector('.rc-mark'),stars:el.querySelector('em')}));
 const tabsList=all('.rc-tab'),advice=all('.rc-card > *'),tag=query('.rc-head span'),time=query('.rc-head strong'),resume=query('.rc-play'),jumpTo=query('.rc-jump');
 resume.setAttribute('aria-keyshortcuts','P');jumpTo.setAttribute('aria-keyshortcuts','R');
 const put=(el,text)=>{if(el.textContent!==text)el.textContent=text};
 function select(i){
  if(i<0||i>=orders.length)return;
  index=i;
  const r=book.rows[i];
  cards.forEach((c,j)=>c.el.setAttribute('aria-pressed',i===j?'true':'false'));
  jumpTo.disabled=r.opened===null||r.elapsed<.01;
  const when=r.opened===null?'':' · '+C.sec(r.opened)+' 秒开火';
  const summary=r.at===null?r.heatMsg:'第 '+(r.index+1)+' 份 · '+C.sec(r.at)+' 秒起锅';
  const cues=C.cues(r,touch);
  const text=[r.order.id+' 桌'+when,summary,cues.flavor,cues.timing,r.link];
  advice.forEach((el,j)=>put(el,text[j]))
 }
 function paint(){
  const last=at>=book.length;
  put(time,C.sec(at)+' / '+C.sec(book.length)+' 秒');
  put(resume,playing?'暂停回放':last?'回放全单':'继续回放');
  for(const [i,r] of book.rows.entries()){
   const c=cards[i],stage=last?'done':C.frame(r,at);
   const done=last||stage.stage==='done';
   const pct=done?r.heat:stage.progress;
   c.pointer.style.left=(pct*100).toFixed(2)+'%';
   c.pointer.hidden=done?r.opened===null:stage.stage==='waiting';
   const mark=done?r.mark:stage.label;
   put(c.status,mark);
   const state=done?r.at===null?'waiting':r.good?'good':'off':stage.stage;
   if(c.el.dataset.status!==state)c.el.dataset.status=state;
   const score=done&&r.stars?'★'.repeat(r.stars)+(r.matched?' ✓':' ×'):done?'—':stage.stage==='ready'?C.cues(r,touch).fire:stage.stage==='warm'?'烹调中':'';
   put(c.stars,score)
  }
 }
 function labelRows(){
  for(const [i,r] of book.rows.entries()){
   const c=cards[i],o=r.order;
   put(c.side,r.side);put(c.taste,r.flavor);
   c.el.setAttribute('aria-label',o.id+' 桌 '+P.food[o.dish]+' · '+o.client+'要'+r.flavor+' · '+r.side+' · '+r.mark+(r.stars?' · '+r.stars+' 星 · '+C.cues(r,touch).flavor:''));
  }
 }
 function pick(b){
  book=b;at=b.length;playing=false;
  tabsList.forEach((tab,j)=>tab.setAttribute('aria-pressed',books[j]===book?'true':'false'));
  put(tag,(b.pace>1?'舒缓':'标准')+' · 完美 '+b.perfect+' / '+orders.length+' · 双锅 '+b.pairs+' 次');
  labelRows();
  resume.disabled=b.length<=0;
  select(index);paint()
 }
 function revisit(){
  const r=book.rows[index];
  if(jumpTo.disabled)return;
  at=Math.max(0,r.opened-.18);playing=true;paint()
 }
 function toggle(){
  if(resume.disabled)return;
  if(at>=book.length)at=0;
  playing=!playing;paint()
 }
 function pause(){if(playing){playing=false;paint()}}
 function tick(dt){
  if(touch!==touchHints()){touch=touchHints();labelRows();select(index);paint()}
  if(!playing)return;
  at=Math.min(book.length,at+dt);
  if(at>=book.length)playing=false;
  paint()
 }
 function keydown(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return false;
  if(/^Digit[0-9]$/.test(e.code)){if(!e.repeat)select(Number(e.code.at(-1))-1);return true}
  if(e.code==='Space'&&!overlay.contains(document.activeElement?.closest('button'))){
   if(!e.repeat)toggle();return true
  }
  if(e.code==='KeyP'){if(!e.repeat)toggle();return true}
  if(e.code==='KeyR'){if(!e.repeat)revisit();return true}
  return false
 }
 pick(book);
 return {tick,pause,keydown}
}
host.TideRushCoachUI={open}
})(globalThis);
