"""逐幕提取个人支线。保留原对白，在称谓表内统一游戏显示名。"""
from pathlib import Path
import json, re, sys
HOME=Path(__file__).resolve().parent.parent
SOURCE=HOME/'剧情/扩展/角色个人支线.md'
DEST=HOME/'bondText.js'
KEYS=['king','turtle','keeper','cat','case']

def parse():
    sections=SOURCE.read_text().split('\n## ')[1:]
    if len(sections)!=len(KEYS):
        raise ValueError('支线数有变')
    result={}
    for key,body in zip(KEYS,sections):
        acts=[]
        lead,*parts=body.split('\n### ')
        for part in parts:
            name=part.splitlines()[0].split('｜')[1].split('（')[0]
            place='';lines=[]
            for s in part.splitlines():
                if s.startswith('- **地点'):
                    place=s.split('：',1)[1].split('｜',1)[0].split('（')[0]
                if not s.startswith('  - **'):continue
                line=s[4:].replace('**','')
                if line.startswith('['):
                    lines.append(['旁白',re.sub(r'^\[.*?\]\s*','',line)])
                else:
                    role,text=line.split('：',1)
                    role=role.split('（',1)[0]
                    role={'木匠':'老陈','守灯人':'老罗'}.get(role,role)
                    lines.append([role,text])
            if not lines:raise ValueError(name)
            acts.append(dict(name=name,place=place,lines=lines))
        if len(acts)!=3:raise ValueError(key)
        title=re.search('《([^》]+)》',lead)[1]
        unlock=re.search('解锁条件.*?：(.+)',lead)[1].replace('**','')
        result[key]=dict(title=title,unlock=unlock,acts=acts)
    return result

def render():
    data=json.dumps(parse(),ensure_ascii=False,indent=1)
    return ('/* 自动提取自角色个人支线，见 tools/compile_bonds.py。 */\n'
            '(function(root){\n"use strict";\nconst data='+data+
            ';\nif(typeof module!=="undefined")module.exports=data;else root.TideBondText=data\n})(globalThis);\n')

if __name__=='__main__':
    value=render()
    if '--check' in sys.argv:
        if not DEST.exists() or DEST.read_text()!=value:
            raise ValueError('请同步人物支线文本')
    else:
        DEST.write_text(value)
    print('5 条支线，15 幕，'+str(sum(len(a['lines']) for s in parse().values() for a in s['acts']))+' 段对白及动作')
