/* 航线图隐藏在正式班次和本次成绩后。分段重练只创建独立船只，不进入支付和晚报流程。 */
((host)=>{
'use strict';
const S=typeof module==='undefined'?host.TideChannel:require('./channel');
const lanes=['上','中','下'];
const missed=row=>row.missed||row.impact!=null;
function laneAt(y){
 const i=S.stops.findIndex(q=>Math.abs(q-y)<29);
 return i>=0?lanes[i]+'航道':y<S.stops[1]?'上、中两道之间':'中、下两道之间'
}
function inspect(route,row,done){
 const clean=route==='C',cargo=clean?'废网':'邮袋';
 const where=lanes[row.lane]+'航道',reefs=row.rocks.map(i=>lanes[i]).join('、');
 const shore='第 '+(row.index+1)+' 标　·　'+cargo+'在'+where;
 const hazard=reefs?reefs+'道有礁石':'没有礁石';
 const maneuver=!reefs?'看后一标，等船尾通过再换道。':clean?'拖网能捞邻道的网，不能挡礁石。':'赶不及换道时，用护盾挡住礁石。';
 let tip=hazard+'。'+maneuver;
 if(row.impact!=null&&row.blocked!=null)tip='护盾挡住'+lanes[row.blocked]+'道的礁石，但在'+lanes[row.impact]+'道触礁。早点换到'+where+'。';
 else if(row.impact!=null)tip=(row.net?'拖网收到了废网，但船在':'')+lanes[row.impact]+'道触礁。提前换到'+where+'。'+maneuver;
 else if(row.blocked!=null)tip='护盾挡住了'+(row.shields||[row.blocked]).map(i=>lanes[i]).join('、')+'道的礁石。'+(row.missed?'护盾不能代收邮袋，请提前换到'+where+'。':'这次没有损伤。');
 else if(row.missed)tip='错过时，船在'+laneAt(row.missedAt)+'。提前驶往'+where+'。';
 else if(row.net)tip='在'+laneAt(row.collectedAt)+'展开拖网，收到了'+where+'的废网。';
 else if(done&&row.caught)tip='对准'+where+'收到了'+cargo+'。'+hazard+'。';
 return {shore,hazard,tip,tag:row.caught?'收妥':row.missed?'漏收':row.impact!=null?'触礁':done?'未到':'待航'}
}
function nextIssue(rows,index){
 for(let step=1;step<=rows.length;step++){
  const i=(index+step)%rows.length;if(missed(rows[i]))return i
 }
 return index
}
function advice(state){
 // 船尾过礁才提示转向。拖网可提前收货，船仍要避开同一航标的礁石。
 if(!state.active)return null;
 const o=state.course.find(v=>v.type!=='rock'&&v.x-state.distance-state.x>-38);
 if(!o)return null;
 const ready=o.done&&!o.missed;
 const diff=o.lane-state.lane;
 const danger=!!diff&&o.x-state.distance-state.x>=-27&&state.course.some(v=>
  v.i===o.i&&v.type==='rock'&&!v.done&&v.lane===state.lane);
 const action=diff===0||ready&&!danger?'保持航道':(diff>0?'向下':'向上')+(Math.abs(diff)===2?'两道':'一道');
 return {index:o.i,lane:o.lane,ready,action,danger}
}
function cooldown(seconds){
 // 技能真正可用时才撤掉倒计时，最后一小段也不能显示 0.0 秒。
 return seconds>0?(Math.ceil(seconds*10)/10).toFixed(1)+' 秒':''
}
function signal(state,show){
 if(!state.active)return {text:state.hp?'已经靠岸':'救援船已到',danger:false};
 if(!show)return {text:'航道提示',danger:false};
 const step=advice(state);
 if(!step)return {text:'即将靠岸',danger:false};
 const lane=step.ready&&!step.danger?'已收':lanes[step.lane]+'道';
 const target='第 '+(step.index+1)+' 标 · '+lane;
 return {text:target+'　'+(step.danger?'避礁 ':'')+step.action,danger:step.danger}
}
function map(route,day,previous=null){
 const rows=S.review(previous||S.layout(route,day));
 const issue=rows.findIndex(missed);
 return {rows,picked:Math.max(issue,0),done:!!previous,problems:rows.filter(missed).length}
}
// 继续前显示船身实际位置、正在驶向的航道和最近三标。已经收进拖网的目标与旁边未过的礁分开画。
function watch(state){
 const clean=state.route==='C',near=o=>o.x-state.distance-state.x;
 const front=state.course.filter(o=>o.type!=='rock'&&near(o)>-38).slice(0,3);
 const columns=front.map(o=>{
  const rocks=state.course.filter(r=>r.type==='rock'&&r.i===o.i&&!r.done&&near(r)>-27);
  const cells=lanes.map((_,j)=>rocks.some(r=>r.lane===j)?'rock':j!==o.lane?'water':
   o.missed?'miss':o.done?'got':o.type);
  return {number:o.i+1,cells}
 });
 const name=clean?'拖网':'护盾';
 const skill=name+(state.skill>0?'生效 '+cooldown(state.skill):state.cooldown>0?'冷却 '+cooldown(state.cooldown):'可用');
 const distance=Math.abs(S.stops[state.lane]-state.y);
 const course=laneAt(state.y)+(distance>.01?' → '+lanes[state.lane]+'航道':'');
 const goal=[4,8,12].find(n=>state.score<n);
 const stars=goal===4?'达标':goal===8?'两星':goal===12?'三星':'';
 const aim=goal&&goal-state.score>state.total-state.passed?(state.score<4?'货物不足，回港可重试':'按当前星级靠岸结算'):goal?'再收 '+(goal-state.score)+(clean?' 件':' 袋')+stars+'，到港结账':'已够三星，等靠岸结账';
 return {columns,course,skill,aim}
}
// 船体耗尽先练最后一次触礁。安全到港却缺货，从第一处漏收开始。
function debrief(state){
 if(state.active||state.practice!=null||state.hp>0&&state.score>=4)return null;
 const rows=S.review(state.course),wreck=state.hp===0;
 const row=wreck?rows.slice().reverse().find(r=>r.impact!=null):rows.find(r=>r.missed);
 if(!row)return null;
 const unit=state.route==='C'?' 件':' 袋';
 const count=state.score<4?'还差 '+(4-state.score)+unit+'达标':'收货已达标';
 const cause=wreck?count+'，船体耗尽，未能靠岸。':'已靠岸，'+count+'。';
 const {begin,end}=S.section(row.index);
 return {index:row.index,reason:cause,tip:'第 '+(row.index+1)+' 标 · '+inspect(state.route,row,true).tip,
  lesson:'练第 '+(begin+1)+'–'+(end+1)+' 标'}
}
const api={debrief,watch,lanes,laneAt,missed,inspect,nextIssue,advice,signal,cooldown,map};
if(typeof module!=='undefined')module.exports=api;else host.TidePilot=api
})(globalThis);
