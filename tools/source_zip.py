"""只在游戏三目录内制作携带源码的本地备份，在新目录解包后验证可重建。"""
import os
import re
import shutil
import subprocess
import sys
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent.parent
PLAY = '潮汐夜市-直接玩.html'
DEMO = '潮汐夜市-两章试玩.html'
DESK = '材料/潮汐夜市-试玩导航.html'
BACKUP = ROOT/'output'/'版本留存'
FOLDERS = ['tools', 'tests', 'art', '素材', '剧情', '材料']

def source_files():
    files = [ROOT/'index.html', *ROOT.glob('*.js'), *ROOT.glob('*.css')]
    for name in FOLDERS:
        files.extend(p for p in (ROOT/name).rglob('*') if p.is_file())
    for path in sorted(files):
        rel = path.relative_to(ROOT)
        if rel.as_posix()==DESK or any(c.startswith('.') or c=='__pycache__' for c in rel.parts):
            continue
        if ROOT not in path.resolve().parents:
            raise ValueError(f'文件不在本栏目内 {rel}')
        yield rel

def command(folder, script):
    subprocess.run([sys.executable,'-B','tools/'+script+'.py'],cwd=folder,check=True)

def prepare(folder,with_game):
    for rel in source_files():
        src, dst = ROOT/rel, folder/rel
        dst.parent.mkdir(parents=True,exist_ok=True)
        if rel.suffix=='.md' and rel.parts[0] in ('材料','素材'):
            # 便携副本把本项目的本机路径改成相对链接。素材授权原件保持不变。
            body=src.read_text(encoding='utf-8')
            local_root=re.search(r'(/Users/[^/\n]+/Documents/ChatGPT/游戏三/)',body)
            if local_root:
                prefix=local_root[1]
                link_base=Path(os.path.relpath(ROOT,src.parent)).as_posix()+'/'
                body=body.replace('file://'+prefix,link_base).replace(prefix,link_base)
            body=body.replace('[实机截图](../试玩记录/)', '此源码包保留文字验收记录')
            if not with_game:
                body=re.sub(r'\[[^\]\n]+\]\(\.\./潮汐夜市-(?:直接玩|两章试玩)\.html\)', '[从源码试玩](../index.html)',body)
            body=re.sub(r'!?\[([^\]\n]*)\]\(\.\./试玩记录/[^)\n]+\)',r'\1',body)
            if '../试玩记录/' in body:
                raise ValueError('未识别的截图链接 '+str(rel))
            dst.write_text(body,encoding='utf-8')
        else:
            shutil.copyfile(src,dst)
    command(folder,'package')
    if any((folder/f).read_bytes()!=(ROOT/f).read_bytes() for f in (PLAY,DEMO)):
        raise ValueError('游戏副本与当前单文件不同，请先运行 python3 tools/package.py')
    (folder/'打开游戏.txt').write_text(
        '《潮汐夜市》\n\n完整解压后，双击 '+(PLAY if with_game else 'index.html')+' 直接玩。\n'
        '四项直达、操作方法与实测小票见「材料 / 四项试玩与成绩单.html」。\n'
        '随机潜水、捕捞、厨房分工和港湾小赛从「材料 / 进阶玩法试玩.html」直接开始。\n'
        '需要从指定关卡开始试玩，可打开「材料 / 潮汐夜市-试玩导航.html」。\n'
        '本备份保留剧本、图片、音频、源码、测试和评审截图。未包含私人存档和早期试玩记录目录。\n'
        '换设备时，请先在原游戏导出进度或整簿备份，再在新设备导入。\n\n'
        '重新打包需安装 Python 3 和 Node.js，在解压目录依次运行\n'
        '    python3 tools/package.py\n'
        '    python3 tools/verify_release.py\n'
        '得到的「潮汐夜市-直接玩.html」可以单独携带，无需启动网络服务。\n',encoding='utf-8')

def build(name,with_game):
    if not name or Path(name).name!=name or name.startswith('.') or '\\' in name:
        raise ValueError('请输入本次备份的名称')
    BACKUP.mkdir(parents=True,exist_ok=True)
    out = BACKUP/(name+'.zip')
    if out.exists():
        raise FileExistsError(out)
    with TemporaryDirectory(dir=BACKUP) as stage:
        tmp=Path(stage)
        source=tmp/'源码'
        fresh=tmp/'新目录'
        prepare(source,with_game)
        bundle=tmp/'待验.zip'
        with ZipFile(bundle,'x',ZIP_DEFLATED,compresslevel=5) as z:
            for path in sorted(source.rglob('*')):
                if path.is_file() and (path.name not in (PLAY,DEMO) or with_game):
                    z.write(path,path.relative_to(source))
        with ZipFile(bundle) as z:
            z.extractall(fresh)
            n=len(z.namelist())
        if with_game and any((fresh/p).read_bytes()!=(ROOT/p).read_bytes() for p in (PLAY,DEMO)):
            raise ValueError('副本不完整')
        command(fresh,'package')
        for rel in [PLAY, DEMO, DESK, '分章验收.html']:
            if (fresh/rel).read_bytes()!=(source/rel).read_bytes():
                raise ValueError('解包后重建有差异 '+rel)
        command(fresh,'verify_release')
        with bundle.open('rb') as src, out.open('xb') as dest:
            shutil.copyfileobj(src,dest)
    print(f'已解包重建核验 {out.relative_to(ROOT)} {n} 个文件 {out.stat().st_size/2**20:.2f} MiB')

if __name__=='__main__':
    args=ArgumentParser(description=__doc__)
    args.add_argument('name',help='版本名，无需后缀')
    args.add_argument('--playable',action='store_true',help='同时包含完整版与两章试玩单文件')
    parsed=args.parse_args()
    build(parsed.name,parsed.playable)

