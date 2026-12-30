/* 船坞的航迹播放器。场次名、战斗画面和计时单位与实战共用。 */
((host)=>{
'use strict';
function open(parts,{name,back,panel,close}){
 const R=TideReel,Dr=TideDrills,r=R.make(parts);
 if(!r)return null;
 const lesson=!!parts[0].lesson;
 if(lesson){r.speed=.5;r.playing=true}
 const tabs=parts.map((p,i)=>'<button data-part="'+i+'" class="action blue">'+
   '<b>'+(p.stage+1)+'　'+Dr.titles[p.stage+1]+'</b><span>'+Dr.clock(p.ms)+'</span></button>').join('');
 const moments=parts.length===1?'<div class="reel-moments">'+R.moments(parts[0]).map(m=>{
  const text=m.layer?'击穿第 '+m.layer+' 层':m.hit?'第 '+m.hit+' 击':'击破'+stageInfo[parts[0].stage].units[m.id];
  return '<button data-moment="'+m.at+'"><b>'+text+'</b><span>'+Dr.clock(m.at)+'</span></button>'
 }).join('')+'</div>':'';
 const key=(code,label,cls='blue')=>'<button class="action '+cls+'" data-reel="'+code+'">'+label+'</button>';
 panel((lesson?'走位示范':'航迹复盘')+'　·　'+name,'anchor',
  '<div id="reelPlayer"><div class="reel-panes"><div class="reel-window">'+
  '<canvas width="640" height="360" role="img" aria-label="锈潮号下的游动航迹和命中点"></canvas>'+
  '<b id="reelTime"></b><span id="reelHit"></span>'+(lesson?'<div id="lessonCue"></div>':'')+'</div>'+
  '<aside><div class="reel-top">'+(lesson?'标准无伤':'分段用时')+' <span id="reelTotal"></span></div><nav aria-label="跳转到关卡">'+tabs+'</nav>'+moments+
  '<div class="reel-readout"><b id="reelLast"></b><span id="reelGap"></span></div>'+
  '<p id="reelNote"></p></aside></div>'+
  '<button class="reel-slider" role="slider" aria-label="本关回放进度" aria-valuemin="0">'+
  '<span class="reel-axis"><i></i><span id="reelMarks"></span><b></b></span></button>'+
  '<div class="actions">'+key('play','播放　空格','gold')+key('prev','← 上一击')+
  key('next','下一击 →')+key('speed','1×　S','teal')+key('back',close)+'</div></div>',back,true);
 const el=document.getElementById('reelPlayer');
 const $=s=>el.querySelector(s);
 const c=$('canvas').getContext('2d'),bar=$('.reel-slider'),axis=$('.reel-axis');
 const select=[...el.querySelectorAll('[data-part]')],marks=$('#reelMarks');
 const buttons=Object.fromEntries([...el.querySelectorAll('[data-reel]')].map(x=>[x.dataset.reel,x]));
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
 let last=-1,lastHit=-1,drag=null;
 function draw(){
  const f=R.frame(r),p=f.part;
  if(last!==r.index){
   last=r.index;lastHit=-1;
   select.forEach((tab,i)=>{
    tab.classList.toggle('teal',i===last);tab.classList.toggle('blue',i!==last);
    tab.setAttribute('aria-pressed',String(i===last))
   });
   marks.innerHTML=p.marks.map(t=>'<i style="left:'+100*t/p.ms+'%"></i>').join('');
   bar.setAttribute('aria-valuemax',String(p.ms));
   set($('#reelNote'),lesson?'用基础装备演示。可拖动时间线，点上面的关键动作回看。按空格暂停。':p.aim?'拖动时间线。金点表示命中，虚线是下一段游动方向。只回放走位和命中。':'旧航迹仅含走位和命中时刻，未记录具体目标。金点为估算位置。')
  }
  if(lastHit!==f.count){
   lastHit=f.count;
   [...marks.children].forEach((mark,i)=>mark.classList.toggle('done',i<f.count));
   for(const b of el.querySelectorAll('[data-moment]'))b.classList.toggle('just',Number(b.dataset.moment)===f.mark);
   set($('#reelHit'),'命中 '+f.count+' / '+p.marks.length);
   const label=f.id==null?'':stageInfo[p.stage].units[f.id];
   set($('#reelLast'),f.count?'第 '+f.count+' 击　'+label:'第 '+(p.stage+1)+' 关　首击前');
   set($('#reelGap'),f.count?(f.count===1?'首击用时 ':'距上一击 ')+(f.gap/1000).toFixed(2)+' 秒':'首击在 '+Dr.clock(p.marks[0]))
  }
  set($('#reelTime'),Dr.clock(f.ms)+' / '+Dr.clock(p.ms));
  set($('#reelTotal'),Dr.clock(f.elapsed)+' / '+Dr.clock(f.total));
  axis.style.setProperty('--cursor',(f.ms/p.ms*100)+'%');
  bar.setAttribute('aria-valuenow',String(f.ms));
  bar.setAttribute('aria-valuetext',Dr.clock(f.ms)+'，共 '+Dr.clock(p.ms));
  buttons.prev.disabled=!r.index&&!f.ms;buttons.next.disabled=R.finished(r);
  set(buttons.play,(r.playing?'暂停':R.finished(r)?'重播':'播放')+'　空格');
  set(buttons.speed,r.speed+'×　S');
  if(lesson){
   f.lesson=TideTutor.at(p,f.ms);
   set($('#lessonCue'),f.lesson.tip)
  }
  drawDrillRoute(c,f,ctx=>R.trail(ctx,f))
 }
 function execute(code){
  if(code==='back'){back();return}
  if(code==='play')R.toggle(r);
  if(code==='prev'||code==='next')R.step(r,code==='prev'?-1:1);
  if(code==='speed')R.speed(r);
  if(code==='first'||code==='last')R.jump(r,code==='last'?1:0);
  if(/^Digit[123]$/.test(code))R.select(r,r.tracks.findIndex(p=>p.stage===Number(code.at(-1))-1));
  draw()
 }
 function keydown(e){
  const keys={KeyS:'speed',KeyP:'play',ArrowLeft:'prev',ArrowRight:'next',KeyA:'prev',KeyD:'next',Home:'first',End:'last'};
  if(e.code==='Space'||e.code==='Enter'){
   if(e.code==='Enter'&&![bar,el.closest('[role=dialog]')].includes(document.activeElement)&&document.activeElement?.matches('button'))return false;
   keys[e.code]='play'
  }
  const cmd=keys[e.code]||(/^Digit[0-9]$/.test(e.code)?e.code:null);
  if(!cmd)return false;
  if(!e.repeat||cmd==='prev'||cmd==='next')execute(cmd);
  return true
 }
 el.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||b===bar)return;
  if(b.dataset.moment!=null){R.select(r,r.index,Number(b.dataset.moment));draw()}
  else if(b.dataset.part!=null){R.select(r,Number(b.dataset.part));draw()}
  else if(b.dataset.reel)execute(b.dataset.reel)
 });
 function seek(e){
  if(drag!==e.pointerId)return;
  R.jump(r,TidePad.point(e,axis).x);draw()
 }
 bar.addEventListener('pointerdown',e=>{
  if(drag!==null||e.button!==0)return;
  drag=e.pointerId;bar.setPointerCapture(drag);seek(e)
 });
 bar.addEventListener('pointermove',seek);
 bar.addEventListener('pointerup',e=>{if(e.pointerId===drag){seek(e);drag=null}});
 for(const event of ['pointercancel','lostpointercapture'])bar.addEventListener(event,e=>{if(e.pointerId===drag)drag=null});
 draw();
 return {keydown,pause(){if(r.playing){r.playing=false;draw()}},tick(dt){if(R.elapse(r,dt*1000))draw()}}
}
host.TideReelUI={open}
})(globalThis);
