/* 独立练航界面与正式航行共用航线与操控，退出时只回到进入前的页面。 */
((host)=>{
'use strict';
function open({panel,back,route,day,previous,bg,sfx,slow,steady,stamp=false,live=false,archive=null,lesson=null}){
 const P=TidePilot,S=TideChannel,clean=route==='C',skill=clean?'拖网':'护盾',cargo=clean?'废网':'邮袋';
 const data=P.map(route,day,previous);
 const heading=archive?'上次航线':live?'航线图　·　主船暂停':data.done?'航线复盘':'出航前看航线';
 const resume=archive?archive.label:live?'继续航行':data.done?'返回结算':'返回出航';
 const upcoming=data.rows.findIndex(r=>!r.caught&&!r.missed);
 let current=live?(upcoming<0?data.rows.length-1:upcoming):data.picked,practice=null,paused=false,result=null;
 const rows=data.rows,icon=clean?'anchor':'turtle';
 const name=clean?'珊瑚湾':'邮灯站';
 const button=(id,label,cls='blue',disabled=false)=>'<button type="button" data-pilot="'+id+'" class="action '+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const column=r=>{
  const q=P.inspect(route,r,data.done);
  const outcome=r.impact!=null?'触礁':r.blocked!=null?'护盾':r.net?'拖网':q.tag;
  const tiles=[0,1,2].map(i=>{
   if(i===r.lane)return '<span class="pt-cargo '+(clean?'mesh':'letter')+(r.missed?' lost':'')+(r.caught?' got':'')+'"><i></i></span>';
   if(r.rocks.includes(i))return '<span class="pt-rock'+(r.impact===i?' hurt':r.shields.includes(i)?' safe':'')+'">×</span>';
   return '<span class="pt-water"></span>'
  }).join('');
  return '<button type="button" class="pt-column'+(P.missed(r)?' danger':'')+'" data-mark="'+r.index+'" aria-label="'+q.shore+'　'+outcome+'">'+
    '<b>'+(r.index+1)+'</b>'+tiles+'<small>'+(data.done?outcome:P.lanes[r.lane]+'道')+'</small></button>'
 };
 const rowKeys='<div class="pt-key"><b>航标</b><span>上</span><span>中</span><span>下</span><small>'+(data.done?'结果':'航道')+'</small></div>';
 const instructions=archive?'首次结算 '+archive.score+' / 14　·　船体 '+archive.hp+' / 4　·　分段练习不记账。':live?'分段练习期间，主船停在原处，保留船体和收获。':data.done?'分段练习不改本次成绩，不重复发报酬。':'分段练习不记成绩、不支付报酬，今天的差事照常保留。';
 const intro='<div id="pilotMap"><div class="pt-top"><b>第 '+day+' 天　·　'+(archive?'结算航线':live?'航行暂停':data.done?'本次航线':'今日航线')+'</b><span>'+(clean?'青网':'信封')+'是目标　× 是礁石　浅色为练习段</span></div>'+
  '<div class="pt-track">'+rowKeys+rows.map(column).join('')+'</div>'+
  '<div class="pt-read"><b id="pilotLabel"></b><p id="pilotTip"></p></div><div class="pt-foot"><span>← → 选航标</span><span>'+instructions+'</span></div>'+
  '<div class="actions">'+button('start','分段练航','gold')+button('speed',slow?'慢速':'标准速度','teal')+
  (data.problems?button('trouble','下一处失误'):'')+button('back',resume)+'</div></div>';
 const drill='<div id="pilotDrill" hidden><div class="pt-sim"><div class="pt-sea">'+
  '<canvas role="img" aria-label="分段练习，点水面换航道" width="640" height="360"></canvas>'+
  '<div id="ptCount"></div><div id="ptHull"></div><div id="ptAlert"></div><div id="ptCurtain" hidden></div></div>'+
  '<aside><strong id="ptSet"></strong><div class="pt-prompt"><b id="ptFlag"></b><span id="ptTurn"></span></div>'+
  '<div id="ptLanes">'+button('0','上航道　1')+button('1','中航道　2')+button('2','下航道　3')+'</div>'+
  button('skill',skill+'　空格','gold')+'</aside></div>'+
  '<div class="pt-foot"><span id="ptInfo"></span></div><div class="actions">'+button('toggle','暂停　P','teal')+button('again','重新练习')+button('map','看航线')+
  button('back',resume)+'</div></div>';
 const escape=()=>practice?mapView():back();
 panel(name+'　·　'+heading,icon,intro+drill,escape,true);
 const map=document.getElementById('pilotMap'),lab=document.getElementById('pilotDrill');
 const sheet=map.closest('.sheet'),canvas=lab.querySelector('canvas'),ctx=canvas.getContext('2d');
 const cols=[...map.querySelectorAll('[data-mark]')];
 const get=k=>sheet.querySelector('#'+k),btn=k=>sheet.querySelector('[data-pilot="'+k+'"]');
 const put=(k,text)=>{const el=get(k);if(el.textContent!==text)el.textContent=text};
 function showMap(){
  const span=S.section(current),chosen=P.inspect(route,rows[current],data.done);
  cols.forEach((el,i)=>{
   el.classList.toggle('here',current===i);
   el.classList.toggle('part',i>=span.begin&&i<=span.end);
   el.setAttribute('aria-pressed',String(current===i))
  });
  put('pilotLabel',chosen.shore+'　·　'+chosen.tag);
  put('pilotTip',chosen.tip);
  btn('start').textContent='练第 '+(span.begin+1)+'–'+(span.end+1)+' 标';
  btn('speed').textContent=slow?'慢速练习':'标准速度'
 }
 function mapView(){
  practice=null;result=null;paused=false;lab.hidden=true;map.hidden=false;
  sheet.querySelector('[aria-label="关闭"]')?.blur();
  sheet.focus({preventScroll:true});showMap()
 }
 function pick(index){
  current=Math.max(0,Math.min(rows.length-1,index));showMap()
 }
 function start(){
  practice=S.create({route,day,stamp,practice:current,bg,sound:sfx,steady:slow,still:steady,onFinish:finish});
  paused=false;result=null;map.hidden=true;lab.hidden=false;
  sheet.focus({preventScroll:true});
  const range=S.section(current);
  put('ptSet',(slow?'慢速练习':'分段练习')+'　第 '+(range.begin+1)+'–'+(range.end+1)+' 标');
  btn('skill').disabled=false;btn('toggle').disabled=false;
  btn('again').classList.remove('gold');btn('again').classList.add('blue');
  draw()
 }
 function finish(outcome){
  const local=S.review(practice.state.course),bad=local.find(P.missed);
  result={...outcome,bad};
  sfx(outcome.score===4&&outcome.hp===4?'bell':'tap')
 }
 function draw(){
  const s=practice.state,hint=P.advice(s),stop=!!result||paused;
  practice.draw(ctx);
  put('ptCount',cargo+' '+s.score+' / '+s.total);put('ptHull','船体 '+s.hp+' / 4');
  put('ptAlert',stop?'':s.alert);get('ptCurtain').hidden=!stop;
  const pick=result?.bad;
  put('ptCurtain',result?result.score===4&&result.hp===4?'四处全收　·　船体完好':'练习结束　·　收下 '+s.score+' / 4':'已暂停');
  put('ptFlag',result?pick?'再看第 '+(pick.index+1)+' 标':'练习完成':hint?'第 '+(hint.index+1)+' 标　'+P.lanes[hint.lane]+'道':'靠岸');
  put('ptTurn',result?pick?P.lanes[pick.lane]+'航道有目标':'四处全收':hint?.action||'等待靠岸');
  const info=result?pick?P.inspect(route,pick,true).tip:'船体完好。可以换一段练习，或返回原来的航线。':paused?instructions:
   '点水面或 1、2、3 换道。空格'+(clean?'拉网，可收邻道废网。':'开盾，可挡礁石。')+'　仅练习';
  put('ptInfo',info);
  const use=btn('skill'),toggle=btn('toggle');
  use.disabled=stop||s.cooldown>0;
  const word=s.active&&s.cooldown>0?skill+' '+P.cooldown(s.cooldown):skill+'　空格';
  if(use.textContent!==word)use.textContent=word;
  toggle.disabled=!!result;
  const wording=paused?'继续练习　P':'暂停　P';
  if(toggle.textContent!==wording)toggle.textContent=wording;
  if(result){btn('again').classList.add('gold');btn('again').classList.remove('blue')}
  for(let i=0;i<3;i++){
   const b=btn(i);b.disabled=stop;
   if(b.getAttribute('aria-pressed')!==String(i===s.lane))b.setAttribute('aria-pressed',String(i===s.lane))
  }
 }
 function act(k){
  if(k==='back'){back();return}
  if(!practice){
   if(k==='start')start();
   else if(k==='speed'){slow=!slow;showMap()}
   else if(k==='trouble')pick(P.nextIssue(rows,current));
   else if(k==='prev'||k==='next')pick(current+(k==='prev'?-1:1));
   return
  }
  if(k==='again'){start();return}
  if(k==='map'){
   if(result?.bad)current=result.bad.index;
   mapView();return
  }
  if(result)return;
  if(k==='toggle'){paused=!paused;draw();return}
  if(paused)return;
  if(k==='skill')practice.special();
  if(k==='up'||k==='down')practice.steer(k==='up'?-1:1);
  if(/^[012]$/.test(k))practice.shift(Number(k));
  draw()
 }
 function keydown(e){
  const focused=e.target.matches?.('button');
  const key=practice?{ArrowUp:'up',ArrowDown:'down',KeyW:'up',KeyS:'down',Digit1:'0',Digit2:'1',Digit3:'2',Space:'skill',KeyP:'toggle',KeyM:'map'}:
   {ArrowLeft:'prev',ArrowRight:'next',KeyA:'prev',KeyD:'next',KeyS:'speed',Space:'start'};
  if(live&&!practice&&e.code==='KeyM')key.KeyM='back';
  if(e.code==='Enter'&&!focused)key.Enter=practice?result?'again':'toggle':'start';
  const cmd=key[e.code];
  if(!cmd)return /^Digit/.test(e.code);
  if(!e.repeat)act(cmd);return true
 }
 sheet.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  if(b.dataset.mark!=null)pick(Number(b.dataset.mark));
  else if(b.dataset.pilot)act(b.dataset.pilot)
 });
 canvas.addEventListener('pointerdown',e=>{
  if(!practice||result||paused||e.button!==0)return;
  e.preventDefault();practice.point(TidePad.point(e,canvas).y*360);draw()
 });
 showMap();
 if(Number.isInteger(lesson)&&lesson>=0&&lesson<rows.length&&!live&&previous&&!archive){pick(lesson);start()}
 return {keydown,pause(){if(practice&&!result&&!paused)act('toggle')},tick(dt){
  if(!practice||paused||result)return;
  practice.update(dt);draw()
 }}
}
host.TidePilotUI={open}
})(globalThis);
