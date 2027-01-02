/* 当趟航线只预演游动与采集，不创建鱼群、不改正式航迹或进度。 */
((root)=>{
'use strict';
const R=typeof module!=='undefined'?require('./tideRun'):root.TideRun;
const N=typeof module!=='undefined'?require('./navigation'):root.TideNav;
const {hypot,round,min,max}=Math;
const dt=1/30;
const marker=({x,y})=>({x:37+x*.48,y:12+(y-60)*.288});
function closest(r,x,y){
 let found=null,d=22;
 for(const o of r.nodes){
  if(o.done)continue;
  const p=marker(o),gap=hypot(x-p.x,y-p.y);
  if(gap<d){d=gap;found=o}
 }
 return found
}
function preview(s,selected,{vx=0,vy=0,stamp=false}={}){
 const run=s.run;
 if(!run||run.pool||!selected||selected.done||!run.nodes.includes(selected))return null;
 const shadow={...run,nodes:run.nodes.map(o=>({...o})),active:run.active.slice(),pairs:run.pairs.slice(),earned:R.fresh()};
 const target=shadow.nodes[run.nodes.indexOf(selected)],v={x:s.x,worldY:s.worldY,rank:s.rank};
 const trace=[{x:v.x,y:v.worldY}],picked=[];
 let oxygen=s.oxygen,time=0,spent=0;
 // 移动与采集每秒分 30 步。只保留少量折线顶点，路线面板打开后不跑帧循环。
 for(let i=0;i<540&&!target.done&&oxygen>0;i++){
  const aim=N.steering(v,target)||{dx:0,dy:0},dx=aim.dx,dy=aim.dy;
  const speed=R.speed(shadow,v.x,v.worldY,dx,dy,stamp);
  const gain=1-Math.exp(-dt*(dx||dy?11:16));
  vx+=(speed*dx-vx)*gain;vy+=(speed*dy-vy)*gain;
  v.worldY=min(1056,max(62,v.worldY+vy*dt));
  v.x=R.project(shadow,min(612,max(28,v.x+vx*dt)),v.worldY);
  const point={x:v.x,y:v.worldY};
  const start=shadow.spent,air=shadow.air;
  R.advance(shadow,point,dt,o=>picked.push(o.key));
  time+=dt;
  const loss=(shadow.spent-start)*100/s.airTime;
  spent+=loss;
  oxygen=max(0,min(100,oxygen-loss+(shadow.air-air)));
  if(i%5===4||target.done||!oxygen)trace.push(point)
 }
 return {time,spent,oxygen,picked,trace,coins:R.value(shadow.earned),arrived:target.done,
  risk:!target.done?'short':oxygen<12?'low':'ok'}
}
function suggest(s){
 const r=s.run;
 let next=null,best=Infinity;
 for(const o of r.nodes){
  if(o.done)continue;
  const spring=o.kind==='air'&&s.oxygen<35,finish=o.kind==='sample'&&r.pairs[o.band]===1;
  const d=N.dist(s,o)-(spring?1500:finish?235:0);
  if(d<best){best=d;next=o}
 }
 return next
}
function draw(c,s,survey,selected,plan){
 const r=s.run,w=360,h=314;
 const rect=(x,y,wi,he,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(wi),round(he))};
 const write=(txt,x,y,color,size=14)=>{
  c.textBaseline='middle';c.textAlign='center';c.font=size+'px "Fusion Pixel 12px Proportional SC",sans-serif';
  c.fillStyle=color;c.fillText(txt,round(x),round(y))
 };
 c.save();c.imageSmoothingEnabled=false;
 const sea=c.createLinearGradient(0,0,0,h);
 sea.addColorStop(0,'#158f95');sea.addColorStop(.47,'#14557b');sea.addColorStop(1,'#151a45');
 c.fillStyle=sea;c.fillRect(0,0,w,h);
 rect(0,0,31,h,'#092a46');
 for(let x=45;x<350;x+=24)for(let y=10;y<h;y+=24)rect(x,y,1,1,'#cafdf652');
 for(const rock of r.rocks){
  const style=R.modes[rock.style],x=rock.side===1?32:360;
  for(let dy=-rock.h;dy<rock.h;dy+=6){
   const row=rock.y+dy,y=marker({y:row,x:0}).y,px=R.width(rock,row)*.48+7;
   rect(x,y,px*rock.side,2,'#082135');
   rect(x+(px-3)*rock.side,y,3*rock.side,2,style[3])
  }
 }
 for(const l of R.layers){
  const y=marker({y:60+l.from*21,x:0}).y;
  write(l.from+'m',15,y,'#b2fcf1',13);
  for(let x=33;x<356;x+=9)rect(x,y,6,1,'#b7eff78a')
 }
 write('48m',15,301,'#b2fcf1',13);
 for(const f of r.flows){
  const m=marker(f);
  for(const n of [-1,0,1])for(let j=-5;j<=5;j++){
   rect(m.x+n*12+(3-Math.abs(j))*f.side,m.y+j,3,1,'#89f4dbb5')
  }
 }
 for(const f of survey.fish){
  const {x,y}=marker(f);
  if(f.rare)write('★',x,y,'#ffe273',16);
  else{
   rect(x-3,y-1,6,3,['#99e7f2','#ffaf80','#f4bddd','#ffdf70'][f.id]);
   rect(x-5*f.dir,y-2,2,5,'#89d1cf')
  }
 }
 if(plan){
  c.strokeStyle=plan.risk==='short'?'#ff9b86':'#ffed9e';c.lineWidth=2.4;c.setLineDash([6,4]);c.beginPath();
  plan.trace.forEach((o,i)=>{const p=marker(o);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y)});
  c.stroke();c.setLineDash([])
 }
 for(const [i,o] of r.nodes.entries()){
  const {x,y}=marker(o);
  const gold=o===selected;
  const col=o.done?'#36657c':gold?'#ffd262':o.kind==='sample'?'#fff0bc':'#90f6d4';
  if(gold){rect(x-14,y-14,28,28,'#ffac49');rect(x-12,y-12,24,24,'#152437')}
  rect(x-10,y-10,20,20,'#10263d');rect(x-8,y-8,16,16,col);
  write(o.done?'✓':i+1,x,y+1,o.done?'#cafbe9':'#0a253b',15)
 }
 const m=marker({x:s.x,y:s.worldY});
 rect(m.x-9,m.y-3,18,6,'#10233b');rect(m.x-3,m.y-9,6,18,'#10233b');
 rect(m.x-7,m.y-2,14,4,'#fff');rect(m.x-2,m.y-7,4,14,'#fff');rect(m.x-2,m.y-2,4,4,'#ec553e');
 c.restore()
}
function open(dive,back,{panel,action,bar,dismiss,blueprints,hunt,swim,jump,name,restock}){
 const s=dive.state,r=s.run,fish=dive.survey(),nodes=r.nodes;
 let target=suggest(s);
 const cells=(band)=>nodes.map((o,i)=>{
  if(o.band!==band)return '';
  const label='<strong>'+(o.done?'✓':i+1)+' '+o.name+'</strong><small>'+N.meters(o)+' 米</small>';
  return action(label,()=>pick(o),'rc-pin '+(o.kind==='sample'?'blue':'teal'),o.done)
 }).join('');
 const layers=R.layers.map((l,k)=>{
  const style=r.styles[k],n=r.pairs[k],line=k&&r.best>=l.from;
  const unavailable=s.hand||s.winding||s.charging||s.cooldown||s.guard||s.oxygen<=200/s.airTime;
  const status=!k?'入水起点':!line?'下潜后开索':r.usedLine?'本趟已用索':'浅水区用索';
  const tip=line&&!r.usedLine&&s.depth<=8?action('沿索至 '+l.from+' 米',()=>jump(k),'rc-line gold',!!unavailable):'<span class="rc-anchor">'+status+'</span>';
  return '<section class="rc-row rc-band'+k+'"><div><b>'+l.name+' <em>'+l.from+'–'+l.to+'米</em></b>'+
   '<span>'+R.modes[style][0]+'</span><span class="'+(n===2?'rc-boost':'')+'">'+(n===2?'✓ ':n+'/2 ')+R.effects[style]+'</span></div>'+
   '<div class="rc-pins">'+cells(k)+tip+'</div></section>'
 }).join('');
 const title='本趟海图 · '+name+'　'+R.code(r);
 const header='<div class="rc-top"><span>✚ '+s.depth+' 米　氧气 '+s.oxygen.toFixed(1)+'%</span>'+
  '<span>采集 '+r.seen+' / '+nodes.length+'　返港 +'+R.value(r.earned)+' 枚</span></div>';
 const rare=s.hunting?action('★ 异色鱼 '+fish.fish.filter(f=>f.rare).length,hunt,'blue rc-hunt'):'';
 const chart='<div class="rc-chart"><canvas width="360" height="314" aria-label="水层与航线，点编号选择目标"></canvas>'+
  '<div><span>● 鱼群</span><span>★ 异色</span><span>›› 水流</span><span>✚ 你</span></div></div>';
 const info='<div class="rc-preview" aria-live="polite"></div>';
 let order='';
 if(restock){
  const {id,fish:label,dish,locked,missing,follow}=restock;
  const found=fish.fish.some(f=>f.id===id);
  const note=!missing?'备料齐':locked?'需 Lv.'+id:!found?'本趟已捕完':'追'+label+' × '+missing;
  order=action('<small>主打 · '+dish+'</small><b>'+note+'</b>',follow,'teal rc-order',!!(locked||!found||!missing))
 }
 panel(title,'shell','<div class="rc-board"><div>'+header+chart+'</div><div class="rc-right">'+layers+info+'</div></div>'+
  '<div class="rc-help">每层采齐两处天然样本，获得本趟加成。蓝图与深度返港保留。<span class="keys-only">　1–9 选点，回车前往</span></div>'+
  bar(action('回潜点图',back,'blue'),action('采集蓝图',blueprints,'blue'),rare,order,action('继续潜水',dismiss,'teal'),
      action('前往',go,'gold rc-sail')),back,true);
 const box=document.querySelector('.rc-board'),map=box.querySelector('canvas'),previewBox=box.querySelector('.rc-preview');
 const sail=document.querySelector('.rc-sail'),pins=box.querySelectorAll('.rc-pin');
 let chosen;
 function go(){
  if(!target||target.done||!box.isConnected)return;
  swim(target.key)
 }
 function pick(o){
  if(!box.isConnected||o?.done)return;
  target=o;chosen=preview(s,o,dive.motion);
  for(const [i,b] of pins.entries()){
   b.setAttribute('aria-pressed',String(nodes[i]===target));
   b.setAttribute('aria-keyshortcuts',String(i+1))
  }
  draw(map.getContext('2d'),s,fish,target,chosen);
  sail.disabled=!target;
  sail.textContent=target?'前往 '+target.name:'本趟已采齐';
  if(!target){
   previewBox.textContent='已走遍本趟海图。可继续捕鱼，或回潜点图找木梯。';
   return
  }
  const l=R.layers[o.band],focus=nodes.indexOf(o)+1;
  const item=o.kind==='sample'||o.kind==='cache'?l.ore+' +'+l.value+' 枚':o.kind==='air'?'补氧 '+(r.perks[1]?19:14)+'%':R.spots[o.kind][1];
  const cost='耗氧 ×'+R.cost(r,o.band).toFixed(2)+(l.bonus?'　每尾 +'+l.bonus+' 枚':'');
  const risk=!chosen.arrived?'氧气可能不足':chosen.risk==='low'?'余氧偏低':'';
  const time='约 '+chosen.time.toFixed(1)+' 秒　耗氧 '+chosen.spent.toFixed(1)+'%　余氧约 '+chosen.oxygen.toFixed(1)+'%';
  const spring=r.nodes.find(q=>q.kind==='air'&&!q.done&&q!==o);
  const canRefill=!chosen.arrived&&spring&&preview(s,spring,dive.motion)?.arrived;
  const advice=canRefill?'氧气不足，先去 '+(nodes.indexOf(spring)+1)+' 号气泡泉':'氧气不足，返港可保留已采样本';
  if(!chosen.arrived)sail.textContent='冒险前往 '+target.name;
  previewBox.classList.toggle('rc-low',!!risk);
  previewBox.innerHTML='<div><strong>'+focus+' · '+item+'</strong><span>'+cost+'</span></div>'+
   '<div><span>'+(chosen.arrived?time:advice)+'</span><strong>'+
   (chosen.arrived?(risk||'沿途 +'+chosen.coins+' 枚'):'超出航程')+'</strong></div>'
 }
 map.addEventListener('click',e=>{
  const {x,y}=root.TidePad.point(e,map),o=closest(r,x*map.width,y*map.height);
  if(o)pick(o)
 });
 pick(target);
 return {pause(){},tick(){},keydown(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return false;
  if(e.code==='KeyI'||e.code==='KeyM'){if(!e.repeat)(e.code==='KeyI'?dismiss:back)();return true}
  const index=/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
  if(index){const o=nodes[index-1];if(o&&!o.done&&!e.repeat){pick(o);sail.focus({preventScroll:true})}return true}
  if(['Enter','NumpadEnter','Space','KeyE'].includes(e.code)&&(document.activeElement===sail||!document.activeElement?.matches('button'))){if(!e.repeat)go();return true}
  return false
 }}
}
const api={preview,marker,closest,suggest,draw,open};
if(typeof module!=='undefined')module.exports=api;else root.TideRunChart=api
})(globalThis);
