"""从横版交接稿抽取实际使用的沿岸短句，供双击离线游玩。"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIALOG = ROOT/'素材/UI/strand-copy.json'
DEST = ROOT/'strandLines.js'

def render():
    data = json.loads(DIALOG.read_text(encoding='utf-8'))
    if data['version'] != 1:
        raise ValueError('沿岸文案版本无法识别')
    west, east = (data['areas'][where] for where in ('west','east'))
    selected = {
        'light': {k:west['light'][k] for k in ('onNormal','onWhale','off')},
        'rod': {k:west['rod'][k] for k in ('wait','float','bite','early','snap','loose','late','landPaid','landPractice')},
        'spice': [east['spice']['buy'+str(i)] for i in range(3)],
        'lantern': [east['lantern']['normal'][0],east['lantern']['triColor'][2]]
    }
    if not all('{fish}' in selected['rod'][k] for k in ('landPaid','landPractice')):
        raise ValueError('缺少渔获鱼名')
    raw = json.dumps(selected,ensure_ascii=False, separators=(',',':'))
    if any(c in raw for c in '<>&'):
        raise ValueError('沿岸短句仅接受纯文本')
    return '// 由 tools/compile_strand.py 生成，源稿见素材/UI/strand-copy.json。\nwindow.TideStrandLines='+raw+';\n'

def write():
    result = render()
    if not DEST.exists() or DEST.read_text(encoding='utf-8') != result:
        DEST.write_text(result,encoding='utf-8')

if __name__ == '__main__':
    write()
