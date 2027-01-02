"""剧情/支线下的新稿只读。转成可对照的选项、台词、动作和状态索引。"""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
source=root/'剧情'/'支线'
roles={'木匠':'老陈','伙计':'阿涛','船工':'阿海','守灯人':'老罗','三人异口同声':'街坊','食客/木匠/阿涛':'街坊'}
def clean(s):
    s=s.strip().replace('**','').replace(chr(96),'').replace('！！','！').replace('？？','？')
    s=s.replace('放屁！没有老子','得了！没有我').replace('（埋下结局 B 伏笔）','')
    if any(t in s for t in ['<','>','*']):raise ValueError(s)
    return s.strip()
plays={}
notes=[]
for chapter in range(1,6):
    f=source/f'第{chapter}章-支线小剧场.md'
    current=None
    for number,line in enumerate(f.read_text().splitlines(),1):
        l=line.strip()
        if not l or l=='---' or l.startswith(('### ','# ','> **风格要求','> **触发方式')):continue
        if l.startswith('## 小剧场'):
            m=re.fullmatch(r'## 小剧场 (\d)-([ABC])｜《(.*?)》.*',l)
            k=m[1]+m[2]
            assert k not in plays and m[1]==str(chapter)
            plays[k]=current=dict(title=clean(m[3]),lines=[],picks=[])
            notes.append(dict(id=k,file=f.name,line=number,when='',where='',effects=[],art=[]))
            continue
        info=notes[-1]
        if l.startswith('- **触发条件**'):info['when']=clean(l.split('：',1)[1]);continue
        if l.startswith('- **地点与人物**'):info['where']=clean(l.split('：',1)[1]);continue
        if l.startswith('> **['):
            info['art'].append((len(current['lines']),clean(l.split(']**',1)[1])))
            continue
        if l.startswith('- **选项'):
            m=re.fullmatch(r'- \*\*选项 (\d)：【(.+?)】(.+)\*\*',l)
            assert int(m[1])==len(current['picks'])+1
            current['picks'].append(dict(label=clean(m[2]),quote=clean(m[3]),reply=[]))
            continue
        if l.startswith(('**','- **')):
            m=re.fullmatch(r'(?:- )?\*\*([^*]+)\*\*([^：]*)：(.+)',l)
            if not m:raise ValueError((f.name,number,l))
            who=m[1].split('（')[0]
            text=clean(m[3])
            if who in ['彩蛋效果','暗线效果','暗线彩蛋']:
                info['effects'].append((len(current['picks']),text))
                if k=='2C' and len(current['picks'])==1:
                    current['picks'][-1]['reply'].append(['你',re.search(r'“(.+?)”',text)[1]])
                continue
            if m[2]:info['art'].append((len(current['lines']),m[2]))
            dest=current['picks'][-1]['reply'] if current['picks'] else current['lines']
            dest.append([roles.get(who,who),text]);continue
        raise ValueError((f.name,number,l))
assert len(plays)==15
for k,v in plays.items():
    assert v['lines'] and len(v['picks'])==2 and all(p['reply'] for p in v['picks']),k
chatter=[]
for line in (source/'NPC闲聊台词库.md').read_text().splitlines():
    if line.startswith('## '):
        header=re.fullmatch(r'## (\d+)\. (.+?)（.*',line)
        assert int(header[1])==len(chatter)+1
        chatter.append({'name':header[2],'lines':[]})
    if not line.startswith('| ') or line.startswith(('| 触发','| ---')):continue
    state,text=[clean(i) for i in line.strip('|').split('|')]
    chatter[-1]['lines'].append([state,text])
assert [len(entry['lines']) for entry in chatter]==[13,9,8,7,7,6,6,4,6,5,6]
out=json.dumps(dict(plays=plays,chatter=chatter),ensure_ascii=False,indent=1)
(root/'shorts.js').write_text("/* tools/compile_shorts.py 从剧情/支线转写 */\n((root)=>{\n'use strict';\nconst data="+out+";\nif(typeof module!=='undefined')module.exports=data;else root.TideShorts=data\n})(globalThis);\n")
count=sum(len(v['lines'])+sum(len(p['reply']) for p in v['picks']) for v in plays.values())
print(len(plays),'场可选互动',count,'句对白',2*len(plays),'个选项',len(chatter),'位街坊和海中伙伴',sum(len(v['lines']) for v in chatter),'句闲聊')
print(sorted(set(who for v in plays.values() for who,text in v['lines']+sum([p['reply'] for p in v['picks']],[]))))
# 记录来源、原稿对局内的要求和游戏实际采用的数量。原文保持在剧情目录。
def md(text):
    return text.replace('|','｜').replace('\n',' ')
doc=[
 '# 潮汐夜市 · 街坊小剧场与闲聊',
 '',
 '在码头按 **K** 打开街坊手记。「附近」按时辰列出能去的场次。点名字会走过去。点「闲聊」可以跟街坊说几句话。五个章节页记下实际经历、回应和错过的时间。小剧场不影响主线、三种归宿或继续经营。',
 '',
 '## 五章见面时间',
 '',
 '| 场次 | 剧名与原稿 | 何时出现 | 两种回应 |',
 '| --- | --- | --- | --- |'
]
for info in notes:
    k=info['id'];p=plays[k]
    doc.append(f"| {k} | [{md(p['title'])}](../剧情/支线/{info['file']}#L{info['line']}) | {md(info['when'])} | "+' ／ '.join(md(x['label']) for x in p['picks'])+' |')
doc += [
 '',
 '## 现场与回看',
 '',
 '- 第一章按实际交出的鱼种改口。第二天直接出海时，在木梯旁还可点「聊聊老食客」。第一晚的两种回应都不扣钱。选择掏钱，次日再交鱼可以收到一把葱花。下一份收费菜多收 5 枚，送饭不消耗。选择入股，次日旧街栈桥左侧多两尾银鳞鱼。',
 '- 第二章首次修完一层后趁白天找老陈，第一次送货的傍晚找阿涛。晚上雇人，次日自动排班也保留这次对话。捐灯当晚到次日白天能在船坞打探钱万顺的说辞。',
 '- 第三章传话次日，在饭盒选择页就能找阿海。老罗喝过怪味汤的第二晚会再来。钱万顺的地址、网扣印象与老罗见过的熄灯船记录在 **J → 线索**。船坞仍查管线图、网扣和管口。邻桌打包只多收 12 枚一次，不扣背包里的鱼。',
 '- 第四章在旧街按 **M** 选择海王、海龟邮差或刺豚的闲聊点。游到跟前按 **K** 或点「聊聊」。海王要先摘下提手，邮差要先交信，刺豚要救出后重新下潜。第四章救援与取证优先，空格仍用于出招。听见海王的鱼群提示后，翌日起隔天在沉船右下方多一尾晚霞鲷。中断后选择带着收获返港，可以保留本趟已完成的选择。',
 '- 第五章默认完整版在长桌宴选「最后一筷」或「阿葱巡桌」，没领养也会遇见来蹭饭的小猫。蓝边碗揭晓后按 **K** 或点「和老摊主再聊一句」。三段均可跳过。只在选择留店后出现陌生人问价与最后一按「再摆一副碗筷」。',
 '- 现场经历只记录一次。通关前可以回看自己参与过的场次，通关后各章可回看全部 15 场，试选 30 种回应。回看不改变存档选择、物证或收入，也不补计现场次数。',
 '',
 '## 角色与台词',
 '',
 '原稿见 [NPC 闲聊台词库](../剧情/支线/NPC闲聊台词库.md)。当面闲聊根据实际修缮、伙计、传话、送饭、汤口味、天气、海域进度和归宿选句。通关后打开「闲聊 → 回听所有闲聊」可听不同走法的原句。',
 '',
 '| 伙伴 | 句数 | 触发情境 |',
 '| --- | --- | --- |'
]
for person in chatter:
    doc.append(f"| {md(person['name'])} | {len(person['lines'])} | "+'、'.join(md(row[0]) for row in person['lines'])+' |')
doc+=['','## 制作记录','',
 '五份支线原稿给出了 15 场、两种回应与部分结果。游戏落实了 88 句场内对白、30 个回应选项和 77 句闲聊。葱花、鱼群与打包的小额数值由制作环节补定。台词按角色名归一，去掉幕后说明，按存档替换首鱼名称、未修屋顶和未喝辣汤时的说法。原稿保留。动作由栏目现有角色精灵和场景演出。','',
 '更新原稿后运行 `python3 tools/compile_shorts.py` 重建 `shorts.js` 与本页。运行 `node --test tests/neighbors.test.js` 可检查 15 场选择、旧档、水下恢复和 77 句情境覆盖。','']
(root/'材料'/'潮汐夜市-街坊小剧场与闲聊.md').write_text('\n'.join(doc))
