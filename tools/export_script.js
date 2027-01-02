// 汇集游戏当前实际使用的分场与分支，原稿保留单独文件，不回写。
'use strict';
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'..');
global.window={};require('../story.js');
const W=window.TideStory,V=require('../voyages.js'),P=require('../model.js'),L=require('../living.js'),G=require('../gazette.js');
const titles={
 '第一章　｜　一把旧钥匙':[
 ['1.1','老屋的字条与钥匙'],['1.2','第一笔鱼钱和两碗面'],['1.3','第二次送鱼后，学会葱香煎鱼']],
 '第二章　｜　楼上楼下':[
 ['2.1','木匠的两种修法'],['2.1-先开摊','先修一楼'],['2.1-先安家','先修二楼'],['2.1-后开摊','安家后再开摊'],['2.2-全卖','开摊后仍给老摊主供货'],['2.2','第一笔菜钱'],['2.3','替大家收网的人']],
 '第三章　｜　捎句话':[
 ['3.1','听船工讲悄悄话'],['3.2','捎话前的停顿'],['3.2-直说','分支一 · 照原话说'],['3.2-圆场','分支二 · 替他圆场'],['3.2-挪碗','分支三 · 把碗挪近'],
 ['33pass','不参与父子间的事'],['3.3','听完捎话后，次日的姜汁鱼饭'],['33send','赶上船，把饭盒递给他'],['33skip','目送船离港'],['3.3-送饭','送过饭，船工次晨还盒'],['3.3-未送','没有送饭，改从旧街找到网扣'],
 ['3.4','守灯人要醒神的汤'],['3.4-香辣','一碗香辣'],['34hot','香辣回访'],['3.4-清淡','一碗清淡'],['34light','清淡回访']],
 '第四章　｜　海王的烦恼':[
 ['4.1','在旧街遇见海王'],['4.1-净海','回收五件漂浮物'],['4.1-宝箱','打开沉船宝箱'],['4.2','挂灯后隔日，海龟邮差捎来信'],['4.3-刺豚','刺豚获救'],['4.3','解开巨鱼的锁扣'],['4.4','在船坞核对证据']],
 '独立终战　｜　锈潮号':[
 ['终1','第一阶段 · 机械臂。未救刺豚时略去其支援'],['终2','第二阶段 · 三把拖网锁'],['终3','第三阶段 · 排污核心，取得潮汐之心'],['终4','下海试用，带着渔具完整返港']],
 '第五章　｜　一条鱼，两碗面':[
 ['5.1','拼起长桌，请老摊主坐下'],['52straight','选过直说'],['52cover','选过圆场'],['52bowl','选过挪碗'],['52pass','没有插手捎话'],['52sent','曾经送饭并归还饭盒'],
 ['52hot','做过香辣怪味汤'],['52light','做过清淡怪味汤'],['52none','没煮过怪味汤'],['52hired','雇过伙计'],['52friends','街坊一起抬桌'],['5.2','坐下吃面'],['5.3','三份邀请']]
};
const rows=['# 潮汐夜市 · 分场剧本终稿','',
 '2026 年 12 月 29 日　｜　游戏三 · 演出执行版','',
 '剧情由 Gemini 编写与补写。Codex 依据玩家可执行的操作和存档条件分场、校对并接入。此稿按游戏正在使用的文本生成，原始交稿与修订稿保留在材料目录。','',
 '共五章，第四章和第五章之间单列锈潮号终战。三种归宿共享长桌宴，均可继续经营。散席后玩家主动做决定，委托和晚报都不影响三个选项。','',
 '## 演出顺序','',
 '每段标题下列出本场全部台词。互斥分支只演玩家走过的一条，任何未接委托均不跳出。第五章按捎话方式、是否归还饭盒、怪味汤口味和雇工记录依次取段。',''];
const seen=new Set();
function lines(arr){for(const [who,text] of arr)rows.push('**'+who+'**　'+text,'')}
function scene(id,label){
 if(!W[id]||seen.has(id))throw Error(id);
 seen.add(id);rows.push('### '+id+'　'+label,'');lines(W[id])
}
for(const [title,items] of Object.entries(titles)){rows.push('## '+title,'');for(const pair of items)scene(...pair)}
rows.push('## 三个独立归宿','','下列三段全部在宴席结束后开放。重温时保留已经获得的渔具、物品、钱和人物记录。','');
for(const [k,button] of [['A','再摆一副碗筷'],['B','投递第一封信'],['C','鸣笛，第一队出港']]){
 scene(k,P.routes[k]);rows.push('> 玩家按下「'+button+'」。','');scene(k+'-落幕','画面与字幕')
}
rows.push('## 老屋二楼 · 自由安家','','修好二楼即可回家布置。没有先开店的限制。','');
for(const [k,n] of Object.entries({upstairs:'第一次上楼',cat:'领养橘猫',pet1:'第一次摸猫',pet2:'第二次摸猫',pet3:'第三次摸猫',green:'第一次剪葱',tank:'第一尾鱼',frame:'旧日合影',rug:'织花地毯',mail:'收信的地方'}))scene('屋-'+k,n);
if(seen.size!==Object.keys(W).length)throw Error('分场编号有遗漏');
rows.push('## 开放委托 · 十二件小事','','玩家先选一次回答，再完成实物交付、掌勺或水下任务。交付后睡到次日，在委托簿收信。已读的回信会永久保存。','');
const sample=P.newGame();
for(const k of Object.keys(V.groups)){
 rows.push('### '+V.groups[k],'',k==='D'?'分别在学会第一道菜、首次开摊和见过海王后出现。':'走过「'+P.routes[k]+'」后开启，读完前一封回信接下一单。','');
 for(const id of V.ids.filter(key=>key.startsWith(k))){
  const q=V.entries[id];rows.push('#### '+id+'　'+q.title,'','交付目标为'+V.routeHint(sample,id,P).replace(' 0 / ',' ')+'。酬金 '+q.fee+' 枚。','');
  lines(q.opening);
  for(const [i,o] of q.options.entries()){
   rows.push('**回答 '+(i+1)+'　「'+o.text+'」**','','- 交付时，'+o.finish.join('　'),'- 次日回信，'+o.next.join('　'),'')
  }
 }
}
rows.push('## 码头晚报 · 三班十八期','','每日每班首次达标后可读。故事轮换，读过的篇目可在晚报中重温。','');
for(const k of L.routes){
 rows.push('### '+L.descriptions[k].name,'');
 for(let j=1;j<=6;j++){const a=G[k+j];rows.push('#### 第 '+j+' 期　'+a.name,'');lines(a.lines)}
}
rows.push('## 稿源','','[Gemini 分场首稿](潮汐夜市-Gemini分场剧本-首稿.md)　·　[条件对白修订](潮汐夜市-Gemini主线条件对白-修订.txt)　·　[校正四条](潮汐夜市-Gemini主线条件对白-校正.txt)　·　[开放委托](潮汐夜市-Gemini开放支线-原稿.txt)　·　[码头晚报](潮汐夜市-Gemini码头晚报-原稿.txt)　·　[二楼对白](潮汐夜市-Gemini二楼对白-原稿.txt)　·　[二楼校正](潮汐夜市-Gemini二楼对白-校正.txt)','','[剧情大纲](潮汐夜市-剧情创作大纲-v0.3.md)　·　[游戏验收](潮汐夜市-任务分工与验收.md)','');
fs.writeFileSync(path.join(base,'材料','潮汐夜市-Gemini分场剧本-终稿.md'),rows.join('\n'));
console.log('分场',seen.size,'委托',V.ids.length,'晚报',Object.keys(G).length);

