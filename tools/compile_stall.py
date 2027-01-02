"""生成夜市食客、工作台和街坊问候对白。"""
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1]


def compile_text():
    source = (root / '剧情/扩展/夜市食客热评与工坊台词.md').read_text(encoding='utf-8')
    _, menu, reputation, shop, people = re.split(r'^## [一二三四]、', source, flags=re.M)
    dishes = {}
    for row in menu.splitlines():
        if not row.startswith('| ') or '“' not in row:
            continue
        name, *reviews = row.strip('| ').split(' | ')
        dishes[name.split('（')[0]] = [v.strip('“”').replace('辣度/清淡度', '调味') for v in reviews[::-1]]
    prices = re.findall(r'热评：“(.*?)”|毒舌：“(.*?)”', reputation)
    wall = re.findall(r'Lv\.\d .*?\*\*：“(.*?)”', reputation)
    craft = re.findall(r'  - (老陈|老摊主)：“(.*?)”', shop)
    greet = {}
    for block, speaker in zip(re.split(r'^\d\. ', people, flags=re.M)[1:], ['老摊主','老罗','海王','海龟邮差','阿海','阿葱']):
        prompt = re.search('问：“(.*?)”', block)[1]
        options = re.findall(r'选项 [AB]：`“(.*?)”` → (.*?)(?:（.*?）)?：“(.*?)”', block)
        greet[speaker] = [prompt, [[label, '海龟邮差' if who=='海龟' else who, reply] for label,who,reply in options]]
    assert len(dishes)==12 and all(len(v)==3 for v in dishes.values())
    assert len(prices)==4 and len(wall)==5 and len(craft)==4 and len(greet)==6 and all(len(v[1])==2 for v in greet.values())
    data = dict(dishes=dishes, prices=[a or b for a,b in prices], wall=wall, craft=craft, greet=greet)
    return """/* 夜市食客、工坊与问候对白 */
((root)=>{
'use strict';
const lines=""" + json.dumps(data,ensure_ascii=False,indent=2) + """;
if(typeof module!=='undefined')module.exports=lines;else root.TideStallLines=lines
})(globalThis);
"""


if __name__ == '__main__':
    (root / 'stallLines.js').write_text(compile_text(), encoding='utf-8')
