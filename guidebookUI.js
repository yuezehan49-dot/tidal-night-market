/* 在手册里查词，保留搜索位置。玩家输入只用于本页筛选，不写存档。 */
((root)=>{
'use strict';
function open({state,ctx,panel,icon,sprites,run,back}){
 const G=root.TideGuideBook,M=root.TideManual;
 const tabs=G.groups.map((n,i)=>'<button data-section="'+i+'">'+n+'</button>').join('');
 panel('查玩法','book','<section id="book-search">'+
  '<div class="qs-bar"><label>'+icon('book')+'<input type="search" maxlength="64" aria-label="按功能、人物或按键查找" placeholder="搜词或按键，如鱼灯、双灶、F" autocomplete="off" spellcheck="false"></label>'+
  '<button class="action blue" data-query="clear">清空</button><div role="status"></div></div>'+
  '<nav aria-label="按玩法分类">'+tabs+'</nav>'+
  '<div class="qs-main"><div class="qs-list" aria-label="匹配的玩法"></div><article>'+
   '<header></header><p></p><div class="qs-access"></div><div class="qs-buttons">'+
   '<button class="action gold" data-query="open"></button><button class="action teal" data-query="page"></button></div>'+
  '</article></div><div class="qs-foot"><span>上下键选条目　·　回车打开　·　按 / 搜索</span>'+
  '<button class="action blue" data-query="back">返回</button></div></section>',back,true);
 const el=document.getElementById('book-search'),q=s=>el.querySelector(s),input=q('input');
 const tab=[...el.querySelectorAll('[data-section]')],list=q('.qs-list'),count=q('[role="status"]');
 const actions=Object.fromEntries([...el.querySelectorAll('[data-query]')].map(e=>[e.dataset.query,e]));
 let visible=[],row=null,route=null,cells=[];
 const focus=()=>input.focus({preventScroll:true});
 const isTouch=()=>navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches;
 function select(i,scroll=true){
  if(i<0||i>=visible.length)return;
  const r=visible[i];
  state.id=r.id;row=r;route=G.resolve(r,{...ctx,query:state.query});
  const p=M.lookup(r.page),node=cells[i];
  for(const b of cells)b.removeAttribute('aria-current');
  node.setAttribute('aria-current','true');
  const header=q('article header');
  header.innerHTML=icon(p.icon)+'<b>'+r.title+'</b>';
  sprites(header);if(r.keys){const k=document.createElement('small');k.textContent=r.keys.replace('Space 空格','空格').replace('Space','空格').split(' ').join(' / ');header.append(k)}
  q('article p').textContent=route.detail||r.detail;
  q('.qs-access').textContent=route.note||(['dive','boss','guide','sail'].includes(ctx.mode)?'查阅时游戏已暂停。':'');
  actions.open.hidden=!route.to;
  actions.open.textContent=route.to==='try'?p.trial:route.label;
  actions.page.textContent='手册 · '+p.label;
  if(scroll&&(node.offsetTop<list.scrollTop||node.offsetTop+node.offsetHeight>list.scrollTop+list.clientHeight))
   list.scrollTop=node.offsetTop-(list.clientHeight-node.clientHeight)/2
 }
 function render(){
  visible=G.find(state.query,state.group,ctx.current,ctx.mode);
  list.replaceChildren();list.scrollTop=0;row=route=null;
  count.textContent=visible.length+' / '+G.rows.length+' 条';
  tab.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.group)));
  if(input.value!==state.query)input.value=state.query;
  actions.clear.disabled=!state.query&&!state.group;
  cells=visible.map((r,i)=>{
   const b=document.createElement('button');
   b.className='qs-item';b.innerHTML='<span>'+G.groups[r.group]+'</span><b>'+r.title+'</b><em>›</em>';
   b.addEventListener('click',()=>select(i,false));list.append(b);
   return b
  });
  if(!cells.length){
   const empty=document.createElement('div');empty.className='qs-none';empty.textContent='没有匹配的条目。可以缩短关键词，或试试这些。';list.append(empty);
   const box=document.createElement('div');box.className='qs-ideas';
   for(const term of G.suggestions(ctx)){
    const tip=document.createElement('button');tip.type='button';tip.textContent=term;tip.className='action teal';
    tip.addEventListener('click',()=>{
     input.value=term;search();
     if(!isTouch())list.querySelector('[aria-current=true]')?.focus({preventScroll:true})
    });
    box.append(tip)
   }
   list.append(box);
   q('article header').textContent='可以这样找';
   q('article p').textContent='点分类浏览，或输入人物、动作、物品和快捷键。比如「阿涛」「备货」「网扣」「存档」。';
   q('.qs-access').textContent='同一个按键在水下和码头可以有不同用途。';
   actions.open.hidden=true;actions.page.hidden=true;return
  }
  actions.page.hidden=false;
  select(Math.max(0,visible.findIndex(r=>r.id===state.id)))
 }
 function reset(group=0){
  state.query='';state.id='';state.group=group;
  render();if(!group&&!isTouch())focus()
 }
 function search(){
  if(state.query===input.value)return;
  state.query=input.value;state.group=0;state.id='';render()
 }
 tab.forEach((b,i)=>b.addEventListener('click',()=>reset(i)));
 input.addEventListener('input',e=>{if(!e.isComposing)search()});
 input.addEventListener('compositionend',search);
 actions.clear.addEventListener('click',()=>reset());
 actions.back.addEventListener('click',back);
 actions.open.addEventListener('click',()=>{if(route?.to)run(route.to,row,route.goal)});
 actions.page.addEventListener('click',()=>{if(row)run('page',row)});
 const dialog=el.closest('[role="dialog"]');
 dialog.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229){e.stopPropagation();return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.code,text=e.target===input,cell=e.target.closest('.qs-item');
  if(k==='Escape'||k==='Tab')return;
  if(!text&&k==='Slash'){e.preventDefault();e.stopPropagation();focus();input.select();return}
  if((text||cell)&&['ArrowDown','ArrowUp'].includes(k)){
   e.preventDefault();e.stopPropagation();
   if(visible.length){
    const i=(visible.indexOf(row)+(k==='ArrowDown'?1:-1)+visible.length)%visible.length;
    select(i);if(cell)cells[i].focus({preventScroll:true})
   }
   return
  }
  if((text||cell)&&k==='Enter'){
   e.stopPropagation();e.preventDefault();
   if(!e.repeat&&row)(route?.to?actions.open:actions.page).click();
   return
  }
  if(text)e.stopPropagation()
 });
 render();if(!isTouch())focus()
}
root.TideGuideUI={open}
})(globalThis);

