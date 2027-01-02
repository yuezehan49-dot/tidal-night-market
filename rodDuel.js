/* 岸钓、近海闪避和深潜收网共用鱼种动作。岸钓以 120 Hz 积分，判定不依赖刷新率。 */
((root)=>{
'use strict';
const {min,max,abs,sin,PI,floor}=Math;
const clamp=(x,lo,hi)=>max(lo,min(hi,x));
const baits=[
 {name:'米团',target:0,odds:[75,20,4,1]},
 {name:'虾仁',target:1,odds:[18,56,19,7]},
 {name:'夜光饵',target:2,odds:[8,17,43,32]}
];
// 正值为向外拉线，负值为突然回游。先给预兆，再施力，最后留反拉窗口。
const forms=[
 {name:'冲刺',symbol:'»',hook:1.34,sharp:.33,rest:.52,tell:.48,beats:[[.43,64]],gain:1},
 {name:'下潜',symbol:'↓',hook:1.21,sharp:.29,rest:.40,tell:.52,beats:[[.84,46]],gain:.89},
 {name:'摆尾',symbol:'↔',hook:1.16,sharp:.27,rest:.34,tell:.47,beats:[[.43,-49],[.40,54]],gain:.84},
 {name:'连冲',symbol:'»',hook:1.09,sharp:.24,rest:.29,tell:.44,beats:[[.41,63],[.41,-50],[.49,52]],gain:.76}
];
const pattern=id=>forms[id]||forms[0];
const validBait=i=>Number.isInteger(i)&&i>=0&&i<baits.length;
function fishAt(g,bait,turn){
 const chances=baits[validBait(bait)?bait:0].odds;
 // 37 和 100 互素，百次抛竿分布与饵料卡片一致，重读本日进度不会重置序列。
 let n=(g.day*29+g.visits*13+turn*37+11)%100;
 for(let i=0;i<4;i++){n-=chances[i];if(n<0)return i}
 return 0
}
function cast(g,relaxed=false,attempt=0,bait=0){
 const turn=Number.isSafeInteger(attempt)&&attempt>=0?attempt%100:0;
 if(!validBait(bait))bait=0;
 const id=fishAt(g,bait,turn),f=forms[id],seed=(g.day*7+g.visits+turn*13+id*3)%19;
 return {day:g.day,id,seed,bait,turn,relaxed,stage:'float',age:0,strike:1.28+(seed%9)*.123,
  hook:f.hook*(relaxed?1.74:1),sharp:f.sharp*(relaxed?1.65:1),sharpHit:false,
  tension:48,haul:0,danger:0,held:false,pull:false,settled:false,beat:'rest',beatTime:0,part:0,
  force:0,kick:0,score:0,replies:[],miss:0,answered:0,defended:0,chain:0,best:0,bounce:0,flash:0,pulse:0,elapsed:0}
}
function take(q,on){
 if(!on){q.held=false;return}
 if(q.stage==='float'){q.stage='early';return}
 if(q.stage==='bite'){
  q.sharpHit=q.age-q.strike<=q.sharp;
  q.stage='reel';q.age=0;q.haul=q.sharpHit?.108:0;q.bounce=1;
  if(q.sharpHit)q.flash=.48
 }
 if(q.stage==='reel')q.held=true
}
function next(q,f){
 const stage=q.beat;
 q.beatTime=0;
 if(stage==='rest'){q.beat='tell';q.part=0;q.replies.length=0;q.pulse++;return}
 if(stage==='tell'){
  q.beat='attack';q.pull=true;q.bounce=1;q.force=f.beats[0][1];return
 }
 if(stage==='attack'){
  // 首次发力前有蓄力提示。连续反向时多给约一帧的换手时间。
  const pass=q.score>=(q.part?.43:.48);
  q.answered++;q.replies.push(pass);
  if(pass){
   q.miss=0;
   q.defended++;q.best=max(q.best,++q.chain);q.flash=.45;
   q.haul=min(1,q.haul+.05+.014*min(q.chain,3))
  }else{q.flash=0;q.miss=.37;q.chain=0;q.haul=max(0,q.haul-.062)}
  q.score=0;
  if(++q.part<f.beats.length){q.force=f.beats[q.part][1];q.bounce=.85;return}
  q.beat='recover';q.pull=false;q.force=0;return
 }
 q.beat='rest';q.part=0
}
function tick(q,dt){
 q.age+=dt;
 if(q.stage==='float'&&q.age>=q.strike)q.stage='bite';
 if(q.stage==='bite'&&q.age>q.strike+q.hook)q.stage='late';
 if(q.stage!=='reel')return;
 const f=forms[q.id],pace=q.relaxed?.78:1,step=dt*pace;
 q.elapsed+=dt;q.beatTime+=step;q.bounce=max(0,q.bounce-dt*4.2);q.flash=max(0,q.flash-dt);
 // 鱼身跟随拉力加速和制动，反向的首帧不横跳。实际判定仍从提示转色的一刻开始。
 q.kick+=(q.force-q.kick)*(1-Math.exp(-step*15));
 q.miss=max(0,q.miss-dt);
 const active=q.beat==='attack',recover=q.beat==='recover';
 const period=active?f.beats[q.part][0]:recover?.52:q.beat==='tell'?f.tell:f.rest;
 const pressure=(q.held?42:-38)+(active?q.force:sin(q.age*4+q.seed)*4);
 q.tension=clamp(q.tension+step*pressure,0,100);
 const v=q.tension,green=v>=29&&v<=78;
 if(active&&q.held===(q.force<0)&&v>13&&v<89)q.score+=step/period;
 // 闪避时让线，回气时按住收线，持续不动会失去进度并断线或脱钩。
 const rate=green?(active?.079:recover&&q.held?.39:q.held?.26:.068):-.047;
 q.haul=clamp(q.haul+dt*rate*f.gain,0,1);
 q.danger=v>92||v<9?q.danger+dt:max(0,q.danger-2.4*dt);
 if(q.danger>=(q.relaxed?1.36:.68)){q.stage=v>92?'snap':'loose';return}
 if(q.beatTime+1e-9>=period)next(q,f);
 if(q.haul>=1)q.stage='land'
}
function play(q,dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 const n=Math.ceil(min(.1,dt)*120),step=min(.1,dt)/n;
 for(let j=0;j<n&&['float','bite','reel'].includes(q.stage);j++)tick(q,step)
}
function grade(q){
 const ratio=q.answered?q.defended/q.answered:0;
 return q.stage!=='land'?0:q.sharpHit&&ratio>=.74?3:q.sharpHit||ratio>=.5?2:1
}
function direction(q){
 const f=forms[q.id];
 if(q.beat==='attack')return q.force<0?1:-1;
 if(q.beat==='tell')return f.beats[0][1]<0?1:-1;
 return 0
}
function signal(q){
 const f=forms[q.id];
 if(q.beat==='tell')return q.beatTime/f.tell;
 if(q.beat==='attack')return 1-q.beatTime/f.beats[q.part][0];
 return 0
}
// 换手留出反应时间。松线和收线各有一个转向点，避免在同一刻度反复催玩家按、松。
function reelHint(q){
 const v=Math.round(q.tension);
 if(v<20||v>84)return v<20?1:-1;
 if(q.beat==='attack'||q.beat==='tell'&&signal(q)>=.70)return direction(q);
 return (q.held?v<62:v<=41)?1:-1
}
function steps(q){
 const f=forms[q.id];
 if(f.beats.length===1||!['tell','attack','recover'].includes(q.beat))return '';
 return f.beats.map(([,force],i)=>i<q.replies.length?(q.replies[i]?'✓':'×'):force<0?'按':'松').join(' › ')
}
// 深潜图鉴的 32 种鱼保留各自的绿区与稀有度，挣脱速度随体型改变。
const deepStyle=[0,0,1,2,1,0,2,2,0,1,0,1,1,0,2,3,0,3,2,1,0,0,2,3,2,1,1,0,2,2,3,3];
function motion(id,t){
 const p=t-floor(t);
 if(id===0)return .8+1.65*max(0,sin(2*PI*p))**6;
 if(id===1)return .64+.82*p;
 if(id===2)return 1+.5*sin(4*PI*p);
 return 1+.53*sin(4*PI*p+.85)+.2*sin(2*PI*p)
}
function aim(a,dt){
 const rate=motion(a.style,a.age*(.83+a.f.id%5*.072)+.16);
 a.age+=dt;a.distance+=a.speed*dt*min(1.29,rate);
 a.cursor=1-abs(1-a.distance%2);
 const phase=a.age*(a.style===2?5.4:3.5);
 const off=[sin(phase),1-Math.cos(phase),sin(phase)*Math.cos(phase*.53),sin(phase*1.73)][a.style];
 a.center=clamp(a.origin+off*a.swing,a.w+.025,.975-a.w)
}
const api={baits,forms,pattern,validBait,fishAt,cast,play,take,grade,direction,reelHint,steps,signal,deepStyle,motion,aim};
if(typeof module!=='undefined')module.exports=api;else root.TideDuel=api
})(globalThis);
