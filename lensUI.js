/* 取景与海底相册共用同一张底片。快门只记录构图，确认收入时才改变旅程。 */
window.TideDarkroom=(()=>{
'use strict';
const L=TideLens;
const photoTitle=o=>{
 const group=L.shoal(o);return group?.full?group.name+'回游':L.labels[L.find(o).subject.id]
};
const rate=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const number=i=>String(i+1).padStart(2,'0');
const place=o=>TideVoyages.regions[o.zone];
const date=o=>'第 '+o.day+' 天';
const coordinates=o=>place(o)+'　·　'+L.find(o).subject.depth+' 米'+(L.shoal(o)?.full?'　·　六尾 '+L.frame(o).mag+'×':'');
function paint(c,p,bg){
 const {x,y,mag}=L.frame(p);
 c.save();c.imageSmoothingEnabled=false;
 c.beginPath();c.rect(0,0,640,360);c.clip();c.scale(mag,mag);c.translate(-x,-y);
 window.paintDiveWater(c,bg,p);
 for(const [id,u,v,dir,phase,style] of p.life){
  const t=phase/100;
  if(id===3||style||id>3){
   const r=id===7?74:id===6?43:29;
   const h=c.createRadialGradient(u,v,1,u,v,r);
   h.addColorStop(0,id<4&&style===TideMigration.style?'#36efdfa8':id===3||style?'#ffd45b8e':'#b1f9e070');h.addColorStop(1,'#caffdc00');
   c.fillStyle=h;c.fillRect(u-r,v-r,2*r,2*r)
  }
  if(id<4&&style===TideMigration.style)TideMigration.glimmer(c,u,v,t,id);
  if(id<4)Art.fish(c,id,u,v,dir,t);
  else if(id===4&&style)TideSeaStory.tangled(c,u,v,t,false);
  else if(id<=5)Art.sea(c,id===4?'king':'turtle',u,v,dir,t,1.23);
  else if(id===6&&style>=2)Art.pufferPose(c,u,v,dir,t,style);
  else if(id===6)Art.puffer(c,u,v,dir,t,style?1.06:.85);
  else Art.angler(c,u,v,dir,t);
  if(style===1&&(id===6||id===7)){
   const n=id===7?14:8;
   for(let j=-n;j<=n;j+=4){
    const x=u+Math.floor(j*.48),y=v+3+j;
    c.fillStyle='#172233';c.fillRect(x-3,y-3,6,7);c.fillStyle='#daae89';c.fillRect(x-2,y-2,4,5);
    c.fillStyle='#725749';c.fillRect(x-1,y-1,2,3)
   }
  }
 }
 c.restore()
}
function guides(c,p,subject){
 c.save();
 c.fillStyle='#ffffff46';
 for(const i of [1,2]){c.fillRect(Math.round(640*i/3),0,1,360);c.fillRect(0,120*i,640,1)}
 c.fillStyle='#fff6d6';
 for(const i of [-1,1])for(const j of [-1,1]){
  c.fillRect(320+i*308,180+j*168,-i*24,-j*3);
  c.fillRect(320+i*308,180+j*168,-i*3,-j*24)
 }
 if(subject){
  const {id,px,py,margin,delta}=subject;
  const d=Math.floor(L.bounds[id]*L.frame(p).mag+4),h=Math.round(d*(id<4?.75:.9));
  const x=Math.round(px),y=Math.round(py);
  for(const i of [-1,1])for(const j of [-1,1]){
   c.fillStyle=margin>=1&&delta<.105?'#94ffe6':'#ffe485';
   c.fillRect(x+d*i,y+h*j,-9*i,-2*j);c.fillRect(x+d*i,y+h*j,-2*i,-9*j)
  }
 }
 c.restore()
}
function draw(el,p,bg,withGuides=false){
 const run=()=>{
  if(!el.isConnected)return;
  const c=el.getContext('2d');
  c.setTransform(el.width/640,0,0,el.height/360,0,0);
  paint(c,p,bg);if(withGuides)guides(c,p,L.find(p).subject)
 };
 if(!bg.complete)bg.addEventListener('load',run,{once:true});
 run()
}
// 本地明信片独立导出，故意不写玩家姓名、存档标识和设备信息。
async function postcard(p,bg,toast){
 try{
  if(!bg.complete)await bg.decode();
  await document.fonts?.ready;
  const card=document.createElement('canvas');card.width=1360;card.height=896;
  const c=card.getContext('2d');c.scale(2,2);c.fillStyle='#fff1cd';c.fillRect(0,0,680,448);
  c.fillStyle='#122941';c.fillRect(17,17,646,366);c.save();c.translate(20,20);paint(c,p,bg);c.restore();
  c.font='24px "Fusion Pixel 12px Proportional SC",sans-serif';c.fillText(photoTitle(p),21,421);
  c.textAlign='right';c.font='16px "Fusion Pixel 12px Proportional SC",sans-serif';c.fillStyle='#146667';
  c.fillText('潮汐夜市　/　'+date(p)+'　/　'+coordinates(p),659,418);
  c.fillStyle='#db762d';for(let i=0;i<4;i++)c.fillRect(22+i*14,431,8,4);
  const png=await new Promise(resolve=>card.toBlob(resolve,'image/png'));
  if(!png)throw Error();
  const url=URL.createObjectURL(png),a=document.createElement('a');
  a.download='潮汐夜市-'+place(p)+'-第'+p.day+'天-'+photoTitle(p)+'.png';a.href=url;
  a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
 }catch{toast('这次没能导出图片。照片会留在海底相册，可以再试一次。',4300)}
}
function impact(list,i,p){
 const loss=L.leaving(list,i,p);
 const warn=[loss.lost.length?'不再入镜 · '+loss.lost.join('、'):'',loss.area?'最后一张'+TideVoyages.regions[loss.area]+'照片':'',
  loss.lead.length?'不再担任主角 · '+loss.lead.join('、'):'',loss.triple.length?'失去三星照 · '+loss.triple.join('、'):''].filter(Boolean);
 const zone=list[i].zone,before=L.collection(list)[zone],after=L.collection(list.map((v,n)=>n===i?p:v))[zone];
 if(before&&(!after||after.mag<before.mag))warn.push((after?'失去 '+before.mag+'×':'最后一张')+TideMigration.routes[zone].name+'回游合影');
 return warn.length?'替换后　'+warn.join('　/　'):''
}
function create(env){
 const {action,panel,overlay,waters,toast,sfx,canFrame=()=>false,hang,cueText=(s)=>s,touchHints=()=>false,compact=()=>false}=env;
 const titleKey=(name,key)=>name+cueText(' '+key,'');
 // 房间每帧重绘，只在换照片时冲印一遍底片。
 let printed=null,frameCanvas=null;
 function printForRoom(p){
  if(!p)return null;
  if(printed===p)return frameCanvas;
  const bg=waters[p.zone];
  if(!bg.naturalWidth)return null;
  const el=document.createElement('canvas');el.width=640;el.height=360;
  paint(el.getContext('2d'),p,bg);
  printed=p;frameCanvas=el;return el
 }
 function bedside(g,back){
  const p=g.room.photo;
  if(!p)return back();
  const desc=L.find(p);
  const copy=TidePrints.onlyCopy(g)?'相册里的底片已换。只剩这张冲印照。':'这张照片已在床头。换底片时它会留下。';
  const b='<div class="photolab frame-view">'+picture(p)+
   '<aside><strong>'+photoTitle(p)+'</strong><small>'+rate(desc.stars)+'　'+L.frame(p).mag+'×</small><p>'+copy+'</p>'+
   (TidePrints.onlyCopy(g)&&env.rescue?action('找回底片',()=>env.rescue(back),'teal'):'')+
   action('导出明信片',()=>postcard(p,waters[p.zone],toast),'gold')+action('返回',back,'teal')+'</aside></div>';
  panel('床头照片','shell',b,back,true);
  draw(overlay.querySelector('.print canvas'),p,waters[p.zone])
 }
 const albumButton=(p,i)=>'<canvas width="320" height="180" aria-hidden="true" data-shot="'+i+'"></canvas>'+
  '<span>'+number(i)+'　'+photoTitle(p)+'<em>'+rate(L.find(p).stars)+'</em></span>';
 const contact=(g,fn)=>'<div class="negatives">'+Array.from({length:L.limit},(_,i)=>{
  const p=g.photos[i];
  return !p?'<span class="film-empty">'+number(i)+'</span>':action(albumButton(p,i),()=>fn(i),'film')
 }).join('')+'</div>';
 const print=g=>overlay.querySelectorAll('[data-shot]').forEach(el=>{
  const p=g.photos[+el.dataset.shot];draw(el,p,waters[p.zone])
 });
 function registerKeys(keys,back){
  overlay.querySelector('[role="dialog"]').addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   const id=/^(Digit|Numpad)[1-8]$/.test(e.code)?Number(e.code.at(-1))-1:-1;
   if(id<0&&e.code!=='KeyG')return;
   e.stopPropagation();e.preventDefault();if(e.repeat)return;
   if(id<0)back();else keys(id)
  })
 }
 function notes(g,back,rows=null,pick=null){
  const stats=L.catalog(g.photos),focus=!!rows;
  const hints=['旧街浅水 · 3 米','旧街浅水 · 8 米','沉船周围 · 20 米','旧街深处 · 43 米',
   '旧街左侧 · 10 米',!g.letter&&g.lit===g.day?'挂灯后第二天见':'旧街右侧 · 15 米','旧街右侧 · 35 米',g.rescued?'旧街管口 · 42 米':'旧街管口 · 44 米'];
  const secrets=['','','','','在长凳听完捎话','挂起旧鱼灯','下潜到 35 米','去旧街深处看看'];
  const visible=[true,true,true,true,!!g.gift,!!(g.letter||g.lit),!!(g.gift||g.elite||g.xp>=10),!!(g.gift||g.rescued||g.xp>=30)];
  const open=id=>{
   const item=stats.species[id];
   if(focus){if(rows[id].frames.length)pick(id);return}
   if(item.best>=0)show(g,item.best,back,()=>notes(g,back))
  };
  const cards=stats.species.map(s=>{
   const i=s.id,row=rows?.[i],known=visible[i]||s.best>=0||row?.count;
   const status=focus?(row.frames.length?'可对焦 '+row.frames.length:row.count?'请游近一点':'不在画面中'):
    s.best<0?'未入镜':number(s.best)+' 号 · '+(s.stars?rate(s.stars):'同框');
   const active=focus?!!row.frames.length:s.best>=0;
   const depths=row?.frames.map(f=>f.depth),lo=depths?.length?Math.min(...depths):0,hi=depths?.length?Math.max(...depths):0;
   const txt=depths?.length?'眼前 '+(lo===hi?lo:lo+'–'+hi)+' 米':known?hints[i]:secrets[i],name=known?s.label:'尚未相遇';
   return action('<i>'+(i+1)+'</i><canvas width="160" height="58" data-bio="'+i+'" aria-hidden="true"></canvas>'+
    '<strong>'+name+'</strong><small>'+status+'</small><em>'+txt+'</em>',()=>open(i),'water-bio '+(active?'ready ':'')+(known?'':'undiscovered'),!active)
  }).join('');
  const info=focus?'按 1–8 选主角。取景时再按同一个数字可换下一位。':'按 1–8 看留在相册里的最佳一张。替换照片后记录会更新。';
  const sum=focus?'当前画面　'+rows.filter(r=>r.count).length+' 种入镜，'+rows.filter(r=>r.frames.length).length+' 种可对焦':
   '同框 '+stats.total+' / 8　主角 '+stats.leads+' / 8　三星 '+stats.triple+' / 8';
  const places=focus?'海水和氧气都已暂停':Object.entries(stats.areas).map(([k,n])=>TideVoyages.regions[k]+' '+n).join('　');
  const header='<div class="photo-totals"><span>'+sum+'</span><span>'+places+'</span></div>';
  const footer='<div class="photo-bottom"><span>'+cueText(info,focus?'点入镜伙伴对焦，再选同一种可以换一位。':'点已经拍过的伙伴，查看相册里拍得最好的一张。')+'</span>'+action(titleKey(focus?'回取景器':'回相册','G'),back,'teal')+'</div>';
  panel(focus?'选主角 · 氧气暂停':'拍摄手记 · '+g.photos.length+' 张','shell','<div class="photo-notes">'+header+'<div class="photo-species">'+cards+'</div>'+footer+'</div>',back,true);
  for(const el of overlay.querySelectorAll('[data-bio]')){
   const id=+el.dataset.bio,c=el.getContext('2d');
   c.imageSmoothingEnabled=false;
   if(el.parentElement.classList.contains('undiscovered')){
    c.fillStyle='#508c98';c.font='34px "Fusion Pixel 12px Proportional SC",sans-serif';c.textAlign='center';c.fillText('?',80,42);continue
   }
   if(id<4)Art.fish(c,id,80,30,1,1.4,1.78);
   else if(id<=5)Art.sea(c,id===4?'king':'turtle',80,30,1,1.4,1.08);
   else if(id===6)Art.puffer(c,80,30,1,1.4,1.33);
   else Art.angler(c,80,33,1,1.4,.93)
  }
  registerKeys(open,back)
 }
 function grid(g,back,swap){
  const openNotes=()=>notes(g,()=>grid(g,back));
  const list=g.photos;
  const pier=!swap&&env.portrait?.(g,()=>grid(g,back))||'';
  if(!list.length){
   panel('海底相册','shell','<h3>第一张照片</h3><p>'+cueText('下潜时按 C 取景。轻点一尾鱼，或按 F 切换主角。按空格拍照，再选「收入相册」。',(compact()?'下潜点「工具」里的「水下相机」。':'下潜点「取景」。')+'轻点鱼对焦，双指缩放。点「拍照」，再选「收入相册」。')+'</p><p>取景期间暂停耗氧。照片会随存档保留，最多 9 张。</p><div class="actions">'+action(titleKey('拍摄手记','G'),openNotes,'blue')+pier+action('合起相册',back)+'</div>',back);
   albumKeys(openNotes);return
  }
  const stats=L.catalog(list),groups=Object.values(L.collection(list)).filter(Boolean).length;
  const row=contact(g,i=>swap?swap(i):show(g,i,back));
  const tip=swap?'选一张准备换下，确认后才会替换。':'点照片放大，查看同框的伙伴，也能导出明信片。';
  const sidebar='<aside><strong>'+(swap?'挑选旧照片':'海中相逢')+'</strong><p>生物 '+stats.total+' / 8<br>海域 '+stats.zones+' / 3'+(groups?'<br>六尾同框 '+groups+' / 3':'')+'</p><p>'+tip+'</p>'+(swap?'':action(titleKey('拍摄手记','G'),openNotes,'blue'))+pier+action(swap?'取消替换':'合起相册',back,'teal')+'</aside>';
  panel('海底相册 · '+list.length+' / '+L.limit,'shell','<div class="photolab albumview">'+row+sidebar+'</div>',back,true);
  print(g);if(!swap)albumKeys(openNotes)
 }
 function albumKeys(fn){
  overlay.querySelector('[role="dialog"]').addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.code!=='KeyG')return;
   e.stopPropagation();e.preventDefault();if(!e.repeat)fn()
  })
 }
 function show(g,i,back,fromNotes=null){
  const list=g.photos,p=list[i],go=n=>show(g,(i+n+list.length)%list.length,back,fromNotes);
  const close=fromNotes||(()=>grid(g,back));
  const desc=L.find(p);
  const nav='<div class="duo">'+action('上一张',()=>go(-1),'blue',list.length===1)+action('下一张',()=>go(1),'blue',list.length===1)+'</div>';
  const pinned=TidePrints.samePhoto(g,p);
  const pin=canFrame()?action(pinned?'已挂在床头':'挂到床头',()=>hang(i,()=>show(g,i,back,fromNotes)),'teal',pinned):'';
  const b='<div class="photolab'+(pin?' frame-view':'')+'">'+picture(p)+
   '<aside><strong>'+photoTitle(p)+'</strong><small>'+rate(desc.stars)+'　'+L.frame(p).mag+'×</small><p>同框 '+desc.visible.length+' 位<br>'+desc.names.join('、')+'</p>'+nav+
   pin+action('导出明信片',()=>postcard(p,waters[p.zone],toast),'gold')+action(fromNotes?'回拍摄手记':'回相册',close,'teal')+'</aside></div>';
  panel('海底相册 · '+number(i),'shell',b,close,true);
  draw(overlay.querySelector('.print canvas'),p,waters[p.zone])
 }
 function picture(p){
  return '<div class="print"><canvas width="1280" height="720" aria-label="'+photoTitle(p)+'"></canvas><span>'+date(p)+'　·　'+coordinates(p)+'</span></div>'
 }
 function camera(g,s,start,finished){
  let p=start,cycle=-1,rows=null,chosen=-1;
  const restore=()=>finder();
  const listFocus=()=>rows??(rows=L.targets(start));
  function select(id,fromBoard=false){
   const target=L.choose(listFocus(),id,chosen);
   if(!target){
    const r=listFocus()[id];
    toast(r?.count?'这位伙伴靠着边缘或被挡住了。继续潜水，换个位置试试。':touchHints()?'这位伙伴没入镜，点「选主角」看看其他伙伴。':'这位伙伴不在画面中。按 G 查看入镜伙伴。');
    return false
   }
   cycle=chosen=target.i;p=target.q;
   if(fromBoard)restore();
   return true
  }
  const pick=()=>notes(g,restore,listFocus(),id=>select(id,true));
  const take=()=>{
   if(!L.find(p).subject)return toast('没有海中伙伴入镜。点「下一个」重新取景。');
   sfx('stamp');preview()
  };
  function keep(i){
   if(!L.keep(g,s,p,i))return toast('这张已经在相册里了，换个角度再拍吧。');
   sfx('good');finished(true)
  }
  function compare(i){
   const prev=g.photos[i];
   const info='<div class="reprint"><section>原来 · '+photoTitle(prev)+picture(prev)+'</section><section>这次 · '+photoTitle(p)+picture(p)+'</section></div>';
   const warning=impact(g.photos,i,p);
   const change='<div class="reprint-notes">'+(TidePrints.samePhoto(g,prev)?'床头的冲印照会保留。':'')+(warning||'已记录的生物、海域、主角和三星都会保留。')+'</div>';
   panel('替换第 '+number(i)+' 张照片','shell',info+change+'<div class="actions">'+action('保留原照',replace,'teal')+action('确认替换',()=>keep(i),'red')+'</div>',replace,true);
   overlay.querySelectorAll('.print canvas').forEach((el,j)=>{
    const o=j?p:prev;draw(el,o,waters[o.zone])
   })
  }
  function replace(){grid(g,preview,compare)}
  function preview(){
   const info=L.find(p),full=g.photos.length>=L.limit;
   const t='<div class="photolab">'+picture(p)+'<aside><strong>'+photoTitle(p)+'</strong><small>'+rate(info.stars)+'　'+L.frame(p).mag+'×</small><p>同框 '+info.visible.length+' 位<br>'+info.names.join('、')+'</p>'+
    action(full?'选择替换':'收入相册',full?replace:()=>keep())+
    action('重拍',restore,'teal')+action('放下相机',()=>finished(false),'blue')+'</aside></div>';
   panel(full?'相册已满 · 选择替换，或重拍':'拍好了 · '+g.photos.length+' / '+L.limit,'shell',t,restore,true);
   draw(overlay.querySelector('.print canvas'),p,waters[p.zone])
  }
  function finder(){
   const btn=(label,fn,cls='blue',off=false)=>action(label,()=>{fn();finderFocus()},cls,off);
   const zoom=step=>redo(L.aim(p,p.x,p.y,p.z+step));
   const cycleNext=()=>{
    if(!p.life.length)return;
    cycle=(cycle+1)%p.life.length;chosen=cycle;redo(L.lock(p,cycle))
   };
   function finderFocus(){canvas.focus({preventScroll:true})}
   const group=!!L.shoal(p),reset=()=>redo(L.centerShoal(p));
   const next=btn(titleKey('下一个','F'),cycleNext,'teal',!p.life.length)+action(titleKey('选主角','G'),pick,'blue')+
    (group?btn(titleKey('回游居中','V'),reset,'teal'):'');
   const summary='<div class="shot-title" aria-live="polite"></div>';
   const scale='<div class="duo zoom-ctrl">'+btn(cueText('−　Q','− 缩小'),()=>zoom(-1))+btn(cueText('＋　E','＋ 放大'),()=>zoom(1))+'</div>';
   const b='<div class="photolab viewfinder'+(group?' with-school':'')+'"><div class="print"><canvas width="1280" height="720" tabindex="-1" aria-label="取景器，轻点选中或拖动，按 F 对焦，空格拍照"></canvas><span>轻点对焦 · 拖动或方向键构图</span></div>'+
    '<aside>'+summary+scale+next+action(cueText('拍照　空格','拍照'),take)+action('看相册',()=>grid(g,restore),'blue')+action('继续潜水',()=>finished(false),'teal')+'</aside></div>';
   panel('水下取景 · '+place(p)+' · 氧气暂停','shell',b,()=>finished(false),true);
   const canvas=overlay.querySelector('.viewfinder canvas'),aside=overlay.querySelector('.viewfinder aside');
   const actionRow=aside.querySelector('.shot-title'),shutter=aside.querySelector('.gold');
   const zoomBtns=aside.querySelectorAll('.zoom-ctrl button');
   const hands=L.gestures();
   registerKeys(id=>{if(select(id)){redo(p);finderFocus()}},pick);
   function redo(q){
    p=q;const {subject,stars}=L.find(p),rect=L.frame(p);
    zoomBtns[0].disabled=p.z===0;zoomBtns[1].disabled=p.z===4;
    draw(canvas,p,waters[p.zone],true);
    shutter.disabled=!subject;
    actionRow.innerHTML='<strong>'+(subject?L.labels[subject.id]+' · '+subject.depth+' 米':'等伙伴入镜')+'</strong><small>'+rate(stars)+'　'+rect.mag+'×</small>';
    const shoal=L.shoal(p);
    const finger=touchHints();
    const prompt=shoal?(shoal.full?shoal.mag===4?'六尾全入镜 · 可以拍照了':(finger?'六尾齐了 · 可再放大':'六尾齐了 · E 可再放大'):s.migration?.n<6?'这趟剩 '+s.migration.n+' 尾，下次再拍齐':shoal.found===6?(finger?'点缩小或回游居中':'Q 缩小或 V 居中'):'继续潜水，靠近青色星光'):'';
    canvas.nextElementSibling.textContent=shoal?shoal.name+'回游　'+shoal.count+' / 6　·　'+prompt:!p.life.length?'先继续潜水，换个位置再试':finger?'轻点对焦 · 双指缩放 · 拖动画面构图':p.z===0?'轻点对焦 · 按 G 选主角 · 1–8 直接切换':'拖动或箭头构图 · 放大居中可获三星'
   }
   canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!hands.down(p,e.pointerId,TidePad.point(e,canvas),e.pointerType))return;
    e.preventDefault();finderFocus();canvas.setPointerCapture(e.pointerId)
   });
   function reframe(q){
    if(q&&(q.x!==p.x||q.y!==p.y||q.z!==p.z))redo(q)
   }
   canvas.addEventListener('pointermove',e=>reframe(hands.move(p,e.pointerId,TidePad.point(e,canvas))));
   for(const evt of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(evt,e=>reframe(hands.up(p,e.pointerId,evt!=='pointerup')))
   }
   canvas.addEventListener('blur',()=>hands.clear());
   const keymap={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
   overlay.querySelector('[role="dialog"]').addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code,dir=keymap[k],active=e.target===canvas;
    if(k==='KeyV'&&group){e.preventDefault();e.stopPropagation();if(!e.repeat){reset();finderFocus()}return}
    if((!active&&k.startsWith('Arrow'))||!dir&&!['KeyQ','KeyE','KeyF','Minus','Equal'].includes(k)&&!(active&&['Space','Enter'].includes(k)))return;
    e.stopPropagation();e.preventDefault();if(!dir&&e.repeat)return;
    if(dir){
     const step=Math.round((e.shiftKey?6:24)/L.frame(p).mag);
     redo(L.aim(p,p.x+dir[0]*step,p.y+dir[1]*step,p.z||1))
    }else if(k==='KeyF')cycleNext();
    else if(k==='Minus'||k==='KeyQ')zoom(-1);
    else if(k==='KeyE'||k==='Equal')zoom(1);
    else if(!shutter.disabled)take();
    if(canvas.isConnected)finderFocus()
   });
   redo(p);finderFocus()
  }
  finder()
 }
 return {grid,camera,printForRoom,bedside,download:p=>postcard(p,waters[p.zone],toast)}
}
return {create,paint,impact}
})();
