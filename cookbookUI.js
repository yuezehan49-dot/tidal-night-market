/* 手记食谱的版面和灶台插图。这里只绘制预计收款，实际用料仍由点单流程核对。 */
((host)=>{
'use strict';
const P=Port,C=TideCookbook;
const star=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function shelf(record,{icon,action,open}){
 let available=0;
 const list=P.food.map((name,i)=>{
  const v=C.card(record,i),known=v.known;
  if(known)available++;
  const hint=known?(v.free?'任意鱼':P.fish[i])+'　·　'+(v.available?v.held?'仅剩预留':'有料':'缺鱼'):v.source;
  return action(icon('dish'+i)+'<span><b>'+name+'</b><small>'+hint+'</small></span>'+
   '<em>'+(known?star(record.best[i])+'<small>做过 '+record.dishes[i]+' 份</small>':'待学')+'</em>',
   ()=>open(i),'cb-card '+(known?'blue':'cb-unknown'))
 }).join('');
 return '<div id="recipeShelf"><div class="cb-head"><span>食谱 '+available+' / 6　·　按 1 至 6 选菜</span><small>'+(record.openingPlate?'开张第一单　'+P.food[record.openingPlate.dish]+' · '+P.fish[record.openingPlate.fish]:'点一道菜查看用料、售价和学法')+'</small></div>'+
  '<div class="cb-list">'+list+'</div></div>'
}
function illustration(c,v){
 const q=TideKitchenArt(c);
 q.backdrop();q.lamp(85,31);q.lamp(267,31);
 if(v.known)Art.person(c,v.guest.role,241,76,-1,.7,'idle',1.5);
 q.counter();
 Art.fish(c,v.fish,68,97,1,.26,2.35);
 q.wok(179,84,.29,v.known,v.known,v.fish,v.i);
 if(v.known){
  q.oval(288,98,24,5,'#754337');
  Art.icon(c,'dish'+v.i,288,80,3.6);
  for(let j=0;j<3;j++)for(let n=0;n<12;n++)q.r(278+j*10+Math.sin(n*.65+j)*2,52-n,2,2,'#fffae5ab')
 }else Art.icon(c,'book',288,89,2.55)
}
function station(v,icon,label){
 const {i,fish,known}=v;
 return '<section><canvas id="recipePlate" width="352" height="128" role="img" aria-label="'+P.fish[fish]+'与'+v.name+'的料理台"></canvas>'+
 '<div class="cb-top">'+icon('dish'+i)+'<b>'+v.name+'</b><span>'+label+'</span></div>'+
 (known?'<div class="cb-steps"><span>① '+TidePantryText.prepFor(i,fish)+'</span><span>② 指针进绿区再'+TidePantryText.heating[i]+'</span>'+
  '<span>③ 按客人口味选清淡或香辣</span></div>':'<div class="cb-steps"><b>'+v.source+'</b><span>'+v.link.hint+'</span></div>')+'</section>';
}

function detail(g,record,v,{icon,action,choose,dive,controls,stage}){
 const {i,free,fish,stock,guest,top,known}=v,qty=record.stock[fish];
 const box=station(v,icon,known?star(g.best[i])+'　'+g.dishes[i]+' 份':'尚未学会');
 const money=known?'<div class="cb-price"><span>散客单灶　'+guest.name+'要'+(guest.fav==='light'?'清淡':'香辣')+'</span>'+
  '<b>'+v.low.earned+' 至 '+top.earned+' 枚</b></div>'+
  '<div class="cb-receipt"><span>菜价 '+v.low.base+'</span><span>'+(top.pricing.flat?'固定价':'每多一星 +6')+'</span><span>合口 +8</span><span>'+(top.herbs?'自动添葱 +5':'未备葱花')+(top.street?' · 加赏 +6':'')+'</span></div>':
  '<div class="cb-price"><span>学会后开价</span><b>'+v.low.base+' 枚起</b></div>';
 const pick=free?'<div class="cb-pick">'+P.fish.map((n,k)=>action(icon('fish'+k)+'<span>'+n+' <small>× '+record.stock[k]+'</small></span>',()=>choose(k),'cb-fish '+(k===fish?'teal':'blue'))).join('')+'</div>':
  '<div class="cb-fixed">'+icon('fish'+fish)+'<b>'+P.fish[fish]+'</b><span>只能用这一种</span></div>';
 const count=dive?'家中 '+g.stock[fish]+'　鱼篓 '+(qty-g.stock[fish]):'家中 '+qty+' 尾';
 const raw=known?'卖鱼 '+v.raw+' 枚　·　好评'+(v.margin>=0?'多收 '+v.margin:'少收 '+(-v.margin))+' 枚':'原料卖价 '+v.raw+' 枚 / 尾';
 const pantry='<aside>'+money+'<div class="cb-need"><b>'+(free?'按 1 至 4 换鱼':'需要一尾')+'</b><span>'+count+'</span></div>'+
   pick+'<div class="cb-cost '+(v.held?'cb-held':'')+'"><b>'+P.fish[fish]+'　'+(qty?(v.held?'只剩预留 '+stock.held[fish]+' 尾':'可用 '+stock.extra[fish]+'　预留 '+stock.held[fish]):'暂无库存')+'</b>'+
   '<span>'+raw+'</span></div></aside>';
 const caption=stage||(known&&top.base>v.low.base?'美食家暗访 · 三星且合口味另加 '+(top.base-v.low.base)+' 枚，已计入最高预估。试做不收费。':!known?'未学会的菜可以先看做法来源。':v.held?'这尾鱼已有预订。正式开火前会再次确认，试做不动库存。':'试做不扣鱼、不收钱。正式掌勺接待散客，不代替预约和委托。');
 return '<div id="recipeDetail"><div class="cb-spread">'+box+pantry+'</div>'+
  '<div class="cb-footer">'+caption+'</div>'+controls+'</div>'
}
function headline(g,v,icon,controls){
 const {stock,fish,guest,low,top,pays}=v;
 const box=station(v,icon,guest.name+' 要'+(guest.fav==='light'?'清淡':'香辣'));
 const rule='<div class="cb-price"><span>菜钱和当班报酬合计</span><b>'+v.minimum+' 至 '+v.maximum+' 枚</b></div>'+
  '<div class="cb-need"><b>菜钱 '+low.earned+' 至 '+top.earned+' 枚</b><span>'+(v.omitHerbs?'这单免葱':top.herbs?'含葱花 +5':'未备葱花')+(top.street?' · 加赏 +6':'')+'</span></div>'+
  '<div class="cb-stars">'+pays.map((x,k)=>'<span>'+star(k+1)+'<b>+'+x+' 枚</b></span>').join('')+'</div>'+
  '<div class="cb-need"><b>口味不合扣一星，最低一星</b></div>';
 const count=g.stock[fish],held=stock.held[fish];
 const label=g.prep?.A?.fish===fish?'本单已登记':v.free?'可换鱼':'指定用料';
 const pantry='<div class="cb-fixed">'+icon('fish'+fish)+'<b>'+P.fish[fish]+'</b><span>'+label+'</span></div>'+
  '<div class="cb-cost '+(v.held?'cb-held':'')+'"><b>家中 '+count+' 尾　·　'+(!count?'缺货':v.held?'全有预订':'可用 '+(count-held)+'　另留 '+held)+'</b></div>';
 return '<div id="recipeDetail"><div class="cb-spread">'+box+'<aside>'+rule+pantry+'</aside></div>'+
  '<div class="cb-footer">'+(v.held?'正式掌勺会先问你是否用预订鱼。':v.available?'正式掌勺收菜钱，今天的当班报酬只领一次。':'没备好鱼也能练习。')+'试做不扣食材，不占班次。</div>'+controls+'</div>'
}
function draw(sheet,v,focus){
 const el=sheet.querySelector('#recipePlate');
 if(el)illustration(el.getContext('2d'),v);
 const fish=sheet.querySelectorAll('.cb-fish');
 fish.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===v.fish)));
 if(focus)fish[v.fish]?.focus({preventScroll:true})
}
const api={shelf,detail,draw,star,headline};
host.TideCookbookUI=api;
})(globalThis);
