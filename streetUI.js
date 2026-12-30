/* 今日一幕、最近三十次回想、周年宴和两种纪念封面。看旧事不走结算。 */
((root)=>{
'use strict';
function open(g,ops){
 const {panel,player,save,sfx,kitchen,night,rest,tell,steady,back,visit,action:a,actLine:bar,hint}=ops;
 const S=TideStreet,A=TideStreetArt,now=S.schedule(g);
 if(!now){back();return}
 const when=q=>'第 '+q.day+' 天　·　'+q.site;
 const ready=()=>S.offer(g);
 function show(title,body,leave,keys={},draw){
  panel(title,'lamp','<div class="rv-panel st-panel">'+body+'</div>',leave,true);
  const c=document.querySelector('.st-panel canvas')?.getContext('2d');
  let time=.4,last=-1;
  const tick=dt=>{
   if(!draw||!c||!c.canvas.isConnected||steady&&last>=0)return;
   time+=dt;if(last>0&&time-last<.075)return;last=time;draw(c,time)
  };
  tick(0);player({tick,pause(){},keydown(e){
   if(!Object.hasOwn(keys,e.code)||e.metaKey||e.altKey||e.ctrlKey)return false;
   if(!e.repeat)keys[e.code]();return true
  }})
 }
 const banner=(q,info,caption=when(q))=>'<div class="st-screen"><figure><canvas width="306" height="132" aria-label="'+q.title+'"></canvas><figcaption>'+caption+'</figcaption></figure><div class="st-lines">'+info+'</div></div>';
 const shelf=()=>a('小事簿 '+S.seen(g)+' / 12',album,'blue');
 function today(){
  const q=ready();
  if(!q){back();return}
  if(q.done){receipt(q.done,back,true);return}
  const keys={KeyL:album};
  const actions=q.ready?q.options.map(o=>{
   const launch=()=>start(q,o);
   keys['Digit'+(o.pick+1)]=launch;
   return a('<b>'+o.label+'</b><small>'+o.note+'</small>',launch,'st-choice '+(o.pick?'teal':'gold'))
  }).join(''):a('<b>等到入夜</b><small>只到今天夜里，阿涛照常交鱼</small>',()=>night(today),'gold st-choice');
  const note=q.id===9?'船长自备鱼和姜，试做不耗库存。':q.id===1?'食盒已备齐，不动仓库。可随时返航再试。':q.id===10?'教做煎鱼用试做食材，不耗库存。':q.id===11?'每 30 天一次，今日到场 '+S.cast.filter(i=>TideBonds.met(g,i)).length+' 位。':'每天一则，可以晚些再来。';
  const text=q.id===11?'周年宴席位　'+S.cast.filter(i=>TideBonds.met(g,i)).map(i=>TideBonds.people[i].name).join('、')+'。':q.id===9?q.text.split('，吃完')[0]+'。':q.text;
  const info='<h3>'+q.title+'</h3><p>'+text+'</p>';
  show('港口小事　·　今天',banner(q,info)+'<div class="st-choices">'+actions+'</div><div class="st-end"><span>'+note+'</span>'+shelf()+a('晚点来',back,'blue')+'</div>',back,keys,(c,t)=>A.scene(c,g,q,null,t))
 }
 function finish(q,o){
  const row=S.complete(g,q.id,o.pick,q.day,o.job);
  if(!row){today();tell('日期或选择已经更新，请看今天的记录。');return}
  save(q.title+' · '+o.label+'，'+o.note,o.cash?'coin':'good');
  if(q.id===11){party(row,0,()=>receipt(row,back,true));return}
  if(q.id===8){poster(row,()=>receipt(row,back,true));return}
  receipt(row,back,true)
 }
 function start(q,o){
  if(!S.available(g,q.id,q.day)){today();return}
  if(o.job==='dive'){
   TideRecoveryUI.open(g,'supper',ops,result=>{
    today();if(result!=='已送达')tell((result==='氧气用完'?'氧气用完':'先回码头')+'，食盒已留好。今晚可以再试。')
   });return
  }
  if(o.job==='rice'||o.job==='fry'){
   const rice=o.job==='rice',guest=rice?
    {id:'father',name:'老船长',plate:'姜汁鱼饭',request:'清淡些，姜香就够。',fav:'light'}:
    {id:'crew',name:'伙计阿涛',plate:'葱香煎鱼',request:'教我煎一盘清淡的。',fav:'light'};
   kitchen(rice?4:0,0,guest,today,()=>{if(g.period!=='night')night(()=>finish(q,o));else finish(q,o)});return
  }
  finish(q,o)
 }
 function receipt(row,leave,live=false){
  const q={...S.days[row.id],day:row.day},o=q.options[row.pick],list=[];
  const again=()=>receipt(row,leave,live);
  let sub='',body=q.text;
  if(q.id===1&&row.pick===1){
   sub='售后　★☆☆☆☆　墨汁面 × 2<br>下单　深夜　／　预计送达　天亮<br>海龟时速　'+(row.fast?'1':'0.5')+' 节　／　汤温　海水温度';
   body=''
  }
  if(q.id===9){body=q.text.split('“')[1].split('”')[0];sub='老船长留下的字条'}
  if(q.id===11){
   body='桌边来了 '+S.guests(row.mask).length+' 位街坊。'+(TideRevival.started(g)?'礼物已放进后院工作台。':'零件已收好，开垦后院后可用。');
   list.push(a('再听祝词',()=>party(row,0,again),'teal'))
  }
  if(q.id===8)list.push(a('看封面',()=>poster(row,again),'teal'));
  if(live){
   const run=(name,k)=>list.push(a(name,()=>visit(k,again),'teal'));
   if(o.sign)run('接游客','visitors');
   else if(o.hot||o.tip)run('开双灶','rush');
   else if(o.puffer)run('去深潜','deep');
   else if(o.cash)run('查账本','cash');
   else if(q.id===6)run('去后院','garden');
   else if(o.parts&&TideRevival.started(g))run('看零件','workshop');
   else if(o.praise&&TideRevival.started(g))run('看声望','plan');
   else if(o.love||o.group)run('看好感','friends');
   list.push(a('过夜',()=>rest(today,again),'blue'),shelf())
  }
  const info='<h3>'+q.title+'</h3>'+(sub?'<div class="st-sub">'+sub+'</div>':'')+(body?'<p>'+body+'</p>':'');
  const reward='<div class="st-reward"><b>'+o.label+'</b><span>'+o.note+'</span></div>';
  show((live?'今日已记下':'小事回想')+'　·　第 '+row.day+' 天',banner(q,info)+reward+bar(...list,a(live?'返回':'回小事簿',leave,'blue')),leave,live?{KeyL:album}:{},(c,t)=>A.scene(c,g,q,row,t))
 }
 function party(row,i,leave){
  const members=S.party(g,row),v=members[i];
  if(!v){leave();return}
  const q={...S.days[11],day:row.day},next=()=>{sfx('tap');party(row,i+1,leave)},prev=()=>party(row,i-1,leave);
  const info='<h3>'+v.name+'</h3><p>'+v.words+'</p>';
  const label=i===members.length-1?'看纪念礼':'下一位';
  show('周年宴　·　'+(i+1)+' / '+members.length,banner(q,info,'周年宴　·　第 '+row.day+' 天')+
   bar(a('回到席间',leave,'blue'),a('上一位',prev,'blue',i===0),a(label,next)),leave,
   {ArrowRight:next,ArrowLeft:()=>i&&prev(),Space:next},(c,t)=>A.scene(c,g,q,row,t,v.id))
 }
 function poster(row,leave){
  const saveCover=()=>{
   const canvas=document.querySelector('.st-poster canvas');
   try{canvas.toBlob(blob=>{
    if(!blob){tell('封面未生成，可以重试。');return}
    const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;
    link.download='潮汐夜市-海港风味志-'+(row.pick?'掌勺':'阿葱')+'-第'+row.day+'天.png';
    link.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
   },'image/png')}catch{tell('暂时保存不了，可以截图留念。')}
  };
  show('海港风味志　·　封面','<div class="st-poster"><canvas width="1080" height="1350" aria-label="第 '+row.day+' 天的杂志封面"></canvas><div><h3>'+(row.pick?'厨艺特辑':'阿葱特辑')+'</h3><p>第 '+row.day+' 天　·　'+S.days[8].options[row.pick].label+'</p>'+
   hint('1080 × 1350　PNG<br>小事簿里可找回两版封面。')+bar(a('保存封面',saveCover),a('返回',leave,'blue'))+'</div></div>',leave);
  A.cover(document.querySelector('.st-poster canvas').getContext('2d'),row)
 }
 function album(page=0){
  const s=g.street,n=s.history.length,pages=Math.max(1,Math.ceil(n/6));
  const again=()=>album(page),prev=()=>{if(page>0)album(page-1)},next=()=>{if(page+1<pages)album(page+1)};
  const slots=s.history.slice(page*6,page*6+6).map(row=>{
   const q=S.days[row.id],o=q.options[row.pick];
   return a('<small>第 '+row.day+' 天　·　'+q.site+'</small><b>'+q.title+'</b><span>'+o.label+'</span>',()=>receipt(row,again),'blue st-entry')
  }).join('');
  const covers=s.covers.map((day,pick)=>day?a(pick?'掌勺封面':'阿葱封面',()=>poster({day,pick},again),'teal'):'').join('');
  show('小事簿　·　'+S.seen(g)+' / 12','<div class="st-record"><span>已记下 '+S.all(g)+' 则　·　保留最近 30 则</span>'+covers+a('事件图鉴',catalog,'teal')+'</div>'+
   (n?'<div class="st-history">'+slots+'</div>':hint('第一幕还没落笔。每天一则，今天选好就能在这里回看。'))+
   bar(a('今天',today),a('上一页',prev,'blue',!page),a((page+1)+' / '+pages+'　下一页',next,'blue',page+1>=pages)),today,{ArrowLeft:prev,ArrowRight:next})
 }
 function catalog(){
  const rows=S.days.map(q=>{
   const n=q.options.filter(o=>S.count(g,q.id,o.pick)).length;
   return a('<b>'+q.title+'</b><small>'+(n?'已选 '+n+' / '+q.options.length:q.site)+'</small>',()=>entry(q),n?'teal':'blue')
  }).join('');
  show('港口小事　·　事件图鉴','<div class="st-grid">'+rows+'</div>'+bar(a('回小事簿',()=>album(),'blue'),a('今天',today)),()=>album())
 }
 function entry(q){
  const req=['在老屋二楼领养阿葱','见过海王和邮差，等到夜晚','在船工家事里帮他们说句话','遇到老摊主','开垦后院、见过老罗，昨晚有雨','收到海龟送来的信','开垦后院','救过精英刺豚','在老屋二楼领养阿葱','海雾的夜晚','在船坞招募阿涛','每到第 30、60、90… 天'][q.id];
  const history=q.options.map(o=>{
   const n=S.count(g,q.id,o.pick);
   return '<div class="st-reward"><b>'+o.label+'</b><span>'+(n?o.note+'　× '+n:'还没选过')+'</span></div>'
  }).join('');
  const info='<h3>'+q.title+'</h3><p>'+req+'</p>'+hint(q.id===11?'当天必定出现。':'满足条件后轮换出现，每天一则。');
  show('事件图鉴　·　'+q.site,banner(q,info,q.site)+history+bar(a('返回图鉴',catalog,'blue'),a('今天',today)),catalog,{},(c,t)=>A.scene(c,g,q,null,t))
 }
 if(ops.album)album();else today()
}
root.TideStreetUI={open}
})(globalThis);
