"""读取复兴和节庆扩展稿，分镜、台词与日常原文一同保留，界面使用可操作的短标签。"""
from pathlib import Path
import json
import re
import sys

HOME = Path(__file__).resolve().parent.parent
SCRIPTS = HOME / '剧情/扩展'
DEST = HOME / 'marketText.js'

def plain(s):
    return s.replace('**','').strip()

def line(s):
    s=plain(s)
    if s.startswith('>'):
        return ['旁白',re.sub(r'^>\s*\[画面\]\s*','',s)]
    if s.startswith('- '):
        s=s[2:]
    if s.startswith('['):
        return ['旁白',re.sub(r'^\[.+?\]\s*','',s)]
    role,words=s.split('：',1)
    if role.startswith('木匠'):
        role='老陈'
    if role.startswith('毒舌'):
        role='探店博主'
    return [role.split('（')[0],words]

def parse():
    plans=[]
    for chunk in (SCRIPTS/'夜市复兴计划.md').read_text().split('\n## ')[1:]:
        part=chunk.strip().splitlines()
        name=part[0].split('｜',1)[-1].split('（')[0]
        script=[line(s) for s in part if s.startswith('  - ')]
        title=re.search(r'事件：《([^》]+)》',chunk)[1]
        plans.append(dict(name=name,title=title,lines=script))
    sections=(SCRIPTS/'双节日庆典与开放日常.md').read_text().split('\n## ')[1:]
    feasts=[]
    for chunk in sections[:2]:
        title=re.search(r'剧情：《([^》]+)》',chunk)[1]
        script=[line(s) for s in chunk.splitlines() if s.startswith('>') or s.startswith('**')]
        feasts.append(dict(title=title,lines=script))
    days=[]
    for s in sections[-1].splitlines():
        if not s.startswith('| E'):
            continue
        code,title,site,body=map(plain,s.strip('|').split('|'))
        if code!=f'E{len(days)+1:02}':
            raise ValueError(code)
        options=re.findall('选【([^】]+)】',body)
        days.append(dict(code=code,title=title.strip('《》'),site=site,text=body.split('选【')[0],options=options,full=body))
    if [len(p['lines']) for p in plans]!=[4,3,4,4] or [len(q['lines']) for q in feasts]!=[5,6] or len(days)!=12:
        raise ValueError('请核对复兴和双节日扩展稿')
    return dict(plans=plans,feasts=feasts,days=days)

def render():
    data=json.dumps(parse(),ensure_ascii=False,indent=1)
    return ('/* 从剧情扩展稿提取，见 tools/compile_market_events.py。 */\n'
            '(function(root){\n"use strict";\nconst data='+data+
            ';\nif(typeof module!=="undefined")module.exports=data;else root.TideMarketText=data\n})(globalThis);\n')

def night_copy():
    source = HOME / '素材/UI/night-event-copy.json'
    lines = json.loads(source.read_text(encoding='utf-8')) if source.is_file() else {}
    if not isinstance(lines, dict) or not set(lines) <= {'weather', 'critic', 'trouble'}:
        raise ValueError('请核对夜市事件短句的标识')
    for key, line in lines.items():
        if not isinstance(line, str) or not 1 <= len(line.strip()) <= 45 or any(s in line for s in '<>\n\r'):
            raise ValueError('夜市事件短句须为 1 至 45 字的纯文本 '+key)
    return ('/* 可选的活动短句，由 tools/package.py 从本地素材编入。 */\n'
            'window.TideNightCopy=Object.freeze('+json.dumps(lines, ensure_ascii=False)+');\n')

def write_night_copy():
    path = HOME / 'nightCopy.js'
    text = night_copy()
    if not path.is_file() or path.read_text(encoding='utf-8') != text:
        path.write_text(text, encoding='utf-8')

if __name__=='__main__':
    data=render()
    if '--check' in sys.argv:
        if not DEST.exists() or data!=DEST.read_text():
            raise ValueError('请同步复兴与节庆扩展稿')
    else:
        DEST.write_text(data)
    print('复兴四幕，节庆两场，开放日常十二则')
