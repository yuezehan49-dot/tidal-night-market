"""读取交付词条。原文留在剧情目录，数据按原编号进入离线版。"""
from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / '剧情/扩展/图鉴联动词条-鱼类与NPC.md'
DEST = ROOT / 'fieldNotes.js'

def parse(body):
    fish, people, medals = [], [], []
    for line in body.splitlines():
        if not line.startswith('|'):
            continue
        row = [s.strip().replace('**','') for s in line.strip('|').split('|')]
        if re.fullmatch('F[0-9]{2}',row[0]):
            code,name,rank,time,size,value,habit,note = row
            lo,hi = map(int,re.fullmatch(r'([0-9]+)–([0-9]+) cm',size).groups())
            if code != f"F{len(fish)+1:02}" or rank not in ('N','R','SR','SSR') or lo>hi:
                raise ValueError(line)
            fish.append(dict(code=code,name=name,rank=rank,time=time,lo=lo,hi=hi,price=int(value),habit=habit,note=note))
        elif re.fullmatch('N[0-9]{2}',row[0]):
            code,name,role,gifts,summary,note = row
            if code != f"N{len(people)+1:02}":
                raise ValueError(line)
            people.append(dict(code=code,name=name,role=role,gifts=gifts,summary=summary,note=note))
        elif len(row)==4 and '【' in row[2]:
            medals.append(dict(need=row[1],title=row[2].strip('【】'),reward=row[3]))
    if (len(fish),len(people),len(medals))!=(32,12,7):
        raise ValueError("词条数量变动，需要同步检查鱼种水层与人物关系")
    return dict(fish=fish,people=people,medals=medals)

def render():
    rows = parse(SOURCE.read_text(encoding="utf-8"))
    data = json.dumps(rows,ensure_ascii=False,indent=1)
    return ("/* 自动提取自图鉴联动词条，见 tools/compile_field_notes.py。 */\n"
            "(function(root){\n'use strict';\nconst data="+data+
            ";\nif(typeof module!=='undefined')module.exports=data;else root.TideFieldNotes=data\n})(globalThis);\n")

if __name__ == "__main__":
    data = render()
    if "--check" in sys.argv:
        if not DEST.is_file() or DEST.read_text(encoding="utf-8")!=data:
            raise ValueError("请同步图鉴词条")
    else:
        DEST.write_text(data,encoding="utf-8")
    print("32 种鱼获、12 份街坊档案、7 项收集目标")
