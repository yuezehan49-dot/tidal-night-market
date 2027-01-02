'use strict';
const test=require('node:test'),a=require('node:assert/strict'),S=require('../soundscape');
const flush=()=>new Promise(r=>setImmediate(r));
function kit({missing=[],broken=[],adapt,slow=false,activation}={}){
 const tracks=[],after=[],timers=new Set();
 const param=()=>({value:0,changes:[],linearRampToValueAtTime(v,t){this.value=v;this.changes.push([v,t])},
   setValueAtTime(v){this.value=v},cancelAndHoldAtTime(){},cancelScheduledValues(){}});
 const node=()=>({gain:param(),connect(to){this.to=to;return to}});
 let context;
 class Ctx{
  constructor(){context=this}
  currentTime=3;sampleRate=8000;state='running';destination={};
  createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}}
  createGain(){return node()}createConvolver(){return node()}
  createMediaElementSource(m){return m.chain=node()}
  createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}}
  close(){this.state='closed'}suspend(){this.state='suspended'}resume(){this.state='running'}
 }
 const host={navigator:{userActivation:activation},AudioContext:Ctx,URL,Blob,document:{createElement:()=>({
   paused:true,dataset:{},duration:24,currentTime:3.5,starts:0,
   setAttribute(){},removeAttribute(k){delete this[k]},play(){
    this.paused=false;this.starts++;
    if(broken.includes(this.src))return Promise.reject(Error('缺失素材'));
    if(slow)return new Promise(res=>after.push(res));
    return Promise.resolve()
   },pause(){this.paused=true},load(){},remove(){this.removed=true}
  })},setTimeout(fn){timers.add(fn);return fn},clearTimeout(id){timers.delete(id)}};
 const keys=['home','sea','festival','market','marketOpen','marketFull','marketClose','marketBeat','marketCrowd'];
 const bank=Object.fromEntries(keys.filter(k=>!missing.includes(k)).map(k=>[k,k]));
 const levels=Object.fromEntries(keys.map(k=>[k,[.5,24]]));
 const api=S.create({host,bank,levels,adapt,mount:{appendChild:m=>tracks.push(m)}});
 const drain=async()=>{for(const r of after.splice(0).reverse())r();await flush();for(const f of timers)f();timers.clear()};
 const shift=async cue=>{api.update('market',0,cue);await drain()};
 const main=()=>tracks.find(t=>t.id==='bgm');
 const live=()=>tracks.filter(t=>!t.paused).map(t=>t.src).sort();
 return {api,tracks,drain,shift,main,live,advance:n=>{context.currentTime+=n}}
}
test('乐 · 双灶点火或等位进入客满，空手取消不开打烊曲，末桌不中断',()=>{
 const q={orders:[0,1,2],stoves:[{stage:'cold'},{stage:'cold'}],time:0,receipts:[]};
 a.equal(S.serviceCue(q),'open');q.time=3;a.equal(S.serviceCue(q),'full');q.time=1;
 q.stoves[0].stage='hot';a.equal(S.serviceCue(q),'full');q.closed=true;a.equal(S.serviceCue(q),'open');
 q.closed=false;q.receipts.push({});q.stoves.pop();a.equal(S.serviceCue(q),'full');
 q.ended=true;a.equal(S.serviceCue(q),'close');a.equal(S.serviceCue(null,true),'close')
});
test('乐 · 夜市三段主旋律与独立鼓、人声层，重复推进不重播，音量和渐变独立可调',async()=>{
 const {api,shift,main,live,tracks}=kit({adapt:{fade:1.6,open:.8}});
 api.update('market',0,'open');a.equal(tracks.length,0);
 a.deepEqual(api.samples,{});api.unlock();await shift('open');a.deepEqual(live(),['marketOpen']);
 a.deepEqual(main().chain.to.gain.changes.at(-1),[.4,4.6]);
 await shift('full');a.deepEqual(live(),['marketBeat','marketCrowd','marketFull']);
 const before=tracks.map(t=>t.starts);
 for(let i=0;i<90;i++){api.unlock();api.update('market',0,'full')}
 a.deepEqual(tracks.map(t=>t.starts),before);
 const beat=tracks.find(m=>m.dataset.layer==='marketBeat'),crowd=tracks.find(m=>m.dataset.layer==='marketCrowd');
 a.equal(beat.chain.to.to,main().chain.to.to);a.notEqual(crowd.chain.to.to,beat.chain.to.to);
 a.equal(beat.currentTime,main().currentTime);
 api.setScore({full:.64,fade:.43,beat:.27,crowd:.38});
 a.deepEqual(main().chain.to.gain.changes.at(-1),[.32,3.43]);
 a.equal(beat.chain.to.gain.value,.135);a.equal(crowd.chain.to.gain.value,.19);
 await shift('close');a.deepEqual(live(),['marketClose']);a.equal(api.status.cue,'close');
 api.close();a.ok(tracks.every(t=>t.removed))
});
test('乐 · 音效与音乐各自静音，切后台与回前台，海底不残留鼓轨',async()=>{
 const {api,drain,shift,live}=kit();
 api.unlock();await shift('full');
 api.configure({musicVolume:0});await drain();a.deepEqual(live(),['marketCrowd']);
 api.configure({musicVolume:42,effects:false});await drain();a.deepEqual(live(),['marketBeat','marketFull']);
 api.configure({effects:true});await drain();api.hide(true);a.deepEqual(live(),[]);
 api.hide(false);await drain();a.deepEqual(live(),['marketBeat','marketCrowd','marketFull']);
 api.configure({ocean:false});api.update('sea');await drain();a.deepEqual(live(),['sea']);a.equal(api.status.cue,'');
 api.close()
});
test('乐 · 缺交、解码失败与过期回调不打断主声，连续切换播放器数量有上限',async()=>{
 const {api,shift,live,tracks,drain}=kit({missing:['marketOpen','marketClose'],broken:['marketFull','marketBeat']});
 api.unlock();await shift('open');a.deepEqual(live(),['market']);
 await shift('full');await drain();a.deepEqual(live(),['festival','marketCrowd']);
 await shift('close');a.deepEqual(live(),['home']);a.equal(api.status.scene,'market');
 for(let i=0;i<90;i++)api.update('market',0,['full','close','open'][i%3]);
 await drain();a.deepEqual(live(),['market']);a.ok(tracks.length<=5);api.close();
 const b=kit({slow:true});b.api.unlock();b.api.update('market',0,'full');b.api.update('market',0,'close');
 await b.drain();a.deepEqual(b.live(),['marketClose']);a.equal(b.api.status.state,'playing');b.api.close()
});
test('乐 · 非数值、越界及未定义编曲参数不影响总音量',()=>{
 const mix=S.tune({open:Infinity,beat:32,close:-7,unknown:true,fade:25,full:NaN});
 a.deepEqual(mix,{fade:5,open:.94,full:1,close:0,beat:1,crowd:.58});
 a.equal(S.tune({fade:0}).fade,.08)
});

test('乐 · 触屏首次按下尚无播放授权，抬手才启音，后台回来沿用这条已激活的音轨',async()=>{
 const activation={isActive:false}, {api,live,drain}=kit({activation});
 api.update('market',0,'open');api.unlock();await drain();
 a.deepEqual(live(),[]);a.equal(api.status.context,'idle');
 activation.isActive=true;api.unlock();await drain();
 a.deepEqual(live(),['marketOpen']);a.equal(api.status.context,'running');
 activation.isActive=false;api.hide(true);api.hide(false);await drain();
 a.deepEqual(live(),['marketOpen']);a.equal(api.status.state,'playing');
 a.equal(S.panelScene('潮汐日历 · 主打菜'),'market');api.close()
});

test('乐 · 主声较晚就绪仍对拍，循环附近不误跳，音轨淡出中切到后台再回来不漏层',async()=>{
 const {api,tracks,main,live,shift,drain,advance}=kit({slow:true});
 api.update('market',0,'full');api.unlock();
 const beat=tracks.find(t=>t.dataset.layer==='marketBeat');
 main().currentTime=9.5;beat.currentTime=.1;
 await drain();a.equal(beat.currentTime,9.5);
 main().currentTime=.03;beat.currentTime=23.96;
 advance(2);api.update('market',0,'full');a.equal(beat.currentTime,23.96);
 main().currentTime=2.1;beat.currentTime=1.81;
 advance(2);api.update('market',0,'full');a.equal(beat.currentTime,2.1);
 api.configure({effects:false});api.hide(true);api.configure({effects:true});
 await drain();a.deepEqual(live(),[]);
 api.hide(false);await drain();a.deepEqual(live(),['marketBeat','marketCrowd','marketFull']);
 await shift('open');a.deepEqual(live(),['marketOpen']);api.close()
});
