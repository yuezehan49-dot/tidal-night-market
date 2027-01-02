/* 港口按 R 打开。菜地日历、工作台和新菜使用同一套库存。 */
((root)=>{
'use strict';
function open(g,ops,start='plan'){
 const {action:a,actLine:bar,icon,hint,panel,player,save,tell,rest,visit,kitchen,say,back,steady}=ops;
 const S=TideSignature,Y=TideRevival,B=TideFishBook,r=g.revival,M=Y.M,shade=['blue','teal','gold'];
 const strip=()=>'<div class="rv-every"><b>第 '+g.day+' 天 · '+B.light(g)+'</b>'+Y.crops.map((d,i)=>'<span>'+d.short+' <b>'+r.stock[i]+'</b></span>').join('')+'<span>零件 <b>'+Y.availableParts(g)+'</b></span></div>';
 const edge=()=>'<canvas class="rv-banner" width="496" height="88" aria-hidden="true"></canvas>';
 const row=(left,title,desc,actions='',more='')=>'<div class="rv-row '+more+'">'+left+'<div><b>'+title+'</b><small>'+desc+'</small></div>'+actions+'</div>';
 const finish=(msg,again,tone='good')=>{save(msg,tone);again();tell(msg)};
 const begun=()=>Y.started(g),tabs=()=>[['复兴计划',plan],['后院菜地',garden],['招牌菜',cook],['工作台',workshop],['节庆',celebrate]];
 function show(title,id,body,close=plan,tab=-1,scene='',focus=-1,keys={}){
  let top='';
  if(tab!==-1){
   top='<div class="rv-tabs">'+tabs().map(([name,fn],i)=>a(name,fn,i===tab?'picked':i===4&&Y.season(g)?'gold':'blue')).join('')+'</div>';
   if(tab!==0)top+=strip()
  }
  panel(title,id,'<div class="rv-panel">'+top+body+'</div>',close,true);
  const canvas=document.querySelector('.rv-banner'),c=canvas?.getContext('2d');
  const cards=[...document.querySelectorAll('.rv-sample')].map(el=>[el.getContext('2d'),+el.dataset.id]);
  let time=.4,old=0;
  const tick=dt=>{
   if(steady&&old||!canvas&&!cards.length)return;
   time+=dt;if(time-old<.083)return;old=time;
   if(canvas)scene==='garden'?TideMarketArt.garden(c,g,time,focus):TideMarketArt.street(c,g,time,scene==='festival');
   for(const [ctx,id] of cards)TideDeepArt.card(ctx,id,false,time)
  };
  tick(0);player({pause(){},tick,keydown(e){
   if(!Object.hasOwn(keys,e.code))return false;
   if(!e.repeat)keys[e.code]();return true
  }})
 }
 const title=()=>('夜市复兴 · Lv.'+r.level+'　'+Y.plans[r.level-1]);
 function join(){
  if(!Y.eligible(g))return;
  if(Y.join(g))save('开垦第一块菜地','stamp');
  if(start==='prep')prep(back);
  else if(start==='signature')detail(ops.slot,0,back);
  else if(start==='celebrate')celebrate();
  else if(start==='workshop')workshop();
  else if(start==='preserves')preserves();
  else if(start==='equipment')equipment();
  else garden()
 }
 function gate(){
  const yes=Y.eligible(g);
  show('夜市复兴计划','lamp',edge()+'<h3>开一块菜地，添几道招牌菜</h3><p>修好一楼、招待首位客人后即可开垦。种子免费，自己浇水，也可以等雨天播种。用深潜鲜箱里的鱼试新菜。每周满月夜放鱼灯，隔周再过海王诞。</p>'+
   hint('四幕复兴故事独立推进。三种归宿随你选，收集进度会一直保留。')+
   bar(a('返回',back,'blue'),a(yes?'免费开垦':g.shop?'去开摊':'修一楼',yes?join:()=>visit('story',back))),back,-1,'street')
 }
 function wake(again){
  show('明早再来','moon','<p>将进入第 '+(g.day+1)+' 天。已浇水的作物继续长，成熟后会留在田里。当天的节庆和时段会随换日结束。</p>'+
   bar(a('先不睡',again,'blue'),a('睡到明早',()=>rest(again,again))),again)
 }
 function route(link,again){
  if(link==='garden')garden();else if(link==='cook')cook();else if(link==='festival')celebrate();
  else if(link==='book')visit('book',again);else visit(link,again)
 }
 function tale(i,again,advance=false){
  const event=M.plans[i];
  say(event,'复兴'+(i+1),()=>{
   if(!advance||!Y.promote(g,i+1)){again();return}
   save(Y.plans[i+1]+' · '+Y.prizes[i],'bell');
   show('声望提升　Lv.'+(i+2),'lamp',edge()+'<h3>'+Y.plans[i+1]+'</h3><p>'+Y.prizes[i]+'</p>'+
     bar(a('回计划',plan,'blue'),a(['去菜地','看图纸','调定价','看锦旗'][i],[garden,workshop,workshop,()=>visit('loft',plan)][i])),plan,-1,'festival')
  })
 }
 function archive(){
  const rows=M.plans.map((p,i)=>row('<strong>'+(i+1)+'</strong>',i<r.level?p.name:'尚未开启',i<r.level?p.title:'先完成上一阶段',
   a(i<r.level-1?'重看':'进行中',()=>tale(i,archive),'teal',i>=r.level-1))).join('');
  show('四幕复兴故事','book',rows+bar(a('回计划',plan,'blue')),plan)
 }
 function plan(){
  if(!begun()){gate();return}
  const i=r.level-1,event=M.plans[i],ready=Y.ready(g);
  const next=Y.aims(g).map(q=>a('<b>'+(q.ok?'✓ ':'')+q.name+'</b><small>'+(q.ok?(q.n?'已完成 · '+q.n:'已完成'):q.n||'查看目标')+'</small>',()=>route(q.link,plan),q.ok?'teal':'blue')).join('');
  const boat=TideVisitors.open(g)?a('游客船班',()=>visit('visitors',plan),'teal vo-direct'):'';
  const header='<div class="rv-sub"><b>'+(event?event.name:'潮汐夜市 · 烟火不息')+'</b><span>'+(Y.season(g)||'第 '+g.day+' 天 · '+B.light(g))+'</span>'+boat+'</div>';
  const menu=event?'<div class="rv-goals">'+next+'</div>':edge()+hint('全菜价已加两成。二楼可看锦旗，往后每逢节日仍可掌勺。');
  show(title(),'lamp',header+menu+(event?hint('下一阶　'+Y.prizes[i]):'')+bar(a('返回',back,'blue'),a('重看故事',archive,'blue'),a('深潜图鉴',()=>visit('book',plan),'teal'),
   ...(event?[a(ready?'看短剧升声望':'还差 '+Y.aims(g).filter(q=>!q.ok).length+' 项',()=>tale(i,plan,true),'gold',!ready)]:[a('看锦旗',()=>visit('loft',plan))])),back,0,'street')
 }
 const move=(fn,i,key)=>{if(fn(g,i))finish(key,garden)};
 function planFields(){
  const q=Y.fieldPlan(g);
  if(!q)return gate();
  const list=q.actions.map(({type,id,i})=>'<p>第 '+(i+1)+' 块田　'+({harvest:'收获 × 3',sow:'播种并浇水',water:'补浇水'})[type]+' · '+Y.crops[id].name+'</p>').join('');
  const demand=q.gap.map((n,i)=>n?Y.crops[i].short+' '+n+' 份':'').filter(Boolean).join('、');
  const commit=()=>{if(Y.tend(g,q))finish('后院已打理',garden,'good');else garden()};
  show('按单种植','sun','<h3>'+(demand?'备菜单缺 '+demand:'备菜单不缺香料')+'</h3>'+
   (list||'<p>当前没有待收、待浇或需要补种的空地。</p>')+
   hint('优先补订单，再种没有余量的品种。保留生长期的作物，收获后才入库。种植不花钱。')+
   bar(a('返回',garden,'blue'),a('备菜单',()=>prep(planFields),'teal'),a('确认打理',commit,'gold',!list)),garden)
 }
 function garden(){
  if(!begun()){gate();return}
  const rows=[0,1,2].map(i=>{
   const q=Y.inspect(g,i);
   let name='第 '+(i+1)+' 块田',label=i===1?'声望 2 级开放':'接上灌溉槽',note='尚未开垦',tone='blue',fn=i===1?plan:workshop;
   if(q?.empty){label='播种';note='空地';fn=()=>seed(i);tone='gold'}
   else if(q){name=q.crop.name;label=q.ready?'收获 × 3':q.water?'看长势':'浇水';note=q.phase;
    tone=q.water&&!q.ready?'teal':'gold';fn=q.ready?()=>move(Y.harvest,i,name+' +3'):!q.water?()=>move(Y.water,i,name+' · 浇好了'):()=>growth(i)}
   return a('<small>'+note+'</small><b>'+name+'</b><span>'+label+'</span>',fn,'rv-field '+tone)
  }).join('');
  const note=Y.rain(g)?'小雨 · 播种就能接到雨水。':Y.has(g,0)?'灌溉槽已接通，播种自动浇水。':'晴天记得浇水，浇一次即可。';
  show('海边后院　·　'+Y.beds(g)+' 块田','sun',edge()+'<div class="rv-fields">'+rows+'</div>'+
    hint(note+'长熟会一直等你来收。')+bar(a('返回',back,'blue'),a('按单种植',planFields,'gold'),a('买香料',()=>supply(garden),'teal'),a('休息',()=>wake(garden))),plan,1,'garden')
 }
 function seed(i){
  const list=Y.crops.map((d,id)=>row(icon(['dish0','dish4','dish5'][id]),d.name,'浇水 '+d.days+' 天后收 3 份　·　已收 '+r.harvest[id]+' 批',
    a('种'+d.short,()=>{if(Y.sow(g,i,id))finish(d.name+(Y.inspect(g,i).water?' · 已浇水':' · 记得浇水'),garden)}))).join('');
  show('第 '+(i+1)+' 块田　·　选种','sun',list+hint('种子免费。播种后只有收获才能腾出空地。买来的香料不会计入亲手收获。')+bar(a('返回菜地',garden,'teal')),garden)
 }
 function growth(i){
  const q=Y.inspect(g,i);
  if(!q||q.empty){garden();return}
  show(q.crop.name+'　·　'+q.phase,'sun',edge()+'<p>第 '+q.day+' 天播种，第 '+q.water+' 天浇水。预计第 '+(q.water+q.crop.days)+' 天成熟，可收 3 份。</p>'+
   bar(a('返回菜地',garden,'blue'),a('休息',()=>wake(garden))),garden,-1,'garden',i)
 }
 function supply(again){
  const list=Y.crops.map((d,i)=>row(icon(['dish0','dish4','dish5'][i]),d.name,'存有 '+r.stock[i]+' 份　·　自己收过 '+r.harvest[i]+' 批',
   a('买 1 份 · '+d.cost+' 枚',()=>{if(Y.buy(g,i))finish(d.short+' +1',()=>supply(again),'coin')},'gold',g.coins<d.cost))).join('');
  show('街角香料铺','bag',list+hint('购入可立即下锅。复兴计划只计算亲手收获。家里搪瓷盆里的葱花给家常菜用。')+
   bar(a('返回',again,'blue'),a('自己种',garden,'teal')),again)
 }
 function equipment(leave=back){
  TideWorkbench.open(g,{...ops,back:leave,plan})
 }
 function preserves(leave=start==='preserves'?back:workshop){
  const J=TidePreserves,again=()=>preserves(leave);
  const rows=J.recipes.map((d,i)=>{
   const q=J.info(g,i),title=d.name+' × '+q.stock+'　·　'+q.herb+' 2 份 / '+d.days+' 天';
   const state=q.ready?'可收取':q.left?'还需 '+q.left+' 天':q.can?'开始加工':'缺原料';
   const cook=()=>{if(q.ready?J.collect(g,i):J.start(g,i))finish(d.name+(q.ready?'已收取':'开始加工'),again,'stamp')};
   return row(icon('dish'+Y.dishes[d.dish].kind),title,Y.dishes[d.dish].name+' +'+d.price+' 枚　·　空闲原料 '+q.free+' 份',a(state,cook,q.ready?'gold':'teal',!q.ready&&!q.can))
  }).join('');
  show('后院加工 · 配方','dish0',strip()+rows+hint('每种有一个加工罐。不会取走备菜单预留的香料。满月挂灯后，做对应节庆菜时自动用一份成品。')+
   bar(a('返回',leave,'blue'),a('买香料',()=>supply(again),'teal'),a('去菜地',garden,'teal'),a('休息',()=>wake(again))),leave)
 }
 function workshop(){
  const rows=Y.tools.slice(0,3).map((t,i)=>{
   const own=Y.has(g,i),locked=r.level<t.level;
   const label=own?'已装好':locked?'声望 '+t.level+' 级':t.cost+' 枚';
   return row(icon(['sun','shell','net'][i]),t.name+(own?'':' · '+t.parts+' 零件'),t.desc,
    a(label,()=>{if(Y.craft(g,i))finish('装上'+t.name,workshop,'stamp')},'teal',own||locked||g.coins<t.cost||Y.availableParts(g)<t.parts))
  }).join('');
  const repair=TideBonds.goal(g,'keeper').type==='repair';
  show('后院工作台','anchor',(repair?'<div class="rv-repair">'+row(icon('lamp'),'老罗的旧铜怀表','擦净表盘，把齿轮按回去。',a('修旧怀表',()=>visit('repair',workshop)))+rows+'</div>':rows+hint('净海每 2 件、深潜每 3 尾、菜地每 2 批各攒 1 零件。到 4 级可切换高端定价，再加一成。'))+
   bar(a('返回',back,'blue'),a('装备成长',()=>equipment(workshop),'gold'),a('香料加工',()=>preserves(workshop),'teal'),a(r.premium?'恢复常价':'高端定价',()=>{if(Y.premium(g))finish(r.premium?'启用高端定价':'恢复常价',workshop)},'gold',r.level<4)),plan,3)
 }
 const herbs=i=>Y.dishes[i].need.map(id=>Y.crops[id].short).join('、');
 const fresh=i=>{
  const p=S.plan(g);
  return p.rows.some(q=>q.i===i&&!q.missing.length)||Y.dishes[i].need.every(id=>p.free[id])
 };
 function prep(leave=cook,focus=-1){
  TideSignatureUI.open(g,{a,bar,icon,hint,show,save,tell,detail,ingredients,visit,leave,focus})
 }
 const name=x=>B.list[x.id].name;
 function cook(){
  const list=Y.dishes.map((d,i)=>{
   const note=Y.access(g,i),n=Y.usable(g,i).length;
   const state=note||(!n?'缺鲜鱼':!fresh(i)?'缺香料':n+' 尾可用');
   return a(icon('dish'+d.kind)+'<div><b>'+d.name+'</b><small>'+state+(r.made[i]?' · 售 '+r.made[i]:'')+'</small></div>',()=>detail(i,0,cook),
    'rv-ticket '+(note?'blue':fresh(i)&&n?'gold':'teal'))
  }).join('');
  show('招牌菜　·　已做 '+r.made.filter(Boolean).length+' / '+Y.dishes.length,'dish2','<div class="rv-dishes">'+list+'</div>'+
   hint('复兴用金汤鱼羹、葱油银鲷和墨玉捞面。上桌才扣鲜货与香料。主鱼篓和预订不变。')+
   bar(a('返回',back,'blue'),a('加工配方',()=>preserves(cook),'teal'),a('深潜鲜箱',()=>visit('box',cook),'teal'),a('招牌备菜 '+r.prep.length+'/6',()=>prep(),'teal'),a('买香料',()=>supply(cook))),start==='cook'?back:plan,2)
 }
 function detail(i,n=0,again=cook){
  const d=Y.dishes[i],items=Y.usable(g,i),x=items[n]||items[0];
  if(!items[n])n=0;
  const ticket=Y.order(g,i,x),cost=Y.quote(g,i,x);
  const reopen=()=>detail(i,n,again);
  const note=Y.access(g,i);
  const shift=k=>()=>detail(i,(n+items.length+k)%items.length,again);
  const fish=x?'<canvas class="rv-sample" width="120" height="76" data-id="'+x.id+'"></canvas><b>'+name(x)+' · '+x.cm+' cm</b>':'<b>还没有合用的鲜货</b>';
  const target=d.ids.map(id=>B.list[id].name).join('、');
  const side=x?'鲜价 '+cost.tag+' 枚　·　做菜 '+cost.base+'–'+(cost.base+(cost.flat?8:20))+' 枚'+(cost.flat?' · 固定价':'')+(cost.topping?' · 含'+cost.topping.name+' +'+cost.topping.price:''):'请从图鉴追踪下方任意一种鱼。';
  const planned=ticket?.slot>=0;
  const how=note||!x?'':!ticket?'缺香料或已留给别的菜。':planned?'已备菜，上桌后销去一份。':(d.fav==='light'?'清淡':'香辣')+'口味，三星合口可拿满。';
  const add=()=>{if(S.add(g,i))save('备菜加一份 · '+d.name,'stamp');prep(again)};
  const offer=note?i===5?()=>visit('keeper',reopen):celebrate:!x?()=>visit('fish',reopen,d.ids[0]):()=>supply(reopen);
  const label=note?i===5?'看街坊':'看节庆':!x?'去追鱼':'补香料';
  const cycle=items.length>1?bar(a('‹',shift(-1),'blue'),'<span>'+(n+1)+' / '+items.length+'</span>',a('›',shift(1),'blue')):'';
  const body=strip()+'<div class="rv-prep"><div>'+fish+cycle+'</div><section><b>'+d.guest+' · '+(d.fav==='light'?'清淡':'香辣')+'</b>'+
   '<span>配料　'+herbs(i)+(d.need.length>1?' 各一份':' 一份')+'</span><span>'+side+'</span><small>'+(note||how)+'</small></section></div>'+
   hint('鲜箱任选一尾　'+target)+bar(a('返回',again,'blue'),a('找原料',()=>ingredients(i,reopen),'teal'),a('买香料',()=>supply(reopen),'teal'),
    planned||r.prep.length>=S.limit?a('看备菜',()=>prep(again),'teal'):a('加入备菜',add,'teal'),a(ticket?(r.made[i]>=3?'做法 ›':'掌勺'):label,ticket?()=>prepare(ticket,reopen,again):offer));
  show(d.name,'dish'+d.kind,body,again,-1,'',-1,items.length>1?{KeyA:shift(-1),KeyD:shift(1)}:{})
 }
 function ingredients(i,reopen){
  const list=Y.dishes[i].ids.map(id=>{
   const f=B.list[id],clock=B.next(g,id);
   return row('<canvas class="rv-sample" width="120" height="76" data-id="'+id+'"></canvas>',f.name+' · '+f.code,
     B.layers[f.layer].name+'　'+(B.open(g,f.layer)?clock.label:'待开放'),a('查看',()=>visit('fish',reopen,id),'teal'))
  }).join('');
  show('鲜货原料　·　任选一尾','net',list+bar(a('返回菜谱',reopen,'blue')),reopen)
 }
 function prepare(ticket,reopen,again){
  const d=Y.dishes[ticket.i],speaker={keeper:'aunt',guest:'neighbor',king:'owner'}[d.speaker]||d.speaker;
  const guest={id:speaker,name:d.guest,plate:d.name,request:d.fav==='spicy'?'香辣一份，趁热！':'做清淡些，留住鲜味。',fav:d.fav,fresh:ticket.item.id,judge:ticket.i===4,signature:ticket.i,
   freshQuote:q=>Y.quote(g,ticket.i,ticket.item,q,d.fav)};
  kitchen(d.kind,0,guest,reopen,({quality,taste,work})=>{
   const q=TideChef.finish(g,work,()=>Y.finish(g,Port,ticket,quality,taste));
   if(!q){reopen();return}
   save(d.name+' · '+quality+' 星，到手 '+(TideChef.net(q)+q.reward)+' 枚','coin');
   function bill(){
    const showScene=q.i===3||q.i===4&&q.quality===3&&q.matched;
    const stars='★'.repeat(q.quality)+'☆'.repeat(3-q.quality);
    show('上桌　·　'+d.name,'dish'+d.kind,(d.fest?edge():'')+'<h3>'+stars+'　'+(q.matched?'正合口味':'下次记得口味')+'　+ '+q.earned+' 枚</h3>'+
     '<p>菜价 '+q.base+(q.topping?'（含'+q.topping.name+' +'+q.topping.price+'）':'')+(q.flat?'　固定价':'　火候 +'+q.heat)+(q.study?'　含研发 +'+q.study:'')+'　口味 +'+q.flavor+'<br>'+name(q.item)+' '+q.item.cm+' cm　·　'+herbs(q.i)+(d.need.length>1?'各用一份':'用一份')+'　·　鲜箱余 '+q.left+' 尾</p>'+
     (q.assist?hint(TideChef.caption(q.assist)+' · 到手 '+(TideChef.net(q)+q.reward)+' 枚'):r.made[q.i]===3?hint('已做满 3 份，下次可自动做或雇厨师。'):'')+
     '<div class="sl-buzz">'+d.guest+' · '+TideBuzz.review(d.name,q.quality,q.matched)+'</div>'+
     (q.reserved?hint('这份已上桌。招牌备菜单还剩 '+r.prep.length+' 份。'):'')+
     (q.favor?hint('海港万人迷　·　街坊送来 2 零件，每次满月一份。'):'')+
     (q.perfect?hint('评鉴满分！海王的珍珠换得 128 枚，另收 3 零件。每届只送一份。'):'')+
     (q.delivery?hint('阿涛照常把三尾鱼送到家。'):'')+
     bar(a(again.fromPrep?'回备菜单':start==='soup'&&again===back?'回支线':'回菜谱',again,'blue'),a('再来一份',reopen,'teal'),...(showScene?[a(q.i===3?'全街放灯':'揭晓评委',()=>festivalScene(q.i-3,celebrate))]:[])),again,-1,'festival')
   }
   bill()
  })
 }
 function festivalScene(k,again){say(M.feasts[k],'节庆'+(k+1),again)}
 function fairStatus(f){
  if(f.complete)return f.id==='king'?'评鉴满分 · 珍珠已领':'鱼面已上桌 · 可续单';
  const brief=f.id==='king'?'炙烤金鲷 · 三星香辣':'月华金汤鱼面 · 双倍菜价';
  if(!f.today||!Y.eventOn(g))return brief;
  if(f.ready)return brief+' · 可上桌';
  const needs=[...(f.needsFish?['主料']:[]),...f.missing.map(k=>Y.crops[k].short)];
  return (f.served?'再冲满分':brief)+' · 缺'+needs.join('、')
 }
 function celebrate(){
  const cal=Y.calendar(g),today=cal.events.filter(f=>f.today),moon=!!today.length;
  const events=cal.events.map(f=>row(icon(f.scene?'dish0':'lamp'),f.name+' · '+(f.today?'今晚':'第 '+f.date+' 天'),fairStatus(f),
    (f.replay?a('重看',()=>festivalScene(f.scene,celebrate),'blue'):'')+
    a(f.ready?'掌勺':f.today?'备菜':'食材',()=>detail(f.dish,0,celebrate),f.ready?'gold':'teal'))).join('');
  const friends=cal.favor?'街坊礼已领':cal.friends===12?'首道节庆菜 +2 零件':'街坊 '+cal.friends+'/12 · 全员相识后首菜 +2 零件';
  const note=cal.lit?'已挂灯 · 双班小费翻倍　'+friends:moon?'先挂灯开席，入夜可追满月鱼。每届评鉴满分可得珍珠。':'每 7 天满月，14 天双节同庆。点食材可提前备菜。';
  const fish=moon?bar(...today.flatMap(f=>f.fish).map(({id,now,extra})=>
   a(B.list[id].name+(extra?' · 收藏':now?' ›':' · 夜'),()=>visit('fish',celebrate,id),'teal'))):'';
  const wait=()=>ops.confirm('等到夜晚','今天直接入夜，白天的鱼要等明早再捕。鱼灯和备菜单保留，满月鱼开始出没。','进入夜市',()=>{
   const q=Y.fairNight(g,Port,cal.day);
   if(!q){celebrate();return}
   finish('已入夜，满月鱼出没'+(q.delivery?' · 阿涛已交货':''),celebrate,'wave')
  },celebrate);
  show('夜市节庆　·　'+(Y.season(g)||'潮汐表'),'moon',events+fish+hint(note)+
   bar(a('返回',back,'blue'),a('看潮',()=>visit('book',celebrate),'teal'),
    cal.canWait?a('等到夜晚',wait,'gold'):a('休息',()=>wake(celebrate),'blue'),
    cal.lit?a('游客双班',()=>visit('visitors',celebrate),'gold'):a(moon?'挂灯开席':'等满月',()=>{if(Y.festival(g,cal.day))finish('夜市鱼灯已挂起',celebrate,'bell')},'gold',!moon)),plan,4)
 }
 if(!begun())gate();
 else if(start==='prep')prep(back,ops.slot);
 else if(start==='soup')detail(5,0,back);
 else if(start==='signature')detail(ops.slot,0,back);
 else ({plan,garden,workshop,equipment,cook,celebrate,preserves}[start]||plan)()
}
root.TideRevivalUI={open}
})(globalThis);
