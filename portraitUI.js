/* 栈桥合影。选人和快门都不动旅程，确认留片才写入。 */
((root)=>{
'use strict';
const T=TidePortrait;
const nn=n=>String(n+1).padStart(2,'0');
function create({action,panel,overlay,toast,sfx,bg,player,save,steady,canFrame,hang,rescue}){
 const art=TidePortraitArt.create(bg);
 const find=id=>overlay.querySelector(id);
 const download=(p,meta=true)=>art.download(p,toast,meta);
 const card=(p,i,key)=>'<canvas width="384" height="216" data-pier-film="'+key+'"></canvas><span>'+nn(i)+'　'+T.place(p)+'<em>第 '+p.day+' 天</em></span>';
 function grid(g,back,select=null){
  const taking=!!select,film=g.portraits;
  const show=i=>{if(film[i])taking?select(i):photo(g,i,back)};
  const cards=Array.from({length:T.limit},(_,i)=>film[i]?action(card(film[i],i,i),()=>show(i),'film'):'<span class="film-empty">'+nn(i)+'</span>').join('');
  const count=new Set(film.flatMap(p=>p.people.map(k=>T.actors[k][0]))).size;
  const detail=taking?'换下的是旧底片，确认前可对照两张。':'入镜街坊 '+count+' 位<br>地点 '+new Set(film.map(p=>p.spot)).size+' / 6';
  const foot=taking?'':action('拍新合影',()=>camera(g,back));
  panel((taking?'选择换下的底片':'栈桥相册')+'　·　'+film.length+' / '+T.limit,'shell',
   '<div class="photolab albumview pier-grid"><div class="negatives">'+cards+'</div><aside><strong>'+(taking?'挑旧照片':'栈桥合影')+'</strong><p>'+detail+'</p>'+
   (taking?'':'<p>点照片或按数字放大，左右翻页。</p>')+foot+action(taking?'返回新照片':'合起相册',back,'teal')+'</aside></div>',back,true);
  overlay.querySelectorAll('[data-pier-film]').forEach(el=>art.paint(el,film[+el.dataset.pierFilm]))
 }
 const print='<div class="pp-print"><canvas width="1280" height="720" aria-label="栈桥合影"></canvas><b hidden></b></div>';
 const caption=p=>'<strong>'+T.place(p)+'　'+T.poses[p.pose][0]+'</strong><span>'+T.date(p)+'　'+(T.weather(p)||'晴')+'</span><p>'+T.names(p)+'</p>';
 const prints=p=>'<div class="pp-tools">'+action('下载原片',()=>download(p,false),'blue')+
   action('明信片',()=>download(p),'blue')+'</div>';
 function photo(g,i,back){
  const here=()=>grid(g,back),p=g.portraits[i],n=g.portraits.length;
  const turn=dir=>{if(n>1)photo(g,(i+dir+n)%n,back)};
  const pinned=TidePrints.samePortrait(g,p);
  const pin=canFrame()?action(pinned?'已挂床头':'挂到床头',()=>hang(i,()=>photo(g,i,back)),'teal',pinned):'';
  const nav='<div class="pp-tools">'+action('‹ 上一张',()=>turn(-1),'blue',n<2)+action('下一张 ›',()=>turn(1),'blue',n<2)+'</div>';
  panel('栈桥合影　·　'+(i+1)+' / '+n,'shell','<div class="pp-photo">'+print+
    '<aside>'+caption(p)+nav+prints(p)+pin+action('拍新合影',()=>camera(g,back))+action('回栈桥相册',here,'teal')+'</aside></div>',here,true);
  const el=find('.pp-print canvas');art.paint(el,p);
  let origin=null;
  el.onpointerdown=e=>{origin=TidePad.point(e,el);el.setPointerCapture(e.pointerId)};
  el.onpointerup=e=>{
   if(!origin)return;
   const dist=TidePad.point(e,el).x-origin.x;origin=null;
   if(Math.abs(dist)>.1)turn(dist<0?1:-1)
  };
  el.onpointercancel=()=>{origin=null};
  player({tick(){},pause(){},keydown(e){
   if(!['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code))return false;
   if(!e.repeat)turn(e.code==='KeyA'||e.code==='ArrowLeft'?-1:1);
   return true
  }})
 }
 function preview(g,p,back,retry){
  const full=g.portraits.length>=T.limit;
  const duplicate=g.portraits.findIndex(q=>JSON.stringify(q)===JSON.stringify(p));
  const here=()=>preview(g,p,back,retry);
  const commit=i=>{
   if(!T.keep(g,p,i)){toast('这张照片已收录，或旅程有变动。请再拍一次。',3600);return}
   const ok=save();sfx('stamp');grid(g,back);
   toast(ok?'已收入栈桥相册　'+g.portraits.length+' / '+T.limit:'合影只在本页，请先导出存档。',2000)
  };
  const pick=()=>grid(g,here,compare);
  function compare(i){
   const old=g.portraits[i];
   const tile=(v,name)=>'<section><b>'+name+'　·　'+T.place(v)+'</b><canvas width="640" height="360"></canvas><span>'+T.date(v)+'　'+T.names(v)+'</span></section>';
   const note=[TidePrints.samePortrait(g,old)?'床头冲印照会保留。':'',T.leaving(g.portraits,i,p)].filter(Boolean).join('　');
   panel('确认换下 '+nn(i)+' 号合影','shell','<div class="pp-compare">'+tile(old,'换下')+tile(p,'收进')+'</div>'+
    (note?'<p class="pp-footnote">'+note+'</p>':'')+
    '<div class="actions">'+action('再选一张',pick,'teal')+action('下载旧照片',()=>download(old),'blue')+
    action('确认替换',()=>commit(i))+'</div>',pick,true);
   overlay.querySelectorAll('.pp-compare canvas').forEach((el,j)=>art.paint(el,j?p:old))
  }
  panel(duplicate>=0?'这张合影已收在第 '+(duplicate+1)+' 格':full?'栈桥相册已满　·　可先下载':'拍好了　·　尚未收入相册','shell','<div class="pp-photo">'+print+
    '<aside>'+caption(p)+(duplicate>=0?action('回看原片',()=>photo(g,duplicate,back)):action(full?'挑一张换下':'收入栈桥相册',full?pick:()=>commit()))+
    prints(p)+action('再拍一次',retry,'teal')+action('放下相机',back,'blue')+'</aside></div>',retry,true);
  art.paint(find('.pp-print canvas'),p)
 }
 function camera(g,back,draft=T.start(g),time=0){
  let clock=time,count=0,paused=false,taken=false,elapsed=0;
  const people=T.company(g),sitting=()=>camera(g,back,draft,clock);
  const exit=()=>g.portraits.length?grid(g,back):back();
  const play=key=>{if(!taken)act(key)};
  const btn=(key,name,cls='blue')=>'<button class="action '+cls+'" data-pose="'+key+'" type="button">'+name+'</button>';
  const faces=people.map((id,i)=>btn('person-'+id,(i+1)+' '+T.actors[id][0])).join('');
  const spots=T.spots.map((s,i)=>btn('spot-'+i,i===2&&!g.shop?'旧灶台':s[0])).join('');
  panel('栈桥合影　·　'+T.date(draft)+'　'+(T.weather(draft)||'晴'),'shell',
   '<div class="pp-photo pp-camera"><section>'+print+'<div class="pp-strip">'+spots+'</div></section>'+
   '<aside><strong>邀请街坊　<span id="pp-seat"></span></strong><div class="pp-faces">'+faces+'</div>'+
   '<div class="pp-tools">'+btn('pose','并肩 F','teal')+btn('zoom','拉近 E','teal')+'</div>'+
   '<small>数字选人 · A D 换景<br>F 姿势 · Q E 远近</small>'+
   btn('shutter','按快门　空格','gold')+'<div class="pp-tools">'+btn('pause','暂停 P')+btn('back',g.portraits.length?'回相册':'放下相机')+'</div></aside></div>',
   ()=>{if(count>0){count=0;paused=false;redraw()}else exit()},true);
  const el=find('.pp-camera'),canvas=el.querySelector('canvas'),timer=el.querySelector('.pp-print b');
  const buttons=Object.fromEntries([...el.querySelectorAll('[data-pose]')].map(n=>[n.dataset.pose,n]));
  for(const [key,n] of Object.entries(buttons))n.onclick=()=>play(key);
  const pick=(key,v)=>{
   const node=buttons[key];
   node.setAttribute('aria-pressed',String(v));node.classList.toggle('gold',v);node.classList.toggle('blue',!v)
  };
  function paint(){
   art.paint(canvas,draft,steady()?0:clock);
   timer.hidden=!count&&!paused;
   if(count||paused)timer.textContent=paused?'已暂停':Math.ceil(count/.53)
  }
  function redraw(){
   el.querySelector('#pp-seat').textContent=draft.people.length+' / 3';
   for(const k of people)pick('person-'+k,draft.people.includes(k));
   T.spots.forEach((_,i)=>pick('spot-'+i,draft.spot===i));
   buttons.pose.textContent=T.poses[draft.pose][0]+' F';buttons.zoom.textContent=T.zooms[draft.zoom]+'× E';
   for(const [name,b] of Object.entries(buttons)){
    b.disabled=!['shutter','pause','back'].includes(name)&&!!(paused||count)
   }
   buttons.shutter.disabled=paused;buttons.shutter.textContent=count?'立即拍下　空格':'按快门　空格';
   buttons.pause.textContent=paused?'继续 P':'暂停 P';paint()
  }
  function fire(){
   if(taken||!el.isConnected)return;
   const p=T.shoot(g,draft,clock);
   if(!p){count=0;redraw();toast('街坊的安排变了，请重新取景。');return}
   if(steady())p.t=0;
   taken=true;sfx('stamp');preview(g,p,back,sitting)
  }
  function act(k){
   if(k==='back'){exit();return}
   if(k==='pause'){paused=!paused;redraw();return}
   if(paused)return;
   if(k==='shutter'){
    if(count){fire();return}
    count=.53*3;sfx('tap');redraw();return
   }
   if(count)return;
   if(k.startsWith('person-')){
    if(!T.select(g,draft,k.slice(7))){toast('最多请三位，再点已选的人可以取消。');return}
   }else if(k.startsWith('spot-'))draft.spot=Number(k.slice(5));
   else if(k==='pose')draft.pose=(draft.pose+1)%T.poses.length;
   else if(k==='zoom'||k==='wide')draft.zoom=(draft.zoom+(k==='zoom'?1:-1)+T.zooms.length)%T.zooms.length;
   else if(k==='left'||k==='right')draft.spot=(draft.spot+(k==='right'?1:-1)+T.spots.length)%T.spots.length;
   else return;
   sfx('tap');redraw()
  }
  const commands={KeyA:'left',KeyD:'right',KeyF:'pose',KeyQ:'wide',KeyE:'zoom',Space:'shutter',KeyP:'pause'};
  function keydown(e){
   const n=/^(Digit|Numpad)[1-9]$/.test(e.code)?Number(e.code.slice(-1))-1:-1;
   const k=n<0?commands[e.code]:people[n]?'person-'+people[n]:'none';
   if(!k)return false;
   if(!e.repeat)play(k);return true
  }
  function tick(dt){
   if(taken||paused||!el.isConnected)return;
   clock+=dt;elapsed+=dt;
   if(count){
    const old=Math.ceil(count/.53);count=Math.max(0,count-dt);
    if(!count){fire();return}
    if(old!==Math.ceil(count/.53)){sfx('tap');paint()}
   }
   if(elapsed>=1/24&&!steady()){paint();elapsed=0}
  }
  function pause(){if(!taken&&!paused){paused=true;redraw()}}
  redraw();player({tick,keydown,pause})
 }
 function bedside(g,back){
  const p=g.room.portrait;if(!p){back();return}
  const lonely=TidePrints.onlyCopy(g);
  const note=lonely?'相册里已没有这张底片。':'床头保留单独的冲印照。';
  const recover=lonely?action('找回底片',()=>rescue(back)):'';
  panel('床头合影','lamp','<div class="pp-photo">'+print+'<aside>'+caption(p)+'<p>'+note+'</p>'+
   recover+prints(p)+action('返回',back,'teal')+'</aside></div>',back,true);
  art.paint(find('.pp-print canvas'),p)
 }
 let hung=null,canvas=null;
 function printForRoom(p){
  if(!p||!bg.naturalWidth)return null;
  if(hung!==p){canvas=art.print(p,false);hung=p}
  return canvas
 }
 function open(g,back){if(g.portraits.length)grid(g,back);else camera(g,back)}
 return {open,art,grid,bedside,printForRoom}
}
root.TidePortraitUI={create}
})(globalThis);
