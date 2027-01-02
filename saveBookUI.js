/* 从整簿 JSON 恢复时，查看、复制和开始旅程是三次独立操作。 */
((root)=>{
'use strict';
const B=TideSaveBook,P=Port,Z=TideArchives;
const period={day:'白天',dusk:'黄昏',night:'夜晚'};
const describe=p=>[p.relaxed?'舒缓':'标准',p.brief?'精简对白':'完整短剧',p.bigText?'大字':'常规字',
 p.steady?'减弱动态':'默认动态','摇杆'+(p.pad?'开':'关'),'实战光圈'+(p.rescue?'开':'关'),'街坊提醒'+(p.farewell?'开':'关'),'音效'+(p.sound?p.mix?p.mix.effectsVolume+'%':'开':'关'),
 ...(p.mix?['音乐'+(p.mix.music?p.mix.musicVolume+'%':'关'),'水声'+(p.mix.ocean?'开':'关')]:[]),
 ...(typeof p.fullLaunch==='boolean'?[p.steady?'跳过出海仪式':p.fullLaunch?'每次完整出海':'首航完整出海']:[]),
 ...(typeof p.compact==='boolean'?[p.compact?'简洁界面':'完整界面']:[])].join('　·　');
function open(book,outgoing,{db,icon,action,actLine,row,hint,panel,confirmDialog,saveLabel,toast,back,load,apply,download,allowMain,refreshed}){
 const {pages,options}=book,ids=Object.keys(pages),label=id=>B.labels[id];
 const fileName='潮汐夜市-整簿-'+ids.length+'页.json';
 let current=ids[0];
 function slots(){
  const v=pages[current];
  const cards=Z.slots.map((k,i)=>{
   const old=db.load(k),info=old.state==='empty'?'空白记录':old.state==='ok'?saveLabel(old.value):'无法读取，保留原记录';
   const copy=()=>{
    const message=old.state==='empty'?'填入空白记录。':'将替换现有记录<br>'+info+'。';
    confirmDialog('复制到'+label(k),saveLabel(v)+'<br>'+message+'<br>自动进度保持不变。','确认复制',()=>{
     const unchanged=JSON.stringify(old)===JSON.stringify(db.load(k));
     const ok=unchanged&&db.slot(k,v,old);show();
     toast(ok?'已复制到'+label(k):unchanged?'无法写入，请检查浏览器存储空间。':'本机记录已变动，请重新选择。',3200)
    },slots)
   };
   return row('book',label(k),info,action('选'+['一','二','三'][i],copy,old.state==='empty'?'gold':'blue',!['empty','ok'].includes(old.state)))
  }).join('');
  panel('复制一页','bag',hint('选中 '+label(current)+'　·　'+saveLabel(v))+cards+actLine(action('返回预览',show,'teal')),show,true)
 }
 function restore(ids){
  const fresh=ids.includes('auto');
  const text='即将填入 '+ids.length+' 个空位<br>'+ids.map(label).join('、')+'。<br>'+
    (fresh?'自动记录也会移入标题页，可以继续旅程。':'当前自动进度保持原样。')+(book.previous?'旧版原记录和设置保持不变。':'设置需单独套用。');
  confirmDialog('确认恢复空位',text,'填入空位',()=>{
   const ok=db.restore(book,ids,allowMain());
   if(ok&&fresh)refreshed();show();
   toast(ok?'已填入 '+ids.length+' 个空位。':'未完成恢复。请核对本机空位与存储空间。',3600)
  },show)
 }
 function importPrefs(){
  confirmDialog('套用操作设置',describe(options)+'。<br>将替换本机操作设置，保留所有进度。','确认套用',()=>{
   const saved=apply(options);show();
   toast(saved?'已套用操作设置。':'当前页面已生效，浏览器未能保存全部设置。',3600)
  },show)
 }
 function show(){
  const v=pages[current],chapter=P.chapter(v),available=outgoing?[]:db.vacant(book,allowMain());
  const shelf=ids.map((id,i)=>{
   const data=pages[id],selected=id===current;
   return action('<span>'+(i+1)+'</span><b>'+label(id)+'</b><small>第 '+data.day+' 天</small>',
    ()=>{current=id;show()},(selected?'gold current':'blue')+' sb-page')
  }).join('');
  const metrics=[['余额',v.coins+' 枚'],['库存',P.total(v.stock)+' 尾'],['待客',v.served+' 份'],['经验',v.xp],
   ['下潜',v.visits+' 次'],['相册',v.photos.length+' 张']];
  const position=TidePassage.position(v,P)||TideHomeward.label(v.afterDive);
  const bookmark=position?(current==='trip'?'返港后':'续接')+'　'+position+(v.pending?.length&&typeof v.pendingBrief==='boolean'?(v.pendingBrief?'　·　精简':'　·　完整'):''):'';
  const detail='<div class="sb-banner">'+icon(v.heart?'heart':v.gift?'lamp':v.shop?'bowl':'book')+
   '<div><small>'+label(current)+'　·　第 '+v.day+' 天　'+period[v.period]+'</small>'+
   '<b>'+P.labels[chapter]+'　'+P.chapterNames[chapter]+'</b></div></div>'+
   '<div class="sb-grid">'+metrics.map(([k,amount])=>'<span>'+k+'<b>'+amount+'</b></span>').join('')+'</div>'+
   '<div class="sb-story">'+(bookmark?'<span class="sb-reading">'+bookmark+'</span>':'')+(v.route?P.routes[v.route]+'　·　已走过 '+v.endings.length+' / 3 条归宿':current==='trip'?'此页包含临时返航的鱼货和经验。':bookmark?'':'按左侧数字换页，进度保持原样。')+'</div>';
  const info=outgoing?describe(options):book.previous?'仅复制可用进度，旧版记录与设置保持不变。':
   available.length?'可恢复 '+available.length+' 个空位。已有记录不会被批量替换。':'没有可填的空位。可单独复制一页，或载入选中页。';
  const read=()=>confirmDialog('载入'+label(current),saveLabel(v)+'<br>当前自动进度将放入换档备份，手动记录保持原样。','载入',()=>load(v,show),show);
  const buttons=outgoing?actLine(action('单独下载本页',()=>download(JSON.stringify(v),'潮汐夜市-'+label(current)+'-第'+v.day+'天.json'),'blue'),
   action('下载整簿',()=>download(B.encode(book),fileName))):
   actLine(action('复制到手动记录',slots,'blue'),action('载入选中页',read));
  const footer=outgoing?'':(book.previous?'':action('套用设置',importPrefs,'blue',!options))+action('恢复空位 '+available.length,()=>restore(available),'gold',!available.length);
  const skipped=book.ignored.length?'<div class="sb-error">无法带入　'+book.ignored.join('、')+'</div>':'';
  const body='<div id="save-book"><nav>'+shelf+'</nav><div class="sb-right">'+detail+buttons+'</div></div>'+skipped+
   '<div class="sb-footer"><span>'+info+'</span>'+footer+action('返回',back,'teal')+'</div>';
  panel((outgoing?'整簿备份':book.previous?'接回旧版 · 预览':'导入预览')+'　·　'+ids.length+' 页','book',body,back,true)
 }
 show()
}
root.TideSaveBookUI={open}
})(globalThis);
