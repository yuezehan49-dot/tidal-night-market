/* 只在输入手势内启用音频。两条音轨交接，音效和水深环境声各走自己的增益。 */
((root)=>{
'use strict';
const scenes={theme:'主题曲 · 潮灯海风',harbor:'白昼码头',market:'夜市',sea:'海底',boss:'锈潮号',home:'老屋',deep:'深海',festival:'节庆',tower:'灯塔岬'};
const fade=.92;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// 夜市的业务场景保持 market。具体曲目、鼓轨和人声底由客席状态决定。
const cues={
 open:{key:'marketOpen',fallback:'theme',title:'开摊'},
 full:{key:'marketFull',fallback:'festival',title:'客满'},
 close:{key:'marketClose',fallback:'home',title:'打烊'}
};
const stems={marketBeat:'beat',marketCrowd:'crowd'};
const tracks=new Set([...Object.keys(scenes),...Object.values(cues).map(v=>v.key),...Object.keys(stems)]);
function tune(input={},base={fade,open:.94,full:1,close:.8,beat:.76,crowd:.58}){
 const o={...base};
 for(const k of Object.keys(base)){
  const v=input?.[k];
  if(Number.isFinite(v))o[k]=k==='fade'?clamp(v,.08,5):clamp(v,0,1)
 }
 return o
}
function serviceCue(rush,paid=false){
 if(!rush)return paid?'close':'open';
 if(rush.ended||rush.closed)return rush.receipts?.length?'close':'open';
 // 点火前留出开摊乐句。开锅后补位的客人接着原曲，不因换单来回切歌。
 const seats=rush.stoves?.filter(Boolean)||[];
 return rush.orders?.length>=2&&(rush.receipts?.length||seats.length>=2&&(seats.some(s=>s.stage!=='cold')||rush.time>=3))?'full':'open'
}
function scene(mode,period,room,activity,shore=''){
 if(activity==='sea'||mode==='dive'||mode==='guide')return 'sea';
 if(mode==='boss'||activity==='boss')return 'boss';
 if(mode==='title'||mode==='opening')return 'theme';
 if(room||activity==='home')return 'home';
 if(activity==='festival')return 'festival';
 if(activity==='market'||mode==='harbor'&&period!=='day')return 'market';
 return mode==='harbor'&&shore==='west'?'tower':'harbor'
}
function panelScene(title){
 if(/老屋|二楼/.test(title))return 'home';
 if(/锈潮号演练|锈潮号.*第 *[1-3] *阶段/.test(title))return 'boss';
 return /红棚|开摊|晚市|双灶|掌勺|备菜|菜谱|夜市节庆|游客船|潮汐日历/.test(title)?'market':''
}
function settings(value,legacy=true){
 const b=(k,fallback)=>typeof value?.[k]==='boolean'?value[k]:fallback;
 const volume=(k,v)=>Number.isFinite(value?.[k])?clamp(Math.round(value[k]),0,100):v;
 return {music:b('music',legacy),effects:b('effects',legacy),ocean:b('ocean',true),
  musicVolume:volume('musicVolume',56),effectsVolume:volume('effectsVolume',78)}
}
// 主清单优先。旧分镜及增量拟音只复用同类录音，不让缺音键意外变成一声点击。
const alternates={
 tap:['foleyTap'],open:['foleyOpen'],coin:['foleyCoin'],bubble:['foleyBubble'],
 cast:['foleyCast'],chop:['foleyChop'],bowl:['foleyScoop','stamp'],knock:['foleyChop','chop','stamp'],
 good:['perfect'],bad:['miss'],tin:['miss'],bell:['perfect','foleyCoin'],paper:['foleyOpen','open'],
 dive:['foleyCast','cast'],wave:['foleyCast','cast'],simmer:['cook'],reply:['horn'],reply2:['horn']
};
// 收网、起锅、收款和命中的录音若均不可用，仅保留短促的滤波噪声和衰减尾音。
const layers={
 cook:[['noise',3300,890,.09,.15],['noise',1600,490,.53,.056,.045]],
 hit:[['noise',4700,340,.059,.17],['noise',190,56,.234,.16]],
 coin:[['noise',6400,2900,.034,.08],['noise',3050,1310,.22,.036,.052]],
 net:[['noise',2400,480,.19,.17],['noise',1320,250,.37,.078,.052]]
};
// 缺少录音时，沿用原有风浪、炖煮噪声做无旋律的临时底声。正式音轨优先。
function roomTone(name){
 if(name==='theme')name='home';if(name==='deep')name='sea';if(name==='festival')name='market';if(name==='tower')name='harbor';
 const [smoothing,level,cycles]={harbor:[.22,.18,2],market:[.43,.085,7],sea:[.073,.29,1],boss:[.105,.26,10],home:[.29,.07,4]}[name];
 const hz=12000,n=hz*5,data=new Uint8Array(n+44),v=new DataView(data.buffer);
 const label=(off,s)=>{for(let i=0;i<s.length;i++)data[off+i]=s.charCodeAt(i)};
 label(0,'RIFF');v.setUint32(4,n+36,true);label(8,'WAVEfmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,hz,true);v.setUint32(28,hz,true);
 v.setUint16(32,1,true);v.setUint16(34,8,true);label(36,'data');v.setUint32(40,n,true);
 let last=0,seed=212023;
 for(let i=0;i<n;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;last+=(seed/2147483648-1-last)*smoothing;
  const shape=.69+.31*Math.cos(i*cycles*2*Math.PI/n);
  data[44+i]=128+Math.round(127*last*level*shape*Math.min(1,i/100,(n-i-1)/100))
 }
 return data
}
function create({host=root,bank={},levels={},adapt={},mount,load=()=>null,store=()=>{},legacy=true}={}){
 let options;try{options=settings(load(),legacy)}catch{options=settings(null,legacy)}
 let ctx,master,music,effects,ocean,send,water,noise,playing=null,hidden=false,wanted='home';
 let nextWhale=0,nextBubble=0,depth=0,latest=0,suspended=false;
 const isWater=()=>wanted==='sea'||wanted==='deep';
 const decoded=Object.create(null),streams={},beds={},broken=new Set(),lastFx=new Map(),decks=[];
 const shots=new Map();let closed=false;
 const parts={};let phase='',score=tune(adapt);
 const clips=Object.fromEntries(Object.keys(bank).filter(id=>!tracks.has(id)).map(id=>[id,'loading']));
 function gain(to,value){
  const g=ctx.createGain();g.gain.value=value;g.connect(to);return g
 }
 function ramp(param,value,duration=.04){
  const t=ctx.currentTime;
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);
  else{const current=param.value;param.cancelScheduledValues(t);param.setValueAtTime(current,t)}
  param.linearRampToValueAtTime(value,t+duration)
 }
 function mix(){
  if(!music)return;
  ramp(music.gain,options.music?options.musicVolume*.01:0);
  ramp(effects.gain,options.effects?options.effectsVolume*.01:0);
  ramp(ocean.gain,options.ocean&&isWater()?.78:0,.35)
 }
 function buffer(length){
  const b=ctx.createBuffer(1,Math.round(ctx.sampleRate*length),ctx.sampleRate),data=b.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  return b
 }
 function hiss(){return noise??=buffer(2)}
 function stream(id){
  if(streams[id]||!decoded[id])return;
  const src=ctx.createBufferSource();src.buffer=decoded[id];src.loop=true;
  const volume=gain(water,0);src.connect(volume);src.start();
  streams[id]={src,volume}
 }
 function startOcean(){
  if(!water){
   water=ctx.createBiquadFilter();water.type='lowpass';water.frequency.value=800;water.Q.value=.45;
   water.connect(ocean);nextWhale=ctx.currentTime+2;nextBubble=ctx.currentTime+.22
  }
  if(!streams.current&&!decoded.current&&(!bank.current||clips.current==='failed'))decoded.current=hiss();
  stream('current');stream('abyss')
 }
 // 切后台或关闭音效时丢弃未响完的短音，避免回到游戏时补播。
 function trackShot(source,bus,at){
  source.onended=()=>shots.delete(source);
  source.start(at);shots.set(source,bus)
 }
 function stopShots(bus){
  for(const [source,to] of shots){
   if(bus&&bus!==to)continue;
   shots.delete(source);
   try{source.stop()}catch{}
  }
 }
 function stopOcean(){
  stopShots(ocean);
  for(const [k,s] of Object.entries(streams)){s.src.stop(ctx.currentTime+.43);delete streams[k]}
  water=null;depth=-1
 }
 function init(){
  ctx=new (host.AudioContext||host.webkitAudioContext)({latencyHint:'interactive'});
  const limit=ctx.createDynamicsCompressor();
  limit.threshold.value=-8;limit.knee.value=6;limit.ratio.value=12;limit.attack.value=.004;limit.release.value=.17;
  limit.connect(ctx.destination);master=gain(limit,1);
  music=gain(master,0);effects=gain(master,0);ocean=gain(effects,0);
  const reverb=ctx.createConvolver(),ir=buffer(.48),data=ir.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]*=Math.pow(1-i/data.length,3.6);
  reverb.buffer=ir;send=gain(reverb,.17);reverb.connect(effects);
  for(const [name,src] of Object.entries(bank)){
   if(tracks.has(name))continue;
   const fail=()=>{if(clips[name]==='loading')clips[name]='failed'};
   const ready=b=>{if(b?.length>0){decoded[name]=b;clips[name]='ready'}else fail()};
   try{
    const bytes=Uint8Array.from(host.atob(src.split(',')[1]),c=>c.charCodeAt(0));
    const result=ctx.decodeAudioData(bytes.buffer,ready,fail);
    result?.then(ready,fail)
   }catch{fail()}
  }
  mix()
 }
 function bed(name){
  if(!beds[name])beds[name]=host.URL.createObjectURL(new host.Blob([roomTone(name)],{type:'audio/wav'}));
  return beds[name]
 }
 function deck(bus=music,main=true){
  const media=host.document.createElement('audio');
  media.loop=true;media.preload='auto';media.setAttribute('playsinline','');
  const volume=gain(bus,0);
  ctx.createMediaElementSource(media).connect(volume);
  const d={media,volume,revision:0,stop:0,ready:false};
  mount?.appendChild(media);if(main)decks.push(d);return d
 }
 function stop(d,delay){
  d.revision++;d.media.removeAttribute('id');d.ready=false;
  host.clearTimeout(d.stop);ramp(d.volume.gain,0,delay);
  d.stop=host.setTimeout(()=>{
   if(playing===d)return;
   d.media.pause();d.media.removeAttribute('src');d.media.load();d.media.dataset.state='idle';d.stop=0
  },Math.ceil(delay*1000)+10)
 }
 function track(){
  // 标题与第一幕共用一条主题音轨。开摊变奏到齐后仍可单独覆盖，解码失败就回到旧曲。
  if(wanted==='theme'&&(!bank.theme||broken.has('theme')))return 'home';
  const c=cues[phase];
  if(c){
   for(const key of [c.key,c.fallback,'market'])if(bank[key]&&!broken.has(key))return key
  }
  return wanted
 }
 function level(d){
  return (levels[d.name]?.[0]??.68)*(score[phase]??1)
 }
 // 鼓轨走音乐总线，人群走音效总线。未交付的轨道不建播放器。
 function gains(){
  if(!ctx||hidden)return;
  for(const [key,d] of Object.entries(parts)){
   if(d.stop)continue;
   const enable=phase==='full'&&(key==='marketCrowd'||playing?.ready)&&!broken.has(key);
   const audible=key==='marketBeat'?options.music&&options.musicVolume:options.effects&&options.effectsVolume;
   const on=enable&&audible&&d.ready;
   ramp(d.volume.gain,on?score[stems[key]]*(levels[key]?.[0]??.4):0,score.fade)
  }
 }
 function stopPart(d,seconds){
  if(!d||d.stop||d.media.paused&&!d.ready&&!d.loading)return;
  const version=++d.revision;
  d.loading=false;d.ready=false;
  ramp(d.volume.gain,0,seconds);
  d.stop=host.setTimeout(()=>{
   if(version!==d.revision)return;
   d.media.pause();d.media.dataset.state='idle';d.stop=0
  },Math.ceil(seconds*1000)+15)
 }
 let checkBeat=0;
 function alignBeat(force=false){
  const d=parts.marketBeat;
  if(!d?.ready||!playing?.ready||hidden||phase!=='full'||d.stop)return;
  if(!force&&ctx.currentTime<checkBeat)return;
  checkBeat=ctx.currentTime+1.5;
  const media=d.media,main=playing.media,loop=media.duration||levels.marketBeat?.[1];
  if(!(loop>0&&Number.isFinite(main.currentTime)))return;
  const rate=main.playbackRate||1,pos=main.currentTime%loop;
  if(media.playbackRate!==rate)media.defaultPlaybackRate=media.playbackRate=rate;
  // 两个媒体元素的首帧与循环边界有少许出入。只在真正错拍时跳转，避免频繁重解码。
  const delta=Math.abs(media.currentTime-pos);
  if(force||Math.min(delta,Math.abs(loop-delta))>.095)try{media.currentTime=pos}catch{}
 }
 function layersForShift(){
  if(!ctx||hidden)return;
  for(const key of Object.keys(stems)){
   let d=parts[key];
   const enabled=key==='marketBeat'?options.music&&options.musicVolume:options.effects&&options.effectsVolume;
   if(!bank[key]||!enabled||broken.has(key)||phase!=='full'||(key==='marketBeat'&&!playing)){
    stopPart(d,phase==='full'?.08:score.fade);continue
   }
   if(!d){
    d=parts[key]=deck(key==='marketBeat'?music:effects,false);
    d.media.dataset.layer=key;d.media.src=bank[key]
   }
   if(d.loading||d.ready&&!d.media.paused)continue;
   const media=d.media,version=++d.revision;
   host.clearTimeout(d.stop);d.stop=0;d.loading=true;d.ready=false;
   const ok=()=>{
    if(version!==d.revision)return;
    d.ready=true;d.loading=false;media.dataset.state='playing';if(key==='marketBeat')alignBeat(true);gains()
   };
   const fail=err=>{
    if(version!==d.revision)return;
    d.ready=false;d.loading=false;media.pause();media.dataset.state='blocked';
    if(!['NotAllowedError','AbortError'].includes(err?.name))broken.add(key)
   };
   media.dataset.state='loading';
   try{Promise.resolve(media.play()).then(ok,fail)}catch(e){fail(e)}
  }
  gains()
 }
 function paintCue(){
  if(!playing)return;
  const m=playing.media;
  Object.assign(m.dataset,{scene:wanted,cue:phase,track:playing.name});
  if(playing.ready)ramp(playing.volume.gain,level(playing),score.fade)
 }
 function setScore(values){
  score=tune(values,score);
  if(ctx&&!hidden){paintCue();gains()}
  return {...score}
 }
 function start(d){
  const {media}=d,version=++d.revision;
  const stale=()=>d!==playing||d.revision!==version;
  media.dataset.state='loading';
  const success=()=>{
   if(stale()||hidden)return;
   media.dataset.state='playing';d.ready=true;paintCue();alignBeat(true);gains()
  };
  const fail=error=>{
   if(stale())return;
   d.ready=false;media.dataset.state='blocked';
   if(media.dataset.source==='asset'&&error?.name!=='NotAllowedError'&&error?.name!=='AbortError'){
    broken.add(d.name);if(wanted==='tower')wanted='harbor';
    playing=null;media.pause();media.removeAttribute('id');changeTrack()
   }
  };
  try{Promise.resolve(media.play()).then(success,fail)}catch(e){fail(e)}
 }
 function changeTrack(force=false){
  if(!ctx||hidden||!music)return;
  const key=track(),isAsset=!!bank[key]&&!broken.has(key);
  if(!options.music||!options.musicVolume||isWater()&&!options.ocean&&!isAsset){
   if(playing){stop(playing,.07);playing=null}
   layersForShift();return
  }
  if(playing?.name===key){
   if(force&&(playing.media.paused||playing.media.dataset.state==='blocked'))start(playing);
   if(playing.media.dataset.cue!==phase||playing.media.dataset.scene!==wanted)paintCue();
   if(!force||phase==='full'&&Object.values(parts).some(d=>!d.ready&&!d.loading&&!d.stop))layersForShift();
   return
  }
  const old=playing;
  let d=decks.find(v=>v!==old&&v.name===key&&v.stop);
  const reuse=!!d;
  if(!d)d=decks.find(v=>v!==old&&!v.stop)||(decks.length<3?deck():decks.find(v=>v!==old));
  host.clearTimeout(d.stop);d.stop=0;
  if(old)stop(old,score.fade);
  d.name=key;playing=d;
  if(!reuse){
   d.media.pause();d.volume.gain.cancelScheduledValues(ctx.currentTime);d.volume.gain.setValueAtTime(0,ctx.currentTime);
   d.media.src=isAsset?bank[key]:bed(wanted);
   // 保留编曲方的原文件和音高。评审指定的三首短循环在支持保调的播放器上延至 60 秒。
   const duration=levels[key]?.[1];
   const rate=isAsset&&['harbor','market','boss'].includes(key)&&duration>=48&&duration<60&&'preservesPitch' in d.media?duration/60:1;
   if('preservesPitch' in d.media)d.media.preservesPitch=true;
   d.media.defaultPlaybackRate=d.media.playbackRate=rate
  }
  d.media.id='bgm';d.media.dataset.source=isAsset?'asset':'ambience';paintCue();start(d);layersForShift()
 }
 function unlock(){
  if(closed||hidden||!options.effects&&!options.music)return;
  try{
   if(!ctx&&host.navigator?.userActivation?.isActive===false)return;
   if(!ctx)init();
   if(ctx.state!=='running'&&!suspended){suspended=true;Promise.resolve(ctx.resume()).catch(()=>{}).finally(()=>{suspended=false})}
   changeTrack(true)
  }catch{/* 音频不可用时保留无声游玩 */}
 }
 function configure(values){
  options=settings({...options,...values});try{store({...options})}catch{}
  if(closed)return {...options};
  mix();changeTrack();
  if(!options.effects||!options.effectsVolume)stopShots(effects);
  if(!options.ocean||!options.effects||!options.effectsVolume)stopOcean();
  return {...options}
 }
 function hide(value){
  if(closed||hidden===!!value)return;
  hidden=!!value;
  if(!ctx)return;
  try{
   if(hidden){
    stopShots();lastFx.clear();
    for(const d of [...decks,...Object.values(parts)]){d.media.pause();d.media.dataset.state='paused';d.loading=d.ready=false;d.revision++}
    for(const d of Object.values(parts)){host.clearTimeout(d.stop);d.stop=0}
    ctx.suspend()?.catch(()=>{})
   }else{unlock();if(phase==='full')layersForShift()}
  }catch{}
 }
 function playSample(id,to,level){
  if(!decoded[id])return false;
  try{
   const source=ctx.createBufferSource(),node=gain(to,level);source.buffer=decoded[id];
   source.connect(node);if(to===effects)node.connect(send);trackShot(source,to,ctx.currentTime);return true
  }catch{return false}
 }
 function texture([,from,toHz,length,level,delay=0]){
  const t=ctx.currentTime+delay,end=t+length,v=gain(effects,0);
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  src.buffer=hiss();src.connect(filter);filter.type='lowpass';
  filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(toHz,end);
  v.gain.setValueAtTime(.00001,t);v.gain.linearRampToValueAtTime(level,t+(length>.5?.18*length:.002));
  v.gain.exponentialRampToValueAtTime(.00001,end);filter.connect(v);v.connect(send);
  trackShot(src,effects,t);src.stop(end+.01)
 }
 function trigger(kind,to,scale){
  const play=id=>playSample(id,to,(levels[id]?.[0]??.72)*scale);
  if(play(kind))return kind;
  if(Object.hasOwn(alternates,kind))for(const id of alternates[kind])if(play(id))return id;
  if(to===effects&&Object.hasOwn(layers,kind)){
   for(const layer of layers[kind])texture(layer);
   return 'noise'
  }
  return ''
 }
 function sfx(kind='tap'){
  if(closed||!ctx||!effects||hidden||!options.effects||!options.effectsVolume||ctx.state!=='running')return;
  const now=ctx.currentTime;
  if(now-(lastFx.get(kind)??-1)<.032)return;
  const key=trigger(kind,effects,kind==='tap'?.49:kind==='reply'||kind==='reply2'?.28:.8);
  if(key)lastFx.set(kind,now);
  return key
 }
 function update(name,meters=0,cue=''){
  if(closed||!Object.hasOwn(scenes,name))return;
  if(name==='tower'&&(!bank.tower||broken.has('tower')))name='harbor';
  if(name==='sea'&&(meters>=35||wanted==='deep'&&meters>32))name='deep';
  const p=name==='market'&&Object.hasOwn(cues,cue)?cue:'';
  if(name!==wanted||p!==phase){wanted=name;phase=p;mix();changeTrack();if(!isWater())stopOcean()}
  if(phase==='full'&&parts.marketBeat)alignBeat();
  if(!ctx||hidden||ctx.state!=='running'||!isWater()||!options.ocean||!options.effects||!options.effectsVolume)return;
  const t=ctx.currentTime;
  if(t<latest)return;
  latest=t+.085;
  startOcean();
  const d=clamp(Math.round(meters)||0,0,100);
  if(d!==depth||streams.current?.depth===undefined||streams.abyss&&streams.abyss.depth===undefined){
   depth=d;ramp(water.frequency,Math.max(260,1800-d*18),.24);
   const blend=streams.abyss?clamp((d-25)/20,0,1):0;
   for(const [key,q] of Object.entries(streams)){
    const vol=levels[key]?.[0]??.17;
    ramp(q.volume.gain,vol*(key==='abyss'?blend:1-blend),.35);q.depth=d
   }
  }
  if(t>=nextBubble){
   trigger('bubble',ocean,.45);
   nextBubble=t+.44+Math.random()*1.28
  }
  if(t>=nextWhale){
   playSample('whale',ocean,.3);
   nextWhale=t+11+Math.random()*10
  }
 }
 function close(){
  if(closed)return;
  closed=hidden=true;stopShots();stopOcean();
  for(const d of [...decks,...Object.values(parts)]){host.clearTimeout(d.stop);d.revision++;d.media.pause();d.media.remove()}
  for(const url of Object.values(beds))host.URL.revokeObjectURL(url);
  ctx?.close()?.catch(()=>{})
 }
 return {unlock,update,sfx,hide,configure,close,setScore,get score(){return {...score}},get options(){return {...options}},get samples(){return {...clips}},
  get status(){return {context:ctx?.state||'idle',scene:wanted,cue:phase,track:playing?.name||'',layers:Object.keys(parts).filter(k=>parts[k].ready),state:playing?.media.dataset.state||'idle',source:playing?.media.dataset.source||'none',depth}}}
}
const api={settings,scene,cues,serviceCue,tune,panelScene,create,scenes,fade,layers};
if(typeof module!=='undefined')module.exports=api;else root.TideSound=api
})(globalThis);
