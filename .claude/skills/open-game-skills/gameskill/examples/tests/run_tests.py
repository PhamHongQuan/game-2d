"""open-game-skills checks on our own inputs (no AI model, no paid API).

1. the pack as shipped: root SKILL.md, all 194 nested SKILL.md parse as strict
   YAML with a description of at most 1024 characters, catalog.json lists every
   skill with a real path, every relative link resolves, dispatcher and
   CONTRACT.md are present;
2. the author's own bundled script tests (skin-weights, spine-skeletal) pass;
3. skin-weights on our Kelp Ribbon: mesh, harmonic weights, lint PASS, a
   2-second sway through pose_trace, the spine-skeletal audit accepts it, the
   rigid nearest-bone control is rejected, renders, same bytes twice;
4. asset-pack-intake on our Pond Hop pack: static pass with a Godot plan and
   engine import left not-run; a changed PNG and an atlas rectangle outside
   its PNG both fail.
Needs Python 3.10+ with numpy, Pillow and PyYAML."""
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
EX = HERE.parent
SKILL = HERE.parents[2] / "upstream"
SW = SKILL / "2d/skin-weights/scripts"
AUDIT = SKILL / "2d/spine-skeletal/scripts/audit_skin.py"
PACK_CHECK = SKILL / "assets/asset-pack-intake/scripts/validate_pack.py"
OUT = EX / "out"
passed = failed = 0
sys.path.insert(0, str(HERE))
import make_inputs  # noqa: E402


def check(name, ok, detail=""):
    global passed, failed
    passed += bool(ok)
    failed += not ok
    detail = " ".join(str(detail).split())[:200]
    print(("PASS " if ok else "FAIL ") + name + (f": {detail}" if detail else ""), flush=True)


def run(*args, cwd=None):
    return subprocess.run([sys.executable, *map(str, args)], cwd=cwd, capture_output=True, text=True, timeout=600)


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


# 1. the pack as shipped -----------------------------------------------------
def frontmatter(p):
    m = re.match(r"---\n(.*?)\n---\n", p.read_text(encoding="utf-8"), re.S)
    return yaml.safe_load(m.group(1)) if m else None


root = frontmatter(SKILL / "SKILL.md")
check("root SKILL.md is open-game-skills with a 'Use when' description",
      root and root.get("name") == "open-game-skills" and root["description"].startswith("Use when")
      and len(root["description"]) <= 1024)
skills = sorted(p for p in SKILL.rglob("SKILL.md") if "gameskill" not in p.parts and p != SKILL / "SKILL.md")
bad = []
for p in skills:
    try:
        d = frontmatter(p)
        if not d or not d.get("name") or not d.get("description") or len(d["description"]) > 1024:
            bad.append(str(p.relative_to(SKILL)))
    except yaml.YAMLError:
        bad.append(str(p.relative_to(SKILL)))
check("every nested SKILL.md is strict YAML with name and a description of at most 1024 chars",
      len(skills) >= 190 and not bad, f"{len(skills)} skills, bad: {bad[:3]}")
catalog = json.loads((SKILL / "catalog.json").read_text())
paths = {e["path"] for e in catalog}
check("catalog.json lists every nested skill and every path exists",
      all((SKILL / p).is_file() for p in paths)
      and {str(p.relative_to(SKILL)) for p in skills} <= paths | {"dispatcher/SKILL.md", "router/SKILL.md"},
      f"{len(catalog)} catalog entries")
broken, links = [], 0
for md in SKILL.rglob("*.md"):
    if "gameskill" in md.parts:
        continue
    for target in re.findall(r"\]\(([^)#\s]+)(?:#[^)]*)?\)", md.read_text(encoding="utf-8")):
        if re.match(r"[a-z]+:", target):
            continue
        links += 1
        if not (md.parent / target).exists():
            broken.append(f"{md.relative_to(SKILL)} -> {target}")
check("every relative link in the pack resolves", links > 100 and not broken, f"{links} links, broken {broken[:3]}")
check("dispatcher/SKILL.md and CONTRACT.md ship with the pack",
      (SKILL / "dispatcher/SKILL.md").is_file() and (SKILL / "CONTRACT.md").is_file())

# 2. the author's bundled script tests ----------------------------------------
for t in sorted(SKILL.glob("2d/*/scripts/test_*.py")):
    r = run(t, cwd=t.parent)
    tail = (r.stderr.strip().splitlines() or [""])[-1]
    check(f"bundled test {t.parent.parent.name}/{t.name}", r.returncode == 0 and tail.startswith("OK"), tail)
for cache in SKILL.rglob("__pycache__"):
    shutil.rmtree(cache, ignore_errors=True)

# 3. skin-weights on our Kelp Ribbon ------------------------------------------
shutil.rmtree(OUT, ignore_errors=True)
K = OUT / "kelp"
make_inputs.kelp(K)
r = run(SW / "build_mesh.py", "rig.json", "--out", "mesh.json", cwd=K)
mesh = json.loads(r.stdout) if r.returncode == 0 else {}
check("build_mesh covers the frond", r.returncode == 0 and mesh.get("status") == "BUILT"
      and mesh["parts"]["frond"]["vertices"] > 100, r.stderr[-200:])
r = run(SW / "solve_weights.py", "rig.json", "mesh.json", "--out", "weights.json", cwd=K)
w = json.loads((K / "weights.json").read_text()) if r.returncode == 0 else {"parts": {}}
rows = w["parts"].get("frond", {}).get("weights", [])
check("harmonic weights solve with partition of unity",
      r.returncode == 0 and rows and all(abs(sum(i["weight"] for i in row) - 1) < 1e-9 for row in rows),
      f"{len(rows)} vertices")
bones_used = {i["bone"] for row in rows for i in row}
check("all three bones (stem, mid, tip) carry weight", bones_used == {"stem", "mid", "tip"}, str(sorted(bones_used)))
r = run(SW / "lint_weights.py", "rig.json", "mesh.json", "weights.json", "--out", "lint.json", cwd=K)
check("lint_weights PASS (exit 0)", r.returncode == 0, r.stdout[-200:])
r = run(SW / "pose_trace.py", "rig.json", "mesh.json", "weights.json", "motion.json",
        "--out", "trace.json", "--report", "pose.json", cwd=K)
trace = json.loads((K / "trace.json").read_text()) if r.returncode == 0 else {}
check("pose_trace runs the 2 s sway (25 frames at 12 fps)", r.returncode == 0 and len(trace.get("frames", [])) >= 24,
      f"frames={len(trace.get('frames', []))}")
r = run(AUDIT, "trace.json", "--out", "audit.json", cwd=K)
check("spine-skeletal audit accepts the weighted sway (exit 0)", r.returncode == 0, r.stdout[-300:])
first = sha(K / "weights.json")
run(SW / "solve_weights.py", "rig.json", "mesh.json", "--out", "weights2.json", cwd=K)
check("solving twice gives the same weights bytes", (K / "weights2.json").is_file() and sha(K / "weights2.json") == first)
N = OUT / "kelp-nearest"
shutil.copytree(K, N)
run(SW / "solve_weights.py", "rig.json", "mesh.json", "--out", "weights.json", "--method", "nearest", cwd=N)
run(SW / "pose_trace.py", "rig.json", "mesh.json", "weights.json", "motion.json", "--out", "trace.json", cwd=N)
r = run(AUDIT, "trace.json", "--out", "audit.json", cwd=N)
check("rigid nearest-bone control is rejected by the audit (exit 1)", r.returncode == 1, f"exit {r.returncode}")
r = run(SW / "render_skin.py", "trace.json", "--sheet", "sheet.png", "--gif", "loop.gif", "--scale", "4", "--bones", cwd=K)
check("render_skin writes a contact sheet and GIF", r.returncode == 0 and (K / "sheet.png").stat().st_size > 1000
      and (K / "loop.gif").stat().st_size > 1000, r.stdout[-200:])

# 4. asset-pack-intake on our Pond Hop pack -----------------------------------
P = OUT / "pond-hop"
make_inputs.pond_hop(P)


def validate(root, *extra):
    r = run(PACK_CHECK, "--root", root, *extra)
    try:
        return r.returncode, json.loads(r.stdout)
    except ValueError:
        return r.returncode, {"failed": [r.stderr[-200:]]}


code, rep = validate(P, "--plan", "--engine", "godot", "--style", "pond")
status = {c["check"]: c["status"] for c in rep.get("checks", [])}
check("Pond Hop passes static intake (pass-static-only)", code == 0 and rep.get("verdict") == "pass-static-only",
      str(rep.get("failed")))
check("engine import and playtest stay not-run", status.get("engine_import") == "not-run"
      and status.get("human_playtest") == "not-run")
check("plan targets Godot with at most 3 skills per phase", rep.get("plan")
      and all(p["engine"] == "godot" and len(p["skills"]) <= 3 for p in rep["plan"]), f"{len(rep.get('plan', []))} phases")
check("display profile 480x270 at integer scale 4", rep.get("display", {}).get("virtual_resolution") == "480x270"
      and rep["display"].get("integer_scale") == 4)
check("same bytes give the same report", validate(P)[1] == validate(P)[1])
T = OUT / "pond-hop-tampered"
shutil.copytree(P, T)
(T / "art/pond/tiles/pond.png").write_bytes((T / "art/pond/tiles/pond.png").read_bytes() + b"x")
code, rep = validate(T)
check("a changed PNG fails files.integrity (exit 1)", code == 1 and "files.integrity" in rep.get("failed", []),
      str(rep.get("failed")))
A = OUT / "pond-hop-atlas"
shutil.copytree(P, A)
atlas = A / "art/pond/characters/pip/pip.atlas.json"
data = json.loads(atlas.read_text())
data["frames"]["pip_idle_1"]["frame"]["x"] = 24
atlas.write_text(json.dumps(data, indent=2) + "\n")
make_inputs.seal(A)
code, rep = validate(A)
check("an atlas rectangle outside its PNG fails", code == 1 and any("atlas" in f for f in rep.get("failed", [])),
      str(rep.get("failed")))

print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
