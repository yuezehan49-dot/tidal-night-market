"""打包本地可双击试玩的单一 HTML。所有资源均来自本项目。"""
from pathlib import Path
import base64, re, mimetypes
BASE=Path(__file__).resolve().parent.parent
def read(path):
    return (BASE/path).read_text(encoding='utf-8')
def uri(path):
    mime=mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
    return 'data:'+mime+';base64,'+base64.b64encode((BASE/path).read_bytes()).decode('ascii')
def water_assets():
    """让 file:// 直接打开源码和分章页时也可将同一张底图导出为 PNG。"""
    sea={'D':'art/deep.png','B':'art/post.jpg','C':'art/reef.jpg','port':'art/harbor.png'}
    rows=['// 由 tools/package.py 生成。底图来源见脚本中的 sea。','window.TideWaterAssets=Object.freeze({']
    rows += [" "+key+":'"+uri(path)+"'," for key,path in sea.items()]
    return '\n'.join([*rows,'});',''])

def css(path):
    data=read(path)
    def rewrite(match):
        src=match.group(1)
        return "url('"+uri(Path(path).parent/src)+"')"
    data=re.sub(r"""url\(['"]?([^'")]+)['"]?\)""", rewrite, data)
    if path.startswith('art/font'):
        data+='\n/*\n'+read('art/font/LICENSE').replace('*/','* /')+'\n*/\n'
    return '<style>\n'+data+'\n</style>'
def js(path):
    data=re.sub(r"""(['"])((?:art|素材)/[\w/-]+\.(?:png|jpg|webp))\1""",lambda m:"'"+uri(m.group(2))+"'",read(path))
    assert '</script' not in data.lower()
    return '<script>\n'+data+'\n</script>'
def render():
    source=read('index.html')
    preview=source.replace('<title>潮汐夜市 · Tidal Night Market','<title>潮汐夜市 · 分章验收').replace('<script src="game.js">','<script src="tests/checkpoints.js"></script>\n<script src="tests/runs.js"></script>\n<script src="tests/focus.js"></script>\n<script src="tests/harborSamples.js"></script>\n<script src="tests/shoreJourney.js"></script>\n<script src="tests/harborStarts.js"></script>\n<script src="tests/entry.js"></script>\n<script src="game.js">')
    source=source.replace('<html lang="zh-Hans">','<html lang="zh-Hans" data-edition="offline">')
    standalone=re.sub(r'<link href="([^"]+)" rel="stylesheet">',lambda m:css(m.group(1)),source)
    standalone=re.sub(r'<script src="([^"]+)"></script>',lambda m:js(m.group(1)),standalone)
    assert 'src="art/' not in standalone and '<script src=' not in standalone and not re.search(r'(?:art|素材)/[\w/-]+\.(?:png|jpg|webp)',standalone) and '/Users/' not in standalone
    return preview,standalone
def demo(standalone):
    return standalone.replace('data-edition="offline"', 'data-edition="offline" data-demo="true"', 1).replace('<title>潮汐夜市 · Tidal Night Market','<title>潮汐夜市 · 两章试玩',1)
def pack():
    import audio_bank, compile_strand, compile_market_events
    compile_market_events.write_night_copy()
    audio_bank.write()
    compile_strand.write()
    water=water_assets()
    data=BASE/'waterAssets.js'
    if not data.exists() or read('waterAssets.js')!=water:
        data.write_text(water,encoding='utf-8')
    preview,standalone=render()
    (BASE/'分章验收.html').write_text(preview,encoding='utf-8')
    out=BASE/'潮汐夜市-直接玩.html'
    out.write_text(standalone,encoding='utf-8')
    (BASE/'潮汐夜市-两章试玩.html').write_text(demo(standalone),encoding='utf-8')
    print('本地单文件',out.name,'%.2f MiB'%(out.stat().st_size/2**20))
    import review_desk
    review_desk.build()
if __name__=='__main__':pack()
