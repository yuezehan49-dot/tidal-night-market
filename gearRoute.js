/* 渔具升级的参考顺序与追踪目标。每一步沿用正常游动和捕鱼，路线本身不结算。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const F=node?require('./shoals'):root.TideShoals;
const P=node?require('./model'):root.Port;
const rescueName={puffer:'刺豚',giant:'灯笼鮟鱇'};
function plan(s,fish,id,rescue='',first=-1,menu=null){
 const room=Math.max(0,s.capacity-P.total(s.bag));
 const orders=!rescue&&menu?.items?.[id]?.left>0?menu.items.map(a=>a.left):null;
 const route=F.upgrade(fish,s,id,room,first,orders);
 if(!route)return null;
 const key=rescue===(id===2?'puffer':'giant')?rescue:'';
 const goal=key?rescueName[key]:P.fish[id];
 const ref=route.short?route.steps[0]?.ref||null:key?null:route.target;
 const action=!room||s.hand||s.winding?'':ref?'mark':!route.short?key:'';
 const kept=orders?P.total(route.tally.map((n,i)=>Math.min(n,orders[i]))):0;
 return {...route,key,goal,ref,action,order:!!orders,kept}
}
function summary(q){
 const gear=P.weapons[q.id];
 if(!q.room)return '鱼篓已满，回港后经验会保留。';
 if(!q.short)return '已经获得'+gear+'。';
 if(!q.steps.length)return '水中没有合适的鱼了，回港后再来。';
 if(!q.ready){
  const why=q.needed===null?'本趟可捕的鱼不足':'还需至少 '+q.needed+' 尾，余 '+q.room+' 格';
  return why+'。先到 '+q.after+' XP，还差 '+(q.required-q.after)+' XP。'
 }
 const tail=!q.spare?'正好装满，回港后再去找'+q.goal+'。':q.key?'按 F 继续前往'+q.goal+'。':
  q.target?'还有空位，可再追'+q.goal+'。':q.goal+'已捕完，下趟再追。';
 const extra=q.kept?'，可补 '+q.kept+' 尾订单鱼':'';
 return '至少 '+q.needed+' 尾可得'+gear+extra+'。'+tail
}
function title(q){
 if(!q.short)return P.weapons[q.id]+'已解锁';
 return P.weapons[q.id]+' '+q.start+'/'+q.required
}
function heading(q,s,arrow='◆'){
 const stop=s.mark?'停止 F':q.key&&!q.short?'前往 F':'下一尾 F';
 return arrow+' '+title(q)+'　'+(q.ref?P.fish[q.ref.id]:q.goal)+' · '+stop
}
function open(q,{s,live,caption,icon,action,actLine,panel,overlay,back,choose,depart,touch}){
 const {id,goal,required,start,steps,tally}=q;
 const tabs=[2,3].map(i=>action(icon('weapon'+i)+P.weapons[i]+' · '+(start>=F.threshold[i]?'已解锁':F.threshold[i]+' XP'),
  ()=>choose(i),id===i?'picked':'blue',start>=F.threshold[i])).join('');
 const total=steps.length,after=Math.min(required,q.after),now=Math.min(required,start);
 const forecast='<div class="gr-track" aria-label="当前 '+start+'，预计 '+q.after+'，目标 '+required+' 点经验">'+
  '<i style="width:'+100*now/required+'%"></i><i style="width:'+100*(after-now)/required+'%"></i></div>';
 const top='<div class="gr-meter">'+icon('weapon'+id)+'<div><b>'+start+' / '+required+' XP</b>　还差 '+q.short+' XP'+forecast+
  '<small>预计 '+q.after+' XP　·　'+(q.ready?'可解锁'+P.weapons[id]:'尚差 '+(required-q.after)+' XP')+'</small></div></div>';
 const rows=[0,1,2].map(i=>{
  const lead=i===steps[0]?.id;
  const words=lead?'先追 '+steps[0].depth+' 米':i===2&&start<10&&tally[i]?'鱼叉解锁后':tally[i]?'途中可追':'—';
  return '<div class="gr-line'+(lead?' next':'')+(!tally[i]?' muted':'')+'">'+icon('fish'+i)+'<span>'+P.fish[i]+'</span><span>+'+F.xp[i]+' XP</span><b>× '+tally[i]+'</b><small>'+words+'</small></div>'
 }).join('');
 const note=s.hand?'先收起手抛网再跟路线。':s.winding?'等声波炮收招后再跟路线。':summary(q).replace('按 F 继续',touch?'点航向继续':'按 F 继续');
 const first=steps[0]?.id;
 const instruction=touch?'锁定后点出招，点航向追下一尾。':'锁定后按空格，F 追下一尾或停止。';
 const status=live?'氧气 '+Math.ceil(s.oxygen)+'% · 已暂停':caption;
 const label=q.action?(live?'先追':'下海追')+P.fish[first]:'暂不可追';
 panel((q.order?'备菜升级 · ':'升级路线 · ')+goal,'weapon'+id,
  '<div class="gr-path"><div class="strip gr-tabs">'+tabs+'</div>'+
  '<div class="gr-brief"><b>'+status+'</b><span>鱼篓余 '+q.room+' 格　·　预计捕 '+total+' 尾</span></div>'+
  '<div class="gr-grid">'+top+'<div>'+rows+'</div></div>'+
  '<div class="gr-tip">'+note+'</div><div class="gr-small">'+instruction+'每次收网后按实得重算，手动转向可接管。</div>'+
  actLine(action('返回',back,'blue'),action(label,depart,'gold gr-go',!q.action))+'</div>',back,true);
 overlay.querySelectorAll('.gr-tabs button').forEach((el,n)=>{
  el.setAttribute('aria-pressed',String(n+2===id));el.setAttribute('aria-keyshortcuts',String(n+1))
 });
 overlay.querySelector('.gr-go').setAttribute('aria-keyshortcuts','F');
 return {pause(){},tick(){},keydown({code,repeat}){
  if(code==='KeyF'){if(!repeat&&q.action)depart();return true}
  if(!/^Digit\d$/.test(code))return false;
  if(!repeat)overlay.querySelectorAll('.gr-tabs button')[Number(code.at(-1))-1]?.click();
  return true
 }}
}
const api={plan,summary,title,heading,open};
if(node)module.exports=api;else root.TideGearRoute=api
})(globalThis);
