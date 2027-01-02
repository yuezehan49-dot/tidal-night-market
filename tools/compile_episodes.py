"""校对 Gemini 返回的 12 场增补稿，输出独立数据供离线和开发版读取。"""
import json
from pathlib import Path
base=Path(__file__).resolve().parents[1]
source=base/'材料/潮汐夜市-Gemini开放支线-原稿.txt'
rows=[s.strip().split('|') for s in source.read_text(encoding='utf-8').splitlines() if s.strip()]
speakers={'你','老摊主','木匠','食客','守灯人','船工','父亲','伙计','海王','海龟邮差','旁白'}
def dialogue(s):
    who,text=s.split('：',1)
    assert who in speakers and 0<len(text)<64,(who,text)
    return [who,text]
assert len(rows)==13 and rows[0][0]=='2.3'
entries={}
for row in rows[1:]:
    key,title,start,question,a,aa,ab,b,ba,bb=row
    assert key in [f'{c}{i}' for c in 'DABC' for i in (1,2,3)] and key not in entries
    assert len(title)<=10 and len(a)<=12 and len(b)<=12
    if key=='C2' and b=='先去把秤砣找':b='先去找秤砣'
    if key=='B3':question=question.replace('邮戳还是三十五米外的','邮戳上写着水深三十五米')
    entries[key]={'title':title,'opening':[dialogue(start),dialogue(question)],
        'options':[{'text':x,'finish':dialogue(y),'next':dialogue(z)} for x,y,z in [(a,aa,ab),(b,ba,bb)]]}
out={'early':dialogue(rows[0][1]),'entries':entries}
data=json.dumps(out,ensure_ascii=False,indent=2)
assert '<' not in data and '>' not in data
(base/'episodes.js').write_text("""/* tools/compile_episodes.py 根据编剧提供的分支稿生成。 */
((root)=>{
const data="""+data+""";
if(typeof module!=='undefined')module.exports=data;else root.TideEpisodes=data
})(globalThis);
""",encoding='utf-8')
print(len(entries),'个可选事件，共',sum(len(v['options']) for v in entries.values()),'个回访分支')

