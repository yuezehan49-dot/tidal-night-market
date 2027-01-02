"""将已收取的分场稿转为游戏本地数据，不执行其中的任何内容。"""
import json,re,sys
from pathlib import Path
base=Path(__file__).resolve().parents[1]
file=Path(sys.argv[1]) if len(sys.argv)>1 else base/'材料/潮汐夜市-Gemini分场剧本-首稿.md'
scene=None
data={}
for line in file.read_text(encoding='utf-8').splitlines():
    line=line.strip()
    m=re.fullmatch(r'\[([^\]]+)\]',line)
    if m:
        scene=m[1]
        if scene in data:raise ValueError('duplicate '+scene)
        data[scene]=[]
    elif scene and '：' in line and not line.startswith('场记'):
        who,word=line.split('：',1)
        who=who.split('（')[0]
        word=word.replace('出字幕后可继续经营。','').replace('（若已救刺豚）','')
        if word:data[scene].append([who,word])
# 只在对应的游戏事件实际发生时显示叙述。
def partition(key, groups):
    lines=data.pop(key)
    for k, index in groups.items():data[k]=[lines[i] for i in index]
partition('2.1-先安家',{'2.1-先安家':[0],'2.1-后开摊':[1,2,3]})
partition('2.2',{'2.2-全卖':[0],'2.2':[1,2,3]})
partition('4.1',{'4.1':[0,1,2],'4.1-净海':[3],'4.1-宝箱':[4]})
partition('4.3',{'4.3-刺豚':[0],'4.3':[1,2,3]})
partition('B',{'B':[0,1,2],'B-落幕':[3,4,5]})
partition('C',{'C':[0,1,2],'C-落幕':[3]})
data['A-落幕']=[['旁白','两碗面一起升起白汽。水声渐远。']]
data['5.2']=data['5.2'][-1:]
def parse_row(line):
    key,*parts=line.split('|')
    lines=[item.split('：',1) for item in parts]
    for speaker,words in lines:
        assert speaker in {'你','旁白','老摊主','父亲','船工','守灯人','伙计','木匠','食客','海龟邮差','海王'}
        assert 0<len(words)<54
    return key,lines
additional={}
for version in ['修订','校正']:
    for line in (base/f'材料/潮汐夜市-Gemini主线条件对白-{version}.txt').read_text(encoding='utf-8').splitlines():
        key,pair=parse_row(line)
        assert len(pair)==2
        additional[key]=pair
assert set(additional)==set('32start 33send 33skip 33pass 34hot 34light 52straight 52cover 52bowl 52pass 52sent 52hot 52light 52none 52hired 52friends'.split())
data['3.2']=additional.pop('32start')
data.update(additional)
key,early=parse_row((base/'材料/潮汐夜市-Gemini开放支线-原稿.txt').read_text(encoding='utf-8').splitlines()[0])
assert key=='2.3'
data['2.3']=data['2.3'][:3]+early
data['2.2'][0][1]='热油滋啦一响，香气立刻勾住了路人。'
data['2.2'][1][1]='明晚还做这个？'
for version in ['原稿','校正']:
    for line in (base/f'材料/潮汐夜市-Gemini二楼对白-{version}.txt').read_text(encoding='utf-8').splitlines():
        key,pair=parse_row(line)
        assert len(pair)==2 and key in ('upstairs','cat','pet1','pet2','pet3','green','tank','frame','rug','mail')
        data['屋-'+key]=pair
for k in ['A','B','C','1.1','1.2','1.3','2.1','2.2','2.3','3.1','3.2','3.3','3.4','4.1','4.2','4.3','4.4','终1','终2','终3','终4','5.1','5.2','5.3']:
    assert data[k],k
(base/'story.js').write_text('// 由 tools/compile_story.py 根据分场稿生成。\nwindow.TideStory = '+json.dumps(data,ensure_ascii=False,indent=1)+';\n')
print(len(data),'场景与分支',sum(len(x) for x in data.values()),'句')
