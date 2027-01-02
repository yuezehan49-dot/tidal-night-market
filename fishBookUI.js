/* 图鉴按层列出八个位置，未捕获只给剪影、时段与编号。鲜货与常用鱼篓分开结算。 */
((root)=>{
'use strict';
function open(g,{panel,overview,player,action,actLine,icon,hint,back,waters,sfx,relaxed,steady,save,notify,prep,fromPrep=false,waitUntil,readOnly=false,start='book',depth=0,target=-1}){
 const B=TideFishBook,D=TideDeepCatch,A=TideDeepArt,F=g.fishBook,items=B.list;
 const form=(id,shadow=false)=>'<canvas width="120" height="76" aria-hidden="true" data-fish="'+id+'" data-shadow="'+Number(shadow)+'"></canvas>';
 const known=id=>B.record(g,id).n>0;
 const full=()=>F.box.length>=B.maxBox;
 const clock=()=>['第 '+g.day+' 天',B.light(g),B.festival(g)].filter(Boolean).join(' · ');
 const labels=['潮间带','珊瑚带','暗礁带','沉船区'];
 const go=()=>index(depth);
 function display(title,ic,body,exit=go,shortcuts=null){
  panel(title,ic,'<div class="dp-book">'+body+'</div>',exit,true);
  const cards=[...document.querySelectorAll('.dp-book [data-fish]')].map(c=>[c.getContext('2d'),+c.dataset.fish,c.dataset.shadow==='1']);
  function draw(t){for(const [c,id,shadow] of cards)A.card(c,id,shadow,shadow||steady?.5:t+id*.21)}
  draw(0);
  let clock=0,prev=0;
  player({pause(){},tick(dt){clock+=dt;if(!steady&&clock-prev>.138){draw(clock);prev=clock}},keydown(e){
   if(!shortcuts||!Object.hasOwn(shortcuts,e.code))return false;
   if(!e.repeat)shortcuts[e.code]();return true
  }})
 }
 const trading=(leave,kind=0)=>TideFreshTradeUI.open(g,{action,actLine,form,display,hint,leave,save,sfx,notify,kind});
 const tools=()=>action('收藏奖励',medals,'blue')+(!readOnly?action('装备',gear,'teal')+action('鲜箱 '+F.box.length,()=>boxes(),'teal'):'');
 const find=(start='trail')=>TideFishTrailUI.open(g,{start,display,form,action,actLine,clock,labels,leave:go,changeLayer:k=>{depth=k},
  tide,gear,boxes,launch:(id,trail)=>launch(id,false,trail)});
 const returnLabel=exit=>exit?.trail?'回寻鱼册':exit?'回找鱼单':'回图鉴';
 function index(k=depth){
  depth=k;
  const f=B.layers[k],unlock=B.open(g,k),{here}=D.preview(g,k);
  const strip=B.layers.map((l,j)=>action('<b>'+labels[j]+'</b><small>'+l.from+'–'+l.to+' 米</small>',()=>index(j),j===k?'picked':'blue')).join('');
  const grid=items.slice(k*8,k*8+8).map(v=>{
   const id=v.id,{n,best}=B.record(g,id),seen=n>0,active=here.includes(id);
   const status=!unlock?'待开放':active?'可追':B.visible(g,id)?'下趟找':'等潮';
   return action('<small>'+v.code+'<i>'+status+'</i></small>'+form(id,!seen)+
    '<b>'+(seen?v.name:'？？？')+'</b><span>'+(seen?n+' 尾 · '+(best?best+' cm':'待测量'):v.time)+'</span>',()=>detail(id),
    'dp-tile '+(seen?'dp-seen ':'')+(active?'dp-here ':'')+'dp-rank-'+v.rank)
  }).join('');
  const line=readOnly?'返航后可从鱼群图鉴开始深潜。':!unlock?'需要 '+f.need+'，也可到装备页查看。':full()?'鲜箱已满，请先卖出几尾。':'点剪影查出没时间，选「可追」直接跟鱼。';
  const buttons=actLine(action('返回',back,'blue'),...(!readOnly?[action('看潮',tide,'blue')]:[]),tools(),...(!readOnly?[action(unlock?'开始深潜':'查看条件',unlock?()=>launch():gear,'gold',unlock&&full())]:[]));
  const keys=Object.fromEntries(Array.from({length:8},(_,j)=>['Digit'+(j+1),()=>detail(k*8+j)]));
  if(!readOnly){keys.KeyX=()=>boxes();keys.KeyN=find}
  display('深潜图鉴　'+B.count(g)+' / 32'+(B.count(g)===32?' · 潮汐海神厨王':''),'book','<div class="dp-tabs">'+strip+'</div>'+
   '<div class="dp-state dp-find"><b>'+clock()+'</b><span>'+line+'</span>'+(readOnly?'':action('寻鱼册 · N',find,'teal'))+'</div><div class="dp-grid'+(B.count(g)===32?' crowned':'')+'">'+grid+'</div>'+buttons,back,keys)
 }
 function supply(slot=-1,page=0){
  if(readOnly){go();return}
  const {p,focus,list,cap,here,allowed}=TideIngredientRoute.review(g,slot);
  const leave=()=>fromPrep?back():prep(go);
  if(!p.fishGap){leave();return}
  const size=4,pages=Math.max(1,Math.ceil(list.length/size));
  page=Math.max(0,Math.min(page,pages-1));
  const again=()=>supply(focus,page),prev=()=>supply(focus,page-1),next=()=>supply(focus,page+1);
  const handle=v=>{
   if(!v)return;
   depth=v.layer;
   if(full()){boxes(0,again);return}
   if(v.can){launch(v.id,true);return}
   if(v.stage==='later'){tide(again);return}
   if(v.stage==='locked'||v.stage==='suit'){gear(again);return}
   display('这趟没有 '+items[v.id].code,'net','<p>水层和时段都合适，但这一群里没有这尾鱼。可以先捕其他鱼，返航后重新看鱼群。</p>'+
    actLine(action('再挑一尾',again,'blue'),action('先潜'+labels[depth],()=>launch(-1,true),'gold',!allowed)),again)
  };
  const keys={PageUp:prev,PageDown:next,...Object.fromEntries(Array.from({length:10},(_,i)=>['Digit'+i,()=>{}]))};
  const rows=list.slice(size*page,size*(page+1)).map((v,j)=>{
   const f=items[v.id],l=B.layers[v.layer],row=p.rows[v.slot];
   const label=full()?'理鲜箱':v.can?'本趟可追':v.stage==='later'?'看潮':v.stage==='away'?'另趟找':v.stage==='here'?'不可潜':'看条件';
   const status=v.stage==='here'?'这群有 '+v.count+' 尾':v.stage==='later'?v.when?.label||f.time:v.stage==='locked'?l.need:v.stage==='suit'?'需深潜服':'这群未见';
   const fill=v.swap?'给第 '+(v.assigned+1)+' 份换鱼，腾出原料补第 '+(v.slot+1)+' 份':(focus>=0&&focus!==v.slot?'先补':'补')+'第 '+(v.slot+1)+' 份 · '+row.d.name;
   const pick=()=>handle(v);keys['Digit'+(j+1)]=pick;
   return action(form(v.id,!known(v.id))+'<span><b>'+f.code+'　'+(known(v.id)?f.name:'？？？')+'　·　'+labels[v.layer]+'　'+status+'</b><small>'+fill+'</small></span>'+
    '<em>'+label+' ›</em>',pick,'dp-choice '+(v.can?'teal':'blue'),!full()&&v.stage==='here'&&!allowed)
  }).join('');
  const prevNext=pages>1?[action('‹',prev,'blue dp-box-dir',page===0),action('›',next,'blue dp-box-dir',page===pages-1)]:[];
  const who=focus>=0?'第 '+(focus+1)+' 份 · '+p.rows[focus].d.name:'整张单 · 还差 '+p.fishGap+' 尾';
  const tip=full()?'鲜箱已满，先卖余货。':!allowed?'已达出海次数上限。':here?'选可追目标下潜。捕到后跟游下一尾，仍需自己收网。':list.some(q=>q.stage==='later')?'点「看潮」查时段。等到晚些时候前会先请你确认。':'选目标查条件或先探这一层，返航后再看新鱼群。';
  const another=focus>=0?action('看整张单',()=>supply(),'teal'):action('深潜图鉴',go,'teal');
  display('按单找鱼　·　'+who+'　'+(page+1)+' / '+pages,'net',
   '<div class="dp-state"><b>'+clock()+'</b><span>各水层可追 '+here+' 种　·　可装 '+cap+' 尾</span></div>'+
   '<div class="dp-supply">'+rows+'</div>'+hint(tip)+actLine(action('回备菜单',leave,'blue'),...prevNext,another,action('鲜箱 '+F.box.length,()=>boxes(0,again),full()?'gold':'teal')),leave,keys)
 }
 function tide(exit=null){
  const home=exit||go,again=()=>tide(exit);
  const first=B.now(g);
  const rows=[0,1,2,3].map(i=>{
   const stamp=first+i,period=B.periods[stamp%3],p={...g,day:1+Math.floor(stamp/3),period};
   const list=B.route(p,depth),newcomers=list.filter(f=>!known(f.id));
   const head=(i?'第 '+p.day+' 天':'现在')+' · '+B.light(p);
   return '<div class="dp-list">'+icon(['sun','lamp','moon'][stamp%3])+'<div><b>'+head+(B.festival(p)?' · '+(p.day%14===0&&period==='night'?'双节同夜':B.festival(p)):'')+'</b><small>'+
    (list.length?'本层 '+list.length+' 种出没，未发现 '+newcomers.length+' 种':'本层尚未开放')+'</small></div>'+
    (i&&p.day===g.day?action('等到'+B.light(p),()=>ask(period),'teal'):i&&period==='day'?action('睡到明早',()=>ask('day'),'gold'):'<span>'+(i?'预告':'当前')+'</span>')+'</div>'
  }).join('');
  const seventh=g.day+(7-g.day%7)%7,festival=g.day+(14-g.day%14)%14;
  display('潮汐表　·　'+B.layers[depth].name,'moon',rows+hint('满月大潮在第 '+seventh+' 天夜里，海王诞在第 '+festival+' 天。每七天满月，每十四天两节相遇。')+
   actLine(action(returnLabel(exit),home,'blue')),home)
  function ask(period){
   const morning=period==='day',label=morning?'睡到明早':'等到'+B.periodNames[B.periods.indexOf(period)];
   display('调整出海时间','moon','<p>'+(morning?'将进入第 '+(g.day+1)+' 天，照常收信、换班并触发次日事件。':('时段将推进到今天'+(period==='night'?'夜晚':'黄昏')+'。'+(g.crewAway?'阿涛会照常送货。':'')+'错过的白天小剧场可在通关后回看。'))+'</p>'+
    actLine(action('先不等',again,'blue'),action(label,()=>waitUntil(period,home,again))),again)
  }
 }
 function detail(id){
  const f=items[id],r=B.record(g,id),l=B.layers[f.layer],unlocked=B.open(g,f.layer),visible=D.preview(g,f.layer).here.includes(id);
  const next=B.next(g,id);
  const stage=!unlocked?l.need+' 后开放':!B.when(g,id)?'下次 · '+next.label:!B.visible(g,id)?'需要潮汐之心或深潜服':visible?'本趟可以追踪':'海域已开放，下一趟再找找';
  const facts=r.n?'<b>'+f.name+'　'+f.rank+'</b><span>'+r.n+' 尾　·　最大 '+(r.best?r.best+' cm':'待测量')+'</span>'+
   '<p>'+f.habit+'。'+f.note+'</p><small>体长 '+f.lo+'–'+f.hi+' cm　·　鲜货底价 '+f.price+' 枚</small>':
   '<b>？？？　'+f.rank+'</b><span>还没有捕获记录</span><p>在'+l.name+'追踪这道轮廓。第一次捕获后可读到它的名字、体长和趣闻。</p>';
  const nav=j=>()=>detail(f.layer*8+(id+j+8)%8);
  display('图鉴　'+f.code+'　·　'+l.name,'fish1','<div class="dp-detail"><div class="dp-print '+(r.n?'known':'')+'">'+form(id,!r.n)+'<span>'+f.time+'　·　'+l.from+'–'+l.to+' 米</span></div>'+
   '<div>'+facts+'</div></div><div class="dp-state"><b>'+clock()+'</b><span>'+stage+'</span></div>'+
   actLine(action('‹ 上一尾',nav(-1),'blue'),action('下一尾 ›',nav(1),'blue'),action('回图鉴',go,'teal'),
    ...(!readOnly?[action(visible?'追踪下潜':unlocked?'在这层下潜':'装备条件',unlocked?()=>launch(visible?id:-1):gear,'gold',unlocked&&full())]:[])),
   go,{KeyA:nav(-1),KeyD:nav(1)})
 }
 function launch(focus=-1,supplyTrip=false,trail=null){
  if(readOnly||!B.open(g,depth))return;
  if(full()){boxes();return}
  const before=g.revival?.prep?.length?TideSignature.plan(g):null;
  const started=TideDeepWaterUI.open(g,depth,{panel,player,waters,sfx,relaxed,steady,focus,supplyTrip,trail,results:s=>results(s,before,supplyTrip,trail),
   commit(item){
    if(item)Port.log(g,'深潜 · '+items[item.id].name+' '+item.cm+' cm'+(item.isNew?' · 初次发现':''));
    save()
   }});
  if(!started)notify('这层暂时无法下潜。')
 }
 function results(s,before,supplyTrip,trail){
  const list=s.catch.map(v=>'<div>'+form(v.id)+'<b>'+items[v.id].name+'</b><small>'+(v.record?v.was+'→':'')+v.cm+' cm</small><span>'+(v.isNew?'新发现':v.firstSize?'初次测量':v.record?'破纪录':v.perfect?'正中':'已入箱')+'</span></div>').join('');
  const newCount=s.catch.filter(v=>v.isNew).length;
  const medal=B.count(g)>=8&&!F.reward;
  const delta=before?.fishGap?TideIngredientRoute.difference(before,TideSignature.plan(g)):null;
  const done=delta&&!delta.left.length;
  const short=delta?'备菜补到 '+delta.added+' 尾　·　'+(done?'鱼已齐':'还缺 '+delta.left.length+' 尾')+'　·　鱼和香料齐 '+delta.ready+' / '+delta.total+' 份':'';
  const plan=delta?actLine(action('回备菜单',()=>fromPrep?back():prep(go),'teal'),...(!done?[action(full()?'先理鲜箱':'继续找鱼',()=>full()?boxes(0,()=>supply()):supply())]:[])):'';
  const summary=delta?'<div class="dp-state dp-delivery"><b>'+short+'</b><span>'+(done?'可回单查开灶条件':'仍缺鱼　第 ' +delta.left.map(k=>k+1).join('、')+' 份')+'</span></div>':hint((list?'鱼获已放入深潜鲜箱。':'')+'家常菜的原料和预订不变。');
  display('深潜返航　·　'+s.done,'anchor','<div class="dp-state"><b>'+B.layers[s.layer].name+' · '+s.catch.length+' 尾</b><span>新发现 '+newCount+' 种 · 图鉴 '+B.count(g)+' / 32</span></div>'+
   (list?'<div class="dp-result">'+list+'</div>':'<p>这一趟没有捕获。点鱼跟游，靠近后张网，指针进入绿区再点收网。</p>')+
   summary+plan+
   actLine(action('回图鉴',go,'blue'),action('查看鲜箱',()=>boxes(0,trail?.again),'teal'),...(medal?[action('领取 80 枚',medals,'gold')]:[]),trail?action('回寻鱼册',trail.again,'gold'):action('再潜一趟',()=>launch(),delta?'blue':'gold',full())),trail?trail.again:supplyTrip?()=>supply():go,trail?{KeyN:trail.again}:null)
 }
 function gear(exit=null){
  const lines=B.suits.map(([name,cost,why],j)=>{
   const ready=F.suit===j,have=F.suit>j;
   const label=have?(F.suit===j+1?'已穿戴':'已升级'):!ready?'按顺序升级':g.sold<2?'先学煎鱼':cost+' 枚';
   const buy=()=>{if(B.upgrade(g,j+1)){Port.log(g,'添置'+name);sfx('coin');save();gear(exit)}};
   return '<div class="dp-list">'+icon(['net','shell','anchor'][j])+'<div><b>'+name+'</b><small>'+why+' · 游速 +10</small></div>'+action(label,buy,'gold',readOnly||!ready||g.sold<2||g.coins<cost)+'</div>'
  }).join('');
  display('深潜装备','shell',lines+hint('不买潜水服也可以探索。捕鱼到 10 XP、30 XP，分别开放珊瑚带和暗礁带。选过任一归宿后可到沉船区。备用气瓶和加宽鱼篓也能用于深潜。')+
    actLine(action(returnLabel(exit),exit||go,'teal')),exit||go)
 }
 function medals(){
  const n=B.count(g);
  const rows=B.milestones(g).map((m,j)=>'<div class="dp-list '+(m.unlocked?'dp-open':'dp-locked')+'">'+
    '<strong>'+m.need+'</strong><div><b>'+m.title+'</b><small>'+['奖金 80 枚，鲜箱保鲜从 20 个时段延至 23 个时段','海风浮标徽章 · 稀有鱼出没率提高 10 个百分点','镀金鱼鳞挂饰 · 晚市菜品底价 +10%','二楼可领星海皇冠相框 · 稀有鱼纪录镀金边'][j]+'</small></div>'+
    (j===0&&m.unlocked&&!F.reward&&!readOnly?action('领取 80 枚',()=>{if(B.claim(g)){Port.log(g,'浅滩识鱼人 · 奖金 +80 枚');sfx('good');save();medals()}}):'<span>'+(m.unlocked?'已获得':'差 '+(m.need-n)+' 种')+'</span>')+'</div>').join('');
  display('收藏奖励　'+n+' / 32','book',rows+actLine(action('图鉴总览',()=>overview(medals),'gold'),action('回图鉴',go,'teal')),go)
 }
 function boxes(page=0,exit=null){
  if(readOnly)return;
  const n=F.box.length,size=5,pages=Math.max(1,Math.ceil(n/size)),p=TideSignature.plan(g);
  page=Math.max(0,Math.min(page,pages-1));
  const sum=a=>a.reduce((v,f)=>v+B.price(g,f).total,0);
  const again=()=>boxes(page,exit);
  const pick=()=>trading(again);
  const sell=itemsToSell=>{
   const label=itemsToSell.length>1?'这 '+itemsToSell.length+' 尾深潜鲜货':items[itemsToSell[0].id].name+' '+itemsToSell[0].cm+' cm';
   const amount=sum(itemsToSell);
   const retained=p.kept?'招牌菜预留 '+p.kept+' 尾。卖出后鲜箱还剩 '+(n-itemsToSell.length)+' 尾。':'只清点深潜鲜箱。图鉴纪录、常用鱼篓和备菜单都保留。';
   display('确认交货','coin','<h3>'+label+'　·　'+amount+' 枚</h3><p>'+retained+'</p>'+
    actLine(action('先留着',again,'blue'),action('确认卖出',()=>{
     const cash=B.sell(g,itemsToSell);if(!cash){again();notify('未能交货，请核对备菜和余额。');return}
     Port.log(g,'鲜货交收 · '+itemsToSell.length+' 尾 +'+cash+' 枚');save();sfx('coin');again();notify('收入 '+cash+' 枚')
    })),again)
  };
  const list=F.box.slice(size*page,size*(page+1)).map(x=>{
   const {bonus,total,left}=B.price(g,x),reserve=p.owner(x);
   const label=reserve?'备菜第 '+(reserve.slot+1)+' 份 · '+reserve.d.name:'第 '+(Math.floor(x.at/3)+1)+' 天 '+B.periodNames[x.at%3]+(bonus?' · 鲜价 +'+bonus+' 剩 '+left+' 段':' · 现按原价');
   return '<div class="dp-list dp-catch'+(reserve?' dp-keep':'')+'">'+form(x.id)+'<div><b>'+items[x.id].name+'　'+x.cm+' cm</b><small>'+label+'</small></div>'+
    (reserve?action('看预留',()=>prep(again,reserve.slot),'blue'):action('卖 '+total+' 枚',()=>sell([x]),'teal'))+'</div>'
  }).join('');
  const buttons=pages>1?[action('‹',()=>boxes(page-1,exit),'blue dp-box-dir',page===0),action('›',()=>boxes(page+1,exit),'blue dp-box-dir',page+1===pages)]:[];
  const menu=fromPrep?action('回备菜单',()=>back(),'teal dp-queue'):prep&&TideRevival.eligible(g)?action('招牌备菜'+(p.total?' '+p.total:''),()=>prep(again),'teal dp-queue'):'';
  const bulk=p.loose.length?action((p.kept?'只卖余货':'全卖')+' · '+sum(p.loose)+' 枚',()=>sell(p.loose.slice())):'';
  const tip=p.total?'招牌已留 '+p.kept+' 尾，缺 '+p.fishGap+' 尾，余货 '+p.loose.length+' 尾可卖。撤下备菜才会释放。':
   '每天分白天、黄昏、夜晚三段。前 '+B.boxAge(g)+' 段有鲜价，之后仍可按原价出售。';
  display('深潜鲜箱　'+n+' / '+B.maxBox+(pages>1?'　·　'+(page+1)+' / '+pages:''),'bag',
   (list?'<div class="dp-box">'+list+'</div>':'<p>鲜箱暂时是空的。从图鉴选择水层，深潜捕获存放在这里。</p>')+
   hint(tip)+actLine(action(returnLabel(exit),exit||go,'blue'),...buttons,menu,...(n?[action('挑货',pick,'teal')]:[]),bulk),exit||(fromPrep?()=>back():go),{
    PageUp:()=>boxes(page-1,exit),PageDown:()=>boxes(page+1,exit),...(n?{KeyF:pick}:{}),...(menu?{KeyR:()=>prep(again)}:{})
   })
 }
 if(!readOnly&&start==='track'&&B.valid(target)){
  depth=items[target].layer;
  if(D.preview(g,depth).here.includes(target))launch(target);else detail(target)
 }else if(!readOnly&&(start==='trail'||TideFishTrail.valid(start)))find(start);else if(start==='trade'&&!readOnly)trading(()=>boxes(),target);else if(start==='supply'&&!readOnly)supply(target);else if(start==='medals')medals();else if(start==='gear'&&!readOnly)gear();else if(start==='box'&&!readOnly)boxes();else if(B.valid(target)){depth=items[target].layer;detail(target)}else index(depth)
}
root.TideFishBookUI={open}
})(globalThis);
