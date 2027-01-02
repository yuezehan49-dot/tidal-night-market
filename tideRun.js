/* 每次入水只掷一次海况。沉在海里的东西归本趟，样本、图纸和深度归这份存档。 */
((root)=>{
'use strict';
const {min,max,abs,floor,round,hypot,sin,cos}=Math;
const clamp=(v,a,b)=>max(a,min(b,v));
const layers=[
 {name:'近岸',from:0,to:15,ore:'彩螺',value:2,bonus:0,plan:'轻鳍脚蹼',effect:'游速 +6%',cost:1},
 {name:'深海',from:16,to:31,ore:'琉璃砂',value:5,bonus:2,plan:'聚气阀',effect:'气泉多补 5% 氧',cost:1.18},
 {name:'海沟',from:32,to:48,ore:'夜光石',value:9,bonus:5,plan:'耐压衬里',effect:'海沟额外耗氧减半',cost:1.42}
];
const spots={
 air:['气泡泉','补充 14% 氧气','#9eefff'],
 stream:['顺流眼','游速提升 12 秒','#89ffda'],
 quiet:['荧藻丛','鱼群平静 12 秒','#ccff8d'],
 cache:['散落的货袋','再得一份本层样本','#ffdb82']
};
const price=[4,6,9,14];
const band=depth=>depth<16?0:depth<32?1:2;
const at=y=>band(round((y-60)/21));
const fresh=()=>({samples:[0,0,0],haul:[0,0,0],rare:[0,0,0,0],perfect:0});
const load=g=>g.drift||fresh();
const perks=g=>load(g).samples.map(n=>n>=3);
const value=b=>layers.reduce((n,l,i)=>n+b.samples[i]*l.value+b.haul[i]*l.bonus,0)+
 b.rare.reduce((n,v,i)=>n+v*price[i],0)+b.perfect*2;
const total=a=>a.reduce((n,v)=>n+v,0);
function read(raw,g){
 const fail=()=>{throw TypeError('潜水采集记录不完整')};
 const record=fresh(),valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 if(!raw||Array.isArray(raw)||!valid(raw.perfect))fail();
 for(const k of ['samples','haul','rare']){
  const a=raw[k];if(!Array.isArray(a)||a.length!==record[k].length||!a.every(valid))fail();
  record[k]=a.slice()
 }
 record.perfect=raw.perfect;
 const n=total(record.haul);
 if(n>total(g.caught)||n>16*g.visits||total(record.rare)>n||record.perfect>n||
    record.samples.some(v=>v>3*g.visits)||record.rare.some((v,i)=>v>g.caught[i])||value(record)>g.revenue)fail();
 return record
}
// 临时返航只接受本趟合法增量，不能借换日改掉旧图纸、把同一尾鱼记进两层或凭空加钱。
function delta(a,b,loadFish){
 const old=load(a),now=load(b),d=fresh();
 if(a.drift&&!b.drift)return null;
 for(const k of ['samples','haul','rare']){
  d[k]=now[k].map((n,i)=>n-old[k][i]);if(d[k].some(n=>n<0))return null
 }
 d.perfect=now.perfect-old.perfect;
 const n=total(d.haul);
 if(d.perfect<0||d.perfect>n||total(d.rare)>n||d.rare.some((v,i)=>v>loadFish[i])||
    d.samples.some(v=>v>3)||n>16||n!==(b.drift?total(loadFish):0))return null;
 return value(d)
}
function commit(g,r,ledger){
 if(!r||r.pool)return;
 const d=r.earned,sum=load(g);
 for(const k of ['samples','haul','rare'])sum[k]=sum[k].map((n,i)=>n+d[k][i]);
 sum.perfect+=d.perfect;g.drift=sum;
 const coins=value(d);
 if(coins)ledger.cash(g,'seaFind',coins)
}
function record(r,f,perfect=false){
 if(!r||r.pool||!f)return;
 const i=at(f.y);r.earned.haul[i]++;
 if(f.rare)r.earned.rare[f.id]++;
 if(perfect)r.earned.perfect++
}
function summary(before,next,s){
 const r=s?.run;
 if(!r)return [];
 const d=r.earned,amount=value(d),result=[];
 const labels=layers.flatMap((l,i)=>d.samples[i]?[l.ore+' × '+d.samples[i]]:[]);
 if(d.haul[1]+d.haul[2])labels.push('深水鱼 '+(d.haul[1]+d.haul[2])+' 尾');
 if(total(d.rare))labels.push('异色 '+total(d.rare)+' 尾');
 if(d.perfect)labels.push('巧捕 '+d.perfect+' 次');
 if(amount)result.push(labels.join(' · ')+'　+'+amount+' 枚');
 const old=perks(before),now=perks(next);
 for(const [i,l] of layers.entries()){
  if(!old[i]&&now[i])result.push('蓝图制成 · '+l.plan+'　'+l.effect);
  if(before.coast[s.zone].maxDepth<l.from&&next.coast[s.zone].maxDepth>=l.from)
   result.push(l.name+'下潜索已开 · 下趟可直达 '+l.from+' 米')
 }
 return result
}
function rng(seed){
 let n=seed>>>0;
 return (a=0,b=1)=>{
  n=(n+0x6d2b79f5)>>>0;let v=Math.imul(n^(n>>>15),n|1);
  v^=v+Math.imul(v^(v>>>7),v|61);return a+(b-a)*(((v^(v>>>14))>>>0)/4294967296)
 }
}
const modes=[
 ['珊瑚台地','#10516a','#318a8c','#f59579'],
 ['海藻回廊','#134463','#197b78','#88c952'],
 ['萤石裂谷','#203969','#5165a0','#b0a1ff']
];
// 每层两处天然样本凑成一对。地貌决定当趟效果，货袋只增加携回的样本。
const effects=['游速 +15%','鱼速 −20%','水压增耗 −35%'];
const code=r=>r.seed.toString(36).toUpperCase().padStart(7,'0');
// 每个岩台用同一轮廓做绘制、岸线碰撞和俯视图。中央留贯通的航道，邮差、灯、网扣、救援光圈不移位。
function width(rock,y){
 const t=abs((y-rock.y)/rock.h);
 return t>=1?0:rock.w*(1-t*t)*(1-.13*t)
}
function limits(r,y,pad=0){
 let left=0,right=640;
 for(const k of r.rocks){
  const w=width(k,y+clamp(k.y-y,-pad,pad));
  if(k.side===1)left=max(left,w);
  else right=min(right,640-w)
 }
 return [left+pad,right-pad]
}
function project(r,x,y,pad=17){
 let lo=pad,hi=640-pad;
 for(const k of r.rocks){
  if(abs(k.y-y)>=k.h+pad)continue;
  const w=width(k,y+clamp(k.y-y,-pad,pad))+pad;
  if(k.side===1)lo=max(lo,w);else hi=min(hi,640-w)
 }
 return clamp(x,lo,hi)
}
function layout({seed=floor(Math.random()*4294967296),zone='D',progress,anchors=[],pool=false,layer=0,relaxed=false}={}){
 const rand=rng(seed),one=a=>a[floor(rand(0,a.length))],rocks=[],nodes=[],flows=[],styles=[];
 const events=Object.keys(spots);
 const r={seed:seed>>>0,zone,pool,layer,rocks,nodes,styles,flows,relaxed,earned:fresh(),
  pairs:[0,0,0],active:[false,false,false],
  perks:progress?perks(progress):[false,false,false],best:progress?.coast?.[zone]?.maxDepth||0,
  band:pool?max(0,layer-1):0,usedLine:false,spent:0,boost:0,calm:0,air:0,seen:0};
 const reserved=pool?[[203,162]]:[[286,144],[338,133],[169,278],[458,376],[161,610],[240,480],
  [332,816],[524,795],[308,984],[320,396],[320,732],...anchors.map(p=>[p.x,p.y])];
 const available=(x,y)=>reserved.every(([a,b])=>hypot(x-a,y-b)>52)&&nodes.every(o=>hypot(x-o.x,y-o.y)>84);
 const style0=floor(rand(0,3));
 for(let j=0;j<(pool?1:3);j++){
  const i=pool?r.band:j,top=pool?50:60+i*336,bottom=pool?292:top+326;
  const style=(style0+j*(seed%2?2:1))%3;
  styles.push(style);
  const side=one([-1,1]);
  for(let n=0;n<2;n++){
   const dir=n?-side:side,y=round(top+(n?.76:.32)*(bottom-top)+rand(-34,31)),h=round(rand(33,pool?54:70));
   let w=round(rand(73,pool?131:176)+i*9);
   for(const [a,b] of reserved)if(abs(b-y)<h+32)w=min(w,(dir===1?a:640-a)-42);
   if(!pool&&zone==='D'&&dir<0&&abs(795-y)<h+108)w=min(w,60);
   if(w>24)rocks.push({y,h,side:dir,w,style,shape:floor(rand(0,4096))})
  }
  const flow={x:round(rand(212,428)),y:round(top+(bottom-top)*rand(.34,.72)),side:one([-1,1]),
   rx:round(rand(58,105)),ry:round(rand(24,53)),speed:24+i*13};
  flows.push(flow);
  // 三层各抽一种不同事件，下一趟重新洗牌。独立图鉴渔场仍保底补氧点。
  const event=pool?one(['air','stream','quiet']):events.splice(floor(rand(0,events.length)),1)[0];
  const kinds=pool?['air',event==='air'?'quiet':event]:['sample','sample',event];
  for(const [index,kind] of kinds.entries()){
   let x,y;
   for(let tries=0;tries<128;tries++){
    x=round(rand(65,575));y=round(rand(top+(i||pool?32:123),bottom-20));
    if(x===project(r,x,y,36)&&available(x,y))break;
    x=null
   }
   // 密集的任务点也总能在中央水道找到备用站位。
   if(x===null){
    search:for(y=top+39;y<bottom-15;y+=24)for(x=95;x<564;x+=32)
     if(x===project(r,x,y,30)&&available(x,y))break search
   }
   if(x==null||x>=564&&y>=bottom-15)continue;
   const name=kind==='sample'?layers[i].ore:spots[kind][0],tip=kind==='sample'?name+' · 返港 +'+layers[i].value+' 枚':spots[kind][1];
   nodes.push({key:'tide'+j+'_'+index,x,y,band:i,kind,range:12,name,tip,done:false})
  }
 }
 return r
}
// 保留首网、日历增量、净海洄游与领路鱼。普通种群重排并散布成有空隙和密群的水层。
function populate(r,group,plan,firstNet){
 const rand=rng(r.seed^0xc123a7),extra=(plan?.fixed?.length||0)+(plan?.shoals?.length||0),
  live=group.filter(f=>f.migrant==null),ordinary=live.slice(1,live.length-extra);
 for(let k=0;k<3;k++){
  const list=ordinary.filter(f=>at(f.y)===k);
  let x=0,y=0;
  for(const [i,f] of list.entries()){
   if(i%3===0){
    x=round(rand(116,524));y=round(rand(60+k*336+42,60+k*336+274));
    if(firstNet&&!k&&i===0){x=135;y=143}
   }
   const pair=i%3!==2;
   const fy=pair?y+rand(-18,18):rand(60+k*336+28,60+k*336+293);
   const fx=pair?x+(i%3===1?30:-29)+rand(-12,12):rand(54,585);
   f.homeY=f.y=round(fy);f.homeX=f.x=round(project(r,fx,f.y,28))
  }
 }
 // 一小群当趟的旺鱼，不替换原任务、菜谱和委托需要的鱼。
 for(let i=0;i<3;i++){
  const id=i===0?(rand()<.52?0:1):i===1?(rand()<.6?2:1):(rand()<.55?3:2);
  if(!i&&plan?.pressure&&!id)continue;
  const y=round(60+336*i+rand(100,280)),x=round(rand(125,510));
  for(let j=0;j<2;j++){
   const yy=y+18*j,xx=round(project(r,x+45*j,yy,28));
   group.push({id,x:xx,y:yy,homeX:xx,homeY:yy,first:false,phase:rand(0,6.28),dir:1,speed:rand(15,22),pod:i})
  }
 }
}
function flowAt(r,x,y){
 for(const f of r.flows){
  const t=((x-f.x)/f.rx)**2+((y-f.y)/f.ry)**2;
  if(t<1)return f.side*f.speed*(1-t)
 }
 return 0
}
// 顺流快、逆流慢，不让原地查看或跟踪目标时产生不可控的漂移。
function pace(r,x,y,dx){
 const drift=Math.sign(dx)*flowAt(r,x,y);
 return (1+(r.perks[0]?.06:0)+(r.boost>0?.39:0)+(r.active[0]?.15:0))*(1+drift/140)
}
// 预览路线、手动游动和自动跟游使用相同流速、水压、装备与当趟加成。
function speed(r,x,y,dx,dy,stamp){
 return (stamp&&(dy<0||r.zone==='B')?141:130)*pace(r,x,y,dx)/max(1,hypot(dx,dy))
}
function cost(r,i){
 const extra=(layers[i].cost-1)*(r.relaxed?.52:1)*(i===2&&r.perks[2]?.5:1);
 return 1+extra*(r.active[2]?.65:1)
}
function advance(r,p,dt,onTake){
 r.boost=max(0,r.boost-dt);r.calm=max(0,r.calm-dt);
 const i=r.band=r.pool?r.band:at(p.y);
 r.spent+=dt*cost(r,i);
 for(const o of r.nodes){
  if(o.done||abs(p.x-o.x)>26||hypot(p.x-o.x,p.y-o.y)>26)continue;
  o.done=true;r.seen++;
  let label=o.name+' · ';
  if(o.kind==='air'){
   const gain=r.perks[1]?19:14;r.air+=gain;r.springs=(r.springs||0)+1;label+='氧气补给 +'+gain+'%（最高 100%）'
  }else if(o.kind==='stream'){r.boost=12;label+=spots.stream[1]}
  else if(o.kind==='quiet'){r.calm=12;label+=spots.quiet[1]}
  else {r.earned.samples[o.band]++;label+=(o.kind==='cache'?layers[o.band].ore+' ':'')+'返港 +'+layers[o.band].value+' 枚'}
  if(!r.pool&&o.kind==='sample'&&++r.pairs[o.band]===2){
   const style=r.styles[o.band];
   r.active[style]=true;label+=' · 本趟'+effects[style]
  }
  onTake?.(o,label)
 }
}
const api={layers,spots,modes,code,band,at,read,delta,fresh,perks,load,price,value,commit,summary,record,rng,layout,
 width,limits,project,populate,flowAt,pace,advance,effects,speed,cost};
if(typeof module!=='undefined')module.exports=api;else root.TideRun=api
})(globalThis);
