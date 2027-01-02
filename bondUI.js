/* 人物图鉴。只有明确选择问候、赠送、推进或打捞才写入人物档案。 */
((root)=>{
'use strict';
function open(g,ops,start='people'){
 const {action:a,actLine:bar,icon,hint,panel,back,player,save,sfx,say,tell,visit,rest,night,steady}=ops;
 const hours=TideDockHours,F=TideBonds,A=TideBondArt,N=TideNeighbors,B=TideFishBook;
 const face=(i,cls='')=>'<canvas class="bf-face '+cls+'" width="62" height="54" data-face="'+i+'" aria-hidden="true"></canvas>';
 const item=(k,stage=3)=>'<canvas width="64" height="64" class="bf-relic" data-relic="'+k+'" data-phase="'+stage+'" aria-hidden="true"></canvas>';
 const badge=i=>i===7?'案情':i===11?'回忆':'好感';
 const level=i=>badge(i)+' '+F.level(g,i)+' 级';
 const b=g.bonds,visitCount=()=>F.count(g)+' / 12',storyCount=()=>F.done(g)+' / 5';
 const bars=(i)=>'<span class="bf-hearts" aria-label="'+level(i)+'">'+Array.from({length:5},(_,j)=>'<i class="'+(j<F.level(g,i)?'on':'')+'"></i>').join('')+'</span>';
 const nick=i=>N.neighbors[i]?.[0]||'奶奶';
 const title=k=>'《'+F.scripts[k].title+'》';
 const row=(portrait,title,desc,button='')=>'<div class="rv-row">'+portrait+'<div><b>'+title+'</b><small>'+desc+'</small></div>'+button+'</div>';
 function show(name,ic,body,leave,tab=-1){
  const top=tab<0?'':'<div class="bf-tabs">'+[['相识　'+visitCount(),people],['支线　'+storyCount(),stories],['街坊纪念墙',wall]].map(([n,go],j)=>a(n,go,j===tab?'picked':'blue')).join('')+'</div>';
  panel(name,ic,'<div class="rv-panel bf-panel">'+top+body+'</div>',leave,true);
  const faces=Array.from(document.querySelectorAll('.bf-panel [data-face]'),el=>[el.getContext('2d'),Number(el.dataset.face)]);
  const items=Array.from(document.querySelectorAll('.bf-panel [data-relic]'),el=>[el.getContext('2d'),el.dataset.relic,Number(el.dataset.phase)]);
  let t=0,last=-1;
  const tick=dt=>{
   t+=dt;if(last>=0&&(steady||t-last<.143))return;
   last=t;
   for(const [c,i] of faces)A.portrait(c,i,t+i*.26);
   for(const [c,k,n] of items){c.clearRect(0,0,64,64);A.relic(c,k,32,32,t,1.84,n)}
  };
  tick(0);player({pause(){},tick,keydown(e){
   if(tab<0||e.repeat)return false;
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    [people,stories,wall][(tab+(e.code==='ArrowRight'?1:2))%3]();return true
   }
   return false
  }})
 }
 function itinerary(skip=-1,leave=people){
  const list=hours.visits(g).filter(i=>i!==skip);
  return list.length?[a(skip<0?'待问候 '+list.length:'去问候下位',()=>person(list[0],leave),'teal')]:[]
 }
 function progress(q){
  return q.gap?'距 '+(q.lv+1)+' 级还差 '+q.gap+' 点':q.secret?'已解锁小秘密':'好感已满，完成支线解锁小秘密'
 }
 function result(q){
  return (q.levelUp?'升到 '+q.lv+' 级':'好感 '+q.lv+' 级')+' · '+
    (q.unlocked?'交往达标，下一步「'+q.goal.label+'」':progress(q))
 }
 function people(){
  const ready=F.available(g);
  const cards=F.people.map(({i,line,code})=>{
   const seen=F.known(g,i),lit=ready.includes(line);
   return a(face(seen?i:-1)+'<span><b>'+(seen?nick(i):code+'　?')+(lit?' !':'')+'</b>'+bars(i)+'</span>',()=>person(i,people),'bf-card '+(lit?'gold':seen?'blue':'bf-unknown'))
  }).join('');
  show('街坊图鉴　·　第 '+g.day+' 天','book','<div class="bf-grid">'+cards+'</div>'+
    bar(a('返回',back,'blue'),...itinerary(),a('今天见谁',()=>ops.hours(people),'teal'),a(ready.length?'可推进 '+ready.length+' 条支线':'看支线条件',stories)),back,0)
 }
 function person(i,leave=people){
  const p=F.people[i],k=p.line,v=b.people[i],again=()=>person(i,leave),opts=F.gifts(g,i),q=k&&F.goal(g,k);
  if(!F.met(g,i)){
   const old=F.known(g,i);
   const go=i===10?'loft':i===5?'ship':i===0?'chef':'story';
   show(p.code+(old?' · '+p.name:'　·　还未见面'),'book',row(face(old?i:-1),old?'潮汐记忆 · '+p.role:'相识线索',old?p.summary+'　·　本轮相识　'+p.hint:p.hint)+bar(a('返回',leave,'blue'),a(({loft:'去老屋',ship:'去船坞',chef:'去隔壁',story:'看旅程'})[go],()=>visit(go,again))),leave);return
  }
  const relation=F.relation(g,i),known=relation?relation.secret:F.level(g,i)===5&&(!k||b[k].done);
  let desc=p.summary;
  if(i===4&&!b.keeper.done||i===7&&!g.heart||i===8&&!g.heart||i===10&&!b.cat.done)desc=desc.split(/，|、/)[0]+'。';
  if(i===9)desc=desc.replace('三年','十年');
  if(i===7&&!g.heart)desc='清运合同由他经手。';
  if(i===2&&!g.family)desc=desc.split('，')[0]+'。';
  const detail='<div class="bf-top">'+face(i,'bf-big')+'<section><h3>'+p.name+'　·　'+level(i)+'</h3><small>'+p.role+'</small><p>'+desc+'</p></section></div>';
  const note=known?hint('小秘密　'+p.note):hint(relation?progress(relation)+'　·　每天问候 +1，赠礼 +2，各一次。':i===7?'案情随案件推进，不能送礼。':'随着主线推进，老屋里的回忆会陆续打开。');
  const hoursToday=hours.info(g,i);
  const gifts=hoursToday&&!hoursToday.now?row(icon('anchor'),hoursToday.hint,hoursToday.future,a('今天见谁',()=>ops.hours(again),'teal')):opts.length?bar(a(v.seen===g.day?'今日已问候':'问候',()=>greet(i,again),'teal',v.seen===g.day),
   a(v.gave===g.day?'今日已送礼':'选礼物',()=>offer(i,again),'teal',v.gave===g.day)):'';
  const secret=q?row(item(k),title(k),q.label+'　·　'+q.detail,a(q.type==='done'?'回顾支线':'看支线',()=>quest(k,again))):'';
  show(p.code+'　·　'+nick(i),'book',detail+note+secret+gifts+bar(a('返回',leave,'blue'),a('上一位',()=>person((i+11)%12,leave),'blue'),...itinerary(i,leave),a('下一位',()=>person((i+1)%12,leave),'blue')),leave)
 }
 function greet(i,again){
  const q=F.greeting(g,i),day=g.day,next=F.preview(g,i,'greet');
  const resume=()=>{again();if(next&&(next.unlocked||next.levelUp))tell(result(next))};
  if(q){
   ops.choice({who:q.who,text:q.text,aria:q.who+'的问候',back:again,
    options:q.options.map(({label},index)=>({label,run:()=>{
     const response=hours.access(g,i,day,()=>F.answer(g,i,day,index));
     if(!response){again();return}
     save('今天向'+nick(i)+'打了招呼','tap');
     ops.voice(response,resume)
    }}))});
   return
  }
  const choices=N.sayings(g,i),line=choices.length?N.voice(g,i,choices[b.people[i].visits%choices.length]):null;
  if(!hours.access(g,i,day,()=>F.greet(g,i))){again();return}
  save('今天向'+nick(i)+'打了招呼','tap');
  if(!line){resume();return}
  ops.voice(line,resume)
 }
 function offer(i,leave){
  const opts=F.gifts(g,i);
  const rows=opts.map((x,j)=>x.count>1?
   row(icon('net'),'从鲜箱选一尾','符合条件的有 '+x.count+' 尾，确认后才送出',a('逐尾选择',()=>fresh(i,leave),'teal',!x.enabled)):
   row(icon(x.item?'net':x.price?'coin':'bag'),x.name,x.note,a('选择',()=>confirmGift(i,j,x,leave),'teal',!x.enabled))).join('');
  show('送给'+nick(i),'bag',rows+hint('这位街坊喜欢　'+F.people[i].gifts)+hint('一份礼物可加两点好感。邻摊备礼直接付钱，选自己的食材会取走对应的一份。')+
   (opts[1]&&g.revival.prep.length?hint('已替招牌菜留下的鱼和香料不会送出。'):'')+
   bar(a('先不送',leave,'blue'),...(opts[1]&&g.revival.prep.length?[a('看备菜',()=>visit('prep',()=>offer(i,leave)),'blue')]:[]),...(opts[1]?[a(opts[1].crop!==undefined?'去菜地':'看鲜箱',()=>visit(opts[1].crop!==undefined?'garden':'box',()=>offer(i,leave)),'teal')]:[])),leave)
 }
 function fresh(i,leave,n=0){
  const options=F.presents(g,i),pages=Math.ceil(options.length/3),back=()=>offer(i,leave);
  if(n<0||n>=pages){back();return}
  const rows=options.slice(n*3,n*3+3).map(f=>{
   const x=F.gifts(g,i,f)[1];
   return row(icon('net'),x.name,x.note,a('选这尾',()=>confirmGift(i,1,x,leave,()=>fresh(i,leave,n)),'teal',!x.enabled))
  }).join('');
  show('送给'+nick(i)+'　·　鲜箱 '+(n+1)+' / '+pages,'net',rows+hint('只列可送的鱼，按基础售价由低到高排列。')+
    bar(a('返回',back,'blue'),a('上一页',()=>fresh(i,leave,n-1),'teal',n===0),a('下一页',()=>fresh(i,leave,n+1),'teal',n===pages-1)),back)
 }
 function confirmGift(i,j,x,leave,back=()=>offer(i,leave)){
  const day=g.day,next=F.preview(g,i,'gift');
  if(!next){leave();return}
  show('确认赠礼','bag','<div class="bf-top">'+face(i,'bf-big')+'<section><h3>'+nick(i)+'　·　'+x.name+'</h3><p>'+x.note+'</p><small>'+(x.item?'从鲜箱取走这尾鱼，不获得售鱼款。':'今天只送这一份。')+'</small></section></div>'+
   hint('赠礼 +2　·　'+result(next))+bar(a('换一份',back,'blue'),a('送给'+nick(i),()=>{
    if(!hours.access(g,i,day,()=>F.give(g,i,j,x.item))){back();tell('这份礼物已不可用');return}
    save('送给'+nick(i)+'一份'+x.name,'good');leave();tell(next.unlocked||next.levelUp?result(next):nick(i)+'收下了'+x.name+'　·　'+level(i))
   })),back)
 }
 function stories(){
  const ready=F.available(g);
  const cards=F.keys.map(k=>{
   const j=F.jobs[k],q=F.goal(g,k),v=b[k],n=F.known(g,j.id)||v.done,hot=ready.includes(k);
   return a(face(n?j.id:-1)+'<span><b>'+(n?j.name:F.people[j.id].code)+'　'+v.step+' / 3</b><small>'+(n?q.label:F.people[j.id].hint)+'</small></span>',()=>quest(k,stories),'bf-story '+(hot?'gold':v.done?'teal':'blue'))
  });
  cards.push(a(icon('lamp')+'<span><b>信物与回放</b><small>纪念墙　'+F.tokens(g).length+' / 5</small></span>',wall,'bf-story blue'));
  show('人物支线　·　'+(N.weather(g)||'晴')+'　'+B.light(g),'book','<div class="bf-stories">'+cards.join('')+'</div>'+
   bar(a('返回',back,'blue'),a('复兴计划',()=>visit('plan',stories),'teal'),a('街坊手记',()=>visit('chat',stories),'blue')),back,1)
 }
 function quest(k,leave=stories){
  const j=F.jobs[k],v=b[k],q=F.goal(g,k),script=F.scripts[k],again=()=>quest(k,leave),met=F.met(g,j.id)||v.done;
  const desc=F.briefing(g,k);
  const top=row(face(met?j.id:-1),met?j.name+'　'+title(k):F.people[j.id].code+'　·　等待相识',desc);
  const list=script.acts.map((act,i)=>a('<b>第 '+(i+1)+' 幕　'+(v.step>i?'回看':v.step===i?'当前':'待开启')+'</b><small>'+(i<=v.step&&met?act.name:'…')+'</small>',()=>play(k,i,again,false),v.step>i?'teal':v.step===i?'blue':'',i>=v.step)).join('');
  const line=q.type==='done'?row(item(k),j.reward,j.benefit):'<div class="bf-next">'+item(k)+'<div><b>'+q.label+'</b><small>'+q.detail+'</small></div></div>';
  const next=v.done?prizeAction(k,again):a(q.type==='story'?'看旅程':q.type==='home'?'去老屋':q.label,()=>resolve(k,again));
  show('人物支线　·　'+v.step+' / 3','lamp',top+'<div class="bf-acts">'+list+'</div>'+line+
   bar(a('返回',leave,'blue'),a(met?nick(j.id)+'档案':'相识条件',()=>person(j.id,again),'teal'),next),leave)
 }
 function play(k,i,again,commit){
  say(F.scripts[k].acts[i],'羁绊-'+k+'-'+i,()=>{
   if(!commit){again();return}
   if(!F.advance(g,k,i)){again();tell('当前进度已变更');return}
   const j=F.jobs[k];
   save(j.name+' · '+(b[k].done?'收到'+j.reward:'完成第 '+(i+1)+' 幕'),b[k].done?'bell':'good');
   if(b[k].done)reward(k,again);else again()
  })
 }
 function reward(k,again){
  const j=F.jobs[k];
  show('收下信物　·　'+j.name,'lamp','<div class="bf-prize">'+item(k)+'<section><h3>'+j.reward+'</h3><p>'+j.benefit+'</p></section></div>'+
   hint('人物图鉴已更新　·　'+j.note)+bar(a('回支线',again,'blue'),a('纪念墙',wall,'teal'),prizeAction(k,again)),again)
 }
 function prizeAction(k,again){
  if(k==='king'||k==='cat')return a('看鱼点',()=>fishSpots(again));
  if(k==='turtle')return a('限定食谱',()=>recipes(again));
  return a(k==='keeper'?'去做安神汤':'复兴计划',()=>visit(k==='keeper'?'soup':'plan',again))
 }
 function resolve(k,again){
  const q=F.goal(g,k),v=b[k],j=F.jobs[k];
  switch(q.type){
   case 'play':play(k,v.step,again,true);break;
   case 'visit':person(j.id,again);break;
   case 'home':visit('loft',again);break;
   case 'story':visit('story',again);break;
   case 'gear':visit('gear',again);break;
   case 'time':wait(k,again);break;
   case 'search':TideRecoveryUI.open(g,k,ops,result=>{
    again();tell(result==='已打捞'?j.item+'已带回港口':result==='氧气用完'?'氧气耗尽，已返航。可以重新下水。':'已返航，下次可重新打捞')
   });break;
   case 'repair':repair(again);break;
   case 'trail':trail(again);break;
   case 'contract':contract(again);break;
   default:again()
  }
 }
 function wait(k,again){
  const q=F.goal(g,k),can=k!=='case'&&g.period!=='night'&&(k!=='keeper'||N.weather({...g,period:'night'})==='海雾');
  const note=can?'时间将推进到今天夜里。':'休息后进入第 '+(g.day+1)+' 天早晨。今天的客人、海况和节日会随换日结束。';
  show('第 '+g.day+' 天　·　'+(N.weather(g)||'晴')+'　'+B.light(g),'moon','<h3>'+q.detail+'</h3><p>'+note+'</p>'+
   bar(a('再等等',again,'blue'),a(can?'等到入夜':'休息一天',()=>can?night(again):rest(again,again))),again)
 }
 function repair(again,stage=0){
  const names=['擦表盖','拭去铜绿','按回齿轮'],desc=['表盖还沾着细沙。','表圈上留着一层铜绿。','对准缺口，轻轻按回齿轮。'];
  const step=()=>{
   if(stage===2){
    if(F.fix(g)){save('工作台修好了老罗的怀表','bell');again();tell('旧铜怀表重新走了起来。')}else again();
    return
   }
   sfx('tap');repair(again,stage+1)
  };
  show('工作台　·　停摆的旧铜怀表','anchor','<div class="bf-prize">'+item('keeper',stage)+'<section><h3>修表　'+stage+' / 3</h3><p>'+desc[stage]+'</p></section></div>'+
   '<div class="bf-acts">'+names.map((n,i)=>a((stage>i?'✓ ':'')+n,step,stage===i?'gold':'blue',stage!==i)).join('')+'</div>'+
   bar(a('稍后再修',again,'blue')),again)
 }
 function trail(again,stage=0,wrong=false){
  const track=[['窗台','踩歪的小葱旁，有几朵梅花印朝下。','楼梯','床头'],['楼梯','潮湿的爪印穿过巷子，一直延伸到临海的木板上。','面摊','栈桥'],['栈桥','木箱后面有动静，鱼干的香味从木桩下飘来。','桥下','船舱']][stage];
  const choose=i=>()=>{
   if(i!==stage%2){sfx('tin');trail(again,stage,true);return}
   if(stage<2){sfx('tap');trail(again,stage+1);return}
   if(F.found(g,'cat','trail'))save('跟着梅花脚印找到桥下','good');
   again()
  };
  show('寻猫　·　'+track[0],'lamp','<div class="bf-prize">'+item('cat')+'<section><h3>梅花脚印　'+stage+' / 3</h3><p>'+track[1]+'</p></section></div>'+
   hint(wrong?'这里没有脚印，看看另一边。':'沿脚印悄悄跟上，别惊动阿葱。')+bar(a('稍后再找',again,'blue'),a('往'+track[2],choose(0),'teal'),a('往'+track[3],choose(1),'teal')),again)
 }
 function contract(again,wrong=false){
  const select=i=>()=>{
   if(i!==2){sfx('tin');contract(again,true);return}
   if(F.found(g,'case','contract'))save('标出了合同第三条','stamp');
   again()
  };
  const options=['清运服务期限 · 一年','提前解约费用 · 每摊五百枚','乙方须将垃圾运往合法处理厂'];
  show('年度清运合同　·　圈出证据','book','<h3>清运方自己把垃圾倒进了海里。哪一条能证明他们违约？</h3>'+
    '<div class="bf-clauses">'+options.map((line,i)=>a('第 '+(i+1)+' 条　'+line,select(i),'blue')).join('')+'</div>'+
    hint(wrong?'这是他们的说辞。再找找垃圾应该运往哪里。':'标出关键条款，再把证据交给街坊。')+bar(a('稍后再核对',again,'teal')),again)
 }
 function fishSpots(again){
  const rows=B.layers.map(({name},i)=>{
   if(!B.open(g,i))return row(icon('anchor'),name,'还没开放',a('装备',()=>visit('gear',again),'blue'));
   const ids=TideDeepCatch.preview(g,i).here.filter(id=>B.list[id].rank.includes('SR'));
   return row(icon('net'),name,ids.length?ids.map(id=>B.list[id].name).join('、'):'这趟没有稀有鱼',ids.length?a('去看'+B.list[ids[0]].code,()=>visit('fish',again,ids[0]),'teal'):'')
  }).join('');
  show('稀有鱼点　·　'+B.light(g),'net',rows+bar(a('返回',again,'blue'),a('深潜图鉴',()=>visit('book',again),'teal')),again)
 }
 function recipes(again){
  const rows=TideRevival.dishes.map((d,i)=>d.fest?row(icon('dish'+d.kind),d.name+'　·　第 '+(Math.ceil(g.day/d.fest)*d.fest)+' 天',d.ids.map(id=>B.list[id].name).join(' 或 ')+'　·　'+d.need.map(j=>TideRevival.crops[j].name).join('、')+'　·　'+(d.fav==='spicy'?'香辣':'清淡'),a('看食材',()=>visit('fish',again,d.ids[0]),'teal')):'').join('');
  show('邮票背面　·　节日食谱','book',rows+hint('先到节庆页挂灯，再到招牌菜选一尾鱼上灶。')+
    bar(a('返回',again,'blue'),a('节庆',()=>visit('celebrate',again))),again)
 }
 function wall(){
  const medals=F.medals(g),tokens=F.tokens(g),open=tokens.length>=3;
  const cards=F.keys.map(k=>{
   const j=F.jobs[k],has=tokens.includes(k);
   return a(item(k)+'<small>'+(has?j.name:'待收集')+'</small>',()=>quest(k,wall),'bf-token '+(has?'gold':'blue bf-muted'))
  }).join('');
  const rows=medals.map((q,i)=>row(icon(['lamp','heart','book'][i]),q.title+'　·　'+(q.open?'已点亮':q.prog+' / '+q.need),q.reward)).join('');
  show('街坊纪念墙','lamp','<div class="bf-pins">'+cards+'</div>'+rows+bar(a('返回',back,'blue'),a('看支线',stories,'teal'),
    ...(open?[a('回二楼',()=>visit('loft',wall))]:[])),back,2)
 }
 if(Number.isInteger(start)&&F.people[start])person(start,back);
 else if(start==='repair'&&F.goal(g,'keeper').type==='repair')repair(back);
 else if(F.keys.includes(start))quest(start,back);
 else ({people,stories,wall}[start]||people)()
}
root.TideBondUI={open}
})(globalThis);
