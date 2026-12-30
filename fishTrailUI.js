/* 跨层寻找未解锁的剪影或能刷新尺寸的个体。每次从海里或鲜箱回来都重读当前存档。 */
((root)=>{
'use strict';
function open(g,{start,display,form,action,actLine,clock,labels,leave,changeLayer,tide,gear,boxes,launch}){
 const B=TideFishBook,T=TideFishTrail;
 function show(mode=B.count(g)<32?'discover':'length',layer=-1,page=0){
  const state=T.review(g,mode),fresh=mode==='discover',full=!state.cap;
  const rows=state.list.filter(v=>layer===-1||v.layer===layer);
  const pages=Math.max(1,Math.ceil(rows.length/4));
  page=Math.max(0,Math.min(page,pages-1));
  const again=()=>show(mode,layer,page);
  again.trail=true;
  const prev=()=>show(mode,layer,page-1),next=()=>show(mode,layer,page+1);
  const swap=()=>show(fresh?'length':'discover'),box=()=>boxes(0,again);
  const turn=d=>show(mode,(layer+1+d+5)%5-1);
  const keys={KeyN:swap,KeyX:box,KeyA:()=>turn(-1),KeyD:()=>turn(1),PageUp:prev,PageDown:next};
  const choices=[{k:-1,here:state.here,left:state.list.length},...state.layers];
  const tabs=choices.map(({k,here,left})=>action('<b>'+(k===-1?'全部':labels[k])+'</b><small>'+
    (k>=0&&!state.layers[k].open?'未开 · '+left:here+(full||!state.allowed?' 在群 / ':' 可追 / ')+left)+'</small>',()=>show(mode,k),k===layer?'picked':'blue')).join('');
  const handle=v=>{
   changeLayer(v.layer);
   if(full){box();return}
   if(v.can){launch(v.id,{mode,again});return}
   if(v.stage==='later'){tide(again);return}
   if(v.stage==='locked'||v.stage==='suit'){gear(again);return}
   if(!state.allowed)return;
   display('这一群　·　'+B.list[v.id].code,'net','<p>'+(v.stage==='small'?'这一群里有它，没有超过原纪录的个体。':'出没时段合适，这一群里还没见到它。')+
    '可以先去'+labels[v.layer]+'捕其他鱼，返航后看看新的鱼群。</p>'+
    actLine(action('回寻鱼册',again,'blue'),action('先下潜',()=>launch(-1,{mode,again}))),again)
  };
  const grid=rows.slice(page*4,page*4+4).map((v,j)=>{
   const f=B.list[v.id],touch=()=>handle(v),where=labels[v.layer];
   const status=v.stage==='locked'?'水层未开':v.stage==='suit'?'需深潜服':v.stage==='later'?v.next?.label||f.time:
    v.stage==='away'?'这群未见':v.stage==='small'?'未超纪录':fresh?f.time:v.best?'超过 '+v.best+' cm':'首次测量';
   const mark=full?'理鲜箱':v.can?'追踪下潜':v.stage==='later'?'看潮':v.stage==='locked'||v.stage==='suit'?'看条件':'另趟找';
   const off=!full&&!state.allowed&&['here','small','away'].includes(v.stage);
   keys['Digit'+(j+1)]=off?()=>{}:touch;
   return action(form(v.id,fresh)+'<span><b>'+f.code+'　'+(fresh?'？？？':f.name)+'</b>'+
    '<small>'+where+'　'+status+'</small><em>'+mark+' ›</em></span><i>'+(j+1)+'</i>',touch,'tr-target '+(v.can?'teal':'blue'),off)
  }).join('');
  const empty=fresh?(layer<0?'32 种都已点亮！换找大鱼，看看谁能打破纪录。':'这层图鉴已补齐。选其他水层，或换找大鱼。'):
   '这里暂无可刷新的纪录。先补图鉴，或去其他水层看看。';
  const tip=full?'鲜箱已满，先整理几尾。':!state.allowed?'已达出海次数上限。':!rows.length?'可按 A / D 换水层。':
   fresh?'点可追的剪影下潜，捕获后跟游同层下一种。':'只追超过本种纪录的鱼。体长在收网后揭晓。';
  const pagesBar=pages>1?[action('‹',prev,'blue dp-box-dir',!page),action('›',next,'blue dp-box-dir',page===pages-1)]:[];
  const title='寻鱼册　·　'+(fresh?'补图鉴　'+B.count(g)+' / 32':'找大鱼')+(pages>1?'　·　第 '+(page+1)+' / '+pages+' 页':'');
  display(title,'net','<div class="dp-tabs tr-layers">'+tabs+'</div><div class="dp-state"><b>'+clock()+'</b><span>'+tip+'</span></div>'+
   (grid?'<div class="tr-grid">'+grid+'</div>':'<p class="tr-empty">'+empty+'</p>')+
   actLine(action('回图鉴',leave,'blue'),...pagesBar,action('鲜箱 '+g.fishBook.box.length,box,full?'gold':'teal'),action(fresh?'找大鱼 · N':'补图鉴 · N',swap,'gold')),leave,keys)
 }
 show(T.valid(start)?start:undefined)
}
root.TideFishTrailUI={open}
})(globalThis);
