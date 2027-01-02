(() => {
'use strict';
const by=id=>document.getElementById(id);
const $game=by('game'),canvas=by('world'),c=canvas.getContext('2d'),view=TideArt.ctx(c),places=TideArt.places;
const scenery=by('scenery'),front=by('front'),hud=by('hud'),overlay=by('overlay'),msg=by('message'),kitchen=by('kitchen');
const P=Port, A=TideActs, I=TideInterludes, fullText=A.expanded(TideStory,TideDrama), deep=new Image();let words=fullText;deep.src=TideWaterAssets.D;c.imageSmoothingEnabled=false;
// 整个栏目仅嵌入一次栈桥底图，试玩与相机共用，file 模式的相机可直接下载。
const dockImage=new Image(),dockStyle=document.createElement('style');
dockImage.src=TideWaterAssets.port;
dockStyle.textContent='#scenery.harbor,.stall-preview .shop-sky,.trial-sky,.dawn-sky{background-image:url("'+TideWaterAssets.port+'")}';
document.head.appendChild(dockStyle);
const NN=TideNeighbors,SH=TideSafeHome,DR=TideDrawer,SP=TideSplit;
const review=window.TideReview,V=TideVoyages,L=TideLiving,H=TideLoft,N=TideNav,R=TideRegulars,E=TideCoast;
let hoverId='',comingTo='',pierTap=null,tired=false,roomFloor='auto',portZone='market';
const crossing=SP.crossing();
const S=TideSalvage;
let netRun=null,supplyRun=null,gearRun=null,courseId='',queuedCast=0,stageWalk=null,tableHost=null;
const seascapes={B:new Image(),C:new Image()};seascapes.B.src='art/mailsea.jpg';seascapes.C.src='art/clearwater.jpg';
const waters={D:deep,B:new Image(),C:new Image()};
waters.B.src=TideWaterAssets.B;waters.C.src=TideWaterAssets.C;
// 有的浏览器会让同一文件夹中的 file 页面共用存储。正式单文件与开发页分开。
const offline=document.documentElement.dataset.edition==='offline';
const demo=document.documentElement.dataset.demo==='true';
let audience='';
const edition=TideArchives.edition({demo,offline,temporary:!!review,backend:()=>localStorage});
const {key:keyName,settings}=edition;
let cue=null,movie=null,replayFrom=null,g=P.newGame(), mode='title',busy=false,festive=false,gameTime=0,prev=performance.now();
let voyage=null,dest=null,afterWalk=null,dir=-1,walk=false,nearest='',dive=null,boss=null,target=null,holdCast=false,forceStop=false;
let modalPlayer=null;
let serviceMusic=null,closingMusic=null;
function dinnerEnd(){closingMusic={game:g,day:g.day}}
function dinnerCue(){
 return TideSound.serviceCue(serviceMusic,closingMusic?.game===g&&closingMusic.day===g.day)
}
let noticeTimer,buttonActions={},onEscape=null,onNext=null,onPrev=null,modal=false,frameCounter=0,saved=null;
let buttons=0,soundOn=true,seenUI='',lastFrame=0,soundPanel='';
const mixKey=keyName+'.audio';
let audioLegacy=true;
try{if(!review)audioLegacy=localStorage.getItem(settings)!=='off'}catch{}
const mixer=TideSound.create({bank:TideAudioAssets,levels:TideAudioMix,adapt:window.TideMarketMix,mount:by('soundtracks'),legacy:audioLegacy,
 load:()=>review?null:JSON.parse(localStorage.getItem(mixKey)),
 store:o=>{if(!review){localStorage.setItem(mixKey,JSON.stringify(o));localStorage.setItem(settings,o.effects?'on':'off')}}});
soundOn=mixer.options.effects;
const keys=new Set(),walkingPointers=new Map(),castGrip=TidePad.grip();let dragId=null;
const narrow=matchMedia('(orientation: portrait) and (max-width: 900px)');
const touchHints=TidePlayHints.bind($game,window,finger=>{
 if(modalPlayer?.room)modalPlayer.pause();
 if(!finger){
  pad.release();walkingPointers.clear();keys.delete('left');keys.delete('right');
  if(document.body.classList.contains('turned'))turn(false)
 }
 $game.classList.toggle('use-pad',finger&&prefs.pad)
});
const usingPad=()=>touchHints()&&prefs.pad;
const cueText=(keys,tap)=>'<span class="keys-only">'+keys+'</span><span class="touch-only">'+tap+'</span>';
const pad=TidePad.make(by('swimPad'),()=>{target=null;forceStop=true});
const prefs={compact:true,rescue:false,bigText:false,farewell:true,pad:true,brief:false,fullLaunch:false,relaxed:false,steady:!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches};
function applySettings(){
 words=prefs.brief?TideStory:fullText;$game.classList.toggle('use-pad',usingPad());$game.classList.toggle('steady',prefs.steady);$game.classList.toggle('compact-hud',prefs.compact);$game.classList.toggle('large-dialogue',prefs.bigText);
 try{if(!review)localStorage.setItem(keyName+'.comfort',JSON.stringify(prefs));return !review}catch{return false}
}
function readSettings(){
 if(!review)try{
  const options=JSON.parse(localStorage.getItem(keyName+'.comfort'));if(options)for(const k of Object.keys(prefs))if(typeof options[k]==='boolean')prefs[k]=options[k]
 }catch{}
 words=prefs.brief?TideStory:fullText;$game.classList.toggle('use-pad',usingPad());$game.classList.toggle('steady',prefs.steady);$game.classList.toggle('compact-hud',prefs.compact);$game.classList.toggle('large-dialogue',prefs.bigText)
}
const esc=s=>String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[a]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sum=()=>P.total(g.stock);
const ch=()=>P.chapter(g),objective=()=>P.objective(g);
const svg={
 sound:'M1 9h4l6-5h2v16h-2l-6-5H1zm14-2h2v2h2v6h-2v2h-2v-3h2v-4h-2zm4-4h2v3h2v12h-2v3h-2v-4h2V7h-2z',
 mute:'M1 9h4l6-5h2v16h-2l-6-5H1zm14 0h2v2h2V9h2V7h2v4h-2v2h2v4h-2v-2h-2v-2h-2v2h-2z',
 full:'M2 2h8v3H5v5H2zm12 0h8v8h-3V5h-5zm5 12h3v8h-8v-3h5zM2 14h3v5h5v3H2z',
 menu:'M3 4h18v3H3zm0 6h18v3H3zm0 6h18v3H3z',
 close:'M3 5V2h3v3h3v3h3v1h2V7h3V4h3V2h2v5h-3v3h-3v4h3v3h3v4h-4v-3h-3v-3h-5v3H7v3H3v-4h3v-3h3v-4H6V7H3z',
 left:'M18 2h-5v3h-3v3H7v3H4v2h3v3h3v3h3v3h5v-4h-3v-3h-3V9h3V6h3z',
 right:'M6 2h5v3h3v3h3v3h3v2h-3v3h-3v3h-3v3H6v-4h3v-3h3V9H9V6H6z',
 pause:'M4 3h6v18H4zm10 0h6v18h-6z'
};
function icon(name){if(svg[name])return '<svg class="svg" aria-hidden="true" viewBox="0 0 24 24"><path d="'+svg[name]+'"/></svg>';return '<canvas class="ic" aria-hidden="true" data-icon="'+name+'" width="32" height="32"></canvas>'}
function sprites(root){
  for(const a of root.querySelectorAll('[data-icon]')){
    const x=a.getContext('2d'),k=a.dataset.icon;x.imageSmoothingEnabled=false;
    if(k.startsWith('weapon'))TidePaint.paint('weapons',a,[(Number(k.slice(6))-1)*64,0,64,64]);
    else if(k.startsWith('relic'))TidePaint.paint('items',a,[Number(k.slice(5))*64,0,64,64]);
    else if(k.startsWith('fish'))Art.fish(x,+k.slice(4),16,16,1,0,1);
    else if(k==='turtle'||k==='king')Art.sea(x,k,16,16,1,.2,k==='king'?.7:.9);
    else Art.icon(x,k,16,16,1.8)
  }
}
function portrait(el,who,brief=prefs.brief){
 const z=el.getContext('2d');z.imageSmoothingEnabled=false;
 const role=({'海王':'king','海龟邮差':'turtle','阿葱':'cat'})[who]||A.roles[who];
 if(!brief&&TidePaint.face(el,role))return;
 if(who==='阿葱'){z.save();z.scale(1.03,1.12);TideRoomArt.cat(z,TideArt.ctx(z),.42,28,37,0);z.restore()}
 else if(['海王','海龟邮差'].includes(who))Art.sea(z,who==='海王'?'king':'turtle',28,28,1,.3,who==='海王'?1.15:1.4);
 else if(who==='旁白')Art.icon(z,'book',28,28,2.1);
 else Art.person(z,A.roles[who]||'hero',28,52,1,0,'idle',1.28)
}
function audio(){mixer.unlock()}
function sfx(kind='tap'){mixer.sfx(kind)}
function mixScene(){
 if(audience){mixer.update(audience==='feast'?'festival':'boss',0);return}
 const depth=modalPlayer?.soundDepth;
 const party=festive||movie||rehearsal||mode==='harbor'&&!busy&&dinnerCue()!=='close'&&TideRevival.eventOn(g)&&g.period==='night'&&soundPanel!=='market';
 const activity=depth?'sea':party?'festival':busy?'market':soundPanel;
 // 第一幕从章节卡到拿齐钥匙一直沿用标题主曲，正常回家仍播放老屋曲。
 const intro=mode==='harbor'&&!g.visits&&!g.sold&&!g.said.includes('1.1');
 mixer.update(TideSound.scene(intro?'opening':mode,g.period,roomActive||stageWalk?.actor?.kind==='room'||cue?.id==='1.1',activity,onStrand()?g.strand.side:''),
  depth?depth():dive?.state.depth||guiding?.state?.depth||0,dinnerCue())
}
// 进面板、切到后台或转屏时松开所有实际输入，留住玩家选择的航向。
// 换潜点、手动游动和真正离开海域时才解开标记。暂停前的出招或蓄力不重放。
function releaseInput(){
 if(modalPlayer?.room)modalPlayer.pause();
 stopStroll();shore?.stop();
 pierTap=null;comingTo='';hoverResident();stageWalk?.stop();
 queuedCast=0;dive?.cancelCharge();pad.release();keys.clear();holdCast=false;
 walkingPointers.clear();dragId=null;castGrip.reset();target=null;walk=false;dest=null;afterWalk=null;forceStop=true
}
function dropCourse(){supplyRun=null;netRun=null;gearRun=null;courseId='';dive?.abortNet();dive?.unmark()}
function clearInput(){releaseInput();dropCourse()}
function toast(s,duration=2500){
 clearTimeout(noticeTimer);msg.textContent=touchHints()?TidePlayHints.notice(s,prefs.compact):s;msg.className='on'+(mode==='title'?' bottom':'');noticeTimer=setTimeout(()=>{msg.className=''},duration)
}
function clearCurtain(){const el=by('curtain');el.className='';el.replaceChildren()}
function fade(){
 crossing.cancel();clearCurtain();if(prefs.steady)return;
 const el=by('curtain');void el.offsetWidth;el.className='run'
}
function sceneShift(toScene,apply){
 if(crossing.pending)return;
 releaseInput();
 if(prefs.steady){crossing.cancel();clearCurtain();apply();return}
 const meta=SP.transitionMeta(toScene),el=by('curtain');
 el.innerHTML='<div class="curtain-card theme-'+meta.theme+'"><span>正在前往</span><b>'+esc(meta.title)+'</b><small>'+esc(meta.sub)+'</small></div>';
 el.className='';void el.offsetWidth;el.className='shift';
 crossing.run(()=>{if(mode==='harbor'&&!busy)apply()},clearCurtain)
}
// 屏内任务仍使用码头或夜市局部坐标。两端长堤用独立镜头，可按住同一方向穿过接缝。
const Coast=TideStrand;
let shore=null,stroll=null;
function stopStroll(done=false){
 if(!stroll)return;
 const name=stroll.goal.name;
 stroll.button.remove();stroll=null;walk=false;
 if(done){save();toast('已到达　·　'+name,1000)}
}
function pastime(id,back=dismiss){
 if(mode!=='harbor'||busy||roomActive||!TidePastimes.unlocked(g,id))return;
 TidePastimesUI.open(g,id,{action,bar:actLine,panel,overlay,icon,sprites,back,seascapes,sound:sfx,
  player:p=>{modalPlayer=p},save:()=>{dirty();save()},steady:prefs.steady,relaxed:prefs.relaxed})
}
function walkChart(aim){
 if(mode!=='harbor'||roomActive||busy||crossing.pending)return;
 TideStrandUI.chart(g,portZone,{action,bar:actLine,panel,overlay,dismiss,aim,play:id=>pastime(id,()=>walkChart(aim)),visit:id=>{
  const goal=Coast.ports.find(o=>o.id===id);
  if(!goal)return;
  releaseInput();
  const button=document.createElement('button');
  button.className='sw-going';button.dataset.cmd='coast-stop';
  button.innerHTML='<span>去'+goal.name+'</span><b>停下</b><i></i>';
  $game.append(button);stroll={goal,button,meter:button.querySelector('i'),from:Coast.route(g,portZone,id).along}
 }})
}
function guideStep(dx){
 if(!stroll)return dx;
 if(dx){stopStroll();return dx}
 const p=Coast.route(g,portZone,stroll.goal.id);
 if(!p?.dir){stopStroll(true);return 0}
 const end=stroll.goal;
 const to=(p.target+(Coast.area(end.id)?(end.x-Coast.left)/(Coast.right-Coast.left):(end.x-25)/585))/4;
 const place=clamp((p.along-stroll.from)/(to-stroll.from),0,1);
 stroll.meter.style.transform='scaleX('+place+')';
 return p.dir
}
const onStrand=()=>mode==='harbor'&&Coast.active(g)&&!roomActive&&!festive&&!movie&&!rehearsal;
function leaveStrand(){
 if(!Coast.leave(g))return;
 shore?.stop();shore=null;seenUI='';nearest='';walk=false;dest=null;afterWalk=null
}
function moveGate(zone,side=0){
 const outward=!!Coast.area(zone);
 leaveStrand();dest=null;afterWalk=null;comingTo='';hoverResident();
 dir=side||1;walk=false;
 if(outward){
  Coast.enter(g,zone);portZone=Coast.parent(g)
 }else{
  portZone=zone;g.x=dir>0?41:596
 }
 fade();dirty();save()
}
function walkGate(side){
 if(mode!=='harbor'||modal||busy||roomActive||crossing.covered)return;
 if(onStrand()){shore.back();return}
 const zone=portZone==='dock'?(side<0?'west':'market'):(side<0?'dock':'east');
 dest=side<0?25:610;afterWalk=()=>moveGate(zone,side)
}
function beach(){
 if(shore)return shore;
 shore=TideStrandUI.create(g,{
  hud,c,view,icon,panel,action,bar:actLine,row,toast,save,dismiss,sfx,overlay,sprites,
  backdrop:seascapes,piers:dockImage,steady:()=>prefs.steady,relaxed:()=>prefs.relaxed,touch:touchHints,
  chart:walkChart,pastime,player:p=>{modalPlayer=p},period:()=>g.period,forecast:()=>tideWeek(),garden:()=>renewal(dismiss,'garden'),
  buy:()=>renewal(dismiss,'plan'),back:side=>moveGate(portZone,side),turn:(face,steps)=>{if(face)dir=face;walk=steps}
 });
 return shore
}
const activePlaces=()=>SP.spotsIn(portZone);
function sceneNavHTML(activeScene){
 const [goal]=objective();
 const items=SP.tabs(activeScene,goal).map(t=>
  '<button type="button" class="scene-tab'+(t.active?' active':'')+(t.hasGoal?' has-goal':'')+'" data-scene="'+t.id+'" title="'+esc(t.title)+' · '+esc(t.sub)+'">'+icon(t.icon)+'<span>'+esc(t.label)+'</span>'+(t.hasGoal?'<i aria-hidden="true"></i>':'')+'</button>'
 ).join('');
 return '<nav class="scene-bar" aria-label="场景切换">'+items+'</nav>'
}
function switchScene(toScene,landSpot='',after=null){
 if(busy||crossing.pending)return;
 if(onStrand()&&['dock','market','home','sea'].includes(toScene))leaveStrand();
 if(toScene==='home'){
  if(mode==='harbor'&&roomActive){toast('已经在奶奶的老屋安全区');return}
  if(mode==='harbor'){sceneShift('home',()=>{dismiss();enterHome(false,dismiss,'auto',true);after?.()});return}
  returnHomeFromAny();return
 }
 if(toScene==='sea'){
  if(mode==='dive'){toast('已经在潮汐海底');return}
  if(mode==='harbor')submerge();
  return
 }
 if(mode==='harbor'&&(toScene==='dock'||toScene==='market')){
  if(!roomActive&&portZone===toScene){
   if(landSpot&&activePlaces()[landSpot])toSpot(landSpot);
   after?.();return
  }
  sceneShift(toScene,()=>{
   if(roomActive)resetRoom();
   portZone=toScene;
   g.x=landSpot==='__fromRight'?576:landSpot==='__fromLeft'?64:SP.defaultX(toScene,landSpot);
   dir=landSpot==='__fromRight'?-1:1;
   dismiss();dirty();after?.()
  })
 }
}
const archive=TideArchives.create({key:keyName,backend:()=>localStorage,parse:P.readProgress,temporary:!!review});
const bookPrefs=()=>({...prefs,mix:mixer.options});
const desktop=TidePlatform.create({
 store:archive,enabled:()=>!review&&!demo&&!audience,
 context:()=>({active:mode==='title'?saved:g,prefs:bookPrefs(),sound:soundOn}),
 review:(book,diff)=>progressFork(dismiss,book,diff)
});
// 手动交给桌面端的本地数据接口，游戏不主动调用、轮询或注册任何平台服务。
const platformReady=()=>!busy&&!modal&&['harbor','title'].includes(mode);
if(!review&&!demo)window.TideLocalBridge=Object.freeze({
 events:desktop.events,ack:desktop.ack,
 snapshot:()=>platformReady()?desktop.localJSON():null,
 inspect:raw=>platformReady()?desktop.receive(raw):'busy'
});
let persistent=true,startNotice='',importBack=()=>help();
// 在水下只写本趟的独立回港副本，不把任何一尾鱼提前算入岸上库存。
let rescueCard=null,rescueStamp='',rescueBase=null,rescueWarned=false;
function keepCatch(force=false){
 if(dive&&mode==='dive')TideDiveLog.watch(dive.state,dive.elapsed);
 if(!dive||mode!=='dive'||!rescueBase||review)return true;
 const s=dive.state;
 if(!TideLanding.gains(rescueBase,g,s)){
  // 空篓只聊了几句就选「下次再聊」时，撤回这段尚未作答的临时对白。
  if(rescueStamp){archive.forget(rescueBase);rescueStamp=''}
  return true
 }
 const changed=TideLanding.stamp(g,s);
 if(!force&&rescueStamp===changed)return true;
 const plan=TideLanding.prepare(g,s,prefs.brief,words,s.openStory);
 rescueStamp=changed;
 const ok=archive.reserve(rescueBase,plan.next,s.zone);
 if(!ok&&!rescueWarned){
  rescueWarned=true;
  toast(touchHints()?'无法暂存这次下潜。离开前请点返港。':'无法暂存这次下潜。离开前请按 R 返港。',4500)
 }
 return ok
}
function returnOffer(){
 const card=rescueCard;
 if(!card)return;
 const {base,next,zone}=card,stats=TideLanding.describe(base,next);
 const short=TidePassage.shortName(next.passage);
 const talkOnly=short&&!stats.fish&&!stats.trash&&!stats.crew&&!stats.xp&&stats.items.every(s=>s.startsWith('访友'));
 const discard=()=>confirmDialog(short?'回到对话前':'放弃这趟收获',
  short?'本次下潜的对话、选择与收获将不计入旅程。仍从出海前继续。':'这次下潜获得的鱼和物件将不计入旅程。出海前的库存仍然保留。',
  short?'回到出发前':'放弃本次收获',()=>choose(false),returnOffer);
 function choose(keep){
  const active=archive.pending(base);
  if(!active||JSON.stringify(active)!==JSON.stringify(card)){
   rescueCard=null;readSave();title();toast('进度已经变更，已重读存档。请重新选择。',3300);return
  }
  if(keep&&!archive.auto(next)){
   toast('返航存档写入失败，两份进度仍然保留。',3700);return
  }
  archive.forget(base);
  rescueCard=null;saved=keep?next:base;begin(false,null,keep)
 }
 const label=next.day!==base.day?'第 '+next.day+' 天清晨':'第 '+base.day+' 天黄昏';
 const cargo=stats.items.length?'<p class="em">'+stats.items.map(esc).join('　·　')+'</p>':'';
 const fish=next.caught.map((n,i)=>n>base.caught[i]?'<span>'+icon('fish'+i)+P.fish[i]+' × '+(n-base.caught[i])+'</span>':'').join('');
 panel('上次下潜尚未返港','bag','<h3>'+V.regions[zone]+'　·　第 '+base.day+' 天</h3>'+
  '<p>带回 '+stats.fish+' 尾鱼　·　回收 '+stats.trash+' 件　·　经验 +'+stats.xp+'</p>'+
  (fish?'<div class="summary">'+fish+'</div>':'')+cargo+
  (stats.crew?'<p>阿涛另送 '+stats.crew+' 尾鱼到家 · '+TideShallow.label(TideShallow.cargo(base))+'</p>':'')+
  row('anchor',label+(talkOnly?' · 接着聊':' · 收获入库'),short?'回栈桥续读《'+short+'》，再看本趟后续。':'保留本次收获，回到栈桥。',action(talkOnly?'返港续读':'带着收获返港',()=>choose(true)))+
  row('house','出海前 · '+base.coins+' 枚',short?'这趟下潜的对话、选择与收获都不计入。':'放弃这一次下潜，保留原来的岸上进度。',action('回到出海前',discard,'blue'))+
  hint('点右上角 × 返回标题，下次仍能选择。'),dismiss,true)
}
function otherJourney(){return !review&&archive.status()==='changed'}
function forkNotice(){
 return otherJourney()?'另一窗口已更改进度。本页自动保存暂停。'+(mode==='harbor'||mode==='title'?'可先导出或另存本页。':'请先回码头再另存。'):''
}
function progressFork(back=mode==='title'?dismiss:menu,cloud=null,diff=[]){
 if(review||!['title','harbor'].includes(mode))return;
 const source=archive.recover(),disk=source.value,local=mode==='title'?saved:g;
 const card=disk&&archive.pending(disk);
 const show=()=>progressFork(back,cloud,diff);
 const reload=()=>confirmDialog('重读本机记录','本页还未另存的变化会丢失。<br>已导出的文件和手动记录都会保留。','确认重读',()=>{
  if(source.state==='blocked'||archive.status()==='blocked'){show();toast('当前无法读取，请先导出本页。');return}
  if(JSON.stringify(source)!==JSON.stringify(archive.recover())||disk&&JSON.stringify(card)!==JSON.stringify(archive.pending(disk))){
   show();toast('本机记录又有变化，请重新核对。');return
  }
  dismiss();readSave();title();toast('已重读本机记录。',2450)
 },show);
 const label=source.state==='blocked'?'暂时无法读取':source.state==='corrupt'?'当前记录损坏':'当前没有记录';
 const detail=v=>esc(saveLabel(v))+'<br>相册 '+v.photos.length+' 张　·　'+
   (P.total(v.stock)?P.fish.map((name,i)=>v.stock[i]?name+' × '+v.stock[i]:'').filter(Boolean).join('　'):'鱼篓为空');
 if(cloud&&!otherJourney()){
  const incoming=cloud.pages.trip||cloud.pages.auto||Object.values(cloud.pages)[0];
  const compare=row('book','本机旅程',local?detail(local):'尚未出发',local?action('备份本机整簿',()=>exportBook(show),'teal'):'')+
   row('lamp','候选整簿 · '+Object.keys(cloud.pages).length+' 页',detail(incoming),action('核对各页',()=>otherJourney()?progressFork(back):bookPreview(cloud,show),'blue'));
  const changed=local&&diff.length?'有差异　'+diff.join('、')+'。':'';
  panel('核对进度 · 整簿','book',compare+hint(changed+'先核对各页，再决定是否载入。不会自动覆盖。')+
   actLine(action('保留本机',back,'teal')),back,true);return
 }
 const compare=row('book','本页旅程',local?detail(local):'尚未出发',local?action('导出本页',exportSave,'teal'):'')+
   row('lamp','本机记录'+(card?' · 含待返港的收获':''),disk?detail(card?.next||disk):label,action('重读本机记录',reload,'blue',!disk&&source.state!=='empty'));
 panel('进度有变化','book','<p>另一窗口改过自动记录或临时返航。本页没有覆盖对方。</p>'+compare+
  hint('可以先导出 JSON，或到存档簿另存为手动记录。重读后从标题页选择旅程。')+
  actLine(action('先留在本页',back,'teal'),action('打开存档簿',()=>slots(back),'blue')),back,true)
}
function returnToTitle(){
 if(otherJourney()){progressFork(menu);return}
 if(!review&&!save()){
  if(otherJourney())progressFork(menu);
  else confirmDialog('进度暂存在本页','本机未能保存，可返回暂停菜单先导出存档。回到标题仍可继续，刷新或关页会丢失本页未保存的变化。','暂存并回标题',()=>{dismiss();title()},menu);
  return
 }
 dismiss();title()
}
function readSave(){
 if(review)return;
 if(archive.watch()){saved=null;rescueCard=null;startNotice='';persistent=true}
 soundOn=mixer.options.effects;
 const first=archive.recover();
 if(first.state==='ok'){
  saved=first.value;rescueCard=first.source==='auto'?archive.pending(saved):null;
  if(first.source!=='auto')startNotice='主存档未能读取，已找到第 '+saved.day+' 天的回退记录。'
 }else if(first.state==='corrupt')startNotice='自动进度无法读取。请在存档簿中读取手动存档或导入 JSON。';
 else if(first.state==='blocked'){startNotice='浏览器未允许保存。离开前可在暂停菜单中导出进度。';persistent=false}
}
function save(){
 if(mode==='title'||audience)return true;
 if(mode==='dive')return keepCatch(true);
 if(mode==='harbor')TideMarketCycle.begin(g);
 if(mode==='sail'&&voyage?.state.active)g.passage={...TidePassage.at('onWatch'),
  spot:{zone:portZone,x:g.x,floor:''},sail:voyage.record()};
 saved=JSON.parse(JSON.stringify(g));
 const ok=archive.auto(saved);
 if(ok)desktop.saved(saved);
 if(!ok&&persistent)toast(forkNotice()||'进度暂存在本页。关页前，请在暂停菜单中导出存档。',4800);
 persistent=ok;return ok
}
function switchJourney(value,back){
 if(review)return;
 if(otherJourney()){progressFork(back);return}
 chats.clear();
 const next=P.readProgress(value);
 const hasExisting=archive.load().state==='ok';
 if(mode!=='title'&&!save()&&hasExisting){toast('无法备份当前进度。请先导出存档。',3800);return}
 const ok=archive.auto(next,true);
 if(!ok&&hasExisting){back?.();toast('回退副本未能写入，已保留原来的旅程。',3700);return}
 if(ok&&rescueCard)archive.forget(rescueCard.base);
 rescueCard=null;saved=next;seenUI='';begin(false)
}
const saveLabel=TideArchives.describe;
function chooseCycle(back,branch='king'){
 if(review||demo||!['title','harbor'].includes(mode)||!g.route)return;
 if(otherJourney()){progressFork(back);return}
 if(rescueCard){returnOffer();return}
 const F=TideBonds,chosen=F.jobs[branch];
 const accept=()=>{
  if(otherJourney()){progressFork(back);return}
  if(mode==='harbor'&&!save()){toast('未能备份当前旅程，请先导出整簿。');return}
  const source=P.readProgress(g),newRun=TideMemory.restart(source,branch,P);
  if(!newRun||!archive.beginCycle(source,newRun)){toast('无法保留通关进度，本次没有重开。');return}
  rescueCard=null;saved=newRun;seenUI='';begin(false)
 };
 const cards=F.keys.map(k=>action(F.jobs[k].name,()=>chooseCycle(back,k),k===branch?'gold':'blue')).join('');
 panel('潮汐记忆 · 带着记忆重开','lamp',
  hint('继承鱼种与人物图鉴、纪念墙和港口画册。菜品起价 +10%。鱼货、铜板、装备和主线从头开始。')+
  '<div class="cycle-choice">'+cards+'</div>'+row('book','选定一条已完成的支线 · '+chosen.name,chosen.reward+' · '+chosen.benefit)+
  hint('存档簿保留本次重开前的通关记录，可以一键回退。下次带记忆重开会替换这份备份。')+
  actLine(action('取消',back,'blue'),action('带着记忆重开',accept)),back,true)
}
function restartMenu(){
 const plain=()=>confirmDialog('新的旅程','从老屋门前重新开始？原来的旅程会留在换档备份中，手动记录保持原样。','重新开始',()=>switchJourney(P.newGame(),dismiss),dismiss);
 if(!saved?.route||demo){plain();return}
 panel('新的旅程','sun',row('lamp','潮汐记忆','继承收藏，自选一条支线。',action('带着记忆重开',()=>chooseCycle(restartMenu)))+
  actLine(action('普通新局',plain,'blue'),action('返回',dismiss,'teal')),dismiss,true)
}
function previewOlder(back=dismiss){
 if(review||mode!=='title')return;
 let book;
 try{book=TideSaveBook.previous(edition.older)}catch{}
 if(!book){toast('未找到可接回的旧进度。可从旧版导出后在存档簿中导入。',4300);return}
 bookPreview(book,back)
}
function slots(back=mode==='title'?dismiss:menu){
 if(review||!['title','harbor'].includes(mode))return;
 const again=()=>slots(back);
 const rows=[['one','手动记录一'],['two','手动记录二'],['three','手动记录三'],['dawn','换日备份'],['last','换档前的旅程']];
 let body=otherJourney()?row('lamp','自动保存已暂停','另一窗口改过旅程，请先另存本页。',action('核对进度',()=>progressFork(back),'teal')):'';
 if(mode==='title'&&edition.available())body+=row('book','接回旧版','查看本机旧记录，确认后只复制到横版。',action('预览旧记录',()=>previewOlder(again),'teal'));
 if(!demo&&g.route)body+=row('lamp','潮汐记忆','通关收藏可带进下一周目。',action('带着记忆重开',()=>chooseCycle(again),'teal'));
 if(g.memory){
  const original=archive.load('origin'),valid=original.state==='ok'&&TideMemory.matches(g,original.value,P);
  const undo=()=>{
   const current=archive.load('origin');
   if(!valid||current.state!=='ok'||JSON.stringify(current.value)!==JSON.stringify(original.value)){again();toast('通关记录已更改，请重新核对。');return}
   switchJourney(current.value,again)
  };
  body+=row('lamp','重开前的通关旅程',valid?esc(saveLabel(original.value))+' · 当前旅程会先备份':'请从原设备的整簿备份恢复通关页。',action('一键回退',undo,'gold',!valid))
 }
 for(const [id,label] of rows){
  const slot=archive.load(id),manual=TideArchives.slots.includes(id),ok=slot.state==='ok';
  const unchanged=()=>{
   if(JSON.stringify(archive.load(id))===JSON.stringify(slot))return true;
   again();toast('记录已被另一窗口修改，请重新选择。',3350);return false
  };
  const load=()=>confirmDialog('读取 · '+label,saveLabel(slot.value)+'<br>读取前会备份当前自动进度。手动记录保持原样。','确认读取',()=>{if(unchanged())switchJourney(slot.value,again)},again);
  const store=()=>{
   const commit=()=>{
    if(!unchanged())return;
    if(archive.slot(id,g,slot)){sfx('stamp');again();toast(label+'已保存')}
    else toast('无法写入记录。请用导出存档保存 JSON。',4100)
   };
   if(slot.state==='empty')commit();
   else confirmDialog('写入 · '+label,'准备写入　'+saveLabel(g)+'<br>将替换　'+(ok?saveLabel(slot.value):'现有但无法读取的记录'),'确认写入',commit,again)
  };
  const info=ok?saveLabel(slot.value):slot.state==='corrupt'?'这条记录已损坏，其他记录仍可使用。':slot.state==='blocked'?'暂时无法读取本机记录。':manual?'空白记录':id==='dawn'?'第一次过夜后可回到前一天。':'换档或重新开始后可回退。';
  body+=row(manual?'book':'lamp',label,esc(info),'<span class="slot-buttons">'+(mode==='harbor'&&manual?action('写入',store,ok?'blue':'gold'):'')+action('读取',load,'teal',!ok)+'</span>')
 }
 body+=hint(mode==='title'?'开始游戏后，在码头暂停就能写入手动记录。换设备或路径前可做整簿备份。':'手动记录不会被自动进度覆盖。换日备份保留最近一次过夜前的进度。')+
  actLine(...(saved?[action('导出存档',exportSave,'blue')]:[]),action('整簿备份',()=>exportBook(again),'gold'),action('导入存档',()=>importSave(again),'blue'),action('返回',back,'teal'));
 panel('存档簿','book',body,back,true)
}

function receiptButton(data,back){
 if(!data)return '';
 return action(data.preview?'试算明细':'看小票',()=>TideMealReceipt.show(data,{action,icon,esc,panel},back),'teal sl-open')
}
function receiptHeading(title,data,back){
 return '<div class="sl-paid"><h3>'+title+'</h3>'+receiptButton(data,back)+'</div>'
}
function action(label,fn,cls='gold',off=false){
 const id='b'+(++buttons);buttonActions[id]=fn;
 return '<button type="button" data-job="'+id+'" class="action '+cls+'" '+(off?'disabled':'')+'>'+label+'</button>'
}
const actLine=(...bs)=>'<div class="actions">'+bs.join('')+'</div>';
const taskTip=s=>touchHints()?TidePlayHints.task(s,prefs.compact):s;
const hint=s=>'<div class="hint">'+s+'</div>';
const titleText=()=>P.labels[ch()]+' · '+P.chapterNames[ch()];
const placeName=k=>k==='dive'&&E.overnight(g)?'明早下海':k==='shop'&&!g.shop?'旧灶台':k==='guest'&&g.heart&&g.trial?(g.route?'重温散席':'长桌宴'):k==='ship'&&g.traced&&!g.heart?'锈潮号':places[k].label;
const wallet=()=>icon('coin')+' '+g.coins;
const tool=(id,ico,title)=>'<button class="tool" data-cmd="'+id+'" aria-label="'+title+'" title="'+title+'">'+icon(ico)+'</button>';
const key=s=>'<span class="key">'+s+'</span>';
const row=(ic,title,desc,buttons='')=>'<div class="row">'+icon(ic)+'<div><b>'+title+'</b><small>'+desc+'</small></div>'+buttons+'</div>';
// 可操作层互斥，菜单后的控件不会被触控、键盘或辅助读取误选。
function layer(id){
 if(modalPlayer?.room)modalPlayer.pause();
 modalPlayer=null;soundPanel='';modal=id==='panel';busy=id==='kitchen';serviceMusic=null;
 if(busy)closingMusic=null;
 const covered=modal||busy;
 for(const region of [front,hud,by('swimPad'),canvas])region.inert=covered;
 overlay.inert=!modal;kitchen.inert=!busy
}
function dialogFocus(root=overlay){
 const sheet=root.querySelector('[role="dialog"]');
 if(!sheet)return;
 sheet.tabIndex=-1;sheet.focus({preventScroll:true})
}
function choices(){
 return [...overlay.querySelectorAll('button:not(:disabled),#book-search input,.mix-level input')].filter(btn=>btn.getClientRects().length&&!btn.closest('[hidden],[inert]'))
}
function moveFocus(k){
 const list=choices();if(!list.length)return;
 const current=list.indexOf(document.activeElement);
 if(current<0){
  const button=list.find(b=>b.matches('.action.picked,.action.current,.action.gold'))||list.find(b=>!b.matches('.close'))||list[0];
  button.focus();return
 }
 const rects=list.map(b=>b.getBoundingClientRect());
 const n=TidePad.neighbor(rects,current,k,document.body.classList.contains('turned'));
 if(n!==current)list[n]?.focus()
}
function dismiss(){
 stageWalk=null;cue=null;onPrev=null;
 msg.className='';msg.textContent='';
 layer('game');onEscape=null;onNext=null;overlay.replaceChildren();buttonActions={};releaseInput();seenUI='';refresh();
}
function panel(name,ic,body,back=dismiss,wide=false){
 releaseInput();msg.className='';msg.textContent='';layer('panel');onNext=null;onPrev=null;onEscape=back;
 soundPanel=TideSound.panelScene(name);
 overlay.innerHTML='<div class="shade"><section class="sheet '+(wide?'wide':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(name)+'"><header>'+icon(ic)+esc(name)+'<small>'+(mode==='title'?'':wallet())+'</small>'+(back?'<button class="close" aria-label="关闭" data-cmd="back">'+icon('close')+'</button>':'')+'</header><div class="body">'+body+'</div></section></div>';sprites(overlay);
 const oldMap=overlay.querySelector('.case-map:not(.empty)');
 const section=overlay.querySelector('.case-map');
 if(section){
  const street=section.querySelector('canvas');
  if(street)TideCaseArt.paint(street,activeRecord());
  for(const selector of ['.case-pin .action','.case-buttons .action']){
   overlay.querySelectorAll(selector).forEach((b,i)=>{
    b.setAttribute('aria-keyshortcuts',String(i+1));
    b.setAttribute('aria-pressed',String(Number(section.dataset.focus)===i))
   })
  }
 }
 if(oldMap)oldMap.style.backgroundImage='url("'+TideSeaStory.map.src+'")';
 const current={};
 for(const el of overlay.querySelectorAll('[data-job]'))current[el.dataset.job]=buttonActions[el.dataset.job];
 buttonActions=current;dialogFocus()
}
function say(input,after=()=>{},skip=true,remember=false){
 if(!input?.length){after();return}
 const lines=A.pages(input);
 releaseInput();layer('panel');onEscape=null;onPrev=null;
 const mark=typeof remember==='object'?remember:null;
 let i=remember?clamp(mark?mark.page:g.pendingLine,0,lines.length-1):0;
 const done=()=>{dismiss();after()};
 function draw(){
  if(mark&&mark.page!==i){mark.page=i;save()}
  else if(!mark&&remember&&g.pendingLine!==i){g.pendingLine=i;save()}
  const [name,text,id,index,reply]=lines[i],brief=rehearsal||flashback?false:mark?mark.brief:remember?A.readingBrief(g,prefs.brief):words===TideStory;
  if(mark?.step==='lastTalk'&&movie&&movie.line!==i){
   movie.line=i;movie.speaker=name;movie.began=gameTime;movie.lines=lines.length;
   if(movie.route==='A'&&i===0&&!movie.tin){sfx('tin');movie.tin=true}
  }
  if(mode==='dive'&&dive?.state.openStory===id){dive.state.openPage=i;keepCatch()}
  if(audience==='feast'&&id==='5.3'){cue={id,plate:'banquet',clock:cue?.plate==='banquet'?cue.clock:0,still:prefs.steady}}
  else if(!rehearsal&&(id==='终1'&&index<3&&(mode==='boss'||flashback)||id==='5.3'&&mode==='harbor')){
   const plate=id==='终1'?'storm':'banquet';
   cue={id,plate,clock:cue?.plate===plate?cue.clock:0,still:prefs.steady};
   TidePaint.image(plate)
  }else if(mode==='harbor'&&roomActive&&typeof id==='string'&&id.startsWith('屋-')){
   cue={id,room:id.slice(2),index,clock:cue?.id===id?cue.clock:0,still:prefs.steady}
  }else if(mode==='harbor'&&typeof id==='string'&&/^晚报[ABC][1-6]$/.test(id)){
   const paper=id.slice(2),same=cue?.id===id&&cue.index===index;
   cue={id,paper,index,issue:reply,who:name,still:prefs.steady,clock:same?cue.clock:0};
   if(paper[0]==='A')TidePaint.image('market')
  }else if(mode==='harbor'&&typeof id==='string'&&id.startsWith('羁绊-')){
   const [,bond,act]=id.split('-');
   cue={id,index,bond,act:Number(act),who:name,still:prefs.steady,clock:cue?.id===id?cue.clock:0}
  }else if(mode==='harbor'&&typeof id==='string'&&/^(复兴|节庆)\d$/.test(id)){
   cue={id,index,market:true,who:name,still:prefs.steady,clock:cue?.id===id?cue.clock:0};
  }else if(mode==='harbor'&&typeof id==='string'&&/^转场[1-5]$/.test(id)){
   const same=cue?.id===id&&cue.index===index,n=Number(id.slice(-1));
   cue={id,interlude:n,who:name,index,variant:reply,still:prefs.steady,clock:same?cue.clock:0};
   if(!same&&I.sound[n][index])sfx(I.sound[n][index])
  }else if(typeof id==='string'&&id.startsWith('街坊')){
   cue={short:id.slice(2),index,who:name,reply,still:prefs.steady,clock:0};
  }else if(mode==='harbor'&&(id==='终4'||id==='2.3-隔日')){
   cue={id,index,brief:flashback?false:brief,start:gameTime,still:prefs.steady};scenery.className='harbor day'
  }else if(mode==='harbor'&&['1.1','1.2','1.3','2.3','3.1','3.2','3.2-直说','3.2-圆场','3.2-挪碗','3.3','3.3-送饭','4.4','5.1','5.2'].includes(id)){
   const startLine=cue?.id!==id||cue.index!==index;
   cue={id,index,brief,fish:g.firstFish,still:prefs.steady,began:startLine?gameTime:cue.began};
   if(startLine){
    if(id==='3.1'&&index===(brief?4:8)||id==='3.2-直说'&&index===2)sfx('coin');
    if(id==='3.2-挪碗'&&index===0)sfx('bowl');
    if(id==='3.2-圆场'&&index===1)sfx('tap');
    if(id==='2.3'&&index===(brief?0:3))sfx('stamp')
   }
   if(startLine&&id==='1.2'&&index===0)sfx('tin');
   if(startLine&&id==='1.2'&&index===(brief?4:9))sfx('bowl');
   if(startLine&&id==='1.1'&&index===3)sfx('bell')
  }else if(mode==='harbor'&&TideRepriseArt.extra(id)){
   cue={id,index,extra:true};
   if(id==='3.3-未送')TidePaint.image('wreck')
  }else if(mode==='harbor'&&flashback&&typeof id==='string'&&id.startsWith('52')&&TideReprise.initial(g)){
   cue={id,table:TideReprise.project(g,TideReprise.initial(g))};scenery.className='harbor night'
  }else if(TideSeaStory.active(id)){
   const same=cue?.id===id&&cue.index===index;
   cue={id,index,clock:same?cue.clock:0,brief:flashback?false:brief,still:prefs.steady};
   if(!same&&(id==='4.1'&&index===2||id==='4.2'&&index===(brief?1:2)))sfx('stamp')
  }else cue=null;
  if(rehearsal){rehearsal.id=id;rehearsal.index=index}
  const reading=cue?.paper;
  const strap=reading?'<div class="news-lead"><b>'+L.descriptions[reading[0]].title+'　第 '+cue.issue+' 期</b>'+esc(TideGazette[reading].name)+'</div>':'';
  const controls='<div class="dialog-btns">'+(skip?'<button type="button" class="dlg-btn dlg-skip" data-cmd="skip">跳过</button>':'')+'<button type="button" class="dlg-btn dlg-next" data-cmd="next">下一步</button></div>';
  overlay.innerHTML='<div class="dialogue" data-cmd="next">'+strap+'<div class="dialog minimal" role="dialog" aria-modal="true" aria-label="'+esc(name)+'"><div class="portrait"><canvas width="56" height="56"></canvas></div><span class="name">'+esc(name)+'</span><div class="words" aria-live="polite">'+esc(text)+'</div>'+controls+'</div></div>';
  if(audience&&skip)overlay.querySelector('.dlg-skip').textContent='退出观演';
  portrait(overlay.querySelector('canvas'),name,brief);dialogFocus()
 }
 function next(fast){if(fast&&skip||++i>=lines.length){done();return}draw()}
 onNext=next;onPrev=null;
 draw()
}
function sayChoice({who='你',text='',options=[],aria='对话选择',back=null}){
 releaseInput();layer('panel');onNext=null;onPrev=null;onEscape=back;
 buttonActions={};
 const picks=options.map((opt,idx)=>action('<b>'+esc(opt.label)+'</b>'+(opt.sub?'<small>'+esc(opt.sub)+'</small>':''),opt.run,'dlg-choice '+(opt.tone||(idx?'blue':'gold')))).join('');
 overlay.innerHTML='<div class="dialogue choice-flow"><div class="dialog minimal has-choices" role="dialog" aria-modal="true" aria-label="'+esc(aria)+'"><div class="portrait"><canvas width="56" height="56"></canvas></div><span class="name">'+esc(who)+'</span><div class="choice-body"><div class="words" aria-live="polite">'+esc(text)+'</div><div class="dialog-choices">'+picks+'</div></div></div></div>';
 portrait(overlay.querySelector('canvas'),who);dialogFocus()
}
function markScene(key){if(!g.said.includes(key))g.said.push(key)}
function story(id,after,repeat=false){
 const brief=mode==='harbor'&&!festive?A.readingBrief(g,prefs.brief):prefs.brief;
 const script=brief?TideStory:fullText;
 const ids=(Array.isArray(id)?id:[id]).filter(k=>Object.hasOwn(script,k)&&(!g.said.includes(k)||repeat));
 let remember=false;
 if(mode==='harbor'&&!festive){
  remember=A.queue(g,script,ids,brief,true);
  if(remember)save()
 }
 const lines=ids.flatMap(k=>A.lineGroup(script,k,0,undefined,P.fish[g.firstFish],g.openingPlate));
 // 第一顿独立晚市后走到街心见清运人。旧版已读到 2.3 中途的页码仍按原长段续接。
 const stop=A.lampBreak(g,ids,lines,brief);
 if(remember&&stop>=0){
  say(lines.slice(0,stop),()=>{
   ids.slice(0,-1).forEach(markScene);meetSponsor(null,after)
  },true,remember);
  return
 }
 say(lines,()=>{
  ids.forEach(markScene);A.clearQueue(g);
  // 送饭分支要等船工真正还盒，复盘才可以出现实物。
  if(mode==='harbor'&&ids.includes('3.3-送饭')&&beginInterlude(3,after))return;
  save();after?.()
 },true,remember)
}
function meetSponsor(resume=null,after=chapterCard){
 const opts={brief:false};
 function pitch(){
  lineAt('lamps',A.lineGroup(fullText,'2.3'),()=>{
   markScene('2.3');g.passage=null;
   P.log(g,'街心亮灯，清运人用锈红网扣收起废网');save();after?.()
  },opts)
 }
 if(resume?.step==='lamps'){pitch();return}
 stopAt('square',opts);
 sceneStep({title:'街心的新灯',text:'栈桥上围了一圈人，过去看看谁在点灯。',label:'走近人群',icon:'lamp',x:58.5,y:39.8,stage:{id:'square'},next:pitch})
}
// 一次只呈现当前动作，按 E、空格或点画面中的物件都能继续。
function sceneStep({title,text,label,icon:ic,x,y=46,stage,next,skip,skipLabel='略过本段 »'}){
 dismiss();clearInput();layer('panel');cue=stage||null;
 let completed=false;
 const finish=()=>{if(completed)return;completed=true;dismiss();next()};
 const arrive=()=>{
  if(stage?.id!=='5.1'||prefs.steady||stage.motion){finish();return}
  stageWalk.stop();stageWalk=null;
  const phase=stage.phase||'apron';
  stage.elapsed=0;stage.motion=TideWalk.gesture(phase,0);
  stage.frame=dt=>{
   stage.elapsed+=dt;stage.motion=TideWalk.gesture(phase,stage.elapsed);
   if(stage.motion.end)finish();else meter.value=Math.round(100*stage.motion.p)
  };
  onNext=finish;onEscape=finish;
  overlay.innerHTML='<div class="tour carrying"><b>'+esc(title)+'　·　'+esc(label)+'</b>'+
   '<div class="tour-nav"><progress aria-label="'+esc(label)+'" id="gestureProgress" value="0" max="100"></progress>'+action('继续 E',finish,'blue')+'</div></div>';
  const meter=overlay.querySelector('progress')
 };
 let stand=null;
 if(stage?.waiting&&stage.id==='1.1'){
  const standAt=TideWalk.objects[stage.spot];
  const start=stage.spot?TideWalk.objects[stage.spot-1].stand:[234,159];
  stageWalk=TideWalk.make('room',start,{steady:prefs.steady});
  stand=standAt.stand
 }else if(stage?.id==='square'){
  stageWalk=TideWalk.make('square',[218,233],{steady:prefs.steady});
  stand=[349,233]
 }else if(stage?.id==='3.1'&&stage.visit){
  const son=stage.visit==='son';
  stageWalk=TideWalk.make('relay',[son?319:226,251],{steady:prefs.steady});
  stand=[son?226:412,251];
  if(son)stageWalk.actor.dir=-1
 }else if(stage?.id==='5.1'){
  const key=stage.phase||'apron',from=key==='apron'?226:key==='reach'?321:472;
  stageWalk=TideWalk.make('counter',[from,201],{steady:prefs.steady});
  stand=[TideWalk.seats[key],201];stage.walker=stageWalk.actor;
  if(key==='meal')stage.walker.dir=-1
 }
 const advance=()=>{if(stageWalk&&stand)stageWalk.stepTo(...stand,arrive);else arrive()};
 onNext=advance;onEscape=skip?()=>{dismiss();skip()}:null;
 overlay.innerHTML='<div class="tour '+(stage?.waiting?'tour-room':'')+'"><b>'+esc(title)+'</b><div class="tour-target" style="left:'+x+'%;top:'+y+'%">'+action(label,advance,'gold')+'<i></i></div>'+
  '<div class="tour-instructions">'+icon(ic)+'<span>'+esc(text)+'</span>'+key('E')+'</div></div>'+
  (skip?'<button class="skip" data-cmd="back">'+skipLabel+'</button>':'');
 if(stageWalk){
  const room=stageWalk.actor.kind==='room';
  const tip=room?cueText('左右走动　上下换层　点地面行走','点金色按钮查看 · 点地面走动'):cueText('左右走动　点目标或按 E 走过去','点目标走过去 · 点地面走动');
  overlay.querySelector('.tour').insertAdjacentHTML('beforeend','<div class="walk-tip">'+tip+'</div>');
  const level=overlay.querySelector('.tour>b');
  stageWalk.highlight=()=>{
   const position=stageWalk.placeName(),line=title+'　·　'+position;
   if(level.textContent!==line)level.textContent=line
  };
  stageWalk.highlight();
  stageWalk.click=(px,py)=>{
   const obj=room?TideWalk.objects[stage.spot]:{x:x*6.4,y:y*3.6+(stage?.visit?49:24)};
   if(Math.hypot(obj.x-px,obj.y-py)<35)advance();
   else stageWalk.stepTo(px,py)
  }
 }
 sprites(overlay)
}
// 场景存档保留的是已显示的画面。读档只回到该画面，不重放上一个动作产生的交易。
function stopAt(step,{n=0,route='',brief=prefs.brief}={}){
 if(!TidePassage.matches(g.passage,step,n,route)){
  A.clearQueue(g);
  g.passage=TidePassage.at(step,{n,route,brief,origin:replayFrom})
 }
 save();return g.passage
}
function lineAt(step,lines,after,opts={},skip=true){
 const mark=stopAt(step,opts);
 say(lines,after,skip,mark)
}
function continueScene(sample=null){
 const p=g.passage;
 if(!p)return false;
 replayFrom=p.origin?{...p.origin}:null;
 switch(TidePassage.group(p.step)){
  case 'departure':resumeDeparture(p.plan);break;
  case 'lunch':lunch(p.lunch.choice);break;
  case 'surface':playShort(p.side.id,()=>resumeHarbor(sample),'landed');break;
  case 'shore':{
   const {floor}=p.spot;
   const back=floor?()=>enterHome(false,dismiss,floor):dismiss;
   playShort(p.side.id,p.plan?()=>resumeDeparture(p.plan):p.lunch?()=>{dismiss();walkToSpot('guest',()=>lunch(p.lunch.choice))}:back);
   break
  }
  case 'interlude':playInterlude(p.n,()=>chapterCard(g.afterSale?budgetReceipt:p.n===4?shipyard:p.n===5&&g.afterDive?()=>finishReturn():undefined));break;
  case 'opening':opening(p);break;
  case 'lesson':lesson(g.afterSale?budgetReceipt:undefined,p);break;
  case 'kitchen':resumeKitchen(p.order);break;
  case 'rush':resumeRush(p);break;
  case 'sail':startBoat(p.sail.route,p.sail.slow,p.sail.hints,p.sail);break;
  case 'relay':carryMessage(p);break;
  case 'trace':if(p.step==='traceDock')trace(p);else leaveYard(p);break;
  case 'battle':resumeBattle(p);break;
  case 'sponsor':meetSponsor(p);break;
  case 'feast':feast(p);break;
  case 'ending':
   if(p.step==='choice')chooseEnding(p);
   else if(['caption','credits'].includes(p.step))showEnding(p.route,p);
   else ending(p.route,p);
   break;
  default:return false
 }
 return true
}
function opening(resume=null){
 if(!resume&&prefs.brief){story('1.1');return}
 const steps=[
  ['看看搪瓷盆','屋顶漏雨，先看看水从哪儿来。','shell',19.5,0,2],
  ['试着点火','老灶台能不能用？拧开风门。','dish0',15.5,2,3],
  ['揭开蓝边碗','碗底压着一张纸。拿上字条和钥匙。','relic0',29.5,3,9]
 ];
 const complete=()=>{
  g.passage=null;markScene('1.1');P.log(g,'拿到了旧铜钥匙和奶奶的字条');save();dirty();if(!prefs.compact)toast(touchHints()?'点左上角任务，或点左边「下海」。':'点左上角任务，或按 E 走到栈桥下海。')
 };
 function inspect(n){
  const [,,,,start,end]=steps[n];
  lineAt('object',A.lineGroup(fullText,'1.1',start,end),()=>viewStep(n+1),{n,brief:false})
 }
 function viewStep(n){
  if(n===steps.length){complete();return}
  stopAt('room',{n,brief:false});
  const [label,text,ic,x,start]=steps[n];
  sceneStep({title:'奶奶的老屋　'+(n+1)+' / 3',text,label,icon:ic,x,y:[34,71,82][n],stage:{id:'1.1',index:start===3?2:start,waiting:true,spot:n},
   next:()=>{sfx(['tap','cook','bell'][n]);inspect(n)},
   skip:complete,skipLabel:'直接去码头 »'})
 }
 if(resume?.step==='object')inspect(resume.n);else viewStep(resume?.n||0)
}
function lesson(reward,resume=null){
 const finish=()=>{g.passage=null;markScene('1.3');save();chapterCard(reward)};
 if(!resume&&prefs.brief){story('1.3',finish);return}
 const last=()=>lineAt('learned',A.lineGroup(fullText,'1.3',9),finish,{brief:false});
 const practice=()=>{
  dismiss();layer('kitchen');clearInput();msg.className='';
  const exit=()=>{layer('game');kitchen.replaceChildren();clearInput();dirty()};
  createKitchen({root:kitchen,steady:prefs.steady,relaxed:prefs.relaxed,dish:0,fish:0,guest:{id:'chef',name:'老摊主',request:'练手的鱼我出，清淡些。',fav:'light'},sound:sfx,
   practice:resume?.practice,onPractice:p=>{if(g.passage?.step==='board'){g.passage.practice=p;save()}},
   onDone:()=>{exit();last()},onCancel:()=>{exit();finish()}})
 };
 const board=()=>{
  stopAt('board',{brief:false});
  sceneStep({title:'隔壁面摊　·　偷师',label:'跟着划三刀',text:'老摊主提供练习用鱼。试试切菜、火候和调味，不扣库存。',icon:'dish0',
   x:51,y:41,stage:{id:'1.3',index:5},next:practice,skip:last,skipLabel:'略过练习 »'})
 };
 if(resume?.step==='learned')last();
 else if(resume?.step==='board'){if(resume.practice)practice();else board()}
 else lineAt('lesson',A.lineGroup(fullText,'1.3',0,9),board,{brief:false})
}
// 正常进入时只播一次。跳过、读档与手记回看共用相同的条件版本。
function playInterlude(n,after){
 const part=I.scene(g,n);
 lineAt('interlude',part.lines,()=>{g.passage=null;save();after?.()},{n,brief:false})
}
function beginInterlude(n,after){
 if(!I.record(g,n,P.cost))return false;
 if(prefs.brief)return false;
 playInterlude(n,after);return true
}
let reviewIntro=null;
function chapterCard(after){
 if(demo&&TideProgram.demoEnd(g)){demoFinish();return}
 const n=ch(),intro=reviewIntro;
 reviewIntro=null;
 if(g.chapterShown===n||n===6){after?.();return}
 if(!intro&&g.chapterShown===n-1&&n>0&&beginInterlude(n,()=>chapterCard(after)))return;
 if(n===0)TidePaint.image('kitchen');
 if(n===4)TidePaint.image('storm');
 if(n===5)TidePaint.image('banquet');
 g.chapterShown=n;save();layer('panel');clearInput();onEscape=null;
 overlay.innerHTML='<button class="chapter illustrated" data-cmd="next"><canvas aria-hidden="true" width="1344" height="756"></canvas><div class="chapter-copy"><span>'+(intro?.label||P.labels[n])+'</span><h2>'+(intro?.name||P.chapterNames[n])+'</h2><span>点击继续 ▸</span></div></button>';
 TidePaint.paint(intro?.art||TidePaint.chapters[n],overlay.querySelector('canvas'));
 onNext=()=>{dismiss();after?.()}
}
function confirmDialog(t,body,label,ok,back=dismiss){
 panel(t,'shell','<p>'+body+'</p>'+actLine(action('返回',back,'blue'),action(label,ok,'gold')),back)
}
let reviewExtra=false,reviewRun=false,reviewSet=null;
function extraPlaytests(group,part=0){
 reviewSet={group,part};
 const section=review.harborStarts[group],list=section.list.slice(part*6,part*6+6);
 const back=()=>{reviewSet=null;checkpoints()};
 const select=i=>{const n=part*6+i;saved=section.load(n,P);begin(false,section.list[n].open)};
 const controls=[['H',0,'深潜和后院'],['H',1,'人物和船班'],['D',0,'小事 · 上'],['D',1,'小事 · 下'],['S',0,'新局 · 上'],['S',1,'新局 · 下']];
 const tabs=controls.map(([key,n,label])=>action(label,()=>extraPlaytests(key,n),key===group&&part===n?'gold':'blue')).join('');
 const rows=list.map(({ic,label,note},i)=>{
  const tag=group+String(1+i+part*6).padStart(2,'0');
  return action('<span class="ex-digit">'+(i+1)+'</span>'+icon(ic)+'<div><b>'+tag+'　'+esc(label)+'</b><small>'+esc(note)+'</small></div>',()=>select(i),i<2?'teal':'blue')
 }).join('');
 panel('续玩选关　·　'+review.entry.names[group],'lamp','<div class="rv-panel ex-ports"><div class="ex-tabs">'+tabs+'</div><div class="review-grid">'+rows+'</div>'+
  '<div class="ex-base"><span>← → 换页　·　按 1 至 6 进入，回码头按 Esc 可换场</span>'+action('返回分章',back,'blue')+'</div></div>',back,true);
 modalPlayer={pause(){},tick(){},keydown(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return false;
  if(/^Digit[1-6]$/.test(e.code)){if(!e.repeat)select(+e.code.at(-1)-1);return true}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   const i=(controls.findIndex(([k,n])=>k===group&&n===part)+(e.code==='ArrowRight'?1:controls.length-1))%controls.length;
   if(!e.repeat)extraPlaytests(...controls[i]);return true
  }
  return false
 }}
}
function openSample(id){
 if(!review||!id)return;
 if(id==='walk-rod'){
  moveGate('west',-1);g.strand.x=Coast.area('west').spots.find(v=>v.id==='rod').x;beach().act('use');return
 }
 if(id==='walk-calendar'){marketPlan();return}
 if(['walk-score','walk-galley','walk-relay'].includes(id)){
  P.evening(g,'night');dirty();
  if(id==='walk-score')rushIntro();else if(id==='walk-galley')stall();else pastime('relay',stall);
  return
 }
 if(id==='walk-shore'){moveGate('west',-1);pastime('shore');return}
 if(id==='walk-home'){enterHome();return}
 if(id==='walk-west'||id==='walk-east'){moveGate(id.slice(5),id==='walk-west'?-1:1);return}
 if(id==='walk-afterdark'){P.evening(g,'night');moveGate('east',1);return}
 if(id==='walk-post'||id==='walk-reef'){
  portZone='dock';g.x=142;dir=1;dismiss();dirty();
  launchSequence(id==='walk-post'?'B':'C',-1,true);return
 }
 if(id==='walk-atlas'){deepBook(dismiss,'book',4);return}
 if(['walk-quay','walk-launch','walk-sea','walk-drift','walk-hunt'].includes(id)){
  portZone='dock';g.x=142;dir=1;dismiss();dirty();
  if(id==='walk-launch')launchSequence('D',-1,true);
  if(['walk-sea','walk-drift','walk-hunt'].includes(id))enterWater('D',-1);
  if(id==='walk-drift')runMap();
  if(id==='walk-hunt'){dive.equipWeapon(2,false);diveUI();huntGuide(()=>diveChart())}
  return
 }
 const jump={fish:()=>deepBook(dismiss,'book',23),box:()=>deepBook(dismiss,'box'),medals:()=>deepBook(dismiss,'medals'),
  festival:()=>renewal(dismiss,'celebrate'),garden:()=>renewal(dismiss,'garden'),stories:()=>bondBook(dismiss,'stories'),
  cat:()=>bondBook(dismiss,'cat'),keeper:()=>bondBook(dismiss,'keeper'),visitors:()=>visitorBook(),
  tickets:()=>visitorBook(dismiss,0,null,true),daily:()=>streetBook(),album:()=>streetBook(dismiss,true)};
 jump[id]?.()
}
function realPlaytests(){
 const later=reviewRun==='after'&&!!review.runs.after,shelf=later?review.runs.after:review.runs;
 const start=i=>{saved=shelf.load(i,P);begin(false)};
 const back=()=>{reviewRun=false;checkpoints()};
 const rows=shelf.list.map(({ic,label,note,day,coins,stock},i)=>{
  const tag='<small>'+esc(note)+'</small>';
  const stats='第 '+day+' 天 · '+coins+' 枚 · '+stock+' 尾';
  return action(icon(ic)+'<div><b>'+esc(label)+'</b>'+tag+'<small>'+stats+'</small></div>',()=>start(i),i===3||i===4?'gold':i>6?'teal':'blue')
 }).join('');
 const flip=()=>{reviewRun=later?true:'after';realPlaytests()};
 const intro=later?'接着上一页的「邮路收摊」继续。从第六天到第十四天，所有记录来自同一局。':'前七个节点来自同一局。最后两个来自先安家、留店的另一局。';
 panel(later?'实测旅程 · 通关以后':'接手实测旅程','book','<p class="review-intro">'+intro+'</p><div class="review-grid played">'+rows+'</div>'+
  '<div class="review-bottom"><small>接手后可改选，只在本页生效。</small>'+(review.runs.after?action(later?'← 主线旅程':'通关以后 →',flip,'blue'):'')+action('返回选关',back,'teal')+'</div>',later?flip:back,true)
}
function checkpoints(){
 if(reviewSet)return extraPlaytests(reviewSet.group,reviewSet.part);
 if(reviewRun&&review.runs)return realPlaytests();
 const start=i=>{reviewIntro=review.entry?.intro(i);saved=review.make(i,P);begin(false)};
 const items=review.list.map(([ic,n,label,desc],i)=>
 (i>=12)===reviewExtra?action(icon(ic)+'<div><b>'+n+'　'+label+'</b><small>'+desc+'</small></div>',()=>start(i),i===6||i===12?'gold':i===9||i===10?'teal':'blue'):'').join('');
 panel('潮汐夜市 · '+(reviewExtra?'专项验收':'分章验收'),'book','<div class="review-grid">'+items+'</div>'+
 '<div class="review-bottom"><small>临时试玩</small>'+action('续玩选关',()=>extraPlaytests('H'),'gold')+(review.runs?action('接手实测旅程',()=>{reviewRun=true;realPlaytests()},'blue'):'')+action(reviewExtra?'← 分章验收':'专项验收 →',()=>{reviewExtra=!reviewExtra;checkpoints()},'teal')+(review.entry?.desk?action('试玩导航',review.entry.desk,'blue'):'')+'</div>',null,true)
}

function auditorium(){
 if(mode!=='title'||review||demo||audience)return;
 const leave=()=>{audience='';rehearsal=null;dismiss();title()};
 const playBattle=()=>{
  audience='battle';front.replaceChildren();
  modalPlayer=TideReelUI.open(TideProgram.showBattle(),{name:'锈潮号 · 只读观演',back:leave,panel,close:'退出观演'})
 };
 const playFeast=()=>{
  const show=TideProgram.showTable(saved,fullText);
  audience='feast';front.replaceChildren();rehearsal=show;
  scenery.className='harbor night';TidePaint.image('banquet');sfx('bell');say(show.lines,leave)
 };
 panel('看故事 · 只读观演','book',row('anchor','锈潮号终战','机械臂、拖网锁扣、排污核心。可切关或慢放。',action('看终战',playBattle))+
  row('bowl','长桌宴 · 一条鱼，两碗面',saved?.route?'沿用你的席间来客。':'演出示例，不影响日后选择。',action('看长桌宴',playFeast,'teal'))+
  hint('含后续剧情。观演不计成绩，不会存档，随时可退出。')+actLine(action('回标题',leave,'blue')),leave,true)
}
function demoFinish(){
 if(!demo||!TideProgram.demoEnd(g))return;
 const leave=()=>{dismiss();title()};
 const show=()=>panel('试玩结束 · 第二章','lamp',row('bowl','第一桌已上菜','导出整簿后，在完整版的存档簿导入，可从第三章继续。')+
  actLine(action('导出整簿',()=>exportBook(show)),action('回标题',leave,'blue')),leave,true);
 show()
}
function title(){
 audience='';rehearsal=null;cue=null;
 voyage=null;crossing.cancel();clearCurtain();resetRoom();tired=false;
 hud.classList.remove('descending');
 clearInput();seenUI='';movie=null;mode='title';g=saved||P.newGame();scenery.className='title';hud.innerHTML='';festive=false;overlay.innerHTML='';layer('game');onNext=null;onEscape=null;
 if(review){front.replaceChildren();checkpoints();return}
 const prior=!saved&&edition.available();
 const savedAt=!saved?'':rescueCard?'有一趟下潜尚未返港':TideHomeward.label(g.afterDive)||TidePassage.position(g,P)||Coast.area(g.strand?.side)?.title||P.chapterNames[ch()];
 const long=[...savedAt].reduce((width,ch)=>width+(/[\x00-\x7f·]/.test(ch)?.58:1),0)>12.5;
 front.innerHTML='<div class="logo"><h1>潮汐<span>夜市</span></h1><p>TIDAL NIGHT MARKET</p></div>'+
  '<div class="corner">'+tool('preferences','shell','操作设置')+tool('slots','bag','存档簿')+tool('sound',soundOn?'sound':'mute','音效开关')+tool('full','full','全屏')+'</div>'+
  '<div class="titlemenu"><button class="action gold" data-cmd="play">'+icon(saved?'lamp':'bowl')+(saved?'继续旅程':'开始旅程')+'</button>'+
  (saved?'<button class="action blue" data-cmd="new">'+icon('sun')+(saved.route?'新局 · 潮汐记忆':'新的旅程')+'</button>':
   prior?'<button class="action blue" data-cmd="previous-book">'+icon('book')+'接回旧版</button>':'')+
  '<div class="title-support"><button class="action blue" data-cmd="help">'+icon('book')+'玩法手册</button>'+
  (demo?'':'<button class="action teal" data-cmd="watch">看故事</button>')+'</div></div>'+
  (saved?'<div class="titlehint saved-place"><span>第 '+g.day+' 天</span><b'+(long?' class="narrow-note"':'')+'>'+esc(savedAt)+'</b></div>':
    prior?'<div class="titlehint saved-place">横版单独存档，旧版保留</div>':
    '<div class="titlehint" style="top:44.5cqw">'+cueText('按 Enter 启程','点金色按钮启程')+'</div>')+
  (TideAudioAssets.theme?'<button class="title-song" data-cmd="theme" aria-label="主题曲《潮灯海风》与声音设置"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h4V2h5v10h-1v1h-3v-1H9v-2h1V9h2V5H9v1H7v7H6v1H3v-1H2v-2h1v-1h2Z"/></svg>潮灯海风<span>›</span></button>':'')+
  '<div class="titlefoot">潮汐夜市　·　'+(demo?'横版两章试玩':'横版沿岸')+'</div>';
 sprites(front);view.title(gameTime);if(startNotice){toast(startNotice,5200);startNotice=''}
}
function placeInPort(landed){
 shore=null;
 const p=g.passage;
 if(Coast.active(g)){
  if(!landed&&!g.afterSale&&!g.afterDive&&!p&&!g.pending.length){portZone=Coast.parent(g);tired=false;return}
  Coast.leave(g)
 }
 if(g.afterSale){portZone='market';tired=false;return}
 if(p?.step==='waterShort'||g.afterDive)landed=true;
 if(['departure','shoreShort','singleStove','doubleStove','onWatch','lunchPick'].includes(p?.step)&&p.spot){
  portZone=p.spot.zone;g.x=p.spot.x;tired=false;return
 }
 const place=SP.arrival(objective()[0],landed,g);
 portZone=place.zone;g.x=place.x;tired=place.tired;
 if(landed)dir=1
}
function begin(fresh,sample=null,landed=false){
 if(mode==='title'&&otherJourney()){progressFork(dismiss);return}
 chats.clear();
 if(!fresh&&rescueCard&&mode==='title'){returnOffer();return}
 resetRoom();tired=false;
 dismiss();front.innerHTML='';g=fresh?P.newGame():JSON.parse(JSON.stringify(saved));
 H.finishHome(g);TideStreet.schedule(g);TidePaint.image('market');TidePaint.image('kitchen');
 placeInPort(landed);
 replayFrom=null;movie=null;festive=false;mode='harbor';fade();dirty();save();sfx('bell');
 if(demo&&TideProgram.demoEnd(g)&&!g.pending.length&&!['square','lamps'].includes(g.passage?.step)){demoFinish();return}
 if(!continueScene(sample))resumeHarbor(sample)
}
function resumeHarbor(sample=null){
 const play=()=>chapterCard(()=>{if(!g.said.includes('1.1')&&!g.sold&&!g.visits)opening();else if(g.feast&&!g.route)chooseEnding();else if(sample)openSample(sample)});
 const brief=A.readingBrief(g,prefs.brief);
 g.pending=TideLanding.withComparison(g,g.pending,brief);
 const resume=A.resumeList(g,brief?TideStory:fullText,g.pending);
 if(g.afterDive){
  const next=()=>followReturn();
  if(resume.length)story(resume,next);else{A.clearQueue(g);next()}
  return
 }
 if(g.afterSale){
  const {old}=TidePierBudget.receipt(g,P);
  const finish=()=>old===1?chapterCard(budgetReceipt):budgetReceipt();
  if(resume.length)story(resume,finish);
  else if(old===1&&!g.said.includes('1.3'))lesson(budgetReceipt);
  else{A.clearQueue(g);finish()}
  return
 }
 if(!resume.length&&g.sold>=2&&!g.said.includes('1.3')&&!g.served){lesson(play);return}
 if(!resume.length){A.clearQueue(g);play();return}
 story(resume,()=>{
  if(resume.includes('3.2')&&!g.family){familyChoice(brief);return}
  if(g.family&&!g.gift&&resume.includes('3.2-'+g.family)){morning(()=>story('3.3',lunch));return}
  if(resume.includes('3.3')&&g.family&&!g.gift){lunch();return}
  if(resume.includes('2.1')&&!g.firstBuild){home();return}
  if(resume.includes('4.4')&&!g.traced&&g.king&&g.lit&&g.letter&&g.buckle&&g.rescued){confirmTrace();return}
  play()
 })
}
function menu(){
 const atSea=mode==='sail'&&voyage?.state.active;
 if(atSea)save();
 if(mode==='guide'){guidePause();return}
 const context=drill?'锈潮号演练　·　'+Dr.titles[drill.index]+'　·　'+(drill.relaxed?'舒缓':'标准')+'　'+Dr.clock(drill.ms+Math.round((boss.state.clearedAt??boss.state.time)*100)*10):titleText()+'　/　第 '+g.day+' 天';
 const message=forkNotice()||(drill?'计时已暂停。退出演练不会留下未完成的成绩。':review?'分章验收仅用临时进度。在码头可返回选关。':atSea?(persistent?'已记下船位。撤回码头或回老屋会放弃这班。':'船位仅存本页，关页前请导出存档。'):mode==='boss'?'暂停时战斗停止。退出后从本阶段开始。':mode==='dive'?(rescueBase&&!rescueWarned?'暂停时不消耗氧气。意外关页后，可在标题页选择带回本趟收获。':'暂停时不消耗氧气。请先返港再离开。'):persistent?'在码头自动保存。':'本页未能保存，请先导出。');
 const routeNote=atSea?'<p class="em">'+TideSailLog.label(g.passage.sail)+'　船体 '+voyage.state.hp+' / 4</p>':mode==='dive'&&dive?.state.hand?'<p class="em">手抛网　·　网圈和鱼群都已暂停</p>':mode==='dive'&&dive&&(courseId||supplyRun||netRun||gearRun)?'<p class="em">保留航向　·　'+esc(heldRoute(dive.state))+'</p>':'';
 panel('暂停','anchor','<p>'+context+'</p>'+routeNote+actLine(action('回到游戏',dismiss),action('回到老屋',()=>returnHomeFromAny(),'teal'),action('玩法手册',()=>help(menu),'blue'))+actLine(action(soundOn?'关闭音效':'开启音效',()=>{toggleSound();menu()},'blue'),action('全屏切换',fullscreen,'blue'),action('航海手记',()=>book('goal',menu),'blue'),action('操作设置',()=>preferences(menu),'blue'))+
 (mode==='harbor'?actLine(...(review?[]:[action('存档簿',()=>slots(menu),'teal'),action('导出存档',exportSave,'blue')]),action(review?'返回分章验收':otherJourney()?'核对进度':'保存并回标题',returnToTitle,otherJourney()?'red':'teal')):actLine(action(drill?'结束演练':'撤回码头',()=>{dismiss();if(dive)surface('manual');else if(voyage)leaveBoat();else retreat()},'red'),
  ...(atSea?[action('看船位',boatWatch,'teal'),...(review?[]:otherJourney()||!persistent?[action('导出存档',exportSave,'blue')]:[action('保存并回标题',returnToTitle,'teal')])]:[]),
  ...(mode==='boss'&&boss?[action('走位示范',()=>tactic(boss.state.stage,menu,'返回暂停'),'teal'),reviewDamage(menu,'返回暂停')]:[])))+hint(message),dismiss,!!atSea)
}
// 手册里的六项练习与主游戏不共用进度、计时和按键状态。
const Manual=TideManual;
function help(back=dismiss,id=Manual.current(mode,g,dive?.state),focus=false){
 const page=Manual.lookup(id),index=Manual.pages.indexOf(page);
 const again=()=>help(back,page.id);
 const nav=Manual.pages.map((p,i)=>action('<small>'+(i+1)+'</small>'+icon(p.icon)+p.label,()=>help(back,p.id,true),p===page?'picked':'blue')).join('');
 const lines=page.lines.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');
 const trial=page.trial?action(page.trial,()=>lessonStart(page,again),'gold demo-start'):'<div class="help-folio">'+page.label+'　·　0'+(index+1)+' / 09</div>';
 panel('玩法手册','book','<div class="help-book"><nav aria-label="手册目录">'+nav+'</nav>'+
  '<section><canvas width="640" height="360" aria-hidden="true"></canvas><h2>'+page.title+'</h2><p>'+page.lead+'</p>'+trial+'</section>'+
  '<dl>'+lines+'</dl></div>'+
  '<div class="help-rail"><span>'+(page.trial?'练习不扣鱼货，不改变进度':'数字 1 到 9 选页　·　按 ? 打开或合上手册')+'</span>'+
  action('查玩法 /',()=>searchHelp(again),'blue help-search')+(mode==='title'?action('导入存档',()=>importSave(again),'blue'):'')+action('知道了',back,page.trial?'teal':'gold')+'</div>',back,true);
 const selected=overlay.querySelector('.help-book nav .picked');
 selected.setAttribute('aria-current','page');
 if(focus)(overlay.querySelector('.demo-start')||selected).focus({preventScroll:true});
 Manual.illus(overlay.querySelector('.help-book section canvas'),page,deep)
}
function searchHelp(back=dismiss,state={query:'',group:0,id:''}){
 const again=()=>searchHelp(back,state);
 const ctx={mode,g,canContinue:mode==='title'&&!!saved,rescue:!!rescueCard,atSea:mode==='sail'&&!!voyage?.state.active,escorting:mode==='guide'&&!!guiding&&!guiding.state.done,
  haul:mode==='dive'&&dive?P.total(dive.state.bag):0,experience:dive?.state.xp??g?.xp,current:Manual.current(mode,g,dive?.state),review:!!review,inNet:!!dive?.state.hand,
  available:new Map(TidePortMenu.headings(g).flatMap(group=>group.items.map(it=>[it.key,it]))),
  supply:TideCounter.demand(g).some(Boolean)};
 const run=(to,row,goal)=>{
  const commands={
   continue:()=>{if(mode==='title'&&saved&&!review)begin(false)},watch:boatWatch,fryChart:()=>fryChart(again),
   page:()=>help(again,row.page),try:()=>lessonStart(Manual.lookup(row.page),again),archive:()=>slots(again),
   prefs:()=>preferences(again),dock:()=>dockMenu('',again),dawn:()=>morningPlan(again),week:()=>tideWeek(again),prep:()=>renewal(again,'prep'),supper:()=>supperList(again),crew:()=>crewOrderDesk(again),
   bench:()=>go('guest'),
   reach:()=>{
    if(mode!=='harbor')return;
    if(['1A','1B','1C'].includes(goal)){if(NN.offer(g,goal))walkShort(goal);else again();return}
    if(goal==='home'){budgetVisit({place:'house'});return}
    if(goal==='chef'||goal==='shop'){go(goal);return}
    if(!['dive','saveForShop'].includes(goal))return;
    const leave=()=>goal==='dive'?go('dive'):budgetVisit(null,{id:'shop',keep:true});
    if(E.overnight(g)&&(!prefs.farewell||!NN.farewell(g,'dive').length))
     confirmDialog('明早下海','现在是第 '+g.day+' 天。休息一晚，第 '+(g.day+1)+' 天清晨从栈桥出发。','明早下海',leave,again);
    else leave()
   },
   provision:()=>mode==='harbor'?provisionDesk(again):supplyDesk(again),
   upgrade:()=>gearPlan(goal,again),budget:()=>mode==='dive'?diveBudget(again,goal):quoteAtPier(goal),meet:()=>agenda('meet',0,again),
   evidence:()=>book('clues',again),recipe:()=>book('cook',again),ending:()=>book('ending',again),
   street:()=>streetBook(again),visitors:()=>visitorBook(again),friends:()=>bondBook(again),renewal:()=>goal==='buzz'||goal==='research'?buzz(again,-1,goal==='research'?3:0):renewal(again,goal||'plan'),deep:()=>deepBook(again,goal||'book'),trade:()=>deepBook(again,'trade',/送礼/.test(state.query)?3:/降价/.test(state.query)?4:0),album:()=>book('album',again),portrait:()=>pierCam.open(g,again),fish:()=>schoolBook(0,dive.state.zone,again),
   trace:()=>{TideDiveLog.watch(dive.state,dive.elapsed);showTrace(TideDiveLog.close(dive.state,'live'),dive.state.zone,again,'live','返回查找')},
   nav:()=>diveChart(again),clean:()=>salvageDesk(undefined,undefined,again),tactic:()=>tactic(boss.state.stage,again,'返回查找')
  };
  if(to==='H'&&Number.isInteger(goal)&&mode==='harbor')journey(goal,again);
  else if(Object.hasOwn(commands,to))commands[to]();
  else if(!dockShortcut(to,again))again()
 };
 TideGuideUI.open({state,ctx,panel,icon,sprites,run,back})
}
function lessonStart(page,back){
 const id=page.id;
 if(!page.trial)return;
 if(id==='fight')return rescueLessons(back);
 const done=(title,line)=>{
  panel('练习结果','book','<div class="lesson-result">'+icon(page.icon)+'<h2>'+title+'</h2><p>'+line+'</p></div>'+
   hint('练习结束。旅程、鱼货、钱和经验都保持原样。')+
   actLine(action('再练一次',()=>lessonStart(page,back)),action('回手册',back,'teal')),back)
 };
 if(id==='net'||id==='dive'){waterPractice(id,back,done);return}
 const finish=()=>{kitchen.replaceChildren();layer('game');releaseInput()};
 dismiss();layer('kitchen');
 if(id==='cook'){
  createKitchen({root:kitchen,steady:prefs.steady,relaxed:prefs.relaxed,dish:0,fish:0,guest:{id:'chef',name:'老摊主',request:'练手的鱼我出，清淡些。',fav:'light'},sound:sfx,
   onCancel:()=>{finish();back()},onDone:result=>{
    finish();
    const rating='★'.repeat(result.quality)+'☆'.repeat(3-result.quality);
    done(rating+'　葱香煎鱼',(result.taste==='light'?'清淡正合口味。':'老摊主要清淡，调味时选 1。')+(result.quality===3?'这次起锅时机刚好。':'等指针进入绿色区域再起锅。'))
   }});
  kitchen.querySelector('.kt-title').prepend('练习　');
  return
 }
 const game=Manual.pans(P,TideLedger,TideRush,prefs.relaxed);
 createTideRush({root:kitchen,game,steady:prefs.steady,sound:sfx,onPay:()=>{},onFinish:state=>{
  finish();const n=state.receipts.length;
  if(!n){back();return}
  const good=state.receipts.filter(r=>r.good).length;
  done('双灶　·　上菜 '+n+' / 2','火候和口味都对的有 '+good+' 份。'+(state.pairs?'双锅齐出。':good===2?'再试试让两份好菜接连出锅。':'看两边客单的口味，绿区起锅。'))
 }});
 kitchen.querySelector('.rs-board span').textContent='双灶练习';
 kitchen.querySelector('.rs-back p:nth-of-type(2)').textContent='这里只是练习。可以继续或提前结束，不扣鱼、不收钱。'
}
function rescueLessons(back,caller='回手册'){
 const options={bg:deep,steady:prefs.steady,relaxed:prefs.relaxed,notify:sfx};
 const pick=()=>rescueLessons(back,caller);
 const practice=(id,slow=false,assist=true)=>{
  const done=r=>{
   const giant=id==='giant',part=giant?'枚网扣':'道尾链';
   const summary='场内用时 '+r.seconds.toFixed(1)+' 秒　·　碰撞 '+r.bumps+' 次　·　余氧 '+r.air+'%';
   const tip=r.bumps?(giant?'头灯亮起后就横向躲开冲撞路线。':'在尖刺张开前退到红圈外。'):
    r.missed?'露出绿色标记时再按出招。':r.win?(r.assist?'没有撞上。可以关掉提示再挑战一次。':'没有撞上。你已经能自己判断时机了。'):
    r.assist?'先按 F 靠近，遇到危险再按 F 闪开。':'按 G 开启提示，跟着浅蓝光圈练一遍。';
   panel(r.win?r.name+'脱困':'练习氧气用尽','net',
    row(giant?'lamp':'net','解开 '+r.hits+' / 3 '+part+'　·　'+r.rounds+' 轮',summary)+
    '<p>'+tip+'</p>'+hint('本次只作练习，原旅程的氧气、鱼货和任务进度不变。')+
    actLine(action('再练一次',()=>practice(id,r.slow,r.assist)),action('换目标',pick,'teal'),action(caller,back,'blue')),pick)
  };
  modalPlayer=TideRescueLessonUI.open(id,{panel,back:pick,done,options:{...options,slow,assist}})
 };
 TideRescueLessonUI.select({panel,action,back,start:practice,options,enabled:prefs.rescue,
  toggle:()=>{prefs.rescue=!prefs.rescue;applySettings();pick()}})
}

function waterPractice(id,back,done){
 const hand=id==='net';
 const demo=Manual.water(id,deep,prefs.relaxed,prefs.steady,sfx);
 const keys=new Set();
 let t0=performance.now(),raf=0,closed=false,pointer=null;
 const pause=v=>{keys.clear();pointer=null;demo.pause(v);t0=performance.now();draw()};
 const fire=()=>{if(!demo.paused){demo.fire();draw()}};
 function stop(){
  if(closed)return;
  closed=true;cancelAnimationFrame(raf);
  window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up,true);
  window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hidden)
 }
 const close=()=>{stop();back()};
 function result(){
  const r=demo.result;
  stop();if(!r.count){done(r.expired?'练习时间到':'这网空了',hand?'把网圈移到鱼身上，网沿变金再收。':'点一尾近处的鱼，等它亮起再收网。');return}
  const line=r.bag.map((n,i)=>n?P.fish[i]+' × '+n:'').filter(Boolean).join('　');
  done('这一网捞到 '+r.count+' 尾',line+'。'+(hand?cueText('正式下海时可按 Q 筛选鱼种。','正式下海时可点鱼种筛选。'):cueText('正式下海按 R 返港，去隔壁面摊交货。','正式下海时点返港，去隔壁面摊交货。')))
 }
 const how=hand?'拖网圈或用方向键对准鱼。先抛网，网沿变金再收网。':'点一尾鱼追上去，或用方向键游近。等它亮起来再收网。';
 panel(hand?'浅海练习　·　手抛网':'浅海练习　·　第一网','net','<div id="water-lesson">'+
  '<canvas width="640" height="360" aria-label="练习水域"></canvas><section><b id="lesson-status" aria-live="polite"></b><p>'+how+'</p>'+
  action('<span id="lesson-fire"></span>',fire,'gold try-net')+action('<span id="lesson-pause">暂停 P</span>',()=>pause(!demo.paused),'blue lesson-pause')+
  action('回手册',close,'teal')+'<small><span id="lesson-air"></span>　·　只练习</small></section></div>',close,true);
 const board=by('water-lesson'),sea=board.querySelector('canvas'),context=sea.getContext('2d');
 const button=board.querySelector('.try-net'),label=by('lesson-fire'),status=by('lesson-status'),pauseText=by('lesson-pause');
 const set=(el,x)=>{if(el.textContent!==x)el.textContent=x};
 function draw(){
  if(closed)return;
  demo.draw(context);
  const h=demo.s.hand;
  button.disabled=demo.paused||!!demo.s.cooldown||!!h?.queued;
  board.classList.toggle('net-wide',!!h?.glow);
  board.classList.toggle('paused',demo.paused);
  set(label,(touchHints()?'':'空格　')+(h?.phase==='aim'?'抛出':'收网'));
  set(by('lesson-air'),'氧气 '+Math.ceil(demo.s.oxygen)+'%');
  set(status,demo.hint());set(pauseText,(demo.paused?'继续':'暂停')+(touchHints()?'':' P'))
 }
 const controls=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
 function blur(){if(!closed)pause(true)}
 function hidden(){if(document.hidden)blur()}
 function down(e){
  if(e.ctrlKey||e.altKey||e.metaKey||closed||!board.isConnected)return;
  const key=e.code;
  if(![...controls,'KeyP','Space','KeyE'].includes(key))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(key==='KeyP')return pause(!demo.paused);
  if(demo.paused)return;
  if(key==='Space'||key==='KeyE')return fire();
  keys.add(key)
 }
 function up(e){keys.delete(e.code)}
 const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
 function tick(now){
  if(!board.isConnected){stop();return}
  const dt=Math.min(.075,Math.max(0,(now-t0)/1000));t0=now;
  if(!demo.paused){
   demo.step(dt,{dx:axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft'),dy:axis('KeyS','ArrowDown')-axis('KeyW','ArrowUp')});
   if(demo.result){result();return}
   draw()
  }
  raf=requestAnimationFrame(tick)
 }
 function point(e){
  if(pointer!==e.pointerId)return;
  const p=TidePad.point(e,sea);
  demo.click(640*p.x,360*p.y);draw()
 }
 sea.onpointerdown=e=>{
  if(pointer!==null||demo.paused||!TidePad.capture(e,sea))return;
  e.preventDefault();pointer=e.pointerId;point(e)
 };
 sea.onpointermove=e=>{if(hand)point(e)};
 sea.onpointerup=sea.onpointercancel=sea.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=null};
 window.addEventListener('keydown',down,true);window.addEventListener('keyup',up,true);
 window.addEventListener('blur',blur);document.addEventListener('visibilitychange',hidden);
 draw();raf=requestAnimationFrame(tick)
}

function preferences(back=dismiss){
 const close=()=>{if(mode==='title'){dismiss();title()}else back()};
 const flip=k=>{
  const body=overlay.querySelector('.body'),top=body?.scrollTop||0;
  const index=[...(body?.querySelectorAll('button')||[])].indexOf(document.activeElement);
  prefs[k]=!prefs[k];applySettings();if(k==='compact'){seenUI='';refresh()}preferences(back);
  const next=overlay.querySelector('.body');next.scrollTop=top;
  if(index>=0)next.querySelectorAll('button')[index]?.focus({preventScroll:true})
 };
 const inAction=mode!=='title'&&mode!=='harbor';
 panel('操作设置','shell',row('sun','界面布局 · '+(prefs.compact?'简洁模式（推荐）':'展开模式'),'简洁模式把常用功能收进右上角的菜单。下海后点「工具」查潜点、取景或回放航迹。',action(prefs.compact?'切回展开模式':'切换简洁模式',()=>flip('compact'),'gold'))+
  row('sound','声音 · 音乐 '+(mixer.options.music?mixer.options.musicVolume+'%':'关闭')+'　音效 '+(soundOn?mixer.options.effectsVolume+'%':'关闭'),'分别调整配乐、提示音与水下环境声。',action('声音设置',()=>audioOptions(()=>preferences(back)),'teal'))+
  row('book','对话字号 · '+(prefs.bigText?'大字':'常规'),'调整人物对白与选择文字的大小。对话中也能按 Z 切换，不会跳到下一句。',action(prefs.bigText?'恢复常规字':'使用大字',()=>flip('bigText'),'teal'))+
  row('net','游玩节奏 · '+(prefs.relaxed?'舒缓':'标准'),'舒缓模式多 30 秒氧气，扩大渔网范围。火候减速，关闭耐心与糊锅，终战多 3 格护甲并延长射程。',action(prefs.relaxed?'恢复标准':'切换舒缓',()=>flip('relaxed'),'teal'))+
  row('lamp','救援光圈 · '+(prefs.rescue?'开启':'关闭'),'旧街遇到刺豚或巨鱼时，点浅蓝光圈或按 F 游开。仍需自己选择时机出招。',action(prefs.rescue?'关闭实战光圈':'开启实战光圈',()=>flip('rescue'),'teal'))+
  row('anchor','触屏摇杆 · '+(prefs.pad?'显示':'隐藏'),'左手拖动摇杆游动，右手按住出招。仍可点水面或用方向键。',action(prefs.pad?'隐藏摇杆':'显示摇杆',()=>flip('pad'),'teal'))+
  row('anchor','画面 · '+(prefs.steady?'减弱动态效果':'默认'),'关闭镜头震动、受击红闪和转场闪屏，跳过出海仪式。',action(prefs.steady?'恢复动态':'减弱动态',()=>flip('steady'),'teal'))+
  row('anchor','出海仪式 · '+(prefs.steady?'已跳过':prefs.fullLaunch?'每次完整':'首航完整'),prefs.steady?'已减弱动态效果。恢复动态后可以调整出海仪式。':'首航登船、鸣笛、跃海。之后默认缩短一半，随时可点跳过。',action(prefs.fullLaunch?'首航完整':'每次完整',()=>flip('fullLaunch'),'teal',prefs.steady))+
  row('book','剧情 · '+(prefs.brief?'精简对白':'完整短剧'),'完整短剧有老屋互动与长桌宴演出。精简对白保留全部选择。已读到一半的主线会读完这段再切换。',action(prefs.brief?'完整短剧':'精简对白',()=>flip('brief'),'teal'))+
  row('moon','街坊临行提醒 · '+(prefs.farewell?'开启':'关闭'),'下海、睡觉或修屋前，提示即将错过的街坊小剧场。',action(prefs.farewell?'关闭提醒':'开启提醒',()=>flip('farewell'),'teal'))+
  hint((inAction?'新节奏将在下次出发、开火或重试时生效。':'可以随时切换，不影响报酬、故事和归宿。')+(review?'分章页只在当前页面保留设置。':''))+
  actLine(action('返回',close),action('玩法手册',()=>help(()=>preferences(back)),'blue')),close,true)
}

function toggleSound(redraw=true){
 soundOn=!soundOn;mixer.configure({effects:soundOn});
 if(soundOn){audio();sfx('good')}
 if(redraw&&mode==='title'){title();toast(soundOn?'音效已开启':'音效已关闭')}
}
function audioOptions(back){
 const state=mixer.options;
 function toggle(key){
  const v=mixer.configure({[key]:!state[key]});soundOn=v.effects;audio();audioOptions(back);
  if(key==='effects'&&soundOn)sfx('coin')
 }
 const line=(key,name)=>{
  const vol=state[key+'Volume'];
  return '<div class="mix-level"><label for="mix-'+key+'">'+name+'</label>'+
   '<input id="mix-'+key+'" aria-label="'+name+'音量" type="range" min="0" max="100" step="1" value="'+vol+'">'+
   '<output for="mix-'+key+'">'+vol+'%</output>'+action((state[key]?'关闭':'开启')+name,()=>toggle(key),state[key]?'teal':'blue')+'</div>'
 };
 panel('声音设置','sound',line('music','音乐')+line('effects','音效')+
  row('net','水下环境声 · '+(state.ocean?'开':'关'),'洋流、鲸鸣与气泡随下潜变化，跟随音效音量。',action(state.ocean?'关闭环境声':'开启环境声',()=>toggle('ocean'),'blue'))+
  hint((mode==='title'&&TideAudioAssets.theme?'主题曲《潮灯海风》　·　':'')+'切到后台自动暂停声音。'+(review?'分章试玩不会改动正式设置。':'设置保存在本机。'))+
  actLine(action('返回',back,'blue'),...['net','cook','coin','hit'].map((id,i)=>action(['收网','起锅','金币','命中'][i],()=>sfx(id),'teal',!soundOn))),back,true);
 for(const input of overlay.querySelectorAll('.mix-level input')){
  const key=input.id.slice(4);
  input.oninput=()=>{input.nextElementSibling.value=input.value+'%';mixer.configure({[key+'Volume']:+input.value})};
  input.onchange=()=>{if(key==='effects')sfx('coin')}
 }
}
function fullscreen(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch(()=>toast('当前窗口不支持全屏'))}
function downloadRecord(text,name){
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function exportSave(){
 save();downloadRecord(JSON.stringify(g),'潮汐夜市-第'+g.day+'天.json')
}
function bookPreview(book,back,outgoing=false){
 if(review||!['title','harbor'].includes(mode))return;
 if(!book){toast('还没有可以备份的旅程。');return}
 function apply(o){
  const {sound,mix,...values}=o;Object.assign(prefs,values);
  const stored=applySettings();let audioSaved=false;
  soundOn=sound;const prefsNow=mixer.configure(mix||{effects:soundOn});audio();
  try{audioSaved=localStorage.getItem(mixKey)===JSON.stringify(prefsNow)&&localStorage.getItem(settings)===(sound?'on':'off')}catch{}
  if(mode==='title')title();
  return stored&&audioSaved
 }
 TideSaveBookUI.open(book,outgoing,{db:archive,icon,action,actLine,row,hint,panel,confirmDialog,saveLabel,toast,back,
  load:switchJourney,download:downloadRecord,apply,allowMain:()=>mode==='title'&&!saved,
  refreshed:()=>{readSave();persistent=true;title()}})
}
function exportBook(back){
 if(review||!['title','harbor'].includes(mode))return;
 if(otherJourney()){progressFork(back);return}
 try{
  const active=mode==='title'?saved:g;
  bookPreview(TideSaveBook.collect(archive,active,bookPrefs(),soundOn),back,true)
 }catch{toast('暂时无法打包整簿。可单独导出当前旅程。',3500)}
}
let importVersion=0;
function importSave(back=()=>help()){importBack=back;const f=by('savefile');f.value='';f.click()}
by('savefile').addEventListener('change',async e=>{
 const file=e.currentTarget.files?.[0];
 if(!file||!['title','harbor'].includes(mode)||review)return;
 const place=mode,origin=overlay.firstElementChild,back=importBack,token=++importVersion;
 try{
  if(file.size>TideSaveBook.limit)throw Error();
  const raw=await file.text();
  if(token!==importVersion||place!==mode||origin!==overlay.firstElementChild)return;
  const {book,value:v}=TideSaveBook.decode(raw,archive);
  if(book){bookPreview(book,back);return}
  confirmDialog('载入存档',esc(saveLabel(v))+'<br>当前自动进度会保存在换档备份中。','载入',()=>switchJourney(v,back),back)
 }catch{toast('无法读取此存档。请选择本游戏导出的 JSON 文件。')}
});
// 账本从码头钱包、手记和摊位共用一套入口。这里读取岸上已完成的交易，不提交任何预览或未上桌的料理。
function ledgerBook(day=g.day,tab='cash',back=dismiss){
 const X=TideLedger,week=X.weekly(g),{history}=week,compare=tab==='week';
 const report=history.find(r=>r.day===day)||history[0];
 const d=compare?week:report;
 const money=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0',out=n=>n?'−'+n:'0';
 const leads=d.lead<0?[]:P.food.filter((_,i)=>d.plates[i]===d.plates[d.lead]);
 const jump=(to,key=tab)=>ledgerBook(to,key,back);
 const tabs=[['cash','收支'],['fish','鱼货去向'],['food','上菜'],['week','近七天']];
 let body='<div class="strip cash-tabs">'+tabs.map(([id,title])=>action(title,()=>jump(day,id),tab===id?'picked':'')).join('')+'</div>';
 if(!compare){
  body+='<div class="cash-date">'+action('‹ 前一天',()=>jump(day-1),'blue',day<=week.first)+
   '<b>第 '+d.day+' 天'+(d.day===g.day?'　·　今天':'')+'</b>'+action('后一天 ›',()=>jump(day+1),'blue',day>=g.day)+'</div>'
 }
 const head=[['开账',d.begin],['收入',money(d.gain)],['支出',out(d.cost)],['净变动',money(d.net)],[compare||d.day===g.day?'现有':'结余',d.coins]];
 body+='<div class="cash-summary">'+head.map(([label,v],i)=>'<span>'+label+'<b class="'+(i===1||i===3&&d.net>0?'gain':i===2||i===3&&d.net<0?'loss':'')+'">'+v+'</b></span>').join('')+'</div>';
 if(tab==='cash'){
  const block=(map,earned)=>{
   const list=Object.keys(map).filter(k=>d.money[k]>0);
   return '<section><h3>'+icon(earned?'coin':'bag')+(earned?'收到':'花掉')+'</h3>'+
    (list.length?list.map(k=>'<div><span>'+map[k]+'</span><strong class="'+(earned?'gain':'loss')+'">'+(earned?money(d.money[k]):out(d.money[k]))+'</strong></div>').join(''):'<p>账本里没有'+(earned?'收入':'支出')+'记录。</p>')+'</section>'
  };
  body+='<div class="cash-detail">'+block(X.income,true)+block(X.spend,false)+'</div>'+
   hint('面摊售鱼 '+d.quantities.sold+' 尾　·　'+(d.deepSold?'鲜箱售出 '+d.deepSold+' 尾　·　':'')+'收费上菜 '+(d.sold+d.deepUsed)+' 份　·　送饭 '+d.gifts+' 份　·　折工钱 '+d.barter+' 份。只记已经交付的交易。')
 }else if(tab==='fish'){
  const record=(name,v,cls='')=>'<tr class="'+cls+'"><th scope="row">'+name+'</th>'+v.map(n=>'<td>'+(n||'·')+'</td>').join('')+'<td>'+P.total(v)+'</td></tr>';
  body+='<table class="cash-table"><thead><tr><th scope="col">鱼货 / 尾</th>'+P.fish.map((f,i)=>'<th scope="col">'+icon('fish'+i)+f+'</th>').join('')+'<th scope="col">共计</th></tr></thead><tbody>'+
   record('开账库存',d.before,'total')+Object.keys(X.cargo).filter(k=>d.quantities[k]).map(k=>record((X.gains.includes(k)?'＋':'−')+' '+X.cargo[k],d.fish[k],X.gains.includes(k)?'gain':'loss')).join('')+
   record('家中余鱼',d.stock,'total')+'</tbody></table>'+
   hint('深潜鲜箱另计　·　入箱 '+d.deepIn+' 尾　·　售出 '+d.deepSold+' 尾'+(d.deepUsed?'　·　入菜 '+d.deepUsed+' 尾':'')+(d.deepGift?'　·　赠礼 '+d.deepGift+' 尾':'')+(d.day===g.day?'　·　现有 '+g.fishBook.box.length+' 尾':'')+'。鱼缸与尚未返港的鱼另放，客人自带食材不占库存。')
 }else if(tab==='food'){
  const sold=P.food.map((f,i)=>({f,i,count:d.plates[i],sum:d.takings[i]})).filter(o=>o.count).sort((a,b)=>b.sum-a.sum);
  body+='<div class="cash-food">'+(sold.map(o=>'<div>'+icon('dish'+o.i)+'<span>'+o.f+(leads.includes(o.f)?' <small>'+(leads.length>1?'并列最多':'点得最多')+'</small>':'')+'</span><span>'+o.count+' 份</span><b>'+money(o.sum)+' 枚</b></div>').join('')||(d.deepUsed?'':'<p>这天没有收费菜品。</p>'))+'</div>'+
   (d.deepUsed?hint('招牌菜　'+d.special.map((n,i)=>n?TideRevival.dishes[i].name+' × '+n:'').filter(Boolean).join('、')+'　·　共 '+d.money.signature+' 枚。'):'')+
   hint('家常菜钱 '+d.money.meal+' 枚，已含葱花加价。熟客和双灶小费共 '+(d.money.loyal+d.money.rush+d.money.streetTip)+' 枚，单列在收支里。')+
   hint('另有送给阿海的饭 '+d.gifts+' 份，抵修屋工钱的煎鱼 '+d.barter+' 份。')
 }else{
  const high=Math.max(1,...history.flatMap(r=>[r.gain,r.cost]));
  body+='<div class="cash-graph"><div>第 '+week.first+' 至 '+g.day+' 天　·　点一天看明细<span class="gain">■ 收入</span><span class="loss">■ 支出</span></div><div class="cash-columns">'+
   history.slice().reverse().map(row=>action('<span class="bars"><i style="height:'+100*row.gain/high+'%"></i><i style="height:'+100*row.cost/high+'%"></i></span><span>第 '+row.day+' 天</span><b>'+money(row.net)+'</b>',()=>jump(row.day,'cash'),'cash-bar')).join('')+
   '</div></div>'+hint('面摊售鱼 '+week.quantities.sold+' 尾，鲜箱售出 '+week.deepSold+' 尾，收费菜 '+(week.sold+week.deepUsed)+' 份。'+(leads.length>1?leads.length+' 道菜并列最多，各 '+week.plates[week.lead]+' 份。':week.lead>=0?'最常点的是'+P.food[week.lead]+'，共 '+week.plates[week.lead]+' 份。':'')+'柱下数字为当日净变动。')
 }
 if(!g.ledger)body+=hint('从首次记账开始，保留最近七个游戏日。此前的存款和鱼货按开账余额显示。');
 if(day===g.day&&g.route&&tab==='cash'){
  const prior=TideAgenda.list(g,P).prior;
  if(prior)body+=hint('当天有 '+prior+' 枚差事报酬在记账前已领，已算进开账余额。')
 }
 body+=actLine(...(day!==g.day||compare?[action('看今天',()=>jump(g.day,'cash'),'teal')]:[]),...(mode==='harbor'&&day===g.day&&!compare?[action('七日潮历',()=>tideWeek(()=>jump(day)),'blue'),action('明早安排',()=>morningPlan(()=>jump(day)),'teal')]:[]),action('返回',back,'blue'));
 panel('夜市账本','coin',body,back,true)
}

// 触屏和键盘走同一组入口。点人物、开始做菜、走上二楼会转到原有的场景。
function dockShortcut(name,back=dismiss){
 if(mode!=='harbor')return false;
 const commands={
  H:()=>journey(ch(),back),J:()=>book('goal',back),B:()=>book('bag',back),
  O:()=>agenda('now',0,back),'?':()=>help(back),Z:()=>ledgerBook(g.day,'cash',back),
  G:()=>regularBook(back),T:()=>rushIntro(back),V:()=>furnish(back),U:()=>loft(false,back),
  Y:()=>peopleHere(back),K:()=>neighbors('here',back),L:()=>board(undefined,back),
  letters:()=>letterShelf(back),N:()=>daily(back),I:()=>coastDesk(back),
  C:()=>photoAlbum(back),M:()=>chart(back),F:()=>guideBoard(back),species:()=>schoolBook(0,'D',back)
 };
 if(!Object.hasOwn(commands,name))return false;
 if(!TidePortMenu.headings(g).some(group=>group.items.some(q=>q.key===name)))return false;
 commands[name]();return true
}
function dockMenu(focus='',back=dismiss){
 if(mode!=='harbor')return;
 const list=TidePortMenu.headings(g,pierside().length);
 const columns=list.map(({label,items,empty})=>{
  const cells=items.map(({key:k,name,icon:im,note,notice})=>{
   const bits=icon(im)+'<span>'+esc(name)+'<small>'+esc(note)+'</small></span>'+(k.length===1?key(k):'');
   return action(bits,()=>dockShortcut(k,()=>dockMenu(k,back)),notice?'pier-entry ready':'pier-entry')
    .replace('<button ','<button data-dock-key="'+k+'" ')
  }).join('');
  return '<section><h3>'+esc(label)+'</h3>'+cells+(items.length<5?'<p>'+esc(empty)+'</p>':'')+'</section>'
 }).join('');
 panel('码头菜单　·　第 '+g.day+' 天','bag','<div class="dock-cards">'+columns+'</div>'+
  '<div class="dock-card-bottom"><span>点格子或按字母，方向键选，回车确认。</span>'+
   action('今晚推荐',()=>tonight(()=>dockMenu(focus,back)),'teal')+action('收起菜单 '+key('Q'),dismiss,'blue')+'</div>',back,true);
 if(focus)overlay.querySelector('[data-dock-key="'+focus+'"]')?.focus({preventScroll:true})
}

const FH=TideFirstHour,drawerFold={shore:{quest:true,atlas:true,system:true},sea:{bag:true}};
function runDrawerItem(id,back=openDrawer){
 if(id==='compact'){
  prefs.compact=!prefs.compact;applySettings();seenUI='';refresh();
  toast(prefs.compact?'已切换为简洁模式 · 次要功能收进抽屉':'已切换为展开模式');
  back();return
 }
 const map={
  forecast:()=>tonight(back),bag:()=>book('bag',back),ledger:()=>ledgerBook(g.day,'cash',back),week:()=>tideWeek(back),prep:()=>renewal(back,'prep'),regulars:()=>regularBook(back),
  rush:()=>rushIntro(back),furnish:()=>furnish(back),book:()=>book('goal',back),
  journey:()=>journey(ch(),back),board:()=>board(undefined,back),agenda:()=>agenda('now',0,back),
  street:()=>streetBook(back),visitors:()=>visitorBook(back),friends:()=>bondBook(back),renewal:()=>renewal(back),deep:()=>deepBook(back),neighbors:()=>neighbors('here',back),daily:()=>daily(back),species:()=>schoolBook(0,dive?.state.zone||'D',back),
  chart:()=>chart(back),coast:()=>coastDesk(back),album:()=>photoAlbum(back),people:()=>peopleHere(back),
  gohome:()=>returnHomeFromAny(),slots:()=>slots(back),preferences:()=>preferences(back),
  help:()=>help(back),menu:()=>menu(),nav:()=>diveChart(back),pierCash:()=>diveBudget(back),
  // 相机拒绝在弹层上叠开。收起工具后立刻取景，保留鱼群标记与正在走的航向。
  lens:()=>{dismiss();useCamera()},
  salvage:()=>salvageDesk('all',null,back,false,'水下工具'),log:()=>traceLive(back,'水下工具')
 };
 map[id]?.()
}
function openDrawer(resume){
 if(!['harbor','dive'].includes(mode)||busy)return;
 releaseInput();msg.className='';msg.textContent='';layer('panel');onNext=null;onPrev=null;onEscape=dismiss;
 const water=mode==='dive'&&dive,fold=drawerFold[water?'sea':'shore'];
 const all=water?DR.diveGroups(g,dive.state,{compact:prefs.compact,review}):DR.harborGroups(g,{compact:prefs.compact,review});
 const more=!!resume?.more,groups=water?all:FH.groups(g,all,more);
 // 记住触发按钮相对滚动区的位置。从子页返回时只有这个按钮恢复焦点，不滚动整个页面。
 const remember=(id,expand=false)=>{
  const btn=overlay.querySelector('[data-drawer="'+id+'"]');
  const offset=btn?.offsetHeight?btn.offsetTop-body.offsetTop-body.scrollTop:null;
  const top=body.scrollTop;
  return ()=>openDrawer({id,offset,top,expand,more})
 };
 const select=id=>runDrawerItem(id,remember(id));
 buttonActions={};
 const sections=groups.map(gr=>{
  const folded=!!fold[gr.id],groupBadge=gr.items.reduce((s,it)=>s+it.badge,0);
  const head=action(icon(gr.icon)+'<span>'+esc(gr.title)+'</span>'+(groupBadge?'<b class="dr-badge">'+groupBadge+'</b>':'')+'<em aria-hidden="true">'+(folded?'▸':'▾')+'</em>',()=>{
   const restore=remember('fold-'+gr.id,folded);for(const other of groups)fold[other.id]=true;fold[gr.id]=!folded;restore()
  },'drawer-group-btn'+(folded?' folded':'')).replace('<button ','<button data-drawer="fold-'+gr.id+'" aria-expanded="'+!folded+'" aria-controls="dr-'+gr.id+'" ');
  const rows='<div id="dr-'+gr.id+'" class="drawer-items"'+(folded?' hidden':'')+'>'+gr.items.map(it=>
   action(icon(it.icon)+'<span><b>'+esc(it.label)+'</b><small>'+esc(it.meta)+'</small></span>'+(it.badge?'<em class="dr-pill">'+it.badge+'</em>':'')+(it.key?'<span class="key">'+esc(it.key)+'</span>':''),
    ()=>select(it.id),'drawer-item'+(it.badge?' has-badge':'')).replace('<button ','<button data-drawer="'+it.id+'" ')
  ).join('')+'</div>';
  return '<section class="drawer-sec">'+head+rows+'</section>'
 }).join('');
 const expand=!water&&FH.level(g)<4?action(more?'只看常用':'全部功能',()=>openDrawer({more:!more,top:0}),'blue'):'';
 const checklist=water?'':'<section class="dr-today"><b>今日三件事'+action('今晚推荐',()=>select('forecast'),'teal').replace('<button ','<button data-drawer="forecast" ')+'</b>'+FH.tasks(g).map(q=>
  action((q.done?'✓ ':'○ ')+q.title,()=>q.target==='friends'?select('friends'):go(q.target),q.done?'done':q.disabled?'later':'blue',q.disabled)).join('')+'</section>';
 const classic=!water&&(more||FH.level(g)>1)?action('经典全览',()=>dockMenu('',remember('classic')),'blue').replace('<button ','<button data-drawer="classic" '):'';
 const foot=mode==='harbor'?expand+classic+action('收起',dismiss,'teal'):action('收起抽屉',dismiss,'teal');
 overlay.innerHTML='<div class="drawer-shade"><aside class="hud-drawer'+(resume?' restored':'')+'" role="dialog" aria-modal="true" aria-label="功能抽屉">'+
  '<header>'+icon('menu')+'<div><b>功能抽屉</b><small>第 '+g.day+' 天 · Lv.'+P.rank(g.xp)+' ('+g.xp+' XP)</small></div><button class="close" aria-label="关闭" data-cmd="back">'+icon('close')+'</button></header>'+
  '<div class="drawer-body">'+checklist+sections+'</div><footer>'+foot+'</footer></aside></div>';
 sprites(overlay);
 const body=overlay.querySelector('.drawer-body');
 overlay.querySelector('.drawer-shade').addEventListener('click',e=>{if(e.target===e.currentTarget)dismiss()});
 modalPlayer={pause(){},tick(){},keydown(e){
  const id=DR.shortcut(groups,e);if(!id)return false;
  if(!e.repeat){if(id==='close')dismiss();else select(id)}
  return true
 }};
 dialogFocus();
 if(resume){
  const btn=overlay.querySelector('[data-drawer="'+resume.id+'"]');
  const visible=btn?.offsetHeight>0;
  body.scrollTop=visible&&body.contains(btn)&&resume.offset!=null?btn.offsetTop-body.offsetTop-resume.offset:resume.top;
  if(visible&&resume.expand){
   // 在底部展开时让新出现的头两项一起进入视野，仍能直接收起。
   const items=btn.nextElementSibling.children;
   const edge=items[1]||items[0];
   if(edge)body.scrollTop+=Math.max(0,Math.min(btn.offsetTop-body.offsetTop-body.scrollTop,edge.offsetTop+edge.offsetHeight-body.offsetTop-body.scrollTop-body.clientHeight+6))
  }
  if(visible&&resume.offset!=null){
   const y=btn.offsetTop-body.offsetTop-body.scrollTop;
   if(!body.contains(btn)||y>=-1&&y+btn.offsetHeight<=body.clientHeight+1)btn.focus({preventScroll:true})
  }
 }
}

function portUI(){
 const stamps=V.badges(g),nearCount=NN.available(g).length+NN.available(g,'sea').length,noteCount=DR.notices(g).total;
 const [goal,label]=objective(),primary=SP.primary(g,nearest,goal);
 const task=g.sold===1&&goal==='dive'&&E.overnight(g)?'明早再捕一尾，交鱼学菜':label;
 const day=g.period==='night'?'夜市':g.period==='dusk'?'黄昏':'白昼';
 const curPlaces=activePlaces(),zoneMeta=SP.transitionMeta(portZone);
 const fair=TideRevival.eligible(g)&&TideRevival.season(g);
 const fairSign=fair?'<button class="moon-fair" data-cmd="fair">'+icon('moon')+fair+'　'+(TideRevival.eventOn(g)?'去备菜':'看节庆')+' ›</button>':'';
 const edgeSign='<button class="edge-link left" data-cmd="west">‹ '+(portZone==='dock'?'灯塔岬':'港湾码头')+'</button>'+
   '<button class="edge-link right" data-cmd="east">'+(portZone==='dock'?'潮汐夜市':'风铃街')+' ›</button>';
 const stride='<button data-cmd="coast-map" class="strand-keys'+(!g.strand&&!g.visits?' keys-only':'')+'" title="沿岸散步">'+
  '<span class="keys-only">A D　走动　</span>沿岸图 ›</button>';
 if(prefs.compact){
  const intro=FH.level(g)===1,location='第 '+g.day+' 天 · '+day+(intro?'':' · '+esc(zoneMeta.title))+(NN.weather(g)?' · '+NN.weather(g):'');
  const next=FH.checklist(g);
  const mission='<button class="mission compact-mission fh-task" '+(intro?'data-cmd="drawer"':'data-go="'+goal+'"')+'>'+
   '<span class="fh-line"><b>'+location+'</b><span>今日三件事'+(intro?'　'+key('Q')+' 菜单':'')+'</span></span>'+
   '<span class="fh-steps">'+next+'</span><span class="fh-goal">'+esc(intro&&!g.visits?'下海捕两尾，回来交鱼学菜':task)+(intro?'':' ›')+'</span></button>';
  if(intro){
   const pair=FH.quick(g,goal);
   const arch=portZone==='dock'?'<button class="place active" data-go="dive" style="left:22.1875%;top:43.333%">'+icon('net')+placeName('dive')+'</button>':'';
   hud.innerHTML=mission+arch+edgeSign+'<div class="dock compact-dock fh-first">'+stride+
    '<button class="hotkey" data-walk="-1" aria-label="向左走">'+icon('left')+'</button>'+pair.map(([id,text])=>
    '<button class="action '+(id===goal?'gold':'teal')+'" data-go="'+id+'">'+icon(places[id]?.icon||'lamp')+(id==='dive'?placeName(id):text)+
    (id==='chef'?' · '+sum()+' 尾':'')+'</button>').join('')+'<button class="hotkey" data-walk="1" aria-label="向右走">'+icon('right')+'</button></div>';
   sprites(hud);return
  }
  let html=mission+
   '<div class="corner compact-corner"><div class="hud-pill"><button class="pill-seg" data-cmd="ledger" aria-label="余额 '+g.coins+' 枚">'+wallet()+'</button><i class="pill-sep"></i><button class="pill-seg" data-cmd="bag" aria-label="鱼篓 '+sum()+' 尾">'+icon('bag')+'<span>'+sum()+'</span></button></div>'+
   '<button class="badge home-btn" data-cmd="gohome" aria-label="回家（安全区）">'+icon('lamp')+'<span>回家</span></button>'+
   '<button class="badge drawer-btn" data-cmd="drawer" aria-label="功能抽屉">'+key('Q')+'<span>菜单</span>'+(noteCount&&FH.level(g)>2?'<b>'+noteCount+'</b>':'')+'</button></div>';
  for(const [k,a] of Object.entries(curPlaces)){
   if(k==='ship'&&g.sold<2&&k!==goal||k==='guest'&&!g.served&&k!==goal)continue;
   html+='<button class="place '+(k===goal?'active':'')+(k===nearest?' near':'')+'" data-go="'+k+'" style="left:'+a.x/6.4+'%;top:'+a.y/3.6+'%">'+icon(a.icon)+placeName(k)+'</button>'
  }
  html+=fairSign+edgeSign+
   '<div class="dock compact-dock">'+stride+'<button class="hotkey" data-walk="-1" aria-label="向左走">'+icon('left')+'</button>'+
   '<button class="action gold" data-cmd="use">'+key('E')+(primary.label||placeName(primary.id))+'</button>'+
   '<button class="hotkey" data-walk="1" aria-label="向右走">'+icon('right')+'</button></div>';
  hud.innerHTML=html;sprites(hud);return
 }
 let html='<button class="mission" data-go="'+goal+'">'+icon(g.period==='night'?'moon':'sun')+'<div><span class="sub">第 '+g.day+' 天 · '+day+' · '+esc(zoneMeta.title)+(NN.weather(g)?' · '+NN.weather(g):'')+'　'+titleText()+'</span>'+esc(task)+'　›</div></button>'+
 '<div class="corner"><button class="badge home-btn" data-cmd="gohome" title="回到老屋安全区 · Shift+H / Home" aria-label="回家（安全区）">'+icon('lamp')+'<span>回家</span></button><button class="badge cash-link" data-cmd="ledger" title="夜市账本 Z" aria-label="夜市账本 Z　余额 '+g.coins+' 枚">'+wallet()+'</button><button class="badge" data-cmd="bag" title="鱼篓">'+icon('bag')+sum()+'</button>'+tool('book','book','航海手记 J')+tool('menu','menu','暂停 Esc')+'</div>';
 for(const [k,a] of Object.entries(curPlaces)){
  let name=placeName(k),py=a.y;
  html+='<button class="place '+(k===goal?'active':'')+'" data-go="'+k+'" style="left:'+a.x/6.4+'%;top:'+py/3.6+'%">'+icon(a.icon)+name+'</button>';
 }
 html+=fairSign+edgeSign+sceneNavHTML(portZone)+
 '<div class="dock">'+stride+'<button class="hotkey" data-walk="-1" aria-label="向左走">'+icon('left')+'<span class="keys-only"> A</span></button>'+
 '<button class="action gold" data-cmd="use">'+key('E')+' '+(primary.label||placeName(primary.id))+'</button>'+
 '<button class="hotkey" data-walk="1" aria-label="向右走"><span class="keys-only">D </span>'+icon('right')+'</button></div>'+
 '<button class="mini left'+(g.xp>9999?' short-xp':'')+'" data-cmd="book">'+icon('net')+' Lv.'+P.rank(g.xp)+'　'+g.xp+' XP</button>'+
 '<button class="mini dock-quick" data-cmd="dockmenu"><i aria-hidden="true"></i>菜单 '+key('Q')+'</button>'+
 (g.sold>=2?'<button class="mini chartlink" data-cmd="chart">'+icon('anchor')+' 群岛海图 '+key('M')+'</button><button class="mini letterlink" data-cmd="board">'+icon('lamp')+' '+(stamps.mail?'回信 <b>'+stamps.mail+'</b>':stamps.ready?'交委托 <b>'+stamps.ready+'</b>':stamps.taken?'委托中 <b>'+stamps.taken+'</b>':stamps.offer?'新委托 <b>'+stamps.offer+'</b>':'委托簿')+'</button>':'')+
 (g.visits||nearCount||g.said.includes('1.1')?'<button class="mini neighborslink'+(nearCount?' has-new':'')+'" data-cmd="neighbors">街坊 '+(nearCount?'<b>'+nearCount+'</b> ':'')+key('K')+'</button>':'')+
 (g.route?'<button class="mini paperlink" data-cmd="daily">'+icon('book')+' 今日差事 '+key('N')+'</button>':'')+
 '<button class="mini" data-go="house">'+icon('moon')+' 休息</button>';
 hud.innerHTML=html;sprites(hud)
}
function refresh(){
 if(mode==='harbor'){
  scenery.className=festive||cue||rehearsal||movie?'harbor '+g.period:'';
  const curPlaces=activePlaces();
  if(onStrand()){nearest='';beach().refresh();seenUI='strand';return}
  const place=Object.keys(curPlaces).find(k=>Math.abs(curPlaces[k].x-g.x)<34)||'';
  if(nearest!==place||!seenUI){nearest=place;portUI();seenUI='harbor:'+portZone}
 }else if(mode==='dive')diveUI();
 else if(mode==='boss')battleUI();
 else if(mode==='sail')sailUI();
 else if(mode==='guide')guideHUD()
}
function dirty(){seenUI='';refresh()}
// 任务、街坊和食谱共用分屏后的场景坐标。换屏后再触发交谈或开灶。
function walkToSpot(id,arrive){
 leaveStrand();clearInput();
 const zone=SP.zoneOf(id);
 if(zone==='home'){
  if(roomActive)arrive();else switchScene('home','',arrive);
  return
 }
 if(roomActive||portZone!==zone){switchScene(zone,id,arrive);return}
 const spot=activePlaces()[id];if(!spot){arrive();return}
 if(Math.abs(g.x-spot.x)<21){arrive();return}
 dest=spot.x;afterWalk=arrive
}
function toSpot(id){
 leaveStrand();
 if(!places[id])return;
 if(id==='house'){switchScene('home');return}
 const targetZone=SP.zoneOf(id);
 if(roomActive||targetZone!==portZone){
  switchScene(targetZone,id,()=>use(id));return
 }
 clearInput();
 const spot=activePlaces()[id];if(!spot)return;
 if(Math.abs(g.x-spot.x)<28){use(id);return}
 dest=spot.x;afterWalk=id;
}
function use(id){
 clearInput();
 if(id==='dive')submerge();
 if(id==='chef')market();
 if(id==='house'){
  if(!prefs.brief&&!g.firstBuild&&g.sold>=2&&g.coins>=P.cost.home&&g.coins<P.cost.home+P.cost.shop&&!g.said.includes('2.1')){home();return}
  enterHome();return
 }
 if(id==='shop')g.shop?stall():enterHome();
 if(id==='guest')guest();
 if(id==='ship')shipyard();
}
// 每场小剧场只认第一次现场选择。复看时两种回应都能试，现场奖励、手记和主线不重算。
function playShort(k,back=dismiss,stage='port',replay=false,meal=null,plan=null){
 const carried=meal||(g.passage?.step==='lunchPick'?g.passage.lunch:null);
 const pier=!replay&&stage==='port'&&mode==='harbor'&&!g.pending.length&&(!g.passage||g.passage.step==='shoreShort'||!!carried);
 const wet=!replay&&mode==='dive'&&dive?.state.zone==='D'&&['sea','pier'].includes(stage);
 const landed=!replay&&stage==='landed'&&g.passage?.step==='waterShort';
 const atTable=!replay&&['invite','table'].includes(stage);
 const fresh=()=>({...TidePassage.at('shoreShort',{brief:prefs.brief}),...(plan?{plan}:{})});
 const parent=wet?dive.state:pier?(carried?{...fresh(),lunch:carried}:g.passage||fresh()):atTable||landed?g.passage:null;
 const resume=parent?.side?.id===k?parent.side:null;
 if(!NN.ids.includes(k)||!(replay?g.route||g.neighbors.choices[k]:resume?.part==='reply'||NN.offer(g,k,stage))){back();return}
 dismiss();
 const p=NN.plays[k],meta=NN.notes[k],written=g.neighbors.choices[k];
 const text=s=>NN.format(g,k,s,P.fish),script=(lines,reply)=>lines.map(([who,line],i)=>[who==='食客'?'老食客':who,text(line),'街坊'+k,i,reply]);
 function mark(part){
  if(!parent)return false;
  if(parent.side?.id===k&&parent.side.part===part)return parent.side;
  const at=wet?{id:k,part,page:0}:TidePassage.sideCut(g,parent,k,part,0,P.fish);
  if(!at)return false;
  if(pier&&!parent.spot){
   parent.spot={zone:portZone,x:g.x,floor:roomActive?(g.home&&roomFloor!=='down'?'up':'down'):''};
   g.passage=parent
  }
  parent.side=at;save();return at
 }
 function leave(){
  if((pier||landed)&&parent===g.passage){g.passage=null;save()}
  else if(parent?.side?.id===k){delete parent.side;if(wet)keepCatch(true)}
  back()
 }
 function reply(pick,note=''){
  dismiss();
  say(script(p.picks[pick].reply,pick),()=>{
   leave();
   if(note&&note!=='记下了这段街坊故事。')toast(note,3500)
  },true,mark('reply'))
 }
 function finish(pick){
  let note='';
  if(!replay){
   note=NN.award(g,k,pick,stage);
   if(!note){leave();return}
   P.log(g,meta[1]+' · '+p.picks[pick].label+'　'+note);
   // 只写入一次。读档已经有选择时直接播放对应的回应，不能重新选。
   if(!mark('reply'))save();
   dirty();sfx(k==='3C'&&!pick?'coin':'stamp')
  }
  reply(pick,note)
 }
 function decide(){
  mark('choose');
  sayChoice({
   who:'你',
   text:text(p.title)+' — 你会怎么回？',
   aria:text(p.title),
   back:leave,
   options:[
    ...p.picks.map((a,i)=>({label:a.label+(written?.pick===i?' ✓':''),sub:text(a.quote),tone:i?'teal':'gold',run:()=>finish(i)})),
    {label:replay?'结束回看':'下次再聊',tone:'blue',run:leave}
   ]
  })
 }
 if(resume?.part==='reply')reply(written.pick,NN.message(k,written.pick));
 else if(resume?.part==='choose')decide();
 else say(script(p.lines),decide,true,mark('lines'))
}
function sideRow(k,back,stage='port'){
 const [,name,,title,ic]=NN.notes[k];
 return row(ic,'街坊 · '+name,title,action('聊聊'+(k==='1B'?'搪瓷盆':name),()=>playShort(k,back,stage),'teal'))
}
function sideHere(place,back){
 return NN.available(g,'port',place).map(k=>sideRow(k,back)).join('')
}
// 点人物先走近，第二次确认才会发生交易、剧情或时间变化。
const times=TideDockHours;
const pierside=()=>SP.actorsIn(portZone,times.pier(g,TideWharf.cast(g,gameTime)));
function hoverResident(id=''){
 hoverId=id;canvas.style.cursor=id?'pointer':''
}
function actorAt(e){
 if(onStrand())return null;
 const u=TidePad.point(e,canvas);
 return TideWharf.pick(pierside(),u.x*640,u.y*360,e.pointerType!=='mouse')
}
function talkOnPier(id){
 if(mode!=='harbor'||busy||roomActive)return;
 const a=pierside().find(w=>w.id===id);
 if(!a){dismiss();return}
 const again=()=>talkOnPier(id),label=placeName(a.spot);
 const title=a.id==='king'?'码头栈桥':a.id==='chef'?'隔壁面摊':a.id==='crew'?'东边船坞':a.id==='cat'?'老屋门口':a.id==='neighbor'?'夜市街边':a.spot==='shop'?'红棚摊前':'栈桥长凳';
 const voice=Number.isInteger(a.talk)&&times.can(g,a.talk)&&NN.sayings(g,a.talk).length;
 const call=where=>()=>{dismiss();use(where)};
 const what=({king:'岸上问候',chef:'看看收鱼价',customer:'去开摊',neighbor:'去开摊',keeper:'去开摊',crew:g.crew?'查看排班':'去船坞',cat:'上二楼',walker:g.shop?'去开摊':'去栈桥'})[id]||
  (g.heart&&g.trial?label:!g.family?'听听船工的话':!g.gift?'看看饭盒':'看看长凳');
 const primary=id==='king'?()=>bondBook(again,8):id==='crew'&&g.crew?crewDesk:id==='cat'?()=>loft():id==='walker'?()=>go(g.shop?'shop':'dive'):call(a.spot);
 const actions=[action(what,primary)];
 if(voice)actions.push(action('闲聊一句',()=>hear(a.talk,again,false,true),'teal'));
 if((id==='customer'||a.order)&&g.served)actions.push(action('看熟客单',()=>regularBook(again),'teal'));
 if(id==='crew'&&g.crew)actions.push(action('去船坞',call('ship'),'blue'));
 const intro='<div class="res-profile"><canvas width="56" height="56" aria-hidden="true"></canvas><div>'+a.name+
  '<small>'+(a.order&&a.name!==a.order.client.name?a.order.client.name+' · ':'')+title+'　·　第 '+g.day+' 天　·　'+({day:'白昼',dusk:'黄昏',night:'夜市'})[g.period]+'</small></div></div>';
 const bonus=a.scene?row(NN.notes[a.scene][4],'街坊 · '+NN.notes[a.scene][3],NN.notes[a.scene][2],action('聊聊这件事',()=>playShort(a.scene,again),'teal')):'';
 let reservation='';
 if(a.order){
  const o=a.order,need=TideCounter.demand(g)[o.fish],held=g.stock[o.fish];
  const note='第 '+o.day+' 天约饭　·　'+(o.client.fav==='spicy'?'香辣':'清淡')+'　·　'+P.fish[o.fish]+(o.stocked?' × 1':' 缺货');
  const serve=()=>orderDish(o.dish,false,'',false,{...o,fromPier:true},again);
  reservation=row('dish'+o.dish,'熟客预约 · '+P.food[o.dish],note,
   o.stocked?action('照单掌勺',serve):action('去备菜',()=>findOrder(o,again),'teal'));
  if(need>1&&held<need)reservation+=hint('连同其他预订共需 '+need+' 尾'+P.fish[o.fish]+'，家中有 '+held+' 尾。')
 }
 panel('在码头相遇','shell',intro+reservation+bonus+actLine(...actions)+actLine(action('继续逛逛',dismiss,'blue')),dismiss,!!(a.order&&a.scene));
 const pic=overlay.querySelector('.res-profile canvas');
 if(id==='king'||id==='cat'||id==='chef'||id==='father'||id==='sailor')portrait(pic,a.name);
 else Art.person(pic.getContext('2d'),a.role,28,51,1,gameTime,'idle',1.32)
}
function approachResident(id){
 if(mode!=='harbor'||roomActive||busy)return;
 const a=pierside().find(o=>o.id===id);if(!a)return;
 dismiss();
 comingTo=id;dest=TideWharf.landing(a);
 afterWalk=()=>{dir=a.x>g.x?1:-1;talkOnPier(id)}
}
function peopleHere(back=dismiss){
 if(mode!=='harbor')return;
 const crowd=TideWharf.nearby(pierside(),g.x,640);
 const items=crowd.map((a,i)=>action('<canvas width="56" height="56" data-actor="'+i+'"></canvas><span>'+a.name+'<small>'+(a.order?(a.order.stocked?'等上菜':'缺食材')+' · '+P.food[a.order.dish]:a.scene?'有新故事':a.id==='chef'?'隔壁面摊':a.id==='cat'?'老屋门口':a.spot==='guest'?'栈桥长凳':placeName(a.spot))+'</small></span>',()=>approachResident(a.id),a.scene||a.order?'gold':'blue')).join('');
 panel('栈桥上的人','shell','<p>点人或头像走过去。对话气泡有新故事。'+(crowd.some(a=>a.order)?'菜牌上青色要清淡，红色要香辣，叹号表示缺鱼。':'')+'</p><div class="chat-cards">'+items+'</div>'+actLine(action('继续逛逛',dismiss,'teal')),back,true);
 for(const el of overlay.querySelectorAll('[data-actor]')){
  const a=crowd[Number(el.dataset.actor)];
  if(a.role==='cat'||a.role==='king')portrait(el,a.name);else Art.person(el.getContext('2d'),a.role,28,51,1,gameTime,'idle',1.26)
 }
}

function walkShort(k,after=null,plan=null){
 if(!NN.offer(g,k)){neighbors();return}
 const spotId=NN.notes[k][0];
 const meal=g.passage?.step==='lunchPick'?g.passage.lunch:null;
 if(meal){g.passage=null;save()}
 dismiss();
 const end=after|| (spotId==='house'?()=>enterHome():dismiss);
 walkToSpot(spotId,()=>playShort(k,end,'port',false,meal,plan))
}
const chats=new Map();
function hear(i,back=dismiss,album=false,local=false){
 if(!album&&mode==='harbor'&&!times.can(g,i)){back();toast(times.info(g,i).hint);return}
 const a=album?NN.chatter[i].lines.map((_,j)=>j):NN.sayings(g,i);
 if(!a.length){back();return}
 const label=[i,g.day,g.period,g.route,...a].join('|');
 const index=(chats.get(label)||0)%a.length;
 const lines=(album?a:[a[index]]).map(j=>NN.voice(g,i,j));
 if(!album)chats.set(label,(index+1)%a.length);
 dismiss();
 const listen=()=>say(lines,back);
 const place=SP.talkSpot(i,NN.neighbors[i][1]);
 if(album||local||place==='sea'||mode!=='harbor')listen();
 else if(place==='house'){
  walkToSpot(place,()=>say(lines,()=>{resetRoom();back()}))
 }else walkToSpot(place,listen)
}
function chatPanel(again,album=false){
 const now=NN.weather(g)||'晴',period={day:'白天',dusk:'黄昏',night:'夜市'}[g.period];
 let content=album?'<p class="em">闲聊回放　·　11 位伙伴，77 句往事</p>':'<p class="em">第 '+g.day+' 天　·　'+period+'　·　'+now+'　　点头像过去搭话</p>';
 const cards=[];
 for(let i=0;i<NN.chatter.length;i++){
  const [who,location]=NN.neighbors[i],where=SP.talkSpot(i,location),lines=NN.sayings(g,i);
  if(!album&&(!lines.length||!times.can(g,i)||where==='sea'&&i!==8))continue;
  const name=i===7&&g.heart&&!album?'街坊':who;
  const detail=album?NN.chatter[i].lines.length+' 句':i===8?'码头栈桥':({chef:'隔壁面摊',house:i===10?'海景二楼':'老屋门口',ship:'东边船坞',dive:'码头栈桥',guest:'夜市长凳',shop:'红棚摊前'})[where];
  cards.push(action('<canvas data-hear="'+name+'" width="56" height="56"></canvas><span>'+esc(name)+'<small>'+detail+'</small></span>',()=>hear(i,again,album),'blue'))
 }
 content+='<div class="chat-cards'+(album?' archive':'')+'">'+cards.join('')+'</div>';
 if(!album)content+=hint('换个时辰，或帮街坊办件事，再听听他们怎么说。'+(g.king||g.letter?'海底的朋友可在旧街按 M 寻访。':''));
 if(album)content+=hint('这里收录不同选择下的台词，回听不会改变这一趟的旅程。');
 return content
}

function meetUnderwater(id,back){
 const stop=N.meeting(g,id);
 if(!stop||mode!=='harbor'){back();return}
 const {icon,who,meters,kind}=stop,early=E.overnight(g),takePicture=kind==='pose';
 const depart=()=>{
  if(N.meeting(g,id)?.kind!==kind){back();return}
  dismiss();walkToSpot('dive',()=>submerge('D',{meet:id}))
 };
 const how=touchHints()?'点航向或手动游动都能停下。':'随时转向或按 F 停下。';
 const greet=takePicture?'靠近后点「向刺豚招手」，摆好姿势再点「给刺豚拍照」。':
  '靠近后点「聊聊'+who+'」'+(touchHints()?'':'或按 K')+(kind==='story'?'，亲自选回应。':'，听听近况。');
 panel('旧街会面 · '+who,'anchor',row(icon,stop.title,'旧街水下 · '+meters+' 米')+
  '<p>入水后会游向'+who+'。'+how+greet+'</p>'+
  hint(early?'已过白天。这一趟会先休息到明早。':'现在从栈桥出发，回港时是黄昏。')+
  actLine(action('返回',back,'blue'),action(early?'明早去旧街':'现在去旧街',depart)),back)
}
function neighbors(tab='here',back=dismiss){
 const list=NN.available(g),water=NN.available(g,'sea'),log=g.neighbors.choices;
 const again=()=>neighbors(tab,back);
 const visit=k=>{
  const m=mode==='harbor'&&N.meeting(g,k);
  if(!m)return '';
  const label=m.kind==='story'?'去找'+m.who:m.kind==='pose'?'去合影':'去闲聊';
  return action(label,()=>meetUnderwater(k,again),m.kind==='story'?'gold':'blue')
 };
 let body='<div class="strip">'+[['here','附近'],['chat','闲聊'],...['一','二','三','四','五'].map((n,i)=>[String(i+1),'第'+n+'章'])].map(([id,title])=>action(title,()=>neighbors(id,back),id===tab?'picked':'')).join('')+'</div>';
 if(tab==='chat'||tab==='all')body+=chatPanel(again,tab==='all');
 else if(tab==='here'){
  body+='<p class="em">街坊小剧场　'+Object.keys(log).length+' / 15　·　可选</p>';
  if(!list.length&&!water.length)body+=hint(g.route?'选择上面的任一章，可回看所有小剧场。':'现在没有新的小剧场。选上方章节可看见面时间。');
  for(const k of list){
   const [spot,who,when,title,ic]=NN.notes[k];
   body+=row(ic,who+' · '+title,(spot==='chef'?'隔壁面摊':placeName(spot))+'　·　'+when,action('去找'+who,()=>walkShort(k)))
  }
  for(const k of water){
   const m=N.meeting(g,k);
   if(m)body+=row(m.icon,m.who+' · '+m.title,'旧街 '+m.meters+' 米　·　'+(E.overnight(g)?'明早下海':'现在可去'),visit(k))
  }
  if(TideBonds.count(g)>=6){
   const names=TideBonds.available(g).map(k=>TideBonds.jobs[k].name);
   body+=hint('夜市热心肠　·　'+(names.length?'可推进支线　'+names.join('、'):'去人物图鉴查看下一次见面的时辰')+'。')
  }
  body+=actLine(action('人物图鉴',()=>bondBook(again)),action('找街坊闲聊',()=>neighbors('chat',back),'teal'),action('栈桥上的人 Y',peopleHere,'blue'),...(g.sold>=2?[action('今天见谁',()=>dockHours(again),'blue')]:[]));
  if(NN.picked(g,'1A')===0&&!g.neighbors.herb&&g.day<=g.neighbors.first+1)body+=hint('次日再交鱼，老摊主会送你一把葱花。');
  if(NN.picked(g,'1A')===1&&g.day===g.neighbors.first+1)body+=hint('老摊主提醒过，今早栈桥左侧的银鳞鱼更密。');
  if(g.neighbors.herb===1)body+=hint('老摊主那把葱花还在。下一份收费菜 +5 枚。');
 }else{
  for(const k of NN.ids.filter(id=>id[0]===tab)){
   const [spot,who,when,title,ic]=NN.notes[k],entry=log[k];
   const possible=list.includes(k);
   const go=entry||g.route?action('回看',()=>playShort(k,again,'port',true),'teal'):possible?action('去找'+who,()=>walkShort(k)):'';
   body+=row(ic,who+' · '+title,entry?'第 '+entry.day+' 天　·　'+esc(NN.plays[k].picks[entry.pick].label):when,go+visit(k));
   if(entry)body+=hint(esc(NN.message(k,entry.pick)))
  }
  body+=hint('现场选择只记录一次。通关后也能回看错过的场次，体验两种回应。回看不改变故事、库存或收入。')
 }
 const leave=tab==='all'?()=>neighbors('chat',back):back;
 body+=actLine(...(tab==='chat'&&g.route?[action('回听所有闲聊',()=>neighbors('all',back),'teal')]:[]),action('返回',leave,'blue'));
 panel('街坊手记','book',body,leave,true);
 for(const el of overlay.querySelectorAll('[data-hear]'))portrait(el,el.dataset.hear)
}

function budgetVisit(goal,tracking=null){
 dismiss();
 if(!goal){walkToSpot('dive',()=>submerge('D',{pierGoal:tracking}));return}
 if(goal.place==='ship'){toSpot('ship');return}
 const open=()=>home(()=>enterHome());
 if(roomActive){open();return}
 sceneShift('home',()=>{enterHome(false,dismiss,'down',true);open()})
}
function quoteAtPier(id,keep){
 const visit=()=>walkToSpot('chef',()=>pierBudget(id,keep));
 if(roomActive)leaveLoft(visit);else{dismiss();visit()}
}
function pierBudget(selected='',saveOne){
 TidePierBudgetUI.open(g,P,{a:action,bar:actLine,icon,panel,player:p=>{modalPlayer=p},go:budgetVisit,back:market,sell:basket,selected,saveOne})
}
function budgetReceipt(){
 const bill=TidePierBudget.receipt(g,P);
 if(!bill)return;
 const {item,goal:d,units,old,money,giftHerb,delivered}=bill;
 const plan={id:item.id,keep:item.keep},mark=g.afterSale;
 const delta=g.coins-d.cost,enough=delta>=0,loose=P.total(TideCounter.pantry(g).extra);
 const where=d.place==='ship'?'去船坞':'去老屋';
 const result=enough?'已够 · 办完还剩 '+delta+' 枚':'还差 '+(-delta)+' 枚';
 const extra=[old===1?'学会葱香煎鱼，换上八尾鱼篓':'',giftHerb?'老摊主送来葱花':'',delivered?'阿涛送来三尾鱼':''].filter(Boolean);
 const fish=item.qty.flatMap((n,i)=>n?[P.fish[i]+' × '+n]:[]).join('、');
 const leave=fn=>()=>{
  if(!mark||mark!==g.afterSale)return;
  delete g.afterSale;save();fn()
 };
 const close=leave(dismiss);
 panel('面摊交货　·　收入 '+money+' 枚','coin',row(d.icon,d.title+'　'+d.cost+' 枚',result)+
  '<p>卖出 '+units+' 尾　·　'+fish+'</p>'+
  '<p>钱袋 '+g.coins+' 枚　·　家里 '+sum()+' 尾，除开预订余 '+loose+' 尾。</p>'+
  (extra.length?hint(extra.join('。')+'。'):'')+hint(enough?TidePierBudget.effect(d,loose):'可以继续卖鱼或再下一趟海。')+
  actLine(action('回夜市',close,'blue'),action('再算一笔',leave(()=>pierBudget(plan.id,plan.keep)),'teal'),
   enough?action(where,leave(()=>budgetVisit(d))):action('再下海',leave(()=>budgetVisit(null,plan)))),close)
}
function lessonBar(){
 const q=P.apprenticeship(g);
 if(!q)return '';
 const first=q.done?P.fish[g.firstFish]:'',fish=icon(q.done?'fish'+g.firstFish:'net');
 const all=q.done&&q.fish&&g.coins+g.stock.reduce((n,x,i)=>n+x*P.price[i],0)>=P.cost.shop;
 const note=all?'交一尾即可学菜，练习用鱼由老摊主出。全卖够修灶，但第一桌得再捕一尾。':q.note;
 return '<div class="lesson-note"><div><span>'+fish+'已交 '+q.done+' / 2'+(q.done?' · '+first:'')+'</span>'+
  '<span>手头 '+q.fish+' 尾</span><span>'+icon('dish0')+'交满学煎鱼</span><span>'+icon('bag')+'换 8 格鱼篓</span></div>'+
  '<small>'+note+'</small></div>'
}
function openingPlan(place){
 const q=TidePierBudget.opening(g,P);
 if(!q)return '';
 const home=place==='home';
 let button='';
 if(q.next==='fish')button=action(g.shop?'补首桌鱼':'带目标下海',()=>budgetVisit(null,g.shop?null:{id:'shop',keep:true}),'teal');
 else if(q.next==='sell')button=action('看留鱼方案',()=>home?quoteAtPier('shop',true):pierBudget('shop',true),'teal');
 else if(q.next==='cook')button=action('去开摊',()=>go('shop'),'teal');
 else if(!home)button=action('去老屋',()=>budgetVisit({place:'house'}),'teal');
 return '<div class="first-table'+(q.ready?' ready':'')+'">'+icon(q.ready?'dish0':'net')+'<span><b>开张第一桌</b>　'+q.line+'</span>'+button+'</div>'
}
function market(){
 const single=g.sold===0,{held}=TideCounter.pantry(g);
 let body=g.sold<2?lessonBar():'<p>'+(g.shop?'老摊主 · 你家开了火，我这儿也照样收鱼。':'老摊主 · 还差多少修灶钱？有新鲜的鱼，尽管送来。')+'</p>';
 const choices=TidePierBudget.firstRepairs(g,P);
 if(choices.length)body='<div class="mp-compare">'+choices.map(({id,plan,saveOne,line})=>
  action(icon(plan.goal.icon)+'<span>'+plan.goal.title+'　'+plan.goal.cost+' 枚<small>'+line+'</small></span> ›',()=>pierBudget(id,saveOne),plan.enough?'teal':'blue')
 ).join('')+'</div>';
 if(g.sold>=2&&!g.served)body=(choices.length?body:'')+openingPlan('market');
 if(sum())body+='<div class="mp-stock">';
 for(let i=0;i<4;i++)if(g.stock[i])body+=row('fish'+i,P.fish[i]+' × '+g.stock[i],P.price[i]+' 枚 / 条'+(g.sold<2?'　卖后 '+(g.coins+P.price[i])+' 枚':'')+(held[i]?'　·　留 '+held[i]+' 尾':''),action('卖一条',()=>trade(i),held[i]===g.stock[i]?'blue':'gold'));
 if(sum())body+='</div>';
 body+=crewPickup(market);
 const preview=TidePierBudget.goals(g,P).length?action('分鱼试算',()=>pierBudget(),'teal'):'';
 const value=g.stock.reduce((v,n,i)=>v+n*P.price[i],0);
 if(sum()&&!single){
  const split=P.splitSale(g);
  if(split)body+=actLine(action('留一尾'+P.fish[split.id]+'，其余卖出 · '+split.amount+' 枚',()=>trade(-2),'teal'));
  body+=actLine(action('自选分鱼',basket,'teal'),preview,action('全部卖出 · '+value+' 枚',()=>trade(-1),'blue'));
 }else if(preview)body+=actLine(preview);
 if(!sum()&&g.sold>=2)body+='<p class="em">鱼篓空了。到栈桥再下一网吧。</p>';
 body+=actLine(action(E.overnight(g)?'明早下海':'去捕鱼',()=>{dismiss();toSpot('dive')},'blue'),action(sum()?'留着，先不卖':'返回码头',dismiss,'blue'));
 panel('隔壁面摊','bowl','<div class="mp-desk">'+body+sideHere('chef',market)+'</div>',dismiss,true)
}
function basket(initial=null,budget=null){
 const goBack=budget?()=>pierBudget(budget.id,budget.keep):market;
 const target=budget&&TidePierBudget.goals(g,P).find(q=>q.id===budget.id);
 const C=TideCounter,ticket=C.ticket(g,P);
 if(!ticket)return;
 const need=C.demand(g),hasOrders=P.total(need)>0;
 let qty=initial?initial.slice():C.plan(g,'none');
 const preset=kind=>{qty=C.plan(g,kind);show()};
 const rows=P.fish.map((name,i)=>{
  const button=(dir,text,tag)=>'<button type="button" aria-label="'+tag+name+'" data-basket="'+dir+'">'+text+'</button>';
  return '<article data-species="'+i+'">'+icon('fish'+i)+'<div><b>'+name+' × '+g.stock[i]+'</b><small>'+P.price[i]+' 枚 / 尾'+(need[i]?'　需留 '+need[i]:'')+'</small></div>'+
   '<div class="cart-qty">'+button('-','−','少卖一尾')+'<output>0</output>'+button('+','＋','多卖一尾')+'</div>'+
   button('all','卖尽','卖尽')+'<div class="cart-amount"></div><span></span></article>'
 }).join('');
 const settle=()=>trade(-3,()=>ticket(qty),qty,false,budget);
 const controls=actLine(...(hasOrders?[action('按单留鱼',()=>preset('orders'),'teal')]:[]),action('各留一尾',()=>preset('each'),'teal'),action('清空选择',()=>preset('none'),'blue'));
 panel('隔壁面摊 · 自选分鱼','bag','<div class="cart-head">交给老摊主的鱼'+controls+'</div><div id="fishCart">'+rows+'</div>'+
  '<div id="cartLine" aria-live="polite"></div><div id="cartNote"></div>'+
  actLine(action('确认卖出',settle),action(budget?'回试算':'返回面摊',goBack,'blue')),goBack,true);
 const form=by('fishCart'),confirm=overlay.querySelector('.action.gold');
 function show(){
  const q=C.quote(g,P,qty);
  if(!q)return market();
  [...form.children].forEach((el,i)=>{
   const buttons=el.querySelectorAll('button');
   buttons[0].disabled=!qty[i];
   buttons[1].disabled=buttons[2].disabled=qty[i]>=g.stock[i];
   el.querySelector('output').textContent=qty[i];
   el.querySelector('.cart-amount').textContent='留 '+q.keep[i]+' 尾';
   el.querySelector('span').textContent='+'+q.value[i]+' 枚';
   el.classList.toggle('short',!!q.missing[i])
  });
  confirm.disabled=!q.units;
  by('cartLine').textContent='卖 '+q.units+' 尾　留 '+P.total(q.keep)+' 尾　·　收 '+q.income+' 枚　·　结余 '+(g.coins+q.income)+' 枚';
  const miss=q.missing.flatMap((n,i)=>n?[P.fish[i]+' × '+n]:[]);
  by('cartNote').textContent=miss.length?'卖完还需补 '+miss.join('、'):hasOrders?'备菜单上的鱼都留够了。':'点加减改数量。「各留一尾」只留家里已有的鱼种。';
  if(target&&!miss.length){
   const rest=g.coins+q.income-target.cost;
   by('cartNote').textContent=target.title+' '+target.cost+' 枚　·　'+(rest<0?'还差 '+(-rest)+' 枚':g.sold===1&&!q.units?'要再供一次货才学会煎鱼':'办完余 '+rest+' 枚')
  }
  const noPlate=!g.served&&!miss.length&&q.units&&P.total(q.keep)===0&&(g.shop||g.coins+q.income>=P.cost.shop);
  if(noPlate)by('cartNote').textContent=(target?by('cartNote').textContent+'　·　':'')+'全卖后第一桌还需再捕一尾。';
  by('cartNote').classList.toggle('short',!!noPlate||!!miss.length||!!(target&&g.coins+q.income<target.cost))
 }
 form.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-basket]');
  if(!btn||btn.disabled)return;
  const i=Number(btn.closest('article').dataset.species);
  qty[i]=btn.dataset.basket==='all'?g.stock[i]:clamp(qty[i]+(btn.dataset.basket==='+'?1:-1),0,g.stock[i]);
  show()
 });
 show()
}
function trade(id,ticket=null,custom=null,approve=false,budget=null){
 const plan=TideProvision.sale(g,id,custom);
 if(!TideCounter.canPay(g,plan?.bill||{units:1,income:P.price[id]})){toast('这笔鱼钱超出存档上限，鱼仍在家里。');return}
 if(!approve){
  if(plan?.loss){
   const {bill,risk,alternative,safe}=plan;
   const cancel=id===-3?()=>basket(custom,budget):market;
   const swap=()=>trade(-3,()=>TideCounter.ticket(g,P)?.(safe),safe,false,budget);
   const accept=()=>trade(id,ticket,custom,true,budget);
   const inspect=()=>fishOrdersPanel(risk.findIndex(Boolean),()=>{
    // 可能已从明细里交了鱼或改了订单。重新核价，只带回尚能卖出的数量。
    if(id===-3&&sum())basket(custom.map((n,i)=>Math.min(n,g.stock[i])),budget);
    else market()
   });
   const label=alternative.units?'只卖空闲的 '+alternative.units+' 尾，能收 '+alternative.income+' 枚。':'选中的鱼都有安排。';
   panel('这批鱼有预留','bag',row('bag','卖出 '+bill.units+' 尾，收 '+bill.income+' 枚','其中预留了 '+fishList(risk))+
    '<p>'+label+'原有订单和备菜单都保留。卖掉预留的鱼，之后得补回来。</p>'+
    actLine(action(id===-3?'返回分鱼':'返回面摊',cancel,'blue'),action('查看分鱼',inspect,'teal'),...(alternative.units?[action('只卖空闲鱼',swap,'teal')]:[]),
     action('照原数卖',accept)),cancel,true);return
  }
 }
 const old=g.sold;let money=0;
 if(id===-3){
  const bill=ticket?.();if(!bill){market();toast('鱼货数量有变化，请重新核对。');return}
  money=bill.income;id=P.total(bill.keep)?-2:-1
 }
 else if(id===-2){money=P.splitSale(g,true)?.amount||0}
 else if(id===-1)for(let i=0;i<4;i++)money+=P.sell(g,i,true);
 else money=P.sell(g,id);
 if(!money)return;
 P.log(g,TidePierBudget.saleText(money));const delivered=P.evening(g),giftHerb=NN.receive(g);
 if(giftHerb)P.log(g,TidePierBudget.herbText);
 if(budget)g.afterSale=TidePierBudget.remember(g,P,budget,custom);
 dismiss();save();sfx('coin');
 const reward=()=>{if(g.afterSale){dirty();budgetReceipt();return}toast('鱼钱 +'+money+(!old?(sum()?'　·　还有鱼，再交一尾学煎鱼':'　·　点左上任务，明早再捕一尾学煎鱼'):'')+(giftHerb?'　·　老摊主送来葱花，下份收费菜 +5 枚':'')+(delivered?'　·　阿涛送来三尾鱼':'')+(old<2&&g.sold>=2?'　·　学会葱香煎鱼，换上 8 尾鱼篓':''));dirty()};
 if(!old)story('1.2',reward);
 else if(old<2)lesson(reward);
 else if(id===-2&&g.shop&&!prefs.brief)story('2.2-留鱼',reward);
 else if(id===-1&&g.shop)story('2.2-全卖',reward);
 else reward()
}
// 临时去听一段，回来仍由玩家确认原先的动作。读档时只重建本地按钮，不接受序列化的回调。
function resumeDeparture(plan){
 const {step,barter,goal}=plan;
 const cancel=step==='home'||step==='shop'?(barter?roofOffer:home):dismiss;
 const confirm=step==='dive'?()=>submerge('D',TideDeparture.wanted(g,plan),true)
   :step==='rest'?()=>morning(goal?()=>dayVisit(goal,dismiss):newDay)
   :()=>repair(step,barter,true);
 beforeLeaving(step,confirm,cancel,barter,goal,plan)
}
function beforeLeaving(step,confirm,cancel=dismiss,barter=false,wanted=-1,plan=null){
 if(!plan&&!prefs.farewell||mode!=='harbor'||g.heart)return false;
 const list=NN.farewell(g,step);
 if(!plan&&!list.length)return false;
 const leaving=step==='dive',repairing=step==='shop'||step==='home';
 if(roomActive)resetRoom();
 if(!plan)plan=TideDeparture.plan(g,P,step,barter,wanted);
 const stamp={...TidePassage.at('departure'),plan,spot:{zone:portZone,x:g.x,floor:''}};
 g.passage=stamp;save();
 const next=TideDeparture.name(plan)+(repairing?' · '+(barter?P.roofTerms.materials:P.cost[step]):'');
 const detail=TideDeparture.detail(g,P,plan);
 const heard=plan.offers.filter(k=>g.neighbors.choices[k]).map(k=>NN.notes[k][3]);
 const when=repairing?'修缮前':leaving?'下海前':'收摊前';
 const again=()=>beforeLeaving(step,confirm,cancel,barter,wanted,plan);
 const close=fn=>()=>{
  if(g.passage!==stamp)return;
  g.passage=null;save();dismiss();fn()
 };
 const rows=list.map(k=>{
  const [spot,who,,title,ic]=NN.notes[k];
  const goSee=()=>{
   if(g.passage!==stamp)return;
   // 在去碰面的路上关页，磁盘上仍留着原来的选择。对白开始才换成剧场进度。
   g.passage=null;
   if(repairing)playShort(k,again,'port',false,null,plan);
   else walkShort(k,again,plan)
  };
  return row(ic,title+' · '+who,({chef:'隔壁面摊',house:'老屋门口',dive:'栈桥边',ship:'东边船坞',shop:'红棚摊前'})[spot],
   action(k==='1B'?'去听雨':'去找'+who,goSee,'teal'))
 }).join('');
 const stay=close(cancel);
 panel('临行前的街坊','moon','<p>第 '+g.day+' 天　·　'+(detail?next+' · '+esc(detail):when+(list.length?'，还能听听这几件小事。':'的事都聊完了。'))+'</p>'+
  (heard.length?hint('已听过 · '+heard.join('、')):'')+rows+
  hint(list.length?'聊完仍可回来选。错过的故事通关后可回看，提醒可在操作设置关闭。':repairing?'尚未扣款。确认修缮，或回去再想想。':'原计划还在。现在继续，或先留下逛逛。')+
  actLine(action(next,close(confirm)),action(repairing?'再想想':'先留下',stay,'blue')),stay,true);
 return true
}
function submerge(zone='D',wanted=-1,accepted=false){
 leaveStrand();
 if(roomActive)resetRoom();
 if(!Object.hasOwn(waters,zone)||(zone!=='D'&&!g.endings.includes(zone)))zone='D';
 if(!accepted&&beforeLeaving('dive',()=>submerge(zone,wanted,true),dismiss,false,wanted))return;
 if(E.overnight(g)){
  morning(()=>submerge(zone,wanted,true));return
 }
 launchSequence(zone,wanted)
}
function launchSequence(zone,wanted,preview=false){
 const lengthMode=TideLaunch.lengthMode(prefs,g.visits,preview);
 if(lengthMode==='skip'){dismiss();sfx('dive');enterWater(zone,wanted);return}
 crossing.cancel();clearCurtain();releaseInput();clearTimeout(noticeTimer);msg.className='';msg.textContent='';
 layer('panel');cue=null;onPrev=null;stageWalk=null;
 modalPlayer=TideLaunch.play({overlay,pics:seascapes,water:waters[zone],sound:sfx,day:g.day,zone,
  brief:lengthMode==='brief',
  finish:()=>{dismiss();enterWater(zone,wanted)}
 });
 onEscape=onNext=modalPlayer.skip;dialogFocus()
}
function enterWater(zone,wanted){
 rescueStamp='';rescueWarned=false;rescueBase=save()&&!review?saved:null;
 mode='dive';scenery.className='';clearInput();clearTimeout(noticeTimer);msg.className='';msg.textContent='';for(const id of ['sonic','hit','tidal','wreck'])TidePaint.image(id);
 const homeWater=zone==='D';
 dive=createDive({zone,expedition:g,landmarks:N.points(g,{zone,cargo:[],rank:P.rank(g.xp),chest:g.chest,found:g.lamp}),onGather:()=>sfx('coin'),stamp:g.bonds.turtle.done,mirror:g.bonds.keeper.done,padCamera:usingPad(),coast:E.survey(g,zone),relaxed:prefs.relaxed,steady:prefs.steady,bg:waters[zone],xp:g.xp,harpoon:TideRevival.has(g,3),level:g.tank?1:0,capacity:P.capacity(g),chest:!homeWater||g.chest,hasLamp:!homeWater||g.lamp,
  post:homeWater?N.people(g,{zone,cargo:[]}).find(o=>o.k==='turtle'):null,
  arrive:false,firstNet:homeWater&&!g.sold,
  elite:!homeWater||g.elite,rescued:!homeWater||g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart,trialRun:homeWater&&g.heart&&!g.trial,
  allowCastNet:hasCastNet(),onHaul:hauled,companion:homeWater&&!!g.route,
  onWarning:()=>sfx('horn'),onReady:()=>sfx('bell'),onBuckle:()=>sfx('stamp'),onChain:()=>sfx('stamp'),
  onRelease:()=>{holdCast=false;keys.delete('Space');courseId=''},
  onCatch:()=>sfx('net'),onMessage:s=>toast(taskTip(s),1950),onFind:()=>toast('获得旧鱼灯 · 回港挂在红棚摊前'),onExit:surface});
 dive.state.cargo=[];dive.state.zone=zone;
 if(wanted?.lunch&&TideMeetings.lunchBox(g,P))dive.state.lunchTrip=true;
 if(wanted?.pierGoal&&TidePierBudget.goals(g,P).some(d=>d.id===wanted.pierGoal.id))dive.state.pierGoal={...wanted.pierGoal};
 TideDiveLog.start(dive.state,g.day);
 if(wanted?.trace){traceCourse(wanted.trace);return}
 if(wanted?.caseTrip){
  const s=dive.state;s.caseTrip=wanted.caseTrip;
  const p=N.points(g,s).find(o=>o.key===wanted.clue);
  if(p&&!(s.rank<p.rank)){seenUI='';startCourse(p.key);return}
 }
 seenUI='';diveUI();if(wanted?.upgrade){startUpgrade(wanted.upgrade,wanted.rescue,wanted.first,wanted.order)}else if(wanted?.meet&&zone==='D'&&N.meeting(g,wanted.meet)){startCourse('side'+wanted.meet)}else if(wanted?.migration){followShoal()}else if(wanted?.recipe==='chest'||wanted?.recipe==='king'){startCourse(wanted.recipe)}else if(Number.isInteger(wanted?.supply)){startSupply(wanted.supply)}else if(wanted===-2){seek(-1);toast('清理海域 · 靠近自动回收，X 规划路线',2250)}else if(wanted>=0){seek(wanted);toast('追踪 · '+P.fish[wanted]+'　锁定后按出招',2150)}else if(!g.visits&&!dive.state.entering)toast('按空格收网，捕到一尾就能回港。',2400)
}
function landingOrders(shipment,nextLink){
 if(!shipment)return '';
 const {kept,free,missing,requested,ready,due}=shipment;
 const label='按单预留 '+kept+' / '+requested+' 尾　·　'+(free?'余鱼 '+free+' 尾':kept?'没有余鱼':'家里还没鱼');
 const advance=ready.length;
 const notice=advance===1?ready[0].client.name+'等着吃'+P.food[ready[0].dish]:advance?'到店 '+due+' 位，现有鱼够做 '+advance+' 桌':due?due+' 位熟客待备鱼':kept?'已按备菜单留鱼':'备菜单等待补鱼';
 const tip=notice+(P.total(missing)?'　·　还缺 '+fishList(missing):'　·　食材已齐');
 const view=()=>{dismiss();walkToSpot('shop',()=>regularBook())};
 const go=advance?nextLink('看熟客单','读完看熟客单',view,{id:'regular'},'gold'):nextLink('看备菜单','读完看备菜单',()=>provisionDesk(),{id:'orders'});
 return '<div class="lt-hold">'+row(advance?'dish'+ready[0].dish:'bag',label,tip,go)+'</div>'
}
// 普通返回和从标题续读共用这一段。先完成章节，再打开委托簿或前往指定地点。
// 此处从不调用下潜结算、收钱、扣鱼或换日。出口只消费一次。
function followReturn(local){
 if(g.afterDive?.trial)chapterCard(()=>finishReturn(local));
 else finishReturn(local)
}
function finishReturn(local){
 const mark=g.afterDive;
 if(!mark){local?.();return}
 delete g.afterDive;save();
 if(mark.job){board(mark.job[0],mark.home?enterHome:dismiss);return}
 if(mark.home){enterHome();return}
 if(local){local();return}
 const t=mark.to;
 switch(t?.id){
  case 'market':go('chef');break;
  case 'cook':go('shop');break;
  case 'regular':dismiss();walkToSpot('shop',()=>regularBook());break;
  case 'orders':provisionDesk();break;
  case 'plan':quoteAtPier('shop',true);break;
  case 'budget':quoteAtPier(t.goal,t.keep);break;
  case 'repair':budgetVisit({place:'house'});break;
  case 'lunch':go('guest');break;
  case 'evidence':dismiss();walkToSpot('ship',()=>evidenceDesk(t.focus==='all'?'':t.focus));break;
  case 'gear':gearPlan(t.tool,dismiss,t.zone,t.rescue,t.order?t.tool:-1);break
 }
}
function surface(reason){
 if(!dive)return;
 const d=dive.state,oldRank=P.rank(g.xp);
 TideDiveLog.watch(d,dive.elapsed);
 const {next,unit,scenes,trial,repaired,crewArrival,crewFish,rewards,deliveries}=TideLanding.prepare(g,d,prefs.brief,words,'',reason||'back');
 hud.classList.remove('descending');dive=null;mode='harbor';g=next;placeInPort(true);clearInput();dirty();fade();sfx('bell');
 const goHomeNow=reason==='home';
 const name=goHomeNow?(deliveries.length?'平安返航 · 先看委托再回家':'平安返航 · 准备回家'):reason==='pier'?'沿木梯回到栈桥':reason==='full'?(g.sold<2?'小铁桶装满了':'鱼篓装满了'):reason==='oxygen'?'氧气用尽 · 安全返航':'平安返航';
 const instantHome=goHomeNow&&!unit&&!rewards.length&&!scenes.length&&!deliveries.length&&!crewArrival;
 const forward=!instantHome&&TideHomeward.remember(g,P,{home:goHomeNow,trial,job:deliveries[0]||''});
 if(forward)g.afterDive=forward;
 if(save()&&rescueBase)archive.forget(rescueBase);
 rescueBase=null;
 if(instantHome){
  enterHome();toast('已平安回到奶奶的老屋（安全区）');return
 }
 const route=()=>TideLanding.onward({scenes,trial,deliveries},goHomeNow,g.said,words);
 const leave=(run,to)=>{
  if(to&&route().optional)g.afterDive=TideHomeward.remember(g,P,{to});
  dismiss();story(scenes,()=>followReturn(run))
 };
 const after=()=>leave();
 const shipment=TideCounter.onLanding(g,P);
 const track=TideDiveLog.close(d,reason||'back');
 const quote=d.pierGoal&&TidePierBudget.option(g,P,d.pierGoal.id,d.pierGoal.keep);
 const checkBudget=()=>quoteAtPier(d.pierGoal.id,d.pierGoal.keep);
 const opening=quote?TidePierBudget.shopTip(g,P,quote,d.pierGoal.keep):TidePierBudget.opening(g,P);
 const tin=d.lunchTrip&&TideMeetings.lunchBox(g,P);
 const evidenceAt=TideCasebook.arrival(g,d);
 const visitDesk=()=>{dismiss();walkToSpot('ship',()=>evidenceDesk(evidenceAt==='all'?'':evidenceAt))};
 // 航迹或升级页返回时，按当前面板重新绑定熟客单与升级入口。结算只在上方执行一次。
 const show=()=>{
  let summary='<div class="summary">'+d.bag.map((n,i)=>n?'<span>'+icon('fish'+i)+P.fish[i]+' × '+n+'</span>':'').join('')+'</div>';
  if(crewArrival)summary+=row('net','阿涛送到摊前 · 3 尾',TideShallow.label(crewFish)+'　·　家中现有 '+sum()+' 尾');
  if(d.netHauls&&d.netFish)summary+=hint('手抛网　·　收网 '+d.netHauls+' 次，留下 '+d.netFish+' 尾，已计入本趟渔获。');
  else if(d.netHauls)summary+=hint('手抛网　·　空网 '+d.netHauls+' 次。下次等鱼游进圈、网沿变金再收。');
  const returnRoute=route(),{unread,optional}=returnRoute;
  const nextLink=(label,afterStory,run,to,color='teal')=>!optional?'':unread?action(afterStory,()=>leave(run,to),color):action(label,run,color);
  summary+=landingOrders(shipment,nextLink);
  if(g.sold<2)summary+=lessonBar();
  if(!unit)summary+='<p>'+(rewards.length?'本趟未捕鱼，已记下以下收获。':d.trash?'本趟未捕鱼，清理进度和经验已保留。':trial?'潮汐之心试用完毕。':crewArrival?'本趟未捕鱼，阿涛送来的鱼已经入库。':'本趟未捕鱼。')+'</p>';
  const unlocked=P.weapons.slice(oldRank+1,d.rank+1).join('、');
  summary+='<p>本次净海 '+d.trash+' 件　·　累计经验 '+g.xp+'　·　等级 '+d.rank+(unlocked?'　·　解锁'+unlocked:'')+'</p>';
  if(d.gearGoal&&d.rank<d.gearGoal.id){
   const {id,key}=d.gearGoal;
   const retry=nextLink('看下趟路线','读完看路线',()=>gearPlan(id,show,d.zone,key,d.gearGoal.order?id:-1),
    {id:'gear',tool:id,zone:d.zone,rescue:key||'',order:!!d.gearGoal.order});
   summary+=row('weapon'+id,P.weapons[id]+'还差 '+(TideShoals.threshold[id]-g.xp)+' XP','经验已带回，可从手记继续规划。',retry)
  }
  if(repaired)summary+=row('shell',repaired+' · 全部清理完毕','留意回游的鱼群。按 I 查看海域手记。');
  if(trial&&d.wake)summary+=hint(TideHeartWake.result(d));
  else if(d.chargedPulses)summary+=hint('潮汐之心 · 满蓄力 '+d.chargedPulses+' 次');
  if(rewards.length)summary+='<p class="em">'+rewards.join('　/　')+'</p>';
  if(!review&&!persistent)summary+='<p class="neg">'+(otherJourney()?'另一窗口已更改进度。':'本机保存失败。')+'收获只在本页，回码头后请另存或导出。</p>';
  if(tin)summary+=hint('船工的饭盒　·　'+(tin.enough?tin.tip:'还没有鱼。下次补到一尾，再回长凳。'));
  if(opening&&!quote)summary+=hint('开张第一桌　·　'+opening.line);
  if(opening&&quote)summary+=hint('一楼开摊　·　'+(opening.receipt||opening.note));
  else if(quote)summary+=hint('面摊试算　·　'+quote.goal.title+'　'+(quote.short?'还差 '+quote.short+' 枚':quote.lesson?'还要供一次鱼':quote.bill.units?'卖 '+quote.bill.units+' 尾就够，留 '+quote.left+' 尾余鱼':'钱已够，不用卖鱼')+'。');
  const repairHere=opening?.ready&&!g.shop&&g.coins>=P.cost.shop;
  const buttons=TideLanding.steps(returnRoute,{learning:g.sold<2,stock:sum(),unit,goal:objective()[0],
   evidence:evidenceAt,tin:!!tin,quote:!!quote,opening:opening?.next,repair:repairHere,shop:g.shop,
   readyOrders:!!shipment?.ready?.length,trace:!!track,night:E.overnight(g),home:goHomeNow});
  const actions={after,home:()=>{dismiss();enterHome()},market:()=>go('chef'),cook:()=>go('shop'),
   fish:()=>go('dive'),lunch:()=>go('guest'),repair:()=>budgetVisit({place:'house'}),
   evidence:visitDesk,plan:()=>quoteAtPier('shop',true),budget:checkBudget,
   trace:()=>showTrace(track,d.zone,show,'arrival')};
  const links=buttons.map(({id,label,color})=>{
   const fn=actions[id];
   if(!unread||id==='after'||id==='trace')return action(label,fn,color);
   const to=id==='budget'?{id,goal:d.pierGoal.id,keep:!!d.pierGoal.keep}:id==='evidence'?{id,focus:evidenceAt}:{id};
   return action(label,()=>leave(fn,to),color)
  });
  panel(name,'bag',summary+actLine(...links.filter(Boolean)),after,!!(track||shipment))
 };
 show()
}

// 学会第一道菜后可换用手抛网。保持原来的渔具，收起后照常追鱼、解救和移动。
function hasCastNet(){return g.sold>=2&&(!g.heart||g.trial)}
function toggleCastNet(){
 if(mode!=='dive'||!dive||!hasCastNet())return;
 const s=dive.state;
 if(s.hand){
  if(s.hand.phase==='haul')return;
  dive.abortNet();releaseInput();diveUI();toast('已收起抛网',980);return
 }
 if(!dive.readyToAim()){
  toast(s.cooldown>0||s.charging||s.winding?'收招后再抛网':'先避开冲撞和尖刺，等警示结束再抛网');return
 }
 const bill=supplies();
 if(!dive.beginNet(bill.items.map(a=>a.left),!!supplyRun))return;
 releaseInput();supplyRun=null;netRun=null;gearRun=null;courseId='';
 clearTimeout(noticeTimer);msg.className='';msg.textContent='';
 sfx('knock');diveUI()
}
function castNetHUD(s,put){
 const h=s.hand,aim=h.phase==='aim',haul=h.phase==='haul',open=h.phase==='open';
 const name=h.filter===-1?'不限鱼种':h.filter===-2?'只补订单':'只留'+P.fish[h.filter];
 const n=haul?h.haulFish.length:h.eligible.length;
 const clue=aim?(touchHints()?'拖动网圈 · 点鱼种切换 · 点抛出':'拖动或用方向键瞄准 · Q 选鱼 · 空格抛出'):haul?'收网中':open?
  (h.glow?'网已张满 · 按收网':h.age<h.opening?'网圈正在展开 · 看准再收':'网圈正在缩小 · 及时收网'):(h.queued?'落水时收网':'抛网中 · 等网圈张开');
 const dock=by('hud').querySelector('.dock');
 dock.classList.add('net-mode');dock.classList.toggle('net-wide',h.glow);dock.classList.toggle('in-flight',!aim);
 by('gearcase').hidden=true;
 put('castMode',haul?'回收中':'收起');put('gear',name);put('cast',aim?'抛出':haul?'收网中':h.queued?'等落网':'收网');
 put('guide',clue);put('seagoal',(haul?'入篓 ':aim?'圈内可留 ':open?'现在收 ':h.queued?'落水收口':'抛网中')+((aim||open||haul)?n+' 尾':'')+' · '+name);
 by('seaTalk').hidden=true;by('seagoal').className='depth net-count'+(h.glow?' full':'');
 by('guide').className='aim net-guide'+(h.glow?' full':'')
}
function closeHandNet(){
 keys.delete('Space');queuedCast=0;holdCast=false;
 const h=dive.state.hand;
 if(!h)return;
 if(h.phase==='aim'||h.phase==='open')sfx(h.phase==='aim'?'net':'stamp');
 dive.cast();diveUI()
}
function hauled(quantity){
 sfx('net');
 const list=quantity.map((n,i)=>n?P.fish[i]+' +'+n:'').filter(Boolean);
 let note='';
 if(dive?.state.hand?.filter===-2){
  const plan=supplies();
  supplyRun=plan.next?plan:null;
  if(!plan.left)note='　·　备齐了';
  else if(plan.next)note='　·　F 追'+P.fish[plan.next.id]
 }
 if(list.length)toast('收网　'+list.join('　')+strikeNote(dive.state)+note,1650)
}

// 水下只对结算副本试算。收鱼、收货、换目标后再算，平时的游动帧只复用一句提示。
function diveBudget(back=dismiss,selected=''){
 if(mode!=='dive'||!dive)return;
 if(!TidePierBudget.goals(g,P).length){toast(g.sold?'老屋和船坞已备齐。':'先给老摊主卖第一尾鱼。');return}
 const s=dive.state;
 const projection=TideLanding.prepare(g,s,prefs.brief,words,s.openStory,'live');
 const apply=plan=>{s.pierGoal=plan;s.pierEstimate=null;seenUI='';dismiss()};
 TidePierBudgetUI.open(projection.next,P,{a:action,bar:actLine,icon,panel,player:p=>{modalPlayer=p},back,
  selected:selected||s.pierGoal?.id,saveOne:s.pierGoal?.keep,sea:{apply,tracked:!!s.pierGoal,crew:projection.crewArrival,fish:projection.unit}})
}
function diveBudgetHint(s){
 const button=by('pierEstimate'),goal=s.pierGoal;
 if(!button||!goal)return;
 button.hidden=!!(s.guard||s.entering||s.hand||s.rescue);
 if(button.hidden)return;
 const key=[...s.bag,s.cargo?.length,s.pulses>0,g.coins,g.crewAway,g.stock[0],goal.id,goal.keep].join(',');
 if(s.pierEstimate?.key!==key){
  const {next}=TideLanding.prepare(g,s,prefs.brief,words,s.openStory,'live');
  const p=TidePierBudget.option(next,P,goal.id,goal.keep);
  const tip=TidePierBudget.shopTip(next,P,p,goal.keep);
  const label=tip?tip.label:p?p.goal.title+' · '+(p.short?'还差 '+p.short+' 枚':p.lesson?'还要供货':p.bill.units?'卖 '+p.bill.units+' 尾够':'钱已够'):'查看试算';
  s.pierEstimate={key,label,ready:tip?tip.ready:!!p?.enough}
 }
 const {label,ready}=s.pierEstimate;
 if(button.textContent!==label+' ›')button.textContent=label+' ›';
 button.classList.toggle('met',ready)
}
// 只在饭盒页发起的补鱼航次里临时改路。手动选点、抛网、救援和委托优先。
function lunchCourse(s,nearby){
 if(!s.lunchTrip||courseId||s.mark||s.hand||s.guard||nearby||s.entering||s.atPier||s.charging||s.winding||s.chestNear||s.lampNear||
    s.pierGoal||s.rescue||gearRun||netRun||supplyRun||s.cargo?.length)return null;
 const key=[...s.bag,g.crewAway,...g.stock].join(',');
 if(s.boxTip?.key!==key||s.boxTip?.ref?.caught){
  const {next,crewArrival,unit}=TideLanding.prepare(g,s,prefs.brief,words,s.openStory,'live');
  const box=TideMeetings.lunchBox(next,P);
  s.boxTip={key,ready:!!box?.free,crew:crewArrival&&!unit,ref:TideMeetings.lunchTarget(box,s,dive.survey().fish)}
 }
 return s.boxTip
}
function updateNetButton(s,nearby){
 const label=by('cast'),button=label?.parentElement;
 if(!button)return;
 const off=!!(s.hand||nearby||s.rescue||s.chestNear||s.lampNear||s.entering);
 const n=off?0:s.inSight||0,waiting=!off&&s.cooldown>0;
 const tag=n?'×'+n:waiting&&queuedCast?'已接':'';
 if(button.dataset.haul!==tag)button.dataset.haul=tag;
 const scale=waiting?String(Math.round(100*(1-s.recovery))):'';
 if(button.dataset.windup!==scale){
  button.dataset.windup=scale;
  button.style.setProperty('--net-progress',waiting?String(Number(scale)/100):'0')
 }
 const hold=by('hold').parentElement;
 const note='查看网圈与本趟鱼篓 · Y　'+(n?'现在可捕 '+n+' 尾':'');
 if(hold.title!==note)hold.title=note
}
function catchPreview(){
 if(!dive||mode!=='dive')return;
 const s=dive.state;
 if(s.hand||s.winding||s.charging){toast(s.hand?'先收起手抛网，再查看网圈。':'先完成蓄力，再查看网圈。');return}
 const blocked=!s.mark&&seaNear(s),q=dive.inspectAim();
 const reason=blocked?'visit':q.block;
 const busyLine={ladder:'沿木梯下水后再看网圈',treasure:s.lampNear?'出招会捞起鱼灯':'出招会打开宝箱',rescue:'当前靠近了被困的鱼',visit:'靠近'+(blocked?.name||'水下朋友')+'，出招会先互动',
   waste:'正在追踪回收物',wait:'正在收招，稍后再看',chasing:'正在追'+P.fish[s.mark?.id]+'，鱼还没进圈',full:'已经装满，准备返港'};
 const n=reason?0:q.take,xp=reason?0:q.points;
 const lead=busyLine[reason]||(n?'现在出招 · 可捕 '+n+' 尾　+'+xp+' XP':'附近还没有能捕到的鱼');
 const route=!!(netRun||gearRun||supplyRun||courseId&&courseId!=='mark');
 const hidden=['ladder','rescue','full'].includes(reason);
 const rows=q.rows.map(o=>{
  const pick=()=>{
   const ref=dive?.fishingPoint(o.id);if(!ref)return catchPreview();
   seek(o.id,ref)
  };
  const can=!hidden&&o.focus&&!o.marked;
  const verb=o.marked?'追踪中':!o.open?'需 '+o.threshold+' XP':hidden?'稍后再追':!o.focus?'视野外':o.inRange?'优先收这尾':'追最近一尾';
  return '<div class="ng-line'+(!reason&&o.take?' near':'')+'"><span>'+key(o.id+1)+icon('fish'+o.id)+P.fish[o.id]+'</span><span>'+o.held+'</span><span>'+o.visible+'</span><span>'+(!o.open?'—':o.pooled)+'</span><b>'+(!reason&&o.take?'+'+o.take:'—')+'</b>'+
   action(verb,pick,'ng-pick '+(o.marked?'gold':'teal'),!can)+'</div>'
 }).join('');
 const head='<div class="ng-head"><span>'+P.weapons[q.weapon]+'　·　空位 '+q.free+'</span><b>'+lead+'</b><span>'+q.xp+' XP</span></div>';
 const order=s.hunting&&q.pooled&&!reason&&!n?'正在闪避 · 等绿环或换武器。':n&&q.pooled>n?(q.free===n?'只剩 '+q.free+' 个空位。':s.hunting&&s.weapon===1?'冲刺中的鱼会逃网。':'这种渔具一次捕一尾。')+'优先锁定的鱼，其次选离你最近的。':
  n?'「可捕」是这一刻能入篓的数量，回到水下还得自己出招。':'点鱼种追踪视野内最近的一尾，等鱼发亮再出招。';
 const tip=route?'改追鱼会退出当前航向。直接返回会沿原路继续。':hidden?'离开这里后可重新选鱼。查看时暂停耗氧。':'查看时暂停耗氧。返回后鱼会游动，数量会跟着变。';
 const clear=s.mark?action('取消追踪',()=>{takeDiveControl();dismiss()},'blue'):'';
 panel('网圈与鱼篓','net','<div id="net-glance">'+head+
  '<div class="ng-line ng-title"><span>鱼种</span><span>已捕</span><span>看见</span><span>射程内</span><span>可捕</span><span>追踪</span></div>'+
  rows+hint(order+'<br>'+tip)+actLine(action('返回水下',dismiss),clear,action('鱼篓详情',()=>book('bag'),'blue'))+'</div>',dismiss,true)
}
function diveUI(){
 if(!dive)return;
 const s=dive.state,n=P.total(s.bag);
 let nearby=s.mark?null:seaNear(s),cap=s.mark?(s.mark.id<0?'靠近自动回收':s.markReady?'已锁定'+P.fish[s.mark.id]+' · 按出招':'正在追踪'+P.fish[s.mark.id]):nearby?nearby.label:s.guard?s.rescueTip+' · '+s.guard.broken+' / 3':s.chestNear?'打开宝箱':s.lampNear?'捞起鱼灯':s.near>=0?'捕捉'+P.fish[s.near]:P.weapons[s.weapon];
 if(!seenUI){
  if(prefs.compact){
   hud.innerHTML='<button type="button" class="mission air compact-air" data-cmd="nav" aria-label="打开潜点图与采集路线"><div><span class="sub"><span>氧气 · <b id="meter"></b></span><span id="oxy"></span></span><span class="meter"><i id="airfill"></i></span><span id="lvl" hidden></span></div></button>'+
   '<div class="corner compact-corner"><button class="badge ng-count" data-cmd="netGlance" aria-keyshortcuts="Y">'+icon('bag')+'<span id="hold"></span></button><button class="action gold home-btn" data-cmd="gohome" title="安全返航并回到老屋 · Shift+H / Home">'+icon('lamp')+'回家</button><button class="action teal" data-cmd="return">返港 '+key('R')+'</button><button class="badge drawer-btn" data-cmd="drawer" title="展开水下工具抽屉">'+icon('menu')+'<span>工具</span></button></div>'+
   '<button data-cmd="heading" id="seagoal" class="depth"></button><div class="aim" id="guide"></div><button id="seaTalk" data-cmd="seaTalk" class="action teal" hidden></button>'+
   '<div class="dock compact-dock">'+(hasCastNet()?'<button class="hotkey" data-cmd="thrownet">'+key('T')+' <span id="castMode">抛网</span></button>':'')+'<button class="hotkey" data-cmd="switch">'+key('Q')+' <canvas id="gearcase" width="48" height="48" aria-hidden="true"></canvas><span id="gear"></span></button><button class="action gold" data-cmd="cast">'+key('空格')+' <span id="cast"></span></button></div>';
  }else{
   hud.innerHTML='<div class="mission air"><div><span class="sub"><span>氧气</span><span id="oxy"></span></span><span class="meter"><i id="airfill"></i></span></div></div>'+
   '<div class="diveSide"><span class="badge" id="lvl"></span><span class="badge" id="meter"></span><button class="action blue chartkey" data-cmd="nav">潜点图 '+key('M')+'</button><button class="action blue chartkey" data-cmd="lens">取景 '+key('C')+'</button></div>'+
   '<div class="corner"><button class="badge ng-count" data-cmd="netGlance" aria-keyshortcuts="Y">'+icon('bag')+'<span id="hold"></span></button><button class="action gold home-btn" data-cmd="gohome" title="安全返航并回到老屋 · Shift+H / Home">'+icon('lamp')+'回家</button><button class="action teal" data-cmd="return">返港 '+key('R')+'</button>'+tool('menu','pause','暂停')+'</div>'+
   '<button data-cmd="heading" id="seagoal" class="depth"></button><div class="aim" id="guide"></div><button id="seaTalk" data-cmd="seaTalk" class="action teal" hidden></button>'+
   '<div class="dock">'+(hasCastNet()?'<button class="hotkey" data-cmd="thrownet">'+key('T')+' <span id="castMode">抛网</span></button>':'')+'<button class="hotkey" data-cmd="switch">'+key('Q')+' <canvas id="gearcase" width="48" height="48" aria-hidden="true"></canvas><span id="gear"></span></button><button class="action gold" data-cmd="cast">'+key('空格')+' <span id="cast"></span></button></div>';
  }
  if(prefs.compact&&g.day===1&&!g.served){
   for(const b of hud.querySelectorAll('[data-cmd="gohome"],[data-cmd="switch"]'))b.hidden=true
  }
  if(s.run&&g.sold&&!s.pierGoal)hud.insertAdjacentHTML('beforeend','<button class="badge run-chart-key" data-cmd="runMap" aria-keyshortcuts="I" title="本趟海图 · 采集路线与下潜索">海图 '+key('I')+'</button>');
  if(s.pierGoal)hud.insertAdjacentHTML('beforeend','<button id="pierEstimate" data-cmd="pierCash" title="暂停看分鱼试算 · Z"></button>');
  sprites(hud);seenUI='dive'
 }
 if(prefs.compact&&g.day===1&&!g.served){
  const gear=by('gear').closest('button');if(gear.hidden!==(s.rank===1))gear.hidden=s.rank===1
 }
 const put=(id,v)=>{if(by(id).textContent!==v)by(id).textContent=v};
 put('oxy',Math.ceil(s.oxygen)+'%');by('airfill').style.width=s.oxygen+'%';by('airfill').style.background=s.oxygen<=25?'#f2665a':'';
 const weaponIcon=by('gearcase');if(weaponIcon.dataset.id!==String(s.weapon)){weaponIcon.dataset.id=s.weapon;TidePaint.paint('weapons',weaponIcon,[(s.weapon-1)*64,0,64,64])}
 if(s.pierGoal)diveBudgetHint(s);
 put('hold',n+' / '+s.capacity);put('lvl','Lv.'+s.rank+'　'+s.xp+' XP');put('meter',(s.run?TideRun.layers[s.run.band].name+' ':'水深 ')+s.depth+' 米');put('gear',TideHunt.toNet(s)?'换网':P.weapons[s.weapon]);
 let verb=nearby?.verb||(nearby?'交谈 / 查看':s.guard?.opened?(s.guard.big?(s.winding?'蓄力中':s.weapon>=3?'震扣':'出招'):s.weapon===2?'断链':'出招'):'出招');
 updateNetButton(s,nearby);
 if(s.hand){huntBeat(by('guide'),s,null);castNetHUD(s,put);return}
 if(by('gearcase').hidden){
  by('gearcase').hidden=false;by('seagoal').className='depth';by('guide').className='aim';
  hud.querySelector('.dock').className='dock';put('castMode','抛网')
 }
 by('guide').classList.toggle('giant',!!s.guard);
 by('guide').classList.toggle('puffer-focus',!!s.guard&&!s.guard.big);
 by('guide').classList.toggle('ready',!!s.guard?.opened&&(s.guard.big?s.weapon>=3:s.weapon===2));
 if(s.winding)cap='声波蓄力 '+Math.floor(s.sonic*100)+'%　·　第 '+(s.guard?.broken+1)+' 扣';
 else if(s.charging)cap='蓄力 '+Math.floor(s.charge*100)+'% · '+(s.wake&&!s.pulses?'蓄满自动释放':'松开释放');
 else if(s.weapon===4&&!s.pulses&&!s.rescue&&!s.mark&&!nearby&&!s.chestNear&&!s.lampNear&&!g.trial)cap=TideHeartWake.prompt(s,touchHints())||'长按蓄力 · 潮汐之心';
 if(s.wake&&s.pulses&&n===s.capacity)cap=s.wake.byWave?'卷起 '+s.wake.byWave+' 张碎网 · 满篓返港':'满篓返港';
 if(s.entering)cap='沿木梯下潜　·　移动或出招可直接入水';
 else if(s.atPier&&!s.mark)cap='木梯旁 · 按 E 上岸，也可继续捕鱼';
 else if(!g.sold&&!n&&s.near===0&&!s.mark&&!s.rescue)cap='银鳞鱼亮了 · 按空格收网';
 else if(g.sold<2&&n&&!s.mark&&!s.rescue&&!s.guard&&!nearby&&!s.hand&&!s.charging&&!s.pierGoal&&!s.chestNear&&!s.lampNear&&s.depth<10){
  cap=g.sold?'鱼够了 · 按 R 返港交鱼学菜':P.apprenticeship(g,n).ready?'够交两次了 · 按 R 返港学菜':'一尾能卖 · 再捕一尾能学菜'
 }
 const touch=touchHints();
 if(g.shop&&!g.served&&!sum()&&!courseId)cap=TidePlayHints.firstCatch(s,n,nearby,touch)||cap;
 const tin=lunchCourse(s,nearby);
 if(tin)cap=tin.ready?(tin.crew?'阿涛会送鱼':'饭盒有鱼了')+' · '+(touch?'右上返港':'按 R 返港'):n?'捕到的是预订鱼 · 可再补一尾':'给阿海捎饭 · 补一尾鱼';
 if(touch)({cap,verb}=TidePlayHints.dive({s,n,sold:g.sold,stock:sum(),touch,nearby,cap,verb}));
 if(gearRun&&!s.mark&&!nearby&&!s.guard&&!s.atPier&&!s.chestNear&&!s.lampNear&&s.near>=0&&g.sold)
  cap='就近捕捞 · '+P.fish[s.near];
 const prey=s.prey;
 const advice=s.hunting&&!nearby&&!s.guard&&!s.rescue&&!s.hand&&!s.lampNear&&!s.chestNear&&
    !s.entering&&!s.atPier&&(!s.mark||s.markReady)&&(s.weapon!==4||!s.charging)&&TideHunt.hint(s,prey);
 const focused=advice&&!tin&&!gearRun&&!supplyRun&&!netRun&&s.cooldown<=0;
 if(focused){
   cap=advice;
   verb=s.weapon===2?s.charging?'松手刺':'出叉':s.weapon===3&&prey.rare&&!TideHunt.isOpen(prey)?'震停':s.weapon===1?'收网':verb
 }
 by('guide').classList.toggle('hunt-ready',!!focused&&(TideHunt.isOpen(prey)||TideHunt.charged(s)));
 huntBeat(by('guide'),s,focused&&s.mark?prey:null);
 if(s.mark?.id>=0&&!s.markReady&&(holdCast||keys.has('Space'))&&!s.charging)cap='已按住 · 追上'+P.fish[s.mark.id]+(s.hunting&&s.weapon===2?'再瞄准':'就出招');
 put('cast',verb);
 hud.classList.toggle('descending',!!s.entering);
 const chat=nearShort(s),friend=TideCompanion.available(s);
 by('seaTalk').hidden=!chat&&!friend;
 if(chat==='4C'&&!NN.offer(g,chat,'sea'))put('seaTalk',(TideLens.pose(s,dive.elapsed)?'给刺豚拍照':'向刺豚招手')+(touch?'':' K'));
 else if(chat)put('seaTalk','聊聊'+NN.notes[chat][1]+(touch?'':' K'));
 else if(friend)put('seaTalk',(s.partner.mode==='along'?'和巨鱼告别':'邀巨鱼同游')+(touch?'':' K'));
 by('seagoal').classList.toggle('returnHere',s.atPier&&!s.mark&&!netRun&&!supplyRun&&!gearRun);
 by('seagoal').classList.toggle('netWait',!!((netRun||supplyRun||gearRun)&&!s.mark));
 put('guide',(touch&&s.guard?taskTip(cap):cap)+(s.cooldown>0&&!(s.wake&&s.pulses&&n===s.capacity)&&!(touch&&!g.sold&&!s.guard&&!s.mark)?(queuedCast?' · 已接下一招':' · 收招中'):''));const heading=tin?.ref?N.heading(s,tin.ref)+' 饭盒 · '+P.fish[tin.ref.id]+'　前往 F':courseLabel(s);put('seagoal',touch?TidePlayHints.heading(heading,prefs.compact):heading);by('seagoal').classList.toggle('onCourse',!!courseId)
}
// 只在玩家明确锁鱼后显示读秒。网圈、绿条和出招都读取同一尾鱼的本帧状态。
function huntBeat(el,s,fish){
 const v=fish&&TideHunt.timing(fish,s.run);
 if(!v){
  if(el.dataset.beat){delete el.dataset.beat;delete el.dataset.phase;el.style.removeProperty('--hunt-fill')}
  return
 }
 const phase=v.ready?'ready':TideHunt.counter(fish)?'counter':'wait';
 const str=P.fish[fish.id]+' · '+v.name+' '+(Math.ceil(v.left*10)/10).toFixed(1)+' 秒';
 if(el.dataset.beat!==str)el.dataset.beat=str;
 if(el.dataset.phase!==phase)el.dataset.phase=phase;
 el.style.setProperty('--hunt-fill',Math.round(v.fill*100)+'%')
}
function nearShort(s){
 if(!s||s.zone!=='D'||s.entering||s.guard||s.charging||s.winding||s.hand)return '';
 if(s.depth<=5&&!P.total(s.bag)&&NN.offer(g,'1C','pier'))return '1C';
 return N.visits(g,s).find(o=>N.dist(s,o)<(o.pose?66:57))?.side||''
}
function greetGiant(){
 if(mode!=='dive'||!dive)return;
 const state=dive.invite();
 if(!state)return;
 if(courseId==='buddy'){courseId='';forceStop=true}
 if(modal)dismiss();
 sfx(state==='along'?'bell':'good');diveUI();
 toast(state==='along'?'巨鱼与你同游。F 跟灯净海，C 取景。':'巨鱼游回旧街，下次还可以来找它。',2150)
}
function litDebris(s){
 if(s.partner?.mode!=='along'||s.guard||s.atPier||s.mark||s.hand||s.charging||s.winding||netRun||supplyRun||gearRun||courseId)return null;
 const q=s.partner.focus;
 return q&&!q.done?q:null
}
function seaTalk(){
 if(!dive||mode!=='dive')return;
 const k=nearShort(dive.state);
 if(k&&courseId==='side'+k)takeDiveControl();
 if((k==='4A'||k==='4B')&&!NN.offer(g,k,'sea'))hear(k==='4A'?8:9);
 else if(k==='4C'&&!NN.offer(g,k,'sea')){
  const s=dive.state;
  if(TideLens.pose(s,dive.elapsed)){useCamera();return}
  if(N.greetPuffer(g,s,dive.elapsed)){
   sfx('heart');diveUI();toast('刺豚摆好了姿势 · 按 K 或 C 拍照',1850)
  }
 }
 else if(k)playShort(k,dismiss,k==='1C'?'pier':'sea');
 else if(TideCompanion.available(dive.state))greetGiant();
 else diveChart()
}
function seaNear(s){return seaPeople().find(o=>Math.hypot(o.x-s.x,o.y-s.worldY)<48)}
function seaPeople(){return dive?N.people(g,dive.state):[]}
function focusDive(s,list=N.points(g,s)){
 if(courseId==='trace'&&s.traceTarget)return s.traceTarget;
 return N.tracking(s,P)||list.find(p=>p.key===courseId)||((courseId==='pier'||g.sold<2&&P.total(s.bag)>0)&&s.pier)||N.priority(g,s,list)
}
function rescueMark(s){
 return !netRun&&!supplyRun&&!gearRun&&TideRescueLesson.live(s,courseId,prefs.rescue)
}
function swimToRing(){
 target=null;forceStop=true;courseId='dodge';diveUI()
}
function heldRoute(s){
 if(courseId==='dodge'&&rescueMark(s))return '游向救援光圈';
 if(courseId==='migration'&&s.migration?.n)return s.migration.route.name+'回游 · 跟拍 '+s.migration.n+' 尾';
 if(gearRun)return TideGearRoute.title(gearRun)+' · '+gearRun.goal+(s.mark?'':' · 等你按 F');
 if(supplyRun)return '备菜 '+supplyRun.ready+' / '+supplyRun.need+'　'+P.fish[s.mark?.id??supplyRun.next.id]+(s.mark?'':'　·　等你按 F');
 if(netRun){
  const leg=S.status(netRun,s);
  if(leg)return '净海 '+leg.done+' / '+netRun.order.length+'　'+leg.name+(leg.moving?'':'　·　等你按 F')
 }
 return focusDive(s)?.name||'回港木梯'
}
function courseLabel(s){
 const mark=rescueMark(s);
 if(mark){
  const a=N.heading(s,mark);
  if(courseId==='dodge')return a+' 游向光圈 · 停止 F';
  return Math.hypot(s.x-mark.x,s.worldY-mark.y)<23?'光圈内 · 等待时机':a+' 游向光圈 F'
 }
 if(courseId==='migration'&&s.migration?.n){
  const a=s.migration;
  return a.route.name+' '+a.n+' 尾 · '+(Math.abs(s.worldY-a.y)>82?'游向 '+a.depth+' 米':a.word+' C 取景')+' · 停 F'
 }
 if(gearRun)return TideGearRoute.heading(gearRun,s,s.mark?N.heading(s,N.tracking(s,P)):'◆');
 if(supplyRun){
  const a=s.mark?N.heading(s,N.tracking(s,P)):'◆',fish=P.fish[s.mark?.id??supplyRun.next.id];
  return a+' 备菜 '+supplyRun.ready+' / '+supplyRun.need+'　'+fish+' · '+(s.mark?'停止 F':'下一尾 F')
 }
 const leg=S.status(netRun,s);
 if(leg)return leg.heading+' 净海 '+leg.done+' / '+netRun.order.length+'　'+leg.name+' · '+(leg.moving?'停止 F':'下一处 F');
 if(courseId==='trace'&&s.traceTarget)return N.heading(s,s.traceTarget)+' 航迹落点 · '+s.traceTarget.depth+' 米　停止 F';
 if(s.atPier&&!s.mark)return 'E 沿木梯回港';
 const lit=litDebris(s);
 if(lit)return N.heading(s,lit)+' 巨鱼指路 · '+(lit.bottle?'塑料瓶':'废渔网')+' '+N.meters(lit)+' 米　跟上 F';
 const p=focusDive(s);
 if(p?.key==='turtle'&&s.post&&!courseId&&N.heading(s,p)!=='◆')return N.heading(s,p)+' 沿银鱼找邮差 · 15 米　F';
 if(p?.key==='pier')return N.heading(s,p)+' 木梯回港　'+(courseId?'停止 F':'前往 F');
 if(!p)return underwaterHint(s);
 if(p.key==='giant'&&s.guard?.big&&!courseId&&s.guard.phase!=='drift')return '灯笼鮟鱇 · 44 米　潜点图 M';
 const a=N.heading(s,p),d=p.depth??N.meters(p);
 return a+' '+p.name+' · '+d+' 米　'+(courseId?'停止 F':a==='◆'?'已到达':'前往 F')
}
function followShoal(){
 if(mode!=='dive'||!dive)return;
 const s=dive.state,group=s.migration;
 if(s.hand||s.charging||s.winding){toast('先收起渔具，再跟着鱼群游。');return}
 if(!group||!group.n){
  toast(group?'本趟回游鱼已经捕完，下一趟再来。':s.coast.fixed.length<s.coast.n?'先清完本区固定点，再次下潜会遇到回游鱼群。':'下次带着鱼篓来，看看青色星光。',2650);return
 }
 if(rescueMark(s)){toast('先避开冲击，再跟拍回游鱼。');return}
 dive.skipEntry();dropCourse();dismiss();courseId='migration';diveUI();
 toast('带青色星光的回游鱼 · 等队形靠拢时按 C',1950)
}
function follow(){
 if(!dive)return;
 const s=dive.state;
 if(s.hand){toggleCastNet();return}
 if(courseId!=='dodge'&&rescueMark(s)){swimToRing();return}
 if(courseId){clearInput();diveUI();return}
 if(gearRun){startUpgrade(gearRun.id,gearRun.key,gearRun.ref?.id,gearRun.order);return}
 if(supplyRun){startSupply(supplyRun.next.id);return}
 if(netRun){launchSalvage(netRun);return}
 const food=s.lunchTrip&&lunchCourse(s,seaNear(s))?.ref;
 if(food){seek(food.id,food);return}
 const lit=litDebris(s);if(lit){seek(-1,lit);return}
 const p=focusDive(s);
 if(!p||p.key==='giant'&&s.guard?.big&&s.guard.phase!=='drift'||!N.steering(s,p)){diveChart();return}
 startCourse(p.key)
}
function startCourse(key){
 if(!dive)return;
 dive.skipEntry();const s=dive.state,p=key==='pier'?s.pier:N.points(g,s).find(p=>p.key===key);
 if(!p||s.rank<p.rank)return;
 if(key==='buddy'){
  if(TideCompanion.available(s)){greetGiant();return}
  if(s.partner.mode==='along'){toast('先完成当前动作，再与巨鱼告别。');return}
 }
 dropCourse();dismiss();
 if(!N.steering(s,p)){toast(taskTip(p.tip));return}
 courseId=p.key;diveUI();
 toast('游向'+p.name+(touchHints()?' · 点水面可接管':' · 使用方向键、摇杆或点水面可接管'),1850)
}
function seek(id,ref=null){
 if(!dive||mode!=='dive')return;
 dropCourse();dismiss();
 if(!dive.mark(id,ref))return;
 courseId='mark';diveUI()
}
// 极短的方向键或摇杆点按可能在两帧之间按下又松开，收到按下事件就交还控制权。
function takeDiveControl(tap=false){
 if(mode!=='dive'||!dive||dive.state.hand)return;
 forceStop=!tap;target=null;
 if(courseId||netRun||supplyRun||gearRun){dropCourse();diveUI()}
}
function steer(input){
 if(!courseId&&!netRun&&!supplyRun&&!gearRun)return;
 if(input.dx||input.dy||input.target||pad.id!==null){dropCourse();return}
 if(!courseId)return;
 const s=dive.state,spot=rescueMark(s);
 if(courseId==='dodge'||spot){
  // 追到危险区先停下。只有按下 F 或点光圈才向躲避点游动。
  const moving=courseId==='dodge'&&spot&&N.steering(s,spot);
  input.stop=true;
  if(moving)Object.assign(input,moving);
  else courseId='';
  return
 }
 if(courseId==='migration'){
  const move=TideMigration.follow(s.migration,s);
  if(move)Object.assign(input,move);
  else{courseId='';input.stop=true;toast('这批回游鱼已入篓')}
  return
 }
 const p=courseId==='trace'?s.traceTarget:courseId==='mark'?N.tracking(s,P):courseId==='pier'?s.pier:N.points(g,s).find(p=>p.key===courseId),move=N.steering(s,p);
 if(move){Object.assign(input,move);return}
 input.stop=true;
 if(courseId==='mark'&&p)return;
 courseId='';if(p&&p.key!=='pier')toast(taskTip(p.tip),2150)
}
// 净海图只安排航向。追到一件后停下，按 F 或点海上方的提示才游向下一件。
function salvageDesk(filter=netRun?.filter||'all',first=S.next(netRun),back=dismiss,select=false,label=''){ 
 if(mode!=='dive'||!dive)return;
 dive.skipEntry();
 const s=dive.state,survey=dive.survey(),plan=S.plan(s,survey,filter,first);
 const goTo=ref=>salvageDesk(filter,ref,back,true,label);
 const tabs=S.filters.map((k,i)=>action(['全部','固定点','漂来'][i]+' '+plan.counts[k],()=>salvageDesk(k,null,back,false,label),'blue '+(k===filter?'picked':''),k!=='all'&&!plan.counts[k]&&k!==filter)).join('');
 const rank=p=>plan.marks.findIndex(a=>a.ref===p)+1;
 const chosen=plan.order[0],available=!!chosen;
 const buttons=plan.marks.map(({ref:p},i)=>action('<b>'+(i+1)+'</b><span>'+S.title(p)+'</span><small>'+N.meters(p)+' 米</small>',
  ()=>goTo(p),'clean-dot '+(chosen===p?'selected ':'')+S.type(p))).join('');
 const none=plan.counts.all?'这里没有这一类废物。可选「全部」看看其余位置。':'这片水域今天已清干净。可以去追鱼、取景，或返港看海域手记。';
 const body='<div class="cleanup-grid"><div><canvas id="clean-map" width="304" height="300" aria-label="净海路线图"></canvas>'+
  '<div class="clean-key"><b>✚ 我</b><span>固定点</span><span>漂来</span><b>起点</b></div></div><section>'+
  '<div class="clean-tabs">'+tabs+'</div><div class="clean-picks">'+(buttons||'<div class="clean-empty">'+none+'</div>')+'</div>'+
  (available?'<div class="clean-order">路线　'+plan.order.map(rank).join(' → ')+'</div>':'')+'</section></div>'+
  '<div class="clean-bill"><span class="'+(plan.short?'low':'')+'">氧气约 '+plan.air+' 秒'+(available?'　·　游动约 '+plan.travel+' 秒':'')+
  '　·　已暂停</span><span>固定点 '+s.coast.fixed.length+' / '+s.coast.n+'　·　本趟回收 '+s.trash+' 件</span></div>'+
  '<div class="clean-foot"><span>'+(plan.short?cueText('氧气不多，建议先按 R 返港。','氧气不多，建议先点右上角返港。')+'估时不含停留。':available?'点编号改起点。'+cueText('每到一处按 F 再出发，转向可接管。','到达后点上方航向去下一处。')+'<br>估时不含停留，经过的其他杂物也会回收。':'固定点不会复原，次日还有机会遇到漂流物。')+'</span>'+
  action(label||(back===dismiss?'回到水下':back===diveChart?'潜点图':'返回查找'),back,'teal')+(available?action('游向 '+rank(chosen)+' 号',()=>launchSalvage(plan),'gold'):'')+'</div>';
 panel('净海图 · '+V.regions[s.zone],'shell',body,back,true);
 const map=by('clean-map'),ctx=map.getContext('2d');
 ctx.imageSmoothingEnabled=false;S.paint(ctx,s,survey,plan);
 map.addEventListener('click',e=>{
  const a=TidePad.point(e,map),p=S.at(plan,a.x*304,a.y*300);
  if(p)goTo(p)
 });
 const selected=overlay.querySelector('.clean-dot.selected');
 if(selected){selected.setAttribute('aria-pressed','true');if(select)selected.focus({preventScroll:true})}
}
function launchSalvage(plan){
 if(!dive||mode!=='dive')return;
 const point=S.next(plan);
 if(!point)return;
 dropCourse();dismiss();
 if(!dive.mark(-1,point))return;
 netRun=plan;courseId='mark';diveUI()
}
function checkSalvage(){
 if(!netRun||!dive)return;
 const s=dive.state,item=S.next(netRun);
 if(s.mark?.ref?.done)dive.unmark();
 if(s.mark?.ref&&s.mark.ref!==item){netRun=null;return}
 if(!item){
  forceStop=true;courseId='';netRun=null;
  const n=dive.survey().waste.length;
  toast(n?'这段已清完 · 另有 '+n+' 件，按 X 查看':'本区已清空 · 返港后按 I 查看',2300);
  diveUI();return
 }
 if(!s.mark&&courseId==='mark'){forceStop=true;courseId='';diveUI()}
}


// 按预约和鱼货委托备菜。每次只锁一尾，等玩家出招后重新核算全篓，再由玩家按 F 追下一尾。
function supplies(){
 return TideCounter.supplies(g,P,dive.state,dive.survey().fish)
}
function supplyDesk(back=dismiss){
 if(!dive||mode!=='dive')return;
 const s=dive.state;
 if(!TideCounter.demand(g).some(Boolean)){toast('暂无要备鱼的预约、委托或备货单');return}
 dive.skipEntry();const plan=supplies();
 const trainable=q=>!!(q.left&&q.short&&plan.room),hasTraining=plan.items.some(trainable);
 const rows=plan.items.map(q=>{
  const target=q.id===plan.next?.id;
  const verb=!q.need?'不需要':!q.left?'已备齐':!plan.room?'篓满':q.short?'差 '+q.short+' XP ›':!q.n?'已捕完':'去 '+N.meters(q.ref)+' 米处';
  const ask=target?'go gold':'go teal';
  const tip=q.left?(q.due?'到期 '+q.due:'明晚要'):(q.need?'够用':'—');
  return '<div class="fish-line'+(target?' top':q.left?' due':'')+'"><span>'+key(q.id+1)+icon('fish'+q.id)+P.fish[q.id]+'</span><b>'+q.need+'</b><span>'+q.home+'</span><span>'+q.bag+'</span><span>'+q.crew+'</span><b>'+q.left+'<small>'+tip+'</small></b>'+
   action(verb,()=>trainable(q)?gearPlan(q.id,()=>supplyDesk(back),s.zone,'',q.id):startSupply(q.id),ask,!q.ref&&!trainable(q))+'</div>'
 }).join('');
 const info=plan.next?'先追'+P.fish[plan.next.id]+'　·　'+(plan.due?'到期菜和委托优先':'给明晚留鱼'):hasTraining?'先升级渔具，再追深水的鱼。':plan.left?'这趟先到这里，余单可以下趟再补。':'返港后食材齐了。';
 const footer=hasTraining?'点「差 XP」看升级路线。':!plan.left?'还可以自由潜水，或带鱼返港。':plan.possible<plan.left?'本趟还能补 '+plan.possible+' 尾。':cueText('点鱼或按数字追鱼，按出招收网，再按 F 追下一尾。','点鱼追过去，点出招收网，再点航向追下一尾。');
 const note=plan.incoming?'返港时阿涛送'+TideShallow.label(P.crewManifest(g))+'，已计入随船一栏。':'家中和鱼篓分开算，交鱼委托和双灶备货单都在内。';
 const detail=hasTraining?cueText('升级后按 F 继续追订单鱼。','升级后点航向继续追订单鱼。'):!plan.next?cueText('返港后按 O 看今日清单。','返港后打开菜单看今日清单。'):plan.next&&[1,4].includes(s.weapon)&&s.rank>=2?cueText('用 Q 切鱼叉，可以只取一尾。','点渔具换成鱼叉，可以只取一尾。'):'手动游动就能取消追踪。';
 panel('按单备菜','bag','<div id="order-sea"><div class="bill"><b>已备 '+plan.ready+' / '+plan.need+' 尾</b><span>鱼篓余 '+plan.room+' 格</span><span>氧气 '+Math.ceil(s.oxygen)+'% · 已暂停</span></div>'+
  '<div class="fish-line head"><span>鱼货</span><span>订单</span><span>家中</span><span>鱼篓</span><span>随船</span><span>还缺</span><span>追踪</span></div>'+rows+
  '<div class="bill foot"><b>'+info+'</b><span>'+footer+'</span></div></div>'+
  hint(note+'<br>'+detail)+actLine(action('潜点图 M',diveChart,'blue'),action('继续潜水',dismiss,'teal'),action('带鱼返港',()=>{dismiss();surface('manual')},'blue')),back,true);
 for(const slot of overlay.querySelectorAll('#order-sea .fish-line:has(.go:not(:disabled))')){
  slot.addEventListener('click',e=>{if(!e.target.closest('button'))slot.querySelector('.go').click()})
 }
}
function startSupply(id=-1){
 if(!dive||mode!=='dive')return;
 const plan=supplies(),q=id<0?plan.next:plan.items[id];
 if(plan.room&&q?.left&&q.short){gearPlan(q.id,()=>supplyDesk(),dive.state.zone,'',q.id);return}
 if(!q?.ref){supplyDesk();return}
 dropCourse();dismiss();
 if(!dive.mark(q.id,q.ref)){supplyDesk();return}
 supplyRun=plan;courseId='mark';
 diveUI();toast('追踪 · '+P.fish[q.id]+'　锁定后按出招，F 可停',1420)
}
function checkSupply(){
 if(!supplyRun||!dive)return;
 const plan=supplies();
 supplyRun=plan.next?plan:null;
 forceStop=true;
 if(!plan.room)return;
 if(!plan.left)toast('已备齐 '+plan.need+' 尾 · 可按 R 返港',2300);
 else if(!plan.next&&plan.items.some(a=>a.left&&a.short))toast(touchHints()?'渔具待升级 · 从潜点图进备菜':'渔具待升级 · 按 G 看路线',2400);
 else if(!plan.next)toast('还缺 '+plan.left+' 尾 · 本趟暂时无法补足',2150);
 else toast('还差 '+plan.left+' 尾 · F 追'+P.fish[plan.next.id]+'，G 看清单',1950);
 diveUI()
}

function traceCourse(p){
 if(!dive||mode!=='dive'||!p||p.key!=='trace')return;
 dive.skipEntry();dropCourse();dismiss();
 const s=dive.state;
 if(s.run)p={...p,x:TideRun.project(s.run,p.x,p.y,22)};
 if(!N.steering(s,p)){toast('已在航迹落点附近');return}
 s.traceTarget=p;courseId='trace';diveUI();toast('游向 '+p.depth+' 米 · 按 F 或手动游动可接管',1700)
}
function showTrace(route,zone,back,context,returnLabel){
 const port=context==='port',live=context==='live';
 const revisit=port?(point,at)=>{dismiss();submerge(zone,{trace:point,at})}:live?traceCourse:null;
 const when=port&&E.overnight(g)?'明早':'';
 modalPlayer=TideDiveLogUI.open(route,{context,zone,bg:waters[zone],panel,back,revisit,when,returnLabel,touchHints,cueText})
}
function traceLive(back=diveChart,returnLabel){
 if(mode!=='dive'||!dive)return;
 TideDiveLog.watch(dive.state,dive.elapsed);
 showTrace(TideDiveLog.close(dive.state,'live'),dive.state.zone,back,'live',returnLabel)
}
// 只读本趟采集和永久图纸。选样本会走真实航线，存档与结算只在返港时发生。
function jumpLine(i){
 if(!dive?.descend(i)){toast('水深 8 米内，收好渔具再沿索下潜');return}
 dropCourse();dismiss();fade();sfx('dive');toast('沿索到达 '+TideRun.layers[i].from+' 米 · 本趟只用一次')
}
// 潜水停在图册时，海底只画一次。每次换面板都会经 layer() 清掉旧播放器。
canvas.addEventListener('contextrestored',()=>{if(modalPlayer?.stillWater)modalPlayer.painted=false});
function stillDive(player={}){
 modalPlayer={pause(){},tick(){},keydown(){return false},...player,stillWater:true,painted:false}
}
function runMap(back=diveChart){
 if(mode!=='dive'||!dive?.state.run)return;
 const s=dive.state;
 if(s.hand||s.winding||s.charging){toast('收好渔具再看海图');return}
 dive.skipEntry();
 const list=TideMarketCycle.atSea(g,P,TideCounter.pantry,s);
 const restock=list&&{...list,fish:P.fish[list.id],dish:P.food[list.dish],follow:()=>seek(list.id)};
 stillDive(TideRunChart.open(dive,back,{panel,action,bar:actLine,dismiss,name:V.regions[s.zone],restock,
  blueprints:()=>driftBook(s.zone,()=>runMap(back)),hunt:()=>huntGuide(()=>runMap(back),false,true),swim:startCourse,jump:jumpLine}))
}
function driftBook(zone,back=dismiss){
 const D=TideRun,s=mode==='dive'?dive.state:null,r=s?.run,book=D.load(g),best=g.coast[zone].maxDepth;
 const panels=D.layers.map((l,i)=>{
  const n=book.samples[i],made=n>=3,add=r?.earned.samples[i]||0;
  const line=i===0?'入水起点':best<l.from?'游至 '+l.from+' 米后开索':r?.usedLine?'本趟已用索':r&&s.depth<=8?
   action('沿索至 '+l.from+' 米',()=>jumpLine(i),'gold',!!(s.hand||s.charging||s.winding||s.guard||s.cooldown)):'已开索 · 水深 8 米内可用';
  const nodes=r?r.nodes.filter(o=>o.band===i).map(o=>action('<span>'+(o.done?'✓':o.kind==='sample'?'◆':'✦')+' '+o.name+'</span><b>'+N.meters(o)+' 米</b>',
    ()=>startCourse(o.key),o.kind==='sample'?'blue':'teal',o.done)).join(''):'';
  return '<section class="'+(r?.band===i?'here':'')+'"><h3>'+l.name+'<small>'+l.from+'–'+l.to+' 米</small></h3>'+
    '<p>'+l.ore+' +'+l.value+' 枚'+(i?'　每尾 +'+l.bonus+' 枚':'　耗氧正常')+'</p>'+
    '<div class="dr-nodes">'+nodes+'</div><div class="dr-plan"><b>'+(made?'✓ ':'')+l.plan+'</b><span>'+(made?'已装配':n+(add?' + '+add:'')+' / 3')+'</span></div>'+
    '<small>'+l.effect+'</small><div class="dr-drop">'+line+'</div></section>'
 }).join('');
 const amount=r?D.value(r.earned):D.value(book);
 const intro=r?'海图 '+D.code(r)+'　·　'+D.modes[r.styles[r.band]][0]+'　·　已找到 '+r.seen+' / '+r.nodes.length+' 处':'本区最深 '+best+' 米　·　每趟入水重新探路';
 panel(r?'本趟海域 · '+V.regions[zone]:'采集蓝图 · '+V.regions[zone],'shell',
  '<div class="dr-report"><span>'+intro+'</span><b>'+(r?'返港':'累计')+' +'+amount+' 枚</b></div>'+
  '<div class="dr-grid">'+panels+'</div>'+hint((r?'点目标跟游。泉眼补氧，顺流加速，荧藻让鱼减速，货袋多一份样本。':'每层的样本跨海域累计。')+
  '<br>每种 3 份制成永久蓝图。下一趟可用一次下潜索。深海 / 海沟耗氧 +'+Math.round(18*(prefs.relaxed?.52:1))+'% / +'+Math.round((book.samples[2]>=3?21:42)*(prefs.relaxed?.52:1))+'%。')+
  actLine(action(r?'回本趟海图':'回海域手记',back,'blue'),!r&&g.sold>=2?action('异色鱼图鉴',()=>huntGuide(()=>driftBook(zone,back),true),'blue'):'',r?action('继续潜水',dismiss,'teal'):action('自由下潜',()=>{dismiss();submerge(zone)},'gold')),back,true);
 if(r)stillDive()
}
function huntGuide(back=diveChart,fromPort=false,fromRun=false){
 const wet=!fromPort&&mode==='dive'&&dive,s=wet?dive.state:null;
 const book=TideRun.load(g);
 function pick(tool){
  if(!wet||s.hand||s.winding||s.charging||!dive.equipWeapon(tool,false))return;
  queuedCast=0;diveUI();huntGuide(back,false,fromRun);
  overlay.querySelector('.ht-grid .here')?.focus({preventScroll:true})
 }
 const school=wet?dive.survey().fish.filter(f=>f.rare).sort((a,b)=>Number(a.id>s.rank)-Number(b.id>s.rank)||a.y-b.y):[];
 const cards=[
   ['渔网','锁定群游鱼，合群时一网多收。','合群或震停时网圈扩大。合围两尾起算巧捕。'],
   ['鱼叉','巡游折返时快刺，或按住到绿区松手。','精准命中后 2 秒内再蓄力，下一叉绿区变宽。'],
   ['声波炮','伏击鱼扑来或金灯鱼逃走时反制。','蓄势、冲刺时出招，震停范围扩大，持续 2.4 秒。']
 ].map(([k,line,tip],i)=>{
  const tool=i+1,worn=s?.weapon===tool,locked=s&&tool>s.rank;
  const label=locked?'Lv.'+tool:worn?'已装备':'换上';
  const btn=wet?action(label,()=>pick(tool),(worn?'gold':'teal')+' ht-pick-'+tool,!!(locked||worn||s.hand||s.winding||s.charging)):'';
  return '<section tabindex="-1" class="'+(worn?'here':'')+'"><b>'+icon('weapon'+tool)+k+btn+'</b><p>'+line+'</p><small>'+tip+'</small></section>'
 }).join('');
 const rare=school.map(f=>{
   const locked=f.id>s.rank;
   const gear=Math.min(TideHunt.suggest(f),s.rank);
   const name='★ '+P.fish[f.id]+' · '+N.meters(f)+' 米';
   const extra=TideHunt.names[f.ai.type]+'　'+TideHunt.types[gear]+'　+'+TideRun.price[f.id]+' 枚';
   return action('<b>'+name+(locked?'　Lv.'+f.id:'　追踪 ›')+'</b><small>'+extra+'</small>',()=>seek(f.id,f),'teal',locked)
 }).join('');
 const caught=P.fish.map((f,i)=>'<span>'+icon('fish'+i)+f+' × '+(book.rare[i]+(s?.run?.earned.rare[i]||0))+'</span>').join('');
 panel('捕捞手册 · 异色鱼','net','<div class="dr-grid ht-grid">'+cards+'</div>'+
   '<div class="ht-badges">'+caught+'</div>'+
   (wet?'<div class="ht-found">'+(rare||'<span>本趟异色鱼已收齐</span>')+'</div>':'')+
   hint((wet?'点鱼追踪，绿环亮时出招。震停后点换网。<span class="keys-only">水下按 1、2、3 切渔具。</span>':'每尾异色鱼额外 +4 / 6 / 9 / 14 枚，巧捕再加 2 枚。')+
    '<br>鱼叉精准、声波震停后补捕、手抛网张满'+(g.heart?'、潮汐之心蓄满':'')+'都能破闪避。'+(wet?'巧捕另加 2 枚。':''))+
   actLine(action(wet?fromRun?'回本趟海图':'回潜点图':'回采集蓝图',back,'blue'),wet?action('继续潜水',dismiss,'teal'):''),back,true);
 if(!wet)return;
 stillDive({keydown(e){
  const tool=/^(?:Digit|Numpad)([1-3])$/.exec(e.code)?.[1];
  if(!tool)return false;
  if(!e.repeat)overlay.querySelector('.ht-pick-'+tool)?.click();
  return true
 }});
 overlay.querySelectorAll('.ht-grid .action').forEach((b,i)=>{
  b.setAttribute('aria-keyshortcuts',String(i+1));
  b.setAttribute('aria-label',TideHunt.types[i+1]+' · '+b.textContent);
  b.setAttribute('aria-pressed',String(s.weapon===i+1))
 })
}
function diveChart(back=dismiss){
 if(!dive||mode!=='dive')return;
 dive.skipEntry();const s=dive.state,all=N.points(g,s),list=all.filter(p=>!p.kind),pick=focusDive(s,all),survey=dive.survey();
 const entries=list.map((p,i)=>{
  const pal=p.key==='buddy',locked=p.rank>s.rank||pal&&!TideCompanion.available(s)&&s.partner.mode==='along';
  const train=locked&&!pal&&['puffer','giant'].includes(p.key);
  const tip=pal&&TideCompanion.available(s)?(s.partner.mode==='along'?'告别':'邀同游'):locked?(train?'升级路线':pal?'稍候':'解救需 Lv.'+p.rank):N.heading(s,p)==='◆'?'已到达':p===pick?'当前目标':'前往';
  const label='<span>'+(i+1)+'</span><b>'+p.name+'</b><small>'+(p.depth??N.meters(p))+' 米</small><em>'+tip+'</em>';
  return action(label,()=>train?gearPlan(p.rank,()=>diveChart(back),s.zone,p.key):startCourse(p.key),'sonarline '+(train?'to-gear':p===pick?'gold':'blue'),locked&&!train)
 }).join('');
 const plan=supplies();
 const a=s.migration;
 const group=a?.n?action(cueText('V','≈')+'<b>'+a.route.name+'回游 · '+a.n+' 尾</b><small>'+a.depth+' 米</small><em>跟拍鱼群</em>',followShoal,'sonarline teal'):'';
 const prepButton=plan.need?'<button data-cmd="supplies">备菜 '+plan.ready+'/'+plan.need+'<span class="keys-only"> G</span></button>':'';
 const schools=P.fish.map((name,i)=>{
  const {available,n,short}=N.school(s,i,survey);
  const need=plan.items[i].left;
  if(short)return '<button class="to-gear" data-cmd="upgrade'+i+'">'+icon('fish'+i)+name+' 差 '+short+' XP ›</button>';
  return '<button data-cmd="seek'+i+'" '+(available?'':'disabled')+(need?' class="wanted"':'')+'>'+icon('fish'+i)+name+' × '+n+(need?' · 缺'+need:' ›')+'</button>'
 }).join('');
 panel('潜点图 · '+V.regions[s.zone],'anchor','<div id="soundings"><section><canvas width="304" height="300" id="depthmap" aria-label="潜点深度图"></canvas>'+
  '<div class="mapKey"><span>✚ 你</span> <button data-cmd="log">航迹<span class="keys-only"> L</span></button> <button data-cmd="debris" '+(survey.waste.length?'':'disabled')+'>□ '+(survey.waste.length?'回收废物 '+survey.waste.length+' ›':'已清空')+'</button></div></section>'+
  '<section><div class="sonarStatus"><span>氧气 '+Math.ceil(s.oxygen)+'% · '+s.depth+' 米 · 暂停</span>'+prepButton+'<button data-cmd="salvage">净海图<span class="keys-only"> X</span></button></div>'+
  (s.run?'<div class="dr-toolbar">'+action('◆ 本趟海图 '+s.run.seen+'/'+s.run.nodes.length+' · 下潜索'+key('I'),()=>runMap(()=>diveChart(back)),'drift-link teal')+
    (s.hunting?action('★ 异色鱼 '+survey.fish.filter(f=>f.rare).length,()=>huntGuide(()=>diveChart(back)),'drift-link gold'):'')+'</div>':'')+
  '<div class="sonarList">'+(entries+group||hint(taskTip(underwaterHint(s))+'。这里的任务地点都走过了，仍可追踪鱼群和废物。'))+'</div>'+
  '<div class="shoals">'+schools+'</div></section></div>'+
  '<div class="sonarFoot"><span>固定点 '+s.coast.fixed.length+' / '+s.coast.n+'　·　漂来的杂物还剩 '+survey.waste.filter(p=>p.drift!=null).length+' 件<br>'+cueText('点鱼或废物追踪，按 F 取消。','点鱼或废物追踪，点水面取消。')+'</span>'+
  action('鱼群图鉴',()=>schoolBook(0,s.zone,diveChart),'atlas-open blue')+
  (s.pier?action(s.atPier?'沿木梯返港':'游回木梯',()=>{if(s.atPier){dismiss();surface('pier')}else startCourse('pier')},'blue'):'')+
  action('继续潜水',dismiss,'teal')+(s.zone==='D'&&(g.gift||s.depth>=30)?action('救援练习',()=>rescueLessons(diveChart,'回潜点图'),'blue rescue-open'):'')+'</div>',back,true);
 const ctx=by('depthmap').getContext('2d');ctx.imageSmoothingEnabled=false;
 N.plot(ctx,s,list,survey,pick);
 stillDive();
 ctx.canvas.addEventListener('click',e=>{
  const {x,y}=TidePad.point(e,ctx.canvas);
  const target=N.closest(x*304,y*300,all);
  if(target?.rank>s.rank)gearPlan(target.rank,()=>diveChart(back),s.zone,target.key);
  else if(target)startCourse(target.key)
 })
}
// 岸边看常见水层，水下查看本趟余量并选中一尾真实的鱼。
function bondBook(back=dismiss,start='people'){
 if(mode!=='harbor'||busy)return;
 if(roomActive)resetRoom();
 const visit=(what,again,id=-1)=>{
  if(['fish','box','book','gear'].includes(what)){deepBook(again,what==='fish'?'book':what,id);return}
  if(['garden','plan','soup','celebrate','prep'].includes(what)){renewal(again,what);return}
  const jump={story:()=>journey(ch(),again),loft:()=>loft(false,again),ship:()=>go('ship'),chef:()=>go('chef'),chat:()=>neighbors('here',again)};
  (jump[what]||again)()
 };
 TideBondUI.open(g,{hours:dockHours,choice:sayChoice,action,actLine,icon,hint,panel,player:p=>{modalPlayer=p},rest,visit,waters,sfx,
  save:(s,tone)=>{P.log(g,s);dirty();save();sfx(tone)},tell:toast,relaxed:prefs.relaxed,steady:prefs.steady,
  night:again=>{const delivery=P.evening(g,'night');dirty();save();sfx('wave');again();if(delivery)toast('阿涛送来三尾鱼，已放进家中鱼篓。')},
  voice:(line,next)=>{dismiss();say([line],next)},
  say:(event,id,next)=>{dismiss();say(event.lines.map(([n,line],i)=>[n,line,id,i]),next)},back},start)
}
function streetBook(back=dismiss,album=false){
 if(mode!=='harbor'||busy||!g.route)return;
 if(roomActive)resetRoom();
 const visit=(key,again)=>{
  const jump={cash:()=>ledgerBook(g.day,'cash',again),garden:()=>renewal(again,'garden'),workshop:()=>renewal(again,'workshop'),plan:()=>renewal(again,'plan'),
   visitors:()=>visitorBook(again),rush:()=>rushIntro(again),friends:()=>bondBook(again),deep:()=>deepBook(again)};
  (jump[key]||again)()
 };
 TideStreetUI.open(g,{album,panel,action,actLine,hint,visit,back,waters,sfx,rest,player:p=>{modalPlayer=p},
  steady:prefs.steady,relaxed:prefs.relaxed,kitchen:runKitchen,tell:toast,
  night:again=>{const delivery=P.evening(g,'night');dirty();save();sfx('wave');again();if(delivery)toast('阿涛送来了鱼，已放进家中鱼篓。')},
  save:(s,tone)=>{P.log(g,s);dirty();save();sfx(tone)}})
}
function visitorBook(back=dismiss,wave=-1,paid=null,tickets=false){
 if(mode!=='harbor'||busy)return;
 if(roomActive)resetRoom();
 const visit=(key,again)=>{
  if(key==='ledger')ledgerBook(g.day,'cash',again);
  else if(key==='supply')go('dive')
 };
 TideVisitorUI.open(g,{tickets,panel,action,actLine,icon,hint,back,paid,visit,receiptHeading,steady:prefs.steady,
  player:p=>{modalPlayer=p},tell:toast,coach:rushCoach,dismiss,
  run:ticket=>runRush(0,g.stock,null,null,back,false,ticket)},wave)
}
function renewal(back=dismiss,start='plan',slot=-1){
 if(mode!=='harbor'||busy)return;
 if(roomActive)resetRoom();
 const visit=(what,again,id=-1)=>{
  if(what==='supplyDive'){deepBook(again,'supply',id,true);return}
  if(what==='prepBox'){deepBook(again,'box',-1,true);return}
  if(['fish','box','book'].includes(what)){deepBook(again,what==='box'?'box':'book',id);return}
  if(['celebrate','garden','prep'].includes(what)){renewal(again,what);return}
  const jump={story:()=>journey(ch(),again),loft:()=>loft(false,again),rush:()=>rushIntro(again),visitors:()=>visitorBook(again),people:()=>bondBook(again,'stories'),repair:()=>bondBook(again,'repair'),keeper:()=>bondBook(again,'keeper')};
  (jump[what]||again)()
 };
 TideRevivalUI.open(g,{confirm:confirmDialog,action,actLine,icon,hint,panel,slot,player:p=>{modalPlayer=p},rest,visit,
  save:(s,tone)=>{P.log(g,s);dirty();save();sfx(tone)},tell:toast,kitchen:runKitchen,steady:prefs.steady,
  say:(event,id,next)=>{dismiss();say(event.lines.map(([n,line],i)=>[n,line,id,i]),next)},back},start)
}
function collectionOverview(back,page=0){
 const rows=TidePlatform.rows(g),complete=rows.filter(r=>r.open).length,fish=TideFishBook.count(g),met=TideBonds.count(g);
 const list=rows.slice(page*10,page*10+10).map(r=>'<div class="'+(r.open?'earned':'')+'"><span>'+(r.open?'✓ ':'○ ')+r.title+'</span><b>'+r.value+'/'+r.need+'</b></div>').join('');
 const tabs=[0,1,2].map(i=>action('第 '+(i+1)+' 页',()=>collectionOverview(back,i),i===page?'gold':'blue'));
 panel('图鉴总览 · 里程碑 '+complete+' / '+rows.length,'book',
  '<div class="milestone-counts">鱼种 '+fish+'/32　街坊 '+met+'/12　支线 '+TideBonds.done(g)+'/5　归宿 '+g.endings.length+'/3</div>'+
  '<div class="milestone-list">'+list+'</div>'+actLine(...tabs,action('返回',back,'teal')),back,true)
}
function tonight(back=dismiss){
 if(mode!=='harbor'||busy)return;
 const again=()=>tonight(back);
 TideTonight.open(g,P,{panel,action,actLine,back,relaxed:prefs.relaxed,
  track:id=>deepBook(again,'track',id),box:()=>deepBook(again,'box'),gear:()=>deepBook(again,'gear'),
  plain:id=>{dismiss();submerge('D',id)},orders:()=>provisionDesk(again)})
}
function deepBook(back=dismiss,start='book',target=-1,fromPrep=false){
 if(busy||!['harbor','dive'].includes(mode))return;
 TideFishBookUI.open(g,{panel,overview:collectionOverview,player:p=>{modalPlayer=p},action,actLine,icon,hint,back,waters,sfx,
  relaxed:prefs.relaxed,steady:prefs.steady,readOnly:mode!=='harbor',start,target,
  fromPrep,prep:(again,slot=-1)=>fromPrep?back(slot):renewal(again,'prep',slot),
  save:()=>{dirty();save()},notify:toast,waitUntil:(period,again,cancel)=>{
   if(mode!=='harbor')return;
   if(period==='day'){rest(again,cancel,target>=0?'fish/'+target:'deep');return}
   if(g.period==='night'||period===g.period)return;
   const delivery=P.evening(g,period);dirty();save();sfx('wave');again();
   if(delivery)toast('阿涛送来三尾鱼，已放进家中鱼篓。')
  }})
}
// 看图不改原航向。岸上只带目标出海，入水后再从真实鱼群里选第一尾。
function gearPlan(id,back=dismiss,zone='D',rescue='',orderFor=-1){
 const live=mode==='dive'&&dive;
 if(!live&&mode!=='harbor')return;
 if(live)zone=dive.state.zone;
 if(!E.open(g,zone))zone='D';
 const s=live?dive.state:{xp:g.xp,x:286,worldY:144,capacity:P.capacity(g),bag:[0,0,0,0]};
 if(s.xp>=30){schoolBook(3,zone,back);return}
 if(![2,3].includes(id)||s.xp>=TideShoals.threshold[id])id=s.xp>=10?3:2;
 const forecast=live?null:E.forecast(g,zone);
 const fish=live?dive.survey().fish:TideShoals.stock(zone,forecast.water,!g.sold);
 const menu=orderFor===id?(live?supplies():TideCounter.pierPlan(g,P,E.overnight(g))):null;
 const q=TideGearRoute.plan(s,fish,id,rescue,-1,menu);
 const caption=live?'':'第 '+forecast.day+' 天 · '+(forecast.later?'明早':'现在')+'出海 · 水层仅供参考';
 const depart=()=>{
  if(!q.action)return;
  if(live){startUpgrade(id,q.key,q.ref?.id,q.order);return}
  dismiss();submerge(zone,{upgrade:id,rescue:q.key,first:q.ref?.id,order:q.order})
 };
 modalPlayer=TideGearRoute.open(q,{s,live,caption,action,icon,actLine,panel,overlay,back,depart,
  touch:touchHints(),choose:i=>gearPlan(i,back,zone,rescue,orderFor)})
}
function startUpgrade(id,rescue='',first=-1,order=false){
 if(!dive||mode!=='dive')return;
 const s=dive.state,q=TideGearRoute.plan(s,dive.survey().fish,id,rescue,first,order?supplies():null);
 // 解锁后等玩家再按一次，重新按真实库存、随船数量和活鱼锁定订单目标。
 if(order&&(!q?.order||!q.short)){
  if(!q?.order){dropCourse();supplyDesk();return}
  startSupply(id);return
 }
 if(!q?.action){toast('本趟暂时无法追踪。');return}
 if(q.action!=='mark'){startCourse(q.action);return}
 if(!q.short){seek(id,q.ref);return}
 dropCourse();dismiss();
 if(!dive.mark(q.ref.id,q.ref))return;
 gearRun=q;s.gearGoal={id,key:q.key,order:q.order};courseId='mark';diveUI();
 toast('先追'+P.fish[q.ref.id]+' · 锁定后按出招',1450)
}
function checkUpgrade(prev){
 if(!gearRun||!dive)return;
 const s=dive.state;
 if(!gearRun.short&&(!gearRun.key&&s.bag[gearRun.id]>prev[gearRun.id]||gearRun.key==='puffer'&&s.elite||gearRun.key==='giant'&&s.boss)){gearRun=null;return}
 const q=TideGearRoute.plan(s,dive.survey().fish,gearRun.id,gearRun.key,-1,gearRun.order?supplies():null);
 gearRun=q.action?q:null;
 forceStop=true;courseId='';
 if(!q.room)return;
 const focus=q.ref?P.fish[q.ref.id]:q.goal;
 const line=q.short?'还差 '+q.short+' XP':'已装备'+P.weapons[q.id];
 const next=q.action?' · F 追'+focus:' · 本趟暂无目标';
 toast(line+next,2050);diveUI()
}
function schoolBook(id=0,zone='D',back=dismiss,restore=''){
 const F=TideShoals,live=mode==='dive'&&dive;
 if(!live&&mode!=='harbor')return;
 if(live)zone=dive.state.zone;
 if(!E.open(g,zone))zone='D';
 const s=live?dive.state:{xp:g.xp,rank:P.rank(g.xp),worldY:144,x:286};
 const departure=live?null:E.forecast(g,zone);
 const fish=live?dive.survey().fish:F.stock(zone,departure.water,!g.sold);
 const target=F.inspect(fish,id,s),r=target.rank;
 const nav=P.fish.map((n,i)=>action(icon('fish'+i)+n,()=>schoolBook(i,zone,back,'fish'),id===i?'picked':'')).join('');
 const demand=TideCounter.demand(g)[id],here=live?s.bag[id]:0;
 const dish=id?P.food[id]:'葱香煎鱼';
 const gear=['','渔网能带回多尾。','鱼叉射得更远。','声波炮适合远处单尾。'][r];
 const label=target.short?'还差 '+target.short+' XP · 需要 Lv.'+r:live?'水中还有 '+target.n+' 尾 · 氧气暂停':'Lv.'+r+' 起可捕捞 · '+(g.caught[id]?'累计 '+g.caught[id]+' 尾':'尚未捕获');
 function followFish(ref){
  if(target.short){gearPlan(id,()=>schoolBook(id,zone,back),zone);return}
  if(!ref)return;
  if(live){seek(ref.id,ref);return}
  dismiss();submerge(zone,ref.id)
 }
 const count=Math.max(1,...target.rows.map(o=>o.n));
 const lines=target.rows.map(({n,label,ref},i)=>{
  const amount=live?n+' 尾':n?['少','中','多'][Math.ceil(n/count*3)-1]:'—';
  const line='<span>'+label+'</span><i><b style="width:'+Math.round(n/count*100)+'%"></b></i><em>'+amount+'</em>';
  if(!live||!n||target.short)return '<div class="school-band">'+line+'</div>';
  return action(line+'<strong>追 ›</strong>',()=>followFish(ref),'school-band')
 }).join('');
 const go=target.short||target.near;
 const verb=!go?'本趟已捕完':target.short?'看升级路线':(live?'追最近的':'下海找')+P.fish[id];
 const sail=E.zones.filter(z=>E.open(g,z));
 const zones=!live&&sail.length>1?'<div class="strip fish-zones">'+sail.map(z=>action(V.regions[z],()=>schoolBook(id,z,back,'zone'),z===zone?'picked':'')).join('')+'</div>':'';
 const detail=live?'点水层追鱼，锁定后'+cueText('按出招。F 取消追踪。','点出招。点水面取消追踪。'):'第 '+departure.day+' 天 · '+(departure.later?'明早出海':'现在出海')+' · '+departure.weather+'。'+(E.fishNote(g,departure,P.fish)||'岸上仅显示常见水层')+'。'+cueText('下潜按 M 看实况。','下潜点工具看实况。');
 const preparation=target.short?'达到 '+target.required+' XP 自动换上'+P.weapons[id]+'。可按余格规划。':'当前渔具都能捕捉。'+gear;
 const picture='<div class="fish-window"><canvas id="fishWindow" width="208" height="113" aria-label="'+P.fish[id]+'游姿"></canvas>'+
  '<div><span>'+P.price[id]+' 枚 / 尾</span><span>+'+target.xp+' XP</span></div></div>';
 panel('鱼群图鉴 · '+E.tags[zone],'fish'+id,
  '<div class="strip fish-tabs">'+nav+'</div>'+zones+
  '<div class="fish-guide"><section>'+picture+
  '<div class="fish-facts">家中 '+g.stock[id]+' 尾　·　'+(live?'本趟 '+here+' 尾':'需预留 '+demand+' 尾')+
  '<br>'+icon('dish'+id)+dish+(P.recipes(activeRecord())[id]?'':' · 待学')+'</div></section>'+
  '<section><div class="fish-note">'+label+'</div>'+lines+'<small>'+preparation+'</small></section></div>'+
  '<div class="fish-how">Lv.'+s.rank+'　'+s.xp+' XP　·　'+detail+'</div>'+
  actLine(action(verb,()=>followFish(go),'gold',!go),action('深潜 '+TideFishBook.count(g)+' / 32',()=>deepBook(()=>schoolBook(id,zone,back)),'teal'),action('返回',back,'blue')),back,true);
 const top=overlay.querySelector('.fish-tabs .picked');
 if(restore)(restore==='zone'?overlay.querySelector('.fish-zones .picked'):top)?.focus({preventScroll:true});
 const image=by('fishWindow'),ctx=image.getContext('2d'),began=performance.now();
 ctx.imageSmoothingEnabled=false;
 function pictureFrame(t){
  if(!image.isConnected)return;
  const time=prefs.steady?0:(t-began)/1000;
  F.draw(ctx,Art,waters[zone],id,time);
  if(!prefs.steady)requestAnimationFrame(pictureFrame)
 }
 pictureFrame(began)
}

function underwaterHint(s){
 if(s.cargo.length)return '已办妥 · R 返港交委托';
 if(s.zone!=='D')return V.regions[s.zone]+' · 自由下潜';
 if(s.wake&&s.pulses&&P.total(s.bag)===s.capacity)return '潮波已放 · 渔获已装满';
 if(g.heart&&!g.trial)return s.pulses?'潮波已释放 · R 返港':s.weapon!==4?'按 Q 切回潮汐之心':s.wake?.total?'返航水道 · 碎网 '+s.wake.cleared+' / '+s.wake.total:'潮汐之心 · 试放潮波';
 if(s.partner?.mode==='along')return '巨鱼同游 · 试试取景 C';
 if(s.partner?.mode==='rest')return '42 米找巨鱼同游 · 潜点图 M';
 if(g.heart&&g.trial)return '自由探索 · Q 切换渔具';
 if(g.sold<2&&!P.total(s.bag)&&!s.pierGoal){
  const plan=P.apprenticeship(g);
  if(plan.ready)return '家里鱼已够 · R 返港学菜';
  return g.sold||sum()?'再捕一尾学菜 · M 潜点图':'一尾能卖，两尾学菜 · M 潜点图'
 }
 if(g.shop&&!g.served&&!sum()&&!s.pierGoal)return P.total(s.bag)?'第一桌有鱼了 · R 返港':'第一桌需一尾 · 靠近发光的鱼';
 if(!g.gift)return s.rank<2?'10 XP 解锁鱼叉 · 靠近发光的鱼':s.rank<3?'30 XP 解锁声波炮':'自由探索 · M 潜点图';
 if(!g.lit)return '返港挂起鱼灯';
 if(g.lit>=g.day)return '回家休息，明早收信';
 if(s.xp<30&&!g.rescued)return '收集 30 XP 解锁声波炮';
 return '返港 · 前往船坞'
}
function drawSea(t){
 t=dive.elapsed;
 for(const o of N.visits(g,dive.state)){
  const y=o.y-dive.state.camera+(prefs.steady?0:Math.sin(t*2)*3);
  if(y<-35||y>405)continue;
  const [,, , ,ic]=NN.notes[o.side];
  const pose=o.pose&&TideLens.pose(dive.state,t);
  if(pose){Art.pufferPose(c,o.x,y,-1,prefs.steady?0:t,pose);continue}
  if(o.side==='4C')Art.puffer(c,o.x,y,-1,prefs.steady?0:t,.82);
  else Art.sea(c,ic,o.x,y,o.x>320?-1:1,t,1.15);
  c.fillStyle='#103850';c.fillRect(o.x-19,y-41,38,15);
  c.fillStyle='#9ee9db';c.font='11px "Fusion Pixel 12px Proportional SC",sans-serif';c.textAlign='center';c.fillText(o.pose?'合影':'聊聊',o.x,y-30);
 }
 for(const o of seaPeople()){
  const y=o.y-dive.state.camera+Math.sin(t*2)*3;if(y<0||y>360)continue;
  view.light(o.x,y,35,'#fff59675');
  if(o.k==='dispatch')TideChart.parcel(c,o,y,t,g.jobs.pin===o.job);else if(o.k==='buckle')Art.icon(c,'anchor',o.x,y,1.6);else if(o.k==='king')TideSeaStory.tangled(c,o.x,y,t,prefs.steady);else Art.sea(c,o.k,o.x,y,o.x>320?-1:1,t,1.28);
  c.font='12px "Fusion Pixel 12px Proportional SC",sans-serif';c.textAlign='center';c.fillStyle='#11263e';c.fillRect(o.x-34,y-47,68,17);c.fillStyle='#fff2a3';
  c.fillText(o.name||{king:'海王',turtle:'海龟邮差',buckle:'锈红网扣'}[o.k],o.x,y-34)
 }
}
function strikeNote(s){
 const r=s.strike;
 if(!r)return '';
 if(r.rare||r.perfect)sfx(r.rare?'rare':'stamp');
 const skill=r.counter?' · 声波反制':r.surround?' · 合围':r.link?' · 连刺 2 秒':'';
 return skill+(r.rare?' · ★ 异色 ×'+r.rare:'')+(r.perfect?' · 巧捕 +'+r.perfect*2+' 枚':'')+(r.stun?' · 震停 '+r.stun+' 尾':'')
}
function beginStrike(){
 if(mode==='dive'&&!seaNear(dive.state)&&dive.startCharge()){diveUI();return}
 cast()
}
function releasePulse(cancel=false){
 if(!dive?.state.charging)return;
 if(cancel||modal||busy){dive.cancelCharge();return}
 cast(true);dive?.cancelCharge()
}
function cast(heldInput=false){
 if(modal||busy||!heldInput&&dive?.state.charging)return;
 if(mode==='boss'){if(boss?.fire()&&drill)TidePace.watch(drill.reel,boss.state);return}
 if(!dive)return;
 if(dive.state.hand){closeHandNet();return}
 const o=dive.state.mark?null:seaNear(dive.state);
 if(o){
  dive.cancelCharge();holdCast=false;
  if(o.k==='dispatch'){
   clearInput();dive.state.cargo.push(o.job);P.log(g,o.verb+' · '+o.name);sfx('stamp');toast(o.name+' · 已办妥，按 R 返港交差');diveUI();return
  }
  const part=o.k==='king'?'4.1':o.k==='turtle'?'4.2':'3.3-未送';
  if(o.k==='turtle')dive.endTrail();
  if(!TideLanding.receive(g,dive.state,o.k==='turtle'?'letter':o.k))return;
  if(courseId===o.k)takeDiveControl();
  P.log(g,o.label);sfx('bell');dive.state.openStory=part;dive.state.openPage=0;
  story(part,()=>{if(dive){dive.state.openStory='';dive.state.openPage=0}});return;
 }
 const s=dive.state;
 if(s.cooldown>0){
  if(!heldInput)queuedCast=s.weapon;
  return
 }
 queuedCast=0;
 if(s.winding||s.guard&&(!s.guard.opened||(s.guard.big?s.weapon<3:s.weapon!==2))||s.mark&&!s.markReady)return;
 if(!prefs.brief&&s.rescue){
  const id=s.rescue.includes('刺豚')?'4.3-刺豚':'4.3-巨鱼';
  if(!g.said.includes(id)){story(id,()=>{if(dive)cast()});return}
 }
 const prev=s.bag.slice(),oldXP=s.xp,pickup=s.lampNear||s.chestNear||s.mark,tool=s.weapon;
 dive.cast();
 if(pickup||s.hunting&&tool===2){
  holdCast=false;keys.delete('Space');if(courseId==='mark'&&!s.mark)courseId=''
 }
 sfx(['','cast','harpoon','blast','heart'][tool]);
 if(s.bag.some((n,i)=>n>prev[i]))toast(s.bag.map((n,i)=>n>prev[i]?P.fish[i]+' +'+(n-prev[i]):'').filter(Boolean).join('　')+strikeNote(s),s.strike?.rare||s.strike?.perfect?1570:920);
 if(gearRun&&s.xp!==oldXP)checkUpgrade(prev);
 if(supplyRun&&s.bag.some((n,i)=>n>prev[i]))checkSupply()
}


// 手记里的路线可以重选。只把选中的目标交给普通潜点导航，不自动触发拾取或核对。
function followClue(route,back,id){
 const {type,key}=route,live=mode==='dive'?dive?.state:null;
 if(type==='inspect'){back(key);return}
 if(type==='upgrade'){gearPlan(3,()=>back(id),'D','giant');return}
 if(type==='return'&&live){live.caseTrip=id;dismiss();surface('back');return}
 if(type==='trace'&&!live){trace();return}
 if(type==='dock'&&!live){go(key);return}
 if(type!=='seek')return;
 if(live){live.caseTrip=id;startCourse(key);return}
 dismiss();walkToSpot('dive',()=>submerge('D',{clue:key,caseTrip:id}))
}
function evidence(back,focus='',g=activeRecord()){
 const s=mode==='dive'?dive?.state:null;
 const {rows,inspect}=TideCasebook;
 const {id,current,name,known,seen,proof,desc,route,found}=inspect(g,focus,s);
 const tone=(k,i)=>i===current?'gold':g[k]?'teal':'blue';
 const pre=g.letter?null:TideCaseArt.spots(g);
 const marker=([k,title,,x,y],i)=>{
  if(pre){x=pre[i][0]/3.2;y=pre[i][1]/1.8}
  return '<div class="case-pin" style="left:'+x+'%;top:'+y+'%">'+action('<b>'+(i+1)+'</b><span class="case-sr">'+title+'</span>',()=>back(k),tone(k,i))+'</div>'
 };
 const map='<div class="case-map'+(pre?' empty':'')+'" data-focus="'+current+'">'+(pre?
  '<canvas width="320" height="180" role="img" aria-label="旧街各水层的证物位置，管线图还在路上"></canvas>':'')+rows.map(marker).join('')+'</div>';
 const tag=proof&&seen?'<b>见过，尚未取得</b>　':'';
 const sub=found&&route.note&&route.type!=='inspect'&&route.type!=='trace'?'<div class="case-note">'+esc(route.note)+'</div>':'';
 const next=route.type?action(route.label,()=>followClue(route,back,id),(route.type==='inspect'?'teal':'gold')+' case-next'):'';
 return '<div class="clue-wrap"><div>'+map+'<div class="case-buttons">'+rows.map(([k,title],i)=>action((i+1)+' '+title+(g[k]?' ✓':''),()=>back(k),tone(k,i))).join('')+'</div></div>'+
  '<aside><span>外海线索　'+known+' / 3</span><h3>'+name+'</h3>'+
  (proof?'<div role="img" class="case-buckle" aria-label="锈红网扣特写"></div>':'')+
  '<p>'+tag+esc(desc)+'</p>'+sub+next+
  '</aside></div>'+NN.hints(g).map(text=>hint('街坊见闻 · '+esc(text))).join('')
}
function evidenceDesk(focus=''){
 panel('船坞 · 外海线索','anchor',evidence(evidenceDesk,focus)+actLine(action('返回船坞',shipyard,'blue')),shipyard,true)
}

// 把当天能做的事放在同一页。未交付的委托、今早的回信和预约仍走各自的结算。
function meetFromList(entry,back){
 if(mode!=='harbor'||busy)return;
 const M=TideMeetings,it=M.list(g,P).find(q=>q.id===entry.id&&q.kind===entry.kind);
 if(!it){back();return}
 const {id,kind,stage}=it;
 if(kind==='street'){streetBook(back);return}
 if(kind==='roof'){roofCard(back);return}
 if(stage==='sea'){meetUnderwater(id,back);return}
 const visit=()=>kind==='bond'?bondBook(back,id):walkShort(id,back);
 if(stage!=='later'){visit();return}
 const plan=M.preview(g,P,it);
 if(!plan){back();return}
 const seeFirst=plan.early.map(k=>{
  const [,who,,title,ic]=NN.notes[k];
  return row(ic,who+' · '+title,k==='2A'?'老陈只在白天来。':'入夜后就见不到这一场了。',action('先去见面',()=>walkShort(k,back),'teal'))
 }).join('');
 const proceed=()=>{
  const result=M.wait(g,P,plan);
  if(!result){back();return}
  dirty();save();fade();sfx('wave');visit();
  if(result.delivery)toast('阿涛已把三尾鱼送到家里。')
 };
 panel('等到夜市 · 第 '+g.day+' 天','moon',row(it.icon,it.title,it.who)+
  '<p>'+(g.period==='day'?'直接等到今晚，下一次普通下海改在明早。':'从黄昏等到今晚。')+'今天不换日，见面后自己选回应。</p>'+
  (plan.fish?hint('入夜时阿涛送来 '+fishList(plan.fish)+'。'):'')+seeFirst+
  actLine(action('先不等',back,'blue'),action('等到夜市',proceed)),back,true)
}
function dockHours(back=dismiss){
 if(mode!=='harbor'||busy)return;
 const again=()=>dockHours(back);
 const advance=s=>confirmDialog('等到'+s.next.label,'时间会推进到'+s.next.label+'，错过的时段要等下一轮。','确认等待',()=>{
  if(s.next.day!==g.day||g.period==='night'){again();return}
  const delivered=P.evening(g,s.next.period);dirty();save();again();
  if(delivered)toast('阿涛已卸货')
 },again);
 const cards=times.list(g).map(s=>{
  const waiting=s.next?.day===g.day;
  const meet=()=>bondBook(again,s.i);
  return '<article><canvas data-visitor="'+s.i+'" width="62" height="54"></canvas><div><b>'+s.name+' · '+s.place+'</b><small>'+s.rule+'</small></div><div><b>'+s.hint+'</b><small>'+(s.met?s.future:'相识后可问候')+'</small></div>'+
   action(s.now?'见面':waiting?'等到场':'看档案',waiting?()=>advance(s):meet,s.now?'gold':waiting?'teal':'blue')+'</article>'
 }).join('');
 panel('今天见谁 · 第 '+g.day+' 天','book','<div class="dock-hours">'+cards+'</div>'+
  hint('上岸后可闲聊、问候或送礼。约好的客单和主线照常。')+
  actLine(action('见面清单',()=>agenda('meet',0,back),'teal',g.sold<2),action('人物图鉴',()=>bondBook(back),'teal'),action('返回',back,'blue')),back,true);
 for(const c of overlay.querySelectorAll('[data-visitor]'))TideBondArt.portrait(c.getContext('2d'),+c.dataset.visitor,.3)
}
function agenda(tab='now',index=0,back=dismiss){
 if(mode!=='harbor'||g.sold<2)return;
 const A=TideAgenda,data=A.list(g,P),shown=A.page(data,tab,index);
 const {rows,n,pages}=shown;
 const again=()=>agenda(shown.tab,n,back),open=(key,i=0)=>agenda(key,i,back);
 function choose(it){
  const {kind,id,stage}=it;
  if(shown.tab==='meet')return meetFromList(it,again);
  if(kind==='supper')return supperList(again);
  if(kind==='signature')return renewal(again,'prep');
  if(kind==='job')return inspectJob(id,again,true);
  if(kind==='shift')return stage==='paid'?readDaily(id,again):dailyDetails(id,again);
  const order=R.get(g,id);
  if(!order)return again();
  if(!order.due)return regularBook(again);
  if(order.stocked)return orderDish(order.dish,false,'',false,{...order,fromList:true},again);
  findOrder(order,again)
 }
 const tabs=Object.entries(A.tabs).map(([k,title],i)=>{
  const count=data.groups[k].length;
  return action(icon(['net','book','dish0','turtle','lamp','bowl'][i])+'<span>'+title+'</span><b>'+count+'</b>',()=>open(k),'blue'+(k===shown.tab?' picked':''))
 }).join('');
 const summary=shown.tab==='meet'?'<div class="todo-bar">'+TideMeetings.headline(g,data.groups.meet).map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>':
  '<div class="todo-bar"><span>未拆 '+data.mail+' 封</span><span>明早来信 '+data.waiting+' 封</span><span>当班已领 '+data.paid+' / '+data.groups.shifts.length+'</span><span>差事报酬 '+data.pay+' 枚</span></div>';
 const nothing={
  now:data.groups.meet.length?'暂时没有要赶的订单。点「见面」或按 K，看看能遇见谁。':'眼下没有要赶的事。可以看看新委托，或去夜市开摊。',
  meet:'此时没有新的约见。码头按 K 仍能闲聊，选章节还能查小剧场的出场时间。',
  guests:g.served?'普通单灶做到两星、口味合意，就有机会再约一顿。':'开张后在红棚摊接待第一位客人。',
  shifts:'长桌宴后选好归宿，就能接当天的差事。',
  letters:'送到第一份委托后，次日会有回信。',
  new:data.groups.letters.length===V.ids.length&&!data.waiting&&!data.mail?'十二件委托都已回访，可以在「信箱」里回顾。':'暂时没有新委托。收到回信后，看看下一件事。'
 };
 const cards=rows.map(it=>{
  const urgent=['ready','mail','last'].includes(it.stage),done=['paid','read','done','soon'].includes(it.stage);
  return '<div class="todo-item'+(done?' checked':'')+'">'+icon(it.icon)+
   '<div><b>'+esc(it.title)+'</b><small>'+esc(it.who)+'</small></div>'+
   '<div><em class="'+(urgent?'important':'')+'">'+it.badge+'</em><small>'+esc(it.detail)+'</small></div>'+
   action(it.verb,()=>choose(it),urgent?'highlight':done?'blue':'teal')+'</div>'
 }).join('');
 const missing=data.missing.map((amount,i)=>amount?P.fish[i]+' × '+amount:'').filter(Boolean);
 const meetNote=data.groups.meet.some(t=>t.stage==='later'&&t.kind!=='street')?'「看时辰」可先确认今晚谁会来。直接等到夜市前，还可以先见白天的街坊。':
  data.groups.meet.some(t=>t.stage==='later'&&t.kind==='street')?'点「看小事」先读今晚的约定，再决定要不要等到入夜。':
  data.groups.meet.some(t=>t.stage==='sea')?'想见海里的朋友，先看水路。靠近后再点「聊聊」，随时可自己游开。':
  g.route?'港口小事每天换一场。人物支线和未做完的折饭券都可以接着做。':'小剧场由你决定看哪场。错过也能在通关后回看，不影响主线。';
 const tip=shown.tab==='meet'?(times.list(g).filter(s=>s.met).map(s=>s.name+' '+s.hint).join('　')||meetNote):shown.tab==='letters'?'已读 '+(data.groups.letters.length-data.waiting-data.mail)+' 封。未拆的信可以留到以后，回顾不会重复收款。':
  data.prior?'旧档中已有 '+data.prior+' 枚差事报酬，计在开账余额里，不重复入账。':
  missing.length?'订单缺料　'+missing.join(' · '):'已约的菜可以改天做。今日差事只算当天首笔报酬。';
 const html=summary+'<div class="todo-main"><aside>'+tabs+'</aside><section>'+(cards||'<div class="todo-empty">'+icon('lamp')+'<p>'+nothing[shown.tab]+'</p></div>')+'</section></div>'+
  '<div class="todo-note">'+esc(tip)+'</div><div class="todo-foot">'+action('‹ 上页',()=>open(shown.tab,n-1),'blue',!n)+'<span>'+(n+1)+' / '+pages+'</span>'+action('下页 ›',()=>open(shown.tab,n+1),'blue',n+1>=pages)+
   (shown.tab==='meet'?action('今天见谁',()=>dockHours(again),'teal'):provisionLink(again,true))+action('查账',()=>ledgerBook(g.day,'cash',again),'teal')+action('返回',back,'blue')+'</div>';
 panel('今日清单 · 第 '+g.day+' 天','book',html,back,true);
 overlay.querySelector('.todo-main .picked').setAttribute('aria-pressed','true');
 overlay.querySelector('.todo-main aside button:last-child').setAttribute('aria-keyshortcuts','K')
}

function journey(which=ch(),back=dismiss,focus=false){
 if(mode!=='harbor')return;
 const data=TideJourney.chart(g,P),{current,pages,tally}=data;
 if(!pages[which]?.open)which=current;
 const info=pages[which],here=info.here,again=()=>journey(which,back),revisit=()=>journey(current,back,true);
 const steps=pages.map((p,i)=>{
  const mark=p.here?'此刻':p.open?'已过':'···';
  return action('<span>'+p.tag+'</span><small>'+mark+'</small>',()=>journey(i,back,true),
   'trail-stop '+(p.here?'here ':'')+(which===i?'selected':''),!p.open)
 }).join('');
 const left='<aside><div class="trail-print"><canvas data-postcard width="480" height="270" aria-label="'+esc(info.title)+'"></canvas>'+
   '<b>'+icon(info.icon)+esc(info.title)+'</b></div><small>'+esc(info.note)+'</small></aside>';
 const days=which===6;
 const tag=days?'码头日常':here?'本章进展':'当时的选择';
 const rows=info.rows.map(({name,done,detail})=>'<div class="trail-step '+(done?'passed':'')+'"><i aria-label="'+(done?'完成':'待办')+'">'+(done?'✓':'')+'</i><b>'+name+'</b><span>'+esc(detail)+'</span></div>').join('');
 let extra='';
 if(days){
  const links=[
   ['bowl','归宿',tally.endings+' / 3',()=>book('ending',again)],
   ['lamp','今日差事','共 '+tally.routes+' 班',()=>daily(again)],
   ['book','委托回信',tally.mail+' / '+V.ids.length,()=>board(undefined,again)],
   ['dish0','上菜品种',tally.menu+' / '+P.food.length,()=>book('cook',again)],
   ['sun','街坊故事',tally.kept+' / '+NN.ids.length,()=>neighbors('here',again)],
   ['turtle','海底相册',tally.photos+' / '+TideLens.limit,()=>photoAlbum(again)]
  ];
  extra='<div class="trail-daily">'+links.map(([ic,name,num,fn])=>action(icon(ic)+'<span>'+name+'</span><small>'+num+'</small>',fn,'blue')).join('')+'</div>'
 }
 const summary=days?'第 '+g.day+' 天':info.count+' / '+info.rows.length;
 const right='<article><h3>'+tag+'<span>'+summary+'</span></h3>'+rows+extra+'</article>';
 const replay=which<6&&A.album(g,fullText,P)[which]?.rows.length;
 const tip=here?data.goal:pages[current].tag+' · '+pages[current].title;
 const next=!here?action('回到当前',revisit,'gold'):days?action('重温散席',()=>go('guest'),'teal'):action('前往 · '+placeName(data.place),()=>go(data.place),'gold');
 const nav='<div class="trail-foot"><span><small>'+(here?'眼下':'当前旅程')+'</small>'+esc(tip)+'</span>'+
   (replay?action('回顾本章',()=>book('album',again,String(which),again),'blue'):'')+
   (g.sold>=2?action(cueText('今日清单 O','今日清单'),()=>agenda('now',0,again),'blue open-todo'):'')+action('返回',back,'teal')+next+'</div>';
 panel('海港旅程','book','<div class="trail-tabs">'+steps+'</div><div class="trail-grid">'+left+right+'</div>'+nav,back,true);
 TidePaint.paint(TidePaint.chapters[Math.min(which,5)],overlay.querySelector('[data-postcard]'));
 const picked=overlay.querySelector('.trail-stop.selected');
 picked.setAttribute('aria-pressed','true');
 if(focus)picked.focus({preventScroll:true})
}

function activeRecord(){return TideLanding.readout(g,mode==='dive'?dive?.state:null)}
// 从手记挑一道菜，确认用料后才走到自家摊位。手记试做走同一口锅，不结账。
function recipePage(i,back,preferred=-1,focus=false,fromStall=false){
 const C=TideCookbook,UI=TideCookbookUI,record=activeRecord(),v=C.card(record,i,preferred);
 if(!v)return;
 const shore=mode==='harbor'&&!roomActive&&!festive,live=mode==='dive'?dive?.state:null;
 const again=()=>recipePage(i,back,v.fish,false,fromStall);
 const choose=k=>recipePage(i,back,k,true,fromStall);
 const preview=()=>schoolBook(v.fish,live?.zone||'D',again);
 let stage='',buttons=[];
 function pay(){
  if(!shore||!C.card(g,i,v.fish)?.ready)return;
  dismiss();clearInput();
  const start=()=>{
   if(mode!=='harbor'||modal||busy)return;
   if(!C.card(g,i,v.fish)?.ready){again();return}
   orderDish(i,false,'',false,null,again,v.fish)
  };
  walkToSpot('shop',start)
 }
 const practice=()=>practiceHeat(i,v.fish,{...v.guest,id:v.guest.role},again,trial);
 function trial(){
  if(!shore||!v.known)return;
  const client=v.guest;
  runKitchen(i,v.fish,{id:client.role,name:client.name,fav:client.fav,request:client.request},again,result=>{
   const {matched,bill,missed}=C.trial(g,i,v.fish,result);
   const slip=TideMealReceipt.practice(result,bill,{dish:i,fish:v.fish,client:client.name});
   const tip=(!matched?'这位客人喜欢'+(client.fav==='light'?'清淡':'香辣')+'。':'')+
    (result.quality<3?'等指针进绿区再'+TidePantryText.heating[i]+'。':'')+(missed?'下次还能多收 '+missed+' 枚。':'火候和口味都拿满了。');
   const show=()=>panel('试做结果　·　'+v.name,'dish'+i,
    row('dish'+i,UI.star(result.quality)+'　'+(matched?'口味正好':'口味不同'),client.name+'　·　'+P.fish[v.fish]+'　·　'+(result.taste==='light'?'清淡':'香辣'))+
    receiptHeading('正式做这份可收 '+bill.earned+' 枚',slip,show)+'<p>'+TideMealReceipt.explain(bill)+'</p><p>'+tip+'</p>'+
    hint('这里只是试做。没有结账，也没动鱼货、葱花和预约。')+
    actLine(action('再试一次',trial),action('只练火候',practice,'teal'),...(v.ready?[action('去摊位掌勺',pay,'teal')]:[]),action('返回食谱',again,'blue')),again);
   show()
  });
  kitchen.querySelector('.kt-title').prepend('试做　')
 }
 const point=!v.known?v.link.spot:null;
 if(shore){
  if(!v.known){
   if(point==='chest'||point==='king'){
    const visit=()=>{dismiss();submerge('D',{recipe:point})};
    buttons.push(action((E.overnight(g)?'明早':'')+(point==='king'?'找海王':'找沉船宝箱'),visit))
   }else if(places[point])buttons.push(action('前往 · '+placeName(point),()=>go(point)))
  }else{
   buttons.push(action('免费试做',trial,'teal'),action('只练火候',practice,'blue'));
   if(v.ready)buttons.push(action('去摊位掌勺',pay));
   else if(!g.shop){
    const to=P.objective(g)[0];
    stage='已学会，修好楼下灶台就能营业。现在可以先试做。';
    if(places[to])buttons.push(action('前往 · '+placeName(to),()=>go(to)))
   }else stage='没有这尾鱼也能免费试做。想补货，可从鱼群图鉴下海追踪。'
  }
 }else if(live){
  if((point==='chest'||point==='king')&&live.zone==='D'&&N.points(g,live).some(p=>p.key===point)){
   buttons.push(action(point==='king'?'游向海王':'游向宝箱',()=>startCourse(point)))
  }
  stage=live.chest&&i===2&&!g.chest?'墨汁面图纸在鱼篓里，带回码头就能试做。':'鱼货包括本次下潜收获。返港后可试做。'
 }else stage='回到码头后，可从手记免费试做已经学会的菜。';
 if(shore||live)buttons.push(action('查'+P.fish[v.fish],preview,'blue'));
 buttons.push(action(fromStall?'回到摊位':'返回目录',back,'blue'));
 panel('食谱　·　'+(i+1)+' / 6','book',UI.detail(g,record,v,{icon,action,choose,dive:live,stage,controls:actLine(...buttons)}),back,true);
 UI.draw(overlay,v,focus)
}
function book(tab='goal',back=dismiss,focus='',replayBack=null){
 const live=mode==='dive'?dive?.state:null,record=activeRecord(),experience=record.xp;
 const atlas=id=>schoolBook(id,live?.zone||'D',()=>book(tab,back));
 let body='<div class="strip'+(tab==='bag'?' fish-bag':'')+'">'+[['goal','任务'],['bag','鱼篓'],['cook','食谱'],['clues','线索'],['log','日记'],...(mode==='harbor'?[['album','旧事']]:[]),['ending','归宿']].map(([a,n])=>action(n,()=>book(a,back),tab===a?'picked':'')).join('')+'</div>';
 if(tab==='goal'){
  let [k,t,h]=TideLanding.goal(g,live);
  body+='<h3>'+titleText()+'</h3><p class="em">'+esc(t)+'</p><p>'+esc(taskTip(h))+'</p>'+
   row('net','捕鱼 Lv.'+P.rank(experience)+' · '+experience+' XP','10 XP 鱼叉　/　30 XP 声波炮　/　锈潮号 · 潮汐之心',live||mode==='harbor'?'<span class="slot-buttons">'+(experience<30?action('升级路线',()=>gearPlan(experience<10?2:3,()=>book(tab,back),live?.zone||'D'),'gold'):'')+action('鱼群图鉴',()=>atlas(0),'teal')+'</span>':'')+
   row('shell','净海 '+record.clean+' 件　·　救援 '+((record.elite?1:0)+(record.rescued?1:0))+' / 2','旧鱼灯 '+(record.lamp?'已得':'36 米')+'　　墨汁面图纸 '+(record.chest?'已得':'20 米'))+
   row('anchor','外海线索','管线图 '+(g.letter?'已得':'未得')+'　网扣 '+(g.buckle?'已得':'未得')+'　管口 '+(record.rescued?'已见':'未见'));
  if(mode==='harbor')body+=actLine(action('前往 · '+placeName(k),()=>{dismiss();toSpot(k)}),action('旅程 H',()=>journey(ch(),()=>book(tab,back)),'blue'),...(g.visits?[action('海域手记 I',()=>coastDesk(()=>book(tab,back)),'teal'),action('街坊 K',()=>neighbors('here',()=>book(tab,back)),'teal')]:[]));
 }else if(tab==='bag'){
  P.fish.forEach((n,i)=>body+=row('fish'+i,n+' · 家中 '+g.stock[i]+' 尾'+(live?'　·　本趟 '+live.bag[i]+' 尾':''),P.price[i]+' 枚 / 尾　·　亲手捕获 '+record.caught[i]+' 尾',live||mode==='harbor'?action('看'+n,()=>atlas(i),'teal'):''));
  if(mode==='harbor')body+=actLine(action('深潜图鉴 · '+TideFishBook.count(g)+' / 32',()=>deepBook(()=>book('bag',back)),'teal'),action('深潜鲜箱 · '+g.fishBook.box.length+' 尾',()=>deepBook(()=>book('bag',back),'box'),'blue'));
  body+=hint((g.sold<2?'旧铁桶容量 ':'鱼篓容量 ')+P.capacity(g)+' 条 / 次　·　氧气 '+((g.tank?112:90)+(prefs.relaxed?30:0))+' 秒。返港后物资存入家中。');
  if(live||mode==='harbor')body+=actLine(action('海底相册 '+g.photos.length+' / '+TideLens.limit,()=>photoAlbum(()=>book(tab,back)),'teal'),
   provisionLink(()=>book(tab,back)),
   ...(live&&TideCounter.demand(g).some(Boolean)?[action('按单备菜 G',()=>supplyDesk(()=>book(tab,back)),'blue open-supply')]:[]));
 }else if(tab==='cook'){
  if(mode==='harbor')body+=regularTag(()=>book(tab,back));
  body+=TideCookbookUI.shelf(record,{icon,action,open:i=>recipePage(i,()=>book(tab,back))});
  if(mode==='harbor'&&g.served)body+=actLine(action('加工配方 · 葱油、腌姜、辣椒酱',()=>renewal(()=>book(tab,back),'preserves'),'teal'));
 }else if(tab==='clues'){
  body+=evidence(k=>book(tab,back,k),focus);
 }else if(tab==='album'){
  return album(body,back,focus,replayBack)
 }else if(tab==='log'){
  body+='<p>面摊售鱼 '+g.sold+' 尾　·　招待 '+g.served+' 位客人　·　收入 '+g.revenue+' 枚</p>';
  if(mode==='harbor')body+=actLine(action('翻账本 Z',()=>ledgerBook(g.day,'cash',()=>book(tab,back)),'teal'),action('海底相册 C',()=>photoAlbum(()=>book(tab,back)),'teal'));
  body+=g.journal.length?g.journal.map(l=>'<div class="row">'+esc(l)+'</div>').join(''):'第一次出海后，会记下这里发生的事。';
 }else{
  body+=hint(g.endings.length?'可回到散席时，体验另一个归宿。已获得的渔具和财产均保留。':'完成终战并参加长桌宴后，三条归宿都能自由选择。');
  for(const [k,n] of Object.entries(P.routes))body+=row(({A:'bowl',B:'turtle',C:'anchor'})[k],n,g.endings.includes(k)?'已经历':'未经历');
  if(g.endings.length&&mode==='harbor')body+=actLine(action('重温散席',()=>{dismiss();chooseEnding()}))
 }
 panel('航海手记','book',body,back,true)
}
// “旧事”只读当前实际走过的分支。回看不会触发交易、切换日夜或覆盖归宿。
// 这场演出只读当晚的来客。中断、重播和切换都不会进入主线的存档流程。
let rehearsal=null;
function previewTable(back){
 const R=TideReprise,base=R.initial(g);
 if(!base||mode!=='harbor')return back();
 let choice={...base};
 function play(all){
  const show=R.plan(g,choice,fullText,all);
  if(!show?.lines.length)return;
  dismiss();rehearsal=show;scenery.className='harbor night';
  if(show.keys.includes('3.3-未送'))TidePaint.image('wreck');
  sfx('bell');say(show.lines,()=>{rehearsal=null;scenery.className='harbor '+g.period;stage()})
 }
 function stage(got=-1){
  const plan=R.plan(g,choice,fullText),diff=R.changes(base,choice);
  const rows=R.rows.map(([key,label,ic,options],i)=>{
   const disabled=key==='gift'&&choice.family==='skip';
   const buttons=options.map(([v,name])=>{
    const chosen=choice[key]===v;
    return action(esc(name),()=>{choice=R.change(choice,key,v);sfx('tap');stage(i)},chosen?'picked gold':'blue',disabled)
   }).join('');
   return '<div class="trial-pick'+(disabled?' off':'')+'" role="group" aria-label="'+esc(label)+'"><span>'+icon(ic)+esc(label)+'</span>'+buttons+'</div>'
  }).join('');
  const variance=diff.length?'换了 '+diff.length+' 处<br>'+esc(diff.map(([title])=>title).join('、')):'按当时的安排入座';
  const tag=choice.family==='skip'?'让父子自己聊，船工空手离港。':'想换个捎法，或给老罗换碗汤？';
  const content='<div class="trial-stage"><aside><div class="trial-sky"><canvas width="640" height="360" aria-hidden="true"></canvas></div><b>'+variance+'</b><small>'+esc(tag)+'</small></aside>'+
   '<section>'+rows+'</section></div><div class="trial-btns">'+
    action('从长凳演起',()=>play(true),'teal')+action('只看席间 · '+plan.pages+' 句',()=>play(false))+
    action('按当时还原',()=>{choice={...base};stage()},'blue',!diff.length)+action('回到旧事',back,'blue')+'</div>'+
    '<div class="trial-note">试演保留旅程和归宿。演出中按 Esc，可回到这里再选。</div>';
  panel('如果当时　·　试演长桌宴','bowl',content,back,true);
  TideRepriseArt.preview(overlay.querySelector('.trial-sky canvas'),plan.scene);
  for(const b of overlay.querySelectorAll('.trial-pick button'))b.setAttribute('aria-pressed',String(b.classList.contains('picked')));
  if(got>=0)overlay.querySelectorAll('.trial-pick')[got].querySelector('.picked')?.focus({preventScroll:true})
 }
 stage()
}

let flashback='';
function album(strip,back,focus,replayBack){
 const groups=A.album(g,fullText,P);
 for(const n of I.ids){
  const part=I.scene(g,n);
  if(part&&groups[n-1].rows.length)groups[n-1].rows.push(['转场'+n,'幕间 · '+part.title])
 }
 const again=()=>book('album',back),open=index=>book('album',back,String(index),replayBack);
 if(focus===''){
  const count=groups.reduce((total,item)=>total+item.rows.length,0);
  const cards=groups.map(({title,rows},i)=>action((rows.length?
    '<canvas data-cover="'+i+'" width="448" height="252"></canvas>':'')+
    '<b>'+(rows.length?title:'尚未到达')+'</b>'+(rows.length?'<em>'+rows.length+' 段</em>':''),()=>open(i),'album-card',!rows.length)).join('');
  const extra='<div class="trial-intro"><span>'+count+' 段旧事　·　回看不消耗鱼、铜板或时间。</span>'+
   action('图鉴总览',()=>collectionOverview(again),'teal')+
   action('港口画册',()=>pictureBook(again),'blue open-prints')+
   (g.route?action('试演长桌宴',()=>previewTable(again),'teal'):'')+'</div>';
  panel('航海手记','book',strip+'<div class="album-grid">'+cards+'</div>'+extra,back,true);
  overlay.querySelectorAll('[data-cover]').forEach(el=>TidePaint.paint(TidePaint.chapters[Number(el.dataset.cover)],el));
  return
 }
 const index=Number(focus),group=groups[index];
 if(!group||!group.rows.length){again();return}
 const replay=id=>{
  const lines=id.startsWith('转场')?I.scene(g,index+1).lines:A.recollection(fullText,id,g,P);
  dismiss();flashback=id==='1.1'?'kitchen':id==='4.2'?'wreck':TidePaint.chapters[index];
  say(lines,()=>{flashback='';open(index)})
 };
 let content=strip+'<div class="album-list"><div><canvas data-cover width="448" height="252"></canvas><b>'+esc(group.title)+'</b>'+
  action(replayBack?'返回旅程':'返回旧事',replayBack||again,'teal')+'</div><div>';
 for(const [id,label] of group.rows)content+=action(esc(label)+'　›',()=>replay(id),'blue');
 panel('航海手记','book',content+'</div></div>',replayBack||again,true);
 TidePaint.paint(TidePaint.chapters[index],overlay.querySelector('[data-cover]'))
}
function viewFrame(back){
 if(g.room.portrait)pierCam.bedside(g,back);
 else if(g.room.photo)darkroom.bedside(g,back);
 else pictureBook(back,g.room.picture)
}
function recoverFrame(back){
 const M=TidePrints,T=TidePortrait,L=TideLens;
 if(mode!=='harbor'||!H.owned(g,'frame')||!M.onlyCopy(g)){back();return}
 const pier=!!g.room.portrait;
 const list=pier?g.portraits:g.photos,copy=pier?g.room.portrait:g.room.photo;
 const title=pier?'栈桥相册':'海底相册';
 const label=p=>pier?T.place(p)+'　'+T.names(p):L.labels[L.find(p).subject.id]+'　'+V.regions[p.zone];
 const commit=i=>{
  if(!M.recover(g,T,L,i)){back();return}
  sfx('paper');const ok=save();back();
  toast(ok?'底片已放回'+title+'，床头不变。':'底片已在本页找回。请导出旅程。',3100)
 };
 if(list.length<(pier?T:L).limit){commit();return}
 const choose=()=>pier?pierCam.grid(g,back,compare):darkroom.grid(g,back,compare);
 function compare(i){
  const old=list[i];
  const tile=(prefix,p)=>'<section><b>'+prefix+'　·　第 '+p.day+' 天</b><canvas width="640" height="360"></canvas><span>'+label(p)+'</span></section>';
  const download=()=>pier?pierCam.art.download(old,toast):darkroom.download(old);
  const warning=pier?T.leaving(list,i,copy):TideDarkroom.impact(list,i,copy);
  panel('找回底片　·　'+title,'lamp','<div class="pp-compare">'+tile('换下',old)+tile('找回',copy)+'</div>'+
   '<p class="pp-footnote">确认后只替换相册里的第 '+(i+1)+' 格，床头不变。'+warning+'</p>'+
   actLine(action('再选一张',choose,'teal'),action('下载旧照片',download,'blue'),action('确认找回',()=>commit(i))),choose,true);
  overlay.querySelectorAll('.pp-compare canvas').forEach((el,j)=>{
   const p=j?copy:old;
   if(pier)pierCam.art.paint(el,p);else TideDarkroom.paint(el.getContext('2d'),p,waters[p.zone])
  })
 }
 choose()
}
function changeFrame(apply,again){
 if(mode!=='harbor'||!H.owned(g,'frame'))return;
 const commit=()=>{if(apply()){sfx('paper');save()}again()};
 if(TidePrints.onlyCopy(g)){
  panel('只剩床头这一张','lamp','<p>这张照片已经不在'+(g.room.portrait?'栈桥':'海底')+'相册里。换下后，房间里的这一张也会消失。</p>'+
   actLine(action('先看看照片',()=>viewFrame(again),'teal'),action('找回底片',()=>recoverFrame(again)))+
   actLine(action('不换了',again,'blue'),action('确认换下',commit,'red'))+
   hint('可先导出明信片，或把底片放回相册再换相框。'),again);
  return
 }
 commit()
}
function pictureBook(back,start=''){
 const hang=(id,again)=>changeFrame(()=>TidePrints.hang(g,P,id),again);
 TideGallery.show({g,P,action,panel,overlay,back,hang},start)
}
// 奶奶的老屋 · 安全区。任何阶段均可回家休息、存档、查看任务板与触发家庭剧情。
let roomActive=false,roomFocus='',petUntil=0,roomBack=null,roomActor=TideHouseWalk.start();
// 从老屋存档簿切换旅程时不能沿用上一条记录的室内画面、返回回调或楼层。
function resetRoom(){
 roomActive=false;roomActor=TideHouseWalk.start();roomFocus='';petUntil=0;roomBack=null;roomFloor='auto';$game.classList.remove('in-room')
}
function leaveLoft(next){
 const returnTo=next||roomBack;
 resetRoom();dismiss();save();
 if(returnTo)returnTo()
}
function returnHomeFromAny(){
 if(busy)return;
 if(mode==='harbor'){
  if(roomActive){dismiss();enterHome();toast('已在奶奶的老屋安全区');return}
  dismiss();enterHome();return
 }
 if(mode==='dive'){dismiss();surface('home');return}
 if(mode==='boss'){
  dismiss();
  if(drill){leaveDrill(false);tired=true;enterHome();toast('已结束演练并回到老屋安全区');return}
  harborReturn();tired=true;enterHome();toast('已安全撤回老屋，终战阶段进度已保留');return
 }
 if(mode==='sail'){dismiss();leaveBoat(()=>{tired=true;enterHome();toast('已靠岸回到老屋安全区')});return}
 if(mode==='guide'){dismiss();guideReturn(false);tired=true;enterHome();toast('已回到老屋安全区');return}
}
function homeQuickNap(){
 tired=false;sfx('good');save();
 toast('在老屋小憩了片刻，精力与状态已恢复！',2600);
 enterHome()
}
function homeRest(){
 const st=SH.status(g,tired);
 panel('老屋休息 · 安全区','moon',
  '<p>'+esc(st.stamina)+'　·　第 '+g.day+' 天</p>'+
  row('heart','小憩片刻（不跳天）','在安全区歇口气、整理鱼篓与精力，随时继续今日行程。',action('小憩恢复',homeQuickNap,'teal'))+
  row('moon','睡到明早（进入第 '+(g.day+1)+' 天）','刷新海面鱼群、收取回信并触发次日剧情。',action('睡到明早',()=>leaveLoft(rest),'gold'))+
  row('book','明早安排','查看明早待办与伙计出海计划。',action('查看安排',()=>morningPlan(()=>enterHome()),'blue'))+
  actLine(action('回屋里',()=>enterHome(),'blue')),()=>enterHome())
}
function homeSave(){
 if(review){
  panel('安全区存档','book','<p>分章验收只保留本次试玩进度。回到选关或刷新后，可以从检查点重新体验。</p>'+actLine(action('回屋里',()=>enterHome(),'teal')),()=>enterHome());
  return
 }
 const ok=save();
 sfx(ok?'stamp':'bad');
 panel('安全区存档','book',
  '<p class="'+(ok?'em':'neg')+'">'+(ok?'✓ 已在安全区自动保存　·　'+esc(saveLabel(g)):'本机未能自动保存，请导出 JSON 文件。')+'</p>'+
  row('book','手动存档簿','可写入 3 个独立手动存档位，不受自动保存覆盖。',action('打开存档簿',()=>slots(()=>enterHome()),'teal'))+
  row('lamp','导出本地备份','将当前进度下载为 JSON 文件，换设备也能继续。',action('导出存档',exportSave,'blue'))+
  actLine(action('回屋里',()=>enterHome(),'gold')),()=>enterHome())
}
function homeTaskBoard(){
 const [goal,task,tip]=P.objective(g),stamps=V.badges(g);
 let body='<h3>'+esc(titleText())+'</h3>'+
  row('lamp','当前主线 · '+esc(task),esc(taskTip(tip)),action('出门前往',()=>leaveLoft(()=>toSpot(goal)),'gold'));
 if(g.sold>=2){
  const badge=stamps.mail?stamps.mail+' 封回信待拆':stamps.ready?stamps.ready+' 件委托可交':stamps.taken?stamps.taken+' 件进行中':stamps.offer?stamps.offer+' 件新委托':'查看全部委托';
  body+=row('book','委托簿',badge,action('打开委托簿',()=>board(undefined,()=>enterHome()),'teal'));
  body+=row('shell','今日清单','一页看清今日预约、委托与备菜安排。',action('查看清单',()=>agenda('now',0,()=>enterHome()),'blue'))
 }
 body+=row('net','航海手记','查看全部任务、鱼篓、食谱、线索与归宿。',action('打开手记',()=>book('goal',()=>enterHome()),'blue'))+
  actLine(action('回屋里',()=>enterHome(),'teal'));
 panel('老屋任务板','book',body,()=>enterHome(),true)
}
function roomWords(id,back){
 say(A.lineGroup(words,'屋-'+id),back)
}
function roomAlbum(page=0,focus=''){
 const all=SH.roomMemories(g),pages=Math.ceil(all.length/6);
 if(!all.length){homeStories();return}
 page=clamp(page,0,pages-1);
 const items=all.slice(page*6,page*6+6);
 const play=item=>{
  if(!item)return;
  // 对白只借二楼取景，沿用原页。不会经过购买、收葱、陪伴或在鱼缸存取的操作。
  dismiss();roomWords(item.id,()=>roomAlbum(page,item.id))
 };
 const cards=items.map((item,i)=>action(key(i+1)+icon(item.icon)+'<span><b>'+esc(item.title)+'</b><small>'+esc(item.desc)+'</small></span>',
  ()=>play(item),'hm-card '+(item.id===focus?'gold':'teal'))).join('');
 const next=dir=>roomAlbum(page+dir);
 const turn=pages>1?action('‹ 上页',()=>next(-1),'blue',!page)+'<span>'+(page+1)+' / '+pages+'</span>'+action('下页 ›',()=>next(1),'blue',page+1===pages):'';
 const hint=cueText('数字 1 至 '+items.length+' 重温'+(pages>1?'，左右翻页':''),'点卡片重温');
 const body='<div class="hm-book"><div class="hm-ribbon"><b>'+icon('lamp')+'二楼旧事　·　'+all.length+' 段</b><span>'+hint+'</span></div>'+
  '<div class="hm-list">'+cards+'</div><div class="hm-tools">'+turn+'<small>重温不消耗物品，也不算今天的陪伴。</small>'+action('回家庭剧情',homeStories,'blue')+'</div></div>';
 panel('老屋记忆','book',body,homeStories,true);
 const nodes=[...overlay.querySelectorAll('.hm-card')];
 nodes.forEach((node,i)=>node.setAttribute('aria-keyshortcuts',String(i+1)));
 if(focus)nodes[items.findIndex(it=>it.id===focus)]?.focus({preventScroll:true});
 modalPlayer={pause(){},tick(){},keydown({code,repeat,altKey,ctrlKey,metaKey,isComposing}){
  if(altKey||ctrlKey||metaKey||isComposing)return false;
  if(/^Digit[1-6]$/.test(code)){if(!repeat)play(items[Number(code.at(-1))-1]);return true}
  if(pages>1&&(code==='ArrowLeft'||code==='ArrowRight')&&(!document.activeElement?.closest('button')||focus&&document.activeElement.matches('.hm-card.gold'))){
   const d=code==='ArrowRight'?1:-1;
   if(!repeat&&page+d>=0&&page+d<pages)next(d);
   return true
  }
  return false
 }}
}
function homeStories(){
 const items=SH.familyStories(g,NN);
 const runStory=item=>{
  if(item.kind==='short'){playShort(item.key,()=>enterHome(),'port');return}
  if(item.kind==='room'){roomItem(item.key);return}
  if(item.kind==='replay'){
   const lines=A.lineGroup(fullText,item.key,0,undefined,P.fish[g.firstFish],g.openingPlate);
   dismiss();say(lines,()=>enterHome());return
  }
  toast(item.desc)
 };
 const memories=SH.roomMemories(g);
 let body=memories.length?'<div class="hm-strip"><span>家书和近况</span>'+action(icon('lamp')+'二楼旧事 · '+memories.length+' 段',()=>roomAlbum(),'blue')+'</div>':'<p>在奶奶的老屋里，重温留下的字条、信件与街坊温情。</p>';
 for(const item of items){
  body+=row(item.icon,esc(item.title)+(item.fresh?'　·　可触发':''),esc(item.desc),
   item.kind==='tip'?'':action(item.kind==='replay'?'重温':item.kind==='room'?'查看':'触发剧情',()=>runStory(item),item.fresh?'gold':'teal'))
 }
 body+=actLine(action('老屋修缮与布置',()=>home(()=>enterHome()),'blue'),action('回屋里',()=>enterHome(),'teal'));
 panel('老屋记忆 · 家庭剧情','lamp',body,()=>enterHome(),true)
}
function enterHome(quiet=false,back=dismiss,floor='auto',skipFade=false){
 if(mode!=='harbor')return;
 leaveStrand();
 if(floor!=='auto')roomFloor=floor;
 else if(!roomActive)roomFloor=g.home?'up':'down';
 const showUpstairs=g.home&&roomFloor!=='down';
 if(!roomActive){roomBack=back===dismiss?null:back;if(!skipFade)fade();roomActive=true;$game.classList.add('in-room');TidePaint.image('kitchen')}
 dismiss();
 if(showUpstairs&&H.mark(g,'upstairs')){save();roomWords('upstairs',()=>enterHome());return}
 layer('panel');onEscape=quiet?()=>enterHome():()=>leaveLoft();
 const st=SH.status(g,tired);
 const spots=showUpstairs?H.ids.map(id=>{
  const a=H.catalogue[id],got=H.owned(g,id),ready=got&&(id==='green'&&g.room.cut!==g.day&&g.room.herbs<3||id==='cat'&&g.room.petDay!==g.day||id==='mail'&&V.badges(g).mail>0);
  const label=id==='frame'&&TideFishBook.crowned(g)&&!g.fishBook.wood?(got?'星海皇冠':'领皇冠相框'):got?(id==='green'?'剪葱':id==='mail'?'取信':id==='tank'?'鱼缸 · '+g.room.fish.length:id==='cat'?'摸摸阿葱':id==='frame'&&(g.room.picture||g.room.photo||g.room.portrait)?'床头相框':a.title):(id==='cat'?'领养橘猫':'＋ '+a.title);
  return '<div class="room-spot" style="left:'+a.x/6.4+'%;top:'+(id==='rug'?218:a.tagY)/3.6+'%">'+action(label,()=>roomItem(id),ready?'gold':got?'teal':'blue')+'</div>'
 }).join(''):SH.downstairsSpots(g).map(s=>{
  const fn=s.id==='rest'?homeRest:s.id==='repair'?()=>home(()=>enterHome()):s.id==='board'?homeTaskBoard:s.id==='story'?homeStories:homeSave;
  return '<div class="room-spot" style="left:'+s.x/6.4+'%;top:'+Math.min(s.y,188)/3.6+'%">'+action(s.label,fn,s.tone)+'</div>'
 }).join('');
 const floorBtn=g.home?action(showUpstairs?'看一楼':'上二楼',()=>enterHome(false,roomBack||dismiss,showUpstairs?'down':'up'),'blue'):'';
 overlay.innerHTML='<section class="loft safe-home" role="dialog" aria-label="奶奶的老屋 · 安全区" aria-modal="true">'+
 (quiet?'<div class="quiet-back">'+action('显示界面',()=>enterHome(),'blue')+'</div>':
  '<div class="room-heading">'+icon('lamp')+'<span><b>'+(showUpstairs?'奶奶的老屋 · 二楼':'奶奶的老屋 · 一楼')+'</b><small class="safe-tag'+(st.tired?' tired':'')+'">第 '+g.day+' 天 · '+esc(st.stamina)+'</small></span></div>'+
  '<div class="room-coins">'+wallet()+'<span class="room-bag">'+icon('bag')+' '+sum()+'</span>'+floorBtn+'</div>'+
  spots+(showUpstairs&&TideBonds.tokens(g).length>=3?'<div class="room-spot" style="left:49%;top:28%">'+action('街坊纪念墙',()=>{const ret=roomBack||dismiss;bondBook(()=>loft(false,ret),'wall')},'teal')+'</div>':'')+
  TideHouseWalk.controls()+'<footer class="safe-dock">'+
   action('休息恢复',homeRest,st.tired?'gold':'teal')+
   action('安全存档',homeSave,'blue')+
   action('任务板',homeTaskBoard,'blue')+
   action('家庭剧情'+(st.homeStories?' !':''),homeStories,st.homeStories?'gold':'blue')+
   action(st.canRepair?'修缮 !':'修缮/布置',()=>home(()=>enterHome()),st.canRepair?'gold':'blue')+
   action('看看房间',()=>enterHome(true),'blue')+
   action('去夜市',()=>switchScene('market'),'teal')+
   action(roomBack?'返回':'去码头',()=>roomBack?leaveLoft():switchScene('dock'),'gold')+
  '</footer>')+'</section>';
 sprites(overlay);dialogFocus();
 modalPlayer=TideHouseWalk.bind(overlay.querySelector('.safe-home'),canvas,roomActor)
}
function loft(quiet=false,back=dismiss){enterHome(quiet,back,'up')}
function roomItem(id){
 if(!roomActive||!H.ids.includes(id))return;
 const crown=id==='frame'&&TideFishBook.crowned(g);
 const q=crown?{...H.catalogue[id],title:'星海皇冠相框',desc:'集齐 32 种鱼的纪念品。放回三个人的老合影，往后也可换成水下照片或栈桥合影。',price:0}:H.catalogue[id],r=g.room,back=()=>loft(),here=()=>roomItem(id);
 roomFocus=id;
 if(!H.owned(g,id)){
  const afford=g.coins>=q.price;
  const buy=()=>{
   if(!(crown?TideFishBook.frame(g):H.buy(g,id)))return;
   P.log(g,crown?'图鉴奖励 · 领到星海皇冠相框':id==='cat'?'阿葱住进了二楼':'二楼添了'+q.title+' · 花费 '+q.price+' 枚');save();sfx('good');dismiss();
   if(['cat','rug','frame','mail'].includes(id)){
    H.mark(g,id);save();roomWords(id,back)
   }else here()
  };
  panel(id==='cat'?'窗外的小客人':q.title,q.icon,'<p>'+q.desc+'</p>'+
   (afford?'':hint('还差 '+(q.price-g.coins)+' 枚。可以先下楼卖鱼。'))+
   actLine(action(crown?'免费领取':id==='cat'?'留下阿葱':'添置 · '+q.price+' 枚',buy,'gold',!afford),action('先看看别的',back,'blue')),back);return
 }
 if(id==='cat'){
  petUntil=gameTime+1;
  const key=H.pet(g);
  if(key){sfx('cat');dismiss();save();roomWords(key,back)}
  else{back();toast('阿葱吃饱睡着了 · 已陪伴 '+r.petCount+' 天')}
 }else if(id==='green'){
  if(H.cut(g)){
   const first=H.mark(g,'green');sfx('good');save();dismiss();
   const got=()=>{back();toast('剪下小葱 · 库存 '+r.herbs+' / 3，收费上菜多收 5 枚')};
   if(first)roomWords('green',got);else got()
  }else{back();toast(r.herbs===3?'葱花盒满了。下楼开摊，先用一把。':'今天已经剪过，明早又能长一茬。')}
 }else if(id==='tank'){
  let body='<p>缸里有 '+r.fish.length+' 尾鱼。每种一尾，可以随时取回。</p>';
  for(let i=0;i<4;i++){
   const present=r.fish.includes(i);
   body+=row('fish'+i,P.fish[i],(present?'鱼缸里 1 尾':'尚未放入')+'　·　家中 '+g.stock[i]+' 尾',action(present?'取回一尾':'放入一尾',()=>{
    if(!H.fish(g,i,!present))return;
    const first=H.mark(g,id);sfx('good');save();
    if(first){dismiss();roomWords('tank',here)}else here()
   },present?'teal':'gold',!present&&!g.stock[i]))
  }
  panel(q.title,q.icon,body+actLine(action('回房间',back,'teal')),back)
 }else if(id==='rug'){
  const colors=['焰红','湖绿','夜紫'];
  panel('织花地毯','shell','<p>当前花色 · '+colors[r.rug]+'</p>'+actLine(...colors.map((label,i)=>action(label,()=>{H.change(g,i);save();back()},r.rug===i?'gold':'teal'))),back)
 }else if(id==='frame'){
  const picture=TidePrints.find(g,P,r.picture);
  const restore=()=>changeFrame(()=>TidePrints.hang(g,P,''),here);
  const rewatch=()=>{dismiss();roomWords('frame',here)};
  const show=()=>viewFrame(here);
  const label=r.portrait?'床头挂着第 '+r.portrait.day+' 天在'+TidePortrait.place(r.portrait)+'拍的合影。入镜有'+TidePortrait.names(r.portrait)+'。':r.photo?'床头挂着第 '+r.photo.day+' 天在'+V.regions[r.photo.zone]+'拍下的'+TideLens.labels[TideLens.find(r.photo).subject.id]+'。':picture?'床头现在挂着《'+picture.title+'》。老合影收在相框背面。':'床头放着三个人的老合影。';
  panel(crown&&!g.fishBook.wood?'星海皇冠相框':'床头相框','lamp','<p>'+label+'</p>'+ 
   (crown?actLine(action(g.fishBook.wood?'装上星海皇冠':'换回木框',()=>{if(TideFishBook.frame(g)){save();sfx('good');back()}},'teal')):'')+
   (picture||r.photo||r.portrait?actLine(action('看大图',show,'teal'),action('放回合影',restore,'blue')):'')+
   actLine(action('翻画册',()=>pictureBook(here)),action('海底相册',()=>photoAlbum(here),'teal'),action('栈桥合影',()=>pierCam.open(g,here),'teal'))+
   (TidePrints.onlyCopy(g)?actLine(action('找回底片',()=>recoverFrame(here))):'')+
   actLine(action('回想合影',rewatch,'blue'),action('回房间',back,'teal'))+
   hint(r.photo||r.portrait?'照片单独冲印，替换相册里的底片不会影响床头。':'可换上画册里的图或自己拍的照片，随时能放回合影。'),back)
 }else{
  const mail=V.priority(g).filter(k=>V.status(g,k)==='mail');
  let body=mail.length?'':TideMail.collected(g).length?'<p>今天没有新信。读过的回信都收好了。</p>':'<p>信箱空着。替街坊办件事，下一封信明早就到。</p>';
  for(const k of mail)body+=row(V.entries[k].icon,V.entries[k].title,V.sender(g,k)+'的回信',action('拆信',()=>{
   const line=V.letter(g,k);if(!line)return;
   P.log(g,'在家读过《'+V.entries[k].title+'》的回信');save();sfx('stamp');dismiss();say([line],here)
  }));
  panel('楼上信箱','book',body+actLine(action('去委托簿',()=>leaveLoft(board),'teal'),action('回房间',back,'blue'),lettersButton(here)),back)
 }
}

function roofOffer(){
 if(!P.canBarter(g))return home();
 const due=P.roofTerms.materials;
 panel('工钱折成十顿鱼','dish0',
 row('sun','现在补屋顶　·　材料 '+due+' 枚','比原价少付 '+(P.cost.home-due)+' 枚。修好后鱼篓多装 3 尾，窗边种上小葱。')+
 row('dish0','晚市约定　·　十顿葱香煎鱼','食客自带银鳞鱼和葱，你来掌勺。每天可做一顿，不收钱，也不动自家鱼货。')+
 hint('在红棚摊或老屋打开折饭券。中间漏一天可以接着做，赴宴和选择归宿照常。')+
 actLine(action('折饭补屋 · '+due,()=>repair('home',true),'gold',g.coins<due),action('再想想',home,'blue')),home)
}
function roofRow(back){
 const item=P.roofOrder(g);
 if(!item)return '';
 return row('dish0','折饭券　'+item.n+' / 10',item.ready?'食客自带鱼，今天还能抵一顿。':item.complete?'十顿饭齐了，约定已兑现。':'今天盖过章了。明天再来。',action(item.ready?'给食客煎鱼':'看折饭券',()=>roofCard(back),'teal'))
}
function stockReceipt(...meals){
 const bill=P.stockBill(meals);
 if(!bill)return '';
 const items=bill.used.flatMap((count,id)=>count?[P.fish[id]+' × '+count]:[]);
 const cost=items.length?'用去 '+items.join('、'):'食客自带鱼，自家用料 0 尾';
 if(!bill.received)return hint(cost);
 return hint('开灶前 '+bill.before+' 尾　·　'+cost+'<br>阿涛送到 3 尾（'+TideShallow.label(TideShallow.cargo(g),true)+'）　·　现有 '+bill.after+' 尾')
}
function roofCard(back,result){
 const item=P.roofOrder(g);
 if(!item)return back();
 const stamps=Array.from({length:10},(_,i)=>{
  const q=g.roof.stamps[i];
  return '<div class="'+(q>0?'seal':q?'seal plain':'')+'">'+(q?icon('dish0')+'<small>'+('★'.repeat(Math.abs(q)))+'</small>':i+1)+'</div>'
 }).join('');
 const label=item.complete?'十顿鱼齐了　·　约定已兑现':item.ready?'今日口味　·　'+(item.fav==='light'?'清淡':'香辣'):'今天已盖章　·　下次从第 '+(item.n+1)+' 顿起';
 panel('补屋顶的老食客 · 折饭券','dish0',
 '<div class="ticket"><strong>葱香煎鱼</strong><span>第 '+g.roof.started+' 天起　·　已抵 '+item.n+' / 10</span><div class="seals">'+stamps+'</div></div>'+
 (result?'<p class="em">本次 '+('★'.repeat(result.quality))+'　'+(result.matched?'正合口味':'下回记住口味')+'　·　已盖章</p>'+stockReceipt(result):'')+
 '<p>'+label+'</p>'+hint('每次掌勺盖一枚章。食客自带鱼和葱，店里不扣食材，不收菜钱。')+
 actLine(...(item.ready?[action('做第 '+(item.n+1)+' 顿',()=>cookOnTicket(back))]:[]),action('返回',back,'teal')),back)
}
function cookOnTicket(back){
 const item=P.roofOrder(g);
 if(!item?.ready)return;
 const guest={id:'girl',name:'老食客',fav:item.fav,request:item.fav==='light'?'葱香煎鱼，清淡。':'葱香煎鱼，香辣。'};
 runKitchen(0,0,guest,()=>roofCard(back),({quality,taste})=>{
  const result=P.serveRoof(g,quality,taste);
  if(!result)return roofCard(back);
  P.log(g,'补屋工钱 · 葱香煎鱼 '+result.n+' / 10');save();dirty();sfx('stamp');roofCard(back,result)
 },false,{roof:true})
}
function practiceHeat(dish,fish,guest,back,full){
 if(mode!=='harbor'||busy||!P.recipes(g)[dish])return back();
 const again=()=>practiceHeat(dish,fish,guest,back,full);
 runKitchen(dish,fish,guest,back,res=>{
  if(!res)return back();
  const bars=res.rows.map((h,i)=>{
   const result={hit:'正好',early:'早了',late:'晚了'}[h.side];
   return '<div class="kt-result"><b>第 '+(i+1)+' 锅</b><span class="kt-track'+(h.quality===3?' kt-inside':'')+'"><i class="kt-pointer'+(h.dir<0?' kt-return':'')+'" style="left:'+(100*h.aim).toFixed(2)+'%"></i></span>'+
    '<small>'+(h.dir<0?'往左':'往右')+' · '+result+'</small><span class="stars">'+TideCookbookUI.star(h.quality)+'</span></div>'
  }).join('');
  panel('火候单练 · '+(guest.plate||P.food[dish]),'dish'+dish,
   '<p class="em">进绿框 '+res.perfect+' / 3 锅　·　'+(prefs.relaxed?'舒缓':'标准')+'　·　'+TidePantryText.heating[dish]+'</p>'+
   bars+'<p>'+res.tip+'</p>'+hint('练习不扣食材，也不计入订单、收入和食谱星级。')+
   actLine(action('再练三锅',again),action('整道试做',full,'teal'),action('返回',back,'blue')),back,true)
 },true)
}
// 恢复时从旅程查回真实客人和要求。只有已经到料理台的客单才用这条路径。
function resumeKitchen(order){
 const {kind,dish,fish,ref,source}=order;
 if(kind==='roof'){cookOnTicket(()=>home());return}
 const booking=TideSingleOrder.booking(g,order);
 const choice=g.passage?.lunch?.choice??fish;
 const back=kind==='gift'?()=>lunch(choice):({
  list:()=>agenda(),fish:()=>fishOrdersPanel(fish),pier:()=>peopleHere(),book:()=>regularBook(),
  recipe:()=>recipePage(dish,()=>stall(fish),fish)
 })[source]||null;
 orderDish(dish,kind==='gift',kind==='job'?ref:'',kind==='daily',booking,back,fish,true)
}
function runKitchen(dish,fish,guest,cancel,done,drillHeat=false,sale=null,selected=undefined){
 if(busy)return;
 if(roomActive)resetRoom();
 const prior=sale&&g.passage?.step==='singleStove'?g.passage:null;
 const assistOps={panel,action,icon,hint,bar:actLine,player:p=>{modalPlayer=p},save,sound:sfx,
  ingredient:Number.isInteger(guest.fresh)?TideFishBook.list[guest.fresh].name:P.fish[fish],
  price:guest.freshQuote||((q)=>P.dishQuote(g,dish,q,true,false,guest.omitHerbs))};
 const recipe=Number.isInteger(guest.signature)?6+guest.signature:sale&&!sale.gift&&!sale.roof&&
  !(dish===5&&!g.soup&&!sale.daily&&!sale.job&&!sale.booking)?dish:-1;
 if(!prior&&selected===undefined&&TideChef.qualified(g,recipe)){
  TideChefUI.choose(g,recipe,dish,guest,cancel,work=>runKitchen(dish,fish,guest,cancel,done,drillHeat,sale,work),assistOps);return
 }
 const work=prior?.assist?TideChef.start(g,recipe,prior.assist.mode):selected;
 if((prior?.assist||selected)&&(!work||!TideChef.possible(g,work))){cancel();return}
 let mark=prior;
 if(sale&&!mark){
  const order=TideSingleOrder.make(g,P,dish,fish,{...sale,relaxed:prefs.relaxed});
  mark={...TidePassage.at('singleStove',{brief:prefs.brief}),order,practice:TideStovetop.practice(0,0),spot:{zone:portZone,x:g.x,floor:''}};
  if(order.kind==='gift'&&g.passage?.step==='lunchPick')mark.lunch=g.passage.lunch;
  if(work)mark.assist={mode:work.mode,ms:0};
  A.clearQueue(g);g.passage=mark;save()
 }
 if(work){
  const leave=cb=>value=>{
   if(mark&&g.passage!==mark)return;
   if(mark)g.passage=null;
   if(cb===cancel)save();else dinnerEnd();
   dismiss();clearInput();dirty();cb(value)
  };
  TideChefUI.cook(work,dish,guest,mark,!!prior,leave(done),leave(cancel),assistOps);return
 }
 dismiss();layer('kitchen');clearInput();msg.className='';
 const end=(cb)=>value=>{
  if(!busy)return;
  // 上菜与清除书签在原结算里一起保存，避免在两次写入中间丢单。
  if(mark&&g.passage===mark){g.passage=null;if(cb===cancel)save();else dinnerEnd()}
  layer('game');kitchen.replaceChildren();clearInput();dirty();cb(value)
 };
 const resume=mark?{orderName:TideSingleOrder.name(mark.order)+' · '+(mark.order.kind==='roof'?'自带鱼':P.fish[fish]),practice:prior?.practice,
  patience:TidePatience.active(g,mark.order)?TidePatience.limit(g):0,waitMs:mark.waitMs||0,free:!TidePatience.remaining(g),
  onPractice:(p,ms)=>{if(g.passage===mark){mark.practice=p;if(ms)mark.waitMs=ms;save()}}}:{};
 createKitchen({root:kitchen,steady:prefs.steady,relaxed:mark?.order.relaxed??prefs.relaxed,dish,fish,guest,drillHeat,
  sound:sfx,onCancel:end(cancel),onDone:end(done),...resume})
}
function home(back=dismiss){
 if(!prefs.brief&&!g.firstBuild&&g.sold>=2&&g.coins>=P.cost.home&&g.coins<P.cost.home+P.cost.shop&&!g.said.includes('2.1')){
  dismiss();story('2.1',()=>home(back));return
 }
 let body='<p>楼下灶台 · '+(g.shop?'营业中':'尚未修复')+'　　楼上住处 · '+(g.home?'已修好':'还在漏雨')+'</p>';
 if(g.sold<2)body+=lessonBar();
 else if(!g.home&&!g.shop&&g.coins>=P.cost.home&&g.coins<P.cost.shop){
  const price=P.cost.shop-g.coins;
  body+=hint('今天可以先安家。若想先修灶，还差 '+price+' 枚。')
 }
 for(const [id,n,i,d] of [['shop','修一楼开摊','dish0','开晚市，亲自为食客掌勺'],['home','修二楼安家','sun','补好屋顶，鱼篓容量 +3']]){
  if(!g[id])body+=row(i,n,d,action('修缮 · '+P.cost[id],()=>repair(id),'gold',g.sold<2||g.coins<P.cost[id]))
 }
 if(g.sold>=2&&!g.served)body+=openingPlan('home');
 if(P.canBarter(g))body+=row('dish0','老食客会补屋顶','材料 '+P.roofTerms.materials+' 枚，余下的工钱折十顿葱香煎鱼。',action('看看约定',roofOffer,'teal'));
 if(g.roof)body+=roofRow(()=>home(back));
 if(g.home)body+=row('lamp','海景二楼',H.owned(g,'cat')?'阿葱还占着窗边的床，家里可以布置陈设。':'看看窗外的港口，布置屋子，给橘猫留个窝。',action('上二楼',()=>enterHome(false,dismiss,'up')));
 if(g.shop&&g.served)body+=row('sun','后院菜地','种葱姜、买香料、做工作台。',action('后院 R',()=>renewal(()=>home(back),'garden'),'teal'));
 if(g.shop&&g.served)body+=row('shell','布置红棚摊','试换棚沿、挂灯、招牌和桌围。',action('布置摊位 V',()=>furnish(()=>home(back)),'teal'));
 if(g.sold&&sum()&&(!g.shop&&g.coins<P.cost.shop||!g.home&&g.coins<P.cost.home))body+=actLine(action('去面摊试算',()=>quoteAtPier(g.shop?'home':'shop'),'teal'));
 if(!g.shop&&!sum()&&g.coins<48)body+=actLine(action('下海补货',()=>leaveLoft(()=>go('dive')),'teal'));
 if(!g.shop&&sum()&&g.coins<48)body+=actLine(action('去隔壁卖鱼',()=>leaveLoft(()=>go('chef')),'teal'));
 body+=actLine(action('睡到明早',()=>leaveLoft(rest),'blue'),action('明早安排',()=>morningPlan(()=>home(back))),action(back===dismiss?'进老屋安全区':'回屋里',back===dismiss?()=>enterHome():back,'teal'));
 panel('奶奶的老屋 · 修缮与布置','sun',body+sideHere('house',()=>home(back)),back)
}
function repair(id,barter=false,accepted=false){
 if(roomActive)resetRoom();
 if(!accepted&&beforeLeaving(id,()=>repair(id,barter,true),barter?roofOffer:home,barter))return;
 if(!g.firstBuild&&g.coins<P.cost.shop+P.cost.home&&!g.said.includes('2.1')){dismiss();story('2.1',()=>repair(id,barter,true));return}
 if(!P.build(g,id,barter))return;
 if(barter)P.log(g,'向食客约下十顿葱香煎鱼');
 P.log(g,id==='home'?'修好了二楼，鱼篓容量增加':'点亮了一楼招牌');dismiss();save();sfx('good');
 if(!prefs.brief){
  if(g.home&&g.shop)story(barter?['2.1-折饭','2.1-修齐']:['2.1-修齐'],()=>barter?roofCard(home):toast('接雨盆变成葱盆。按 U 上二楼剪葱。'));
  else if(g.home)story('2.1-先安家');
  else toast(sum()?'一楼招牌亮了，去红棚摊给第一位客人掌勺。':'一楼招牌亮了，先下海捕一尾鱼给第一桌。');
  return
 }
 if(barter){roofCard(home);return}
 if(id==='home'){if(g.shop)toast('楼上不漏雨了，搪瓷盆里种着小葱。鱼篓容量 +3');else story('2.1-先安家')}
 else story(g.firstBuild==='home'?'2.1-后开摊':'2.1-先开摊')
}
function morning(after){
 chats.clear();tired=false;
 const hadBox=g.reunion,hotVisit=g.soup&&!g.soupVisit;
 closingMusic=null;
 const notes=P.sleep(g),box=!hadBox&&g.reunion;
 dismiss();fade();P.log(g,'新的一天');
 const scenes=[...(!prefs.brief&&g.said.includes('2.3')&&E.pressure(g)&&g.day===g.lampsAt+1?['2.3-隔日']:[]),...(box?['3.3-送饭']:[]),...(hotVisit?[g.soup==='spicy'?'34hot':'34light']:[])];
 A.queue(g,words,scenes,prefs.brief);save();
 const show=()=>story(scenes,after);
 const other=notes.filter(s=>(!box||!s.includes('饭盒'))&&(!hotVisit||!s.startsWith('守灯人')));
 if(Object.values(g.jobs.events).some(e=>e.stage==='done'&&e.day===g.day-1))other.push('门下塞来了回信。回到码头，打开委托簿就能拆信。');
 if(other.length)say(other.map(s=>['旁白',s]),show);else show()
}
function dayVisit(id,returnTo){
  if(id.startsWith('fish/')){deepBook(returnTo,'book',Number(id.slice(5)));return}
  if(id.startsWith('scene')){walkShort(id.slice(5));return}
  const actions={
   cash:()=>ledgerBook(g.day,'cash',returnTo),goal:()=>journey(ch(),returnTo),basket:()=>book('bag',returnTo),
   letters:()=>agenda('letters',0,returnTo),guests:()=>regularBook(returnTo),
   shift:()=>daily(returnTo),roof:()=>roofCard(returnTo),supper:()=>supperList(returnTo),
   street:()=>streetBook(returnTo),garden:()=>renewal(returnTo,'garden'),celebrate:()=>renewal(returnTo,'celebrate'),
   visitors:()=>visitorBook(returnTo),box:()=>deepBook(returnTo,'box'),
   plan:()=>renewal(returnTo),prep:()=>renewal(returnTo,'prep'),deep:()=>deepBook(returnTo),
   loft:()=>loft(false,returnTo),crew:()=>crewOrderDesk(returnTo),stock:()=>provisionDesk(returnTo)
  };
  (actions[id]||returnTo)()
}
function sleepVisit(id,cancel){rest(id?()=>dayVisit(id,dismiss):null,cancel,id)}
// 首次筹备时才弹事件。看预报、免费试做、领礼物和旧断点恢复均不改当天规则。
function nightChoice(resume){
 if(g.passage||mode!=='harbor'||busy)return false;
 const ticket=TideNight.pending(g);
 if(!ticket)return false;
 const before=TideMarketCycle.forecast(g).seats;
 const make=(o,i)=>{
  const next={...g,tide:{...g.tide,reply:i}};
  const seats=TideMarketCycle.forecast(next).seats;
  const price=TideMarketCycle.signed(o.price);
  const effect=seats===before?seats+' 桌 · 已达边界':before+' → '+seats+' 桌';
  const tag=o.perfect?'三星合口 '+price+' / 份':'每份 '+price+' 枚';
  return action('<strong>'+o.name+'</strong><span>散客 '+effect+'</span><small>'+tag+'</small>',()=>{
   if(!TideNight.respond(g,ticket,i))return;
   P.log(g,ticket.title+' · '+o.name+' · 散客 '+seats+' 桌');save();sfx('stamp');dirty();resume()
  },'tn-option '+(i?'teal':'gold'))
 };
 const copy=TideNightCopy[ticket.id],name=ticket.title;
 const intro=(copy?'<p>'+esc(copy)+'</p>':'')+'<div class="tn-source">'+icon(ticket.icon)+'<span>第 '+g.day+' 天 · '+name+'</span></div>';
 panel('开摊 · 临时事件',ticket.icon,'<section class="tn-card">'+intro+'<div class="tn-options">'+ticket.choices.map(make).join('')+'</div>'+
  '<p>客流影响本晚散客排队。调价只算前 '+TideNight.range+' 份收费菜，确认后当晚不再更改。</p>'+
  actLine(action('先回去',dismiss,'blue'))+'</section>',dismiss);
 sfx('bell');return true
}
function marketPlan(back=dismiss,offset=1){
 if(mode!=='harbor'||busy||!TideMarketCycle.active(g))return;
 TideCycleUI.open(g,{back,action,panel,icon,overlay,save,sound:sfx,arrange:TideRush.plan,
  sleep:cancel=>rest(()=>marketPlan(dismiss,0),cancel),stove:()=>rushIntro(stall),
  departDay:g.day+Number(E.overnight(g)),study:(id,ret)=>schoolBook(id,'D',ret)},offset)
}
function marketNote(back,offset=0,short=false,menu=null){
 const C=TideMarketCycle;
 if(!C.active(g))return '';
 const f=C.forecast(g,g.day+offset),plan=C.intended(g,f.day);
 const response=offset?null:TideNight.effect(g);
 const incident=response?' · '+response.name+'（余 '+TideNight.remaining(g)+' 份）':'';
 const left=plan&&(offset?f.target:C.left(g,plan.dish));
 const available=left&&menu?Math.min(left,menu.filter(o=>o.dish===plan.dish).length):left;
 const quota=available<left?' 排 '+available+'/'+left:' 余 '+left;
 const detail=plan?' · '+P.food[plan.dish]+(left?quota+' 份（'+C.rates[plan.rate].name+'）':' · 主打已售完'):'';
 const count=menu&&menu.length<f.seats?'可开 '+menu.length+'/'+f.seats:' '+f.seats;
 return '<div class="tc-hook"><span>'+(offset?'明晚':'今晚')+count+' 桌 · '+(short?'':E.tags.D+' ')+P.fish[f.fish]+' ↑'+(short?'':detail+incident)+'</span>'+
  action(offset?'安排明晚':'潮汐日历',()=>marketPlan(back,offset),'teal tc-open')+'</div>'
}
function tideWeek(back=dismiss,state){
 if(mode!=='harbor'||busy)return;
 modalPlayer=TideWeekUI.open(g,{back,business:marketPlan,action,panel,icon,overlay,go:dayVisit,rest:sleepVisit,
  waters,player:p=>{modalPlayer=p},steady:prefs.steady,refresh:next=>tideWeek(back,next)},state)
}
function morningPlan(back=dismiss,state){
 if(mode!=='harbor'||busy)return;
 modalPlayer=TideMorningPlanUI.open(g,{back,business:marketPlan,action,panel,icon,overlay,go:dayVisit,rest:sleepVisit,week:tideWeek,
  steady:prefs.steady,refresh:next=>morningPlan(back,next)},state)
}
function newDay(){toast('第 '+g.day+' 天　·　海风带来了新的鱼群')}
function rest(after=null,cancel=dismiss,visit=''){
 const sleep=()=>morning(after||newDay);
 if(!beforeLeaving('rest',sleep,cancel,false,visit))sleep()
}
function go(id){dismiss();toSpot(id)}
function fishList(counts){
 return counts.map((n,i)=>n?P.fish[i]+' × '+n:'').filter(Boolean).join('、')
}
// 仅把熟客簿里已经到店的订单排进双灶。关页、返回都保留原单。
function tableRush(back,ids=null,focus=-1){
 if(mode!=='harbor'||busy)return;
 const book=TideRush.reservations(g,P,ids);
 if(!book||book.cards.length<2){back();return}
 const {cards,orders,seats,used,left,ready}=book;
 const again=()=>tableRush(back,seats);
 const sorted=()=>tableRush(back);
 const toggle=id=>{
  const row=cards.find(q=>q.id===id);
  if(!row||row.index<0&&!row.canAdd)return;
  const next=row.index<0?[...seats,id]:seats.filter(n=>n!==id);
  tableRush(back,next,id)
 };
 const shortage=TideCounter.demand(g).map((n,i)=>used[i]?Math.max(0,n-g.stock[i]):0);
 const card=(q,index)=>{
  const id=q.id,selected=q.index>=0;
  const label=selected?'第 '+(q.index+1)+' 桌 · 撤下':!q.ready?'先试菜':q.canAdd?'加到末桌':q.stocked?'这尾已留':'缺一尾';
  const msg=!q.ready?'先用普通单灶做这道菜':q.day===g.day?'今天到店':'第 '+q.day+' 天起等候';
  return action('<span class="tr-number">'+(index+1)+'</span><canvas data-guest="'+id+'" width="56" height="56" aria-hidden="true"></canvas>'+
    '<span><b>'+q.client.name+' · '+(q.client.fav==='light'?'清淡':'香辣')+'</b><small>'+msg+'</small></span>'+
    icon('dish'+q.dish)+'<span><b>'+P.food[q.dish]+'</b><small>'+P.fish[q.fish]+' · 家中 '+g.stock[q.fish]+' 尾</small></span>'+
    '<em>'+label+'</em>',()=>toggle(id),'tr-diner diner-'+id+(selected?' selected':''),!selected&&!q.canAdd)
 };
 const service=()=>runRush(orders.length,g.stock,null,seats,again);
 const queue=ready?'A / D 开火，Q / E 调味。按桌号接菜，每上一份结一次账。':'至少排两桌。撤下一桌可以把那尾鱼留给别人。';
 const warning=P.total(shortage)?'还有订单缺 '+fishList(shortage)+'。未上桌的预约照常保留。':
   P.total(used)?'本场用 '+fishList(used)+'。':'点客人，按顺序排桌。';
 const title='<div class="tr-top"><span>已排 '+orders.length+' / '+cards.length+' 桌</span><span>'+queue+'</span></div>';
 const stock='<div class="tr-supply">'+left.map((n,i)=>'<span>'+icon('fish'+i)+P.fish[i]+'　余 '+n+'</span>').join('')+'</div>';
 const body='<div class="tr-lobby">'+title+cards.map(card).join('')+stock+
  '<div class="tr-notice">'+warning+(book.later?'　明晚 '+book.later+' 份未排。':'')+'</div>'+
  actLine(action(ready?'开火 · '+orders.length+' 桌':'至少两桌',service,'gold start-seats',!ready),action('按到店顺序',sorted,'blue'),provisionLink(again,true),action('返回',back,'teal'),orders.length?action('试做',()=>rushCoach(orders,again),'blue'):'')+'</div>';
 panel('熟客双灶 · 只排到店的客人','dish0',body,back,true);
 for(const canvas of overlay.querySelectorAll('[data-guest]')){
  const id=Number(canvas.dataset.guest),who=R.patrons[id];
  if(id===3)Art.person(canvas.getContext('2d'),who.role,28,52,1,0,'idle',1.28);
  else portrait(canvas,who.name)
 }
 const dialog=overlay.querySelector('[role="dialog"]');
 dialog.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||!/^Digit[0-9]$/.test(e.code))return;
  e.stopPropagation();e.preventDefault();
  const q=cards[+e.code.slice(-1)-1];if(q&&!e.repeat)toggle(q.id)
 });
 if(focus>=0)(dialog.querySelector('.diner-'+focus+':not(:disabled)')||dialog.querySelector('.tr-diner:not(:disabled)')||dialog).focus({preventScroll:true})
}
function rushCoach(orders,back,actual=null,relaxed=prefs.relaxed,paid=actual?.trial?null:actual){
 if(mode!=='harbor'||busy||!orders.length)return;
 const practice=slow=>{
  const game=TideRush.practice(P,orders,slow);
  if(!game||busy)return;
  dismiss();layer('kitchen');clearInput();
  createTideRush({root:kitchen,game,steady:prefs.steady,sound:sfx,onPay:()=>{},
   onFinish:state=>{
    layer('game');clearInput();kitchen.replaceChildren();
    rushCoach(orders,back,state,slow,paid)
   }})
 };
 modalPlayer=TideRushCoachUI.open({panel,action,icon,overlay,orders,actual,paid,back,practice,relaxed,touchHints})
}
function supperList(back=()=>rushIntro()){
 if(mode!=='harbor'||busy||!g.shop||!g.served)return;
 const again=()=>supperList(back);
 TideRushPlanUI.open(g,{panel,icon,action,actLine,notify:toast,confirm:confirmDialog,back,coach:rushCoach,
  buy:()=>provisionDesk(again),save:()=>{dirty();save()},start:()=>runRush(g.rush.queue.length,g.stock,null,null,again,true)})
}
function rushIntro(back=stall,all=false){
 closingMusic=null;
 if(nightChoice(()=>rushIntro(back,all)))return;
 if(!g.shop||!g.served)return;
 const {held,extra}=TideCounter.pantry(g),pool=all?g.stock:extra;
 const seats=TidePatience.seats(g),r=g.rush,menu=TideRush.plan(g,P,6,pool);
 const line=o=>'<div>'+icon('dish'+o.dish)+'<span>'+o.id+'　'+P.food[o.dish]+'</span><small>'+P.fish[o.fish]+' · '+(o.fav==='light'?'清淡':'香辣')+'</small></div>';
 const scheduled=!!r.queue;
 const title=scheduled?'预排 '+r.queue.length+' 桌，点备货单开火。下方另接散客。':'先上菜的灶先接新桌。也能先排下次的菜，再出海备鱼。';
 const tours=TideVisitors.open(g)?action('游客船班',()=>visitorBook(()=>rushIntro(back,all)),'teal vo-direct'):'';
 let print='<div class="double-intro queue-line"><span>'+title+'</span>'+tours+action(scheduled?'备货单 · '+r.queue.length+' 桌':'备货排菜',()=>supperList(()=>rushIntro(back,all)),scheduled?'gold':'teal')+(menu.length?action('试做',()=>rushCoach(menu,()=>rushIntro(back,all)),'blue'):'')+'</div>';
 if(P.total(held)){
  print+=row('bag',all?'全部鱼货可用':'已留 '+P.total(held)+' 尾 · 暂不下锅','按备菜单　'+fishList(held),
   action(all?'按单留鱼':'全部可用',()=>rushIntro(back,!all),all?'teal':'blue'))
 }
 const again=()=>rushIntro(back,all);
 const rule=prefs.relaxed?'舒缓 · 不计耐心，不会糊锅':'耐心 '+TidePatience.limit(g)+' 秒，超时降一星，糊锅无口味赏。今夜最多再罚 '+TidePatience.remaining(g)+' 次。';
 const tally='累计 '+r.served+' 桌　·　完成 '+r.completed+' 场　·　连中纪录 '+r.chain+'　·　双锅齐出 '+r.pairs+' 次　·　小费 '+(r.tips+r.bonus)+' 枚';
 const rules=()=>panel('双灶 · 规则与战绩','book',
  row('dish0','两边可以同时开火',cueText('左灶 A、右灶 D 开火与起锅。左灶 Q、右灶 E 换味。','点金色键开火，指针入绿再点一次起锅。调味键出现勾才合口味。'))+
  row('dish2','做满 3 份可分工',cueText('左灶 1、右灶 2 自动做，Z、X 雇厨师。','开火前点自动做或雇厨师。')+'先开连做，再选做法，下一桌熟练菜自动接着做。厨师一次只管一灶，逐份计费。停连做会做完当前一份，读档后后续桌需重新选择。')+
  row('coin','连中与双锅','口味对、三星起锅就有连中小费。两灶在 '+(prefs.relaxed?'2.4':'1.6')+' 秒内各做好一份，双锅齐出再加 6 枚。')+
  row('moon','今晚预计 '+seats+' 桌',rule)+hint(tally)+actLine(action('返回客单',again,'teal')),again,true);
 print+=marketNote(again,0,false,menu);
 if(menu.length){
  print+='<div class="double-row">'+menu.map(line).join('')+'</div>'
 }else print+=row('net','至少备两尾鱼',sum()>=2?'余货不够双灶开张。可先交单，或选择「全部可用」。':'可先下海捕鱼，或去船坞找伙计。');
 print+='<div class="tc-fire"><span>'+cueText('A / D 开火和起锅 · Q / E 换味','点金色键开火，入绿再点起锅 · 调味到打勾')+
  (prefs.relaxed?'　舒缓':'　耐心 '+TidePatience.limit(g)+' 秒')+'</span>'+action('规则与战绩',rules,'blue')+'</div>';
 const service=(count,i)=>action('开火 · '+count+' 桌',()=>checkRush(menu.slice(0,count),pool,()=>rushIntro(back,all)),i?'blue':'gold');
 const n=menu.length;
 const regular=R.list(g).filter(o=>o.due).length>=2?action('熟客双灶',()=>tableRush(()=>rushIntro(back,all)),'teal'):'';
 print+=actLine(...TidePatience.offers(g,n).map(service),n?'':action('下海备货',()=>go('dive')),n||r.menu?action('自己排菜',()=>arrange(back,all),'blue'):'',regular,action('返回',back,'teal'));
 panel('双灶晚市 · 今日客单','dish1',print,back,true)
}
function arrange(back,all=false,dishes=[],focus=''){
 const {held,extra}=TideCounter.pantry(g),pool=all?g.stock:extra;
 const draft=TideRush.compose(g,P,dishes,pool),savedMenu=g.rush.menu;
 if(!draft?.ready)return rushIntro(back,all);
 const again=()=>arrange(back,all,dishes),leave=()=>rushIntro(back,all);
 const {orders,left,price}=draft,n=orders.length;
 const recipe=P.recipes(g),reserve=P.total(held);
 function shortage(plan){
  if(!plan)return '缺少食谱';
  return [fishList(plan.missing),plan.other?'任意鱼 × '+plan.other:''].filter(Boolean).join('、')
 }
 const fish=left.map((count,i)=>'<span>'+icon('fish'+i)+P.fish[i]+' × '+count+'</span>').join('');
 const tickets=Array.from({length:6},(_,i)=>{
  const q=orders[i];
  if(!q)return '<div class="set-blank">'+(i+1)+'　候桌</div>';
  const who=q.fav==='light'?'清淡':'香辣';
  const drop=()=>arrange(back,all,dishes.filter((_,k)=>k!==i),'set-dish-'+q.dish);
  return action('<span>'+q.id+'　'+P.food[q.dish]+'</span><small>'+P.fish[q.fish]+' · '+who+'</small><strong>×</strong>',drop,'set-ticket '+q.fav)
 }).join('');
 const options=P.food.map((dish,i)=>{
  const locked=!recipe[i]||i===5&&!g.soup;
  const plan=n===6||locked?null:TideRush.compose(g,P,[...dishes,i],pool);
  const label=locked?['先学菜','先开张','沉船宝箱','拜访海王','学姜汁鱼饭','先用单灶'][i]:n===6?'已排满':!plan?.ready?'缺'+(i>0&&i<4?P.fish[i]:'鱼'):P.menuPrice(g,i)+' 枚起　＋';
  const select=()=>arrange(back,all,[...dishes,i],'set-dish-'+i);
  return action(icon('dish'+i)+'<span>'+dish+'<small>'+label+'</small></span>',select,'set-dish set-dish-'+i,!plan?.ready)
 }).join('');
 const last=savedMenu&&TideRush.compose(g,P,savedMenu,pool);
 const warning=TideCounter.spent(g,orders),risk=P.total(warning);
 const info=risk?'会用到预留鱼　'+fishList(warning):savedMenu&&!last?.ready?'照上次还缺 '+shortage(last):'点菜名加一桌，点上方的单子撤下。上桌才扣鱼。';
 const start=()=>checkRush(orders,pool,again,dishes);
 panel('双灶晚市 · 自己排菜','dish0',
  '<div class="set-heading"><b>已排 '+n+' / 6 桌　·　菜价 '+price+' 枚起</b><span>'+(reserve&&!all?'另留 '+reserve+' 尾　·　':'')+'可用 '+P.total(left)+' 尾</span></div>'+
  '<div class="set-grid">'+tickets+'</div><div class="set-fish">'+fish+'</div>'+
  '<div class="set-grid">'+options+'</div><div class="set-note'+(risk?' risk':'')+'">'+info+'</div>'+
  actLine(action(n<2?'至少两桌':'开火 · '+n+' 桌',start,'gold',n<2),
   savedMenu?action('照上次',()=>arrange(back,all,savedMenu.slice(),'gold'),'teal',!last?.ready):'',
   action('清空',()=>arrange(back,all),'blue',!n),action('返回',leave,'blue'),n?action('试做',()=>rushCoach(orders,again),'blue'):''),leave,true);
 overlay.querySelectorAll('.set-ticket').forEach((button,i)=>{
  const o=orders[i];
  button.setAttribute('aria-label','撤下第 '+o.id+' 桌　'+P.food[o.dish]+'　'+P.fish[o.fish]+' · '+(o.fav==='light'?'清淡':'香辣'))
 });
 if(focus){
  const active=overlay.querySelector('.'+focus+':not(:disabled)')||overlay.querySelector('.set-dish:not(:disabled)')||overlay.querySelector('.set-ticket');
  active?.focus({preventScroll:true})
 }
}
function checkRush(orders,pool,back,dishes=null){
 const request=TideCounter.spent(g,orders);
 const start=()=>runRush(orders.length,pool,dishes);
 if(P.total(request))confirmDialog('双灶将使用预留鱼','本场上齐需用到预留的'+fishList(request)+'。备菜单仍保留，之后可以再捕鱼补回。','照常开火',start,back);
 else start()
}
function runRush(count,pool,dishes=null,seats=null,returnToSeats=null,scheduled=false,tour=null){
 if(nightChoice(()=>runRush(count,pool,dishes,seats,returnToSeats,scheduled,tour)))return;
 const game=TideRush.create(g,P,{count,relaxed:prefs.relaxed,pool,dishes,seats,scheduled,tour});
 if(!game||busy)return;
 const begin=TideRushResume.start(g,game.state,pool===g.stock);
 A.clearQueue(g);
 g.passage={...TidePassage.at('doubleStove',{brief:prefs.brief}),spot:{zone:portZone,x:g.x,floor:''},
  shift:TideRushResume.capture(begin,game.state)};
 save();openRush(game,g.passage,returnToSeats,false)
}
function resumeRush(mark){
 const {game}=TideRushResume.resume(mark.shift,g,P);
 const back=game.state.regular?()=>tableRush(()=>regularBook()):game.state.scheduled?()=>supperList():dismiss;
 openRush(game,mark,back,true)
}
function openRush(game,mark,returnToSeats,restored){
 const {regular:seats,scheduled}=game.state;
 const tour=game.state.tour?mark.shift.menu:null;
 const checkpoint=()=>{
  if(g.passage!==mark)return;
  mark.shift=TideRushResume.capture(mark.shift,game.state);save()
 };
 dismiss();layer('kitchen');clearInput();
 serviceMusic=game.state;
 createTideRush({root:kitchen,game,steady:prefs.steady,sound:sfx,restored,checkpoint,
  onPay:bill=>{
   P.log(g,(tour?'游客船 · '+bill.order.client+' · ':seats?'熟客双灶 · '+bill.order.client+' · ':scheduled?'备货单 · ':'双灶 · ')+P.food[bill.order.dish]+' '+('★'.repeat(TideRush.rating(bill)))+'　+'+(TideChef.net(bill)+bill.tip)+' 枚'+(bill.assist?' · '+TideChef.caption(bill.assist):''));checkpoint()
  },
  onFinish:state=>{
   g.passage=null;if(!state.receipts.length)save();else dinnerEnd();
   layer('game');clearInput();kitchen.replaceChildren();dirty();
   if(state.tour){
    if(state.receipts.length){P.log(g,'游客船 · 完成 '+state.receipts.length+' 桌　收款 '+TideChef.shiftNet(state)+' 枚');save();sfx('bell')}
    visitorBook(returnToSeats||dismiss,tour.wave,state.receipts.length?state:null);return
   }
   if(!state.receipts.length){if((state.regular||scheduled)&&returnToSeats)returnToSeats();else stall();return}
   if(state.regular){closeRegularRush(state);return}
   const lines=state.receipts.map(m=>'<div>'+icon('dish'+m.order.dish)+'<span>'+m.order.id+'　'+P.food[m.order.dish]+'</span><small>'+
      '★'.repeat(TideRush.rating(m))+(m.matched?' ✓':' ×')+'　+'+(TideChef.net(m)+m.tip)+'</small></div>').join('');
   const linked=state.receipts.filter(m=>m.good).length;
   const slip=TideMealReceipt.shift(state);
   const receipt=()=>'<div class="double-row">'+lines+'</div>'+
    row('coin','净收 '+TideChef.shiftNet(state)+' 枚　·　小费 '+state.tips+(state.fees?'　工钱 −'+state.fees:''),'完美上菜 '+linked+' 份　·　双锅齐出 '+state.pairs+' 次　·　最高连中 '+state.best+' 桌',receiptButton(slip,show))+
    stockReceipt(...state.receipts)+(scheduled?hint(state.ended?(state.orders.length===1?'最后一份已上桌，预留已取消。':'备货单已做完。下次点「照上次」重排菜序。'):'备货单保留 '+g.rush.queue.length+' 桌，下一场可接着做。'):state.custom&&state.ended?hint('已记下菜序。点「照上次」可重排，口味按当晚客人来。'):'')+hint('上桌 '+state.receipts.length+' / '+state.orders.length+' 份　·　家中还剩 '+sum()+' 尾鱼。'+(state.ended?'':'提前收摊，没上桌的鱼已留好。')+TideChef.shiftNote(state));
   P.log(g,'双灶收摊 · 完成 '+state.receipts.length+' 桌　净收 '+TideChef.shiftNet(state)+' 枚');save();sfx('bell');
   const show=()=>panel(state.ended?'双灶晚市 · 全部上齐':'双灶晚市 · 提前收摊','dish0',receipt()+
    actLine(scheduled&&g.rush.queue?action('继续备货单',returnToSeats):sum()>=2?action('再开一场',()=>rushIntro()):action('下海补货',()=>go('dive')),action('普通掌勺',stall,'teal'),action('回到码头',dismiss,'blue'),action('火候复盘',()=>rushCoach(state.orders,show,state),'blue')),dismiss,true);
   show()
  }
 })
}
function closeRegularRush(state){
 const line=m=>'<article>'+icon('dish'+m.order.dish)+'<span>'+m.order.client+'</span><span>'+P.food[m.order.dish]+'</span>'+
  '<span>'+('★'.repeat(TideRush.rating(m)))+(m.matched?' ✓':' ×')+'</span><span>+'+(TideChef.net(m)+m.tip)+' 枚</span><small>'+(m.booked?'明晚 · '+P.food[m.booked.dish]:'已结清')+'</small></article>';
 const n=state.receipts.length,again=R.list(g).filter(q=>q.due).length;
 const title=state.ended?'熟客双灶 · 全部上齐':'熟客双灶 · 提前收摊';
 const total=TideChef.shiftNet(state),base=state.earned-state.tips-state.loyal;
 const slip=TideMealReceipt.shift(state);
 const report=()=>'<div class="tr-report">'+state.receipts.map(line).join('')+'</div>'+
  row('coin','实收 '+total+' 枚　·　上桌 '+n+' / '+state.orders.length+' 份','菜钱 '+base+'　·　熟客赏钱 '+state.loyal+'　·　双灶小费 '+state.tips+(state.fees?'　·　工钱 −'+state.fees:''),receiptButton(slip,show))+
  stockReceipt(...state.receipts)+hint('连中 '+state.best+' 桌，双锅齐出 '+state.pairs+' 次。'+(again?'还有 '+again+' 位熟客等候，订单留在熟客簿。':'今天到店的熟客已全部结清。')+TideChef.shiftNote(state));
 P.log(g,'熟客双灶 · 上菜 '+n+' 份　实收 '+total+' 枚');save();sfx('bell');
 const show=()=>panel(title,'dish0',report()+actLine(again>=2?action('继续排桌',()=>tableRush(()=>regularBook()),'gold'):'',
  action('看熟客簿',()=>regularBook(),again>=2?'teal':'gold'),action('回到码头',dismiss,'blue'),action('火候复盘',()=>rushCoach(state.orders,show,state),'blue')),dismiss,true);
 show()
}
// 点菜后可指定留一尾，也可以什么都不留。只有实际上菜才记支出。
function plannedDishes(back){
 const all=TideProvision.saved(g);
 if(!all.length)return back();
 const again=()=>plannedDishes(back);
 let body=all.map(({id,title,plate,dish,fish,missing})=>row('dish'+dish,esc(title)+' · '+plate,
  P.fish[fish]+' × 1　'+(missing?'连同其他单还差 '+missing+' 尾':'家中够用'),action('改留鱼',()=>reserveFish(id,again),'teal'))).join('');
 body+=hint('备菜单把这些菜与熟客单、交鱼委托、双灶备货单一起计算。出菜后自动划掉。')+actLine(action('返回备菜单',back,'blue'));
 panel('做菜留鱼','bag',body,back,true)
}
function reserveFish(id,back,selected=-1,focus=false){
 const v=TideProvision.arrange(g,id,selected,E.overnight(g));
 if(mode!=='harbor'||!v)return back();
 const again=()=>reserveFish(id,back,v.fish);
 function change(fish){
  if(!TideCounter.reserve(g,P,id,fish))return again();
  dirty();save();sfx('stamp');
  if(fish===null)return back();
  reserveFish(id,back,fish)
 }
 const note=v.saved>=0?'登记 '+P.fish[v.saved]+' × 1':'还没留鱼';
 const head='<div class="prep-heading">'+icon('dish'+v.dish)+'<b>'+v.plate+'</b><span>'+v.client+'　·　'+esc(v.title)+'</span><em>'+note+'</em></div>';
 const choices=v.options.map(o=>{
  const selected=o.fish===v.fish;
  const tip=!o.allowed?'不可替换':o.saved?'已登记':o.available?'可用 '+o.available+' 尾':o.short?'还差 '+o.short+' XP':'需补货';
  return action('<span>'+key(o.fish+1)+'<b>'+P.fish[o.fish]+'</b></span>'+icon('fish'+o.fish)+
   '<small>有 '+o.home+'　另需 '+o.other+'</small><em>'+tip+'</em>',()=>reserveFish(id,back,o.fish,true),
   'prep-pick '+(selected?'gold':o.saved?'teal':'blue'),!o.allowed)
 }).join('');
 const z=v.next;
 const todo=z.left?'要捕 '+z.left+' 尾':z.missing?'等卸货':'备齐了';
 const line='<div class="prep-count"><b>'+P.fish[v.fish]+'共需 '+z.need+' 尾</b><span>家中 '+z.home+'　待送 '+(z.before+z.arrival)+'</span>'+
  '<em class="'+(z.left?'need':'')+'">'+todo+'</em><span>全部鱼种还需捕 '+v.plan.left+' 尾</span></div>';
 const tip=(v.fixed?'这道菜指定原料。':'按 1 至 4 换鱼。')+(v.change?'确认后写入备菜单。':'已在备菜单中。')+
  (z.left&&z.xp?'还差 '+z.xp+' XP，备菜单里能看升级路线。':cueText('出海按 G 看进度。','下潜后在潜点图看备菜。'))+'登记不扣鱼，上菜后自动划掉。';
 const controls=actLine(...(v.change?[action(v.saved>=0?'改留'+P.fish[v.fish]:'留一尾'+P.fish[v.fish],()=>change(v.fish))]:[]),
  ...(v.saved>=0?[action('查看备菜单',()=>provisionDesk(again),'teal'),action('取消留鱼',()=>change(null),'blue')]:[]),
  action('返回',back,'blue'));
 panel('做菜留鱼','bag','<div id="prep-list">'+head+'<div class="prep-options">'+choices+'</div>'+line+
   '<div class="prep-desc">'+tip+'</div>'+controls+'</div>',back,true);
 const fish=overlay.querySelectorAll('.prep-pick');
 fish.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===v.fish)));
 if(focus)fish[v.fish]?.focus({preventScroll:true})
}

function provisionLink(back,short=false){
 if(mode!=='harbor'||!TideCounter.demand(g).some(Boolean))return '';
 const plan=TideCounter.pierPlan(g,P,E.overnight(g));
 const state=!plan.missing?'齐了':!plan.left?'等卸货':'缺 '+plan.left+' 尾';
 return action('备菜单'+(short?'':' · '+state),()=>provisionDesk(back),'teal')
}
function nextDelivery(again){
 const plan=TideCounter.pierPlan(g,P,E.overnight(g));
 if(!plan.later||!plan.before&&!plan.arrival)return again();
 const sleep=()=>morning(again);
 const detail=(plan.before?'在途的鱼会在过夜前入库。':'')+(plan.arrival?'阿涛明早出发，返港或等到黄昏时再收货。':'');
 confirmDialog('等明早收鱼','睡到第 '+plan.day+' 天。'+detail,'睡到明早',()=>{
  if(!beforeLeaving('rest',sleep,again,false,'stock'))sleep()
 },again)
}
function waitForDelivery(again){
 const load=g.period==='day'&&P.crewManifest(g);
 if(!load)return again();
 confirmDialog('等阿涛卸货','今天直接到黄昏。阿涛送来'+TideShallow.label(load)+'，店里再开火。','等到黄昏',()=>{
  if(P.evening(g)){save();dirty();fade();sfx('stamp')}
  again()
 },again)
}
function fishOrdersPanel(fish,back=dismiss,part=0){
 if(mode!=='harbor'||busy)return;
 const q=TideProvision.fishOrders(g,fish,E.overnight(g));
 if(!q)return back();
 const pages=Math.max(1,Math.ceil(q.orders.length/4)),n=Math.min(part,pages-1);
 const again=()=>fishOrdersPanel(fish,back,n);
 const need=TideCounter.demand(g);
 const tabs=P.fish.map((name,i)=>action(icon('fish'+i)+'<span>'+name+'<small>现有 '+g.stock[i]+'　需 '+need[i]+'</small></span>',()=>fishOrdersPanel(i,back),i===fish?'fo-tab picked':'fo-tab')).join('');
 const header='<div class="fo-top"><div>'+tabs+'</div><b>现有 '+q.home+' 尾　·　已订 '+q.need+' 尾　·　'+(q.missing?'尚缺 '+q.missing+' 尾':q.extra?'可自由用 '+q.extra+' 尾':q.need?'刚好够用':'无需补货')+'</b><span>'+
   (q.boat?'阿涛 · '+q.boat.label+(q.left?'，再捕 '+q.left+' 尾':'，等卸货即可'):q.waiting?'明晚到店 '+q.waiting+' 份':'点鱼名可换鱼种')+'</span></div>';
 function buttons(o){
  if(o.kind==='rush')return action('看备货单',()=>supperList(again),'teal');
  if(o.kind==='cargo')return action(o.ready?'交鱼领酬':'看委托',()=>inspectJob(o.id,again,true),o.ready?'gold':'teal');
  if(o.kind==='regular'){
   if(!o.ready)return action(o.due?'查熟客单':'明晚再来',()=>regularBook(again),'teal');
   return action('为'+o.client+'下厨',()=>{
    const r=R.get(g,o.id);
    if(!r?.due||!r.stocked||r.fish!==fish){again();return}
    orderDish(r.dish,false,'',false,{...r,fromFish:true},again)
   })
  }
  const change=q.missing&&!o.fixed;
  const go=o.id==='A'?()=>cookHeadline(again,fish):()=>inspectJob(o.id,again,true);
  return (change?action(o.spare>=0?'可换'+P.fish[o.spare]:'改留鱼',()=>reserveFish(o.id,again,o.spare),'blue'):'')+
   action(o.id==='A'?'看头盘':'看委托',go,'teal')
 }
 const orders=q.orders.slice(n*4,n*4+4).map(o=>row(o.icon,esc(o.title)+'　<em>× '+o.n+'</em>',esc(o.detail),buttons(o))).join('');
 const none=row('book','没有为'+P.fish[fish]+'留单','散客和还没指定用料的菜不占鱼。');
 const page=pages>1?action('下一页 '+(n+1)+' / '+pages,()=>fishOrdersPanel(fish,back,(n+1)%pages),'blue'):'';
 const take=q.left?action(q.xp?'看升级路线':(q.later?'明早补':'去补')+P.fish[fish],()=>findOrder({fish},again)):
  q.missing&&q.later?action('睡到明早',()=>nextDelivery(again)):q.missing&&q.arrival?action('等到黄昏卸货',()=>waitForDelivery(again)):'';
 const info=q.conflict?'几张单子用同一种鱼。可自行决定先做哪一份，余单会保留。':q.need?'下厨、交鱼只用现货。未上桌的菜会留在订单里。':'可以从客单、双灶或委托里安排用料。';
 panel('分鱼明细 · '+P.fish[fish],'bag','<div id="fish-orders">'+header+(orders||none)+hint(info)+
   actLine(page,take,action('查鱼群',()=>schoolBook(fish,'D',again),'teal'),action('返回',back,'blue'))+'</div>',back,true);
 overlay.querySelectorAll('.fo-tab').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===fish)))
}
function fishWarning(fish,title,description,label,ok,back){
 panel(title,'bag','<p>'+esc(description)+'</p>'+actLine(action('返回',back,'blue'),action('查看分鱼',()=>fishOrdersPanel(fish,back),'teal'),action(label,ok)),back)
}
function provisionDesk(back=dismiss){
 if(mode!=='harbor')return;
 const p=TideCounter.pierPlan(g,P,E.overnight(g));
 if(!p.need){back();return}
 const again=()=>provisionDesk(back);
 const saved=TideProvision.saved(g);
 const columns=['点鱼名查单','到期','明晚',saved.length||g.rush.queue?'委托及菜':'委托','家中','待送','还要捕','去旧街'];
 const train=p.items.some(q=>q.left&&q.xp);
 const rows=p.items.map(q=>{
  const label=!q.need?'没订单':!q.missing?'已备齐':!q.left?'等卸货':q.xp?'差 '+q.xp+' XP ›':p.later?'明早去补':'去补鱼';
  const useful=q.left,selected=p.first?.id===q.id;
  const values=[q.due,q.soon,q.jobs,q.home,q.arrival+q.before,q.left].map(n=>'<td>'+(n||'—')+'</td>').join('');
  return '<tr class="'+(selected?'lead':q.left?'need':'')+'"><th scope="row">'+key(q.id+1)+action(icon('fish'+q.id)+P.fish[q.id]+' ›',()=>fishOrdersPanel(q.id,again),'fo-open')+'</th>'+values+
   '<td>'+action(label,()=>findOrder({fish:q.id},again),'go '+(selected?'gold':'teal'),!useful)+'</td></tr>'
 }).join('');
 const scheduled=p.before+p.arrival;
 const arrival=scheduled?('阿涛'+(p.before?'睡前交 '+p.before+' 尾':'')+(p.before&&p.arrival?'，':'')+(p.arrival?(p.later?'明天':'本趟')+'靠岸送 '+p.arrival+' 尾':'')+'。'):'阿涛没有待送的鱼。';
 const today=p.missing?'手头缺 '+p.missing+' 尾':'家里已经备齐';
 const note=p.left?(p.first?(p.left>p.capacity?'一篓只能装 '+p.capacity+' 尾，剩下的下趟再补。':cueText('出招后按 F 继续追下一尾，水下按 G 能查进度。','出招后点航向追下一尾，在潜点图看备菜。')):'先积累捕鱼经验，再找深水的鱼。'):
  p.missing?'待送鱼货够用，等卸货后再开灶。':'还可以到摊位安排其他菜。';
 const advice=p.first?'建议先补'+P.fish[p.first.id]+'。':'';
 const cargo=g.crew?arrival:'「待送」只算伙计会送回家的鱼。';
 const trip=p.left?'第 '+p.day+' 天出海　·　预计还要捕 '+p.left+' 尾':p.missing?'等伙计送到即可':'无需再出海补货';
 const head='<div class="at-pier"><b>共要 '+p.need+' 尾　·　'+today+'</b><span>'+trip+'</span></div>';
 const table='<table id="pier-orders"><thead><tr>'+columns.map(n=>'<th scope="col">'+n+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table>';
 const wait=g.period==='day'&&p.arrival&&p.missing&&!p.left?action('等到黄昏卸货',()=>waitForDelivery(again),'gold'):p.later&&p.missing&&!p.left?action('睡到明早',()=>nextDelivery(again),'gold'):'';
 const controls=train?'点「差 XP」看升级路线。':p.first?cueText('数字 1 至 4 选鱼。','点右侧选鱼。')+(p.later?'出海会先过夜。':'现在就能出海。'):p.missing?'实际送到时，鱼才会放进家里。':'可以去熟客簿做菜或在委托簿交鱼。';
 panel('码头备菜单','bag',head+table+
  '<div class="reserve-tip">'+cargo+advice+note+'</div>'+
  '<div class="reserve-rail"><span>'+controls+'</span>'+
  wait+(g.rush.queue?action('备货单 '+g.rush.queue.length,()=>supperList(again),'teal queue-back'):'')+(saved.length?action('留鱼 '+saved.length,()=>plannedDishes(again),'teal prep-open'):'')+(g.crew?action('阿涛配鱼',()=>crewOrderDesk(again),'teal'):'')+action('查鱼群',()=>schoolBook(p.first?.id||0,'D',again),'teal')+action('返回',back,'blue')+'</div>',back,true)
}

function findOrder(order,back){
 const plan=TideCounter.pierPlan(g,P,E.overnight(g));
 if(TideCounter.dispatchNote(plan,order.fish)?.covered){provisionDesk(back);return}
 const food=plan.items[order.fish];
 if(food?.left&&food.xp){gearPlan(food.id,back,'D','',food.id);return}
 const find=()=>{dismiss();submerge('D',{supply:order.fish})};
 if(!E.overnight(g))find();
 else confirmDialog('出海备菜','现在再下海会先休息到明早。客人会等你，没做完的预约还在。','明早找'+P.fish[order.fish],find,back)
}
function bookingLabel(order){
 return P.food[order.dish]+' · '+P.fish[order.fish]+' · '+(order.client.fav==='light'?'清淡':'香辣')
}
function regularTag(back){
 if(!g.served)return '';
 const list=R.list(g),arrived=list.filter(o=>o.due).length,soon=list.length-arrived;
 const label=arrived?arrived+' 位已到':soon?'明晚 '+soon+' 单':'记下食客口味';
 return '<div class="reg-line"><div>'+icon('book')+' 熟客簿　'+label+'</div><span>'+(list.length?bookingLabel(list[0]):'普通单灶出菜后记一笔')+'</span>'+action(cueText('看熟客单 G','看熟客单'),()=>regularBook(back),'teal')+'</div>'
}
function regularBook(back=dismiss){
 if(mode!=='harbor'||!g.shop||!g.served)return;
 const ready=R.list(g),plan=TideCounter.pierPlan(g,P,E.overnight(g)),cards=g.regulars,all=cards.reduce((n,c)=>n+c.visits,0);
 const guests=cards.map((card,id)=>({...card,id})).filter(c=>c.visits).sort((a,b)=>(a.order?.day??Infinity)-(b.order?.day??Infinity)||a.id-b.id);
 const again=()=>regularBook(back);
 const rows=guests.map(c=>{
  const id=c.id,p=R.patrons[id],q=R.get(g,id);
  const available=q?.due&&q.stocked,flavour=p.fav==='light'?'清淡':'香辣';
  const label=!q?'上次点了 '+P.food[c.lastDish]:(q.due?(q.stocked?'今日可上菜':'缺鱼待补'):'明晚再来')+'　'+P.food[q.dish];
  const stock=q&&plan.items[q.fish],boat=q&&TideCounter.dispatchNote(plan,q.fish);
  const need=!q?'第 '+c.lastDay+' 天 · 已来 '+c.visits+' 次':boat?
   P.fish[q.fish]+'　家中 '+stock.home+'/'+stock.need+'　'+boat.label:
   P.fish[q.fish]+(stock.need>1?' · 合需 '+stock.need+' 尾　家中 ':' × 1　·　家中 ')+stock.home+' 尾';
  const serve=()=>orderDish(q.dish,false,'',false,q,again);
  const find=()=>findOrder(q,again);
  let orderAction;
  if(!q)orderAction='<span class="reg-check">合口味 '+c.liked+' 次</span>';
  else if(available)orderAction=action('为'+p.name+'下厨',serve);
  else if(boat?.covered)orderAction=action('看阿涛送货',()=>provisionDesk(again),'teal');
  else if(!q.stocked)orderAction=action(boat?'还需捕 '+boat.short+' 尾':'找'+P.fish[q.fish],find,'teal');
  else if(stock.left)orderAction=action('共缺 '+stock.left+' 尾',()=>provisionDesk(again),'blue');
  else orderAction='<span class="reg-check">✓ 已有鱼</span>';
  return '<article><canvas class="reg-face" data-person="'+id+'" width="56" height="56"></canvas><div><b>'+p.name+' · '+flavour+'</b><small>回头 '+c.repeats+' 次　赏钱 '+(c.tips+c.bonus)+' 枚</small></div>'+
   '<div>'+icon('dish'+(q?q.dish:c.lastDish))+'</div><div><b>'+label+'</b><small>'+need+'</small></div>'+orderAction+'</article>'
 }).join('');
 const summary='<div class="reg-head"><b>第 '+g.day+' 天　·　'+ready.filter(o=>o.due).length+' 单已到期</b><span>出菜 '+all+' 份　回头 '+cards.reduce((n,c)=>n+c.repeats,0)+' 次　赏钱 '+cards.reduce((n,c)=>n+c.tips+c.bonus,0)+' 枚</span></div>';
 panel('红棚摊 · 熟客簿','book',summary+
  (rows?'<div class="reg-rows">'+rows+'</div>':row('dish0','还没有新记录','在红棚小摊点「掌勺」，第一份上桌就会记下口味。'))+
  hint((TideRevival.eventOn(g)?'今夜挂灯，熟客基础小费翻倍。':'按单下厨，口味合意另得 4 到 14 枚。')+'火候达到两星会约下一顿。<br>到店两位可开熟客双灶。余单留着，晚几天也能做。'+cueText('水下 G 看备菜，F 追下一尾。','下海点「潜点图」看备菜，点航向追下一尾。'))+
  actLine(action('去红棚摊',stall,'teal'),action('返回',back,'blue'),provisionLink(again),ready.filter(q=>q.due).length>=2?action('熟客双灶 T',()=>tableRush(again),'gold open-seats'):''),back,true);
 for(const canvas of overlay.querySelectorAll('[data-person]')){
  const index=Number(canvas.dataset.person);
  if(index===3)Art.person(canvas.getContext('2d'),R.patrons[index].role,28,52,1,0,'idle',1.28);
  else portrait(canvas,R.patrons[index].name)
 }
}

function furnish(back=dismiss,selection=g.fittings.arranged,light=g.period){
 if(mode!=='harbor'||!g.shop||!g.served)return;
 const F=TideFittings,origin=g.fittings.arranged;
 let set=selection.slice(),quote;
 const labels={day:'白天',dusk:'黄昏',night:'夜市'};
 const preview='<div class="stall-preview"><div class="shop-sky"></div><canvas width="640" height="360" aria-label="红棚摊布置效果"></canvas></div>';
 const sample=F.themes.map((name,n)=>action(name,()=>{set.fill(n);paint()},'blue')).join('');
 const time=Object.entries(labels).map(([period,text])=>action(text,()=>{light=period;paint()},'blue')).join('');
 const shelves=F.racks.map(([kind,names,costs],r)=>'<div class="style-rack"><strong>'+kind+'</strong>'+
  names.map((label,n)=>action('<span>'+label+'</span><small>'+(n===0?'原样':F.has(g,r,n)?'已买':costs[n]+' 枚')+'</small>',()=>{
   set[r]=n;paint()
  },'blue')).join('')+'</div>').join('');
 const tab=()=>furnish(back,set,light);
 function liveApply(due){
  const paid=F.apply(g,set,due);
  if(!paid){tab();toast('搭配或余额已变化，请再看一眼报价。');return}
  if(due)P.log(g,'布置摊位 · '+paid.buys.map(o=>o.name).join('、')+' · '+due+' 枚');
  save();dirty();sfx(due?'coin':'good');dismiss();
  toast(due?'摊位焕新 · 花了 '+due+' 枚，买过的款式可免费换回':'已重新布置 · 没有花钱',2600)
 }
 function agree(){
  const q=F.quote(g,set);
  if(!q?.changed.length||!q.afford)return;
  if(!q.cost)return liveApply(0);
  const bill=q.buys.map(({price,name,r})=>'<div class="style-line"><span>'+F.racks[r][0]+' · '+name+'</span><span>'+price+' 枚</span></div>').join('');
  panel('核对布置费用','coin',bill+'<p class="em">本次支付 '+q.cost+' 枚，余下 '+q.left+' 枚。</p>'+
    hint('买过的样式一直保留。随时可以免费换回，不影响开摊和客人口味。')+
    actLine(action('返回试搭',tab,'teal'),action('确认支付 '+q.cost+' 枚',()=>liveApply(q.cost),'gold')),tab)
 }
 const html='<div class="style-layout"><section>'+preview+'<div class="style-tabs lit-hours">'+time+'</div></section>'+
  '<aside><div class="style-tabs presets">'+sample+'</div>'+shelves+'</aside></div>'+
  '<div class="style-foot"><span id="style-total" aria-live="polite"></span>'+action('还原试搭',()=>{set=origin.slice();paint()},'blue')+
  action('取消',back,'teal')+action('应用',agree,'gold')+'</div>';
 panel('布置红棚摊 · 试搭','shell',html,back,true);
 const box=overlay.querySelector('.stall-preview'),el=box.querySelector('canvas'),sky=box.querySelector('.shop-sky');
 const mini=TideArt.ctx(el.getContext('2d'));el.getContext('2d').imageSmoothingEnabled=false;
 const tabs=[...overlay.querySelectorAll('.lit-hours button')],styles=[...overlay.querySelectorAll('.presets button')];
 const rows=[...overlay.querySelectorAll('.style-rack')].map(s=>[...s.querySelectorAll('button')]);
 const confirm=overlay.querySelector('.style-foot .gold'),summary=by('style-total');
 const mark=(button,test)=>{button.setAttribute('aria-pressed',String(test));button.classList.toggle('selected',test)};
 let last=0;
 function still(){
  mini.port({...g,period:light,fittings:{...g.fittings,arranged:set}},prefs.steady?0:gameTime,false,1,null,false,true)
 }
 function paint(){
  sky.className='shop-sky '+light;
  rows.forEach((row,r)=>row.forEach((btn,n)=>mark(btn,n===set[r])));
  tabs.forEach((b,i)=>mark(b,Object.keys(labels)[i]===light));
  styles.forEach((b,i)=>mark(b,set.every(n=>n===i)));
  quote=F.quote(g,set);
  const {cost,left,changed,buys}=quote;
  summary.textContent=!changed.length?'当前搭配　·　预览不花钱':!cost?'已拥有　·　免费换装':left<0?'试搭共 '+cost+' 枚，还差 '+(-left)+' 枚':'新添 '+buys.length+' 件　·　花 '+cost+' 枚，余 '+left+' 枚';
  confirm.disabled=!changed.length||!quote.afford;
  confirm.textContent=cost?'核对费用':'应用搭配';
  still()
 }
 function draw(now){
  if(!box.isConnected)return;
  if(now-last>52){last=now;still()}
  requestAnimationFrame(draw)
 }
 paint();if(!prefs.steady)requestAnimationFrame(draw)
}

function stallTakings(days,back){
 const today=days.at(-1);
 const open=d=>()=>ledgerBook(d.day,'food',back);
 const header=action('<span>今日菜钱　'+today.count+' 份</span><b>'+today.total+' 枚 ›</b>',open(today),'ss-today');
 const high=Math.max(1,...days.map(q=>q.total));
 const bars=days.map((d,i)=>{
  const lab=d===today?'今天':d.day<100?d.day+'日':(days.length-1-i)+'天前';
  return action('<span><i style="height:'+Math.round(100*d.total/high)+'%"></i></span><small>'+lab+'</small>',open(d),'ss-day'+(d===today?' now':''))
 }).join('');
 const extra=days.length>1?bars:'<div class="ss-first">'+icon('dish0')+'<span>划三刀，等指针进绿区<br>调味时看客人的话</span></div>';
 return '<div class="ss-space"><div class="ss-slip">'+header+'<div class="ss-graph">'+extra+'</div><div class="ss-label">家常和招牌菜　·　小费另计</div></div></div>'
}
function buzz(back,fish,tab=0){
 const openStall=()=>stall(fish);
 const dusk=()=>{
  if(g.period!=='day'||!g.shop||!g.served)return;
  const delivered=P.evening(g);dirty();save();openStall();
  if(delivered)toast('伙计已卸货，鱼篓已更新。')
 };
 TideBuzz.open(g,{action,actLine,panel,icon,back,fish,plan:()=>renewal(back),confirm:confirmDialog,
  dusk,stall:openStall,dive:()=>go('dive'),nap:again=>rest(null,again),garden:again=>renewal(again,'garden'),
  save:msg=>{P.log(g,msg);dirty();save();sfx('coin')},
  recipe:(special,row,again)=>special?renewal(again,'signature',row.i):recipePage(row.i,again,row.fish,false,true)},tab)
}
function stall(preferred=-1,focus=-1){
 closingMusic=null;
 if(nightChoice(()=>stall(preferred,focus)))return;
 const {dishes,wanted,current,held,guest,soup}=TideCookbook.board(g,preferred);
 const again=()=>stall(wanted);
 const shelf=(i,fish=wanted)=>recipePage(i,again,fish,false,true);
 const pantry='<div class="stockline pantry">'+g.stock.map((n,i)=>action(icon('fish'+i)+P.fish[i]+' × '+n,
  ()=>stall(i===wanted?-1:i,i),'stockpick '+(current===i?'active ':'')+(held[i]?'held':''),!n)).join('')+
  (g.served?action(cueText('双灶晚市 T','双灶晚市'),()=>rushIntro(again),'teal ss-rush')+
   action(cueText('传菜赛 Y','传菜赛'),()=>pastime('relay',again),'blue ss-relay'):'')+'</div>';
 const customer='<div class="ss-guest"><canvas width="56" height="56" aria-hidden="true"></canvas><b>散客 · '+guest.name+'要'+
  (guest.fav==='light'?'清淡':'香辣')+'</b><span>'+guest.request+'</span>'+(soup?'<small>怪味汤 · 守灯人要香辣</small>':'')+'</div>';
 const locked=['再卖一次鱼','招待一位客人','沉船宝箱','拜访海王',g.route?'找船工父亲补学':g.family==='skip'?'散席后补学':'帮父子捎话','招待一位客人'];
 const menu='<div class="menu-grid">'+dishes.map(v=>{
  const i=v.i,need=v.free&&!v.available?'任意鱼':P.fish[v.fish];
  const note=v.known?need+' · '+v.low.base+(v.low.pricing.flat?' 固定':' 枚起'):locked[i];
  const title=v.name+(v.held&&v.known?'<em>预留</em>':v.known&&g.served?'<em class="cf-level">'+(TideChef.qualified(g,i)?'熟练':g.dishes[i]+'/'+TideChef.threshold)+'</em>':'');
  const plate=action(icon('dish'+i)+'<span><b>'+title+'</b><small>'+note+'</small></span>',()=>shelf(i,v.fish),'ss-dish');
  const unlocked=TideChef.qualified(g,i)&&(i!==5||g.soup);
  const serve=v.ready?action(unlocked?'做法 ›':'掌勺',()=>orderDish(i,false,'',false,null,null,wanted),v.held?'blue':'gold'):
   action(v.known?'补鱼':'学法',()=>shelf(i,v.fish),v.known?'teal':'blue');
  return '<div class="recipe '+(v.known?'':'locked')+'">'+plate+serve+'</div>'
 }).join('')+'</div>';
 let notes='<div class="ss-note">'+(wanted>=0?'再点所选鱼恢复自动。':'点鱼货换料。')+'点菜名看食谱　·　合口 +8，'+(g.revival.fixed.some(id=>id<6)?'固定价不计火候加价':'每多一星 +6')+
  (g.neighbors.herb===1?'　·　赠葱 +5':g.room.herbs?'　·　葱 '+g.room.herbs+' 把，每次 +5':'')+'</div>';
 const event=TideNight.effect(g),remaining=TideNight.remaining(g);
 if(remaining)notes='<div class="ss-note">'+event.name+' · 余 '+remaining+' 份，'+
  (event.perfect?'三星合口':'每份')+' '+TideMarketCycle.signed(event.price)+' 枚。点菜名看做法与预计收款。</div>';
 if(P.total(held))notes+='<div class="fish-held">'+icon('bag')+' 备菜单已预留　'+fishList(held)+'</div>';
 let desk=regularTag(again);
 if(!g.served)desk+=row('dish0','开张第一桌','任意一尾做葱香煎鱼。点菜名可免费试做。',action('看做法',()=>shelf(0),'teal'));
 if(g.lamp&&!g.lit&&g.gift)desk+=row('lamp','点灯等船','挂好旧鱼灯，明早下海收信。',action('挂起鱼灯',hangLamp));
 if(g.route&&!P.recipes(g)[4])desk+=actLine(action('请船工父亲教姜汁鱼饭',()=>{g.ginger=true;P.log(g,'补学了姜汁鱼饭');dismiss();save();say(words['3.3'].slice(0,1),again)},'teal'));
 if(g.family&&!g.gift)desk+=actLine(action('去长凳 · 送饭',()=>go('guest'),'teal'));
 if(g.served&&!g.family)desk+=actLine(action('去长凳 · 听船工说话',()=>go('guest'),'teal'));
 const orderId=V.priority(g).find(id=>V.status(g,id)==='taken'&&V.entries[id].dish!=null);
 if(orderId){const q=V.entries[orderId];desk+=row(q.icon,'委托 · '+q.title,V.routeHint(g,orderId,P),action('去办',()=>inspectJob(orderId),'teal'))}
 desk+=crewPickup(again);
 if(P.roofOrder(g)?.ready)desk+=roofRow(again);
 desk+=sideHere('shop',again);
 const extras=g.served?[action('口碑墙',()=>buzz(again,wanted),'gold ss-buzz'),action(cueText('招牌菜 R','招牌菜'),()=>renewal(again,'cook'),'gold ss-recipe'),action(cueText('布置 V','布置'),()=>furnish(again),'teal ss-decor')]:[];
 if(!sum())extras.push(action('去面摊',()=>go('chef'),'blue'));
 if(g.sold>=2)extras.push(action(cueText('清单 O','清单'),()=>agenda('now',0,again),'teal ss-agenda'));
 const footer=actLine(...extras,action('下海备货',()=>go('dive'),'blue'),action('去老屋休息',()=>go('house'),'blue'),action('收摊',dismiss,'teal'));
 const days=TideLedger.plateDays(g);
 const board='<div class="ss-board">'+pantry+'<div class="ss-columns"><section>'+customer+menu+notes+'</section><aside>'+marketNote(again,TideMarketCycle.locked(g)?1:0,true)+desk+stallTakings(days,again)+'</aside></div>'+footer+'</div>';
 panel('红棚小摊 · 晚市','dish0',board,dismiss,true);
 modalPlayer=TidePad.stallKeys(overlay.querySelector('.ss-board'));
 portrait(overlay.querySelector('.ss-guest canvas'),guest.name);
 overlay.querySelectorAll('.ss-day').forEach((button,i)=>{
  const d=days[i],label='第 '+d.day+' 天 · 上菜 '+d.count+' 份，菜钱 '+d.total+' 枚';
  button.title=label;button.setAttribute('aria-label',label)
 });
 overlay.querySelectorAll('.ss-dish').forEach((button,index)=>{
  const v=dishes[index];
  button.title=v.name+' · '+(v.known?'看食谱、选鱼与试做':v.source)
 });
 const picks=overlay.querySelectorAll('.stockpick');
 picks.forEach((button,i)=>{
  button.setAttribute('aria-pressed',String(current===i));
  button.title=P.fish[i]+' × '+g.stock[i]+(held[i]?' · 预留 '+held[i]+' 尾':'')+(i===wanted?' · 再按恢复自动选料':' · 设为家常菜原料')
 });
 if(focus>=0)picks[focus]?.focus({preventScroll:true})
}
function hangLamp(){
 if(g.lit||!g.lamp)return;
 g.lit=g.day;P.evening(g,'night');P.log(g,'旧鱼灯挂在了红棚摊前');dismiss();save();sfx('bell');
 say(A.lineGroup(fullText,'4.1-挂灯'),()=>{toast('去老屋休息，明早下海取信')})
}
function orderDish(i,gift=false,job='',dailyOrder=false,booking=null,returnToBook=null,preferred=-1,approved=false){
 if(!gift&&nightChoice(()=>orderDish(i,gift,job,dailyOrder,booking,returnToBook,preferred,approved)))return;
 const extra=dailyOrder?L.menu(g,P):null;
 if(dailyOrder&&(!L.isOpen(g,'A')||L.paid(g,'A')||extra.dish!==i))return;
 if(job&&(V.status(g,job)!=='taken'||V.entries[job].dish!==i))return;
 if(booking&&(dailyOrder||job||gift||!booking.due||booking.dish!==i||R.get(g,booking.id)?.day!==booking.day))return;
 const item=TideCounter.ingredient(g,i,preferred,dailyOrder?'A':job);
 const used=booking?booking.fish:item.used,plate=extra?.plate||P.food[i];
 if(!P.recipes(g)[i]||!g.stock[used])return;
 const cancel=()=>{if(dailyOrder)cookHeadline(returnToBook||daily,used);else if(returnToBook)returnToBook();else if(job)board(V.entries[job].group);else if(gift)lunch();else stall(preferred)};
 if(!approved){
  const conflict=booking?TideProvision.shared(g,used,'regular',booking.id):null;
  if(conflict||!booking&&item.held){
   const other=conflict?conflict.others:item.need;
   const doing=booking?'先给'+booking.client.name+'做'+plate:plate;
   const useFish=()=>orderDish(i,gift,job,dailyOrder,booking,returnToBook,preferred,true);
   const plan=TideProvision.balance(g,used,1,other,!gift);
   const delivery=plan.incoming?'开摊后阿涛送来 '+plan.incoming+' 尾，':'';
   const shortage=plan.missing?'已有的单子还缺 '+plan.missing+' 尾。':'够做其他已订的单子。';
   fishWarning(used,'这尾鱼已有预订',doing+'会用掉 1 尾'+P.fish[used]+'。家中现有 '+g.stock[used]+' 尾，其他单还要 '+other+' 尾。'+delivery+'这份做完余 '+plan.remaining+' 尾，'+shortage+'余单保留。','用这尾鱼',useFish,cancel);
   return
  }
 }
 if(!booking&&!job&&!dailyOrder&&i===5&&!g.said.includes('3.4')){dismiss();story('3.4',()=>orderDish(i,false,'',false,null,returnToBook,preferred,true));return}
 const who=booking?booking.id:i===5?4:g.served%4;
 const regular=R.patrons[who];
 const special=job&&V.entries[job],hot=job==='D2'||job==='A3'&&!g.jobs.events[job].pick;
 const [id,name,request,fav]=dailyOrder?[extra.role,extra.client,extra.request,extra.fav]:job?[job==='D2'?'aunt':'chef',special.client,hot?'香辣点，提提神。':'清淡点，别盖住鲜味。',hot?'spicy':'light']:gift?['father','父亲','做清淡些，姜拍碎了再放。','light']:[regular.role,regular.name,booking?'熟客单 · '+(regular.fav==='light'?'清淡':'香辣')+' · '+P.fish[used]:regular.request,regular.fav];
 runKitchen(i,used,{id,name,request,fav,plate,omitHerbs:extra?.omitHerbs},cancel,
  ({quality,taste,waited,work})=>{
    const wait=waited==null||work&&(dailyOrder||job||prefs.relaxed)?null:TidePatience.assess(g,quality,waited);
    if(wait)quality=wait.quality;
    const first=g.served===0,firstSoup=!booking&&!dailyOrder&&!job&&i===5&&!g.soup;
    const result=TideChef.finish(g,work,()=>gift||dailyOrder||job?P.serve(g,i,used,quality,taste,fav,gift,extra?.omitHerbs):R.serve(g,P,who,i,used,quality,taste,booking?.day));
    if(!result){if(booking)returnToBook();else stall();return}
    if(wait){TidePatience.commit(g,wait);result.wait=wait}
    const shift=result.assist?hint(TideChef.caption(result.assist)):(g.dishes[i]===TideChef.threshold&&!gift?hint('这道菜已做满 3 份，下次可自动做或雇厨师。'):'');
    if(job)V.mark(g,job,'kitchen',i);
    if(gift){g.gift='sent';g.giftDay=g.day}
    if(firstSoup){g.soup=taste;g.neighbors.soup=g.day}
    if(first)g.lampsAt=g.day;
    const tales=first?A.firstOrder(g,prefs.brief):firstSoup?[taste==='spicy'?'3.4-香辣':'3.4-清淡']:gift?['33send']:[];
    A.queue(g,words,tales,prefs.brief);
    P.log(g,gift?'把姜汁鱼饭送上了船':(booking?'熟客 · '+name+' · ':'')+plate+' '+('★'.repeat(quality))+'　菜钱净收 '+TideChef.net(result)+' 枚'+(result.assist?' · '+TideChef.caption(result.assist):''));
    // 菜钱、鱼货、当班报酬和报纸必须一起存，避免重开时重复领班。
    dirty();if(!dailyOrder)save();sfx(gift?'good':'coin');
    if(dailyOrder){
     const r=L.finish(g,'A',L.scoreDish(quality,result.matched));
     if(!r?.article)return;
     P.log(g,'晚市头盘 · '+plate+' · +'+r.payment+' 枚');save();dirty();
     const slip=TideMealReceipt.single(result,{dish:i,fish:used,client:name,daily:r.payment});
     const show=()=>panel('晚市头盘 · '+plate,'dish'+i,receiptHeading('合计到账 '+(TideChef.net(result)+r.payment)+' 枚',slip,show)+shift+row('dish'+i,'<span class="stars">'+'★'.repeat(r.rating)+'☆'.repeat(3-r.rating)+'</span>　'+(result.matched?'正合口味':'下次记得口味'),name+' · 菜价 '+result.earned+' 枚'+TideMealReceipt.includes(result.quote)+'　·　额外报酬 '+r.payment+' 枚') +stockReceipt(result)+hint('今日晚报　《'+esc(r.article.name)+'》')+
     actLine(action('打开晚报',()=>{dismiss();say(L.pages(g,'A'),()=>readDaily('A',returnToBook||daily))}),...(returnToBook?[action('返回清单',returnToBook,'teal')]:[]),action('回到码头',dismiss,'blue')));show();return
    }
    if(job){
     const slip=TideMealReceipt.single(result,{dish:i,fish:used,client:name});
     const show=()=>panel(special.title,'dish'+i,row('dish'+i,'<span class="stars">'+'★'.repeat(quality)+'☆'.repeat(3-quality)+'</span> · '+P.food[i],name+'已收菜，菜价 '+result.earned+' 枚'+TideMealReceipt.includes(result.quote)+'。委托酬金另计。',receiptButton(slip,show))+shift+stockReceipt(result)+actLine(action('交委托 · '+special.fee+' 枚',()=>giveJob(job,returnToBook||dismiss,!!returnToBook)),action('稍后结算',returnToBook||dismiss,'teal')));show();return
    }
    if(gift){
     story('33send',()=>chapterCard());return
    }
    function next(){
     dismiss();
     if(first)story(tales,()=>chapterCard());
     else if(firstSoup)story(tales);
     else if(booking?.fromPier)peopleHere();else if(booking)returnToBook();else stall()
    }
    const booked=result.booked?'<p class="reg-note">'+icon('book')+' '+name+'明晚点了 '+bookingLabel(result.booked)+'</p>':'';
    const slip=TideMealReceipt.single(result,{dish:i,fish:used,client:name});
    const review=TideBuzz.review(P.food[i],quality,result.matched);
    const show=()=>panel('上菜 · '+P.food[i],'dish'+i,row('dish'+i,'<span class="stars">'+'★'.repeat(quality)+'☆'.repeat(3-quality)+'</span>　'+(taste==='light'?'清淡':'香辣'),name+' · '+review)+(result.matched?'':hint(fav==='light'?'下回记得做清淡。':'下次请多放辣。'))+
    (wait&&wait.reason!=='ok'?hint(TidePatience.note(wait)):'')+'<p>'+TideMealReceipt.explain(result.quote)+(booking?'　赏钱 +'+result.tip:'')+'</p>'+shift+booked+stockReceipt(result)+receiptHeading('到手 '+TideChef.net(result)+' 枚　·　余鱼 '+sum()+' 尾',slip,show)+
    actLine(action(first||firstSoup?'继续':booking?(booking.fromPier?'看看其他人':booking.fromList?'返回清单':booking.fromFish?'返回分鱼明细':'回熟客簿'):'接下一单',next),...(!first&&!firstSoup?[action('收摊',dismiss,'teal')]:[])),first||firstSoup?next:dismiss);
    show()
  },false,{gift,job,daily:dailyOrder,booking,back:!!returnToBook});
}
function benchNeighbors(info,again){
 return info.now.map(k=>{
  if(k==='3A')return sideRow(k,again);
  const [,who,,title,ic]=NN.notes[k];
  const text=k==='3C'?'船工离港后，只能在通关后回看。':k==='2A'?'只在白天来，船工离港后就错过了。':
   info.phase==='wait'?'今天入夜前还能见到。':'捎话后就到明早，会错过这一场。';
  const returnToBench=()=>{dismiss();walkToSpot('guest',again)};
  return row(ic,who+' · '+title,text,action(k==='3C'?'先去邻桌':'聊聊'+who,()=>walkShort(k,returnToBench),'teal'))
 }).join('')
}
function benchWait(info){
 const wait=()=>{
  const result=TideMeetings.waitBench(g,P,info,prefs.farewell);
  if(!result){guest();return}
  dirty();save();fade();sfx('wave');guest();
  if(result.delivery)toast('阿涛已把三尾鱼送到家里。')
 };
 const who=info.tonight.map(k=>NN.notes[k][1]).join('、');
 panel('长凳边 · 第 '+g.day+' 天','bowl',
  '<p>船工和父亲今晚来坐。等到夜市还是今天，下一趟下海要等到明早。</p>'+
  (info.fish?hint('入夜时阿涛送来 '+fishList(info.fish)+'。'):'')+
  (who?hint('今晚还能见到'+who+'。'):'')+benchNeighbors(info,guest)+
  actLine(action('先不等',dismiss,'blue'),action('等到夜市',wait)),dismiss,true)
}
function guest(){
 if(g.heart&&g.trial){
  if(g.feast)return chooseEnding();
  return feast();
 }
 if(!g.served){panel('栈桥长凳','bowl','<p>一阵海风吹过空凳。等你开张，这儿会慢慢热闹起来。</p>'+actLine(action('回到码头',dismiss)));return}
 if(!g.family){
  const info=TideMeetings.bench(g,P,prefs.farewell);
  if(info.phase==='wait')return benchWait(info);
  const talk=listen=>{
   if(g.period!=='night'){P.evening(g,'night');dirty();save()}
   if(listen){dismiss();carryMessage()}else skipLunch(true)
  };
  panel('两张空凳子','bowl','<p>父子俩隔着两张空凳子，各坐柜台一头。船工冲你招了招手，又把声音压得很低。</p>'+
   actLine(action('听他说',()=>talk(true)),action('不插手，让他们聊',()=>talk(false),'blue'))+
   hint('捎话后到次日清晨，再决定送不送饭。让他们自己聊，船工今晚就离港。')+
   benchNeighbors(info,guest),dismiss,info.now.length>1);
  return
 }
 if(!g.gift){story('3.3',lunch);return}
 let text=g.reunion?'船工送回的饭盒搁在凳子上，网扣藏在夹层里。':g.gift==='sent'?'父亲坐在码头等船。休息到明早，就能接到儿子。':g.buckle?'一枚锈红网扣躺在你的口袋里。':'船已经出港，海底旧街的破网上挂着一枚锈红色的网扣。';
 panel('栈桥长凳','bowl','<p>'+text+'</p>'+row('dish5','守灯人的怪味汤',!g.soup?'接下晚班客人的点单，试试两种口味。':g.soup==='spicy'?'他记住了这碗香辣怪味汤。':'据说他出门会带一瓶辣椒。',action('去开摊',()=>go('shop'),'teal'))+
 actLine(action('下海看看',()=>go('dive')),action('睡到明早',rest,'blue'),action('回到码头',dismiss,'blue')))
}
// 左侧听阿海说完，再把话捎给右侧老周。快速模式和旧版读档仍保留原来的一段式对白。
function carryMessage(resume=null){
 if(!g.served||g.family||g.gift)return;
 if(resume?.step==='answer')return familyChoice(resume.brief);
 if(!resume&&prefs.brief)return story(['3.1','3.2'],()=>familyChoice(true),true);
 const opts={brief:false},part=A.familyLines(fullText);
 const ask=()=>{
  markScene('3.1');markScene('3.2');familyChoice(false)
 };
 function father(){
  lineAt('dadLines',part.dad,ask,opts)
 }
 function toDad(){
  stopAt('toDad',opts);
  sceneStep({title:'捎句话　·　2 / 2',text:'右边穿蓝褂子的老周，正等着你开口。',label:'把话捎给老周',icon:'coin',x:72,y:21.5,
   stage:{id:'3.1',index:5,visit:'dad'},next:father,skip:ask,skipLabel:'直接选捎法 »'})
 }
 function sailor(){lineAt('sonLines',part.son,toDad,opts)}
 function toSon(){
  stopAt('toSon',opts);
  sceneStep({title:'捎句话　·　1 / 2',text:'左边的船工冲你招手。',label:'听阿海说',icon:'bowl',x:28,y:21.5,
   stage:{id:'3.1',index:0,visit:'son'},next:sailor,skip:ask,skipLabel:'直接选捎法 »'})
 }
 ({toSon,sonLines:sailor,toDad,dadLines:father}[resume?.step]||toSon)()
}
function familyChoice(brief=prefs.brief){
 stopAt('answer',{brief});
 cue={id:'3.2',index:0,brief,still:prefs.steady};
 sayChoice({
  who:'你',
  text:'父亲把铜板摊在掌心，锅里的水刚好开了。这句话，怎么捎？',
  aria:'这一句话，怎么捎？',
  options:[
   {label:'照原话说',sub:'把那句关心，一字不漏地带过去',tone:'gold',run:()=>relay('直说')},
   {label:'替他圆场',sub:'说船上正缺姜，谁也不用先低头',tone:'teal',run:()=>relay('圆场')},
   {label:'把碗挪近',sub:'什么也不说，把两碗面放在一起',tone:'teal',run:()=>relay('挪碗')},
   {label:'不插手，让他们聊',sub:'把空间留给父子俩',tone:'blue',run:()=>skipLunch(true)}
  ]
 })
}
function relay(choice){
 g.passage=null;g.family=choice;g.neighbors.relay=g.day;g.ginger=true;P.log(g,'替船工捎话 · '+choice);
 dismiss();save();
 story('3.2-'+choice,()=>{
   morning(()=>{P.log(g,'学会姜汁鱼饭');story('3.3',lunch)});
 })
}
function skipLunch(all){
 if(all||g.passage?.step==='lunchPick')g.passage=null;
 if(all)g.family='skip';
 g.gift='skipped';P.log(g,all?'给父子留了两把空凳子':'目送船工离港');dismiss();save();
 story(all?'33pass':'33skip',()=>chapterCard(()=>toast('没有饭盒也能在海底旧街找到网扣。')))
}
function lunch(preferred=-1){
 const info=TideMeetings.bench(g,P,prefs.farewell);
 if(info?.phase!=='lunch'){guest();return}
 const box=TideMeetings.lunchBox(g,P,preferred);
 if(!box){dismiss();return}
 if(!g.passage||g.passage.step==='lunchPick'){
  g.passage={...TidePassage.at('lunchPick'),lunch:{day:g.day,choice:box.chosen},spot:{zone:portZone,x:g.x,floor:''}};
  save()
 }
 const close=()=>{if(g.passage?.step==='lunchPick'){g.passage=null;save()}dismiss()};
 const cook=(id,choice)=>orderDish(4,true,'',false,null,()=>lunch(choice),id);
 const fish=()=>{close();walkToSpot('dive',()=>submerge('D',{lunch:true}))};
 const neighbors=choice=>benchNeighbors(info,()=>lunch(choice));
 const leave=choice=>{
  if(!prefs.farewell||!info.now.length){skipLunch(false);return}
  const titles=info.now.map(k=>'「'+NN.notes[k][3]+'」').join('、');
  confirmDialog('等他开船吗？','目送离港后，这趟就不能再送饭了。'+titles+'可以在通关后回看。鱼都留在家里，网扣还能去海底旧街找。','让船离港',()=>skipLunch(false),()=>lunch(choice))
 };
 modalPlayer=TideLunchUI.open(g,P,preferred,{a:action,bar:actLine,icon,hint,panel,neighbors,change:lunch,cook,fish,leave,back:close})
}
function crewNote(){
 if(g.crewAway)return (g.crewCatch>=5?'正在深海':'正在浅海')+(g.period==='day'?'，黄昏送到摊前':'，明早收鱼');
 return g.crewLast===g.day?'今天已经卸过货':'在码头等你安排'
}
function crewPickup(back){
 if(!g.crew||!g.crewAway||g.period!=='day')return '';
 return row('net',(g.crewCatch>=5?'阿涛在深海':'阿涛在浅海')+' · 三尾鱼',TideShallow.label(P.crewManifest(g))+'，返航或黄昏送到。',action('等到黄昏',()=>{
  if(!P.evening(g))return;
  save();dirty();fade();sfx('stamp');back()
 },'teal'))
}
function crewOrderDesk(back=crewDesk,rule=g.crewOrder,focus=false){
 const S=TideShallow,preview=P.chooseCrew(g,rule);
 if(!preview){back();return}
 const {current,missing,wanted,fish,covered,left}=preview;
 const onWater=!!P.crewManifest(g);
 const subtitle=onWater?'在途已定 · '+S.label(current):g.crewLast===g.day?'今天已经卸货':'尚未派船';
 const message=g.crewAuto?'明早出发':'下次派船';
 const was=S.labels[g.crewOrder];
 const title='<div class="haul-line"><span>'+subtitle+'</span><span>'+message+' · 当前选「'+was+'」</span></div>';
 const cards=S.labels.map((name,i)=>{
  const q=P.chooseCrew(g,i);
  if(!q)return action('<b>'+name+'</b><span>'+icon('anchor')+'</span><small>声望 4 级</small>',()=>toast(S.denied(g,i)),'blue');
  const buckets=q.fish.flatMap((n,j)=>Array(n).fill(icon('fish'+j))).join('');
  return action('<b>'+name+'</b><span>'+buckets+'</span><small>'+(i===4?'看订单再配':S.label(q.fish,true))+'</small>',()=>crewOrderDesk(back,i,true),i===rule?'gold':'blue')
 }).join('');
 const far=rule===5;
 const table='<table class="haul-table"><thead><tr>'+[far?'深海鱼':'浅海鱼','订单','家中','在途','还缺','下趟','仍要补'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
  (far?[2,3]:[0,1]).map(i=>'<tr><th scope="row">'+icon('fish'+i)+P.fish[i]+'</th>'+[wanted[i],g.stock[i],current[i],missing[i],fish[i],left[i]].map(n=>'<td>'+(n||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const deep=left[2]+left[3];
 const result=far?'预计送 '+S.label(fish)+'。补单 '+covered+' 尾，深水尚缺 '+deep+' 尾。':'预计送 '+S.label(fish)+'。'+(missing[0]||missing[1]?'可补 '+covered+' 尾。':'浅海订单已够用。')+(deep?'另有 '+deep+' 尾深水鱼要自己捕。':'');
 const explain=far?'月光鱿和金灯鱼各一尾。第三尾优先补缺，缺口相同带月光鱿。':rule===4?'出发时按备菜单补浅海鱼。够用时照旧送两银一鲷。':'每趟按选好的数量送到。表里已算入预约、委托和预排菜。';
 const commit=()=>{
  if(!S.change(g,rule))return;
  save();dirty();sfx('stamp');back();toast('下一趟 · '+S.labels[rule]+(onWater?'　·　在途这篓照旧':''))
 };
 panel('阿涛配鱼 · 下一趟','net',title+'<div class="haul-rule">'+cards+'</div>'+table+
  '<div class="haul-quote"><b>'+result+'</b><br>'+explain+'</div>'+
  '<div class="haul-actions"><span>1 至 6 预览　·　每趟三尾，不占你的鱼篓</span>'+
  action('返回',back,'blue')+action(rule===g.crewOrder?'已选用':'下趟照此配',commit,'gold',rule===g.crewOrder)+'</div>',back,true);
 const boxes=overlay.querySelectorAll('.haul-rule button');
 boxes.forEach((el,i)=>{el.setAttribute('aria-pressed',String(i===rule));el.setAttribute('aria-label',(i+1)+' '+S.labels[i])});
 if(focus)boxes[rule].focus({preventScroll:true})
}
function crewDesk(){
 if(!g.crew)return;
 const change=()=>{
  P.crewSchedule(g,!g.crewAuto);
  P.log(g,g.crewAuto?'阿涛改为每日出海':'阿涛改为手动派遣');save();dirty();sfx('stamp');crewDesk()
 };
 const depart=()=>{
  if(!P.dispatchCrew(g))return;
  P.log(g,g.crewCatch>=5?'派阿涛下深海':'派阿涛下浅海');save();dirty();sfx('bell');crewDesk()
 };
 const cargo=P.crewManifest(g);
 panel('出海伙计 · 阿涛','net',
 row('fish0',crewNote(),(cargo?'在途 · '+TideShallow.label(cargo):'每趟三尾，直接送回家。')+'　下趟 · '+TideShallow.labels[g.crewOrder],action('阿涛配鱼',()=>crewOrderDesk(),'teal'))+
 row('anchor','累计送到 '+g.crewCount+' 尾',g.crewLast?'最近一次卸货 · 第 '+g.crewLast+' 天':'尚未卸货')+
 row('book','现在 · '+(g.crewAuto?'每日出海':'手动派遣'),g.crewAuto?'每天早上自动出发，改排班后仍送回在途鱼货。':'每次派一趟。每日最多收一篓，随时能改回自动。',action(g.crewAuto?'改为手动':'每日出海',change,'teal'))+
 crewPickup(crewDesk)+hint('黄昏返港、卖鱼或开火时收货。若直接睡觉，过夜前先把在途的鱼送到家。')+
 actLine(...(!g.crewAuto?[action('派去捕鱼',depart,'gold',g.crewAway||g.crewLast===g.day)]:[]),action('去红棚摊',()=>go('shop'),'teal'),action('回船坞',shipyard,'blue')),shipyard,true)
}
function shipyard(){
 let body='';
 if(g.traced&&!g.heart)body+=row('anchor','锈潮号 · 外海','从第 '+((g.bossStage||0)+1)+' 阶段出发。失利可就地重试。',action('迎战锈潮号',()=>leaveYard()));
 else if(!g.heart&&g.gift){
  const all=TideCasebook.ready(g);
  body+=row('anchor','循着管线追查','管线图 '+(g.letter?'✓':'—')+'　网扣 '+(g.buckle?'✓':'—')+'　管口 '+(g.rescued?'✓':'—'),action(all?'核对线索':'查看证物',()=>evidenceDesk(),'gold'));
  if(!all)body+=hint('下一步 · '+esc(objective()[1]))
 }else if(g.heart)body+=row('heart','潮汐之心 · 已装备','排污船已经停摆，Q 键可以切换回普通渔具。',action('出海',()=>go('dive'),'teal'));
 if(g.route)body+=row('anchor','锈潮号演练','连战三关或单练一关，保留最快与无伤成绩。',action('选择演练',()=>drillBoard(),'gold'));
 if(g.route)body+=row('lamp','鱼灯引路','顺着灯光把幼鱼带回家，不用换日。',action('举灯出海 F',()=>guideBoard(shipyard),'teal'));
 if(g.traced)body+=row('book','旧码头管线图','已锁定锈潮号，可随时核对三件证物。',action('查看证物',()=>evidenceDesk(),'teal'));
 const voyages=body+sideHere('ship',shipyard);
 body='';
 if(!g.crew)body+=row('net','雇伙计下海',g.served?'每天黄昏送三尾鱼，夜里新雇的次日送达。可改为手动。':'先招待第一位食客。',action('雇用 · '+P.cost.crew,()=>buyGear('crew'),'teal',!g.served||g.coins<P.cost.crew));
 else body+=row('net','伙计阿涛 · '+(g.crewAuto?'每日出海':'手动派遣'),crewNote()+'　·　累计 '+g.crewCount+' 尾',action('查看排班',crewDesk,'teal'));
 for(const [id,ic,name,desc] of [['tank','shell','备用气瓶','单次潜水时间延长 22 秒'],['bag','bag','加宽鱼篓','单次下海可多带 5 尾鱼']]){
  body+=row(ic,name,desc,action(g[id]?'已装配':'购入 · '+P.cost[id],()=>buyGear(id),'blue',g[id]||g.coins<P.cost[id]||g.sold<2));
 }
 if(TideRevival.started(g))body+=actLine(action('后院装备成长',()=>renewal(shipyard,'equipment'),'teal'));
 if(g.sold<2)body+=hint('完成两次供货后，船坞开放装备采购。');
 const target=TidePierBudget.goals(g,P).find(q=>q.place==='ship'&&g.coins<q.cost);
 const plan=target?action('去面摊试算',()=>quoteAtPier(target.id),'teal'):'';
 if(voyages)body='<div class="sy-board"><section><h3>航线与委托</h3>'+voyages+'</section><section><h3>船坞整备</h3>'+body+(plan?actLine(plan):'')+'</section></div>';
 else if(plan)body+=actLine(plan);
 body+=actLine(action('去捕鱼',()=>go('dive'),'blue'),action('回家休息',()=>go('house'),'blue'),action('回码头',dismiss,'teal'));
 panel('东边船坞','anchor',body,dismiss,true)
}
function buyGear(id){
 if(!P.build(g,id))return;
 if(id==='crew')P.crewSchedule(g,true);
 P.log(g,({crew:'招到了第一位伙计',tank:'添置备用气瓶',bag:'换上加宽鱼篓'})[id]);
 sfx('coin');save();dirty();if(id==='crew'&&!prefs.brief){dismiss();story('2.2-伙计',shipyard)}else shipyard()
}
function trace(resume=null){
 if(!TideCasebook.ready(g)||g.traced)return;
 dismiss();
 // 旧档已经完整看过 4.4，不重复播放。仍在旧版普通对白中途的记录由 begin 续读。
 if(g.said.includes('4.4')){confirmTrace();return}
 const brief=resume?.brief??prefs.brief;
 lineAt('traceDock',A.traceLines(brief?TideStory:fullText).dock,()=>{
  g.passage=null;markScene('4.4-定位');confirmTrace()
 },{brief})
}
function leaveYard(resume=null){
 if(!A.awaitShip(g)){startBattle();return}
 const brief=resume?.brief??prefs.brief;
 dismiss();
 lineAt('traceShip',A.traceLines(brief?TideStory:fullText).ship,()=>{
  g.passage=null;markScene('4.4');save();startBattle()
 },{brief})
}
function confirmTrace(){
 g.traced=true;P.log(g,'三件证据指向锈潮号');dirty();save();chapterCard(shipyard)
}

// 通关后的复战只回到船坞，不触发剧情、潮汐之心或换日。
const Dr=TideDrills;
let drill=null;
function drillBoard(relaxed=prefs.relaxed){
 if(!g.route||mode!=='harbor')return;
 const best=(g.drills??Dr.fresh())[Dr.column(relaxed)];
 const has=best.some(score=>score?.route);
 const records=Dr.titles.map((label,i)=>{
  const score=best[i];
  return '<div class="drill-row">'+icon(['anchor','weapon2','net','heart'][i])+
   '<div>'+label+'<small>'+(score?'完成 '+score.count+' 次':'尚未完成')+'</small></div>'+
   '<span>'+(score?Dr.clock(score.ms):'—')+'</span>'+
   '<span>'+(score?.clean?Dr.clock(score.clean):'—')+'</span>'+
   action(i?'单练 '+i:'连战',()=>startDrill(i,relaxed),i?'blue':'gold')+
   (has?score?.route?'<button type="button" class="action teal" aria-label="复盘'+label+'航迹" data-track="'+i+'">复盘</button>':'<span>—</span>':'')+'</div>'
 }).join('');
 const modeLine='<div class="drill-mode">'+
  action('标准',()=>drillBoard(false),relaxed?'blue':'gold')+
  action('舒缓',()=>drillBoard(true),relaxed?'gold':'blue')+
  '<span>护甲 '+((g.tank?7:6)+(relaxed?3:0))+' 格　·　'+(g.elite?'刺豚会拦截中闸':'暂未救出刺豚')+'</span></div>';
 panel('锈潮号演练','anchor',modeLine+
  '<div class="drill-grid'+(has?' has-tracks':'')+'"><div class="drill-row drill-top"><i></i><span>训练内容</span><span>最快</span><span>无伤最快</span><span>出发</span>'+(has?'<span>航迹</span>':'')+'</div>'+records+'</div>'+
  hint('只计水下时间。首次完成后可跟最快航迹练。两种难度分开记，连战须一次打过三关。演练不花钱、不过夜。')+
  actLine(action('返回船坞',shipyard,'teal'),action('回到码头',dismiss,'blue')),shipyard,true);
 for(const b of overlay.querySelectorAll('[data-track]'))b.addEventListener('click',()=>{
  const i=Number(b.dataset.track);
  modalPlayer=TideReelUI.open(best[i].route,{name:(relaxed?'舒缓':'标准')+'最快航迹　·　'+Dr.titles[i],
   back:()=>drillBoard(relaxed),panel,close:'返回选关'})
 })
}
function startDrill(index,relaxed){
 const entry=Dr.start(g,index,relaxed);
 if(!entry)return;
 drill=entry;drill.clears=[];
 prepareDrill()
}
function leaveDrill(stay=false){
 const old=drill;if(!old)return;
 drill=null;boss=null;mode='harbor';dismiss();fade();
 if(stay)drillBoard(old.relaxed);
 else toast('演练结束，已回到码头。')
}
function drillResult(run){
 return '<div class="drill-results">'+run.splits.map(part=>'<div><small>'+(part.stage+1)+'　'+Dr.titles[part.stage+1]+'</small>'+
   '<b>'+Dr.clock(part.ms)+(run.ghost?'　'+TidePace.lead(part.ms-run.ghost.find(q=>q.stage===part.stage).ms):'')+'</b><span>'+(part.harm?'损失 '+part.harm+' 格护甲':'无伤')+'</span></div>').join('')+'</div>'
}
function prepareDrill(){
 const run=drill;
 if(!run||run.phase!=='ready')return;
 const stage=run.stage;
 dismiss();mode='boss';scenery.className='battle';fade();TidePaint.image('sludge');TidePaint.image('hit');
 boss=createTideBattle({stage,review:true,tank:run.tank,elite:run.elite,steady:prefs.steady,relaxed:run.relaxed,sound:battleSound,
 onClear:n=>{if(drill===run&&n===stage)drillComplete(run,boss.state)},
 onFail:n=>{if(drill===run&&Dr.lose(run,n))drillLoss(run)}});
 dirty();
 const past=TidePace.piece(run);
 const race=enabled=>{if(Dr.launch(run)){run.racing=enabled;dismiss();sfx('bell')}};
 panel((run.index?'单关演练':'三阶段连战')+'　·　第 '+(stage+1)+' 阶段','anchor','<h3>'+stageInfo[stage].name+'</h3><p>'+stageInfo[stage].hint+'</p>'+
  hint((run.relaxed?'舒缓':'标准')+'　·　'+cueText('摇杆、点水面或方向键游动。按住空格或右下方攻击键，进入射程后自动开火。','点水面游动。按住攻击键，靠近弱点就会自动开火。'))+
  hint(past?'本关航迹 '+Dr.clock(past.ms)+'。蓝色潜水员只作参照。G 开关航迹，按同次命中比较用时。':'打完本场留下自己的路线。下次可跟着最快航迹练。')+
  actLine(action(run.racing?'继续跟航迹练':'开始演练',()=>race(run.racing)),
   ...(past?[action(run.racing?'不跟航迹练':'跟航迹练',()=>race(!run.racing),'teal')]:[]),
   action('返回选关',()=>leaveDrill(true),'blue'),action('走位示范',()=>tactic(stage,prepareDrill),'teal')),()=>leaveDrill(true))
}
function drillLoss(run,again=false){
 clearInput();if(!again)sfx('bad');
 const tips=['避开射线，沿两条水道之间的空隙横移。','先从金色网口游出去，贴近三把锁。','等红灯锁定再横移。被黑水推开后先上浮，散热时靠近核心开火。'];
 panel('演练中断 · 护甲耗尽','anchor','<h3>'+stageInfo[run.stage].name+'</h3><p>'+tips[run.stage]+'</p>'+
  hint('本次没有写入成绩。'+(!run.index?'连战需要重头开始，也可以先单练刚才这一关。':''))+
  actLine(action(run.index?'再试一次':'重新连战',()=>startDrill(run.index,run.relaxed)),
   ...(!run.index?[action('单练本关',()=>startDrill(run.stage+1,run.relaxed),'teal')]:[]),
   action('返回选关',()=>leaveDrill(true),'blue'),action('走位示范',()=>tactic(run.stage,()=>drillLoss(run,true),'返回成绩'),'teal'),reviewDamage(()=>drillLoss(run,true),'返回成绩'),
   battleBrief(run.clears,()=>drillLoss(run,true),'返回成绩','已过关小结')),()=>leaveDrill(true),true)
}
function drillComplete(run,s){
 const result=Dr.settle(g,run,s);if(!result)return;
 run.clears.push(TideBattleBrief.cleared(boss));
 clearInput();sfx('good');
 if(!result.done){drillBreak(run);return}
 save();showDrillResult(run,result)
}
function drillBreak(run){
  panel('连战　·　通过第 '+(run.stage+1)+' 阶段','anchor',drillResult(run)+
  hint('已用 '+Dr.clock(run.ms)+'　·　下一关护甲补满。准备完毕再继续，选关和暂停时间不计入成绩。')+
  actLine(action('进入下一关',()=>{if(Dr.next(run))prepareDrill()}),
   battleBrief(run.clears,()=>drillBreak(run),'返回连战'),action('退出连战',()=>leaveDrill(true),'blue')),()=>leaveDrill(true),true)
}
function showDrillResult(run,result){
 const badge=result.clean?'无伤新纪录':result.record?'刷新最快时间':'演练完成';
 const msg=(run.harm?'损失 '+run.harm+' 格护甲':'无伤通过')+'　·　'+(run.relaxed?'舒缓':'标准')+'　·　第 '+result.best.count+' 次完成';
 panel(Dr.titles[run.index]+'　·　'+badge,'heart',
  '<div class="drill-score"><b>'+Dr.clock(run.ms)+'</b><span>'+msg+'</span></div>'+drillResult(run)+
  hint('最快 '+Dr.clock(result.best.ms)+'　·　无伤最快 '+(result.best.clean?Dr.clock(result.best.clean):'尚未达成')+
   (run.ghost?'　·　原航迹对比 '+TidePace.lead(run.ms-TidePace.total(run.ghost)):result.best.route?'　·　已收录首条航迹':''))+
  actLine(action('再练一次',()=>startDrill(run.index,run.relaxed)),action('返回选关',()=>leaveDrill(true),'teal'),action('回到码头',()=>leaveDrill(false),'blue'),
   ...(run.parts.every(Boolean)?[action('复盘本场',()=>{
    modalPlayer=TideReelUI.open(run.parts,{name:'本场　·　'+Dr.titles[run.index],back:()=>showDrillResult(run,result),panel,close:'返回成绩'})
   },'teal')]:[]),battleBrief(run.clears,()=>showDrillResult(run,result),'返回成绩')),()=>leaveDrill(true),true)
}

function battleBrief(rows,back,close,label='战斗小结'){
 if(!rows?.length)return '';
 return action(label,()=>TideBattleBrief.open(rows,{panel,action,actLine,back,close,tactic,player:p=>{modalPlayer=p}}),'teal')
}
function reviewDamage(back,close){
 if(mode!=='boss'||!boss?.impacts?.length)return '';
 return action('受击复盘',()=>{modalPlayer=TideDodgeUI.open(boss,{panel,back,close})},'teal')
}
function tactic(stage,back,label='返回备战'){
 const sample=TideTutor.make(stage);
 if(!sample){toast('本关示范暂不可用，可以直接开始战斗。');return}
 modalPlayer=TideReelUI.open([sample],{name:Dr.titles[stage+1],back,panel,close:label})
}
function battleSound(name){sfx(name==='bad'?'hurt':name==='bell'?'alarm':name)}
function battleScene(){
 sfx('alarm');
 dismiss();clearInput();mode='boss';scenery.className='battle';fade();TidePaint.image('sludge');TidePaint.image('hit')
}
function resumeBattle(p){
 if(p.step==='battleBefore'||p.step==='battleReady'){startBattle(p.step==='battleReady',[],p);return}
 battleScene();boss=battleBackdrop(p.n-1,g.elite);dirty();
 if(p.step==='battleHeart')returnWithHeart([]);
 else afterBattle(p.n-1,[],p.brief)
}
function startBattle(retry=false,clears=retry?(boss?.clears||[]):[],resume=null){
 if(!g.traced||g.heart)return;
 battleScene();
 const stage=g.bossStage||0,brief=resume?.brief??prefs.brief;
 boss=createTideBattle({stage,review:true,steady:prefs.steady,relaxed:prefs.relaxed,tank:g.tank,elite:g.elite,sound:battleSound,onLastHit:clearStage,onClear:winStage,onFail:loseStage});
 boss.clears=clears;
 dirty();
 const instruct=()=>{
  // 实战关页只留本关备战点。重开先让玩家按开始，避免无人操作时掉甲。
  if(!TidePassage.matches(g.passage,'battleReady',stage+1))stopAt('battleReady',{n:stage+1,brief});
  panel('锈潮号　·　第 '+(stage+1)+' 阶段','anchor','<h3>'+stageInfo[stage].name+'</h3><p>'+stageInfo[stage].hint+'</p>'+
   hint(cueText('方向键或点水面游动。长按空格或攻击键，自动瞄准射程内最近的弱点。','点水面游动，另一只手按住攻击。靠近弱点就会自动瞄准。'))+
   actLine(action('开始战斗',()=>{dismiss();sfx('bell')}),action('先回港',retreat,'blue'),action('走位示范',()=>tactic(stage,instruct),'teal'),battleBrief(clears,instruct,'返回备战')),retreat,!!clears.length)
 };
 if(stage===0)TidePaint.image('storm');
 if(retry)instruct();
 else lineAt('battleBefore',A.battleLines(brief?TideStory:fullText,stage,false,g.elite,brief),instruct,{n:stage+1,brief})
}
function toggleRace(){
 if(!drill?.ghost||drill.phase!=='fighting'||!boss||boss.state.status!=='active'||modal)return;
 drill.racing=!drill.racing;battleUI()
}
function drawRace(c,s){TidePace.draw(c,drill,s,Art,prefs.steady)}
function battleUI(){
 if(!boss)return;
 const s=boss.state;
 if(seenUI!=='boss'){
  hud.innerHTML='<div class="mission bossname"><div><span class="sub">'+(drill?drill.index?'单练':'连战':'锈潮号')+'　'+(s.stage+1)+' / 3'+(drill?'　<b id="drillClock"></b>':'')+'</span>'+s.spec.name+'</div></div>'+
  '<div class="corner">'+(drill?.ghost?'<button class="badge pace-toggle" data-cmd="pace">'+key('G')+'<b id="paceStatus"></b></button>':'')+
  '<span class="badge">'+icon('heart')+'<b id="hp"></b></span><button class="action gold home-btn" data-cmd="gohome" title="安全撤回老屋 · Shift+H / Home">'+icon('lamp')+'回家</button>'+tool('menu','pause','暂停')+'</div>'+
  '<div class="aim" id="battlehint"></div><div class="dock"><button class="action gold" data-cmd="cast">'+key('空格')+' 按住攻击</button></div>'+
  '<div class="mini left" id="battleprogress"></div><button class="mini" data-cmd="retreat">'+(drill?'结束演练':'撤回码头')+'</button>';
  sprites(hud);seenUI='boss'
 }
 const put=(id,v)=>{if(by(id).textContent!==v)by(id).textContent=v};
 if(drill)put('drillClock',Dr.clock(drill.ms+(drill.phase==='fighting'?Math.round((s.clearedAt??s.time)*100)*10:0)));
 if(drill?.ghost&&by('paceStatus')&&drill.phase==='fighting'){
  const button=by('paceStatus').parentElement;
  if(button.getAttribute('aria-pressed')!==String(drill.racing))button.setAttribute('aria-pressed',String(drill.racing));
  const spot=TidePace.piece(drill);
  const name=s.clearedAt?'本场':Math.round(s.time*100)*10>=spot.ms?'航迹已到':s.hits?'第 '+s.hits+' 击':'航迹';
  put('paceStatus',drill.racing?name+' · '+TidePace.lead(TidePace.delta(drill,s)):'显示航迹')
 }
 put('hp','护甲 '+s.hp+' / '+s.maxHp);put('battlehint',touchHints()?(s.alert||s.hint).replace('按住空格','按住攻击'):s.alert||s.hint);
 by('battlehint').classList.toggle('warning',Boolean(s.alert));
 const hit=s.targets.filter(x=>!x.hp).length;
 put('battleprogress',s.stage===2?'核心 '+s.remaining+' / '+s.spec.hp+'　·　'+(s.open?'散热 '+s.charge.toFixed(1)+' 秒':'破层 '+Math.floor(s.hits/6)+' / 3'):
  s.trapped?'海王正在撑网':'击破 '+hit+' / '+s.targets.length+(!s.stage&&s.saves?'　·　刺豚护航':''))
}
function harborReturn(){
 if(TidePassage.group(g.passage?.step)==='battle')g.passage=null;
 boss=null;mode='harbor';portZone='dock';g.x=SP.defaultX('dock','ship');dir=-1;dismiss();save();fade()
}
function retreat(){
 if(drill){leaveDrill(false);return}
 harborReturn();toast((review||!persistent?'本页保留战斗阶段。':'已保存战斗阶段。')+'回船坞可再次出发。')
}
function loseStage(stage,again=false){
 if(!again)sfx('bad');
 panel('护甲耗尽 · 海王把你托出了水面','anchor','<p>'+stageInfo[stage].name+'　·　重试时护甲会补满。</p>'+hint(['看到红线就离开那条水道，可以在两道水流之间攻击。','向右钻出网口，再上浮避开飞来的废铁。','核心每次冲击最多扣两格。等红灯锁定再横移，黑水消散后上浮靠近核心。'][stage]+' 已通过的阶段会保留。')+
 actLine(action('重试本阶段',()=>startBattle(true)),action('先回港',retreat,'blue'),action('走位示范',()=>tactic(stage,()=>startBattle(true)),'teal'),reviewDamage(()=>loseStage(stage,true),'返回重试'),
  battleBrief(boss?.clears,()=>loseStage(stage,true),'返回重试','已过关小结')),retreat,true)
}
function clearStage(stage){
 if(!P.clearBattle(g,stage,prefs.brief))return;
 P.log(g,stage<2?stageInfo[stage].name+' · 完成':'排污泵停转，获得潮汐之心');save()
}
function winStage(stage){
 const clears=[...boss.clears,TideBattleBrief.cleared(boss)];
 clearInput();sfx('good');
 afterBattle(stage,clears,g.passage?.brief??prefs.brief)
}
function afterBattle(stage,clears,brief){
 const lines=A.battleLines(brief?TideStory:fullText,stage,true,g.elite,brief);
 const next=()=>{if(stage<2)startBattle(false,clears,g.passage);else{sfx('heart');returnWithHeart(clears)}};
 if(lines.length)say(lines,next,true,g.passage);
 else next()
}
function returnWithHeart(clears){
  if(g.passage?.step!=='battleHeart')stopAt('battleHeart',{n:3});
  panel('锈潮号停摆 · 排污停止','heart',row('heart','得到第四件渔具 · 潮汐之心',cueText('按住空格，蓄满后潮波会自动卷起沿途碎网。轻点也能放，按 Q 换回普通渔具。','按住出招，蓄满后潮波会自动卷起沿途碎网。轻点也能放，点渔具换回普通装备。'))+
   '<p>海龟已把证据带回码头。回航前，试试这股潮水的力量。</p>'+
   actLine(action('试用潮汐之心',()=>{harborReturn();submerge()}),action('先靠岸',harborReturn,'blue'),battleBrief(clears,()=>returnWithHeart(clears),'返回领奖')),harborReturn,true)
}

const routes={
 A:{title:'一条鱼，两碗面',icon:'bowl',act:'再摆一副碗筷',desc:'明天照常开灶，等下一位客人。'},
 B:{title:'远方的回信',icon:'turtle',act:'投递第一封信',desc:'和海龟邮差一道，去找失联的渡口。'},
 C:{title:'第一声汽笛',icon:'anchor',act:'鸣笛，第一队出港',desc:'带上街坊，把自家的湾一寸寸清回来。'}
};
function feast(resume=null){
 if(!g.heart||!g.trial||g.feast)return;
 const brief=resume?.brief??prefs.brief,table=brief?TideStory:fullText;
 TidePaint.image('banquet');
 const guests=A.tableTalk(g,P,H),options={brief};
 function invitations(){
  markScene('5.1');markScene('5.2');
  const lines=A.lineGroup(table,'5.3'),mark=stopAt('invite',options);
  const finish=()=>{markScene('5.3');g.feast=true;P.log(g,'老摊主坐下吃了你煮的面');chooseEnding()};
  const onward=()=>say(lines,finish,true,mark);
  const pages=A.pages(lines),[who,text]=pages[0];
  const next=()=>{if(pages.length<2){finish();return}mark.page=1;save();onward()};
  const chat=()=>playShort('5C',()=>A.inviteChoices(g,NN)?invitations():next(),'invite');
  if(mark.side?.id==='5C'){chat();return}
  if(!A.inviteChoices(g,NN)){onward();return}
  cue={id:'5.3',plate:'banquet',clock:0,still:prefs.steady};
  sayChoice({who,text,aria:'散席前的邀请',back:next,options:[
   {label:brief?'听大家说下去':'听邮差说下去',run:next},
   {label:'和老摊主再聊一句',sub:'街坊小剧场 · 退休宣言',tone:'teal',run:chat}
  ]});
  overlay.querySelectorAll('.dlg-choice')[1].setAttribute('aria-keyshortcuts','K')
 }
 function noodles(){lineAt('noodles',A.lineGroup(table,'5.2'),invitations,options)}
 function serve(){
  stopAt('dish',options);
  sceneStep({title:'长桌宴　·　3 / 3',label:'端上热鱼面',icon:'dish0',x:36,y:44,text:'今晚换你把面端到他面前。',stage:{id:'5.1',index:3,phase:'meal'},
   next:()=>{sfx('bowl');noodles()}})
 }
 function takeBowl(){
  stopAt('bowl',options);
  sceneStep({title:'长桌宴　·　2 / 3',label:'取下蓝边碗',icon:'bowl',x:78,y:14.8,text:'货架顶上的那只碗，也缺了一个小月牙。',stage:{id:'5.1',index:3,phase:'reach'},
   next:()=>{sfx('bell');serve()}})
 }
 function owner(){lineAt('owner',A.lineGroup(table,'5.1',1),takeBowl,options)}
 function apron(){
  stopAt('apron',options);
  sceneStep({title:'长桌宴　·　1 / 3',label:'解下围裙',icon:'bowl',x:61,y:19.8,text:'老摊主还想回去添汤。请他坐下来。',stage:{id:'5.1',index:0},next:owner})
 }
 function seat(){tableHost=null;lineAt('sit',A.lineGroup(table,'5.1',0,1),apron,options)}
 function talk(o){
  if(!o)return visit();
  const ids=o.keys.filter(k=>!g.said.includes(k));
  if(!ids.length)return visit();
  if(!tableHost)tableHost={x:o.x-38,y:231,dir:1,kind:'guests'};
  dismiss();
  lineAt('talk',ids.flatMap(k=>A.lineGroup(table,k)),()=>{ids.forEach(markScene);visit()},{brief,n:guests.indexOf(o)})
 }
 function visit(){
  dismiss();
  const {open:openGuests,plays,first,greeted,total}=A.tableVisit(g,guests,NN);
  const mark=stopAt('guests',options);
  if(mark.side){
   tableHost={x:mark.side.id==='5A'?253:500,y:231,dir:1,kind:'guests'};
   playShort(mark.side.id,visit,'table');return
  }
  // 同一桌上的人可以按任意顺序拜访。跳过寒暄也能直接请老摊主入座。
  const proceed=()=>{dismiss();seat()};
  clearInput();layer('panel');
  const headline=first?'和大家打个招呼':plays.length?'还可以去桌边看看':'大家都到齐了';
  const path=stageWalk=TideWalk.make('guests',[tableHost?.x??338,231],{steady:prefs.steady});
  tableHost=path.actor;
  const meet=o=>{
   path.stepTo(o.x-38,231,()=>{path.actor.dir=1;talk(o)})
  };
  onNext=first?()=>meet(path.focus(openGuests)):proceed;onEscape=proceed;
  path.click=(x,y)=>{
   const person=y>=147&&y<218?openGuests.find(o=>Math.abs(o.x-x)<=31):null;
   if(person)meet(person);else path.stepTo(x,231)
  };
  const labels=guests.map((o,i)=>{
   const active=openGuests.includes(o),left=o.x/6.4,top=[31,41,42,41][i];
   const name=active?action(o.label,()=>meet(o),o===first?'gold':'teal'):'<b>✓ '+o.label+'</b>';
   return '<div class="guest-spot" data-guest="'+i+'" style="left:'+left+'%;top:'+top+'%">'+name+'<i></i></div>'
  }).join('');
  const prompt=first?cueText('左右走到客人面前按 E，或直接点名字。按 Esc 请老摊主入座。','点名字和大家打招呼。随时可请老摊主入座。'):
   cueText((plays.length?'可先点桌边小剧场，或按 Tab 选择。':'')+'按 E 请老摊主入座。',
    (plays.length?'还可以看桌边小剧场。':'')+'点「请老摊主入座」继续。');
  overlay.innerHTML='<div class="tour at-table"><b>长桌宴　·　'+headline+'　'+greeted+' / '+total+'</b>'+labels+
   '<div class="tour-nav">'+action('请老摊主入座',proceed,first?'blue':'gold')+plays.map(k=>action(NN.notes[k][3],()=>{
    path.stepTo(k==='5A'?253:500,231,()=>{path.actor.dir=1;playShort(k,visit,'table')})
   },'teal')).join('')+'</div><div class="tour-sub">'+prompt+'</div></div>';
  const spots=[...overlay.querySelectorAll('[data-guest]')];
  let selected=first;
  path.highlight=()=>{
   const who=path.focus(openGuests);if(who===selected)return;
   selected=who;
   spots.forEach((el,i)=>{
    const b=el.querySelector('button');
    if(b){b.classList.toggle('gold',guests[i]===who);b.classList.toggle('teal',guests[i]!==who)}
   })
  };
  sprites(overlay)
 }
 function briefMeal(){
  const ids=P.feastDetails(g);ids.forEach(markScene);
  lineAt('briefMeal',[...ids.flatMap(k=>table[k]),...table['5.2']],invitations,options)
 }
 function briefSeat(){lineAt('briefSeat',table['5.1'],briefMeal,options)}
 function beginFeast(){
  P.evening(g,'night');festive=true;dismiss();fade();sfx('bell');
  if(brief)briefSeat();else visit()
 }
 if(resume){
  festive=true;dirty();
  const show={guests:visit,talk:()=>talk(guests[resume.n]),sit:seat,apron,owner,bowl:takeBowl,dish:serve,noodles,invite:invitations,briefSeat,briefMeal};
  show[resume.step]();return
 }
 panel('一条鱼，两碗面','bowl','<p>老摊主袖口还沾着面粉。码头上摆满了小方桌，就差你把它们拼到一块儿。</p>'+
  actLine(action('拼起长桌，请他坐下',beginFeast),action('晚点再来',dismiss,'blue')),dismiss,true)
}
function chooseEnding(resume=null){
 if(!g.feast||!g.heart)return;
 tableHost=null;
 if(g.route&&!replayFrom)replayFrom={period:g.period,x:g.x,zone:portZone,arrival:!!movie};
 festive=true;movie=null;g.period='night';dirty();
 stopAt('choice',{brief:resume?.brief??prefs.brief});
 const opts=Object.entries(routes).map(([k,v])=>({
  label:P.routes[k]+' · '+v.title+(g.endings.includes(k)?'（已经历）':''),
  sub:v.desc,
  tone:k==='B'?'teal':k==='C'?'blue':'gold',
  run:()=>ending(k)
 }));
 if(g.route)opts.push({label:'先回码头',tone:'blue',run:restoreReplay});
 sayChoice({
  who:'老摊主',
  text:'宴席散了，海风把灯影吹到桌上。明天，你想去哪儿？',
  aria:'散席之后',
  back:g.route?restoreReplay:null,
  options:opts
 })
}
function ending(k,resume=null){
 if(!Object.hasOwn(routes,k)||!g.feast||!g.heart)return;
 movie={route:k,start:gameTime,finalAt:null,steady:prefs.steady,began:gameTime,line:-1,lines:1,waiting:false};festive=false;dismiss();fade();
 const v=routes[k],brief=resume?.brief??prefs.brief,options={route:k,brief};
 function button(){
  movie.waiting=true;movie.began=gameTime;stopAt('lastButton',options);
  clearInput();layer('panel');onNext=null;onEscape=null;
  overlay.innerHTML='<div class="cinema"><div class="last-action">'+action(icon(v.icon)+v.act,()=>lastAction(k),'gold')+'</div></div>';sprites(overlay);
  overlay.querySelector('.last-action button').focus({preventScroll:true})
 }
 if(resume?.step==='lastButton')button();
 else lineAt('lastTalk',(brief?TideStory:fullText)[k],button,options,false)
}
function lastAction(k){
 if(!movie||movie.route!==k||movie.finalAt!=null||!P.finish(g,k))return;
 P.log(g,'归宿 · '+P.routes[k]);
 showEnding(k)
}
// 结局动作只执行一次。字幕、片尾和返回码头分别续接，重温结束还原原有时段。
function showEnding(k,resume=null){
 const brief=resume?.brief??g.passage?.brief??prefs.brief,options={route:k,brief};
 const {title,icon:ic}=routes[k];
 if(resume)movie={route:k,start:gameTime,finalAt:null,steady:prefs.steady,began:gameTime,line:-1,lines:1,waiting:false};
 const active=movie;
 festive=false;clearInput();layer('panel');onEscape=null;onNext=null;onPrev=null;
 if(k==='A')TidePaint.image('counter');
 const plan=TideEpilogue.script(k,(brief?TideStory:fullText)[k+'-落幕'],brief);
 const offset=TideEpilogue.start(plan,resume?.page,resume?.step==='credits',resume?.elapsedMs);
 active.finalAt=gameTime-offset;active.plan=plan;
 let previous=resume?offset:-1,screen='';
 function advance(){
  if(movie!==active)return;
  const elapsed=Math.max(offset,gameTime-active.finalAt);
  const frame=active.beat=TideEpilogue.sample(plan,elapsed);
  for(const kind of TideEpilogue.sounds(plan,previous,elapsed))sfx(kind);
  previous=elapsed;
  if(frame.phase==='done'){active.advance=null;credits();return}
  const key=frame.phase+(frame.label?.i??'');
  if(screen===key){
   const shot=overlay.querySelector('.cinema');
   if(shot&&shot.getAttribute('aria-label')!==frame.action)shot.setAttribute('aria-label',frame.action);
   return
  }
  screen=key;
  const mark=g.passage;
  if(mark?.step==='caption'&&mark.route===k){
   mark.elapsedMs=Math.ceil(elapsed*1000);
   if(frame.label)mark.page=frame.label.i;
   save()
  }
  if(!frame.label){
   overlay.innerHTML='<div class="cinema" role="img" aria-label="'+esc(frame.action)+'" data-shot="'+frame.phase+'"></div>';return
  }
  const {name,text}=frame.label;
  overlay.innerHTML='<div class="cinema" role="group" aria-label="'+esc(frame.action)+'"><p class="caption" role="status" aria-live="polite">'+(name!=='旁白'?'<b>'+esc(name)+'　</b>':'')+esc(text)+'</p></div>'
 }
 function credits(){
  stopAt('credits',options);
  if(!resume||resume.step!=='credits')sfx('bell');
  active.afterword=k==='A';
  overlay.innerHTML='<div class="credits'+(k==='A'?' counter-card':'')+'"><section><span>归宿 '+k+'　／　'+P.routes[k]+'</span>'+icon(ic)+'<h2>'+title+'</h2>'+
   '<p>潮汐夜市</p><small>故事　Gemini　　游戏制作　Codex</small>'+
   '<div class="creditActions">'+action('继续经营',resumeLife)+action('重温散席',chooseEnding,'teal')+'</div>'+
   '<small>'+(review?'分章试玩 · 刷新重置':persistent?'已保存':'本页进度')+'　·　已见归宿 '+g.endings.length+' / 3</small></section></div>';
  sprites(overlay);onEscape=resumeLife;overlay.querySelector('.creditActions button').focus({preventScroll:true})
 }
 if(resume?.step!=='credits')stopAt('caption',options);
 active.advance=advance;advance()
}
function restoreReplay(){
 if(replayFrom?.arrival){resumeLife();return}
 movie=null;festive=false;g.passage=null;
 if(replayFrom){g.period=replayFrom.period;g.x=replayFrom.x;portZone=replayFrom.zone||'market';replayFrom=null}
 dismiss();save();fade()
}
function resumeLife(){
 movie=null;festive=false;dir=1;g.passage=null;
 const message=()=>toast('按 N 接差事，M 看海图，按 J 到归宿页重温散席。',3600);
 if(replayFrom&&!replayFrom.arrival){restoreReplay();message();return}
 replayFrom=null;portZone='market';g.x=SP.defaultX(portZone,'shop');morning(()=>{P.log(g,'潮起又潮落 · '+P.routes[g.route]);save();message()})
}

// 群岛海图和委托簿共用同一份进度。支线只改变委托记录，不替玩家选择归宿。
let chartPoint=-1;
function coastDesk(back=dismiss,focus='D'){
 if(mode!=='harbor'||!E.open(g,focus))return;
 const zone=E.survey(g,focus),log=g.coast[focus],departure=E.forecast(g,focus),upcoming=departure.water;
 const cards=E.zones.map(z=>{
  const record=E.survey(g,z);
  const picture='<canvas data-sea="'+z+'" width="320" height="103"></canvas>';
  const text=record?(record.full?'✓ 鱼群回游':'已清 '+record.fixed.length+' / '+record.n):'随'+P.routes[z]+'开放';
  return action(picture+'<b>'+E.tags[z]+'</b><em>'+text+'</em>',()=>coastDesk(back,z),'sea-tab '+(focus===z?'current':''),!record)
 }).join('');
 const reviewTrace=g.traces[focus]?action('上次航迹',()=>showTrace(g.traces[focus],focus,()=>coastDesk(back,focus),'port'),'blue log-history'):'';
 const seen=zone.fixed,complete=zone.full,drift=zone.loose.length-zone.taken.length;
 const line=E.sites[focus].map((p,i)=>'<span class="'+(seen.includes(i)?'clean':'')+'">'+(seen.includes(i)?'✓':'□')+' '+N.meters({y:p[1]})+' 米</span>').join('');
 const group=complete&&!!g.sold;
 const record=group?TideLens.collection(g.photos)[focus]:null;
 const state=complete?'鱼群已回游'+(log.first?' · 第 '+log.first+' 天清完':''):zone.pressure?'水色发灰 · 浅层银鳞减少':'回收废网、塑料瓶，鱼群会回来';
 const catchLine=log.caught.map((n,i)=>'<span>'+icon('fish'+i)+P.fish[i]+' × '+n+'</span>').join('');
 const chase=()=>toWater({migration:true});
 const followButton=group?action(TideMigration.routes[focus].name+'回游 · '+(departure.later?'明早':'')+'跟拍',chase,'teal return-track'):'';
 const details='<div class="sea-data"><div><b>'+V.regions[focus]+'　固定点 '+seen.length+' / '+zone.n+'</b><span>'+state+'</span>'+followButton+'</div>'+ 
   '<div class="sea-spots">'+line+'</div><div><span>本区下潜 '+log.trips+' 次　最深 '+log.maxDepth+' 米</span><span>今日漂来 '+zone.loose.length+' 件　剩 '+drift+' 件</span></div><div class="sea-catch">'+catchLine+reviewTrace+'</div></div>';
 const toWater=(target=-1)=>{dismiss();submerge(focus,target)};
 const when=departure.later?'明早':'现在';
 const seaNote='第 '+departure.day+' 天　·　'+when+'出海　·　'+departure.weather+'　　'+(E.fishNote(g,departure,P.fish)||(departure.later?'新漂来 '+upcoming.loose.length+' 件':'固定点还剩 '+(upcoming.n-upcoming.fixed.length)+' 件'));
 const call=group?(record?'已留六尾合影 '+record.mag+'×':'六尾一起入镜')+' · V 跟游，等队形靠拢按 C，E 放大。':'水下按 X 排路线，固定点清完不会复原。回港更新渔获，只记亲手捕的鱼。';
 const next=upcoming.more?action((departure.later?'明早清理':'下潜清理')+' · '+upcoming.more+' 件',()=>toWater(-2)):action((departure.later?'明早':'去')+'看回游鱼群',group?chase:()=>toWater());
 panel('海域手记','shell','<div class="sea-tabs">'+cards+'</div>'+details+
  hint(seaNote+'<br>'+call)+
  actLine(next,...(upcoming.more?[action(departure.later?'明早自由下潜':'自由下潜',()=>toWater(),'teal')]:[]),...(g.route?[action('鱼灯引路 F',()=>guideBoard(()=>coastDesk(back,focus)),'teal')]:[]),action('采集蓝图',()=>driftBook(focus,()=>coastDesk(back,focus)),'blue'),action('返回',back,'blue')),back,true);
 for(const pic of overlay.querySelectorAll('[data-sea]')){
  const img=waters[pic.dataset.sea];
  const draw=()=>{
   const ctx=pic.getContext('2d'),w=img.naturalWidth,h=img.naturalHeight;
   if(!w||!h)return;
   ctx.drawImage(img,0,Math.floor(h*(pic.dataset.sea==='D'?.19:.26)),w,Math.floor(w*103/320),0,0,320,103);
   const fade=ctx.createLinearGradient(0,0,0,103);fade.addColorStop(0,'#1430511a');fade.addColorStop(1,'#0d1834ee');
   ctx.fillStyle=fade;ctx.fillRect(0,0,320,103)
  };
  if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true})
 }
}
function chart(back=dismiss){
 if(mode!=='harbor'||g.sold<2)return;
 dismiss();layer('panel');onEscape=back;chartPoint=-1;
 const mark=(id,label,ic,x,y)=>{
  const unlocked=id==='D'||g.endings.includes(id),n=V.priority(g,id).filter(k=>['mail','ready','offer','taken'].includes(V.status(g,k))).length;
  return '<div class="mapspot" data-zone="'+id+'" style="left:'+x+'%;top:'+y+'%">'+action(icon(ic)+'<span>'+label+(unlocked&&n?' <b>'+n+'</b>':'')+'</span>',()=>board(id),!unlocked?'blue':id==='D'?'gold':'teal')+'</div>'
 };
 const badges=V.badges(g);
 overlay.innerHTML='<section class="seamap" role="dialog" aria-modal="true" aria-label="群岛海图"><canvas id="routeChart" width="640" height="360"></canvas>'+
  '<header>'+icon('anchor')+'群岛海图<span>第 '+g.day+' 天 · 回信 '+badges.mail+' 封</span></header><button class="close" data-cmd="back" aria-label="关闭海图">'+icon('close')+'</button>'+
  mark('D','浮桥夜市','lamp',21,48)+mark('A','红棚小摊','bowl',26,83)+mark('B','邮灯站','turtle',55,11)+mark('C','珊瑚湾','anchor',82,50)+
  '<footer>'+(g.route?action('今日差事',daily,'gold'):'')+action('海域手记',()=>coastDesk(chart),'teal')+action('下潜 · 旧街',()=>go('dive'),'blue')+action('回到码头',dismiss,'teal')+'</footer>'+
  '<small>点击地标查看委托　·　已回访 '+badges.read+' / 12</small></section>';
 sprites(overlay);dialogFocus();
 for(const p of overlay.querySelectorAll('.mapspot')){
  const glow=()=>{chartPoint=['B','C'].indexOf(p.dataset.zone)};
  p.onpointerenter=glow;p.onfocusin=glow;p.onpointerleave=()=>{chartPoint=-1}
 }
}
// 回信册保留原信和另一种回信的区别，选哪一边都不会再次执行委托。
function lettersButton(back){
 const count=TideMail.collected(g).length;
 return count?action('回信册 '+count,()=>letterShelf(back),'teal open-letters'):''
}
function letterShelf(back,focus=''){
 const list=TideMail.collected(g);
 if(!list.length)return back();
 const groups=Object.keys(V.groups).map(group=>{
  const cards=V.ids.filter(id=>id[0]===group).map(id=>{
   const q=TideMail.read(g,id);
   if(!q)return '<div class="unsealed">'+icon('book')+'<span>'+(V.status(g,id)==='mail'?'有信未拆':'待收信')+'</span></div>';
   return action('<canvas width="128" height="144" data-envelope="'+id+'" aria-hidden="true"></canvas><span>'+esc(q.title)+'<small>'+esc(q.sender)+'　·　已读</small></span>',()=>envelope(id,back),'letter-piece')
  }).join('');
  return '<section><h3>'+esc(V.groups[group])+'</h3>'+cards+'</section>'
 }).join('');
 panel('回信册　·　'+list.length+' / '+V.ids.length,'book','<div class="letter-shelf">'+groups+'</div>'+
  '<div class="letter-base"><span>拆过的信会留在这里。可以试试另一种回答，原信和报酬都保留。</span>'+action('返回',back,'teal')+'</div>',back,true);
 for(const image of overlay.querySelectorAll('[data-envelope]')){
  TideMail.miniature(image,image.dataset.envelope);
  if(image.dataset.envelope===focus)image.closest('button').focus({preventScroll:true})
 }
}
function envelope(id,back,alt=false){
 const q=TideMail.read(g,id,alt);
 if(!q)return letterShelf(back);
 const again=()=>envelope(id,back,alt),close=()=>letterShelf(back,id);
 const options=q.choices.map((text,i)=>action('<small>'+(i?'假如那天':'原来我说')+'</small>'+esc(text),()=>envelope(id,back,!!i),i===+alt?'gold picked':'blue')).join('');
 const line=([who,words])=>'<div><b>'+esc(who)+'</b><span>'+esc(words)+'</span></div>';
 const intro='<aside><canvas width="128" height="144" data-stamp aria-hidden="true"></canvas><b>'+esc(q.set)+'</b><small>'+esc(q.site)+'　·　第 '+q.day+' 天交付</small></aside>';
 const text='<section><div class="paper-scene">'+q.lines.slice(0,2).map(line).join('')+'</div><div class="letter-answers">'+options+'</div>'+
  '<div class="paper-scene">'+line(q.lines[3])+'</div><div class="day-after"><small>'+(alt?'另一种回信 · 只看不改':'收到的原信')+'　/　'+esc(q.lines[4][0])+'</small><p>'+esc(q.lines[4][1])+'</p></div></section>';
 panel('回信册　·　'+q.title,'book','<div class="letter-paper'+(alt?' imagined':'')+'">'+intro+text+'</div>'+
  '<div class="letter-foot">'+action('‹ 上一封',()=>envelope(q.previous,back),'blue',q.count<2)+'<span>'+(q.index+1)+' / '+q.count+'</span>'+
  action('下一封 ›',()=>envelope(q.next,back),'blue',q.count<2)+
  action('重听对话',()=>{dismiss();say(q.lines,again)},'teal')+action('保存信件图',()=>TideMail.exportCard(q,toast),'teal')+action('回到信册',close,'blue')+'</div>',close,true);
 TideMail.miniature(overlay.querySelector('[data-stamp]'),id);
 for(const o of overlay.querySelectorAll('.letter-answers button'))o.setAttribute('aria-pressed',String(o.classList.contains('picked')))
}

function board(group=V.priority(g)[0]?.[0]||'D',returnTo=dismiss){
 if(mode!=='harbor'||g.sold<2)return;
 const canVisit=group==='D'||g.endings.includes(group);
 const tabs=Object.entries(V.groups).map(([k,name])=>{
  const mails=V.priority(g,k).filter(id=>V.status(g,id)==='mail').length;
  return action(name+(mails?' · '+mails:''),()=>board(k,returnTo),group===k?'teal current':'blue')
 }).join('');
 const lockText=id=>!canVisit?'散席后选「'+P.routes[group]+'」即可接取':group==='D'?(id==='D2'?'先在红棚摊招待一位客人':'和旧街 10 米深处的海王说话'):'读完《'+V.entries[group+(Number(id[1])-1)].title+'》的回信';
 let body='<div class="jobtabs">'+tabs+'</div>';
 for(const id of V.ids.filter(id=>id.startsWith(group))){
  const q=V.entries[id],s=V.status(g,id),track=g.jobs.pin===id;
  const label={locked:'待解锁',offer:'听一听',taken:'去办',ready:'交委托',done:'等回信',mail:'拆信',read:'回顾'}[s];
  const desc=s==='locked'?lockText(id):s==='offer'?q.client+' · '+V.routeHint(g,id,P)+'　+'+q.fee:V.routeHint(g,id,P);
  body+=row(q.icon,(track?'<span class="em">◆ </span>':'')+esc(q.title),esc(desc),
   action(label,()=>inspectJob(id,returnTo),['offer','ready','mail'].includes(s)?'gold':s==='taken'?'teal':'blue',s==='locked'))
 }
 body+=hint(canVisit?'可以同时接下多份委托。交付后在老屋过夜，次日拆信。':'三种归宿均可自由选择。重温散席时，已接的委托和回信会保留。');
 body+=actLine(action('群岛海图',chart,'blue'),...(canVisit&&['B','C'].includes(group)?[action((E.overnight(g)?'明早前往':'前往')+V.regions[group],()=>embark(group),'teal')]:[]),
 ...(!canVisit&&g.route?[action('重温散席',chooseEnding,'teal')]:[]),...(canVisit&&g.route&&group!=='D'?[action(group==='A'?'今日差事':'驾驶快船',()=>dailyDetails(group),'teal')]:[]),action(returnTo===dismiss?'回到码头':returnTo===enterHome?'回到老屋':'返回旅程',returnTo,'blue'),lettersButton(()=>board(group,returnTo)));
 panel('委托簿 · '+V.groups[group],group==='B'?'turtle':group==='C'?'anchor':'book',body,returnTo,true)
}
function inspectJob(id,returnTo=dismiss,fromList=false){
 const q=V.entries[id],s=V.status(g,id),back=fromList?returnTo:()=>board(q.group,returnTo);
 if(s==='locked')return;
 if(s==='mail'){
  const line=V.letter(g,id);P.log(g,'读过《'+q.title+'》的回信');save();sfx('stamp');dismiss();
  say([line],back);return
 }
 if(s==='ready')return giveJob(id,returnTo,fromList);
 if(s==='read'){dismiss();say(V.sequence(g,id),back);return}
 if(s==='done'){
  panel(q.title,q.icon,'<p>委托已经办妥。天亮后再来看看。</p>'+actLine(action('去老屋',()=>go('house')),action('重读委托',()=>say(V.sequence(g,id),back),'teal'),action('返回',back,'blue')),back);return
 }
 function detail(){
  const receiver=q.client+'　·　酬金 '+q.fee+' 枚';
  let body=row(q.icon,receiver,esc(V.routeHint(g,id,P)));
  if(s==='offer'){
   body+='<p>你打算怎么答？</p>'+actLine(...q.options.map((o,i)=>action(esc(o.text),()=>{
    if(!V.take(g,id,i))return back();
    P.log(g,'接下《'+q.title+'》 · '+o.text);save();sfx('stamp');inspectJob(id,returnTo,fromList)
   },i?'teal':'gold')))+actLine(action('先不接',back,'blue'))
  }else{
   const ready=V.status(g,id)==='ready',cook=q.dish!=null,prep=g.prep?.[id],canCook=cook&&(prep?g.stock[prep.fish]>0:sum()>0);
   const direct=()=>{V.tag(g,id);save();if(ready)giveJob(id,returnTo,fromList);else if(q.target)embark(V.region(id));else if(canCook)orderDish(q.dish,false,id,false,null,fromList?returnTo:null);else if(prep)provisionDesk(detail);else go('dive')};
   const label=ready?'交委托':q.target?(E.overnight(g)?'明早出发 · ':'出发 · ')+V.regions[V.region(id)]:canCook?'掌勺 · '+P.food[q.dish]:prep?'备菜单':E.overnight(g)?'明早下海备货':'下海备货';
   body+='<p class="em">你答应了「'+esc(q.options[g.jobs.events[id].pick].text)+'」。</p>'+
    (cook?hint('菜价照收，送到后另付酬金。'+(prep?'登记'+P.fish[prep.fish]+'一尾，家中 '+g.stock[prep.fish]+' 尾。':canCook?'':'还差一条鱼。')):q.target?hint('靠近闪光标记，按空格或点出招，返港后交差。'):'')+
    actLine(action(label,direct),action('稍后再办',back,'blue'),...(cook?[action(prep?'改留鱼':'做菜留鱼',()=>reserveFish(id,detail),'teal')]:[]))
  }
  panel(q.title,q.icon,body,back,true)
 }
 if(s==='offer'){dismiss();say(q.opening,detail)}else detail()
}
function giveJob(id,returnTo=dismiss,fromList=false,approved=false){
 const q=V.entries[id],back=fromList?returnTo:()=>board(q.group,returnTo);
 if(!approved&&q.fish!=null&&V.status(g,id)==='ready'){
  const prop=TideProvision.shared(g,q.fish,'cargo',id);
  if(prop){
   const text='交给'+q.client+' '+q.n+' 尾'+P.fish[q.fish]+'可收 '+q.fee+' 枚。家中 '+prop.home+' 尾，交完剩 '+prop.left+' 尾。其他单共要 '+prop.others+' 尾，还缺 '+prop.missing+' 尾。';
   fishWarning(q.fish,'交鱼前核对预订',text,'交 '+q.n+' 尾',()=>giveJob(id,returnTo,fromList,true),back);
   return
  }
 }
 const line=V.deliver(g,id);
 if(!line)return back();
 P.log(g,'完成《'+q.title+'》，酬金 '+q.fee+' 枚');save();dismiss();sfx('coin');
 say([line],()=>{back();toast('收到 '+q.fee+' 枚 · 明早来看回信')})
}
function embark(zone){
 if(zone!=='D'&&!g.endings.includes(zone))return;
 dismiss();submerge(zone)
}

// 今日差事属于已走过的归宿。重温过后，其他航线的奖章、报纸、委托都保留。
function daily(returnTo=dismiss){
 if(!g.route||mode!=='harbor')return;
 let body='<div class="todo-hint"><span>第 '+g.day+' 天　·　今天想接哪一班？</span>'+action(cueText('今日清单 O','今日清单'),()=>agenda('now',0,()=>daily(returnTo)),'blue')+'</div>';
 const q=TideStreet.offer(g);
 body+=row('lamp',q.title,q.done?'今日已记下 · 可回看':'港口小事 · '+q.site,action(q.done?'看小事簿':'去看看',()=>streetBook(()=>daily(returnTo)),q.done?'blue':'teal'));
 for(const k of L.routes){
  const open=L.isOpen(g,k),d=L.descriptions[k],r=g.paper[k],paid=L.paid(g,k);
  const job=k==='A'&&open&&!paid?L.menu(g,P):null;
  const task=job?job.plate+' · '+(job.fav==='light'?'清淡':'香辣'):k==='B'?'接住邮袋，开盾避礁':'拉网清湾，避开暗礁';
  const receipt=k==='A'?'头盘 '+r.last+' 星':r.last+' '+d.item+'　+'+L.pay(k,r.last)+' 枚';
  const desc=!open?'重温散席，选「'+P.routes[k]+'」后可参加。':
   (paid?'已结算 · '+receipt:task)+'　·　完成 '+r.count+' 次';
  body+=row(d.icon,d.name,desc,action(open?paid?(k==='A'?'看晚报':'再跑一趟'):k==='A'?'接单':'出航':'重温散席',()=>open?paid&&k==='A'?readDaily(k):dailyDetails(k):chooseEnding(),!open?'blue':paid?'teal':'gold'))
 }
 const count=L.routes.reduce((n,k)=>n+L.news(g,k).length,0);
 body+=hint('每天每班首次达标，收取报酬并解锁当晚故事。重跑可更新纪录。老屋过夜后换班。')+
  actLine(action('码头晚报 · '+count+' / 18',()=>readDaily(g.route),'teal'),action('去老屋',()=>go('house'),'blue'),action(returnTo===dismiss?'回到码头':'返回旅程',returnTo,'blue'));
 panel('今日差事','book',body,returnTo,true)
}
function readDaily(group,back=daily){
 if(!L.isOpen(g,group))return;
 const list=L.news(g,group),d=L.descriptions[group],r=g.paper[group];
 let body='<div class="jobtabs">'+g.endings.map(k=>action(L.descriptions[k].title,()=>readDaily(k,back),k===group?'teal current':'blue')).join('')+'</div>';
 body+='<p>累计 '+r.count+' 班　·　星章 '+r.stars+' 枚　·　'+(group==='A'?'头盘最高 '+r.best+' 星':'单趟最高 '+r.best+' / 14　·　累计 '+r.collected+' '+d.item)+'</p>';
 if(!list.length)body+=row(d.icon,'今天的版面还空着','完成一班「'+d.name+'」，翻开码头的第一期晚报。',action('去看看',()=>dailyDetails(group)));
 else body+='<div class="news-grid">'+list.map(({name},i)=>action('<canvas class="news-cut" aria-hidden="true" width="64" height="48"></canvas>'+'<span>'+esc(name)+'<small>第 '+(r.count-i)+' 期 · 读报</small></span>',()=>{dismiss();say(L.pages(g,group,i),()=>readDaily(group,back))},!i?'gold':'teal')).join('')+'</div>';
 body+=hint('每个归宿有六篇小故事。最新一期在最前面。')+actLine(action(back===daily?'今日差事':'返回清单',back,'teal'),...chartLink(group,()=>readDaily(group,back),'返回晚报'),action('回到码头',dismiss,'blue'));
 panel('码头晚报 · '+d.title,'book',body,back,true);
 overlay.querySelectorAll('.news-cut').forEach((canvas,i)=>TideGazetteArt.cut(canvas.getContext('2d'),L.issue(g,group,i).key))
}
function cookHeadline(back,preferred=-1){
 const C=TideCookbook,UI=TideCookbookUI,v=C.headline(g,preferred);
 if(mode!=='harbor'||!v)return;
 const {i,fish,guest,ready}=v;
 const again=()=>cookHeadline(back,fish);
 const choose=()=>cookHeadline(back,(fish+1)%4);
 const find=()=>schoolBook(fish,'D',again);
 const start=()=>{
  if(!C.headline(g,fish)?.ready)return again();
  orderDish(i,false,'',true,null,back===daily?null:back,fish)
 };
 function rehearse(){
  runKitchen(i,fish,guest,again,result=>{
   const receipt=C.previewHeadline(g,fish,result);if(!receipt)return back();
   const {matched,bill,rating,payment,total,missed}=receipt;
   const tips=(!matched?'这位客人要'+(guest.fav==='light'?'清淡':'香辣')+'。':'')+
    (result.quality<3?'等指针进绿区再'+TidePantryText.heating[i]+'。':'')+
    (missed?'还可以多拿 '+missed+' 枚。':'这份已经拿满。');
   const slip=TideMealReceipt.practice(result,bill,{dish:i,fish,client:guest.name,daily:payment});
   const show=()=>panel('头盘试做　·　'+v.name,'dish'+i,
    row('dish'+i,'当班 '+UI.star(rating)+'　'+(matched?'正合口味':'口味不同'),guest.name+'　·　'+P.fish[fish]+'　·　火候 '+result.quality+' 星')+
    receiptHeading('按这次表现可得 '+total+' 枚',slip,show)+'<p>菜钱 '+bill.earned+' 枚'+TideMealReceipt.includes(bill)+'　当班报酬 '+payment+' 枚</p><p>'+tips+'</p>'+
    hint('试做没有结账，鱼货和葱花都在。正式掌勺才能领取当班报酬。')+
    actLine(action('再试一次',rehearse),action('只练火候',()=>practiceHeat(i,fish,guest,again,rehearse),'blue'),action(ready?'正式掌勺':'查'+P.fish[fish],ready?start:find,'teal'),action('返回头盘',again,'blue')),again);
   show()
  });
  kitchen.querySelector('.kt-title').prepend('试做　')
 }
 const prep=g.prep?.A;
 const assign=()=>reserveFish('A',()=>cookHeadline(back,g.prep?.A?.fish??fish),fish);
 const plan=!ready&&prep?.fish===fish;
 const controls=actLine(action(ready?'开始掌勺':plan?'备菜单':E.overnight(g)?'明早备货':'下海备货',ready?start:plan?()=>provisionDesk(again):()=>go('dive')),
   action('先不接',back,'blue'),action('免费试做',rehearse,'teal'),
   ...(v.free?[action('换一种鱼',choose,'blue')]:[]),action('查'+P.fish[fish],find,'blue'),
   action(prep?'改留鱼':'做菜留鱼',assign,'blue prep-open'));
 panel('晚市头盘　·　第 '+g.day+' 天','dish'+i,UI.headline(g,v,icon,controls),back,true);
 UI.draw(overlay,v)
}

function chartLink(k,back,label){
 if(!g.paper[k]?.chart)return [];
 return [action('上次航线',()=>{
  const archive=L.lastChart(g,k);
  if(!archive)return back();
  pilotMap(k,back,archive.course,archive.log.slow,false,{...archive,label})
 },'teal')]
}
function dailyDetails(k,back=daily){
 if(!L.isOpen(g,k))return;
 const d=L.descriptions[k],r=g.paper[k],paid=L.paid(g,k);
 if(k==='A'){
  if(paid)return readDaily('A',back);
  return cookHeadline(back)
 }

 const clean=k==='C';
 panel(d.name,d.icon,'<div class="voy-preview '+k+'"><span>'+d.title+'　·　第 '+g.day+' 天</span></div>'+
  '<p>'+(clean?'接近废网自动回收。展开拖网还能收走旁边航道的废网，遇到红叉礁石要躲开。':'沿途接取邮袋，绕开红叉礁石。来不及变道时，开护盾挡住碰撞。')+'</p>'+
  '<p class="em">安全抵港　·　4 '+d.item+' 达标　/　8 '+d.item+' 两星　/　12 '+d.item+' 三星</p>'+
  hint(cueText('点水面选择航道，或按 ↑ ↓、数字 1 至 3。按空格','点水面选择航道，点下方按钮')+(clean?'展开拖网':'开启护盾')+'。船体耗尽可重试，鱼货和钱不受影响。')+
  hint(paid?'已按 '+r.last+' '+d.item+' 结算 '+L.pay(k,r.last)+' 枚。今日最佳 '+r.record+' / 14。重跑只更新纪录。':
   '首次达标按星级收 '+[4,8,12].map(n=>L.pay(k,n)).join(' / ')+' 枚。历史最佳 '+r.best+' / 14。')+
  actLine(action('扬帆出港',()=>startBoat(k)),action('慢速练航',()=>startBoat(k,true),'teal'),action('返回',back,'blue'),
   action('看航线',()=>pilotMap(k,()=>dailyDetails(k,back)),'teal'),...chartLink(k,()=>dailyDetails(k,back),'返回出航'))+hint('慢速全程也能结算，默认开启航道提示。'+cueText('航行时按 K 开关提示。','点上方「航道提示」开关。')+'点看航线可分段练习。'),back,true);
 const preview=overlay.querySelector('.voy-preview');preview.style.backgroundImage='url("'+seascapes[k].src+'")'
}
function sailingMap(){
 if(mode!=='sail'||!voyage?.state.active||modal)return;
 const s=voyage.state;
 pilotMap(s.route,dismiss,s.course,s.slow,true)
}
function pilotMap(k,back,previous=null,slow=false,live=false,archive=null,lesson=null){
 if(!L.isOpen(g,k)||k==='A')return;
 modalPlayer=TidePilotUI.open({panel,back,route:k,day:archive?.day??g.day,stamp:archive?.log.stamp??g.bonds.turtle.done,previous,bg:seascapes[k],sfx,slow,live,archive,lesson,steady:prefs.steady})
}
function startBoat(k,steady=false,hints=steady,mark=null){
 if(!L.isOpen(g,k)||k==='A')return;
 clearInput();mode='sail';scenery.className='';
 const opts={slow:steady,hints,still:prefs.steady,bg:seascapes[k],sound:sfx,onFinish:result=>endBoat(result,steady)};
 voyage=mark?TideSailLog.resume(g,mark,opts):TideSailLog.create(g,k,opts);
 dismiss();dirty();
 if(mark)boatWatch();
 else{save();sfx('bell');fade()}
}
function boatWatch(){
 if(mode!=='sail'||!voyage?.state.active)return;
 const s=voyage.state,k=s.route,clean=k==='C',d=L.descriptions[k],v=TidePilot.watch(s);
 const cells={water:'·',rock:'礁',miss:'漏',got:'收',mesh:'网',parcel:'袋'};
 const rowLine=(j,label)=>'<div class="sw-lane">'+label+
   v.columns.map(m=>'<span class="sw-'+m.cells[j]+'">'+cells[m.cells[j]]+'</span>').join('')+'</div>';
 const pick=j=>{voyage.shift(j);sailUI();boatWatch()};
 const helm=TidePilot.lanes.map((lane,j)=>rowLine(j,action((s.lane===j?'▶ ':'')+lane+'道',()=>pick(j),
   (s.lane===j?'gold':'blue')+' sw-dir'))).join('');
 const heads=v.columns.length?v.columns.map(m=>'<span>第 '+m.number+' 标</span>').join(''):'<span class="sw-pier">前方就是码头</span>';
 const banner='<section id="sailWatch"><div class="sw-summary"><b>'+Math.floor(s.progress*100)+'%　'+
  (s.slow?'慢速':s.stamp?'邮戳加速':'标准')+'</b><b>已收 '+s.score+' / 14 '+d.item+'</b><b>船体 '+s.hp+' / 4</b></div>'+
  '<div class="sw-mid"><div class="sw-chart"><div class="sw-lane sw-head"><b>选航道</b>'+heads+'</div>'+helm+'</div>'+
  '<div class="sw-stats"><b>'+v.course+'</b><span>'+v.skill+'</span><span>连收 '+s.chain+'　·　最高 '+s.combo+'</span>'+
  '<b>'+(L.paid(g,k)?'重跑只更新纪录':v.aim)+'</b></div></div></section>';
 const hintText=voyage.hints?TidePilot.signal(s,true).text:'已关闭航道提示';
 panel('接着航行 · '+d.name,d.icon,banner+
  hint(hintText+'。'+cueText('按 1 至 3 或点航道','点左侧航道')+'可预选，继续后才开船。')+
  actLine(action('继续航行',dismiss,'gold sw-go'),action(clean?'展网继续':'开盾继续',()=>{voyage.special();dismiss()},'teal',s.cooldown>0),
   action('看航线',()=>{dismiss();sailingMap()},'blue sw-map'),action('暂停菜单',menu,'blue')),dismiss,true);
 overlay.querySelectorAll('.sw-dir').forEach((button,j)=>{
  button.setAttribute('aria-pressed',String(s.lane===j));
  button.setAttribute('aria-keyshortcuts',String(j+1))
 });
 overlay.querySelector('.sw-go').focus({preventScroll:true})
}
function leaveBoat(after){
 g.passage=null;voyage=null;mode='harbor';dismiss();fade();save();if(after)after()
}
function sailHint(){
 if(!voyage?.state.active||mode!=='sail'||modal)return;
 voyage.hints=!voyage.hints;sailUI()
}
function sailUI(){
 if(!voyage)return;
 const s=voyage.state,clean=s.route==='C',d=L.descriptions[s.route];
 if(seenUI!=='sail'){
  hud.innerHTML='<div class="mission air"><div><span class="sub"><span>'+d.name+'</span><span id="sailpct"></span></span><span class="meter"><i id="sailfill"></i></span></div></div>'+
  '<div class="corner"><span class="badge">'+icon(d.icon)+'<span id="sailcount"></span></span><span class="badge">'+icon('heart')+'<span id="hull"></span></span><button class="action gold home-btn" data-cmd="gohome" title="靠岸回家 · Shift+H / Home">'+icon('lamp')+'回家</button>'+tool('menu','pause','暂停')+'</div>'+
  '<button class="hotkey helm" data-cmd="sailHint" aria-label="航道提示" aria-keyshortcuts="K" id="sailHint"><span id="sailTurn"></span>'+key('K')+'</button>'+
  '<div class="sailflash" id="sailalert"></div>'+
  '<div class="dock"><button class="hotkey" data-cmd="topLane">↑ 上移</button><button class="action gold" data-cmd="sailSkill">'+key('空格')+'<span id="sailaction"></span></button><button class="hotkey" data-cmd="lowLane">↓ 下移</button></div>'+
  '<button class="mini left" data-cmd="sailingMap">航线图 '+key('M')+'　·　4 '+d.item+' 达标</button>'+(prefs.compact?'':'<button class="mini" data-cmd="menu">暂停</button>');
  sprites(hud);seenUI='sail'
 }
 const label=(id,v)=>{if(by(id).textContent!==v)by(id).textContent=v};
 label('sailpct',Math.floor(s.progress*100)+'%');by('sailfill').style.width=s.progress*100+'%';
 label('sailcount',s.score+' / 14 '+d.item);label('hull','船体 '+s.hp+' / '+s.maxHp);
 label('sailaction',s.active&&s.cooldown>0?TidePilot.cooldown(s.cooldown):clean?'展开拖网':'开启护盾');
 const hint=TidePilot.signal(s,voyage.hints),button=by('sailHint');
 label('sailTurn',hint.text);
 button.classList.toggle('danger',hint.danger);
 if(button.disabled!==!s.active)button.disabled=!s.active;
 if(button.getAttribute('aria-pressed')!==String(voyage.hints))button.setAttribute('aria-pressed',String(voyage.hints));
 label('sailalert',s.active?s.alert:'');by('sailalert').classList.toggle('warning',s.hit>.48);
}
function endBoat({route:k,score,maxCombo,reason,hp},steady){
 if(!voyage||mode!=='sail')return;
 g.passage=null;
 const d=L.descriptions[k],ok=reason==='pier'&&score>=4;
 const result=ok?L.finish(g,k,score,voyage.state):null;
 if(result?.article)P.log(g,d.name+' · '+score+' '+d.item+' · +'+result.payment+' 枚');
 save();sfx(ok?'bell':'bad');
 const back=()=>leaveBoat(daily),again=()=>startBoat(k,steady,voyage.hints);
 const article=()=>leaveBoat(()=>say(L.pages(g,k),()=>readDaily(k)));
 const course=voyage.state.course,lesson=TidePilot.debrief(voyage.state);
 // 从分段演练回来，只重画已结算的本场成绩，不发第二次报酬。
 const report=()=>panel(ok?'顺利靠岸':hp?'货物不足':'船体受损 · 救援船已到',d.icon,
  row(d.icon,d.name+' · '+score+' / 14 '+d.item,'最高连收 '+maxCombo+' 份　·　剩余船体 '+hp+' / 4')+
  (ok?'<p class="em">'+('★'.repeat(result.rating)+'☆'.repeat(3-result.rating))+'　'+(result.payment?'报酬 +'+result.payment+' 枚':'已结算，重跑只更新纪录')+(result.record?'　·　新纪录':'')+'</p>':'<p>'+(lesson?.reason||'本次未达标。')+'钱和鱼都保留。</p>')+
  (lesson?row('anchor',lesson.tip,'分段练习不结账，练完可从头重跑。',action(lesson.lesson,()=>pilotMap(k,report,course,steady,false,null,lesson.index),'teal')):'')+
  (result?.article?hint('今日晚报　《'+esc(result.article.name)+'》'):ok?hint('今天按 '+g.paper[k].last+' '+d.item+' 结算 '+L.pay(k,g.paper[k].last)+' 枚　·　今日最佳 '+g.paper[k].record+' / 14'):'')+
  actLine(...(result?.article?[action('打开晚报',article)]:[]),action(ok?'再跑一次':'重试本航线',again,ok?'teal':'gold'),action('回到码头',()=>leaveBoat(),'blue'),
   action('航线复盘',()=>pilotMap(k,report,course,steady),'teal')),back,true);
 report()
}

const pierCam=TidePortraitUI.create({action,panel,overlay,toast,sfx,bg:dockImage,player:p=>{modalPlayer=p},save,steady:()=>prefs.steady,
 canFrame:()=>mode==='harbor'&&H.owned(g,'frame'),rescue:recoverFrame,
 hang:(i,again)=>changeFrame(()=>TidePrints.framePortrait(g,TidePortrait,i),again)});
const darkroom=TideDarkroom.create({action,panel,overlay,waters,toast,sfx,cueText,touchHints,compact:()=>prefs.compact,rescue:recoverFrame,
 portrait:(record,back)=>mode==='harbor'?action('栈桥合影',()=>pierCam.open(record,back),'gold pier-photo-open'):'',
 canFrame:()=>mode==='harbor'&&H.owned(g,'frame'),
 hang:(index,again)=>changeFrame(()=>TidePrints.framePhoto(g,TideLens,index),again)
});
function photoAlbum(back=dismiss){darkroom.grid(g,back)}
function useCamera(){
 if(mode!=='dive'||modal||!dive)return;
 const s=dive.state;
 if(s.entering)dive.skipEntry();
 if(s.charging||s.winding){toast('请先松开出招，再打开相机。');return}
 const shot=TideLens.scene(g,s,dive.survey(),dive.elapsed,seaPeople(),N.visits(g,s),prefs.steady);
 const friend=shot.life.findIndex(a=>a[0]===6&&a[5]>=2);
 const start=courseId==='migration'&&TideLens.shoal(shot)?TideLens.centerShoal(shot):friend<0?shot:TideLens.lock(shot,friend);
 darkroom.camera(g,s,start,savedShot=>{
  dismiss();
  if(savedShot&&keepCatch())toast('已收入海底相册 · '+g.photos.length+' / '+TideLens.limit+'　回港按 C 查看')
 })
}

// 离开码头时不推进日期。护送独立于日常班次和常规潜水，不携带渔获。
let guiding=null,routeScore=null,homeTime=0;
const Escort=TideEscort;
function guideBoard(back=dismiss,relaxed=prefs.relaxed){
 if(mode!=='harbor'||!g.route)return;
 let total=0;
 const cards=E.zones.map(z=>{
  const r=Escort.tracks[z],log=g.escort[z],allowed=Escort.open(g,z);
  total+=r.shoal.length*log.count;
  const detail=allowed?(E.restored(g,z)?'海水清澈 · 灯光更远':r.title):'选择「'+P.routes[z]+'」后开放';
  const best=log[relaxed?'relaxed':'best'],other=log[relaxed?'best':'relaxed'];
  const time=best?'最快 '+Escort.format(best):other?(relaxed?'标准':'舒缓')+'最快 '+Escort.format(other):'最快 —';
  return action('<canvas width="272" height="85" data-guide-view="'+z+'"></canvas><b>'+r.name+'　·　'+r.shoal.length+' 尾</b><em>'+detail+'</em>'+
   (allowed?'<span>送回 '+log.count+' 群　·　全程跟上 '+log.intact+' 次</span><span>'+time+'</span><strong>出发　›</strong>':''),()=>startGuide(z,relaxed),'guide-card',!allowed)
 }).join('');
 const mood=relaxed?'舒缓':'标准';
 panel('鱼灯引路','lamp','<div class="guide-title"><p>'+mood+'　·　已带回 '+total+' 尾幼鱼</p><span>不换日，不消耗鱼货</span></div>'+
  '<div class="guide-cards">'+cards+'</div>'+
  hint(cueText('用方向键游动，或按 F 游向下一尾。靠近后按空格点灯，','点水面游动，也可点找幼鱼。靠近后点亮鱼灯，')+'跟上你的幼鱼会一起穿过网口。<br>粉色水母会惊散鱼群。灯亮时能护住它们，落单时可回头召回。把整群带到右边的回游口。')+
  actLine(action(relaxed?'换成标准':'换成舒缓',()=>guideBoard(back,!relaxed),'teal'),action('玩法与成绩',()=>guideRules(()=>guideBoard(back,relaxed)),'blue'),action('返回',back,'blue')),back,true);
 for(const pic of overlay.querySelectorAll('[data-guide-view]')){
  const z=pic.dataset.guideView,r=Escort.tracks[z],ctx=pic.getContext('2d'),bg=waters[z];
  const card=pic.closest('button');card.setAttribute('aria-label',r.name+' · '+r.shoal.length+' 尾'+(card.disabled?' · 未开放':' · 出发'));
  const paint=()=>{
   if(!pic.isConnected)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.scale(272/640,85/200);ctx.translate(0,-70);
   window.paintDiveWater(ctx,bg,{t:147,cam:r.depth,zone:z,clarity:1});
   ctx.fillStyle='#0b18362c';ctx.fillRect(0,0,640,360);
   for(let k=0;k<r.shoal.length;k++)Art.fish(ctx,r.shoal[k][2],400-k*37,162+29*Math.sin(k*1.8),1,k+.27,1.5);
   Art.icon(ctx,'lamp',505,151,3.9);ctx.restore()
  };
  paint();if(!bg.naturalWidth)bg.addEventListener('load',paint,{once:true})
 }
}
function guideRules(back){
 panel('举灯带路','lamp',
  row('net','找幼鱼',cueText('金色箭头标出目标。点水面、推摇杆或用方向键游。按 F 可跟随，再按或自己转向会停下。','金色箭头标出目标。点「找幼鱼」跟随，再点一次或自己转向会停下。'))+
  row('book','回游图',cueText('按 M 开图，数字选鱼，0 选回游口，按 F 出发或点灯。','点上方回游图，选编号或回游口，再点金色按钮。')+'可以分批送鱼。')+
  row('lamp',cueText('空格点灯','点亮鱼灯'),'进入光圈的幼鱼会跟上，灯亮时还能挡住水母和潮流。清完本区固定杂物后，灯光更远、保护更久。')+
  row('fish0','把落单的也带走','跟上后遇到粉色水母会掉队。等灯回亮再游回去接。幼鱼可以分批送到右边的石拱门。')+
  row('shell','整群到家才记成绩','没有倒计时。第一步开始计时，暂停不计时。舒缓模式网口更宽，水流更慢，灯亮得更久。两种节奏的最快时间分开记。')+
  actLine(action('明白了',back)),back,true)
}
function startGuide(z,relaxed=prefs.relaxed){
 const next=Escort.create(g,z,{relaxed,sound:sfx});
 if(!next)return;
 guiding=next;routeScore=null;homeTime=0;mode='guide';scenery.className='';dismiss();sfx('dive');fade()
}
function guideHUD(){
 if(!guiding)return;
 const {h,r,fish,course,started,message,note,light,cool,cycle,done}=guiding.state,q=guiding.report();
 if(seenUI!=='guide'){
  hud.innerHTML='<div class="lantern-ui"><div class="lantern-label">'+icon('lamp')+'<span><small>'+r.name+'</small><b id="fryCount"></b></span></div>'+
   '<button class="fry-map" data-cmd="fryChart" aria-label="回游图 · 选择幼鱼" aria-keyshortcuts="M"><canvas id="guideRibbon" width="252" height="26" aria-hidden="true"></canvas><span>回游图 '+key('M')+'</span></button>'+ 
   '<div class="lantern-clock"><span id="guideTime"></span><button class="action gold home-btn" data-cmd="gohome" title="回到老屋安全区 · Shift+H / Home">'+icon('lamp')+'回家</button>'+tool('menu','pause','暂停')+'</div>'+
   '<div class="lantern-controls"><button class="action teal" data-cmd="fryFind">'+key('F')+'<span id="fryTarget"></span></button>'+
   '<div id="guideTip"></div><button class="action gold" data-cmd="fryLight">'+key('空格')+'<span id="fryPulse"></span><i id="fryCharge"></i></button></div></div>';
  seenUI='guide';sprites(hud)
 }
 const put=(id,title)=>{const el=by(id);if(el.textContent!==title)el.textContent=title};
 put('fryCount','跟随 '+q.following+'　到家 '+q.home+' / '+q.total);
 put('guideTime',q.ms?Escort.format(q.ms):'0分00.0秒');
 put('fryTarget',course?'停止跟随':q.missing?'找幼鱼':'去回游口');
 put('fryPulse',light?'保护中':cool?'回亮 '+Math.max(.1,cool).toFixed(1):'点亮鱼灯');
 hud.querySelector('.lantern-ui').classList.toggle('arrived',done);
 const charge=by('fryCharge');charge.style.width=(100-100*cool/cycle)+'%';charge.parentElement.classList.toggle('lit',!!light);
 const target=q.target,dist=q.direction+' '+q.distance+' 米';
 const alert=guiding.state.jellies.some(j=>Math.hypot(j.x-h.x,j.y-h.y)<76);
 let msg=!started?'靠近带光圈的幼鱼，点亮鱼灯':
  q.near&&!cool?'有 '+q.near+' 尾在灯下 · 点灯召回':
  alert&&!light&&!cool&&q.following?'水母靠近 · 点灯保护鱼群':
  q.near&&cool?'等灯回亮，再招呼幼鱼':
  target.arch&&q.distance<=3?'等幼鱼穿过回游口':
  q.gate?'穿过金色网口　'+dist:
  (target.arch?'回游口':target.lost?'掉队的幼鱼':'幼鱼')+'　'+dist;
 if(note&&started)msg=message;
 if(done)msg='整群平安到家！';
 put('guideTip',msg);
 const ctx=by('guideRibbon').getContext('2d'),x=u=>Math.round(7+238*u/r.length);
 ctx.clearRect(0,0,252,26);ctx.fillStyle='#13304be0';ctx.fillRect(0,2,252,23);
 ctx.fillStyle='#547787';ctx.fillRect(7,13,238,2);ctx.fillStyle='#74ebe0';ctx.fillRect(7,13,x(h.x)-7,2);
 for(const a of guiding.state.gates){ctx.fillStyle='#d7b674';ctx.fillRect(x(a.x),7,2,13)}
 for(const f of fish)if(!f.follow&&!f.home){
  const u=x(f.x),y=7+Math.round(f.y/47);ctx.fillStyle=f.lost?'#ff856a':'#fff9b2';
  ctx.fillRect(u-3,y,7,3);ctx.fillRect(u-1,y-2,3,7)
 }
 ctx.fillStyle='#ffe673';ctx.fillRect(x(h.x)-2,5,4,16);ctx.fillRect(x(h.x)-4,5,8,3);
 Art.icon(ctx,'lamp',x(guiding.state.goals.x)+1,13,1)
}
function fryChart(back=dismiss,pick=null){
 if(mode!=='guide'||!guiding||guiding.state.done)return;
 const s=guiding.state,C=TideFryChart,m=C.snapshot(guiding,pick);
 const selected=m.seats[m.id-1],name=selected?selected.id+' 号 · '+P.fish[selected.species]:'回游口';
 const reload=i=>fryChart(back,i);
 const go=()=>{
  if(!C.choose(guiding,m.id,m.canCall)){reload(m.id);return}
  forceStop=false;dismiss()
 };
 const lost=m.seats.filter(f=>f.state==='lost'),nextLost=lost[(lost.indexOf(selected)+1)%Math.max(1,lost.length)];
 const cards=m.seats.map(f=>action('<b>'+f.id+'</b>'+f.label,()=>reload(f.id),
  'fc-card '+f.state+(m.id===f.id?' gold':' blue'),!f.selectable)).join('');
 const area='<div id="fryChart"><div class="fc-heading"><span>已暂停　'+(m.ms?Escort.format(m.ms):'尚未起游')+'</span>'+
  '<b>跟随 '+m.following+'　掉队 '+m.lost+'　到家 '+m.home+' / '+m.total+'</b><span>'+m.lamp+'</span></div>'+
  '<canvas aria-label="点幼鱼或回游口，查看路线" width="'+C.width+'" height="'+C.height+'"></canvas>'+
  '<div class="fc-cards">'+cards+action('回游口',()=>reload(0),'fc-card arch '+(!m.id?'gold':'teal'))+'</div>'+
  '<div class="fc-legend"><b>'+name+'　'+m.route+'</b><span>'+m.guide+'</span></div>'+
  actLine(action(m.canCall?'点灯召回':m.id?'游向 '+m.id+' 号':'游到回游口',go,'gold fc-go'),
   ...(nextLost&&nextLost!==selected?[action(selected?.state==='lost'?'下一尾掉队鱼':'找掉队的',()=>reload(nextLost.id),'teal')]:[]),
   action('继续引路',dismiss,'teal'),back===dismiss?action('怎么玩',()=>guideRules(()=>reload(m.id)),'blue'):action('返回',back,'blue'))+'</div>';
 panel('回游图 · '+s.r.name,'lamp',area,back,true);
 const canvas=by('fryChart').querySelector('canvas');
 C.draw(canvas,guiding,m);
 canvas.addEventListener('click',e=>{
  const v=TidePad.point(e,canvas),id=C.hit(m,v.x,v.y);
  if(id!=null)reload(id)
 });
 overlay.querySelectorAll('.fc-card').forEach((el,i)=>{
  const seat=m.seats[i],id=seat?.id||0;
  el.setAttribute('aria-pressed',String(m.id===id));
  el.setAttribute('aria-keyshortcuts',String(id));
  el.setAttribute('aria-label',seat?id+' 号 '+P.fish[seat.species]+' '+seat.label:'回游口')
 });
 overlay.querySelector('.fc-go').focus({preventScroll:true})
}
function guidePause(){
 if(!guiding)return;
 if(guiding.state.done){guideReturn(true);return}
 const {z,r,relaxed}=guiding.state,q=guiding.report();
 panel('鱼灯引路 · 暂停','lamp','<p>'+r.name+'　·　'+(relaxed?'舒缓':'标准')+'　·　'+q.following+' 尾跟随　·　'+q.home+' / '+q.total+' 到家</p>'+
  hint('计时和水流已暂停。提前返港不记本次成绩。')+
  actLine(action('继续引路',dismiss),action('怎么玩',()=>guideRules(guidePause),'teal'),action(soundOn?'关闭音效':'开启音效',()=>{toggleSound(false);guidePause()},'blue'))+
  actLine(action('回游图',()=>fryChart(guidePause),'teal fc-open'),action('从头再来',()=>startGuide(z,relaxed),'blue'),action('提前返港',()=>guideReturn(false),'blue')),dismiss)
}
function guideReturn(success){
 if(!guiding)return;
 const {z,r,relaxed}=guiding.state;
 const score=routeScore;
 guiding=null;routeScore=null;homeTime=0;mode='harbor';dismiss();fade();
 if(!success||!score){toast('已回到码头 · 今天的生意照常');return}
 panel('整群平安到家','lamp',
  '<div class="home-school">'+r.shoal.map(a=>icon('fish'+a[2])).join('')+'</div>'+
  row('shell',r.name+'　'+score.total+' / '+score.total+' 尾',score.drops?'幼鱼掉队 '+score.drops+' 次，已全部接回。':'全程没有幼鱼掉队。')+
  row('moon',(relaxed?'舒缓':'标准')+'　·　'+Escort.format(score.ms)+(score.better&&score.previous?'　新纪录':''),'点灯 '+score.calls+' 次　·　最快 '+Escort.format(score.best)+'　·　累计送回 '+g.escort[z].count+' 群')+
  hint(score.first?'回码头看看水面，你带回的鱼群已经游到栈桥下。':'护送不消耗库存，不推进营业日期。')+
  actLine(action('回码头',dismiss),action('再来一次',()=>startGuide(z,relaxed),'teal'),action('换条路',()=>guideBoard(dismiss,relaxed),'blue')),dismiss,true)
}
function updateGuide(dt,dx,dy){
 if(!guiding)return;
 if(guiding.state.done){
  homeTime+=dt;
  if(homeTime>(prefs.steady?.75:1.85))guideReturn(true);
  return
 }
 const control=pad.id===null?{dx,dy}:{dx:pad.dx,dy:pad.dy};forceStop=false;
 guiding.update(dt,control);
 if(guiding.state.done){
  routeScore=Escort.record(g,guiding);
  if(routeScore){
   P.log(g,Escort.tracks[routeScore.z].name+' · 引回 '+routeScore.total+' 尾幼鱼，用时 '+Escort.format(routeScore.ms));save()
  }
 }
 if(frameCounter%3===0||guiding.state.done)guideHUD()
}

function cmd(k){
 if(k==='coast-map'){walkChart();return}
 if(k==='coast-stop'||k==='use'&&stroll){stopStroll();return}
 if(k==='west'||k==='east'){walkGate(k==='west'?-1:1);return}
 if(onStrand()&&(k==='use'||k?.startsWith('coast-'))){beach().act(k);return}
 switch(k){
 case 'sound':toggleSound();break;
 case 'theme':if(mode==='title')audioOptions(dismiss);break;
 case 'prev':onPrev?.();break;
 case 'full':fullscreen();break;
 case 'play':begin(!saved);break;
 case 'watch':auditorium();break;
 case 'previous-book':previewOlder();break;
 case 'slots':slots();break;
 case 'preferences':preferences();break;
 case 'new':restartMenu();break;
 case 'help':help();break;
 case 'gohome':returnHomeFromAny();break;
 case 'drawer':openDrawer();break;
 case 'fair':renewal(dismiss,'celebrate');break;
 case 'chart':chart();break;
 case 'dockmenu':dockMenu();break;
 case 'netGlance':catchPreview();break;
 case 'nav':diveChart();break;
 case 'runMap':runMap();break;
 case 'supplies':supplyDesk(diveChart);break;
 case 'salvage':salvageDesk('all',null,diveChart);break;
 case 'log':traceLive();break;
 case 'debris':seek(-1);break;
 case 'upgrade2':case 'upgrade3':gearPlan(+k.at(-1),diveChart);break;
 case 'seek0':case 'seek1':case 'seek2':case 'seek3':seek(+k.at(-1));break;
 case 'thrownet':toggleCastNet();break;
 case 'heading':if(dive?.state.hand)closeHandNet();else if(dive?.state.atPier&&!dive.state.mark&&!netRun&&!supplyRun&&!gearRun)surface('pier');else follow();break;
 case 'seaTalk':seaTalk();break;
 case 'lens':useCamera();break;
 case 'ledger':ledgerBook();break;
 case 'neighbors':neighbors();break;
 case 'board':board();break;
 case 'daily':daily();break;
 case 'fryChart':fryChart();break;
 case 'fryFind':if(guiding){forceStop=false;guiding.follow();guideHUD()}break;
 case 'fryLight':if(guiding){guiding.light();guideHUD()}break;
 case 'sailingMap':sailingMap();break;
 case 'sailHint':sailHint();break;
 case 'topLane':voyage?.steer(-1);break;
 case 'lowLane':voyage?.steer(1);break;
 case 'sailSkill':voyage?.special();break;
 case 'moor':leaveBoat();break;
 case 'menu':menu();break;
 case 'back':onEscape?.();break;
 case 'skip':onNext?.(true);break;
 case 'next':onNext?.(false);break;
 case 'book':book();break;
 case 'bag':book('bag');break;
 case 'pierCash':diveBudget();break;
 case 'return':surface('manual');break;
 case 'cast':cast();break;
 case 'use':{const {id}=SP.primary(g,nearest,objective()[0]);if(id===nearest)use(id);else toSpot(id);break}
 case 'switch':queuedCast=0;holdCast=false;keys.delete('Space');castGrip.reset();dive?.switchWeapon();if(dive)diveUI();sfx('tap');break;
 case 'retreat':retreat();break;
 case 'pace':toggleRace();break;
 }
}
const presses=TidePlayHints.presses();
const tapped=e=>e.target.closest('[data-cmd],[data-go],[data-job],[data-scene]');
for(const event of ['pointerdown','click'])$game.addEventListener(event,e=>{
 if(crossing.covered){e.preventDefault();e.stopImmediatePropagation()}
},true);
$game.addEventListener('pointerdown',e=>presses.down(e,tapped(e)),true);
$game.addEventListener('pointercancel',presses.cancel,true);
$game.addEventListener('click',e=>{
 const el=tapped(e);
 if(el&&overlay.contains(el)&&!presses.click(e,el))return;
 if(!el||busy||modal&&!overlay.contains(el))return;
 audio();sfx(el.dataset.cmd==='drawer'||el.dataset.cmd==='preferences'?'open':'tap');
 if(el.disabled||['cast','fryLight','fryFind'].includes(el.dataset.cmd)&&(e.detail>0||e.pointerType))return;
 if(el.dataset.job)buttonActions[el.dataset.job]?.();
 else if(el.dataset.scene)switchScene(el.dataset.scene);
 else if(el.dataset.go)toSpot(el.dataset.go);
 else cmd(el.dataset.cmd)
});
function point(e,pick=false){
 const v=TidePad.point(e,canvas),x=v.x*640,y=v.y*360;
 if(mode==='harbor'){
  if(onStrand()){beach().point(x,y);return}
  comingTo='';dest=clamp(x,25,610);afterWalk=null
 }else if(mode==='sail')voyage?.point(y);
 else if(mode==='guide'){forceStop=false;guiding?.point(x,y,e.pointerType!=='mouse')}
 else if(mode==='dive'&&dive?.state.hand)dive.pointNet(x,y);
 else if(pick&&mode==='dive'&&dive&&pad.id===null&&TideRescueLesson.onRing(dive.state,rescueMark(dive.state),x,y)){
  dragId=null;swimToRing()
 }
 else if(pick&&mode==='dive'&&dive&&pad.id===null&&!holdCast&&!keys.has('Space')&&
  !seaPeople().some(o=>Math.hypot(o.x-x,o.y-y-dive.state.camera)<31)&&dive.markAt(x,y,e.pointerType==='touch')){
  target=null;queuedCast=0;netRun=null;supplyRun=null;gearRun=null;courseId='mark';diveUI()
 }else{
  if(mode==='dive'&&pad.id===null)takeDiveControl(true);
  target={x,y}
 }
}
$game.addEventListener('pointerdown',e=>{
 if(modal&&stageWalk&&!busy&&e.target.closest('.tour')&&!e.target.closest('button')){
  if(e.target.closest('.tour-instructions')){onNext?.();return}
  const p=TidePad.point(e,canvas);stageWalk.click?.(p.x*640,p.y*360);return
 }
 // 触控的首次按下还没有播放权限。等手指抬起再建音频上下文。
 if(e.pointerType==='mouse')audio();
 if(modal||busy||mode==='title')return;
 if(stroll&&!e.target.closest('.sw-going'))stopStroll();
 if(e.target.closest('#swimPad')&&usingPad()&&(mode==='dive'||mode==='boss'||mode==='guide')){
  pad.start(e);if(pad.id===e.pointerId)takeDiveControl();return
 }
 const el=e.target.closest('[data-walk],[data-cmd]');
 if(mode==='guide'&&['fryLight','fryFind'].includes(el?.dataset.cmd)){
  if(e.button===0){e.preventDefault();cmd(el.dataset.cmd)}
  return
 }
 if(el?.dataset.walk){
   if(!TidePad.capture(e,$game))return;
   dest=null;afterWalk=null;comingTo='';
   const direction=el.dataset.walk==='1'?'right':'left';
   walkingPointers.set(e.pointerId,direction);keys.add(direction);
 }else if(el?.dataset.cmd==='cast'){
  if(!keys.has('Space')&&castGrip.begin(e,el)){holdCast=true;beginStrike()}
 }else if(e.target===canvas){
  if(dragId!==null||!TidePad.capture(e,canvas))return;
  dragId=e.pointerId;
  const actor=mode==='harbor'?actorAt(e):null;
  if(actor){
   dest=null;afterWalk=null;comingTo='';
   pierTap={id:e.pointerId,actor:actor.id,x:e.clientX,y:e.clientY};hoverResident(actor.id)
  }else point(e,true)
 }
});
canvas.addEventListener('pointerleave',()=>{if(!pierTap)hoverResident()});
canvas.addEventListener('pointermove',e=>{
 if(modal||busy)return;
 if(mode==='harbor'&&e.pointerType==='mouse'&&dragId===null){hoverResident(actorAt(e)?.id);return}
 if(e.pointerId!==dragId)return;
 if(pierTap){
  if(Math.hypot(e.clientX-pierTap.x,e.clientY-pierTap.y)<(e.pointerType==='mouse'?6:12))return;
  pierTap=null;hoverResident()
 }
 point(e)
});
function release(e){
 if(pierTap?.id===e.pointerId){
  const id=pierTap.actor;
  pierTap=null;hoverResident();
  if(e.type==='pointerup'&&!busy&&!modal&&mode==='harbor')approachResident(id)
 }
 pad.release(e);
 if(dragId===e.pointerId)dragId=null;
 const direction=walkingPointers.get(e.pointerId);walkingPointers.delete(e.pointerId);
 if(direction&&![...walkingPointers.values()].includes(direction))keys.delete(direction);
 const action=castGrip.end(e);
 if(action){
  holdCast=false;
  if(action==='cancel')queuedCast=0;
  releasePulse(action==='cancel')
 }
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,release);
function interruptPlay(){
 modalPlayer?.pause();releaseInput();
 if(['dive','boss','sail','guide'].includes(mode)&&!modal&&!busy)menu()
}
window.addEventListener('blur',interruptPlay);
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||busy||e.target===by('turn'))return;
 // 短按可能在两帧之间松开。立刻取消指路，转场遮罩内也能停步。
 if(stroll&&!modal&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code))stopStroll();
 if(crossing.covered){e.preventDefault();return}
 const k=e.code;audio();
 if(e.target?.matches?.('.mix-level input')&&!['Tab','Escape'].includes(k))return;
 const confirm=k==='Enter'||k==='Space'||k==='KeyE';
 if(modal&&modalPlayer?.keydown(e)){e.preventDefault();return}
 if(modal&&overlay.querySelector('.dock-cards')){
  const letter=e.key==='?'||e.key==='？'?'?':/^Key[A-Z]$/.test(k)?k.slice(-1):'';
  if(letter){
   e.preventDefault();
   if(!e.repeat){
    if(letter==='Q'){dismiss();return}
    if(letter==='X'){deepBook(()=>dockMenu('species'));return}
    if(letter==='R'&&e.shiftKey&&TideRevival.eligible(g)){renewal(()=>dockMenu('R'),'prep');return}
    if(letter==='Z'&&e.shiftKey){tideWeek(()=>dockMenu('Z'));return}
    const entry=overlay.querySelector('[data-dock-key="'+letter+'"]');
    if(entry){entry.click();return}
    if(!confirm)return
   }else return
  }
 }
 if((e.key==='/'||e.key==='／'||k==='Slash'&&!e.shiftKey)&&!e.repeat&&(!modal||overlay.querySelector('.help-book'))){
  e.preventDefault();
  if(modal)overlay.querySelector('.help-search')?.click();else searchHelp();
  return
 }
 if((e.key==='?'||e.key==='？')&&!e.repeat){
  if(modal&&overlay.querySelector('.help-book')){e.preventDefault();onEscape?.();return}
  if(!modal){e.preventDefault();help();return}
 }
 if(modal){
  if(!audience&&k==='KeyZ'&&overlay.querySelector('.dialogue .dialog.minimal')){
   e.preventDefault();if(!e.repeat){prefs.bigText=!prefs.bigText;applySettings()}return
  }
  const focused=overlay.contains(document.activeElement)&&document.activeElement?.matches('button:not(:disabled)');
  const decision=overlay.querySelector('.dialogue.choice-flow,[aria-label="临行前的街坊"]');
  if(stageWalk&&['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){
   e.preventDefault();if(!e.repeat)keys.add(k);return
  }
  if(decision&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){
   e.preventDefault();const opts=[...decision.querySelectorAll('[data-job]')],j=opts.indexOf(document.activeElement);
   const move=['ArrowUp','ArrowLeft'].includes(k)?-1:1;
   opts[j<0?0:(j+move+opts.length)%opts.length].focus();return
  }
  if(!onNext&&!onPrev&&k.startsWith('Arrow')){e.preventDefault();moveFocus(k);return}
  if(k==='Tab'){
   const els=choices();e.preventDefault();
   if(els.length){const idx=els.indexOf(document.activeElement);els[idx<0?(e.shiftKey?els.length-1:0):(idx+(e.shiftKey?-1:1)+els.length)%els.length].focus()}
   return
  }
  if(e.repeat){if(confirm)e.preventDefault();return}
  if(by('fryChart')){
   if(k==='KeyM'){e.preventDefault();onEscape?.();return}
   if(k==='KeyF'){e.preventDefault();overlay.querySelector('.fc-go')?.click();return}
   if(/^Digit[0-9]$/.test(k)){e.preventDefault();overlay.querySelector('.fc-card[aria-keyshortcuts="'+k.slice(-1)+'"]')?.click();return}
  }
  if(k==='KeyM'&&overlay.querySelector('.fc-open')){e.preventDefault();overlay.querySelector('.fc-open').click();return}
  if(overlay.querySelector('#sailWatch')){
   if(/^Digit[1-3]$/.test(k)){e.preventDefault();overlay.querySelectorAll('.sw-dir')[Number(k.slice(-1))-1]?.click();return}
   if(k==='KeyM'){e.preventDefault();overlay.querySelector('.sw-map')?.click();return}
   if(k==='KeyP'){e.preventDefault();dismiss();return}
  }
  if(k==='KeyP'&&overlay.querySelector('[aria-label="暂停"]')){e.preventDefault();onEscape?.();return}
  if(k==='KeyG'&&overlay.querySelector('.open-supply')){e.preventDefault();overlay.querySelector('.open-supply').click();return}
  if(k==='KeyI'&&by('soundings')){e.preventDefault();runMap();return}
  if(k==='KeyG'&&by('soundings')&&overlay.querySelector('[data-cmd="supplies"]')){e.preventDefault();supplyDesk(diveChart);return}
  if(overlay.querySelector('.haul-rule')&&k.startsWith('Digit')){
   e.preventDefault();overlay.querySelectorAll('.haul-rule button')[Number(k.slice(5))-1]?.click();return
  }
  if(by('prep-list')){
   if(k.startsWith('Digit')){e.preventDefault();overlay.querySelectorAll('.prep-pick')[Number(k.slice(5))-1]?.click();return}
   if(confirm&&focused&&document.activeElement.matches('.prep-pick[aria-pressed="true"]')){
    e.preventDefault();overlay.querySelector('#prep-list .actions button')?.click();return
   }
  }
  if(k==='KeyX'&&overlay.querySelector('.sl-open')){e.preventDefault();overlay.querySelector('.sl-open').click();return}
  if(by('net-glance')&&(k==='KeyY'||k.startsWith('Digit'))){
   e.preventDefault();
   if(k==='KeyY')dismiss();else overlay.querySelectorAll('#net-glance .ng-pick')[Number(k.slice(5))-1]?.click();
   return
  }
  if(by('meal-slip')&&k.startsWith('Digit')){
   e.preventDefault();overlay.querySelector('[data-seat="'+k.slice(5)+'"]')?.click();return
  }
  if(by('fish-orders')&&k.startsWith('Digit')){
   e.preventDefault();overlay.querySelectorAll('.fo-tab')[Number(k.slice(5))-1]?.click();return
  }
  if(by('pier-orders')&&k.startsWith('Digit')){
   e.preventDefault();overlay.querySelectorAll(e.shiftKey?'#pier-orders .fo-open':'#pier-orders .go')[Number(k.slice(5))-1]?.click();return
  }
  if(by('order-sea')){
   if(k==='KeyG'||k==='KeyM'){e.preventDefault();if(k==='KeyM')diveChart();else onEscape?.();return}
   if(k.startsWith('Digit')){e.preventDefault();overlay.querySelectorAll('#order-sea .go')[Number(k.slice(5))-1]?.click();return}
  }
  if(/^Digit[1-3]$/.test(k)&&overlay.querySelector('.case-buttons')){
   e.preventDefault();if(!e.repeat)overlay.querySelectorAll('.case-buttons button')[Number(k.at(-1))-1]?.click();return
  }
  if(/^Digit[1-6]$/.test(k)&&by('recipeShelf')){
   e.preventDefault();overlay.querySelectorAll('.cb-card')[Number(k.at(-1))-1]?.click();return
  }
  if(/^Digit[1-4]$/.test(k)&&by('recipeDetail')&&overlay.querySelector('.cb-fish')){
   e.preventDefault();overlay.querySelectorAll('.cb-fish')[Number(k.at(-1))-1]?.click();return
  }
  if(k==='KeyV'&&by('soundings')&&dive?.state.migration?.n){e.preventDefault();followShoal();return}
  if(k==='KeyL'&&by('soundings')){e.preventDefault();traceLive();return}
  if(k==='KeyX'&&by('soundings')){e.preventDefault();salvageDesk('all',null,diveChart);return}
  if(by('clean-map')){
   if(k==='KeyX'||k==='KeyM'){e.preventDefault();if(k==='KeyM')diveChart();else onEscape?.();return}
   if(k.startsWith('Digit')){e.preventDefault();overlay.querySelectorAll('.clean-picks button')[Number(k.slice(5))-1]?.click();return}
   if(confirm&&focused&&document.activeElement.matches('.clean-dot.selected')){e.preventDefault();overlay.querySelector('.clean-foot .gold')?.click();return}
  }
  if((k==='Enter'||k==='Space'||k==='KeyE')&&!focused&&overlay.querySelector('.todo-main')){
   e.preventDefault();(overlay.querySelector('.todo-item button')||overlay.querySelector('.todo-main aside .picked'))?.focus();return
  }
  if(k==='KeyO'&&overlay.querySelector('.todo-main')){e.preventDefault();onEscape?.();return}
  if(k==='KeyO'&&overlay.querySelector('.trail-tabs,.todo-hint')){e.preventDefault();overlay.querySelector('.trail-foot .open-todo,.todo-hint button')?.click();return}
  if(k==='KeyH'&&overlay.querySelector('.trail-tabs')){e.preventDefault();onEscape?.();return}
  if(k==='KeyK'&&overlay.querySelector('[aria-keyshortcuts="K"]')){e.preventDefault();overlay.querySelector('[aria-keyshortcuts="K"]').click();return}
  if(k==='KeyT'&&overlay.querySelector('.open-seats')){e.preventDefault();overlay.querySelector('.open-seats').click();return}
  if(k==='KeyM'&&by('soundings')){e.preventDefault();dismiss();return}
  if(k==='Escape'){e.preventDefault();if(onEscape)onEscape();else if(onNext)onNext(true);return}
  if(k==='ArrowLeft'&&onPrev){e.preventDefault();onPrev();return}
  if(k==='ArrowRight'&&onPrev&&onNext){e.preventDefault();onNext(false);return}
  if(confirm&&onNext){e.preventDefault();if(overlay.contains(document.activeElement)&&document.activeElement?.matches('button'))document.activeElement.click();else onNext(false);return}
  if(k.startsWith('Digit')&&overlay.querySelector('.todo-main')){e.preventDefault();overlay.querySelectorAll('.todo-item button')[Number(k.slice(5))-1]?.click();return}
  if(k.startsWith('Digit')&&overlay.querySelector('.todo-hint')){e.preventDefault();overlay.querySelectorAll('.row button:not(:disabled),.actions button:not(:disabled)')[Number(k.slice(5))-1]?.click();return}
  if(k.startsWith('Digit')){const a=overlay.querySelectorAll(by("soundings")?'[data-job]':'[data-job]:not(:disabled):not(.sl-open)')[Number(k.slice(5))-1];a?.click();return}
  if(confirm&&decision){
   if(!focused){e.preventDefault();decision.querySelector('[data-job]')?.focus()}
   else if(k==='KeyE'){e.preventDefault();document.activeElement.click()}
   return
  }
  if(k==='KeyE'&&focused){e.preventDefault();document.activeElement.click();return}
  if(k==='Space'||k==='Enter'){if(!focused){e.preventDefault();overlay.querySelector('.action.gold:not(:disabled)')?.click()}}
  return
 }
 if(mode==='title'&&confirm&&!e.repeat&&document.activeElement===document.body){e.preventDefault();begin(!saved);return}
 if(mode==='title')return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','KeyE','KeyA','KeyD','KeyW','KeyS','KeyQ','KeyR'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(k==='Escape'||k==='KeyP'){menu();return}
 if((k==='Home'||(e.shiftKey&&k==='KeyH'))&&SH.canReturnHome(mode,modal,busy,drill)){e.preventDefault();returnHomeFromAny();return}
 if(mode==='guide'){
  if(k==='KeyM'){e.preventDefault();fryChart();return}
  if(k==='KeyR'){guidePause();return}
  if(k==='KeyF'){cmd('fryFind');return}
  if(confirm){cmd('fryLight');return}
  if(k==='Tab'){e.preventDefault();guidePause();return}
  keys.add(k);return
 }
 if(mode==='harbor'&&prefs.compact&&FH.level(g)<4&&(/^Key[HJBXRZKNOMVYCLGIFT]$/.test(k)||k==='Tab')){
  const name=k==='Tab'?'J':(e.shiftKey?'Shift+':'')+k.slice(3);
  if(!FH.keys(g).has(name)){
   e.preventDefault();openDrawer({more:true,top:0});toast('更多入口在「全部功能」里。');return
  }
 }
 if(k==='KeyJ'||k==='Tab'){e.preventDefault();book();return}
 if(k==='KeyB'){book('bag');return}
 if(k==='Space'&&castGrip.active)return;
 keys.add(k);
 if(mode==='harbor'){
  if(confirm)cmd('use');
  else if(k==='KeyQ')(prefs.compact?openDrawer:dockMenu)();
  else if(k==='KeyU')enterHome();
  else if(k==='KeyX')deepBook();
  else if(k==='KeyR')renewal(dismiss,e.shiftKey&&TideRevival.eligible(g)?'prep':'plan');
  else if(k==='KeyZ'&&e.shiftKey)tideWeek();
  else if(k==='KeyN'&&e.shiftKey)streetBook();
  else if(k==='KeyK'&&e.shiftKey)bondBook();
  else if(/^Key[MHOVZYCKLNGIFT]$/.test(k))dockShortcut(k.slice(-1));
  else if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k)){shore?.stop();dest=null;afterWalk=null;comingTo=''}
 }else if(mode==='sail'){
  if(['KeyW','ArrowUp','KeyA','ArrowLeft'].includes(k))voyage?.steer(-1);
  if(['KeyS','ArrowDown','KeyD','ArrowRight'].includes(k))voyage?.steer(1);
  if(['Digit1','Digit2','Digit3'].includes(k))voyage?.shift(Number(k.slice(-1))-1);
  if(k==='KeyM')sailingMap();
  if(k==='KeyK')sailHint();
  if(confirm)voyage?.special();
  if(k==='KeyR')menu()
 }else{
  if(mode==='dive'&&['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))takeDiveControl()
  if(mode==='dive'&&confirm&&k!=='Space'&&dive?.state.atPier&&!dive.state.hand&&!dive.state.mark){surface('pier');return}
  if(k==='Space')beginStrike();else if(confirm)cast();
  if(k==='KeyQ')cmd('switch');
  if(mode==='dive'&&dive?.state.hunting&&!dive.state.hand&&/^(Digit|Numpad)[1-4]$/.test(k)){
   const tool=Number(k.at(-1));
   if(!dive.equipWeapon(tool)){toast(tool===4?'还没获得潮汐之心':'达到 Lv.'+tool+' 解锁'+TideHunt.types[tool]);return}
   queuedCast=0;holdCast=false;keys.delete('Space');castGrip.reset();diveUI();sfx('tap');return
  }
  if(k==='KeyR'&&mode==='dive')surface('manual');
  if(k==='KeyY'&&mode==='dive')catchPreview();
  if(k==='KeyM'&&mode==='dive')diveChart();
  if(k==='KeyI'&&mode==='dive')runMap();
  if(k==='KeyK'&&mode==='dive')seaTalk();
  if(k==='KeyC'&&mode==='dive')useCamera();
  if(k==='KeyV'&&mode==='dive')followShoal();
  if(k==='KeyX'&&mode==='dive')salvageDesk();
  if(k==='KeyZ'&&mode==='dive')diveBudget();
  if(k==='KeyG'&&mode==='dive')supplyDesk();
  if(k==='KeyG'&&mode==='boss')toggleRace();
  if(k==='KeyT'&&mode==='dive')toggleCastNet();
  if(k==='KeyF'&&mode==='dive')follow();
 }
});
window.addEventListener('keyup',e=>{modalPlayer?.keyup?.(e);keys.delete(e.code);if(e.code==='Space'&&!holdCast)releasePulse()});
const held=(...s)=>s.some(k=>keys.has(k));
function update(dt){
 const dx=Number(held('KeyD','ArrowRight','right'))-Number(held('KeyA','ArrowLeft','left'));
 const dy=Number(held('KeyS','ArrowDown'))-Number(held('KeyW','ArrowUp'));
 if(mode==='harbor'){
  if(roomActive){enterHome();return}
  const axis=guideStep(dx),fast=!!stroll||held('ShiftLeft','ShiftRight');
  if(onStrand()){beach().tick(dt,axis,fast);return}
  let step=axis;
  if(dest!=null){
   if(Math.abs(dest-g.x)<Math.max(2,dt*159)){g.x=dest;dest=null;let f=afterWalk;afterWalk=null;if(f){walk=false;if(typeof f==='function')f();else use(f);return}}
   else step=Math.sign(dest-g.x);
  }
  const pace=dest==null&&fast?248:158;
  walk=!!step;if(step)dir=step;g.x=clamp(g.x+step*dt*pace,25,610);
  if(!crossing.pending&&dest==null){
   if(axis>0&&g.x>=606){moveGate(portZone==='dock'?'market':'east',1);return}
   if(axis<0&&g.x<=30){moveGate(portZone==='market'?'dock':'west',-1);return}
  }
  refresh()
 }else if(mode==='guide')updateGuide(dt,dx,dy);
 else if(mode==='sail'){
  const before=voyage?.state.passed;
  voyage?.update(dt);
  if(voyage?.state.active&&before!==voyage.state.passed&&voyage.state.passed%3===0)save();
  // 抵港或最后一次触礁时结算窗会暂停下一帧，先同步进度和船体。
  if(frameCounter%2===0||!voyage?.state.active)sailUI()
 }else if(mode==='dive'||mode==='boss'){
  if(queuedCast&&dive&&!dive.state.cooldown){
   const wanted=queuedCast;queuedCast=0;
   if(wanted===dive.state.weapon&&!seaNear(dive.state))cast(true)
  }else if(dive?.state.charging){
   if(dive.advanceCharge(dt))releasePulse()
  }else if((holdCast||keys.has('Space'))&&!modal){
   // 追鱼途中就按住出叉键，到达射程时再开始瞄准，保留松手判定的机会。
   const s=dive?.state;
   if(s?.hunting&&s.weapon===2&&s.markReady&&s.mark?.id>=0&&!s.cooldown)beginStrike();
   else cast(true)
  }
  if(modal)return;
  let input=pad.id===null?{dx,dy,target,stop:forceStop}:{dx:pad.dx,dy:pad.dy,stop:forceStop};target=null;forceStop=false;
  if(mode==='dive'){
   input.padCamera=usingPad();input.course=courseId;steer(input);
   dive.update(dt,input);checkSalvage()
  }else{
   boss.update(dt,input);
   if(drill?.phase==='fighting')TidePace.watch(drill.reel,boss.state)
  }
  if(frameCounter%3===0)refresh()
 }
}
function frame(now){
 if(!(frameCounter%2))mixScene();
 const dt=Math.min(.075,(now-prev)*.001);prev=now;frameCounter++;
 if(modal&&cue?.frame&&!busy)cue.frame(dt);
 else if(modal&&stageWalk&&!busy){
  const horizontal=Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft'));
  const vertical=Number(held('KeyS','ArrowDown'))-Number(held('KeyW','ArrowUp'));
  stageWalk.tick(dt,horizontal,vertical);stageWalk?.highlight?.()
 }else if(!modal&&!busy)update(dt);
 if(mode==='dive')keepCatch();
 if((!modal||mode==='harbor'||mode==='title')&&!(movie&&document.hidden))gameTime+=dt;
 if(movie?.advance)movie.advance();
 const seaClose=modal&&TideSeaStory.active(cue?.id);
 if(seaClose||cue?.room||cue?.short||cue?.plate||cue?.bond||cue?.market||cue?.interlude||cue?.paper)cue.clock+=dt;
 const sheet=mode==='dive'&&modal&&modalPlayer?.stillWater?modalPlayer:null;
 if(!sheet?.painted&&!modalPlayer?.launch&&(now-lastFrame>(mode==='harbor'&&(roomActive?roomActor.walking:walk)?13:26)||mode==='boss'||mode==='dive'||mode==='sail'||mode==='guide')){
  lastFrame=now;
  if(mode==='title'&&audience!=='feast')view.title(gameTime);
  const illustrated=cue?.plate&&TidePaint.scene(c,view,cue.plate,cue.clock,cue.still);
  if(illustrated){/* 保留此刻的远景，实战和走位在对白结束后再绘制。 */}
  else if(cue?.room)TideRoomArt.scene(c,view,g,cue);
  else if(cue?.bond)TideBondArt.scene(c,view,g,cue);
  else if(cue?.market)TideMarketArt.scene(c,view,g,cue);
  else if(cue?.paper)TideGazetteArt.scene(c,view,cue,seascapes[cue.paper[0]]);
  else if(cue?.interlude)TideInterludeArt.draw(c,view,cue);
  else if(cue?.short)TideNeighborsArt.show(c,view,g,cue,cue.clock);
  else if(seaClose)TideSeaStory.show(c,view,cue);
  else if(audience==='feast'&&rehearsal&&!rehearsal.seats[rehearsal.id])TideRepriseArt.supper(c,view,rehearsal.scene,prefs.steady?1.8:gameTime);
  else if((mode==='harbor'||audience==='feast')&&rehearsal)TideRepriseArt.draw(c,view,rehearsal,gameTime,prefs.steady,cue);
  else if(mode==='harbor'&&cue?.extra)TideRepriseArt.draw(c,view,{id:cue.id,index:cue.index,scene:g,seats:{}},gameTime,prefs.steady,null);
  else if(mode==='harbor'&&cue?.table)TideRepriseArt.supper(c,view,cue.table,prefs.steady?1.8:gameTime,cue.id);
  else if(onStrand()&&!cue&&!flashback&&!by('routeChart')&&!stageWalk)beach().draw(gameTime,walk,dir);
  else if(mode==='harbor'){if(roomActive){
   if(g.home&&roomFloor!=='down')TideRoomArt.draw(c,view,g,gameTime,roomFocus,Math.max(0,petUntil-gameTime),
    g.room.portrait?pierCam.printForRoom(g.room.portrait):darkroom.printForRoom(g.room.photo),roomActor);
   else if(TidePaint.scene(c,view,'kitchen',gameTime,prefs.steady)){TideRoomArt.porch(view);TideRoomArt.walker(c,view,gameTime,roomActor)}
   else TideRoomArt.draw(c,view,g,gameTime,roomFocus,0,null,roomActor)
  }else if(by('routeChart'))TideChart.draw(by('routeChart').getContext('2d'),gameTime,g.route,chartPoint);else if(movie){if(!movie.afterword||!TidePaint.scene(c,view,'counter',gameTime,prefs.steady))TideFinale(c,view,movie,gameTime)}else if(cue?.id==='2.3-隔日')TideScenes.greyDawn(c,view,cue,gameTime);else if(cue?.id==='终4')TideScenes.cleanup(c,view,g,cue,gameTime);else if(flashback&&TidePaint.scene(c,view,flashback,gameTime,prefs.steady)){}else if(cue?.waiting&&TidePaint.scene(c,view,'kitchen',gameTime,prefs.steady)){}else if(cue?.id==='square')TideScenes.square(c,view,g,gameTime);else if(cue?.id==='4.4')TideScenes.reveal(c,view,cue,gameTime);else if(cue)drawMarketStory(c,view,cue,gameTime);else{if(festive&&tableHost)view.port(g,gameTime,walk,dir,dest,festive,false,true,null,'');else if(festive)view.market(g,gameTime,walk,dir,dest,true,null,'',prefs.steady);else if(portZone==='dock')view.dock(g,prefs.steady?0:gameTime,walk,dir,dest,pierside(),comingTo||hoverId,dockImage,g.period==='day'?seascapes.C:seascapes.B);else view.market(g,gameTime,walk,dir,dest,false,pierside(),comingTo||hoverId,prefs.steady,dockImage);if(!festive)TideNeighborsArt.weather(c,view,NN.weather(g),gameTime,prefs.steady,g.bonds.keeper.done)}}
  else if(mode==='dive'&&dive){dive.draw(c,dive.elapsed,!dive.state.mark&&!!seaNear(dive.state));drawSea(gameTime);if(courseId==='trace')TideDiveLogUI.pin(c,dive.state);TideRescueLessonUI.ring(c,dive.state,rescueMark(dive.state))}
  if(stageWalk&&stageWalk.actor.kind!=='counter')TideWalk.draw(c,view,stageWalk.actor,gameTime,prefs.steady);
  else if(tableHost&&festive&&!cue&&!movie)TideWalk.draw(c,view,tableHost,gameTime,prefs.steady);
  if(mode==='boss'&&boss&&!illustrated)boss.draw(c,drill?.racing?drawRace:null);
  if(mode==='guide'&&guiding)TideEscortArt.draw(c,guiding,waters[guiding.state.z],prefs.steady,homeTime);
  if(mode==='sail'&&voyage)voyage.draw(c);
  if(sheet)sheet.painted=true
 }
 if(modal&&!busy&&modalPlayer)modalPlayer.tick(dt);
 requestAnimationFrame(frame)
}
function turn(on){
 // 触屏横竖屏切换期间看不到完整舞台。停住火候、水下耗氧和小赛，等玩家手动继续。
 if(touchHints())interruptPlay();else releaseInput();
 const active=narrow.matches&&on;
 if(kitchen.firstElementChild)kitchen.dispatchEvent(new Event('tide-turn'));
 document.body.classList.toggle('turned',active);
 by('turn').textContent=active?'恢复竖屏':'锁定竖屏时，点此横向放大';
 by('turn').setAttribute('aria-pressed',String(active));
 by('turn').blur()
}
by('turn').onclick=()=>turn(!document.body.classList.contains('turned'));
narrow.addEventListener('change',()=>turn(false));
function saveBeforeHide(){
 if(audience)return;
 if(onStrand())save();
 if(mode==='sail'&&voyage?.state.active)save();
 keepCatch(true);
 if(movie?.advance&&g.passage?.step==='caption'){
  const ms=Math.floor(movie.beat.elapsed*1000);
  if(ms>g.passage.elapsedMs){g.passage.elapsedMs=ms;save()}
 }
}
function suspendPlay(){
 mixer.hide(true);interruptPlay();saveBeforeHide()
}
function resumeAudio(){if(!document.hidden)mixer.hide(false)}
window.addEventListener('pagehide',suspendPlay);
window.addEventListener('pageshow',resumeAudio);
window.addEventListener('pointerup',e=>{
 if(e.pointerType==='pen'||e.pointerType==='touch'&&mixer.status.context!=='running')audio()
},{passive:true});
window.addEventListener('touchend',audio,{passive:true,once:true});
document.addEventListener('freeze',suspendPlay);
document.addEventListener('resume',resumeAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendPlay();else resumeAudio()});
if(!review)window.addEventListener('storage',e=>{
 if(e.key!==null&&e.key!==keyName&&e.key!==keyName+'.return'||!otherJourney())return;
 if(mode==='title'&&!modal&&persistent){readSave();title();return}
 if(modal&&overlay.querySelector('[aria-label="暂停"]')&&mode!=='guide')menu();
 if(persistent){persistent=false;toast(forkNotice(),5100)}
});
readSettings();readSave();title();
if(review?.entry){
 const jump=review.entry.coast?.(window.location.hash)??review.entry.at(window.location.hash,P);
 if(jump){
  reviewExtra=jump.group==='C'&&jump.i>=12;
  reviewRun=jump.group==='A'?'after':jump.group==='R';
  reviewIntro=jump.group==='C'?review.entry.intro(jump.i):null;
  if(Object.hasOwn(review.harborStarts,jump.group))reviewSet={group:jump.group,part:Math.floor(jump.i/6)};
  saved=jump.record;
  // 在导航内等待 iframe 获得焦点后再启动。装载时的焦点交接不能中断出航或消耗氧气。
  if(jump.open?.startsWith('walk-')&&window!==window.top&&document.readyState!=='complete'){
   $game.style.visibility='hidden';
   window.addEventListener('load',()=>requestAnimationFrame(()=>{
    $game.style.removeProperty('visibility');begin(false,jump.open)
   }),{once:true})
  }else begin(false,jump.open)
 }
}
// 在第一次输入可能到达之前选定音乐。播放仍等真实手势解锁。
mixScene();requestAnimationFrame(frame)
})();
