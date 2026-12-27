"""检查并重建试玩字库。加字后用 --rebuild 重新裁切，参数和来源见 docs/engine.md。"""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "game/template/assets"
TITLE = "咫尺天涯"


def game_text():
    files = [
        "game/config.txt", "game/scene/*.txt", "game/template/*.js", "game/template/*.mjs",
        "game/template/screens/*/watch/*.js",
        "game/template/screens/textbox/black/index.js",
        "game/template/screens/bottomControlPanel/default/index.js",
        "game/reading.css", "game/userStyleSheet.css", "scripts/entry.mjs",
    ]
    return "".join(path.read_text(encoding="utf-8") for pattern in files for path in sorted(ROOT.glob(pattern)))


def existing_chars(font_path: Path):
    if not font_path.exists():
        return ""
    with TTFont(font_path) as font:
        return "".join(chr(cp) for cp in font.getBestCmap().keys())


def check(folder, text):
    for name in ["story", "round", "title"]:
        required = TITLE if name == "title" else text
        with TTFont(folder / (name + ".woff2")) as font:
            cmap = font.getBestCmap()
            missing = sorted({c for c in required if "\u3400" <= c <= "\u9fff" and ord(c) not in cmap})
            if missing:
                raise SystemExit(f"{name} 缺字（共 {len(missing)} 字）：{''.join(missing[:60])}")
            print(f"{name}.woff2　收录 {len(cmap)} 个字符，所需汉字齐全")


def rebuild(args, text):
    rounded = next((ROOT / "engine/assets").glob("ResourceHanRoundedCN-Regular-*.ttf"), None)
    if not rounded:
        raise SystemExit("未找到资源圆体，请先准备 WebGAL 4.7.1 引擎。")
    # 合并既有子集已收录的引擎界面字，确保 WebGAL 内置中文界面一字不缺
    merged = text + existing_chars(ASSETS / "story.woff2") + existing_chars(ASSETS / "round.woff2")
    if args.translations and args.translations.exists():
        merged += args.translations.read_text(encoding="utf-8")
    serif = args.serif
    if not serif.exists():
        fallback = ROOT / ".downloads/fonts/NotoSerifCJKsc-Regular.otf"
        if fallback.exists():
            serif = fallback
        else:
            raise SystemExit(f"未找到宋体原件：{serif}")

    with TemporaryDirectory(dir=ASSETS) as temp:
        folder = Path(temp)
        characters = folder / "chars.txt"
        characters.write_text("".join(sorted(set(merged))), encoding="utf-8")
        targets = [("story", serif), ("round", rounded)]
        if args.title and args.title.exists():
            targets.append(("title", args.title))
        for name, original in targets:
            options = [str(original), "--flavor=woff2", "--output-file=" + str(folder / (name + ".woff2"))]
            if name == "title":
                options.extend(["--text=" + TITLE])
            else:
                options.extend(["--text-file=" + str(characters),
                                "--unicodes=U+0020-007E,U+3000-303F,U+2000-206F,U+FF01-FF60"])
            if name == "story" and original.suffix.lower() == ".ttc":
                options.append("--font-number=2")
            subset.main(options)
        if not (folder / "title.woff2").exists() and (ASSETS / "title.woff2").exists():
            (folder / "title.woff2").write_bytes((ASSETS / "title.woff2").read_bytes())
        check(folder, text)
        for path in folder.glob("*.woff2"):
            path.replace(ASSETS / path.name)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--rebuild", action="store_true")
    parser.add_argument("--serif", type=Path, default=ROOT / ".downloads/fonts/NotoSerifCJKsc-Regular.otf")
    parser.add_argument("--title", type=Path, default=ROOT / ".downloads/fonts/MaShanZheng-Regular.ttf")
    parser.add_argument("--translations", type=Path, default=ROOT / ".downloads/src/packages/webgal/src/translations/zh-cn.ts")
    args = parser.parse_args()
    if args.rebuild:
        rebuild(args, game_text())
    else:
        check(ASSETS, game_text())
