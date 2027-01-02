"""把剧情目录七份编剧稿剪成真实触发的对白。每句指向原稿行号，原文件只读。"""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
names=['第1章','第2章','第3章','第4章','终战-锈潮号','第5章','开放式结局']
books={n+1:(root/'剧情'/(name+'.md')).read_text(encoding='utf-8').splitlines() for n,name in enumerate(names)}
actors={'船工':'阿海','父亲':'老周','伙计':'阿涛','守灯人':'老罗','围观食客/街坊':'街坊','木匠':'老陈','对岸收信人':'收信人'}
cuts={}
origins={}
def line(book,number):
    source=books[book][number-1].strip()
    match=re.fullmatch(r'(?:- )?\*\*([^*]+)\*\*[^：]*：(.+)',source)
    if not match:raise ValueError(f'请复核{names[book-1]}第{number}行 {source[:50]}')
    name=match[1].split('（')[0]
    phrase=match[2].replace('**','').replace(chr(96),'').strip()
    if phrase.startswith('“') and phrase.endswith('”'):phrase=phrase[1:-1]
    phrase=re.sub('^(?:卧槽|哇靠|妈的|靠)[！，…]+','',phrase).replace('他妈的，','').replace('真TM醒神','真醒神')
    phrase=phrase.replace('！！','！').replace('？？','？').replace('第 1 章那句','那句')
    if (book,number) in [(1,78),(7,27)]:phrase=phrase.removeprefix('那个……')
    # 交易已经结清，教程不再扣鱼。先救巨鱼的玩家尚未拿到信件。
    if (book,number)==(1,139):phrase=phrase[phrase.index('过来搭把手'):]
    if (book,number)==(1,155):phrase=phrase[:phrase.index('。做菜')+1]
    if (book,number)==(1,168):phrase=phrase.split('这俩')[0]
    if (book,number)==(2,60):phrase=phrase.split('，存货翻倍')[0]+'。'
    if (book,number)==(2,115):phrase=phrase.split('，管顿晚饭')[0]+'！'
    if (book,number)==(3,156):phrase=phrase.split('他真把')[0]
    if (book,number)==(4,78):phrase=phrase.split('，顺便替隔壁')[0]+'。'
    if (book,number)==(5,41):phrase=phrase[phrase.index('给我放下'):]
    if (book,number)==(5,145):phrase=phrase[phrase.index('以前'):].split('这波终极')[0]
    if (book,number)==(6,84):phrase=phrase.replace('给老实坐好','给我老实坐好')
    assert name and phrase and not any(ch in phrase for ch in '<>*'),(name,phrase)
    return [actors.get(name,name),phrase]
def use(key,book,*ids):
    assert key not in cuts
    cuts[key]=[line(book,x) for x in ids]
    origins[key]=[(book,n) for n in ids]
def put(key,book,num,place):
    cuts[key].insert(place,line(book,num))
    origins[key].insert(place,(book,num))

# 1.1 的三个物件按 2、1、6 句分组。1.3 在教学前后切场。
use('1.1',1,25,27,31,35,37,39,41,43,47)
use('1.2',1,74,78,82,84,86,88,90,94,96,100,102,106)
use('1.3',1,137,139,141,143,145,149,151,153,155,159,161,168)
use('2.1',2,26,28,30)
use('2.1-先开摊',2,38,40,44,46,48)
use('2.1-折饭',2,50)
use('2.1-先安家',2,58,60)
use('2.1-后开摊',2,64,66)
use('2.1-修齐',2,74)
use('2.2-全卖',2,99)
use('2.2-留鱼',2,101)
use('2.2',2,105,107)
use('2.2-伙计',2,111,113,115,117)
use('2.3',2,150,152,154,158,160,162,164,166,170,172,174)
use('2.3-隔日',2,179,181)
use('3.1',3,28,30,32,36,38,40,44,46,48,50,55)
use('3.2-直说',3,75,77,81,83)
use('3.2-圆场',3,88,90,94)
use('3.2-挪碗',3,101,105,107,109)
use('3.3',3,134,136,138)
use('3.3-送饭',3,148,150,152,156)
use('3.4',3,182,184,186)
use('3.4-香辣',3,193)
use('3.4-清淡',3,200)
use('4.1',4,26,28,32,34,36)
use('4.1-鱼灯',4,42)
use('4.2',4,68,70,72,74,78)
use('4.3-刺豚',4,105)
use('4.3-巨鱼',4,111,115)
use('4.3',4,125)
use('4.3-验图',4,127)
use('4.4',4,156,164,166,168,170,172)
# 前三、四、四句分别在每阶段开打前说。第 1 阶段第 4 句只给救过刺豚的玩家。
use('终1',5,28,30,32,37,41)
use('终2',5,61,63,67,69,78)
use('终3',5,98,100,102,106,113,117,119,139)
use('终4',5,145,151,159,161,163)
for key,ids in {
 '52hired':[27,28],'52friends':[31,32],'52straight':[37,38],'52cover':[40,41],
 '52bowl':[43,44],'52sent':[46,47],'52hot':[54],'52light':[56],'52none':[58],
 '52cat':[61,62],'5.1':[82,84,86,88],'5.2':[95,97,99,101,103,105],'5.3':[120,122,124]
}.items():use(key,6,*ids)
# 取回最高一层的缺口碗后才读背面的旧事，不提前揭开老摊主身世。
put('5.2',4,80,2)
use('A',7,27,31,33,35,37)
use('A-落幕',7,48)
use('B',7,70,72,74)
use('B-落幕',7,86,88)
use('C',7,108,110,112,116)
use('C-落幕',7,125)
for key in ['1.2','A']:assert any(s=='老板，就一条鱼，你收吗？' for _,s in cuts[key])
for key in ['B','B-落幕','C','C-落幕']:assert not re.search('再摆一副碗筷|你收吗',str(cuts[key]))
def write_js():
    (root/'drama.js').write_text('// 由 tools/compile_drama.py 从剧情目录生成，修改原稿后重新编译。\nwindow.TideDrama = '+json.dumps(cuts,ensure_ascii=False,indent=1)+';\n',encoding='utf-8')

def write_reference():
    body=['# 潮汐夜市 · 短剧场次与操作','',
    '剧情目录收到的七份原稿用于默认演出。可在操作设置里切到精简对白。两种版本共用同一进度、渔获、任务和三个自由归宿。原稿独立保留。','',
    '## 与实机操作的对应','',
    '- 第一章先看搪瓷盆、灶台与蓝边碗。第一次卖鱼即时结算，鱼名随所售鱼种。第二次可跟老摊主划三刀练火候，练习由他供鱼。',
    '- 先安家和先开摊各有演出。先开摊并接待过食客，可选择原价修屋或折成十顿葱香煎鱼，确认折饭后才回应成交。老屋两层修齐后免费得到葱盆，船坞实际雇工后才让阿涛报到。',
    '- 第三章若不捎话或未送饭，仍可走旧街取证。守灯人次日来访只看真实口味。',
    '- 第四章收信时交代去向和管线图。奶奶说起两只碗的那段信文移到长桌宴。提前救巨鱼时不说见过旧图。',
    '- 锈潮号第一轮只有救过刺豚才出现支援。第二轮海王撑网，第三轮在散热时攻击。',
    '- 长桌宴根据捎话、饭盒、口味、雇工及橘猫分别演出。解围裙、取碗、端面后进入同一次三选一。三个结局动作互斥，通关后可重温。','',
    '## 原稿索引','']
    for i,name in enumerate(names,1):body += [f'- [{name}](../剧情/{name}.md)']
    body+=['','## 分场核对','',f'共 {len(cuts)} 个分段，{sum(map(len,cuts.values()))} 条来自扩写稿的对白。表内为原稿行号，同一行较长时屏幕会分页。单独的回信、二楼生活对白和未插手分支沿用 [分场短版](潮汐夜市-Gemini分场剧本-终稿.md)。','',
        '| 场次 | 原稿与行号 |','| --- | --- |']
    for key,seq in origins.items():
        items=[]
        for book,num in seq:
            if not items or items[-1][0]!=book:items.append((book,[]))
            items[-1][1].append(str(num))
        body.append('| '+key+' | '+'　'.join(names[b-1]+' '+', '.join(ns) for b,ns in items)+' |')
    body+=['','## 游戏对白','','第一条鱼默认为银鳞鱼，实机按实际出售的鱼种替换。','']
    for k,ls in cuts.items():
        body+=['### '+k,'']
        for name,word in ls:body+=['**'+name+'**　'+word,'']
    (root/'材料/潮汐夜市-短剧场次与操作.md').write_text('\n'.join(body),encoding='utf-8')
if __name__=='__main__':
    write_js()
    write_reference()
    print('扩写稿',len(cuts),'分段',sum(map(len,cuts.values())),'条对白')
