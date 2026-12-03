"""Our own test inputs for open-game-skills (no existing IP, no AI model).

- Kelp Ribbon: a 48x8-unit kelp frond in three segments (stem, mid, tip), drawn
  with Pillow at 4 px per unit, plus its ogs.skin-rig/1 and a sway motion.
- Pond Hop: a tiny platformer asset pack (one frog actor "Pip", one 4-tile
  tileset, one 6x3 level, feel numbers with provenance) sealed by pack.json.
"""
import hashlib
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def kelp(root: Path):
    root.mkdir(parents=True, exist_ok=True)
    w, h = 4 * 48 + 8, 4 * 8 + 8
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # frond tapers slightly towards the tip; dark outline, lighter midrib
    d.polygon([(4, 4), (w - 10, 8), (w - 4, h // 2), (w - 10, h - 8), (4, h - 4)],
              fill=(58, 140, 92, 255), outline=(20, 52, 36, 255))
    d.line([(6, h // 2), (w - 8, h // 2)], fill=(150, 210, 120, 255), width=2)
    for x in range(14, w - 14, 14):
        d.line([(x, 8), (x + 6, h // 2)], fill=(34, 96, 64, 255), width=2)
        d.line([(x, h - 8), (x + 6, h // 2)], fill=(34, 96, 64, 255), width=2)
    img.save(root / "kelp.png")
    rig = {"schema": "ogs.skin-rig/1", "bones": [
        {"name": "root"},
        {"name": "stem", "parent": "root", "x": 0, "y": 0, "rotation": 0, "length": 16},
        {"name": "mid", "parent": "stem", "x": 16, "y": 0, "rotation": 0, "length": 16},
        {"name": "tip", "parent": "mid", "x": 16, "y": 0, "rotation": 0, "length": 16}],
        "parts": [{"name": "frond", "image": "kelp.png", "origin": [4, 20], "at": [0, 0], "density": 4,
                   "bones": ["stem", "mid", "tip"],
                   "mesh": {"spacing": 4, "alphaThreshold": 32, "margin": 2},
                   "weights": {"handleRadius": 4.0, "coreInset": 0.3, "maxInfluences": 2, "pruneBelow": 0.01}}]}
    write_json(root / "rig.json", rig)
    sway = lambda a: [{"t": 0, "v": 0, "curve": "smooth"}, {"t": 0.5, "v": a, "curve": "smooth"},
                      {"t": 1.0, "v": 0, "curve": "smooth"}, {"t": 1.5, "v": -a, "curve": "smooth"}, {"t": 2.0, "v": 0}]
    write_json(root / "motion.json", {"schema": "ogs.skin-motion/1", "sampleRate": 12, "duration": 2, "loop": True,
                                       "tracks": [{"bone": "stem", "property": "rotate", "keys": sway(10)},
                                                  {"bone": "mid", "property": "rotate", "keys": sway(16)},
                                                  {"bone": "tip", "property": "rotate", "keys": sway(22)}]})
    return root / "rig.json"


def pond_hop(root: Path):
    root.mkdir(parents=True, exist_ok=True)
    # Pip the frog: 2 idle frames of 16x16 side by side
    sheet = Image.new("RGBA", (32, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(sheet)
    for i, squash in enumerate((0, 2)):
        ox = 16 * i
        d.ellipse([ox + 2, 5 + squash, ox + 13, 15], fill=(96, 176, 72, 255), outline=(30, 70, 30, 255))
        d.ellipse([ox + 3, 2 + squash, ox + 7, 7 + squash], fill=(240, 240, 220, 255), outline=(30, 70, 30, 255))
        d.ellipse([ox + 8, 2 + squash, ox + 12, 7 + squash], fill=(240, 240, 220, 255), outline=(30, 70, 30, 255))
        d.point([(ox + 5, 4 + squash), (ox + 10, 4 + squash)], fill=(20, 20, 20, 255))
    (root / "art/pond/characters/pip").mkdir(parents=True, exist_ok=True)
    sheet.save(root / "art/pond/characters/pip/pip.png")
    frames = {f"pip_idle_{i}": {"frame": {"x": 16 * i, "y": 0, "w": 16, "h": 16}, "source_size": {"w": 16, "h": 16},
                                 "trim_offset": {"x": 0, "y": 0}, "pivot_px": {"x": 8, "y": 16}, "ticks": 20,
                                 "duration_ms": 333.33} for i in range(2)}
    write_json(root / "art/pond/characters/pip/pip.atlas.json", {
        "schema": "pond.atlas/1", "image": "pip.png", "size": {"w": 32, "h": 16}, "frames": frames,
        "animations": [{"name": "idle", "frames": list(frames), "loop": True, "ticks": [20, 20]}], "logical_tick_hz": 60})
    tiles = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(tiles)
    d.rectangle([0, 0, 15, 15], fill=(110, 84, 52, 255))      # mud
    d.rectangle([16, 0, 31, 15], fill=(64, 140, 196, 255))    # water
    d.rectangle([0, 16, 15, 31], fill=(70, 150, 70, 255))     # lily pad
    d.rectangle([16, 16, 31, 31], fill=(150, 150, 140, 255))  # stone
    (root / "art/pond/tiles").mkdir(parents=True, exist_ok=True)
    tiles.save(root / "art/pond/tiles/pond.png")
    write_json(root / "art/pond/tiles/pond.tsj", {"type": "tileset", "name": "pond", "tilecount": 4, "columns": 2,
                                                  "tilewidth": 16, "tileheight": 16, "image": "pond.png",
                                                  "tiles": [{"id": 0, "type": "solid"}, {"id": 3, "type": "solid"}]})
    write_json(root / "levels/pond/hop1.tmj", {
        "type": "map", "width": 6, "height": 3, "tilewidth": 16, "tileheight": 16,
        "tilesets": [{"firstgid": 1, "source": "../../art/pond/tiles/pond.tsj"}],
        "layers": [{"type": "tilelayer", "name": "terrain", "width": 6, "height": 3,
                    "data": [0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 3, 0, 1, 2, 2, 4, 2, 1]},
                   {"type": "tilelayer", "name": "collision", "width": 6, "height": 3, "data": [0] * 18}]})
    write_json(root / "styles.json", {"schema": "pond.styles/1", "default_style": "pond", "asset_keys": 1,
                                      "styles": {"pond": {"kind": "2d"}},
                                      "assets": {"actor/pip/small": {"animations": ["idle"], "styles": {"pond": {
                                          "type": "atlas", "paths": {"atlas": "art/pond/characters/pip/pip.atlas.json",
                                                                     "png": "art/pond/characters/pip/pip.png"}}}}}})
    write_json(root / "data/feel/pond.feel.json", {"hop": {"value": 2.4, "unit": "px/frame", "source": "original-suggestion"},
                                                   "derived": {"jump_tiles": 2}})
    seal(root)


def seal(root: Path):
    listed = []
    for p in sorted(root.rglob("*")):
        if p.is_file() and p.name != "pack.json":
            data = p.read_bytes()
            listed.append({"path": p.relative_to(root).as_posix(), "bytes": len(data),
                           "sha256": hashlib.sha256(data).hexdigest(), "role": "data"})
    write_json(root / "pack.json", {
        "schema": "pond.asset-pack/1", "name": "pond-hop", "genre": "platformer", "version": "1.0.0",
        "rights": {"originality": "original", "third_party": [], "licence": "owner"},
        "logical": {"tick_hz": 60, "unit": "px16", "coordinate_system": {"origin": "top-left"}, "facing": "right",
                    "actor_pivot": "bottom-center"},
        "targetResolution": "1920x1080", "default_style": "pond",
        "display": {"targetResolution": "1920x1080", "profiles": {"pond": {
            "virtualResolution": "480x270", "integerScale": 4, "targetResolution": "1920x1080", "tile_px": 16}}},
        "styles": [{"id": "pond", "tile_px": 16, "filter": "nearest", "art_root": "art/pond", "level_root": "levels/pond",
                    "virtual_resolution": "480x270", "integer_scale": 4}],
        "characters": [{"id": "pip", "role": "hero", "forms": {"small": {"animations": ["idle"], "atlas": {
            "pond": {"atlas": "art/pond/characters/pip/pip.atlas.json", "png": "art/pond/characters/pip/pip.png"}}}}}],
        "levels": [{"id": "hop1", "tmj": {"pond": "levels/pond/hop1.tmj"}}],
        "assets": {"feel": "data/feel/pond.feel.json", "styles_map": "styles.json"},
        "acceptance_status": {"engine_import": "not-run", "human_playtest": "not-run"}, "files": listed})


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "out")
    kelp(out / "kelp")
    pond_hop(out / "pond-hop")
    print("inputs in", out)
