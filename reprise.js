/* “如果当时”只读长桌宴的来客与回忆。与正式旅程共用席间对白和来客规则。 */
((host)=>{
'use strict';
const A=typeof module!=='undefined'?require('./acts'):host.TideActs;
const P=typeof module!=='undefined'?require('./model'):host.Port;
const H=typeof module!=='undefined'?require('./loft'):host.TideLoft;
const rows=[
 ['family','捎话','coin',[['直说','直说'],['圆场','圆场'],['挪碗','挪碗'],['skip','不插手']]],
 ['gift','饭盒','dish4',[['sent','送上鱼饭'],['skipped','目送离港']]],
 ['soup','怪味汤','dish5',[['spicy','香辣'],['light','清淡'],['','没做汤']]],
 ['crew','抬桌','net',[[true,'阿涛送鱼'],[false,'街坊帮忙']]],
 ['cat','桌边','fish0',[[true,'叫上阿葱'],[false,'空出木凳']]]
];
const family={'52straight':'直说','52cover':'圆场','52bowl':'挪碗','52pass':'skip'};
const flavors={'52hot':'spicy','52light':'light','52none':''};
function initial(g){
 if(!g.route||!g.feast)return null;
 const said=g.said,recall=table=>Object.keys(table).find(key=>said.includes(key));
 const heard=recall(family),soup=recall(flavors),invited=said.includes('52hired')||said.includes('52friends');
 const line=family[heard]||g.family||'skip';
 // 先用席间的记录。通关以后新雇的伙计、重新点的汤，都不会挤进当晚听过的对白。
 const at=said.indexOf('5.3');
 const later=key=>at>=0&&said.indexOf(key)>at;
 const flavor=soup?flavors[soup]:later('3.4-香辣')||later('3.4-清淡')?'':g.soup;
 return {family:line,gift:line==='skip'?'skipped':g.gift==='sent'&&g.reunion?'sent':'skipped',
  soup:flavor,crew:invited?said.includes('52hired'):g.crew&&!later('2.2-伙计'),
  cat:said.includes('52cat')||(!said.includes('5.3')&&g.home&&H.owned(g,'cat'))}
}
function change(s,key,value){
 const row=rows.find(r=>r[0]===key);
 if(!row||!row[3].some(([v])=>v===value)||key==='gift'&&s.family==='skip')return s;
 const next={...s,[key]:value};
 if(next.family==='skip')next.gift='skipped';
 return next
}
function caption(key,value){return rows.find(r=>r[0]===key)?.[3].find(([v])=>v===value)?.[1]||''}
function changes(base,next){return rows.filter(([k])=>base[k]!==next[k]).map(([k,label])=>[label,caption(k,base[k]),caption(k,next[k])])}
function project(g,choices){
 const {family,gift,soup,crew,cat}=choices;
 const owned=g.room.owned.filter(id=>id!=='cat');
 if(cat)owned.push('cat');
 return {...g,period:'night',family,gift,soup,crew,home:cat||g.home,room:{...g.room,owned},reunion:gift==='sent'}
}
const titles={
 '3.1':'两张空凳','3.2':'一个铜板','3.2-直说':'照原话说','3.2-圆场':'替他圆场','3.2-挪碗':'把碗挪近', '33pass':'给他们留些时间',
 '3.3':'姜汁鱼饭','33send':'饭盒上船','33skip':'目送离港','3.3-送饭':'船工归来','3.3-未送':'旧街的网扣',
 '3.4':'灯塔夜班','3.4-香辣':'一碗香辣','3.4-清淡':'清淡鱼汤','34hot':'整班来客','34light':'自带辣椒'
};
function plan(g,choices,table,all=false){
 if(!initial(g)||!choices)return null;
 const scene=project(g,choices);
 const first=choices.family==='skip'?['33pass','3.3-未送']:['3.2-'+choices.family,'3.3',
  ...(choices.gift==='sent'?['33send','3.3-送饭']:['33skip','3.3-未送'])];
 const late=choices.soup?['3.4',...(choices.soup==='spicy'?['3.4-香辣','34hot']:['3.4-清淡','34light'])]:[];
 const guests=A.tableTalk(scene,P,H),seats={};
 for(const guest of guests)for(const key of guest.keys)seats[key]={x:guest.x,label:guest.label};
 const keys=[...(all?['3.1','3.2',...first,...late]:[]),...Object.keys(seats)];
 const lines=keys.flatMap(id=>A.lineGroup(table,id));
 return {scene,seats,keys,lines,pages:A.pages(lines).length}
}
const api={rows,initial,change,caption,changes,project,plan,titles};
if(typeof module!=='undefined')module.exports=api;else host.TideReprise=api
})(globalThis);
