/* 从旧事或床头相框进入。翻看和换页只改当前面板，明确按下挂画才保存。 */
window.TideGallery=(()=>{
'use strict';
function show({g,P,action,panel,overlay,back,hang},start=''){
 const M=TidePrints,sets=M.collection(g,P),all=sets.flat();
 const count=all.filter(a=>a.open).length,home=g.home&&g.room.owned.includes('frame');
 const card=n=>String(n).padStart(2,'0');
 const position=(i,t)=>'№ '+card(6*t+i+1);
 function paint(name,canvas){
  const rect=TidePaint.printRect(name);
  if(sets[2].some(a=>a.id===name)){canvas.width=512;canvas.height=rect?rect[3]:512}
  TidePaint.paint(name,canvas,rect)
 }
 function bind(handler){
  const el=overlay.querySelector('[role="dialog"]');
  el.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(handler(e.code,e.repeat)){e.preventDefault();e.stopPropagation()}
  })
 }
 function display(tab,index=-1){
  const rows=sets[tab];
  const head='<div class="print-head">'+M.titles.map((name,t)=>action(name,()=>display(t),t===tab?'gold':'blue')).join('')+
    '<span>收录 '+count+' / '+all.length+'</span></div>';
  const items=rows.map(({id,title,open,i,hint})=>{
   const pic=open?'<canvas width="448" height="252" data-print="'+id+'" aria-hidden="true"></canvas>':'<span class="print-blank" aria-hidden="true">◇</span>';
   const label=open?title:hint;
   return action('<small>'+String(i+1)+'</small>'+pic+'<b>'+label+'</b>'+(id===g.room.picture?'<em>床头</em>':''),()=>view(tab,i),'print-tile',!open)
  });
  const note=home?'点开一张，挂到床头。换画免费，随时能换回老合影。':'在二楼添置老照片后，可以换上画册里的图。';
  panel('港口画册','book',head+'<div class="print-grid p'+tab+'">'+items.join('')+'</div>'+
   '<div class="print-foot"><span>A / D 切换　·　数字 1 至 6 看大图<br>'+note+'</span>'+action('返回',back,'teal')+'</div>',back,true);
  overlay.querySelectorAll('[data-print]').forEach(el=>paint(el.dataset.print,el));
  const buttons=overlay.querySelectorAll('.print-grid button');
  rows.forEach((r,j)=>buttons[j].setAttribute('aria-label',(j+1)+' '+(r.open?r.title:'尚未收录 · '+r.hint)+(r.id===g.room.picture?' · 床头':'')));
  overlay.querySelectorAll('.print-head button').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===tab)));
  if(index>=0)buttons[index].focus({preventScroll:true});
  bind((k,repeat)=>{
   if(k==='KeyA'||k==='KeyD'){if(!repeat)display((tab+(k==='KeyA'?2:1))%3);return true}
   if(k.startsWith('Digit')){if(!repeat)buttons[Number(k.slice(5))-1]?.click();return true}
  })
 }
 function view(tab,index,quiet=false){
  const rows=sets[tab],item=rows[index];
  if(!item?.open){display(tab);return}
  const {id,title,tag}=item,inFrame=g.room.picture===id;
  const only=rows.filter(x=>x.open).length<2;
  const close=()=>display(tab,index);
  const flip=dir=>{
   if(only)return;
   const next=M.step(rows,index,dir);
   if(next!==-1)view(tab,next,quiet)
  };
  const toggle=()=>{
   quiet=!quiet;
   el.classList.toggle('plain',quiet);
   art.setAttribute('aria-label',quiet?'显示画册按钮':'隐藏画册按钮');
   art.focus({preventScroll:true})
  };
  const pin=()=>{
   hang(inFrame?'':id,()=>view(tab,index))
  };
  const escape=()=>quiet?toggle():close();
  const nav='<div class="print-banner"><span>'+position(index,tab)+'　'+tag+'</span><strong>'+title+'</strong></div>'+
   '<div class="print-buttons">'+action('‹ 上一张',()=>flip(-1),'blue',only)+action('下一张 ›',()=>flip(1),'blue',only)+
   (home?action(inFrame?'放回合影':'挂到床头',pin,inFrame?'teal':'gold'):'')+
   action('回画册',close,'teal')+'</div>';
  const image='<button type="button" class="print-art" aria-label="隐藏画册按钮"><canvas width="1344" height="756" aria-hidden="true"></canvas></button>';
  panel('港口画册 · '+title,'book','<div class="print-view p'+tab+(quiet?' plain':'')+'">'+image+nav+
   '<div class="print-help">'+(inFrame?'已挂在床头　·　':'')+(only?'':'左右翻页　·　')+'轻点画面隐藏文字</div></div>',escape,true);
  const el=overlay.querySelector('.print-view'),art=el.querySelector('.print-art');
  if(quiet)art.setAttribute('aria-label','显示画册按钮');
  paint(id,art.querySelector('canvas'));
  let origin=null;
  art.addEventListener('pointerdown',e=>{
   if(e.button!==0||origin)return;
   origin={...TidePad.point(e,art),id:e.pointerId};
   art.setPointerCapture(e.pointerId)
  });
  art.addEventListener('pointerup',e=>{
   if(!origin||e.pointerId!==origin.id)return;
   const pt=TidePad.point(e,art),dx=pt.x-origin.x,dy=pt.y-origin.y;
   origin=null;
   if(Math.abs(dx)>.075&&Math.abs(dx)>Math.abs(dy)*.72&&!only)flip(dx<0?1:-1)
  });
  art.addEventListener('lostpointercapture',e=>{if(origin?.id===e.pointerId)origin=null});
  art.addEventListener('click',toggle);
  bind((k,repeat)=>{
   if(k.startsWith('Digit')){
    const i=Number(k.slice(5))-1;
    if(!repeat&&rows[i]?.open)view(tab,i,quiet);
    return true
   }
   if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){
    if(!repeat)flip(k==='ArrowLeft'||k==='KeyA'?-1:1);
    return true
   }
   if(['Enter','Space','KeyE'].includes(k)&&(!document.activeElement.closest('button')||document.activeElement===art)){
    if(!repeat)toggle();
    return true
   }
  })
 }
 const initial=all.find(a=>a.open&&a.id===start);
 if(initial)view(initial.t,initial.i);else display(0)
}
return {show}
})();
