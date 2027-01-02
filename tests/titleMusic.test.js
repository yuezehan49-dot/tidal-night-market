'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../soundscape');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup({available=true,dedicated=false,broken=[]}={}){
 const players=[],timers=new Set();
 const gain=()=>({value:0,cancelAndHoldAtTime(){},cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v}});
 const node=()=>({gain:gain(),connect(dest){this.next=dest;return dest}});
 class AudioContext{
  state='running';currentTime=0;sampleRate=8000;destination={};
  createDynamicsCompressor(){return {...node(),threshold:gain(),knee:gain(),ratio:gain(),attack:gain(),release:gain()}}
  createGain(){return node()} createConvolver(){return node()}
  createMediaElementSource(m){return m.route=node()}
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}
  suspend(){this.state='suspended'} resume(){this.state='running'} close(){this.state='closed'}
 }
 const host={AudioContext,setTimeout(f){timers.add(f);return f},clearTimeout(f){timers.delete(f)},
  document:{createElement(){return {dataset:{},paused:true,starts:0,preservesPitch:true,setAttribute(){},
   removeAttribute(k){delete this[k]},load(){},remove(){},pause(){this.paused=true},
   play(){this.starts++;this.paused=false;return broken.includes(this.src)?Promise.reject(Error('本地解码失败')):Promise.resolve()}
  }}}
 };
 const bank={home:'home',market:'market',festival:'festival',harbor:'harbor'};
 if(available)bank.theme='theme';
 if(dedicated)bank.marketOpen='dedicated';
 const mixer=S.create({bank,host,levels:{theme:[.71,68.571429]},mount:{appendChild(m){players.push(m)}}});
 const step=async(name,cue='')=>{
  mixer.update(name,0,cue);mixer.unlock();await flush();
  for(const f of timers)f();timers.clear();
  const live=players.filter(m=>!m.paused);
  a.ok(live.length<=1);return live[0]
 };
 return {step,players,mixer}
}
test('潮灯海风 · 正式音频库只打包一份原文件，时长、音量与清单一致',()=>{
 const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f));
 const q=JSON.parse(read('素材/音频/audio-next.json')).bgm.find(item=>item.id==='bgm-theme');
 const file=read(q.file),packed=read('audioAssets.js').toString();
 a.equal(file.length,q.bytes);a.equal(file.toString('ascii',4,8),'ftyp');
 const mark='"theme":"data:audio/mp4;base64,'+file.toString('base64')+'"';
 a.ok(packed.includes(mark));a.equal(packed.indexOf(mark),packed.lastIndexOf(mark));
 a.ok(packed.includes('"theme":'+JSON.stringify([q.volume,q.duration])))
});
test('潮灯海风 · 标题至序章不断拍，回家和抵港仍使用各自原曲',async()=>{
 const {step,mixer,players}=setup();
 mixer.update(S.scene('title','day',false,''));a.equal(players.length,0);a.deepEqual(mixer.samples,{});
 const theme=await step('theme');a.equal(theme.src,'theme');a.equal(theme.playbackRate,1);a.ok(theme.loop);
 theme.currentTime=9;
 for(let i=0;i<10;i++)a.equal(await step(S.scene('opening','day',true,'home')),theme);
 a.equal(theme.starts,1);a.equal(theme.currentTime,9);a.equal(theme.route.next.gain.value,.71);
 a.equal((await step(S.scene('harbor','day',false,''))).src,'harbor');
 a.equal((await step(S.scene('harbor','night',true,''))).src,'home');
 a.equal(S.scene('title','day',false,'boss'),'boss');a.equal(S.scene('title','day',false,'sea'),'sea');
 mixer.close()
});
test('潮灯海风 · 开摊沿用主题，客满、收摊和重新开张各自换曲，静音仍有效',async()=>{
 const {step,mixer}=setup(),m=await step('theme');
 a.equal(await step('market','open'),m);a.equal(m.starts,1);
 a.equal(m.dataset.scene,'market');a.equal(m.dataset.cue,'open');a.equal(m.route.next.gain.value,.71*.94);
 a.equal((await step('market','full')).src,'festival');a.equal((await step('market','close')).src,'home');
 a.equal((await step('market','open')).src,'theme');
 mixer.configure({music:false});a.equal(await step('theme'),undefined);
 mixer.configure({music:true,musicVolume:0});a.equal(await step('theme'),undefined);
 mixer.configure({musicVolume:20});const enabled=await step('theme');a.equal(enabled.src,'theme');
 mixer.hide(true);a.ok(enabled.paused);mixer.hide(false);a.equal((await step('theme')).src,'theme');
 mixer.close()
});
test('潮灯海风 · 专用开摊曲优先，主题缺失或解码失败时按场景退回旧曲',async()=>{
 for(const [config,title,opening] of [
  [{dedicated:true},'theme','dedicated'],[{dedicated:true,broken:['dedicated']},'theme','theme'],
  [{available:false},'home','market'],[{broken:['theme']},'home','market'],
  [{dedicated:true,broken:['theme','dedicated']},'home','market']
 ]){
  const {step,mixer}=setup(config);
  a.equal((await step('theme')).src,title);
  a.equal((await step('market','open')).src,opening);
  a.equal((await step('theme')).src,title);mixer.close()
 }
});
