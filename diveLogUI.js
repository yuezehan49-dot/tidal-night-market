/* 潜点图、返港结算、海域手记共用同一份只读航迹。 */
((host)=>{
'use strict';
const R=host.TideDiveLog;
const endings={back:'平安返港',pier:'木梯返港',full:'满篓返港',oxygen:'氧气用尽',pending:'临时返航',live:'当前所在'};
const clock=t=>String(Math.floor(t/6000)).padStart(2,'0')+':'+String(Math.floor(t/100)%60).padStart(2,'0')+'.'+String(Math.floor(t)%100).padStart(2,'0');
const X=x=>66+Math.round(x*.59),Y=y=>24+Math.round((y-60)*.55);
function pin(c,s){
 const p=s.traceTarget;
 if(!p)return;
 const x=Math.round(p.x),y=Math.round(p.y-s.camera);
 if(y<12||y>348)return;
 c.save();c.strokeStyle='#143144';c.lineWidth=5;
 for(let i=0;i<2;i++){
  c.beginPath();c.moveTo(x,y-10);c.lineTo(x-10,y);c.lineTo(x,y+10);c.lineTo(x+10,y);c.closePath();c.stroke();
  c.strokeStyle='#ffdf71';c.lineWidth=2
 }
 c.fillStyle='#fff3b6';c.fillRect(x-2,y-2,4,4);c.restore()
}
function map(canvas,bg,r,marks){
 const base=document.createElement('canvas'),w=base.width=canvas.width,h=base.height=canvas.height;
 const b=base.getContext('2d'),c=canvas.getContext('2d');
 b.imageSmoothingEnabled=c.imageSmoothingEnabled=false;
 b.fillStyle='#102e47';b.fillRect(0,0,w,h);
 if(bg.naturalWidth){
  b.globalAlpha=.55;b.drawImage(bg,56,0,w-56,h);b.globalAlpha=1;
  b.fillStyle='#04244252';b.fillRect(56,0,w-56,h)
 }
 b.font='22px "Fusion Pixel 12px Proportional SC",sans-serif';b.textAlign='right';b.textBaseline='middle';
 for(let i=0;i<=48;i+=6){
  const y=Y(60+21*i);
  b.fillStyle='#c0ffee';b.fillText(i+'m',51,y);
  b.fillStyle=i%12?'#ade9dd45':'#d5f3e663';
  for(let j=58;j<w;j+=16)b.fillRect(j,y,8,2)
 }
 const ps=r.points;
 const first=marks.find(m=>m.kinds.some(([k])=>k===10));
 function path(ctx,last,p,color,width){
  ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.beginPath();
  for(let i=0;i<=last;i++){const q=ps[i];ctx.lineTo(X(q[1]),Y(q[2]))}
  if(p)ctx.lineTo(X(p.x),Y(p.y));
  ctx.stroke()
 }
 path(b,ps.length-1,null,'#0d2135d9',10);
 path(b,ps.length-1,null,'#99dcdfb5',5);
 return p=>{
  c.drawImage(base,0,0);
  path(c,p.i,p,'#134057',10);path(c,p.i,p,'#ffde82',5);
  // 航迹只认首发的时刻和地点。停在这一格也能看见水纹，不推测蓄力等级与伤害范围。
  if(first&&p.t>=first.t&&p.t-first.t<140){
   const a=(p.t-first.t)/140,q=ps[first.i],x=X(q[1]),y=Y(q[2]);
   c.save();c.beginPath();c.rect(56,0,w-56,h);c.clip();
   for(let j=0;j<3;j++){
    c.beginPath();c.arc(x,y,28+j*14+77*a,0,Math.PI*2);
    c.lineWidth=j===1?5:3;c.strokeStyle=j===1?'#ffe599':'#89ffe9';
    c.globalAlpha=(1-a)*(j===1 ? .96 : .64);c.stroke()
   }
   c.restore()
  }
  for(const m of marks){
   const q=ps[m.i],x=X(q[1]),y=Y(q[2]),v=m.kinds[0]?.[0];
   c.fillStyle='#0a3041';c.fillRect(x-9,y-9,18,18);
   c.fillStyle=m.t>p.t?'#baded6':v===15?'#ff8070':m.end?'#fff3cb':v===4?'#65f7b1':'#ffbc52';
   c.fillRect(x-6,y-6,12,12)
  }
  const x=X(p.x),y=Y(p.y);
  c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.strokeStyle='#192a43';c.lineWidth=8;c.stroke();
  c.strokeStyle='#fff5bd';c.lineWidth=4;c.stroke();
  c.fillStyle='#fff9d5';c.fillRect(x-5,y-5,10,10)
 }
}
function open(r,{zone,bg,panel,back,context,revisit,when,returnLabel,touchHints=()=>false,cueText=k=>k}){
 const totals=R.info(r),end=totals.length,marks=R.marks(r),ps=r.points;
 const live=context==='live',port=context==='port',label=returnLabel||(live?'潜点图':port?'海域手记':'返航小结');
 let time=end,speed=1,playing=false,focus=-1,confirming=false;
 const title=m=>{
  const tags=m.kinds.map(([k,n])=>R.keys[k]+(k===15?' −'+n+'%':n>1?' × '+n:''));
  if(m.start)tags.unshift('入水');
  if(m.deep)tags.push('最深处');
  if(m.end)tags.push(endings[r.reason]);
  return tags.map(s=>'<i>'+s+'</i>').join(' ')
 };
 const tag=(k,text,cls='blue')=>'<button class="action '+cls+'" data-trace="'+k+'">'+text+'</button>';
 const rows=marks.map((m,i)=>'<button class="trace-row" data-index="'+i+'"><time>'+clock(m.t)+'</time><span>'+title(m)+'</span><b>'+m.depth+' 米</b></button>').join('');
 const showGo=revisit?tag('go',(live?'游回':when+'再访')+'落点','teal'):'';
 panel('下潜航迹　·　'+TideVoyages.regions[zone]+'　第 '+r.day+' 天','anchor',
  '<section id="dive-log"><div class="log-panes"><canvas width="456" height="600" role="img" aria-label="下潜路线，点航迹可跳到沿途位置"></canvas>'+
  '<div class="log-stats"><div class="log-now"><b></b><span></span></div>'+
  '<div class="log-count"><span>本趟 '+totals.caught+' 尾</span><span>净海 '+totals.trash+' 件</span><span>最深 '+totals.deep+' 米</span></div>'+
  '<div class="log-table">'+rows+'</div><div class="log-read"></div>'+
  '<div class="log-caution" hidden><b></b><p>游向选中的旧位置，途中'+cueText('可用方向键、摇杆或 F 接管。','点水面可接管。')+'鱼群会游动，已回收的废物不会复原。</p>'+
   '<div>'+tag('yes','确认出发','gold')+tag('no','先不去')+'</div></div></div></div>'+
  '<button class="log-slider" role="slider" aria-label="下潜回放进度" aria-valuemin="0" aria-valuemax="'+end+'"><span><i></i>'+
    marks.map(m=>'<em style="left:'+(end?100*m.t/end:0)+'%"></em>').join('')+'<b></b></span></button>'+
  '<div class="actions">'+tag('play','播放　空格','gold')+tag('prev','← 上一处')+tag('next','下一处 →')+
  tag('speed','2×　S','blue')+showGo+tag('back',label)+'</div></section>',()=>confirming?ask(false):back(),true);
 const el=document.getElementById('dive-log'),get=q=>el.querySelector(q);
 const buttons=Object.fromEntries([...el.querySelectorAll('[data-trace]')].map(b=>[b.dataset.trace,b]));
 const slider=get('.log-slider'),table=get('.log-table'),lines=[...table.children],caution=get('.log-caution');
 const draw=map(get('canvas'),bg,r,marks);
 const rates=[1,2,4,8,.5];
 function render(){
  const p=R.at(r,time);
  draw(p);
  get('.log-now b').textContent=clock(time)+' / '+clock(end);
  get('.log-now span').textContent='潜水员 '+p.depth+' 米　氧气 '+Math.ceil(p.o/10)+'%';
  slider.setAttribute('aria-valuenow',Math.round(time));
  slider.setAttribute('aria-valuetext',clock(time)+'，水深 '+p.depth+' 米，氧气 '+Math.ceil(p.o/10)+'%');
  slider.style.setProperty('--at',(end?time*100/end:100)+'%');
  const index=marks.findLastIndex(m=>m.t<=time);
  if(focus!==index){
   lines[focus]?.removeAttribute('aria-current');focus=index;
   const o=lines[focus];o.setAttribute('aria-current','true');
   if(o.offsetTop<table.scrollTop||o.offsetTop+o.offsetHeight>table.scrollTop+table.clientHeight)
     table.scrollTop=o.offsetTop-(table.clientHeight-o.offsetHeight)/2
  }
  const counts=R.collect(r.events,p.i);
  const fish=counts.slice(0,4).map((n,i)=>n?R.keys[i]+' × '+n:'').filter(Boolean).join('　');
  get('.log-read').textContent=marks[index].kinds.some(([k])=>k===5)?'航迹记潜水员深度，相册记拍摄对象深度。':fish||(!end?'刚刚入水，游一段再回来看看。':live?(touchHints()?'水下已暂停。点航迹或拖时间线选落点。':'水下已暂停。点航迹或左、右键选落点。'):port?'点航迹或拖时间线，再次前往旧位置。':touchHints()?'回港后从海域手记再访。':'回码头按 I，在海域手记里再访。');
  buttons.play.textContent=(playing?'暂停':time===end&&end?'重播':'播放')+(touchHints()?'':'　空格');
  buttons.speed.textContent=rates[speed]+'×'+(touchHints()?'':'　S');
  buttons.play.disabled=buttons.speed.disabled=!end;buttons.prev.disabled=time<=0;buttons.next.disabled=time>=end;
  if(buttons.go)buttons.go.disabled=live&&Math.hypot(p.x-ps.at(-1)[1],p.y-ps.at(-1)[2])<=5
 }
 function seek(t){
  if(confirming)return;
  playing=false;time=Math.max(0,Math.min(end,t));render()
 }
 function ask(v){
  playing=false;confirming=v;render();
  caution.hidden=!v;
  for(const e of [get('canvas'),slider,table,get('.actions')])e.inert=v;
  if(v){
   const p=R.at(r,time);
   get('.log-caution b').textContent=(live?'继续下潜':when+'出海')+'　·　'+TideVoyages.regions[zone]+' '+p.depth+' 米';
   buttons.yes.focus({preventScroll:true})
  }else buttons.go?.focus({preventScroll:true})
 }
 function run(key){
  if(confirming){
   if(key==='no'||key==='back')ask(false);
   else if(key==='yes')revisit(R.anchor(r,time),time);
   return
  }
  if(!buttons[key]||buttons[key].disabled)return;
  if(key==='back'){back();return}
  if(key==='play'){if(time>=end)time=0;playing=!playing}
  if(key==='prev')seek(marks.findLast(m=>m.t<time)?.t??0);
  if(key==='next')seek(marks.find(m=>m.t>time)?.t??end);
  if(key==='speed')speed=(speed+1)%rates.length;
  if(key==='go')ask(true);
  render()
 }
 for(const [k,b] of Object.entries(buttons))b.addEventListener('click',()=>run(k));
 for(const [i,b] of lines.entries())b.addEventListener('click',()=>seek(marks[i].t));
 get('canvas').addEventListener('click',e=>{
  const p=TidePad.point(e,e.currentTarget);
  seek(R.nearest(r,(p.x*456-66)/.59,60+(p.y*600-24)/.55))
 });
 let dragging;
 function move(e){seek(TidePad.point(e,slider.firstElementChild).x*end)}
 slider.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button>0)return;
  dragging=e.pointerId;slider.setPointerCapture(dragging);move(e);e.preventDefault()
 });
 slider.addEventListener('pointermove',e=>{if(e.pointerId===dragging)move(e)});
 slider.addEventListener('lostpointercapture',()=>{dragging=null});
 render();
 return {
  pause(){playing=false;render()},
  tick(dt){
   if(!playing)return;
   time=Math.min(end,time+dt*rates[speed]*100);
   if(time>=end)playing=false;
   render()
  },
  keydown(e){
   const keys={ArrowLeft:'prev',ArrowRight:'next',KeyS:'speed',Space:'play',KeyL:'back'};
   if(confirming){
    if(e.code==='Escape'||e.code==='KeyL'){ask(false);return true}
    if(['KeyS','ArrowLeft','ArrowRight','Space'].includes(e.code))return true;
    return false
   }
   if(['End','Home'].includes(e.code)){seek(e.code==='Home'?0:end);return true}
   const k=keys[e.code];
   if(!k)return false;
   if(!e.repeat||['prev','next'].includes(k))run(k);
   return true
  }
 }
}
host.TideDiveLogUI={open,pin}
})(globalThis);

