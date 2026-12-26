"""检查试玩字库。加字后用 --rebuild 重新裁切，参数和来源见 docs/engine.md。"""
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
        "game/template/screens/choose/watch/*.js", "game/template/screens/title/watch/*.js",
        "game/template/screens/bottomControlPanel/default/index.js",
        "game/reading.css", "game/userStyleSheet.css", "scripts/entry.mjs",
    ]
    return "".join(path.read_text(encoding="utf-8") for pattern in files for path in sorted(ROOT.glob(pattern)))


def check(folder, text):
    for name in ["story", "round", "title"]:
        required = TITLE if name == "title" else text
        with TTFont(folder / (name + ".woff2")) as font:
            cmap = font.getBestCmap()
            missing = sorted({c for c in required if "\u3400" <= c <= "\u9fff" and ord(c) not in cmap})
            if missing:
                raise SystemExit(f"{name} 缺字：{''.join(missing)}")
            print(f"{name}.woff2　收录 {len(cmap)} 个字符，所需汉字齐全")


def rebuild(args, text):
    rounded = next((ROOT / "engine/assets").glob("ResourceHanRoundedCN-Regular-*.ttf"), None)
    if not rounded:
        raise SystemExit("未找到资源圆体，请先准备 WebGAL 4.7.1 引擎。")
    text += args.translations.read_text(encoding="utf-8")
    with TemporaryDirectory(dir=ASSETS) as temp:
        folder = Path(temp)
        characters = folder / "chars.txt"
        characters.write_text("".join(sorted(set(text))), encoding="utf-8")
        for name, original in [("story", args.serif), ("round", rounded), ("title", args.title)]:
            options = [str(original), "--flavor=woff2", "--output-file=" + str(folder / (name + ".woff2"))]
            if name == "title":
                options.extend(["--text=" + TITLE])
            else:
                options.extend(["--text-file=" + str(characters),
                                "--unicodes=U+0020-007E,U+3000-303F,U+2000-206F,U+FF01-FF60"])
            if name == "story" and original.suffix.lower() == ".ttc":
                options.append("--font-number=2")  # Noto Serif CJK 的 SC 字面
            subset.main(options)
        check(folder, text)
        for path in folder.glob("*.woff2"):
            path.replace(ASSETS / path.name)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--rebuild", action="store_true")
    parser.add_argument("--serif", type=Path, default=Path("/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc"))
    parser.add_argument("--title", type=Path, default=ROOT / ".downloads/fonts/MaShanZheng-Regular.ttf")
    parser.add_argument("--translations", type=Path, default=ROOT / ".downloads/src/packages/webgal/src/translations/zh-cn.ts")
    args = parser.parse_args()
    if args.rebuild:
        rebuild(args, game_text())
    else:
        check(ASSETS, game_text())
