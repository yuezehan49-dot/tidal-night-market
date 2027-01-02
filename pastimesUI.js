/* 复用沿岸海景、蟹与原厨房。小游戏只接管当前面板，离开时没有独立计时器或全局监听。 */
((root)=>{
'use strict';
const M=root.TidePastimes;
const text=(el,n)=>{if(el.textContent!==n)el.textContent=n};
const names={water:'浪下',empty:'已拾',crab:'螃蟹 ×',pearl:'珍珠 +3',shell:'彩贝 +1'};
const wash={bag:'已收篓',crab:'螃蟹掀翻了篓',wave:'浪回来了',miss:'本桌收盘',helped:'整桌上齐',clean:'全对 · 额外 +2'};
const cue={shore:'赶海',study:'记菜',serve:'传菜',peek:'再看一眼',wash:'换轮'};
const labels=['煎鱼','鲷鱼饭','墨汁面'];
const customers=['girl','carpenter','aunt','father','chef'];
const card=(n)=>'<span class="keys-only">'+n+' </span>';
const rows=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function board(beach){
 return '<div class="pg-scene"><canvas width="'+(beach?480:352)+'" height="'+(beach?100:74)+'" aria-hidden="true"></canvas>'+
  (beach?'':'<div class="pg-order" role="status"></div>')+'<div class="pg-cover" hidden>已暂停 · 计时停止</div></div>'
}
function prepare(el,beach,u,g){
 const paper=el.querySelector('.pg-scene canvas'),ctx=paper.getContext('2d'),holder=el.querySelector('.pg-order');
 ctx.imageSmoothingEnabled=false;
 const {r,oval,star,log}=root.TidePierPaint.paint(ctx);
 const bg=document.createElement('canvas');bg.width=paper.width;bg.height=paper.height;
 const scene=bg.getContext('2d');scene.imageSmoothingEnabled=false;
 let last;
 if(beach){
  const backdrop=g.period==='day'?u.seascapes.C:u.seascapes.B;
  const water=()=>{
   if(!paper.isConnected)return;
   scene.drawImage(backdrop,0,-72,480,271);
   scene.fillStyle=g.period==='night'?'#132c5477':'#195e7b42';scene.fillRect(0,0,480,100);
   if(last)draw(last)
  };
  scene.fillStyle='#195a77';scene.fillRect(0,0,480,100);
  if(backdrop.naturalWidth)water();else backdrop.addEventListener?.('load',water,{once:true})
 }else{
  const art=root.TideKitchenArt(scene);art.backdrop();art.lamp(28,23);art.lamp(322,23)
 }
 let signature='';
 function shore(s,t){
  const wash=s.phase==='wash',danger=!wash&&s.limit-s.age<=1;
  const flood=wash?56*Math.sin(Math.PI*s.age/s.limit):Math.max(0,1-s.limit+s.age)*37;
  r(0,40,480,60,'#d5814e');r(0,44,480,56,'#ffcb79');r(0,47,480,53,'#ffdf99');
  for(let j=0;j<30;j++)r(j*181%481,50+j*7%51,3+j%4,1,j%3?'#e88e58':'#fff2bc');
  for(let i=0;i<5;i++){
   const x=48+96*i,y=75,pool=M.pool(s,i),rise=u.steady?0:Math.sin(t*4+i)*1.35;
   oval(x,y+5,39,16,'#d6804a');oval(x,y+3,38,16,'#9f5746');oval(x,y+1,37,16,'#248491');
   oval(x,y,34,14,'#55cebf');r(x-22,y+3,11,2,'#c0fadc');r(x+18,y-4,8,1,'#cffae9');
   if(pool==='crab')root.TideMarine.draw(ctx,2,x,y-2+rise,1,t,.82);
   if(pool==='shell')root.Art.icon(ctx,'shell',x,y-1+rise,1.94);
   if(pool==='pearl'){
    oval(x,y,14,12,'#94503e');oval(x,y-1,12,11,'#f4a32a');oval(x,y-2,10,10,'#ffed91');
    oval(x-3,y-5,4,3,'#fffbdc');star(x+16,y-7+rise,'#fff',3);star(x-15,y+5-rise)
   }
   if(pool==='water')for(let j=0;j<3;j++)oval(x+(j-1)*12,y+rise-j%2*5,2,2,'#f5ffdb');
   if(pool==='empty')star(x,y,'#167776',4)
  }
  for(let j=0;j<120;j++){
   const y=48+flood+Math.sin(t*2+j*.18)*2.8+Math.cos(j*.29-t*2.4)*1.8;
   r(j*4,39,4,y-38,danger?'#296790':'#248b9e');r(j*4,y-6,4,5,'#61d6cb');r(j*4,y-1,4,2,'#e6fff0')
  }
  for(let j=0;j<30;j++)r((j*47+Math.sin(t+j)*4)%480,21+j*13%20,3+j%6,1,'#ffefbd91');
  log(0,32,74,7,1);root.Art.person(ctx,'hero',29,31,1,t,'idle',.93);
  root.Art.icon(ctx,'bag',55,24,1.17)
 }
 function relay(s,t){
  const basket=s.plan[s.round].order;
  root.Art.person(ctx,'hero',36,67,1,t,'idle',1.42);
  root.Art.person(ctx,customers[s.round],315,67,-1,t,s.phase==='wash'?'eat':'idle',1.3);
  log(0,62,352,12,1);
  const key=[s.round,s.phase,s.at,s.paused].join('/');
  if(key===signature)return;
  signature=key;
  holder.innerHTML=s.paused?'':basket.map((item,j)=>{
   const seen=s.phase!=='serve'||j<s.at,hot=s.phase==='serve'&&j===s.at;
   const status=j<s.at?(s.hit[j]?'ok':'bad'):hot?'next':'';
   const caption=seen?labels[item]+(status==='ok'?'正确':status==='bad'?'有误':''):hot?'当前一份':'未传';
   return '<span class="'+status+'" aria-label="第 '+(j+1)+' 份，'+caption+'">'+
    (seen?u.icon('dish'+item)+'<b>'+(item+1)+'</b>':'?')+(j<s.at?'<i>'+(s.hit[j]?'✓':'×')+'</i>':'')+'</span>'
  }).join('');
  u.sprites(holder)
 }
 function draw(s){
  last=s;ctx.drawImage(bg,0,0);const t=u.steady?0:s.clock;
  if(beach)shore(s,t);else relay(s,t)
 }
 return draw
}
function open(g,id,u){
 if(!M.unlocked(g,id))return u.back();
 const {action:a,bar,panel,back,overlay,sound}=u;
 const beach=id==='shore',title=M.titles[id],icon=beach?'shell':'dish1';
 const stats=()=>'<div class="pg-stats"><span>最佳 <b>'+M.best(g,id)+'</b> / 30</span><span>今天 <b>'+M.today(g,id)+'</b> 分</span><span>今日已领 <b>'+M.reward(M.today(g,id))+'</b> / 12 枚</span></div>';
 const tiers=()=>'<div class="pg-tiers">'+M.ranks.map(([score,coins])=>'<span class="'+(M.today(g,id)>=score?'won':'')+'">'+score+' 分 <b>+'+coins+' 枚</b></span>').join('')+'</div>';
 const contents=body=>'<div class="pg-wrap '+(beach?'pg-shore':'pg-relay')+'">'+body+'</div>';
 function intro(){
  const rule=beach?'点水洼捡彩贝，避开螃蟹。珍珠退潮最后才露出，值 3 分。<br>回浪前点「收篓」才算分，碰蟹或被浪卷走只丢这一篓。':
   '从左到右记住菜牌，翻面后按顺序传菜。传对一份得 1 分。<br>每桌可以再看一次，不看提示且整桌全对加 2 分。';
  const keys=beach?'1–5 拾取，空格收篓':'1–3 传菜，空格再看';
  panel(title+' · 五轮小赛',icon,contents(stats()+board(beach)+'<p class="pg-rule">'+rule+'</p>'+tiers()+
   '<div class="pg-tip">'+card(keys+'　')+'不耗鱼货，按当天最高档补差额。</div>'+
   bar(a(u.relaxed?'开始 · 舒缓':'开始小赛',run),a('返回',back,'blue'))),back,true);
  const preview=M.begin(g,id,{seed:g.day});if(beach)preview.age=3.74;
  prepare(overlay.querySelector('.pg-wrap'),beach,u,g)(preview)
 }
 function result(s){
  const report=M.settle(g,s);
  if(report){
   if(report.record||report.coins)root.Port.log(g,title+' · '+s.score+' 分'+(report.coins?' · 奖励 +'+report.coins+' 枚':''));
   u.save()
  }
  const gift=!report?'本局未入账':report.coins?'本局到账 +'+report.coins+' 枚':M.today(g,id)<6?'还差 '+(6-M.today(g,id))+' 分到第一档':'当天这一档已领取';
  const line=beach?'满篓':'全对且没看提示';
  const more=M.ranks.find(([score])=>score>M.today(g,id));
  const next=!more?'今天的奖励已领满，仍能冲击最高纪录。':'下一个目标 '+more[0]+' 分，可再领 '+(more[1]-M.reward(M.today(g,id)))+' 枚。';
  const slips='<div class="pg-rounds">'+s.drops.map((n,i)=>'<span>第 '+(i+1)+(beach?' 潮':' 桌')+'<b>+'+n+'</b></span>').join('')+'</div>';
  panel(title+' · '+(report?.record?'新纪录':'本局完成'),icon,contents('<div class="pg-score">'+u.icon(icon)+'<strong>'+s.score+' 分</strong><span>'+gift+'</span></div>'+
   slips+stats()+tiers()+'<p class="pg-rule">'+line+' '+s.clean+' 轮。'+next+'</p>'+
   bar(a('再来一局',run),a('查看玩法',intro,'teal'),a('返回',back,'blue'))),back,true);
  sound(report?.coins?'coin':'bell')
 }
 function run(){
  const s=M.begin(g,id,{relaxed:u.relaxed,seed:Math.floor(Math.random()*4294967296)});
  if(!s)return back();
  const flip=flag=>{
   if(M.pause(s,flag)){sound('tap');render(true)}
  };
  const leave=()=>{if(s.paused)back();else flip(true)};
  const choices=rows(beach?5:3,i=>'<button type="button" class="pg-opt" data-pick="'+i+'">'+card(i+1)+
    (beach?'':u.icon('dish'+i))+'<b>'+(beach?'浪下':labels[i])+'</b></button>');
  const html='<div class="pg-head"><span></span><strong></strong><b></b></div><div class="pg-time"><i></i></div>'+
    board(beach)+'<div class="pg-options">'+choices+'</div><div class="pg-hint" role="status"></div>'+
    '<div class="pg-ctl"><button type="button" class="action gold pg-main"></button>'+
    '<button type="button" class="action teal pg-pause">暂停</button><button type="button" class="action blue pg-exit">离开</button></div>';
  panel(title+(u.relaxed?' · 舒缓':''),icon,contents(html),leave,true);
  const el=overlay.querySelector('.pg-wrap'),find=x=>el.querySelector(x);
  const head=find('.pg-head span'),score=find('.pg-head strong'),seconds=find('.pg-head b'),time=find('.pg-time i');
  const main=find('.pg-main'),pause=find('.pg-pause'),quit=find('.pg-exit'),note=find('.pg-hint'),cover=find('.pg-cover');
  const controls=[...el.querySelectorAll('.pg-opt')],draw=prepare(el,beach,u,g);
  let drawn=-1,stage='',last='';
  function render(force=false){
   const key=[s.round,s.phase].join('/');
   if(stage!==key){
    if(s.phase==='wash')sound(s.fault?'miss':s.clean&&s.drops.at(-1)>=6?'good':'stamp');
    else if(s.phase==='serve'||stage)sound('tap');
    stage=key;force=true
   }
   const left=Math.max(0,s.limit-s.age),low=s.phase===(beach?'shore':'serve')&&left<1;
   const tick=Math.ceil(left*s.pace*10);
   if(force||s.clock-drawn>=1/30){drawn=s.clock;draw(s)}
   const signature=[key,s.taken,s.at,s.paused,s.peek,tick,low,s.message,beach?controls.map((_,i)=>M.pool(s,i)).join():''].join('|');
   if(!force&&last===signature)return;
   last=signature;cover.hidden=!s.paused;el.classList.toggle('pg-low',low&&!s.paused);
   text(head,(s.round+1)+' / 5　'+cue[s.phase]);text(score,s.score+' 分'+(s.phase==='shore'?'　篓中 '+s.pot:s.phase==='serve'?'　已传 '+s.at+'/'+s.plan[s.round].order.length:''));
   text(seconds,s.paused?'已暂停':(tick/10).toFixed(1)+' 秒');
   time.style.transform='scaleX('+Math.max(0,left/s.limit)+')';
   const enabled=!s.paused&&(beach?s.phase==='shore':s.phase==='serve');
   controls.forEach((button,i)=>{
    let type;
    if(beach){
     type=M.pool(s,i);button.dataset.type=type;
     text(button.querySelector('b'),names[type])
    }
    button.disabled=!enabled||type==='empty'||type==='water';
    button.setAttribute('aria-label','第 '+(i+1)+(beach?' 个水洼，'+names[type]:' 道菜，'+labels[i]))
   });
   main.disabled=!enabled||(beach?!s.pot:s.peek);
   text(main,beach?'收篓'+(s.pot&&s.phase==='shore'?' +'+s.pot:''):s.peek?'已看提示':'再看一眼');
   text(pause,s.paused?'继续':'暂停');text(quit,s.paused?'放弃本局':'离开');
   let tip=s.phase==='wash'?wash[s.message]+'　这轮 +'+s.drops.at(-1):
    beach?low?'回浪！现在收篓':s.message==='pearl'?'珍珠 +3，别忘了收篓':'捡彩贝，避开螃蟹，回浪前收篓':
    s.phase==='study'?'从左到右记住菜牌，翻面再传':s.phase==='peek'?'再看一次，顺序不变':
    s.message==='wrong'?'这份传错了，继续下一份':s.message==='right'?'传对了，继续！':'按刚才的顺序传菜';
   if(s.paused)tip='继续可回到原处。放弃不计分，不扣鱼货。';
   text(note,tip);note.classList.toggle('pg-warn',!s.paused&&(low||s.fault))
  }
  function decide(k){
   if(!M.play(s,k))return;
   if(s.phase!=='wash')sound(s.message==='wrong'&&s.phase!=='peek'?'miss':'tap');
   render(true)
  }
  const bind=(b,fn)=>{
   b.onpointerdown=e=>{if(e.isPrimary===false||e.button!==0||b.disabled)return;e.preventDefault();fn()};
   b.onclick=e=>{if(!e.detail&&!e.pointerType&&!b.disabled)fn()}
  };
  controls.forEach((b,i)=>bind(b,()=>decide(i)));bind(main,()=>decide('main'));
  pause.onclick=()=>flip(!s.paused);quit.onclick=leave;
  u.player({
   pause(){if(!s.paused)flip(true)},
   keydown(e){
    if(e.ctrlKey||e.altKey||e.metaKey)return false;
    const k=e.code,number=/^(Digit|Numpad)[0-9]$/.test(k);
    if(!number&&!['Escape','Space','KeyE','KeyP'].includes(k))return false;
    if(!e.repeat){
     if(k==='Escape')leave();
     else if(k==='KeyP')flip(!s.paused);
     else if(s.paused&&!number)flip(false);
     else decide(number?Number(k.at(-1))-1:'main')
    }
    return true
   },
   tick(dt){
    if(s.paused||document.hidden||!el.isConnected)return;
    M.advance(s,dt);if(s.phase==='done')result(s);else render()
   }
  });
  render(true)
 }
 intro()
}
root.TidePastimesUI={open}
})(globalThis);
