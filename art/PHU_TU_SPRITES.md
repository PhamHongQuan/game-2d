# Prompt Gemini: Hình Phù Tú còn thiếu

Style chung thêm cuối mọi prompt:
> pixel art, 32×32 sprite, top-down 3/4 view, chibi proportions, 1px dark outline (#1a1423), limited palette, flat shading with 3 tones, light from top-left, transparent background, no text, no watermark

Nhân vật Phù Tú: young Chinese xianxia talisman cultivator, golden-yellow robe (#f2cc62), red trim (#d8483a), wide sleeves, black hair in topknot, holding paper talismans.

---

## 1. proj_phu.png — Lá phù bay (projectile chính)
**Kích thước:** 32×64 (dọc, giống proj_sword)

> A single flying paper talisman projectile, top-down 3/4 view. Rectangular yellow parchment (#f2cc62) with red mystic rune/seal written on it (#d8483a). The talisman is slightly angled as if thrown, with a faint golden glow trail behind it. Pixel art, 32×64, transparent background, 1px dark outline (#1a1423), flat shading 3 tones, no text, no watermark.

---

## 2. proj_bigphu.png — Đại phù (dùng trong tuyệt kỹ)
**Kích thước:** 64×128 (gấp đôi proj_phu)

> A large ornate flying talisman, top-down 3/4 view. Golden parchment with intricate red mystic circles and five-element symbols (金木水火土). Glowing golden aura around edges. Much larger and more detailed than a normal talisman. Pixel art, 64×128, transparent background, 1px dark outline (#1a1423), flat shading 3 tones, no text, no watermark.

---

## 3. skill_hoa_phu.png — Dải hoạt ảnh nổ Hoả Phù (4 frame)
**Kích thước:** 256×64 (4 frame ngang, mỗi frame 64×64)

> Sprite strip of 4 frames showing a fire talisman explosion sequence, top-down view. Frame 1: yellow talisman glowing red. Frame 2: talisman bursts into orange-red flames (#ff8a4a). Frame 3: expanding fire ring with embers. Frame 4: fading flame wisps. Each frame 64×64 pixels, arranged horizontally in one row. Pixel art, transparent background, 1px dark outline, flat shading 3 tones, no text.

---

## 4. skill_bang_phu.png — Dải hoạt ảnh Hàn Băng vỡ (4 frame)
**Kích thước:** 256×64 (4 frame ngang, mỗi frame 64×64)

> Sprite strip of 4 frames showing an ice talisman shatter sequence, top-down view. Frame 1: pale blue ice crystal forming (#8fd3ff). Frame 2: ice expands with frost spikes. Frame 3: ice shatters outward with sharp fragments. Frame 4: fading frost mist. Each frame 64×64 pixels, arranged horizontally. Pixel art, transparent background, 1px outline, flat shading 3 tones, no text.

---

## 5. skill_tho_phu.png — Dải hoạt ảnh Thổ Phù Trấn (4 frame)
**Kích thước:** 256×64 (4 frame ngang, mỗi frame 64×64)

> Sprite strip of 4 frames showing earth talisman trap activation, top-down view. Frame 1: glowing talisman seal on the ground (#d8a05a). Frame 2: ground cracks around the seal. Frame 3: rock pillars erupt upward from earth. Frame 4: rocks crumble and dust settles. Each frame 64×64 pixels, arranged horizontally. Pixel art, transparent background, 1px outline, flat shading 3 tones, no text.

---

## 6. skill_doc_phu.png — Dải hoạt ảnh Độc Phù (4 frame)
**Kích thước:** 256×64 (4 frame ngang, mỗi frame 64×64)

> Sprite strip of 4 frames showing poison talisman spreading, top-down view. Frame 1: green talisman glowing (#6fe39a). Frame 2: dark green toxic mist expands. Frame 3: poison bubbles and tendrils spread outward. Frame 4: fading toxic cloud. Each frame 64×64 pixels, arranged horizontally. Pixel art, transparent background, 1px outline, flat shading 3 tones, no text.

---

## 7. skill_thai_hu.png — Dải hoạt ảnh Thái Hư vortex (4 frame)
**Kích thước:** 256×64 (4 frame ngang, mỗi frame 64×64)

> Sprite strip of 4 frames showing a void/purple vortex talisman, top-down view. Frame 1: purple talisman seal spinning (#c8a0f0). Frame 2: swirling purple vortex opens. Frame 3: vortex at full size with pulling spiral lines. Frame 4: vortex collapses inward with flash. Each frame 64×64 pixels, arranged horizontally. Pixel art, transparent background, 1px outline, flat shading 3 tones, no text.

---

## 8. skill_bao_phu.png — Dải hoạt ảnh Bạo Phù nổ (4 frame)
**Kích thước:** 256×64 (4 frame ngang, mỗi frame 64×64)

> Sprite strip of 4 frames showing explosive talisman detonation, top-down view. Frame 1: red talisman glowing (#ff6a5a) with countdown runes. Frame 2: bright red flash expanding. Frame 3: massive explosion with debris flying outward. Frame 4: shockwave ring fading. Each frame 64×64 pixels, arranged horizontally. Pixel art, transparent background, 1px outline, flat shading 3 tones, no text.

---

## 9. skill_phu_seal.png — Phù Ấn (mark gắn trên quái)
**Kích thước:** 32×32

> A single small talisman seal/mark that appears on enemies, top-down view. A circular golden seal with a Chinese character "符" (talisman) written in red inside. Faint golden glow. Pixel art, 32×32, transparent background, 1px dark outline, flat shading, no text label, no watermark.

---

## Quy trình
1. Gen từng hình bằng Gemini (hoặc AI khác)
2. Đặt vào đúng thư mục:
   - `art/single/proj_phu.png`
   - `art/single/proj_bigphu.png`
   - `art/single/skill_phu_seal.png`
   - `art/strips/skill_hoa_phu.png`
   - `art/strips/skill_bang_phu.png`
   - `art/strips/skill_tho_phu.png`
   - `art/strips/skill_doc_phu.png`
   - `art/strips/skill_thai_hu.png`
   - `art/strips/skill_bao_phu.png`
3. Chạy `python3 -I tools/build_art.py`
4. Cập nhật code trong Skills.ts để dùng sprite thay vì Graphics primitives
