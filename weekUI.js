/* 日期和鱼情可以随意翻看。明天的去处需再确认，过夜走老屋的临行提醒和起床剧情。 */
window.TideWeekUI=(()=>{
'use strict';
const W=TideWeek,B=TideFishBook,A=TideDeepArt;
function open(g,{back,business,action,panel,icon,overlay,go,rest,player,waters,steady,refresh},state={}){
 const sheets=W.forecast(g);
 if(state.day!==g.day)Object.assign(state,{day:g.day,index:0,pos:0,target:''});
 let clock=2.4,paint=null,wait=0;
 function draw(focus=''){
  const i=state.index,d=sheets[i],rows=W.places(d);
  const tomorrow=i===1,later=i>1;
  const again=()=>refresh(state);
  const index=state.pos%d.fish.length,q=d.fish[index],f=B.list[q.id],band=B.layers[f.layer];
  const fishKey='fish/'+q.id;
  const selected=tomorrow&&[...rows,{id:fishKey,title:q.title,label:'看图鉴'}].find(o=>o.id===state.target);
  if(!selected)state.target='';
  const act=(id)=>()=>{
   if(later)return;
   if(!tomorrow){
    // 收到新鱼后未收录优先级会变化。回到潮历时仍停在刚才那尾。
    go(id,()=>{
     const same=g.day===state.day&&g.period===d.period;
     const pos=same?W.fishing(g).findIndex(o=>o.id===q.id):-1;
     state.pos=Math.max(0,pos);again()
    });return
   }
   state.target=state.target===id?'':id;
   draw(id===fishKey?'.week-look':'.week-list .action:nth-child('+(1+rows.findIndex(v=>v.id===id))+')')
  };
  const jump=n=>{state.index=(n+W.days)%W.days;state.pos=0;state.target='';draw('.week-days .picked')};
  const flip=step=>{
   if(state.target===fishKey)state.target='';
   state.pos=(index+step+d.fish.length)%d.fish.length;
   draw(step<0?'.week-prev':'.week-next')
  };
  const ribbon=sheets.map((v,k)=>{
   const weather=v.weather[0]===v.weather[2]?v.weather[0]:v.weather[0]+'→'+v.weather[2];
   const tag=v.story?.id===11?'周年宴':v.season?B.festival(v):v.garden.newly?'新收成':v.atRisk?'鲜价将止':weather;
   const words='<strong>'+(k===0?'今 · ':k===1?'明 · ':'第 ')+v.day+(k<2?'':' 天')+'</strong><small>'+tag+'</small>';
   return action(words,()=>jump(k),'week-date '+(k===i?'picked':v.season||v.story?.id===11?'gold':'blue'))
  }).join('');
  const time=q.slots.length===3?'全天':q.slots.map(k=>['日','昏','夜'][k]).join(' / ');
  const weather=d.weather.map((s,k)=>['日','昏','夜'][k]+' '+s).join('　');
  const fishActive=state.target===fishKey;
  const look=later?'<span class="week-meters">符合出没条件</span>':
    action(fishActive?'✓ 已选':tomorrow?'明早查图鉴':'查图鉴',act(fishKey),'week-look '+(fishActive?'picked':'gold'));
  const tank='<aside class="week-tank"><div class="week-wind">'+weather+'</div>'+
   '<div class="week-sea"><canvas width="640" height="360" aria-hidden="true"></canvas><b>'+f.rank+' · '+(q.missing?'未收录':'已收录')+'</b>'+
   '<em>'+(index+1)+' / '+d.fish.length+'</em><strong>'+q.title+'</strong></div>'+
   '<div class="week-depth">'+time+'　·　'+band.from+'–'+band.to+' 米</div>'+
   '<div class="week-turn">'+action('‹',()=>flip(-1),'teal week-prev')+look+action('›',()=>flip(1),'teal week-next')+'</div></aside>';
  const list=rows.map(o=>{
   const pick=state.target===o.id;
   const text=icon(o.icon)+'<span><strong>'+o.title+'</strong><small>'+o.detail+'</small></span>';
   return later?'<div class="week-note">'+text+'</div>':
    action(text+'<em>'+(pick?'✓ 已选':o.label)+'</em>',act(o.id),'dawn-card'+(pick?' chosen':''))
  }).join('');
  const tag=d.candy?d.candy:d.atRisk&&d.season?d.atRisk+' 尾鱼过夜后恢复原价。':d.capacity&&d.crew?'阿涛这趟带回 '+d.crew+' 尾鱼。':'';
  const info=d.market;
  const tip=info&&!selected?TideCoast.tags.D+' '+Port.fish[info.fish]+' +3 · 散客 '+info.seats+' 桌'+(tomorrow?' · 可排明晚主打':later?' · 预估':' · 今晚') :later?'按当前安排预估，未计入手动收获和买卖。后天起只可预览。':
   selected?'明早先去 · '+selected.title+(sheets[0].farewells?'。今天还有街坊故事。':'。再点一次可取消。'):
   tomorrow?'选一件事，再确认过夜。起床消息会先送达。':
   '点卡片现在去办。选明天可安排起床去处。';
  const foot='<div class="week-foot"><span>'+(selected||info?'':tag)+tip+'</span>'+
   (info&&business&&!later?action(tomorrow?'安排明晚':'潮汐日历',()=>business(again,i),'teal tc-open'):'')+
   (selected?action('睡醒'+selected.label,()=>rest(selected.id,again),'gold week-rest'):later?action('看明天',()=>jump(1),'teal'):'')+action('返回',back,'blue')+'</div>';
  const title='七日潮历　·　第 '+d.day+' 天';
  panel(title,'book','<div class="week-panel"><div class="week-days">'+ribbon+'</div><div class="week-grid">'+tank+
   '<div class="week-list">'+list+'</div></div>'+foot+'</div>',back,true);
  const get=s=>overlay.querySelector('.week-panel '+s);
  overlay.querySelectorAll('.week-days button').forEach((b,j)=>{
   const v=sheets[j];
   b.setAttribute('aria-pressed',String(j===i));
   b.setAttribute('aria-label',v.date+' 第 '+v.day+' 天 '+(v.weather[0]===v.weather[2]?v.weather[0]:v.weather[0]+'转'+v.weather[2])+' '+v.season+(v.story?.id===11?' 周年宴':''))
  });
  get('.week-prev').setAttribute('aria-label','上一种鱼');
  get('.week-next').setAttribute('aria-label','下一种鱼');
  if(tomorrow)overlay.querySelectorAll('.week-list button,.week-look').forEach(b=>b.setAttribute('aria-pressed',String(b.matches('.chosen,.picked'))));
  if(focus)get(focus)?.focus({preventScroll:true});
  const c=get('canvas').getContext('2d'),zone=['D','C','B','D'][f.layer];
  c.imageSmoothingEnabled=false;
  paint=()=>{
   A.water(c,f.layer,waters[zone],clock,B.periods[q.slots[0]]);
   const size=[28,29,30].includes(q.id)?5.2:6;
   const x=320+Math.sin(clock*.54)*32,y=164+Math.sin(clock*1.1)*10;
   if(q.missing){
    const glow=c.createRadialGradient(x,y,24,x,y,182);
    glow.addColorStop(0,'#fff2ae');glow.addColorStop(.5,'#98eeeec7');glow.addColorStop(1,'#89ebdf00');
    c.fillStyle=glow;c.fillRect(0,0,640,360)
   }
   A.fish(c,q.id,x,y,1,clock,size,q.missing)
  };
  paint();
  controls={jump,flip};player(control)
 }
 let controls;
 const control={tick(dt){
  if(!steady){clock+=dt;wait+=dt;if(wait>=.105){paint();wait=0}}
 },pause(){},keydown(e){
  const k=e.code;
  if(/^Digit[1-7]$/.test(k)){if(!e.repeat)controls.jump(+k.slice(-1)-1);return true}
  if(['KeyA','KeyD','PageUp','PageDown'].includes(k)){
   if(!e.repeat)controls.jump(state.index+(['KeyA','PageUp'].includes(k)?-1:1));return true
  }
  if(['KeyW','KeyS','BracketLeft','BracketRight'].includes(k)){
   if(!e.repeat)controls.flip(['KeyW','BracketLeft'].includes(k)?-1:1);return true
  }
  return false
 }};
 draw();return control
}
return {open}
})();
