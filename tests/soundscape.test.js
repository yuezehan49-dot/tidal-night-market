'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),S=require('../soundscape'),fs=require('node:fs'),path=require('node:path');
const flush=()=>new Promise(r=>setImmediate(r));
function fake(extra={},decode=null){
 const tracks=[],timers=new Map(),ramps=[],plays=[],saved=[];
 let next=0;
 function param(){
  return {value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(v,t){ramps.push([v,t])}}
 }
 const unit=()=>({gain:param(),frequency:param(),Q:param(),connect(dest){return dest},start(){plays.push(this)},stop(){}});
 class Context{
  constructor(){this.currentTime=0;this.sampleRate=8000;this.destination={};this.state='running'}
  createGain(){return unit()} createBufferSource(){return unit()} createOscillator(){return unit()}
  createBiquadFilter(){return unit()} createConvolver(){return unit()} createMediaElementSource(){return unit()}
  createDynamicsCompressor(){return Object.assign(unit(),{threshold:param(),ratio:param(),attack:param(),release:param(),knee:param()})}
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}
  suspend(){this.state='suspended'} resume(){this.state='running'} close(){}
 }
 if(decode)Context.prototype.decodeAudioData=decode;
 const host={AudioContext:Context,Blob,URL,atob,setTimeout:(f,ms)=>{timers.set(++next,f);return next},clearTimeout:id=>timers.delete(id),
  document:{createElement:()=>({dataset:{},paused:true,preservesPitch:true,setAttribute(){},removeAttribute(k){delete this[k]},
  play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},load(){},remove(){}})}};
 const api=S.create({host,bank:{...Object.fromEntries(Object.keys(S.scenes).map(k=>[k,'sample:'+k])),...extra},
  levels:{boss:[.62,48.696]},mount:{appendChild:a=>tracks.push(a)},store:s=>saved.push(s)});
 return {tracks,ramps,api,plays,saved,finish(){for(const f of timers.values())f();timers.clear()}}
}
test('七个场景按优先级播放实际 bgm 元素，水深切歌有回差，快速切换不叠播',async()=>{
 const {api,tracks,finish,ramps}=fake();
 for(const [label,scene] of [['奶奶的老屋 · 修缮与布置','home'],['锈潮号　·　第 2 阶段','boss'],['红棚小摊 · 晚市','market'],['今晚推荐 · 出海前','harbor']]){
  assert.equal(S.scene('harbor','day',false,S.panelScene(label)),scene)
 }
 api.update('harbor');assert.equal(tracks.length,0);api.unlock();
 for(const [mode,period,room,activity,depth,expected] of [
  ['harbor','day',false,'',0,'harbor'],['harbor','dusk',true,'',0,'home'],['harbor','day',false,'market',0,'market'],
  ['dive','day',false,'',20,'sea'],['dive','day',false,'',35,'deep'],['dive','day',false,'',33,'deep'],
  ['harbor','night',false,'sea',31,'sea'],['harbor','night',false,'festival',0,'festival'],['boss','day',false,'',0,'boss']]){
  api.update(S.scene(mode,period,room,activity),depth);await flush();
  const [bgm,...others]=tracks.filter(m=>m.id==='bgm');
  assert.ok(!others.length&&bgm.loop&&!bgm.paused);
  assert.deepEqual([bgm.dataset.scene,bgm.dataset.state],[expected,'playing']);
  if(expected==='boss')assert.ok(Math.abs(48.696/bgm.playbackRate-60)<.001)
 }
 assert.ok(tracks.length<=3);assert.ok(ramps.every(([,t])=>t<=1));finish();
 assert.equal(tracks.filter(m=>!m.paused).length,1);api.close()
});
test('后台暂停、恢复与音量持久化，静音只影响对应通道，试音有衰减尾音',async()=>{
 const {api,tracks,finish,saved,plays}=fake();api.unlock();await flush();
 api.configure({effects:false,musicVolume:28});api.sfx('coin');assert.equal(plays.length,0);
 assert.deepEqual(S.settings(saved.at(-1)),api.options);assert.equal(api.status.state,'playing');
 api.hide(true);assert.ok(tracks.every(t=>t.paused));api.hide(false);await flush();assert.equal(api.status.state,'playing');
 api.configure({music:false,effects:true});finish();assert.equal(api.status.state,'idle');
 for(const name of ['hit','cook','net','coin']){
  const n=plays.length;api.sfx(name);assert.ok(plays.length>=n+2);assert.ok(S.layers[name].some(l=>l[3]>.17))
 }
 assert.ok(tracks.every(t=>t.paused));assert.equal(S.settings({},false).music,false);
 assert.equal(S.settings({musicVolume:101}).musicVolume,100);api.close()
});
test('七首配乐、两种水声及二十枚采样均来自同一份本地清单，无联网加载',()=>{
 const base=path.resolve(__dirname,'..'),m=JSON.parse(fs.readFileSync(path.join(base,'素材/音频/audio-manifest.json')));
 const src=fs.readFileSync(path.join(base,'audioAssets.js'),'utf8');
 assert.equal(m.bgm.length,7);assert.equal(m.sfx.length,22);
 for(const q of [...m.bgm,...m.sfx]){
  const bytes=fs.readFileSync(path.join(base,q.file));assert.equal(bytes.length,q.bytes);
  assert.ok(src.includes(bytes.toString('base64')),q.id)
 }
 assert.ok(!src.includes('https:'))
});
test('采样支持回调与 Promise 解码。缺损收网和洋流自动降级，正常命中仍用原采样',async()=>{
 const urls=Object.fromEntries(['net','current','hit','coin'].map((key,n)=>[key,'data:audio/mp4;base64,'+Buffer.from([n]).toString('base64')]));
 const {api,plays}=fake(urls,(buffer,ready,fail)=>{
  switch(new Uint8Array(buffer)[0]){
   case 0:return Promise.reject(Error('invalid'));
   case 1:fail();return;
   case 2:ready({length:72,id:'hit'});return;
   case 3:return Promise.resolve({length:82,id:'coin'})
  }
 });
 assert.equal(api.samples.hit,'loading');api.unlock();await flush();
 assert.deepEqual(api.samples,{net:'failed',current:'failed',hit:'ready',coin:'ready'});
 api.sfx('hit');api.sfx('coin');assert.deepEqual(plays.map(p=>p.buffer?.id),['hit','coin']);
 api.sfx('net');assert.equal(plays.length,2+S.layers.net.length);
 api.update('sea',25);assert.ok(plays.at(-1).loop);
 api.configure({ocean:false});api.close()
});
