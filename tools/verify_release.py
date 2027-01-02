"""只读核验游戏三的正式入口、分章入口、材料链接、内嵌素材及脚本。"""
import sys
sys.dont_write_bytecode = True
from base64 import b64decode
from collections import Counter
from pathlib import Path
import re, subprocess
from urllib.parse import unquote
import audio_bank, compile_strand, package, review_desk, compile_stall, compile_interludes, compile_field_notes, compile_market_events, compile_bonds

ROOT = package.BASE
def require(ok, issue):
    if not ok:
        raise ValueError(issue)

def check_links():
    linked = 0
    for source in sorted((ROOT/'材料').glob('*.md')):
        for target in re.findall(r'\]\(([^)\n]+)\)', source.read_text(encoding='utf-8')):
            if target.startswith('#'):
                continue
            path = (source.parent/unquote(target.split('#',1)[0])).resolve()
            require(ROOT in path.parents and path.exists(), f'{source.name} 链接失效或超出本栏目 {target}')
            linked += 1
    return linked

def check_desk():
    guide=review_desk.DEST.read_text(encoding='utf-8')
    require(guide==review_desk.render(), '试玩导航未同步，请更新导航')
    require('http:' not in guide and 'https:' not in guide and '/Users/' not in guide,
            '试玩导航依赖外部资源或包含本机路径')
    data=review_desk.data()
    targets={s[1] for record in data['records'] for s in record['shots']}
    targets.update(s[1] for s in data['coast'])
    targets.update(s[1] for s in data['systems'])
    for ref in targets:
        path=review_desk.DEST.parent/ref
        if path.suffix.lower()=='.png':
            with path.open('rb') as f:
                require(f.read(8)==b'\x89PNG\r\n\x1a\n','非完整 PNG '+ref)
                f.seek(-8,2)
                require(f.read(4)==b'IEND','截图末尾不完整 '+ref)
    for link in re.findall(r'(?:href|src)="([^"]+)"',guide):
        if link.startswith(('data:', '#')): continue
        require((review_desk.DEST.parent/link).is_file(),'导航链接缺失 '+link)
    for image in re.findall(r"'(封面/[^']+|场景/[^']+)'",guide):
        require((ROOT/'素材'/(image+'.png')).is_file(),'导航图缺失 '+image)
    subprocess.run(['node','--check','tools/desk/desk.js'],cwd=ROOT,check=True)
    return len(data['cards']), len(data['records']),len(targets),data['tests']

def check_scripts():
    require(compile_strand.render()==package.read('strandLines.js'),'请编译沿岸交接文案')
    require(compile_stall.compile_text()==package.read('stallLines.js'), '请同步夜市食客、工坊和问候对白')
    require(compile_bonds.render()==package.read('bondText.js'), '请同步人物支线与游戏脚本')
    require(compile_market_events.render()==package.read('marketText.js'), '请同步夜市复兴与节庆故事')
    require(compile_field_notes.render()==package.read('fieldNotes.js'), '请同步图鉴扩展稿与游戏词条')
    require(compile_interludes.render()==package.read('interludeText.js'), '请同步章间扩展稿和游戏对白')
    scripts=re.findall(r'<script src="([^"]+)">',package.read('分章验收.html'))
    require(scripts[-8:]==['tests/checkpoints.js','tests/runs.js','tests/focus.js','tests/harborSamples.js','tests/shoreJourney.js','tests/harborStarts.js','tests/entry.js','game.js'], '分章验收入口加载顺序改变')
    require(len(scripts)==len(set(scripts)), '脚本重复引用')
    require(set(p.name for p in ROOT.glob('*.js'))==set(scripts[:-8]+['game.js']), '有遗漏的主脚本')
    for src in scripts:
        path = (ROOT/src).resolve()
        require(ROOT in path.parents and path.is_file(), '脚本不存在 '+src)
        subprocess.run(['node','--check',src],cwd=ROOT,check=True)
    tests=sorted(str(t.relative_to(ROOT)) for t in (ROOT/'tests').glob('*.test.js'))
    run=subprocess.run(['node','--test',*tests],cwd=ROOT,capture_output=True,text=True)
    if run.returncode:
        print(run.stdout,run.stderr)
        raise ValueError('测试未全部通过')
    return len(scripts),run.stdout

def check_files():
    require(package.read('waterAssets.js')==package.water_assets(),'三片海域及栈桥底图与原件不一致，需重新打包')
    require(package.read('nightCopy.js')==compile_market_events.night_copy(),'夜市事件短句尚未同步')
    require(package.read('audioAssets.js')==audio_bank.render(),'场景音频素材尚未同步')
    preview,standalone=package.render()
    for path,expected in [('分章验收.html',preview),('潮汐夜市-直接玩.html',standalone),('潮汐夜市-两章试玩.html',package.demo(standalone))]:
        require(package.read(path)==expected,path+' 需要重新打包')
    require('data-demo="true"' in package.demo(standalone) and 'data-demo="true"' not in standalone, '试玩版截章标识不正确')
    require('data-edition="offline"' in standalone and 'tests/' not in standalone and 'tide.qa.' not in standalone,
            '正式版与验收入口混用')
    require(not re.search(r'<script[^>]+src=|<link[^>]+stylesheet|fetch\s*\(|XMLHttpRequest|/Users/|127\.0\.0\.1',standalone), '单文件存在外部依赖')
    require(package.read('art/font/LICENSE') in standalone,'缺少字体许可')
    headers={'image/png':b'\x89PNG\r\n\x1a\n','image/jpeg':b'\xff\xd8','image/webp':b'RIFF','font/woff2':b'wOF2','application/octet-stream':b'wOF2'}
    media=Counter()
    for asset in re.finditer(r'data:([^;,\'" ]+);base64,([A-Za-z0-9+/=]+)',standalone):
        kind,data=asset.groups()
        raw=b64decode(data,validate=True)
        if kind in audio_bank.MIME.values():
            require({'audio/mpeg':raw.startswith((b'ID3',b'\xff')), 'audio/wav':raw.startswith(b'RIFF') and raw[8:12]==b'WAVE',
                     'audio/mp4':raw[4:8]==b'ftyp','audio/ogg':raw.startswith(b'OggS')}[kind],'内嵌音频损坏 '+kind)
        else:
            require(kind in headers and raw.startswith(headers[kind]),'内嵌资源损坏 '+kind)
        media[kind]+=1
    require(media['image/jpeg'] and media['image/png'] and media['font/woff2']+media['application/octet-stream'],'缺少图片或字体')
    return media
if __name__=='__main__':
    media=check_files()
    print('单文件与源文件一致，分章入口已隔离。内嵌资源',dict(media))
    print('有效材料链接',check_links())
    cards,records,shots,expected=check_desk()
    print(f'试玩导航 {cards} 个起点，{records} 项记录，{shots} 张独立截图')
    total,output=check_scripts()
    require(re.search(r'tests +'+str(expected)+r'\b',output), '验收清单中的自动测试数量未更新')
    print('脚本通过语法检查',total)
    print('\n'.join(output.strip().splitlines()[-8:]))
