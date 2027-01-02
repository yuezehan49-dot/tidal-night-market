"""把编曲方的场景与采样清单编入本项目，不访问外部资源。"""
import base64
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
ROOT = BASE/'素材/音频'
BGM = {'harbor-day':'harbor','market-night':'market','home-cozy':'home','dive-shallow':'sea',
       'dive-deep':'deep','boss-rust':'boss','festival-tide':'festival'}
SCORE = {'theme':'theme','market-open':'marketOpen', 'market-full':'marketFull','market-close':'marketClose',
         'market-beat':'marketBeat', 'market-crowd':'marketCrowd'}
FX = {'hit-heavy':'hit','harpoon-fire':'harpoon','sonic-blast':'blast','tidal-wave':'heart','player-hurt':'hurt',
      'boss-alarm':'alarm','net-cast':'cast','net-catch':'net','catch-rare':'rare','bubble-rise':'bubble',
      'amb-shallow':'current','amb-deep':'abyss','chop-slice':'chop','wok-sizzle':'cook','dish-perfect':'perfect',
      'dish-miss':'miss','coin-earn':'coin','stamp-seal':'stamp','ui-click':'tap','ui-open':'open',
      'cat-meow':'cat','ship-horn':'horn'}
# 增量拟音与主清单可能使用相同的制作编号。给它们独立的播放键，主采样仍可单独解码。
FOLEY = {'coin-earn':'foleyCoin','bubble-rise':'foleyBubble','ui-click':'foleyTap','ui-open':'foleyOpen',
         'chop-slice':'foleyChop','net-cast':'foleyCast','jar-scoop':'foleyScoop'}
MIME = {'.mp3':'audio/mpeg', '.wav':'audio/wav', '.m4a':'audio/mp4', '.ogg':'audio/ogg'}
def catalog():
    config = json.loads((ROOT/'audio-manifest.json').read_text(encoding='utf-8'))
    # 原有七个位置继续使用当前清单。主题曲、灯塔岬及夜市三段主曲、两条叠轨按交付情况追加。
    tracks = dict(BGM)
    extra = []
    plan = ROOT/'audio-next.json'
    if plan.is_file():
        next_bank = json.loads(plan.read_text(encoding='utf-8'))
        extra = next_bank.get('sfx', [])
        for entry in next_bank['bgm']:
            name = entry['id']
            if name=='bgm-tower' or name in {'bgm-'+key for key in SCORE}:
                key = name[4:]
                tracks[key] = SCORE.get(key, 'tower')
                config['bgm'].append(entry)
    result = {}
    for kind, names, batch in [('bgm',tracks,config['bgm']),('sfx',FX,config['sfx']),('sfx',FOLEY,extra)]:
        for entry in batch:
            name = entry['id']
            key = names.get(name[len(kind)+1:])
            if not name.startswith(kind+'-') or not key or key in result:
                raise ValueError('请检查音频映射 '+name)
            path = (BASE/entry['file']).resolve()
            if ROOT not in path.parents or path.suffix.lower() not in MIME or not path.is_file():
                raise ValueError('音频缺失或超出游戏三目录 '+name)
            if path.stat().st_size!=entry['bytes'] or not 0<entry['volume']<=1 or not 0<entry['duration']<=(360 if key in SCORE.values() else 180):
                raise ValueError('音频与清单不符 '+name)
            result[key] = (path, entry['volume'], entry['duration'])
    if len(result)!=len(tracks)+len(FX)+len(extra):
        raise ValueError('音频清单不完整')
    return result

def market_mix():
    plan = ROOT/'audio-next.json'
    values = json.loads(plan.read_text(encoding='utf-8')).get('marketMix', {}) if plan.is_file() else {}
    if not isinstance(values, dict):
        raise ValueError('marketMix 应为音量和秒数的字典')
    for key, value in values.items():
        if key not in ('fade', 'open', 'full', 'close', 'beat', 'crowd') or type(value) not in (float, int):
            raise ValueError('未知夜市混音参数 '+key)
        if not (0.08 <= value <= 5 if key == 'fade' else 0 <= value <= 1):
            raise ValueError('夜市混音参数超出范围 '+key)
    return values

def render():
    data,levels={},{}
    for key,(p,volume,duration) in catalog().items():
        data[key]='data:'+MIME[p.suffix.lower()]+';base64,'+base64.b64encode(p.read_bytes()).decode('ascii')
        levels[key]=[volume,duration]
    dump=lambda d:json.dumps(d,separators=(',',':'))
    mix = market_mix()
    settings = 'window.TideMarketMix=Object.freeze('+dump(mix)+');\n' if mix else ''
    return ('// 由 tools/audio_bank.py 生成，仅含游戏三的本地素材。\n'+settings+
            'window.TideAudioMix=Object.freeze('+dump(levels)+');\n'
            'window.TideAudioAssets=Object.freeze('+dump(data)+');\n')

def write():
    path=BASE/'audioAssets.js'
    source=render()
    if not path.is_file() or path.read_text(encoding='utf-8')!=source:
        path.write_text(source,encoding='utf-8')
if __name__=='__main__':
    write()
    print('已接入音频', list(catalog()))
