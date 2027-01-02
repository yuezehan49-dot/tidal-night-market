/* 经营日历是原七日潮历、睡前安排和双灶的共用面板。改草稿不直接扣库存。 */
window.TideCycleUI=(()=>{
'use strict';
const C=TideMarketCycle,P=Port;
const signed=C.signed;
function open(g,{panel,action:a,icon,overlay,back,save,sound,sleep,stove,departDay,study,arrange},offset=1){
 const first=g.day;
 const copy=JSON.parse(JSON.stringify(g));P.sleep(copy);
 const days=[g,copy],drafts=[],flags=[],edited=[];
 for(const [i,v] of days.entries()){
  const known=C.candidates(v,P),f=C.forecast(v),old=C.intended(v);
  const dish=known.includes(f.fish)?f.fish:known[0];
  drafts[i]=old?{...old}:{day:v.day,dish,rate:1,qty:Math.min(3,f.base)};
  flags[i]=''
 }
 const same=(p,q)=>p&&q&&p.dish===q.dish&&p.qty===q.qty&&p.rate===q.rate;
 function draw(i,focus=''){
  if(g.day!==first)return back();
  const v=days[i],p=drafts[i],known=C.candidates(v,P);
  if(!known.length)return back();
  const draft=patch=>()=>{
   Object.assign(p,patch);flags[i]='';edited[i]=true;
   draw(i,patch.dish!==undefined?'.tc-menu .picked':patch.rate!==undefined?'.tc-rates .picked':patch.qty>0?'.tc-count output':'')
  };
  function commit(picked){
   if(!C.plan(g,P,v.day,picked))return;
   if(i){if(picked)copy.tide.today={...picked};else delete copy.tide.today}
   flags[i]=picked?'主打已记下':'已撤下主打';edited[i]=false;
   save();sound('stamp');return true
  }
  const set=picked=>()=>{if(commit(picked))draw(i)};
  const pantry=TideCounter.pantry(v),{held,extra}=pantry;
  const table=C.compare(v,P,p,pantry,arrange),selected=table?.picked;
  const old=C.intended(g,v.day),exact=same(old,p),lock=!i&&C.locked(g);
  const trial=lock&&!old?null:p;
  const report=C.forecast(v,v.day,trial);
  const {fish,layer,base,seats,delta}=report;
  const prep=selected||C.prep(v,p,extra);
  const standard=TideRevival.price(v,P.mealPrice[p.dish],p.dish),totalDelta=(prep.remaining?delta:0)+TideNight.amount(v),price=standard+totalDelta;
  const need=prep.needs<0?'任意鱼':P.fish[prep.needs];
  const reserve=prep.needs<0?P.total(held):held[prep.needs];
  const tabs=days.map((d,j)=>a((j?'明晚':'今晚')+' · 第 '+d.day+' 天',()=>draw(j,'.tc-tabs .picked'),'tc-day '+(i===j?'teal picked':'blue'))).join('');
  const now=flags[i]||(lock?old?'已开席 · 主打已锁定':'已开席 · 按原菜单':exact?'已排入主打':old?'调整中 · 尚未保存':'试算中 · 未定主打');
  const head='<div class="tc-tabs">'+tabs+'<span>'+now+'</span></div>';
  const depth=P.rank(v.xp)<fish?' · 需 '+[0,0,10,30][fish]+' XP':'';
  const forecast='<div class="tc-sea">'+
   '<div>'+icon('fish'+fish)+'<span><strong>'+P.fish[fish]+' 多 3 尾</strong><small>'+TideCoast.tags.D+' '+layer+depth+'</small></span></div>'+
   '<div>'+icon('moon')+'<span><strong>散客 '+seats+' 桌</strong><small>'+(report.moon?'满月':'平日')+(seats===base?' · 按备料开桌':' '+base+' 桌 → '+seats+' 桌')+'</small></span></div>'+
   '<div>'+icon('coin')+'<span><strong>'+price+' 枚 / 份</strong><small>'+'原价 '+standard+(totalDelta?' · 调价 '+signed(totalDelta):' · 未加小费')+'</small></span></div></div>';
  const menu='<div class="tc-menu">'+known.map(id=>a(icon('dish'+id)+'<b>'+P.food[id]+'</b>'+(id===fish?'<small>当季 +6</small>':''),
   draft({dish:id}),'tc-plate '+(id===p.dish?'gold picked':'blue'),lock)).join('')+'</div>';
  const rates=C.rates.map((r,k)=>{
   const opt=table?.choices[k],main=r.name+' '+signed(r.coins);
   const info=opt?'<small>'+opt.seats+' 桌 · '+opt.unit+' 枚/份</small><small>'+
     (opt.current.count?'底价 '+opt.current.count+' 桌 '+opt.current.base+' 枚':'不足两桌')+'</small>':'<small>已开席</small>';
   return a('<b>'+main+'</b>'+info,draft({rate:k}),'tc-rate '+(k===p.rate&&trial?'teal picked':'blue'),lock)
  }).join('');
  const shortcuts=!lock&&table?'<div class="tc-fast">'+
   a('按现货',draft({qty:table.stockQty}),'blue',!table.stockQty||p.qty===table.stockQty)+
   a('按客流',draft({qty:table.fullQty}),'blue',p.qty===table.fullQty)+'</div>':'';
  const count='<div class="tc-adjust"><div class="tc-count">主打'+a('−',draft({qty:p.qty-1}),'blue tc-sub',lock||p.qty<=1)+'<output tabindex="-1">'+p.qty+' 份</output>'+a('＋',draft({qty:p.qty+1}),'blue tc-add',lock||p.qty>=6)+'</div>'+shortcuts+'</div>';
  const controls='<div class="tc-controls"><div class="tc-rates">'+rates+'</div>'+count+'</div>';
  const covered=lock&&!old?'今天已接单，明晚还可安排主打。':!prep.remaining?'本日推广份额已用完。':
   need+'　需 '+prep.remaining+' 尾 · 可用 '+prep.free+' 尾'+(reserve?'（另留 '+reserve+' 尾）':'')+
   '　<b class="'+(prep.missing?'short':'')+'">'+(prep.missing?'缺 '+prep.missing+' 尾':'备料齐')+'</b>';
  const fill=prep.missing&&selected&&!selected.current.count?'现货不足两桌，先补鱼或做单份。':
   prep.missing?'现可排 '+(prep.remaining-prep.missing)+' 份主打，余桌用其他菜补位。':
   prep.remaining?(prep.target<p.qty?'客流上限 '+prep.target+' 份，':'前 '+prep.target+' 份按主打价，')+'其余按原价。':'本晚再做按原价。';
  const event=TideNight.remaining(v)?TideNight.effect(v):null;
  const explain=TideNight.pending(v)?'开市事件另计。':i&&g.crewAway?'含今晚伙计送货。':event?(event.perfect?'三星合口另加 '+event.price+'。':TideNight.amount(v)?'含事件价。':''):'';
  const advice=lock&&!old?'选择明晚，提前看鱼情和备料。':selected?.owed?
   '另有订单缺 '+selected.owed+' 尾'+P.fish[selected.targetFish]+'，共需补 '+selected.catchCount+' 尾。':fill+explain;
  const stock='<div class="tc-stock" aria-live="polite"><div><strong>'+covered+'</strong><small>'+advice+'</small></div>'+
   (selected?a('试排明细',details,'blue tc-detail-link'):'')+'</div>';
  // 只有用户主动调过菜价、份数或主打时，才提供一键确认。浏览预报不替玩家下单。
  const changed=!lock&&!exact&&edited[i];
  const advance=()=>{
   if(changed&&!commit(p))return;
   if(i)sleep(()=>draw(i));else stove()
  };
  // 只在实际出航日与主打相符时提供补鱼路线。查看鱼群、回到日历都不代替玩家下海。
  const seek=study&&exact&&prep.missing&&v.day===departDay;
  const target=selected?.targetFish??(prep.needs>=0?prep.needs:fish<=P.rank(v.xp)?fish:0);
  function details(){
   const r=selected,exit=()=>draw(i,'.tc-detail-link');
   const listing=(q,name)=>{
    const rows=q.rows.map((o,n)=>'<li class="'+(o.main?'tc-main':'')+'"><span>'+icon('dish'+o.dish)+(n+1)+' '+P.food[o.dish]+'</span><span>'+P.fish[o.fish]+'</span><b>'+o.price+' 枚</b></li>').join('');
    const empty='<div class="tc-empty">双灶至少要两尾可用鱼。<br>单份可用普通灶开火。</div>';
    return '<section><h3>'+name+'<b>'+q.count+' 桌 · '+q.base+' 枚</b></h3>'+
     (rows?'<ol>'+rows+'</ol>':empty)+'</section>'
   };
   const supply='<section><h3>开市备料<b>不动预留鱼</b></h3><ol>'+P.fish.map((f,j)=>
    '<li><span>'+icon('fish'+j)+f+'</span><span>已留 '+held[j]+'</span><b>可用 '+extra[j]+'</b></li>').join('')+'</ol></section>';
   const goal=r.missing?'补 '+P.fish[target]+' × '+r.catchCount+(r.owed?'，含旧单 '+r.owed+' 尾':'')+
    (r.canCatch?'':'，需 Lv.'+target):'主打食材已齐';
   const legend='浅绿行为主打。底价不含火候、口味、配料、加赏、小费和工钱。'+
    (TideNight.pending(v)?'开市事件可能改变客流与菜价。':event?.perfect?'三星合口奖励另计。':'上菜才扣鱼。');
   const title=(i?'明晚':'今晚')+' · 第 '+v.day+' 天 · '+C.rates[p.rate].name+' · '+P.food[p.dish];
   const main='<div class="tc-brief"><b>预计 '+r.seats+' 桌　主打 '+r.remaining+' 份</b><span>'+goal+'</span></div>';
   const compare='<div class="tc-columns">'+listing(r.current,'现货试排')+(r.missing?listing(r.filled,'补齐试排'):supply)+'</div>';
   const quick=!lock&&table.stockQty&&p.qty!==table.stockQty?a('按现货 '+table.stockQty+' 份',draft({qty:table.stockQty}),'teal'):'';
   const full=!lock&&p.qty!==table.fullQty?a('按客流 '+table.fullQty+' 份',draft({qty:table.fullQty}),'teal'):'';
   const actions='<div class="tc-end">'+a('回日历',exit,'blue')+quick+full+
    (seek?a('找'+P.fish[target],()=>study(target,details),'gold'):'')+'</div>';
   panel(title,'book','<div class="tc-board tc-detail">'+main+compare+'<div class="tc-legend">'+legend+'</div>'+actions+'</div>',exit,true)
  }
  const footer='<div class="tc-end">'+a('返回',back,'blue')+
   (old&&!lock?a('撤下主打',set(null),'blue'):'')+
   (seek?a('找'+P.fish[target],()=>study(target,()=>draw(i)),'teal tc-study'):'')+
   a(changed?(i?'定好并过夜':'定好并进双灶'):(i?'睡到明早':'进双灶'),advance,'teal')+
   (lock?a('安排明晚',()=>draw(1),'gold'):a(exact?'主打已定':old?'更新主打':'确定主打',set(p),'gold tc-save',!!exact))+'</div>';
  panel('潮汐日历 · 主打菜','book','<div class="tc-board">'+head+forecast+menu+controls+stock+footer+'</div>',back,true);
  for(const b of overlay.querySelectorAll('.tc-day,.tc-plate,.tc-rate'))b.setAttribute('aria-pressed',b.classList.contains('picked'));
  overlay.querySelector('.tc-sub').setAttribute('aria-label','减一份');
  overlay.querySelector('.tc-add').setAttribute('aria-label','加一份');
  if(focus)overlay.querySelector(focus)?.focus({preventScroll:true})
 }
 draw(offset===0?0:1)
}
return {open}
})();
