/* 把主菜、留鱼和配料放在同一张单上。临时缺货、未到节庆都允许先记下来。 */
((root)=>{
'use strict';
const S=TideSignature,Y=TideRevival,B=TideFishBook;
function open(g,{a,bar,icon,hint,show,save,tell,detail,ingredients,visit,leave,focus}){
 const r=g.revival,view=()=>S.plan(g);
 const finish=(line,again,tone)=>{save(line,tone);again()};
 const reopen=slot=>Number.isInteger(slot)&&slot>=0?inspect(slot):menu();
 const box=()=>visit('prepBox',reopen),fishFor=k=>visit('supplyDive',reopen,k);
 const header=p=>'<div class="sg-top"><b>鱼 '+p.kept+' / '+p.total+' 尾</b>'+
  S.crops.map((d,i)=>'<span class="'+(p.gap[i]?'need':'')+'">'+d.short+' '+p.held[i]+' / '+p.needs[i]+(p.gap[i]?'　缺 '+p.gap[i]:'')+'</span>').join('')+'</div>';
 const picture=f=>'<canvas class="rv-sample" data-id="'+f.id+'" width="120" height="76" aria-hidden="true"></canvas>';
 const recipe=i=>S.dishes[i].need.map(id=>S.crops[id].short).join('、');
 const keys=fn=>Object.fromEntries(S.dishes.map((d,i)=>['Digit'+(i+1),()=>fn(i)]));
 const paint=(title,body,back,shortcuts={})=>show(title,'dish0','<div class="sg-desk">'+body+'</div>',back,-1,'',-1,shortcuts);
 function add(i){
  // 以份数为上限，不要求今天能做。重复的菜独立留料。
  if(!S.add(g,i)){tell('单上已满六份。点已排的菜可以撤下。');return}
  finish('备菜加一份 · '+S.dishes[i].name,menu,'stamp')
 }
 function list(){
  const exit=r.prep.length?menu:leave,p=view();
  const slots=S.dishes.map((d,i)=>{
   const count=r.prep.filter(k=>k===i).length;
   const note=Y.access(g,i)||('可配 '+Y.usable(g,i).length+' 尾');
   return a(icon('dish'+d.kind)+'<span><b>'+(i+1)+'　'+d.name+'</b><small>'+recipe(i)+' · '+note+'</small></span>'+
     '<em>'+(count?'已有 '+count:'＋')+'</em>',()=>add(i),'sg-slot '+(count?'teal':'blue'))
  }).join('');
  paint('招牌备菜　·　加一道　'+p.total+' / 6',header(p)+'<div class="sg-grid">'+slots+'</div>'+
   hint('点菜或按 1 至 6 加一份。缺料也能排，节庆与人物支线仍按原条件开放。')+
   bar(a('返回',exit,'blue'),a('深潜鲜箱',box,'teal')),exit,keys(add))
 }
 function buy(again){
  const p=view();if(!p.cost){again();return}
  const parts=S.crops.flatMap((d,i)=>p.gap[i]?[d.short+' '+p.gap[i]+' 份 × '+d.cost+' 枚']:[]);
  const yes=()=>{
   const paid=Y.restock(g,p);
   if(!paid){again();tell('缺口已变化或余额不足。');return}
   finish('补齐香料 · 花 '+paid+' 枚',again,'coin')
  };
  const due=p.cost>g.coins?'还差 '+(p.cost-g.coins)+' 枚，也可自己种。':'购买后还剩 '+(g.coins-p.cost)+' 枚。';
  paint('按单补香料',header(p)+'<h3>'+parts.join('　')+'</h3><p>共 '+p.cost+' 枚。'+due+'</p>'+
   hint('只买缺少的香料。已在田里长熟的作物要收进仓后才算库存，购买不计入亲手收成。')+
   bar(a('先不买',again,'blue'),a('去菜地',()=>visit('garden',again),'teal'),a('确认买齐 · '+p.cost+' 枚',yes,'gold',p.cost>g.coins)),again)
 }
 function clear(){
  paint('撤下整张备菜单','<h3>释放 '+r.prep.length+' 份招牌菜的食材？</h3>'+
   '<p>留下的鱼还在鲜箱，香料还在后院。撤下后可以出售、送礼或改做别的菜。</p>'+
   bar(a('保留菜单',menu,'blue'),a('全部撤下',()=>{if(S.change(g,[]))finish('已撤下招牌备菜单',menu,'tap')})),menu)
 }
 function inspect(k){
  const p=view(),row=p.rows[k];
  if(!row){menu();return}
  const {i,d,item}=row,note=Y.access(g,i),again=()=>inspect(k);
  const fish=item?picture(item)+'<b>'+B.list[item.id].name+'　'+item.cm+' cm</b>':icon('net')+'<b>缺一尾鲜鱼</b>';
  const terms=d.need.map(j=>S.crops[j].short+(row.held.includes(j)?' ✓':' 缺 1')).join('　');
  const q=item&&Y.quote(g,i,item),price=q?'菜价 '+q.base+' 至 '+(q.base+(q.flat?8:20))+' 枚':'从鱼群图鉴找一种适用鲜鱼。';
  const move=()=>{if(S.first(g,k))finish('移到最前 · '+d.name,menu,'stamp')};
  const cancel=()=>{if(S.remove(g,k))finish('已撤下 · '+d.name,menu,'tap')};
  const need=row.missing.length>0;
  const toRecipe=()=>{
   const index=Y.usable(g,i).indexOf(item);
   detail(i,Math.max(0,index),menu)
  };
  const action=!item?a('按单找鱼',()=>fishFor(k)):need?a('补齐香料',()=>buy(again)):
    a(note?i===5?'看支线':'看节庆':'去掌勺',note?()=>visit(i===5?'keeper':'celebrate',again):toRecipe);
  const body=header(p)+'<div class="rv-prep sg-detail"><div>'+fish+'</div><section><b>'+d.name+'　·　'+(d.fav==='light'?'清淡':'香辣')+'</b>'+
   '<span>'+terms+'</span><span>'+price+'</span><small>'+(note||'上桌才扣料，做一份就销去一份。')+'</small></section></div>'+
   hint('先凑齐尽量多份。能做份数相同时，排在前面的菜先留料。')+
   bar(a('返回',menu,'blue'),a('撤下这份',cancel,'teal'),a('移到最前',move,'blue',k===0||p.rows.slice(0,k).every(v=>v.i===i)),
    a('找原料',()=>ingredients(i,again),'teal'),action);
  paint('备菜第 '+(k+1)+' 份　·　'+d.guest,body,menu)
 }
 function menu(){
  const p=view();if(!p.total){list();return}
  const slots=Array.from({length:S.limit},(_,k)=>{
   const o=p.rows[k];if(!o)return a('＋ 加一道',list,'sg-slot sg-empty');
   const {d,item}=o;
   const status=!item?'缺鱼':!o.ready?'缺香料':Y.access(g,o.i)?'待开放':'可掌勺';
   const desc=(item?B.list[item.id].name+' '+item.cm+' cm':'找原料')+
     (o.missing.length?' · 缺'+o.missing.map(i=>S.crops[i].short).join('、'):'');
   return a((item?picture(item):icon('dish'+d.kind))+'<span><b>'+(k+1)+'　'+d.name+'</b><small>'+desc+'</small></span><em>'+status+'</em>',
     ()=>inspect(k),'sg-slot '+(status==='可掌勺'?'gold':o.ready?'teal':'blue'))
  }).join('');
  const next=p.fishGap?a('按单找鱼',()=>fishFor(-1)):p.total<S.limit?a('加一道',list):'';
  const replenish=p.cost?a('补香料 · '+p.cost+' 枚',()=>buy(menu),'gold'):a('去菜地',()=>visit('garden',menu),'teal');
  paint('招牌备菜　·　备齐 '+p.ready+' / '+p.total+' 份',header(p)+'<div class="sg-grid">'+slots+'</div>'+
   hint('点已排的菜可查用料、改顺序或掌勺。留下的鱼和香料不会卖掉或送人，过夜继续保留。')+
   bar(a('返回',leave,'blue'),a('撤整单',clear,'blue'),a('深潜鲜箱',box,'teal'),replenish,next),
   leave,keys(i=>i<p.total?inspect(i):list()))
 }
 menu.fromPrep=true;
 if(Number.isInteger(focus)&&focus>=0)inspect(focus);else menu()
}
root.TideSignatureUI={open}
})(globalThis);
