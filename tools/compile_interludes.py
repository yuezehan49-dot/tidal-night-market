"""从已交付的章间扩展稿提取分场对白，保留原稿供后续修订。"""
from pathlib import Path
import re
import json
import sys

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "剧情/扩展/章节过渡小剧场.md"
DEST = ROOT / "interludeText.js"
ROLES = {"木匠（老陈）": "老陈", "守灯人（老罗）": "老罗", "伙计（阿涛）": "阿涛"}

def parse(source):
    titles = re.findall(r"《([^》]+)》", "\n".join(line for line in source.splitlines() if line.startswith("## 过渡 ")))
    if len(titles) != 5:
        raise ValueError("过渡稿标题数量变化，请检查分场")
    scenes = []
    for line in source.splitlines():
        if re.match(r"^(## 过渡 [123]→|### 过渡 [AB]（)", line):
            scenes.append({"title": titles[len(scenes)], "lines": []})
        if line.startswith("> **[音效]**") and "金冠" in line:
            scenes[-1]["lines"].append(["海王", line.split("：“",1)[1].rstrip("”")])
        if not line.startswith("**"):
            continue
        match = re.fullmatch(r"\*\*(.+?)\*\*(?:（.*）)?：(.+)", line.strip())
        if not match:
            raise ValueError("无法解析 " + line)
        role, text = match.groups()
        scenes[-1]["lines"].append([ROLES.get(role,role),text.replace("**","")])
    if [len(s["lines"]) for s in scenes] != [6,5,4,3,4]:
        raise ValueError("对白顺序变化，请同步核对条件分场")
    return scenes

def render():
    rows = json.dumps(parse(SOURCE.read_text(encoding="utf-8")), ensure_ascii=False,indent=1)
    return ("/* 由 tools/compile_interludes.py 从剧情/扩展/章节过渡小剧场.md 提取。 */\n"
            "(function(root){\n'use strict';\nconst rows="+rows+
            ";\nif(typeof module!=='undefined')module.exports=rows;else root.TideInterludeText=rows\n})(globalThis);\n")

if __name__ == "__main__":
    text = render()
    if "--check" in sys.argv:
        if not DEST.is_file() or DEST.read_text(encoding="utf-8") != text:
            raise ValueError("章间对白与扩展稿不同步")
    else:
        DEST.write_text(text, encoding="utf-8")
    print("章间小剧场 5 场，原稿 22 句")
