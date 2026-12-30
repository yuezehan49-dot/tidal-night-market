/* 长凳边挑给船工的鱼。这里只预览原料，送出和道别仍由原来的剧情处理。 */
((root)=>{
'use strict';
function portrait(canvas,id){
 const c=canvas.getContext('2d'),v=TideArt.ctx(c),{r}=v;
 c.save();c.imageSmoothingEnabled=false;
 TideMarketArt.sky(c,TideMarketArt.paint(c),144,80,1.26,false);
 for(const x of [8,131]){r(x-3,-2,7,81,'#281e36');r(x-1,1,4,70,'#95402d');r(x,0,1,67,'#f1a458')}
 v.planks(0,65,144,16);v.table(14,61,112);
 Art.person(c,'father',34,65,1,.39,'idle',1.4);
 TideRepriseArt.ricebox(c,v,104,44,1.48);
 r(49,56,36,5,'#201d3a');r(51,57,32,2,'#fefcd3');
 if(id>=0)Art.fish(c,id,66,50,1,.4,1.5);
 else Art.icon(c,'net',67,47,1.36);
 c.restore()
}
function open(g,P,preferred,{a,icon,hint,bar,panel,change,neighbors,cook,fish,leave,back}){
 const box=TideMeetings.lunchBox(g,P,preferred);
 if(!box)return null;
 const choose=id=>{if(g.stock[id])change(box.chosen===id?-1:id)};
 const fresh=box.free>0;
 const available=box.enough;
 const options=g.stock.map((count,id)=>{
  const active=box.used===id,held=box.held[id],locked=count&&!box.extra[id];
  const label=count?held?'已留 '+held+' 尾':'可用 '+count+' 尾':'暂无';
  return a(icon('fish'+id)+'<span>'+P.fish[id]+' × '+count+'<small>'+label+'</small></span>',
   ()=>choose(id),'box-choice '+(active?'teal active':locked?'blue held':'blue'),!count)
 }).join('');
 const head='<div class="box-pier"><canvas width="144" height="80" aria-hidden="true"></canvas>'+
  '<div><div class="box-title"><b>姜汁鱼饭</b><span>送给阿海　·　清淡　·　不收钱</span></div>'+
  '<div class="box-fish">'+options+'</div><div class="box-stock'+(box.risk?' risk':'')+'" aria-live="polite">'+box.tip+'</div></div></div>';
 const format=available?(box.chosen>=0?'再选同一种恢复自动。':'点鱼换料，优先用没预订的鱼。'):'';
 const note=available?'<span class="keys-only">1 到 4 换鱼。</span>'+format:'送饭前要下锅做一份。';
 const primary=available?a('掌勺送饭',()=>cook(box.used,box.chosen)):a(box.overnight?'明早去捕鱼':'去捕一条鱼',fish);
 const other=available&&box.risk?a(fresh?'改用空闲鱼':box.overnight?'明早另捕一尾':'另捕一尾',fresh?()=>change(-1):fish,'teal'):'';
 panel('出航前的饭盒','dish4',head+hint(note+'送饭后次日还饭盒。目送离港也能去旧街找网扣。')+
  bar(primary,...(other?[other]:[]),a('目送船离港',()=>leave(box.chosen),'blue'))+neighbors(box.chosen),back,true);
 const sheet=document.querySelector('.box-pier');
 portrait(sheet.querySelector('canvas'),box.used);
 sheet.querySelectorAll('.box-choice').forEach((el,i)=>{
  el.setAttribute('aria-pressed',String(box.used===i));
  el.setAttribute('aria-keyshortcuts',String(i+1));
 });
 return {pause(){},tick(){},keydown(e){
  if(!/^Digit[1-4]$/.test(e.code))return false;
  if(!e.repeat)choose(Number(e.code.at(-1))-1);return true
 }}
}
root.TideLunchUI={open}
})(globalThis);
