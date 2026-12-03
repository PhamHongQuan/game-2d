"""Page image: our Kelp Ribbon sway as rendered by skin-weights (art and the
weights view), from the files run_tests.py wrote in out/kelp."""
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
K = HERE.parent / "out" / "kelp"
SW = HERE.parents[2] / "upstream" / "2d/skin-weights/scripts"
dest = Path(sys.argv[1] if len(sys.argv) > 1 else "screenshot.png").resolve()
if not (K / "trace.json").is_file():
    subprocess.run([sys.executable, str(HERE / "run_tests.py")], check=True)
for name, extra in (("art.png", ["--bones"]), ("weights.png", ["--weights"])):
    subprocess.run([sys.executable, str(SW / "render_skin.py"), "trace.json", "--sheet", name, "--scale", "4",
                    "--sheet-frames", "4", *extra], cwd=K, check=True, capture_output=True)
a, b = Image.open(K / "art.png").convert("RGB"), Image.open(K / "weights.png").convert("RGB")
w = max(a.width, b.width)
page = Image.new("RGB", (w, a.height + b.height + 36), (238, 232, 220))
d = ImageDraw.Draw(page)
d.text((8, 6), "open-game-skills / skin-weights: our Kelp Ribbon, 3 bones, harmonic weights, 2 s sway", fill=(40, 40, 40))
page.paste(a, (0, 24))
page.paste(b, (0, 24 + a.height + 12))
page.save(dest, optimize=True)
print(dest)
