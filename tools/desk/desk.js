(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {cards,records,topics,tests,coast,systems}=JSON.parse($('index-data').textContent);
const byCode=Object.assign(Object.create(null),Object.fromEntries(cards.map(c=>[c.code,c])));
const starter=['C01','C04','C07','C09','C10','C15','H01','H04','H06','D02','D09','D12'];
const cover={
 C01:'封面/cover-01-一把旧钥匙',C02:'封面/cover-02-先修灶还是先修屋顶',
 C04:'封面/cover-03-捎句话',C05:'封面/cover-04-海王丢了王冠',
 C07:'封面/cover-boss-锈潮号终战',C09:'封面/cover-05-一条鱼两碗面',
 C10:'场景/06-柜台内视角两碗面',C14:'场景/05-码头长桌宴',C15:'场景/02-潮汐夜市街景',
 C16:'场景/01-老屋漏雨夜',C06:'场景/03-海底旧街与沉船',R04:'场景/04-锈潮号决战海域'
};
const alternate={C12:9,R08:79,R09:169,A03:165,A04:107,A05:110,A07:106};
const groups={hot:'推荐',C:'分章与专项',R:'实测旅程',S:'连续新局',A:'通关以后',H:'经营进阶',D:'港口小事',T:'特定情形',all:'全部起点'};
const notes={
 hot:'先玩主线，或直接选深潜、双节、人物支线、外卖、杂志封面与周年宴。',
 C:'18 个预设起点。进入后按 Enter 翻过章节封面。',
 R:'前七段来自同一局。最后两段来自另一局，先安家，最后留店。',
 S:'先修二楼的同一局。S07 有刺豚助阵，S09 可自由选归宿。最后三份从同一场长桌宴分别选择，已到第七天。',
 A:'沿用实测邮路的第六天，一路经营到第十四天。',
 H:'从最后一尾图鉴鱼到满月十二桌。数据来自独立的试玩存档，部分起点调到了对应夜晚。',
 D:'每个起点都停在当天选择前，两个选项可分别重开试玩。',
 T:'18 份单独准备的情境存档，含预置条件与试玩导出。',
 all:'按分章、实测和特定情形排列。每次进入都从原始副本开始。'
};
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const dom=(tag,cls='',value='')=>{
 const node=document.createElement(tag);if(cls)node.className=cls;if(value)node.textContent=value;
 return node
};
const click=(text,cls,fn)=>{const el=dom('button',cls,text);el.addEventListener('click',fn);return el};
const pressed=(node,v)=>node.setAttribute('aria-pressed',String(!!v));
const pad=n=>String(n).padStart(3,'0');
const image=(url,label)=>{
 const img=new Image();img.alt=label;img.loading='lazy';img.decoding='async';img.src=url;return img
};
const sampleArt=new Map();
for(const r of records){
 for(const [,url] of r.shots){const s=url.match(/-新起点([HDS][0-9]{2})\.png$/);if(s)sampleArt.set(s[1],url)}
 r.search=norm([r.n,pad(r.n),r.code,r.title,r.tags.join(' '),r.body,...r.shots.map(s=>s[0])].join(' '));
}
for(const c of cards){
 c.items=records.filter(r=>r.code===c.code||r.more.includes(c.code));
 c.search=norm([c.code,c.label,c.note,c.name,...c.items.map(r=>r.title)].join(' '));
 let item=c.items.find(r=>r.shots.length)||records.find(r=>r.n===alternate[c.code]);
 c.img=sampleArt.get(c.code)||(cover[c.code]?'../素材/'+cover[c.code]+'.png':item?.shots[0]?.[1]||'../art/cover.png')
}
const sceneURL=c=>'../分章验收.html'+c.hash;
const player=$('theatre'),photo=$('photo');
let current=null,opener=null,photos=null,pic=0;
function closePlayer(){
 player.close();$('mount').replaceChildren();current=null;opener?.focus({preventScroll:true})
}
function start(c,reset=false){
 if(!reset)opener=document.activeElement;
 current=c;
 $('stage-name').textContent=c.label+'　·　临时进度';
 $('solo').href=sceneURL(c);
 const frame=document.createElement('iframe');
 frame.title=c.label+'试玩';frame.allowFullscreen=true;
 frame.addEventListener('load',()=>{
  if(frame.isConnected&&document.activeElement!==frame)frame.focus({preventScroll:true})
 },{once:true});
 frame.src=sceneURL(c);
 if(!player.open)player.showModal();
 $('mount').replaceChildren(frame)
}
function showPhoto(r,i){
 if(!photo.open){opener=document.activeElement;photo.showModal()}
 photos=r;pic=(i+r.shots.length)%r.shots.length;
 const [label,url]=r.shots[pic];
 $('caption').textContent=label;
 $('raw').href=url;$('zoom').alt=label;$('zoom').src=url;
 $('counter').textContent=(r.n?'第 '+r.n+' 项':r.label||'横版沿岸')+'　·　'+(pic+1)+' / '+r.shots.length;
 $('photo-close').textContent=r.n?'‹ 返回记录':'‹ 返回目录';
 $('prev').disabled=$('next').disabled=r.shots.length<2
}
function closePhoto(){photo.close();$('zoom').removeAttribute('src');opener?.focus({preventScroll:true})}
$('system-album').onclick=()=>showPhoto({label:'系统与手感',shots:systems},0);
$('coast-album').onclick=()=>showPhoto({shots:coast},0);
for(const button of document.querySelectorAll('[data-coast]')){
 button.onclick=()=>start({label:button.querySelector('strong')?.innerText||button.innerText,hash:'#walk='+button.dataset.coast})
}
for(const button of document.querySelectorAll('[data-tune]')){
 button.onclick=()=>start({label:button.innerText,hash:'#tune='+button.dataset.tune})
}
$('first').onclick=()=>start(byCode.C01);
$('leave').onclick=closePlayer;$('restart').onclick=()=>start(current,true);
player.oncancel=e=>{e.preventDefault();closePlayer()};
$('photo-close').onclick=closePhoto;photo.oncancel=e=>{e.preventDefault();closePhoto()};
$('prev').onclick=()=>showPhoto(photos,pic-1);$('next').onclick=()=>showPhoto(photos,pic+1);
$('scenes').querySelector('span').textContent=cards.length;
$('history').querySelector('span').textContent=records.length;
const illustrated=records.filter(r=>r.shots.length).length;
$('total').textContent=tests+' 项自动测试　·　'+(coast.length+systems.length)+' 张实机图'+(illustrated?'　·　'+illustrated+' 项附图':'');

const state={mode:'scenes',filter:'hot',q:'',page:1,order:'down',opened:0};
function readHash(){
 const h=new URLSearchParams(location.hash.slice(1));
 const raw=h.get('n'),code=h.get('code');
 const record=records.find(r=>r.n===Number(raw));
 state.mode=record||h.get('tab')==='records'?'records':'scenes';
 const mode=state.mode==='scenes';
 state.filter=mode?(Object.hasOwn(groups,h.get('group'))?h.get('group'):'hot'):byCode[code]?code:topics.includes(h.get('topic'))?h.get('topic'):'all';
 state.q=(h.get('q')||'').slice(0,72);$('query').value=state.q;
 state.page=Math.max(1,Math.min(999,Math.trunc(Number(h.get('page')))||1));
 state.order=h.get('order')==='up'?'up':'down';state.opened=record?.n||0
}
function writeHash(){
 const s=new URLSearchParams();
 if(state.mode!=='scenes')s.set('tab','records');
 if(state.mode==='scenes'){if(state.filter!=='hot')s.set('group',state.filter)}
 else if(state.filter!=='all')s.set(byCode[state.filter]?'code':'topic',state.filter);
 if(state.q)s.set('q',state.q);
 if(state.page!==1)s.set('page',state.page);
 if(state.order==='up')s.set('order','up');
 if(state.opened)s.set('n',state.opened);
 try{window.history.replaceState(null,'',location.href.split('#')[0]+(s.size?'#'+s:''))}catch{}
}
function set(mode,filter,clear=true){
 state.mode=mode;state.filter=filter;state.page=1;state.opened=0;
 if(clear){state.q='';$('query').value=''}
 paint()
}
function align(){
 const line=$('find').getBoundingClientRect().top;
 if(line<0||line>window.innerHeight*.63)$('find').scrollIntoView({block:'start'})
}
const showRecords=code=>{set('records',code);align()};
function drawCard(c){
 const el=dom('article','entry');
 const art=click('','picture',()=>start(c));
 art.setAttribute('aria-label','试玩 '+c.label);
 art.append(image(c.img,''),dom('small','',c.code+' · '+c.name),dom('span','play','▶'));
 const box=dom('div','detail'),meta=dom('div','meta');
 for(const label of ['第 '+c.day+' 天',c.coins+' 枚',c.fish+' 尾鱼'])meta.append(dom('span','',label));
 const foot=dom('div','card-tail');
 foot.append(click('进入试玩　▶','try',()=>start(c)));
 if(c.items.length)foot.append(click(c.items.length+' 项相关记录 ›','access',()=>showRecords(c.code)));
 else foot.append(dom('span','meta','旅程节点'));
 box.append(meta,dom('h2','',c.label),dom('p','',c.note),foot);
 el.append(art,box);
 return el
}
function picked(r){
 const codes=[r.code,...r.more],asked=norm(state.q).toUpperCase();
 return codes.includes(asked)?asked:codes.includes(state.filter)?state.filter:r.code
}
function proof(r,inner){
 const c=byCode[picked(r)];
 const note=c.name+'　·　'+c.label+'。'+c.note;
 inner.append(dom('p','guide',note));
 if(r.more.length){
  const list=dom('div','extra-links');
  for(const id of [r.code,...r.more]){if(id===c.code)continue;const a=byCode[id];list.append(click(id+'　'+a.label+' ▶','',()=>start(a)))}
  inner.append(list)
 }
 if(r.save)inner.append(dom('p','warning','这个起点用于复现场景。临时试玩不会保存，关页恢复与读档结果请看下方记录。'));
 inner.append(dom('p','',r.body));
 if(!r.shots.length)return;
 const film=dom('div','film');
 r.shots.forEach(([label,url],i)=>{
  const b=click('','still',()=>showPhoto(r,i));
  b.append(image(url,''),dom('span','',label));film.append(b)
 });
 inner.append(film)
}
function drawRow(r){
 const el=dom('article','record');el.id='entry-'+r.n;
 const row=dom('div','record-row'),panel=dom('div','proof');panel.id='proof-'+r.n;panel.hidden=true;
 const open=click('','record-open',toggle),side=dom('div','row-actions');
 const text=dom('span','record-title');
 text.append(dom('b','',r.title),dom('small','',r.tags.join(' / ')+'　·　'+(r.shots.length?r.shots.length+' 张实机图':'文字记录')));
 open.append(dom('span','record-index',pad(r.n)),text);
 const label=click('展开记录 +','expand',toggle);
 const code=picked(r),play=click(code+'　试玩 ▶','jump',()=>start(byCode[code]));
 play.setAttribute('aria-label','从 '+code+' 进入'+byCode[code].label);
 side.append(label,play);row.append(open,side);el.append(row,panel);
 function update(expand){
  for(const b of [open,label]){b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded',String(expand))}
  label.textContent=expand?'收起记录 −':'展开记录 +';panel.hidden=!expand;
  if(expand&&!panel.childElementCount)proof(r,panel)
 }
 function toggle(){
  const expand=panel.hidden;
  const other=$('entry-'+state.opened);
  if(other&&other!==el)other.closeRecord();
  update(expand);state.opened=expand?r.n:0;writeHash();
  if(expand&&el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'})
 }
 el.closeRecord=()=>update(false);update(state.opened===r.n);return el
}
function controls(total,per){
 const pages=Math.ceil(total/per),nav=$('pages');nav.replaceChildren();
 if(pages<=1)return;
 const move=n=>{state.page=n;state.opened=0;paint();$('find').scrollIntoView({block:'start'})};
 const before=click('‹ 上页','',()=>move(state.page-1));
 const after=click('下页 ›','',()=>move(state.page+1));
 before.disabled=state.page===1;after.disabled=state.page===pages;
 nav.append(before);
 for(let i=1;i<=pages;i++){
  const d=Math.abs(i-state.page);
  if(i!==1&&i!==pages&&d>1){if(d===2)nav.append(dom('span','','…'));continue}
  const b=click(i+'','',()=>move(i));if(i===state.page)b.setAttribute('aria-current','true');nav.append(b)
 }
 nav.append(after)
}
function paint(anchor=false){
 const scene=state.mode==='scenes',q=norm(state.q),filter=state.filter;
 pressed($('scenes'),scene);pressed($('history'),!scene);
 const labels=scene?groups:{all:'全部记录',...Object.fromEntries(topics.map(t=>[t,t]))};
 if(!scene&&byCode[filter])labels[filter]='仅 '+filter;
 const buttons=Object.entries(labels).map(([code,name])=>{
  const b=click(name,'',()=>set(state.mode,code,false));pressed(b,code===filter);return b
 });
 $('filters').replaceChildren(...buttons);
 $('order').hidden=scene;$('order').textContent=state.order==='down'?'最新在前 ↓':'最早在前 ↑';
 const terms=q.split(' ').filter(Boolean);
 const isCode=/^[crathd][0-9]{2}$/.test(q);
 const id=/^#?\d{1,3}$/.test(q)?Number(q.replace('#','')):null;
 const finds=x=>isCode?(x.code.toLowerCase()===q||x.more?.includes(q.toUpperCase())):id!==null?x.n===id:terms.every(t=>x.search.includes(t));
 const entries=records.filter(r=>finds(r));
 const cardsShown=cards.filter(c=>finds(c)||!isCode&&c.items.some(r=>finds(r)));
 let results;
 if(scene){
  results=filter==='hot'&&!q?starter.map(code=>byCode[code]):cardsShown.filter(c=>filter==='all'||filter==='hot'||c.group===filter)
 }else{
  results=entries.filter(r=>filter==='all'||r.tags.includes(filter)||r.code===filter||r.more.includes(filter));
  if(state.order==='down')results.reverse()
 }
 const total=results.length;
 const per=scene?12:10;
 if(anchor&&state.opened){
  const pos=results.findIndex(r=>r.n===state.opened);
  if(pos!==-1)state.page=Math.floor(pos/per)+1;else state.opened=0
 }
 state.page=Math.min(state.page,Math.max(1,Math.ceil(total/per)));
 const start=per*(state.page-1);
 const nodes=results.slice(start,start+per).map(scene?drawCard:drawRow);
 const content=$('content');
 content.className=scene&&total?'decks':'log';
 if(!total){
  const empty=dom('div','blank');
  empty.append(dom('strong','','没有符合条件的'+(scene?'起点':'记录')),dom('p','','可换个词，或移除筛选条件。'),
   click('清空搜索和筛选','jump',()=>set(state.mode,'all')));
  nodes.push(empty)
 }
 content.replaceChildren(...nodes);
 const info=$('explain');info.replaceChildren();
 const text=scene&&!q?notes[filter]:scene?'匹配 '+total+' 个起点。':('共 '+total+' 项'+(byCode[filter]?'　·　'+byCode[filter].label:'　·　编号沿用原验收清单'));
 info.textContent=text;
 if(q){
  info.append(document.createTextNode('　'),click(scene?'相关记录 '+entries.length+' 项':'相关起点 '+cardsShown.length+' 个','textlink',()=>set(scene?'records':'scenes','all',false)))
 }
 controls(total,per);writeHash();
 if(anchor&&state.opened)$('entry-'+state.opened)?.scrollIntoView({block:'start'})
}
$('query').addEventListener('input',()=>{
 state.q=$('query').value;state.page=1;state.opened=0;
 const target=byCode[norm(state.q).toUpperCase()];
 if(state.q&&state.filter==='hot'||target&&state.mode==='scenes'&&target.group!==state.filter)state.filter='all';
 paint()
});
$('scenes').onclick=()=>set('scenes',state.q?'all':'hot',false);
$('history').onclick=()=>set('records','all',false);
$('order').onclick=()=>{state.order=state.order==='down'?'up':'down';state.page=1;state.opened=0;paint()};
window.addEventListener('keydown',e=>{
 if(player.open||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
 if(photo.open){
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();showPhoto(photos,pic+(e.key==='ArrowRight'?1:-1))}
  return
 }
 if(e.key==='/'&&e.target!==$('query')){e.preventDefault();$('query').focus();$('query').select()}
});
window.addEventListener('hashchange',()=>{readHash();paint(true)});
readHash();paint(true)
})();
