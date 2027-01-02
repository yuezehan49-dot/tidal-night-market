/* 海岸支路的交互与相机。每个路牌只在进入可视区域时出现。 */
((root)=>{
'use strict';
const S=root.TideStrand,A=root.TideStrandArt,text=root.TideStrandLines;
function create(g,u){
 const {hud,c,view,icon,panel,action:a,bar,overlay,save,dismiss,sfx,toast}=u;
 const q=g.strand,region=S.area(q.side),path=S.stroll(g),west=q.side==='west';
 const painter=A.create(c,u.piers,u.backdrop);
 let ui,hot='',quiet=0,clock=0,flash=-100,festival=-100,savePending=false,welcomed=false;
 const weather=()=>g.period==='day'?'白昼':g.period==='night'?'夜市':'黄昏';
 const back=()=>path.aim(west?S.right:S.left,'back');
 const stop=()=>{path.stop();u.turn(0,false)};
 function shop(last=-1){
  const Y=root.TideRevival;
  if(!Y.started(g)){
   panel('香料铺','shell','<p>摊位开张、招待过第一桌后，参加复兴计划，就可以在这里按份买香料。</p>'+
    bar(Y.eligible(g)?a('复兴计划',u.buy):'',a('继续逛',dismiss,'blue')),dismiss);return
  }
  const list=Y.crops.map((v,i)=>u.row('sun',v.name+'　× '+g.revival.stock[i],v.cost+' 枚 / 份',
   a('买一份 · '+v.short,()=>{if(Y.buy(g,i)){sfx('coin');save();shop(i)}},'teal',g.coins<v.cost))).join('');
  panel('香料铺','shell',list+(last>=0?'<p class="sw-echo">'+text.spice[last]+'</p>':'')+bar(a('后院菜地',u.garden,'blue'),a('回风铃街',dismiss)),dismiss)
 }
 function use(id){
  if(!S.active(g)||S.near(g)?.id!==id)return;
  stop();quiet=0;savePending=false;
  if(id==='light'){
   q.lamp=!q.lamp;welcomed=q.lamp&&S.ready(g);flash=welcomed?clock:-100;
   sfx(q.lamp?'horn':'tap');toast(q.lamp?(S.ready(g)?text.light.onWhale:text.light.onNormal):text.light.off,S.ready(g)?1250:2000)
  }
  if(id==='lantern'){
   const again=q.glow===g.day;
   q.glow=g.day;festival=clock;sfx('bell');
   toast(again?text.lantern[+S.ready(g)]:S.ready(g)?'三色花灯　·　西边灯塔可观鲸':'花灯已随潮漂向港口',again?3000:1800)
  }
  save();refresh();
  if(id==='rod')fishing(g,u,painter);
  if(id==='garden')u.garden();
  if(id==='spice')shop();
  if(id==='tides')u.forecast()
 }
 function aim(id){
  const p=region.spots.find(v=>v.id===id);
  if(p)path.aim(p.x,id)
 }
 function act(k){
  if(k==='coast-back'){back();return}
  if(k==='coast-guide'){guide();return}
  if(k==='use'){
   if(path.target!=null){stop();refresh();return}
   const v=S.near(g);
   if(v)use(v.id);else guide();
   return
  }
  aim(k.slice(6))
 }
 function guide(){u.chart(aim)}
 function point(x,y){
  const world=x+S.camera(q.x),o=region.spots.find(p=>Math.abs(world-p.x)<39&&y>p.y-23&&y<224);
  if(o)aim(o.id);else path.aim(world)
 }
 const label=o=>o?.id==='light'?(q.lamp?'熄灯':'点亮灯塔'):o?.name||'沿岸路线';
 function mount(){
  hud.innerHTML='<button class="sw-address '+(west?'sw-west':'')+'" data-cmd="coast-guide">'+icon(west?'lamp':'shell')+
    '<span><b>'+region.title+'</b><small></small></span><em>›</em></button>'+
   '<button class="sw-menu badge" data-cmd="drawer">'+icon('menu')+'菜单<span class="keys-only"> Q</span></button>'+
   '<button class="edge-link '+(west?'right':'left')+'" data-cmd="coast-back">'+(west?region.back+' ›':'‹ '+region.back)+'</button>'+
   region.spots.map(p=>'<button class="place sw-point" data-cmd="coast-'+p.id+'" style="top:'+p.y/3.6+'%">'+icon(p.icon)+'<span></span></button>').join('')+
   '<div class="dock compact-dock sw-dock"><span class="keys-only strand-keys">A D　走动　 Shift　跑</span>'+
   '<button class="hotkey" data-walk="-1" aria-label="向左走">'+icon('left')+'</button>'+
   '<button class="action gold" data-cmd="use"><span class="keys-only">E　</span><b></b></button>'+
   '<button class="hotkey" data-walk="1" aria-label="向右走">'+icon('right')+'</button></div>';
  u.sprites(hud);
  ui={address:hud.querySelector('.sw-address small'),main:hud.querySelector('.sw-dock b'),spots:[...hud.querySelectorAll('.sw-point')]};
  hot=''
 }
 function refresh(){
  if(!ui?.main.isConnected)mount();
  const near=S.near(g),cam=S.camera(q.x),tag=[near?.id,q.lamp,q.glassDay,q.glass,g.period,g.day,path.target!=null].join('/');
  if(tag!==hot){
   hot=tag;
   ui.address.textContent=weather()+'　海玻璃 '+S.count(g)+' / 3';
   ui.main.textContent=path.target!=null?'停下':label(near);
   ui.spots.forEach((el,i)=>{
    const o=region.spots[i];
    el.querySelector('span').textContent=label(o);
    el.classList.toggle('active',o===near)
   })
  }
  ui.spots.forEach((b,i)=>{
   const x=region.spots[i].x-cam,hidden=x<45||x>595;
   if(b.hidden!==hidden)b.hidden=hidden;
   if(!hidden&&b._x!==x){b._x=x;b.style.left=x/6.4+'%'}
  })
 }
 function tick(dt,axis,fast){
  clock+=dt;
  const result=path.tick(dt,axis,fast);
  if(!result)return;
  u.turn(result.dir,result.walk);
  if(result.back){u.back(region.gate);return}
  if(result.walk){savePending=true;quiet=0}
  if(result.picked){
   sfx('coin');
   toast(S.ready(g)?(q.lamp?'三片集齐　·　到灯塔下看鲸跃':'三片集齐　·　点亮西边灯塔看鲸跃'):'拾到海玻璃　·　今日 '+S.count(g)+' / 3',1550);
   save()
  }
  // 先点过灯再去东街集齐，也等玩家走回塔下才让鲸鱼跃出海面。
  if(west&&!welcomed&&q.x<=260&&q.lamp&&S.ready(g)){
   flash=clock;welcomed=true;sfx('horn');toast('潮声近了　·　鲸跃出海',1250)
  }
  if(!result.walk&&savePending&&(quiet+=dt)>=.28){savePending=false;save()}
  if(result.action){use(result.action);return}
  refresh()
 }
 function draw(t,walking,dir){
  painter.draw(g,view,u.steady()?0:t,walking,dir,path.target,clock-flash,clock-festival,u.steady());
  root.TideNeighborsArt.weather(c,view,root.TideNeighbors.weather(g),t,u.steady(),g.bonds.keeper.done)
 }
 return {point,draw,act,back,stop,refresh,tick}
}

function fishing(g,u,painter){
 const {panel,overlay,action:a,bar,save,dismiss,sfx}=u,D=root.TideDuel;
 const attempt=g.strand.rod?.turn??0;
 let bait=g.strand.rod?.bait??0,q=S.cast(g,u.relaxed(),attempt,bait);
 const live=S.available(g);
 const ask=live?'每天可留一尾':'练习 · '+(g.visits?'今天已收过鱼':'首次出海后可留鱼');
 const ending={early:'提早了 · 鱼漂还没沉',late:'鱼把饵吃完了',snap:'鱼线绷断了',loose:'松线太久，鱼跑了'};
 let idle=true,paused=false,end=false,pointer=null,key='',last='',phase='',cue=0,wins=0;
 const choices=D.baits.map((b,j)=>'<button class="rd-bait" data-bait="'+j+'">'+u.icon('fish'+b.target)+
   '<span><strong><i class="keys-only">'+(j+1)+' </i>'+b.name+'</strong><small>'+['银鳞鱼','晚霞鲷','鱿、金灯'][j]+' · 稀有 '+(b.odds[2]+b.odds[3])+'%</small></span></button>').join('');
 panel('礁岸垂钓　·　'+ask,'fish0',
  '<div class="sw-angler"><div class="rd-sea"><canvas width="492" height="112"></canvas>'+
  '<span class="rd-steps" aria-hidden="true"></span><span class="rd-kind"></span><span class="rd-call"></span></div>'+
  '<div class="rd-zone"><div class="rd-baits" role="group" aria-label="选择鱼饵">'+choices+'</div>'+
  '<div class="rd-duel"><div class="sw-line" role="meter" aria-label="鱼线张力" aria-valuemin="0" aria-valuemax="100"><span></span><i></i></div>'+
  '<div class="sw-read"><b role="status"></b><small></small></div><div class="sw-length"><i></i></div></div></div>'+
  '<div class="sw-notice"></div>'+
  '<div class="sw-control"><button class="action gold sw-hit">抛竿</button><button class="action teal sw-pause">暂停</button>'+
  '<button class="action blue sw-quit">收竿离开</button></div></div>',dismiss,true);
 const el=overlay.querySelector('.sw-angler'),find=s=>el.querySelector(s),canvas=find('canvas'),ctx=canvas.getContext('2d');
 const hit=find('.sw-hit'),pause=find('.sw-pause'),baits=find('.rd-baits'),duel=find('.rd-duel');
 const line=find('.sw-line'),hand=find('.sw-line i'),barrel=find('.sw-length i'),status=find('.sw-read b'),left=find('.sw-read small'),notice=find('.sw-notice');
 const steps=find('.rd-steps'),kind=find('.rd-kind'),call=find('.rd-call'),baitBtns=[...el.querySelectorAll('[data-bait]')];
 find('.sw-quit').onclick=dismiss;ctx.imageSmoothingEnabled=false;
 function select(n,sound=true){
  if(!idle||paused||!D.validBait(n))return;
  bait=n;q=S.cast(g,u.relaxed(),attempt,n);
  baitBtns.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
  if(sound)sfx('tap');
  refresh()
 }
 baitBtns.forEach((b,i)=>b.onclick=()=>select(i));
 function finish(){
  if(end)return;
  end=true;
  const won=q.stage==='land',paid=won&&S.land(g,q),fish=root.Port.fish[q.id];
  if(paid){root.Port.log(g,'礁岸垂钓 · '+fish+' × 1');save()}
  const quip=text.rod[paid?'landPaid':won?'landPractice':q.stage].replace('{fish}',fish);
  sfx(won?(q.id>=2?'rare':'net'):'miss');
  const badge=D.pattern(q.id).name+'型 · '+D.baits[q.bait].name;
  const advice={early:'等浮漂沉下、出现「咬钩」再按。',late:'浮漂沉下时就提竿，越早提竿拉近得越多。',snap:'冲刺和下潜时松手。指针回绿区后，再点按收线。',loose:'鱼往岸边甩尾时按住。线松到最左端前别松手。'};
  const result=won?(paid?fish+' × 1 已放入鱼篓。今天再钓会放生。':'鱼已放生。练习不改变鱼篓和时间。'):advice[q.stage];
  panel(won?fish+' · 钓上来了':ending[q.stage],won?'fish'+q.id:'net',
    (q.answered||won?'<div class="rd-report"><b>'+(won?'★'.repeat(D.grade(q))+'　':'')+fish+' · '+badge+'</b><span>'+
     (q.sharpHit?'精准提竿':'普通提竿')+'　反制 '+q.defended+' / '+q.answered+'　连中 '+q.best+'</span></div>':'')+
    '<p>'+result+'</p><p class="sw-echo">'+quip+'</p>'+bar(a(paid?'再练一竿':'再来一竿',()=>fishing(g,u,painter),'teal'),a('回栈桥',dismiss)),dismiss)
 }
 function refresh(){
  const stage=paused?'pause':idle?'wait':q.stage;
  const v=Math.round(q.tension),p=Math.round(q.haul*100);
  const good=q.stage==='bite'&&q.age-q.strike<=q.sharp;
  const windowPct=stage==='bite'?Math.round((q.age-q.strike)/q.hook*100):0;
  const barStep=stage==='reel'?Math.round(D.signal(q)*50):0;
  const guide=stage==='reel'?D.reelHint(q):0;
  const sign=[stage,guide,v,p,q.beat,q.part,q.held,q.flash>0,q.miss>0,q.defended,u.touch(),bait,good,windowPct,barStep].join('/');
  if(sign===last)return;
  last=sign;
  const reel=stage==='reel',bite=stage==='bite',warn=v<29||v>78,form=D.pattern(q.id);
  const dir=D.direction(q),move=dir>0?'按住':'松手',fish=root.Port.fish[q.id];
  if(phase!==stage){
   if(bite&&phase!=='pause')sfx('bell');phase=stage;
   el.dataset.phase=stage;
   baits.hidden=!idle;duel.hidden=idle;
   hit.textContent=({pause:'继续',wait:'抛竿',float:'提竿',bite:'提竿！',reel:'按住收线'})[stage];
   pause.disabled=idle&&!g.visits;pause.textContent=idle&&g.visits?'退潮赶海':paused?'继续垂钓':'暂停';
   if(!idle&&baits.contains(document.activeElement))hit.focus({preventScroll:true})
  }
  if(q.pulse>cue){cue=q.pulse;sfx('tap')}
  if(q.defended>wins){wins=q.defended;sfx('stamp')}
  const attack=q.beat==='attack',tell=q.beat==='tell',correct=dir>0?q.held:!q.held;
  const urgent=v<20||v>84;
  const sequence=reel?D.steps(q):'';
  call.style.setProperty('--beat',barStep/50);
  if(steps.textContent!==sequence)steps.textContent=sequence;
  const hint=guide>0?'按住收线':'松手放线';
  if(reel&&hit.textContent!==hint)hit.textContent=hint
  if(bite)line.style.setProperty('--gold',100*q.sharp/q.hook+'%');
  line.setAttribute('aria-label',bite?'提竿时机':'鱼线张力');
  kind.textContent=reel||bite?(q.id>=2?'稀有　':'')+fish+' · '+form.name+'型':D.baits[bait].name;
  const warning=urgent?(guide>0?'快收线':'快放线'):'';
  const forecast=dir===guide?'准备'+move:'蓄力中';
  call.textContent=bite?(good?'精准提竿！':'快提竿！'):reel?(warning||(attack?move+'！':tell?forecast:q.miss>0?'漏接 · 稳住':q.flash>0?(q.defended?'反制 × '+q.chain:'精准提竿！'):q.beat==='recover'&&guide>0?'收线机会':'')):'';
  el.dataset.cue=reel&&urgent?'force':attack?(correct?'win':'force'):tell?'tell':q.miss>0?'miss':q.flash>0?'win':'';
  el.classList.toggle('rd-held',reel&&q.held);
  const action=urgent?warning+' · '+(guide>0?'按住':'松手'):attack?move+(correct?' · 时机正确':' · 化解拉扯'):
   tell?'蓄力中 · '+hint:warn?(v<29?'线松了 · 按住':'太紧了 · 松手'):
   q.beat==='recover'?'回气中 · '+hint:'保持在绿区';
  status.textContent=reel?action:({pause:'暂停中',wait:'',float:text.rod.float,bite:'咬钩了！现在提竿'})[stage];
  left.textContent=reel?'反制 '+q.defended+'　已拉近 '+p+'%':ask;
  el.classList.toggle('danger',reel&&warn);
  const indicator=bite?windowPct:v;
  hand.style.left=indicator+'%';line.setAttribute('aria-valuenow',indicator);barrel.style.width=p+'%';
  const tip=idle?'免费选饵　·　'+D.baits[bait].odds.map((z,i)=>['银鳞','晚霞','月光鱿','金灯'][i]+z+'%').join('　'):
   paused?'已暂停，鱼和张力都已停住。':(u.touch()?'下方按钮':'空格或按钮')+(reel?'　·　按住收线，松开放线。冲刺松手，回游按住。':'　·　等浮漂下沉再按，金色窗口内提竿有加成。');
  if(notice.textContent!==tip)notice.textContent=tip
 }
 function down(){
  if(end)return;
  if(paused){toggle();return}
  if(idle){
   if(!S.recordCast(g,q))return;
   idle=false;save();sfx('cast')
  }else{const stage=q.stage;S.take(q,true);if(stage==='bite')sfx(q.sharpHit?'good':'tap')}
  if(ending[q.stage])finish();else refresh()
 }
 function up(){S.take(q,false);pointer=null;key=''}
 function toggle(){if(!idle){up();paused=!paused;refresh()}}
 pause.onclick=()=>idle&&g.visits?u.pastime('shore',()=>fishing(g,u,painter)):toggle();
 hit.addEventListener('pointerdown',e=>{
  if(e.button!==0||key||pointer!==null)return;
  e.preventDefault();pointer=e.pointerId;hit.setPointerCapture(pointer);down()
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture'])hit.addEventListener(k,e=>{if(e.pointerId===pointer)up()});
 hit.onclick=e=>{if(!e.detail){down();up()}};
 const trigger=['Space','KeyE','Enter'];
 u.player({
  keydown(e){
   if(e.code==='KeyP'){if(!e.repeat)toggle();return true}
   if(idle&&/^Digit[1-3]$/.test(e.code)){if(!e.repeat)select(+e.code.at(-1)-1);return true}
   if(!trigger.includes(e.code)||e.code==='Enter'&&e.target?.matches('button:not(.sw-hit)'))return false;
   if(!e.repeat&&!key&&pointer===null){key=e.code;down()}
   return true
  },
  keyup(e){if(e.code===key)up()},
  pause(){if(!paused&&!idle)toggle();else up()},
  tick(dt){
   if(end||!el.isConnected||paused)return;
   if(!idle)S.play(q,dt);
   if(q.stage==='land'||ending[q.stage]){finish();return}
   refresh();painter.fishing(ctx,g,q,idle,u.steady())
  }
 });
 select(bait,false);u.sprites(el);painter.fishing(ctx,g,q,idle,u.steady())
}
// 图上会标明现在的区域与准确位置。跨区导航始终经过真实的路牌和收集物。
function chart(g,centre,{action:a,bar,panel,overlay,dismiss,visit,aim,play}){
 const zone=S.active(g)?g.strand.side:centre,plan=S.route(g,centre,zone);
 const region=S.area(zone),here=S.ports[plan.index].name;
 const links=S.ports.map(o=>a(o.name,()=>{dismiss();visit(o.id)},o.id===zone?'gold':'teal')).join('');
 const local=region&&aim?bar(...region.spots.map(p=>a(p.name,()=>{dismiss();aim(p.id)},'blue'))):'';
 const todo=S.shells(g).length;
 const left=!region?'海玻璃在灯塔岬和风铃街。':todo?'这里还有 '+todo+' 片。':'这里拾齐了，去'+(zone==='west'?'风铃街':'灯塔岬')+'看看。';
 panel(here+' · 沿岸散步','anchor','<div class="sw-guide"><canvas width="512" height="104" aria-label="从西到东依次为灯塔岬、港湾码头、潮汐夜市、风铃街。现在位于'+here+'。"></canvas>'+
  '<div class="sw-chart">'+links+'</div><p>点地名就能沿路走过去。按方向键或点「停下」可中断。</p>'+
  '<div class="sw-note">海玻璃　'+S.count(g)+' / 3　　'+(S.ready(g)?(g.strand.lamp?'西边塔灯亮着，东边可放三色花灯。':'西边点亮灯塔看鲸跃，东边可放三色花灯。'):left+'走过即可拾取。')+'</div>'+
  local+bar(g.visits?a('退潮赶海',()=>play('shore'),'teal'):'',g.served?a('夜市传菜',()=>play('relay'),'teal'):'',a('继续走',dismiss,'blue'))+'</div>',dismiss,true);
 A.chart(overlay.querySelector('.sw-guide canvas'),plan,g)
}
root.TideStrandUI={create,chart}
})(globalThis);
