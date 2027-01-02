"""编译 Gemini 提供的《码头晚报》，只写静态文本。"""
import json
from pathlib import Path
base=Path(__file__).resolve().parents[1]
entries={}
for line in (base/'材料/潮汐夜市-Gemini码头晚报-原稿.txt').read_text(encoding='utf-8').splitlines():
    if not line.strip():
        continue
    key,name,*lines=line.strip().split('|')
    lines=[s.split('：',1) for s in lines]
    assert len(lines)==2 and len(name)<12 and key not in entries
    for person,s in lines:
        assert person in {'你','老摊主','守灯人','木匠','食客','海龟邮差','海王','父亲','船工','旁白'}
        assert 0<len(s)<=40
    entries[key]={'name':name,'lines':lines}
assert set(entries)=={i+str(n) for i in 'ABC' for n in range(1,7)}
text=json.dumps(entries,ensure_ascii=False,indent=1)
assert '<' not in text and '>' not in text
(base/'gazette.js').write_text("""// 码头晚报 · 由 tools/compile_daily.py 编译。
((root)=>{
const articles="""+text+""";
if(typeof module!=='undefined')module.exports=articles;else root.TideGazette=articles
})(globalThis);
""",encoding='utf-8')
print('码头晚报',len(entries),'条')

