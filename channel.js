/* 两条离港航线。航道、碰撞、结算与背景渲染相互独立，可在 Node 中验证。 */
((root)=>{
'use strict';
const {abs,max,min,round,cos,sin,floor,hypot}=Math;
const stops=[140,209,278],shipX=117,clamp=(v,a,b)=>min(b,max(a,v));
const laneY=lane=>stops[lane];
const count=14;
function layout(k,day){
 if(!['B','C'].includes(k))throw TypeError('航路不可用');
 let seed=(Math.imul(day,65521)+(k==='C'?3919:1147))>>>0;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 let lane=1;
 const course=[];
 for(let i=0;i<count;i++){
  if(i)lane=(lane+1+floor(random()*2))%3;
  const x=428+184*i;
  course.push({i,x,lane,type:k==='B'?'parcel':'mesh',phase:random()*6});
  if(i>=2){
   const reef=(lane+1+floor(random()*2))%3;
   course.push({i,x,lane:reef,type:'rock',phase:random()*6});
   if(i>9&&i%3===2)course.push({i,x,lane:3-lane-reef,type:'rock',phase:random()*6})
  }
 }
 return course
}
// 分段练航只借用当日连续四个航标。航标号、障碍位置、移速和技能与出航一致。
function section(index){
 if(!Number.isInteger(index)||index<0||index>=count)throw TypeError('航标无效');
 const begin=clamp(index-1,0,count-4);
 return {begin,end:begin+3}
}
function create({route='B',day=1,onFinish,sound,bg,steady=false,still=false,practice=null,stamp=false}={}){
 const all=layout(route,day),clean=route==='C',maxHp=4;
 const {begin,end:final}=practice===null?{begin:0,end:count-1}:section(practice);
 const course=all.filter(o=>o.i>=begin&&o.i<=final).map(o=>({...o,x:o.x-184*begin}));
 const speed=(steady?128:158)*(stamp&&!clean?1.08:1),finish=course.at(-1).x-shipX+133;
 const s={route,day,course,stamp:!!stamp&&!clean,time:0,distance:0,progress:0,lane:1,y:stops[1],x:shipX,active:true,hp:maxHp,maxHp,score:0,chain:0,combo:0,
  cooldown:0,skill:0,hit:0,flash:0,alert:'',hint:clean?'收走废网':'接住邮袋',passed:0,total:final-begin+1,practice,begin,slow:steady};
 const bits=[],span=clean?1.24:1.53;
 function shift(value){
  if(!s.active||!Number.isFinite(value))return;
  const target=clamp(round(value),0,2);
  if(target!==s.lane){s.lane=target;sound?.('tap')}
 }
 function steer(d){shift(s.lane+d)}
 function point(y){if(Number.isFinite(y))shift((y-stops[0])/(stops[1]-stops[0]))}
 function special(){
  if(!s.active||s.cooldown>0)return false;
  s.cooldown=4.6;s.skill=span;sound?.(clean?'net':'heart');
  return true
 }
 function spray(x,y,hue){
  for(let i=0;i<16;i++)bits.push({x,y,vx:57*cos(2.3*i)-27,vy:34*sin(2.3*i)-49,life:.39+(i%6)*.055,hue})
 }
 function end(reason){
  if(!s.active)return;
  s.active=false;
  onFinish?.({route,score:s.score,maxCombo:s.combo,reason,hp:s.hp})
 }
 function update(dt){
  if(!s.active||!Number.isFinite(dt)||dt<=0)return;
  let remaining=min(40,dt);
  while(remaining>0&&s.active){
   const d=min(remaining,1/90);remaining-=d;s.time+=d;s.distance+=d*speed;
   s.progress=min(1,s.distance/finish);
   const delta=stops[s.lane]-s.y;s.y+=clamp(delta,-d*332,d*332);
   for(const name of ['flash','cooldown','skill','hit'])s[name]=max(0,s[name]-d);
   for(const o of course){
    if(o.done)continue;
    const dx=o.x-s.distance-shipX;if(dx>154)break;
    const dy=abs(laneY(o.lane)-s.y);
    if(o.type==='rock'){
     if(abs(dx)<27&&dy<23){
      o.done=true;
      if(!clean&&s.skill>0){o.blocked=true;spray(s.x,s.y,'#fff298');sound?.('bell')}
      else if(s.hit<=0){
       o.impact=s.y;s.hp--;s.hit=.94;s.chain=0;shake=1;sound?.('hit');spray(s.x,s.y,'#ff8860');
       if(!s.hp){end('hull');break}
      }
     }
     if(dx< -45)o.done=true
    }else{
     const near=abs(dx)<31&&dy<29;
     const dragged=clean&&s.skill>0&&abs(dx)<86&&dy<93;
     if(near||dragged){
      o.done=true;o.collectedAt=s.y;o.net=dragged&&!near;s.score++;s.chain++;s.passed++;s.combo=max(s.combo,s.chain);s.flash=.44;
      spray(o.x-s.distance,laneY(o.lane),clean?'#a7ffac':'#ffe060');sound?.(s.chain%4?'good':'coin')
     }else if(dx< -35){o.missed=true;o.missedAt=s.y;o.done=true;s.passed++;s.chain=0}
    }
   }
   for(let i=bits.length-1;i>=0;i--){
    const p=bits[i];p.life-=d;p.vy+=164*d;p.x+=p.vx*d;p.y+=p.vy*d;
    if(p.life<=0)bits.splice(i,1)
   }
   shake=max(0,shake-d*3.4);
   if(s.active&&s.progress>=1)end('pier')
  }
  s.alert=s.hit>.48?'触礁 · 船身受损':s.skill>0?(clean?'拖网展开':'护盾生效'):s.flash>0&&s.chain>1?'连收 '+s.chain+' 份':''
 }
 let shake=0;
 function draw(c){
  const t=s.time,dist=s.distance;
  c.save();c.imageSmoothingEnabled=false;
  if(shake&&!still)c.translate(round(shake*3*sin(t*86)),round(shake*3*cos(t*73)));
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),w,h)};
  const line=(x,y,a,b,k,col)=>{const steps=max(1,round(max(abs(a-x),abs(b-y))));for(let j=0;j<=steps;j++)rect(x+(a-x)*j/steps,y+(b-y)*j/steps,k,k,col)};
  const dot=(x,y,r,col)=>{for(let a=-r;a<=r;a++){const v=round(Math.sqrt((r+.29)**2-a*a));rect(x-v,y+a,2*v+1,1,col)}};
  const ink='#121e39',cream='#fff6cf',sky='#9dfff6',red='#ff5537',gold='#ffbd40';
  if(bg?.naturalWidth){
   const amount=clean?31:59;
   c.drawImage(bg,-10,-amount,660,amount+370)
  }else rect(-4,-4,648,368,clean?'#0c7791':'#254778');
  const ocean=c.createLinearGradient(0,86,0,354);ocean.addColorStop(0,'#05255300');ocean.addColorStop(1,clean?'#073a61a1':'#102e6282');
  rect(-3,86,646,279,ocean);
  for(let i=0;i<119;i++){
   const y=99+(i*1171%261)+2*sin(t*1.93+i),x=(12803+i*193-dist*(.12+(y-99)*.0027))%674-10;
   const width=4+i%12;
   rect(x,y,width,1,sin(t*3.6+i*2)>.55?'#fef0bc98':'#75f9ff63');
   if(i%4===0)rect(x+7,y+2,4,1,'#bdffff60')
  }
  for(let a=0;a<4;a++){
   const x=675-((t*21+a*181)%751),y=68+10*sin(t*.7+a*3);
   for(let j=0;j<6;j++)for(let m of [-1,1])rect(x+m*j,y-j*.5*cos(t*4+a),2,1,ink)
  }
  function stripes(y,active){
   for(let i=0;i<42;i++){
    const x=i*17-dist%17;
    rect(x,y,9,1,active?'#f5fff3a6':'#b7fffb5c')
   }
  }
  for(let i=0;i<3;i++){
   if(i===s.lane){rect(0,stops[i]-30,640,60,'#edffdd15');stripes(stops[i]-31,true);stripes(stops[i]+30,true)}
   else stripes(stops[i],false);
   const y=stops[i];rect(8,y-8,15,17,'#112542b7');rect(9,y-7,13,15,s.lane===i?gold:'#284d69');
   c.fillStyle=s.lane===i?ink:cream;c.textAlign='center';c.font='bold 11px monospace';c.fillText(String(i+1),15,y+4)
  }
  const finishX=finish+shipX-80-dist;
  if(finishX<673){
   for(let j=0;j<32;j++)for(let i=0;i<2;i++)rect(finishX+i*7,96+j*7,7,7,(i+j)%2?cream:ink)
  }
  function rock(x,y,phase){
   rect(x-26,y+9,49,3,'#091e44af');rect(x-21,y+13,42,2,'#9ef8fff1');
   const chunks=[[-6,1,16,18],[9,3,11,13],[0,-5,11,19]];
   for(const [a,b,w,h] of chunks){
    for(let j=0;j<h;j++){
     const d=round(w*(.33+.7*j/h));
     rect(x+a-d-1,y+b-h+j+7,2*d+2,1,ink);
     rect(x+a-d+1,y+b-h+j+7,2*d-2,1,j<3?'#f99c68':'#754d5a');
     rect(x+a+round(d*.1),y+b-h+j+7,d-2,1,'#372f4b')
    }
   }
   const yy=y-27+round(1.6*sin(t*5+phase));
   rect(x-1,yy+2,2,15,ink);rect(x-9,yy-8,18,17,ink);rect(x-7,yy-6,14,13,red);
   for(let i=0;i<9;i++){rect(x+i-4,yy+i-4,2,2,cream);rect(x-i+4,yy+i-4,2,2,cream)}
  }
  function packageAt(x,y,phase){
   const yy=y+2*sin(t*3+phase);
   const glow=c.createRadialGradient(x,yy,4,x,yy,31);glow.addColorStop(0,clean?'#68fbd5ca':'#ffdf68db');glow.addColorStop(1,'#fff6ba00');
   rect(x-31,yy-31,62,62,glow);rect(x-17,yy+12,34,2,'#092847ba');
   if(clean){
    for(let i=0;i<5;i++){
     const xx=x-17+i*8;
     line(xx,yy-10,xx+4,yy+10,3,ink);line(x-15,yy-9+i*5,x+17,yy-7+i*5,3,ink)
    }
    for(let i=0;i<5;i++){
     const xx=x-17+i*8;
     line(xx+1,yy-10,xx+5,yy+10,1,sky);line(x-15,yy-8+i*5,x+17,yy-6+i*5,1,'#83f7c4')
    }
    for(let j=0;j<4;j++){dot(x-16+j*10,yy-11,4,ink);dot(x-16+j*10,yy-11,3,gold);rect(x-17+j*10,yy-13,2,2,cream)}
   }else{
    rect(x-16,yy-11,33,24,ink);rect(x-14,yy-9,29,19,'#d99845');rect(x-13,yy-8,27,15,cream);
    line(x-13,yy-8,x,yy+1,2,'#b3593c');line(x,yy+1,x+12,yy-8,2,'#b3593c');dot(x,yy+1,3,red);rect(x,yy-1,2,2,gold)
   }
   rect(x+14,yy-18,7,1,cream);rect(x+17,yy-21,1,7,cream)
  }
  for(const o of course){
   const x=o.x-dist;if(x< -42||x>684||o.done&&!o.missed)continue;
   const y=laneY(o.lane);
   if(o.type==='rock')rock(x,y,o.phase);else packageAt(x,y,o.phase)
  }
  for(let i=0;i<22;i++){
   const u=(i/22+t*1.04)%1;
   const x=shipX-17-u*89;
   for(const side of [-1,1])rect(x,s.y+10+side*(3+u*12)+sin(u*22+t*4)*2,5+i%4,2,i%3?'#cffdfaaf':'#c3f9ff61')
  }
  if(s.skill){
   c.strokeStyle=clean?'#76ffc1':'#ffefa4';c.lineWidth=2;c.fillStyle=clean?'#34df9542':'#ffb45d45';
   c.beginPath();c.ellipse(s.x,s.y,clean?88:50,clean?94:43,0,0,2*Math.PI);c.fill();c.stroke();
   if(clean)for(let j=0;j<5;j++){
    const a=j*.61-1.22,xx=s.x+85*cos(a),yy=s.y+93*sin(a);
    line(s.x,s.y,xx,yy,1,'#91ffd099');dot(xx,yy,3,cream)
   }
  }
  if(s.hit>0&&round(t*16)%2)c.globalAlpha=.53;
  const x=s.x,y=round(s.y+2*sin(t*4));
  rect(x-31,y+10,62,4,'#08183883');
  if(clean){
   line(x-16,y,x-24,y-31,4,ink);line(x-24,y-31,x+6,y-29,4,ink);
   line(x-14,y,x-22,y-30,2,gold);line(x-22,y-30,x+7,y-28,2,gold);
   rect(x+5,y-29,2,13,ink)
  }else{
   rect(x-20,y-20,19,18,ink);rect(x-17,y-18,13,12,'#e19a55');rect(x-12,y-18,3,12,cream)
  }
  TideChart.boat(c,x,y,1,t,2.37,clean?'#39c897':'#f45a3b');
  rect(x+12,y-19,13,18,ink);rect(x+14,y-17,8,12,'#5498b0');rect(x+11,y-21,15,4,cream);rect(x+16,y-15,2,5,sky);
  rect(x+17,y-26,3,5,ink);dot(x+18,y-26,2,red);
  c.globalAlpha=1;
  for(const p of bits)rect(p.x,p.y,p.life>.24?3:1,2,p.hue);
  if(s.flash){c.font='bold 14px monospace';c.textAlign='left';c.fillStyle=ink;c.fillText('+1',x+24,y-33);c.fillStyle=cream;c.fillText('+1',x+23,y-35)}
  c.restore()
 }
 return {state:s,steer,shift,point,special,update,draw}
}
function review(course){
 const rows=course.filter(o=>o.type!=='rock').map(o=>{
  const reefs=course.filter(p=>p.type==='rock'&&p.i===o.i);
  const impact=reefs.find(p=>p.impact!=null),shields=reefs.filter(p=>p.blocked).map(p=>p.lane);
  return {index:o.i,lane:o.lane,rocks:reefs.map(q=>q.lane),caught:o.done&&!o.missed||false,
   missed:!!o.missed,missedAt:o.missedAt,net:!!o.net,collectedAt:o.collectedAt,
   impact:impact?.lane,blocked:shields[0],shields}
 });
 return rows
}
// 每条线只留上次结算的十四处航标。坐标记结算时的船位，不把逐帧画面写进存档。
// 依次为收获方式、船位、礁石所在道。正数表示受损、负数表示护盾挡住，双礁分开记。
function saveChart(state,k,day,score){
 if(!state||state.active||state.route!==k||state.day!==day||state.score!==score||state.hp<1||
  state.practice!==null||state.progress!==1||state.total!==count)throw TypeError('只有完整靠岸的一班能写进航线图');
 const marks=review(state.course).map(row=>[
  row.missed?'miss':row.net?'net':'got',row.missed?row.missedAt:row.collectedAt,
  ...(row.impact!=null?[row.impact+1]:row.shields.length?[]:[0]),...row.shields.map(i=>-1-i)
 ]);
 const log={slow:state.slow,stamp:state.stamp,marks};
 return openChart(k,day,score,log).log
}
function openChart(k,day,score,data){
 const bad=()=>{throw TypeError('上次航线记录不完整')};
 if(!['B','C'].includes(k)||!Number.isSafeInteger(day)||day<1||!Number.isInteger(score)||score<4||score>count||
  !data||typeof data.slow!=='boolean'||typeof data.stamp!=='boolean'||k==='C'&&data.stamp||
  !Array.isArray(data.marks)||data.marks.length!==count)bad();
 const course=layout(k,day),marks=[];
 let caught=0,hp=4;
 for(const o of course){
  if(o.type==='rock')continue;
  const row=data.marks[o.i];
  if(!Array.isArray(row)||row.length<3||row.length>4)bad();
  const [way,y,...lanes]=row;
  if(!['got','net','miss'].includes(way)||!Number.isFinite(y)||y<stops[0]||y>stops[2]||
   lanes.some(lane=>!Number.isInteger(lane)||abs(lane)>3||lane<0&&k!=='B')||
   lanes.length===2&&(!lanes[0]||lanes[1]>=0||abs(lanes[0])===abs(lanes[1])))bad();
  if(way==='miss'){
   o.missed=true;o.missedAt=y
  }else{
   const net=way==='net';
   if(net&&k!=='C'||abs(stops[o.lane]-y)>=(net?93:29))bad();
   o.net=net;o.collectedAt=y;caught++
  }
  o.done=true;
  for(const lane of lanes)if(lane){
   const reef=course.find(p=>p.type==='rock'&&p.i===o.i&&p.lane===abs(lane)-1);
   if(!reef)bad();
   if(lane<0)reef.blocked=true;
   else {reef.impact=stops[lane-1];hp--}
  }
  marks.push([way,y,...lanes])
 }
 if(caught!==score||hp<1)bad();
 for(const o of course)o.done=true;
 return {log:{slow:data.slow,stamp:data.stamp,marks},course,hp,score,day}
}
const api={layout,create,stops,review,section,saveChart,openChart};
if(typeof module!=='undefined')module.exports=api;else root.TideChannel=api;
})(globalThis);

