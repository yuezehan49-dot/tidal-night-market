'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),S=require('../soundscape');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file));
const tick=()=>new Promise(r=>setImmediate(r));
function rig(entries={},delay=false){
 const sources=[],wait=[],frames=[],bank={};
 const params=()=>({value:0,cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({gain:params(),frequency:params(),Q:params(),connect(dest){return dest}});
 let ctx;
 class Context{
  constructor(){ctx=this}
  destination={};currentTime=0;state='running';sampleRate=8000;
  createGain(){return node()}
  createDynamicsCompressor(){return {...node(),threshold:params(),ratio:params(),attack:params(),release:params(),knee:params()}}
  createConvolver(){return node()}
  createBiquadFilter(){return node()}
  createBuffer(ch,n){return {length:n,getChannelData:()=>new Float32Array(n)}}
  createBufferSource(){
   return {...node(),start(){sources.push(this)},stop(at){if(at==null)this.stopped=true}}
  }
  decodeAudioData(raw,ready,fail){
   const key=Buffer.from(raw).toString();
   const go=()=>entries[key]?ready({length:1,id:key}):fail();
   if(delay)wait.push(go);else go()
  }
  suspend(){this.state='suspended'}
  resume(){this.state='running'}
  close(){this.state='closed';frames.push('closed')}
 }
 for(const id of Object.keys(entries))bank[id]='data:audio/wav;base64,'+Buffer.from(id).toString('base64');
 const sound=S.create({host:{AudioContext:Context,atob},bank,load:()=>({music:false})});
 sound.unlock();
 return {sound,ctx,sources,frames,finish:()=>wait.splice(0).forEach(f=>f())}
}
test('增量拟音按独立键编入，六个同名键不挤掉原录音，打包资源长度和音量符合清单',()=>{
 const next=JSON.parse(read('素材/音频/audio-next.json'));
 const ids={'coin-earn':'foleyCoin','bubble-rise':'foleyBubble','ui-click':'foleyTap','ui-open':'foleyOpen',
  'chop-slice':'foleyChop','net-cast':'foleyCast','jar-scoop':'foleyScoop'};
 const code=read('audioAssets.js').toString();
 const mix=JSON.parse(code.match(/TideAudioMix=Object\.freeze\(([^\n]+)\);/)[1]);
 for(const entry of next.sfx){
  const name=ids[entry.id.slice(4)],data=read(entry.file);
  a.ok(name);a.equal(data.length,entry.bytes);
  a.deepEqual(mix[name],[entry.volume,entry.duration]);
  const bytes=data.toString('base64');a.ok(code.includes('"'+name+'":"data:audio/wav;base64,'+bytes+'"'));
  a.equal(code.indexOf(bytes),code.lastIndexOf(bytes))
 }
 a.equal(next.sfx.length,7)
});
test('没有振荡器也能播旧分镜，已解码主采样优先，主采样损坏只回到对应拟音',()=>{
 const {sound,sources}=rig({coin:1,foleyCoin:1,open:0,foleyOpen:1,tap:0,foleyTap:1,
  foleyScoop:1,foleyChop:1,foleyCast:1,stamp:1,perfect:1,cook:1,miss:1,horn:1});
 const cues={coin:'coin',open:'foleyOpen',tap:'foleyTap',knock:'foleyChop',bowl:'foleyScoop',paper:'foleyOpen',
  bell:'perfect',good:'perfect',bad:'miss',tin:'miss',dive:'foleyCast',wave:'foleyCast',simmer:'cook',reply:'horn',reply2:'horn'};
 for(const [name,id] of Object.entries(cues))a.equal(sound.sfx(name),id);
 a.deepEqual(sources.map(s=>s.buffer.id),Object.values(cues));
 for(const kind of ['unknown','__proto__','constructor','toString','whale'])a.equal(sound.sfx(kind),'');
 a.equal(sources.length,Object.keys(cues).length);
 a.doesNotMatch(read('soundscape.js').toString(),/createOscillator|OscillatorNode/);
 sound.close()
});
test('缺录音的四个关键动作仍有短暂非音调反馈，未知提示不响，水下不会合成鲸叫或气泡',()=>{
 const {sound,ctx,sources}=rig({current:0,hit:0});
 for(const k of ['cook','net','hit','coin']){
  a.equal(sound.sfx(k),'noise');a.equal(sound.sfx(k),undefined)
 }
 a.equal(sources.length,8);a.equal(sound.sfx('bell'),'');
 sound.update('sea',4);ctx.currentTime=15;sound.update('sea',4);
 a.equal(sources.length,9);a.ok(sources.at(-1).loop);
 sound.close()
});
test('触摸首帧尚未解码时不会挡住下一次有效输入，静音和退后台不会在恢复时补响',async()=>{
 const {sound,ctx,sources,frames,finish}=rig({tap:1,bubble:0,foleyBubble:1,current:1},true);
 a.equal(sound.sfx('tap'),'');finish();a.equal(sound.sfx('tap'),'tap');
 a.equal(sound.sfx('tap'),undefined);
 sound.update('sea',6);ctx.currentTime=2.5;sound.update('sea',6);
 const bubble=sources.at(-1);a.equal(bubble.buffer.id,'foleyBubble');
 sound.configure({ocean:false});a.ok(bubble.stopped);a.ok(!sources[0].stopped);
 sound.hide(true);a.ok(sources[0].stopped);a.equal(ctx.state,'suspended');
 sound.sfx('tap');sound.hide(false);await tick();a.equal(sources.length,3);
 a.equal(sound.sfx('tap'),'tap');sound.configure({effectsVolume:0,ocean:true});
 a.ok(sources.at(-1).stopped);sound.sfx('tap');ctx.currentTime=12;sound.update('sea',7);
 a.equal(sources.length,4);sound.close();sound.close();sound.unlock();a.deepEqual(frames,['closed'])
});
test('晚市三段专用曲和两条叠轨各自随包，客满主曲与鼓轨等长且音量来自交接清单',()=>{
 const plan=JSON.parse(read('素材/音频/audio-next.json')),bank=read('audioAssets.js').toString();
 const mix=JSON.parse(bank.match(/TideAudioMix=Object\.freeze\(([^\n]+)\);/)[1]);
 const score=JSON.parse(bank.match(/TideMarketMix=Object\.freeze\(([^\n]+)\);/)[1]);
 a.deepEqual(score,plan.marketMix);a.deepEqual(S.tune(score),score);
 const slots={open:S.cues.open.key,full:S.cues.full.key,close:S.cues.close.key,beat:'marketBeat',crowd:'marketCrowd'};
 const paths=new Set();
 for(const [stem,id] of Object.entries(slots)){
  const entry=plan.bgm.find(row=>row.id==='bgm-market-'+stem);
  a.ok(entry,id);paths.add(entry.file);a.deepEqual(mix[id],[entry.volume,entry.duration]);
  const bytes=read(entry.file);a.equal(bytes.length,entry.bytes);
  a.ok(bank.includes('"'+id+'":"data:audio/mp4;base64,'+bytes.toString('base64')+'"'),id)
 }
 a.equal(paths.size,5);a.ok(Math.abs(mix.marketFull[1]-mix.marketBeat[1])<.01)
});
