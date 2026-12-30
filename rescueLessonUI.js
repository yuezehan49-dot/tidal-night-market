/* 练习室里的旧街。光环只标记建议位置，方向、换武器和出招交给玩家。 */
((root)=>{
'use strict';
const D=TideRescueLesson;
const ring=(c,s,target)=>{
 if(!target)return;
 const dx=target.x-s.x,dy=target.y-s.worldY,arrived=Math.hypot(dx,dy)<23;
 const {x:tx,y:ty}=D.screen(s,target);
 c.save();
 c.lineWidth=2;c.strokeStyle='#88ffee';c.fillStyle='#124953b0';
 if(!arrived){
  c.setLineDash([5,7]);c.beginPath();c.moveTo(s.x,s.y);c.lineTo(tx,ty);c.stroke();
  c.setLineDash([]);c.beginPath();c.arc(tx,ty,17,0,2*Math.PI);c.fill();c.stroke();
  c.fillStyle='#edfff7';c.fillRect(tx-7,ty-2,14,4);c.fillRect(tx-2,ty-7,4,14)
 }else{
  c.strokeStyle='#79efac';c.beginPath();c.arc(tx,ty,26,0,2*Math.PI);c.stroke()
 }
 c.restore()
};
function select({panel,action,back,start,options,toggle,enabled}){
 const cards=D.valid.map((id,i)=>{
  const title=i?'灯笼鮟鱇　·　44 米':'刺豚　·　35 米';
  const note=i?'避开头灯和冲撞。一轮只震开一枚网扣。':'游出红圈。等尖刺收起，用鱼叉连挑尾链。';
  return action('<canvas width="640" height="360" aria-hidden="true"></canvas>'+
    '<b>'+(i+1)+'　'+title+'</b><span>'+note+'</span>',()=>start(id),'blue rl-card')
 }).join('');
 panel('旧街救援练习','net','<div id="rl-pick"><div class="rl-choices">'+cards+'</div>'+
  '<div class="rl-caption"><span>按 1 或 2 选目标。练习与旅程分开。<br>实战光圈开启后，危险时可按 F 游开。</span>'+
  action(enabled?'关闭实战光圈':'开启实战光圈',toggle,enabled?'teal':'blue')+
  action('返回',back,'teal')+'</div></div>',back,true);
 document.querySelectorAll('#rl-pick canvas').forEach((el,i)=>{
  const q=D.create(D.valid[i],{bg:options.bg,steady:options.steady});
  q.tick(i?1.1:1.68);
  const c=el.getContext('2d');c.imageSmoothingEnabled=false;q.draw(c)
 })
}
function open(id,{panel,back,done,options}){
 const demo=D.create(id,options),s=demo.s,m=demo.m;
 const keys=new Set(),type=demo.giant?'网扣':'尾链';
 let aim=null,trigger=null,finished=false;
 const button=(name,text,extra='blue')=>'<button class="action '+extra+'" type="button" data-rl="'+name+'">'+text+'</button>';
 panel('救援练习　·　'+demo.name+'　'+(demo.giant?'44':'35')+' 米','net',
  '<div id="rescue-lesson"><div class="rl-stage"><canvas width="640" height="360" aria-label="救援水域，点水面游动"></canvas>'+
   '<div class="rl-hud"><b id="rl-hp"></b><b id="rl-air"></b></div>'+
   '<div class="rl-stop">已暂停　·　按 P 继续</div><div id="rl-hint" aria-live="polite"></div></div>'+
  '<aside><div id="rl-move"></div>'+
   button('fire','出招　空格','gold rl-fire')+button('follow','游到光圈 F','teal')+
   button('swap','武器 Q')+'<div class="rl-pair">'+button('speed','半速 T')+button('coach','提示 G')+'</div>'+
   '<div class="rl-pair">'+button('pause','暂停 P')+button('close','换目标')+'</div>'+
   '<small>方向键或点水面游动</small></aside></div>',back,true);
 const el=document.getElementById('rescue-lesson'),sea=el.querySelector('canvas'),ctx=sea.getContext('2d');
 const b=Object.fromEntries([...el.querySelectorAll('[data-rl]')].map(n=>[n.dataset.rl,n]));
 const item=key=>el.querySelector('#rl-'+key);
 const hp=item('hp'),air=item('air'),hint=item('hint'),move=item('move');
 ctx.imageSmoothingEnabled=false;
 const say=(n,text)=>{if(n.textContent!==text)n.textContent=text};
 function draw(){
  if(!el.isConnected)return;
  demo.draw(ctx);ring(ctx,s,demo.assisted&&demo.waypoint());
  const point=demo.waypoint(),ready=demo.canFire();
  el.classList.toggle('paused',demo.paused);el.classList.toggle('can-hit',ready);
  el.classList.toggle('avoid',demo.danger());
  say(hp,type+' '+m.broken+' / 3　·　碰撞 '+m.bumps);
  say(air,'氧气 '+Math.ceil(s.oxygen)+'%');
  say(hint,demo.hint());
  say(move,!m.hp?'救援成功，等它游开。':!demo.assisted?(demo.giant?'避开冲撞，声波炮震扣。':'留心尖刺，鱼叉挑尾链。'):
   s.winding?'别换武器。等蓄力完成。':point?(demo.danger()?'点浅蓝光圈或按 F 躲避。':'离得远了，按 F 游回来。'):
   !s.guard?'点水面游近一点。':s.weapon!==demo.weapon?'先按 Q 切换到'+Port.weapons[demo.weapon]+'。':
   demo.giant?'等网扣亮起，轻按一次蓄力。':'等尖刺收起，按住出招。');
  say(b.fire,s.winding?'蓄力中':demo.giant?'震扣　空格':'挑链　空格');
  say(b.swap,'Q　'+Port.weapons[s.weapon]+'　切换');
  say(b.speed,demo.slow?'恢复原速 T':'切半速 T');say(b.coach,demo.assisted?'关提示 G':'开提示 G');
  say(b.pause,demo.paused?'继续 P':'暂停 P');
  b.follow.disabled=!point||demo.paused||!demo.assisted;
  b.swap.disabled=demo.paused||!!s.winding||!m.hp;
  b.fire.disabled=demo.paused||!m.hp;
  b.coach.setAttribute('aria-pressed',String(demo.assisted));b.speed.setAttribute('aria-pressed',String(demo.slow))
 }
 function pause(value=true){
  keys.clear();aim=null;trigger=null;demo.pause(value);draw()
 }
 const actions={follow:()=>demo.follow(),swap:()=>demo.change(),speed:()=>demo.speed(),
  coach:()=>demo.coach(),pause:()=>pause(!demo.paused),close:back,fire:()=>demo.fire()};
 function act(key){actions[key]();draw()}
 for(const [key,el] of Object.entries(b))el.onclick=()=>act(key);
 b.fire.onpointerdown=e=>{
  if(trigger!==null||e.button!==0||demo.paused)return;
  e.preventDefault();e.stopPropagation();trigger=e.pointerId;b.fire.setPointerCapture(trigger);act('fire')
 };
 b.fire.onpointerup=b.fire.onpointercancel=b.fire.onlostpointercapture=e=>{if(trigger===e.pointerId)trigger=null};
 b.fire.onclick=e=>{if(!e.detail)act('fire')};
 function point(e){
  if(aim!==e.pointerId||demo.paused)return;
  const p=TidePad.point(e,sea);demo.point(640*p.x,360*p.y)
 }
 sea.onpointerdown=e=>{
  if(aim!==null||e.button!==0||demo.paused)return;
  e.preventDefault();aim=e.pointerId;sea.setPointerCapture(aim);point(e)
 };
 sea.onpointermove=point;
 sea.onpointerup=sea.onpointercancel=sea.onlostpointercapture=e=>{if(aim===e.pointerId)aim=null};
 const moveKeys=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','KeyE'];
 const commands={KeyQ:'swap',KeyF:'follow',KeyP:'pause',KeyG:'coach',KeyT:'speed'};
 function keydown(e){
  const k=e.code;
  if(commands[k]){if(!e.repeat)act(commands[k]);return true}
  if(!moveKeys.includes(k))return false;
  if(!demo.paused&&!e.repeat){keys.add(k);if(k==='Space'||k==='KeyE')act('fire')}
  return true
 }
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 function tick(dt){
  if(finished||!el.isConnected||demo.paused)return;
  demo.tick(dt,{dx:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),dy:held('KeyS','ArrowDown')-held('KeyW','ArrowUp'),
   held:trigger!==null||!!held('Space','KeyE')});
  if(demo.result){finished=true;done(demo.result);return}
  draw()
 }
 draw();return {tick,keydown,keyup:e=>keys.delete(e.code),pause}
}
root.TideRescueLessonUI={open,select,ring}
})(globalThis);

