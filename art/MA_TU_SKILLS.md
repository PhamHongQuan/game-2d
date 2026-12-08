# Ma Tu — Thiết kế kỹ năng và bộ hình chiêu thức

Tài liệu này chốt **hình ảnh riêng cho từng chiêu Ma Tu**, kèm prompt copy-paste để tạo bằng Gemini.
Code đã móc sẵn: bỏ ảnh đúng tên vào `art/`, chạy `python3 -I tools/build_art.py`, không cần sửa chiêu.
Chưa có ảnh nào thì game vẫn chạy bằng hiệu ứng cũ, nên có thể làm từng đợt.

Phạm vi đợt này: **chỉ thay hình, không đổi cơ chế, id chiêu hay cân bằng**.
Lý do: id chiêu nằm trong bản lưu ván đang chơi; đổi hàng loạt sẽ làm bản lưu cũ không nạp được.

---

## 1. Vì sao phải làm lại

Hiện Ma Tu dùng lại gần như toàn bộ hiệu ứng chung của Kiếm Tu và Phù Tu:

| Chiêu | Hình đang dùng | Vấn đề |
|---|---|---|
| Huyết Trảo | `fx_cslash` nhuộm đỏ | Là dấu X của kiếm, không phải móng vuốt |
| Ma Viêm | `proj_dark` không có trong atlas + vòng tròn vẽ bằng code | Cầu lửa gần như vô hình, vùng lửa chỉ là hình tròn mờ |
| Huyết Bạo | `fx_circle` + hạt | Không có cảm giác máu, giống sóng xung kích chung |
| Oán Hồn | hạt tím | Không đọc được là oán hồn |
| Huyết Nổ Ấn | `fx_runeburst` | Giống ấn của Kiếm Tu, không phải ấn máu |
| Huyết Trận | `fx_runes_0` + hạt | Không có hình trận riêng |
| Tà Ảnh | `fx_smoke` + `proj_dark` | Bóng phân thân không có hình |
| Ma Huyết Phún | `fx_cslash` | Phun máu mà dùng dấu chém |
| Ma Hóa | `fx_runeburst` + hạt | Không có hào quang biến thân |
| Hồn Đoạt | `fx_cslash` + tia sét | Không thấy bàn tay giật hồn |
| Tuyệt Kỹ | vòng tròn vẽ bằng code | Không có hình nghi lễ nhập ma |
| Icon 12 chiêu | `skillGlyph` vẽ bằng Graphics | Đọc được nhưng không đồng bộ với icon có sẵn |

Đợt này giải quyết đúng những chỗ đó. Các hiệu ứng ánh sáng mờ, rung màn hình, hạt li ti vẫn để code vẽ vì mượt hơn sprite.

---

## 2. Ngôn ngữ thị giác

Ma Tu dùng **ba vật liệu**, phải phân biệt được ngay cả khi ảnh chỉ rộng 32 pixel:

| Vật liệu | Hình dạng | Màu | Dùng ở |
|---|---|---|---|
| **Huyết** | giọt, vệt cào, vòng nổ, vết nứt | đỏ máu, hồng sáng ở lõi | Huyết Trảo, Huyết Bạo, Huyết Nổ Ấn, Ma Huyết Phún |
| **Ma khí** | khói, xoáy, lửa tím, mảng đặc | tím than, tím sáng | Ma Viêm, Ma Hóa, Tà Ảnh, Tuyệt Kỹ |
| **Hồn** | bóng người mềm, mặt nạ, tay xương | trắng tím, trong mờ | Oán Hồn, Hồn Đoạt |

Quy tắc:

- **Một hình một ý.** Không nhồi cả lửa, máu, chữ triện vào cùng một khung.
- **Viền ngoài 1 pixel `1a1423`** quanh toàn bộ khối chính, giống nhân vật và quái. Nét chính bên trong dày tối thiểu 2 pixel ở bản 32, vì nét mảnh sẽ mất khi game phóng to.
- **Sáng từ trên trái**, mỗi mảng tối đa 3 sắc độ: sáng, gốc, tối.
- **Không dùng vàng kim.** Vàng là màu nhận diện của Kiếm Tu và Phù Tu; Ma Tu dùng đỏ và tím.
- **Không dùng xanh băng.** Xanh băng là màu Kiếm Tu.
- **Không chữ, không số, không khung, không lưới.** Nếu Gemini vẽ chữ hoặc lưới, tạo lại.

### Bảng màu

| Vai trò | Mã màu |
|---|---|
| Viền tối | `1a1423` |
| Áo, khói đen | `2b2238`, `3d3350` |
| Máu tối, máu gốc | `8a2430`, `cc3355` |
| Máu sáng, lõi | `d8483a`, `ff9070`, `ffd0d8` |
| Ma khí tối, gốc, sáng | `4e2e88`, `8a5ad8`, `c8a0f0` |
| Hồn | `d8c8ff`, `f0e8ff` |
| Xương, điểm sáng | `d8dce8` |

Prompt dùng đúng mã màu để script ép palette ít phải sửa.

---

## 3. Bộ chiêu hiện tại

Giữ nguyên cơ chế. Bảng dưới để đối chiếu vai trò khi đặt hình.
Số liệu chính xác và mô tả từng cấp nằm trong `SKILLS` ở `assets/scripts/game/Skills.ts`; tài liệu này
không chép lại toàn bộ số để tránh lệch khi cân bằng.

| Chiêu | Vai trò | Cơ chế chính | Hình mới |
|---|---|---|---|
| **Huyết Trảo** | Đánh thường, hồi máu | Quạt móng vuốt gần, trúng thì hồi sinh lực; cấp 5 chém 2 hướng | `skill_huyet_trao` |
| **Ma Viêm** | Sát thương theo vùng | Cầu lửa tím bay tới mục tiêu, để lại vùng lửa nguyền gây sát thương theo nhịp | `proj_ma_viem`, `skill_ma_viem` |
| **Huyết Bạo** | Nổ quanh thân, hiến máu | Mất 10% sinh lực tối đa, nổ máu quanh người, đẩy lùi | `skill_huyet_bao` |
| **Oán Hồn** | Dọn quái dây chuyền | Quái chết sinh oán hồn bay tới quái khác, gây sát thương trên đường | `skill_oan_hon` |
| **Huyết Nổ Ấn** | Đánh dấu, nổ dây chuyền | Gắn ấn máu lên cụm quái; quái mang ấn chết thì nổ lan | `skill_huyet_no_an` |
| **Huyết Trận** | Vùng khống chế, hồi máu | Đặt trận máu giữ chân quái, gây sát thương theo nhịp, hồi máu khi Ma Tu đứng trong trận | `skill_huyet_tran` |
| **Tà Ảnh** | Sát thương tự động | Phân thân bóng tối xuất hiện quanh người, bắn móng tà khí | `skill_ta_anh`, `proj_ma_shadow` |
| **Ma Huyết Phún** | Nón, nguyền rủa | Phun máu hình nón, nguyền kẻ địch trúng đòn để đánh vào hồi máu | `skill_ma_huyet_phun` |
| **Ma Hóa** | Biến thân tạm | Hào quang ma khí quanh người, sát thương liên tục, hiến máu, nổ khi tan | `skill_ma_hoa` |
| **Hồn Đoạt** | Kết liễu | Giật hồn mục tiêu mạnh nhất, sát thương theo sinh lực tối đa, hạ gục thì hồi máu | `skill_hon_doat` |
| **Nhập Ma → Hóa Ma** | Tuyệt Kỹ | Nghi lễ nhập ma, hóa chân thân ma, tăng sát thương, tốc độ, phạm vi | `skill_ma_ult` |
| **Ma Ý Thông Huyền** | Bị động | +10% sát thương mỗi cấp | `icon_ma_y` |
| **Nộ Ma** | Bị động | +0.5 hồi máu mỗi giây, +3% bạo kích mỗi cấp | `icon_no_ma` |

### 3.1 Nhịp chơi

Ma Tu là nhân vật **đánh đổi sinh lực lấy sát thương**. Ba lớp chiêu phải nhìn ra được ngay:

1. **Hồi máu để giữ nhịp:** Huyết Trảo là nguồn hồi máu chính; Huyết Trận và Nộ Ma là nguồn phụ.
2. **Tạo vùng để kiểm soát:** Ma Viêm và Huyết Trận biến một điểm trên bản đồ thành vùng có lợi cho Ma Tu.
3. **Chốt hạ:** Huyết Bạo, Huyết Nổ Ấn, Hồn Đoạt và Tuyệt Kỹ dồn sát thương khi quái đã tụ lại.

Ba hướng build tự nhiên, không cần thêm hệ thống mới:

- **Huyết tu:** Huyết Trảo + Huyết Bạo + Huyết Trận + Nộ Ma. Chơi an toàn, hồi máu nhiều, hợp người mới.
- **Nguyền tu:** Ma Viêm + Ma Huyết Phún + Huyết Nổ Ấn + Ma Ý. Đánh vào quái bị nguyền để hồi máu, hợp quái đông.
- **Hồn tu:** Oán Hồn + Hồn Đoạt + Tà Ảnh + Huyết Bạo. Dồn sát thương mục tiêu lớn, hợp Yêu Vương.

Ma Đạo tầng 1–5 là phần thưởng cho lối chơi liều: hạ quái khi sinh lực dưới 50% để lên tầng. Vì vậy hình chiêu phải **đọc được cả khi màn hình đầy hiệu ứng**, không được chỉ đẹp khi đứng yên.

---

## 4. Danh sách file cần tạo

Đặt đúng tên, đúng thư mục. Không tự đổi tên sau khi đã đưa vào `art/`.

### 4.1 Dải hoạt ảnh — `art/strips/`

Mỗi file là **một hàng ngang, các khung vuông bằng nhau, không kẻ viền giữa các khung**.

| File | Số khung | Cỡ khung | Dùng ở | Kiểu chạy |
|---|---|---|---|---|
| `skill_huyet_trao.png` | 4 | 48 | Huyết Trảo | một lượt |
| `skill_ma_viem.png` | 4 | 56 | Vùng lửa Ma Viêm | lặp |
| `skill_huyet_bao.png` | 4 | 64 | Huyết Bạo, nổ ấn, nổ tan Ma Hóa | một lượt |
| `skill_oan_hon.png` | 4 | 32 | Oán Hồn, hồn bay về Hồn Đoạt | lặp |
| `skill_huyet_no_an.png` | 4 | 40 | Ấn máu trên quái | lặp |
| `skill_huyet_tran.png` | 4 | 96 | Huyết Trận dưới đất | lặp |
| `skill_ta_anh.png` | 4 | 40 | Bóng phân thân Tà Ảnh | lặp |
| `skill_ma_huyet_phun.png` | 4 | 64 | Nón phun máu | một lượt |
| `skill_ma_hoa.png` | 4 | 56 | Hào quang Ma Hóa dưới chân | lặp |
| `skill_hon_doat.png` | 4 | 56 | Bàn tay giật hồn | một lượt |
| `skill_ma_ult.png` | 6 | 96 | Nghi lễ Tuyệt Kỹ dưới chân | lặp |

### 4.2 Hình đơn — `art/single/`

| File | Cỡ khung | Dùng ở |
|---|---|---|
| `proj_ma_viem.png` | 32 | Cầu lửa Ma Viêm |
| `proj_ma_shadow.png` | 32 | Móng tà khí Tà Ảnh |

### 4.3 Icon — `art/single/`

| File | Chiêu |
|---|---|
| `icon_huyet_trao.png` | Huyết Trảo |
| `icon_ma_viem.png` | Ma Viêm |
| `icon_huyet_bao.png` | Huyết Bạo |
| `icon_oan_hon.png` | Oán Hồn |
| `icon_huyet_no_an.png` | Huyết Nổ Ấn |
| `icon_huyet_tran.png` | Huyết Trận |
| `icon_ta_anh.png` | Tà Ảnh |
| `icon_ma_huyet_phun.png` | Ma Huyết Phún |
| `icon_ma_hoa.png` | Ma Hóa |
| `icon_hon_doat.png` | Hồn Đoạt |
| `icon_ma_y.png` | Ma Ý Thông Huyền |
| `icon_no_ma.png` | Nộ Ma |

---

## 5. Prompt dùng chung

Nếu Gemini cho đính kèm ảnh, đính kèm `art/src/ref_ma_tu.png` để giữ đúng tông màu, nhưng
dặn rõ **chỉ lấy bảng màu, không vẽ lại nhân vật**. Hình chiêu không có nhân vật.

Dán **dòng style chung** này vào cuối mọi prompt hình chiêu:

```text
pixel art game VFX sprite, 32x32 logical pixels, top-down 3/4 view, crisp square pixels, 1px dark outline #1a1423, limited palette, flat shading with 3 tones, light from top-left, centered composition, plain pure white background, no text, no watermark, no frame borders, no grid lines, no checkerboard, no gradient, no blur, no anti-aliasing, no 3D render, no realistic render
```

Dải hoạt ảnh thêm dòng này:

```text
horizontal animation strip, exactly 4 equal square frames in one row, no gaps between frames, no borders, each frame centered, consistent scale across frames, seamless loop
```

Dải chạy một lượt thay `seamless loop` bằng:

```text
frames play once from start to finish, last frame fades out
```

Icon dùng dòng riêng này:

```text
square game skill icon, rounded dark maroon frame, centered symbol, strong silhouette, readable at 48x48, pixel art, crisp pixels, 1px dark outline #1a1423, flat shading, limited palette, plain dark maroon background inside the frame, no text, no watermark, no border outside the frame, no gradient, no blur
```

---

## 6. Prompt từng chiêu

### 6.1 Huyết Trảo — `skill_huyet_trao`

**Cảm giác:** ba đường cào máu quét ngang, nhanh, lõi sáng hồng, mép tối đỏ.
**Code dùng:** xoay theo hướng mục tiêu, phủ đúng vùng sát thương, chạy một lượt.

```text
4-frame animation of a three-claw crimson slash arc sweeping from left to right. Three parallel curved claw gashes, blood red #cc3355 and #8a2430, bright pink-white core #ffd0d8, small blood droplets flying off the tips, dark outline #1a1423, transparent gaps between the claw marks, flat shading, centered. Draw it facing right so the game can rotate it.
```

### 6.2 Ma Viêm — `proj_ma_viem` + `skill_ma_viem`

**Cảm giác:** cầu lửa tím có lõi sáng, đuôi khói máu; vùng lửa dưới đất là vòng lửa tím có ấn ở giữa.
**Code dùng:** `proj_ma_viem` bay theo góc bắn; `skill_ma_viem` lặp tại điểm rơi, nằm phẳng trên đất.

**Cầu lửa:**

```text
Single small demonic fire orb for a projectile pointing right, dark violet core #4e2e88, bright magenta flame #8a5ad8 and #c8a0f0, a short crimson smoke trail on the left side behind the orb, tiny embers, dark outline #1a1423, centered, symmetrical enough to rotate, flat shading.
```

**Vùng lửa:**

```text
4-frame looping top-down animation of a circular cursed flame patch. Dark violet fire #4e2e88 and #8a5ad8 licking outward, crimson embers #cc3355, a faint blood rune in the center, transparent middle so the ground shows through, round silhouette, no character, no text.
```

### 6.3 Huyết Bạo — `skill_huyet_bao`

**Cảm giác:** một vụ nổ máu từ trong ra ngoài, vòng xung kích đỏ, giọt máu bắn tung.
**Code dùng:** chạy tại người chơi; cũng dùng lại cho nổ ấn và nổ tan Ma Hóa.

```text
4-frame animation of a blood explosion seen from above. A crimson shockwave ring #cc3355 and #8a2430 expanding outward, bright pink core #ff9070 at the first frame, blood droplets and short spikes flying out, then thinning and fading. Round silhouette, centered, transparent background, no character.
```

### 6.4 Oán Hồn — `skill_oan_hon`

**Cảm giác:** một linh hồn nhỏ, mềm, trôi lượn, có hai mắt sáng; không đáng sợ kiểu xác sống, mà u uất.
**Code dùng:** lặp theo đường bay; cũng dùng làm hồn bay về người chơi trong Hồn Đoạt.

```text
4-frame looping animation of a small vengeful ghost wisp. Pale violet body #c8a0f0 and #d8c8ff, tattered lower edge dissolving into smoke, two glowing pale eyes, faint crimson aura at the bottom, soft rounded silhouette, dark outline #1a1423, centered, transparent background.
```

### 6.5 Huyết Nổ Ấn — `skill_huyet_no_an`

**Cảm giác:** một ấn máu tròn khắc chữ triện, nhấp nháy như tim đập, có móc nhọn.
**Code dùng:** lặp trên đầu quái bị đánh dấu; xoay nhẹ.

```text
4-frame looping animation of a crimson blood seal brand seen from above. Circular seal with jagged rune strokes #8a2430 and #cc3355, five small hooks around the rim, bright pulse #ff9070 running through the lines, dark outline #1a1423, transparent center, no character, no readable text.
```

### 6.6 Huyết Trận — `skill_huyet_tran`

**Cảm giác:** một vòng trận máu lớn dưới đất, hai vòng tròn, năm móc, chữ triện, tâm trong.
**Code dùng:** nằm phẳng dưới đất suốt thời gian trận, xoay chậm.

```text
4-frame looping top-down animation of a large blood formation circle. Two concentric rings #8a2430 and #cc3355, five hooked spikes pointing inward, blood rune strokes between the rings, a pulsing crimson glow, transparent dark center, clean round silhouette, no character, no readable text.
```

### 6.7 Tà Ảnh — `skill_ta_anh` + `proj_ma_shadow`

**Cảm giác:** một bóng người đổ ra từ khói tím đen, mắt đỏ, tan nhanh; đạn là móng vuốt bóng tối.
**Code dùng:** `skill_ta_anh` hiện tại điểm phân thân; `proj_ma_shadow` bay về mục tiêu.

**Bóng phân thân:**

```text
4-frame looping animation of a shadow clone silhouette. Black-violet smoke body #2b2238 and #4e2e88, two small crimson eyes #cc3355, ragged dissolving edges, no weapon, no face detail, centered, transparent background, dark outline #1a1423.
```

**Móng tà khí:**

```text
Single shadow claw projectile pointing right. Black-violet core #2b2238 and #4e2e88, three sharp crimson-edged claw tips #cc3355, short smoke trail on the left, dark outline #1a1423, centered, symmetrical vertically, flat shading.
```

### 6.8 Ma Huyết Phún — `skill_ma_huyet_phun`

**Cảm giác:** một nón máu phun từ người chơi ra, hẹp ở gốc, rộng ở cuối, có sương máu.
**Code dùng:** xoay theo hướng mục tiêu, dời tâm hình nửa tầm; phải vẽ **hướng sang phải**.

```text
4-frame animation of a horizontal blood spray cone pointing right. Narrow at the left edge, wide at the right edge, crimson mist #8a2430 and #cc3355, bright droplets #ff9070, a few dark clots, ragged edges, transparent gaps, centered vertically, dark outline #1a1423. Frame 1 is a thin jet, frame 4 is a wide fading mist.
```

### 6.9 Ma Hóa — `skill_ma_hoa`

**Cảm giác:** ma khí bùng lên từ dưới chân, vòng xoáy tím đen có vết nứt đỏ, giữ được lâu.
**Code dùng:** lặp dưới chân người chơi mỗi 0,5 giây trong lúc biến thân; cũng dùng lúc bắt đầu Hóa Ma.

```text
4-frame looping top-down animation of a demonic qi eruption. Black-violet smoke #2b2238 and #4e2e88 swirling upward, crimson cracks #cc3355 running through the base, a thin blood-red ring at the rim, transparent center, round silhouette, no character, no text.
```

### 6.10 Hồn Đoạt — `skill_hon_doat`

**Cảm giác:** một bàn tay xương/ma khí chụp lấy linh hồn, kéo mạnh; lõi trắng tím, móng đỏ.
**Code dùng:** chạy tại mục tiêu, xoay theo hướng từ người chơi tới mục tiêu.

```text
4-frame animation of a spectral clawed hand grabbing a soul. Pale violet hand #c8a0f0 and #d8c8ff, long crimson nails #8a2430, a small glowing soul orb caught in the palm #f0e8ff, dark smoke around the wrist, dark outline #1a1423, transparent background. Frame 1 reaches in, frame 3 clenches, frame 4 dissolves.
```

### 6.11 Tuyệt Kỹ — `skill_ma_ult`

**Cảm giác:** một nghi lễ ma đạo dưới chân, vòng xoáy lớn, mắt ma ở giữa, chạy suốt màn nhập ma.
**Code dùng:** nằm phẳng dưới đất, lặp 6 khung trong khoảng 1,8 giây.

```text
6-frame looping top-down animation of a demonic blood ritual circle. Large black-violet vortex #2b2238 and #4e2e88, crimson rune ring #cc3355, a slit demonic eye opening at the center with a pale violet glow #c8a0f0, blood mist rising from the rim, transparent center, round silhouette, no character, no readable text.
```

### 6.12 Icon

Prompt chung cho icon:

```text
square game skill icon, rounded dark maroon frame, centered symbol, strong silhouette, readable at 48x48, pixel art, crisp pixels, 1px dark outline #1a1423, flat shading, limited palette, plain dark maroon background inside the frame, no text, no watermark, no border outside the frame, no gradient, no blur
```

Thêm mô tả riêng:

| File | Mô tả riêng |
|---|---|
| `icon_huyet_trao.png` | `three crimson claw gashes crossing diagonally, bright pink core, dark maroon background` |
| `icon_ma_viem.png` | `violet demonic flame with a crimson ember at the center, dark purple background` |
| `icon_huyet_bao.png` | `crimson blood explosion ring with droplets, dark red background` |
| `icon_oan_hon.png` | `small pale violet ghost with two glowing eyes, dark violet background` |
| `icon_huyet_no_an.png` | `circular crimson blood seal with jagged rune strokes, dark red background` |
| `icon_huyet_tran.png` | `top-down blood formation ring with five hooks, dark maroon background` |
| `icon_ta_anh.png` | `black-violet shadow silhouette with two red eyes, dark purple background` |
| `icon_ma_huyet_phun.png` | `horizontal crimson blood spray cone, dark red background` |
| `icon_ma_hoa.png` | `violet-black demonic qi swirl with crimson cracks, dark purple background` |
| `icon_hon_doat.png` | `spectral clawed hand holding a pale soul orb, dark violet background` |
| `icon_ma_y.png` | `glowing crimson demon eye with a vertical slit pupil, dark maroon background` |
| `icon_no_ma.png` | `two curved demon horns with crimson glow, dark red background` |

---

## 7. Thứ tự làm

Không cần đủ bộ mới chạy. Làm theo đợt, đợt nào vào game đợt đó.

**Đợt A — cảm giác chiến đấu cơ bản**

1. `skill_huyet_trao.png`
2. `skill_huyet_bao.png`
3. `proj_ma_viem.png`
4. `skill_ma_viem.png`
5. `skill_oan_hon.png`
6. `skill_hon_doat.png`

**Đợt B — vùng và dấu**

1. `skill_huyet_tran.png`
2. `skill_huyet_no_an.png`
3. `skill_ma_huyet_phun.png`

**Đợt C — bóng và biến thân**

1. `skill_ta_anh.png`
2. `proj_ma_shadow.png`
3. `skill_ma_hoa.png`
4. `skill_ma_ult.png`

**Đợt D — icon**

Làm sau cùng. Chưa có icon thì `skillGlyph` vẽ bằng Graphics như hiện tại, không lỗi.

---

## 8. Code đã móc sẵn

Không cần sửa thêm khi ảnh vào. Bảng dưới là để đối chiếu nếu cần sửa.

| Chiêu | Code | Hành vi |
|---|---|---|
| Huyết Trảo | `HuyetTrao` | Vẽ `skill_huyet_trao_*` xoay theo hướng chém; thiếu thì `fx_cslash` nhuộm đỏ |
| Ma Viêm | `MaViem` | Bắn đạn kind `ma_viem`; vẽ `skill_ma_viem_*` phẳng dưới đất; thiếu thì vẽ vòng tròn tím |
| Huyết Bạo | `HuyetBao` | Vẽ `skill_huyet_bao_*`; thiếu thì `fx_circle` + hạt |
| Oán Hồn | `OanHon` | Vẽ `skill_oan_hon_*` theo đường bay; thiếu thì hạt tím |
| Huyết Nổ Ấn | `HuyetNoAn` | Vẽ `skill_huyet_no_an_*` trên quái, nhấp nháy; thiếu thì `fx_runeburst` |
| Huyết Trận | `HuyetTran` | Vẽ `skill_huyet_tran_*` phẳng dưới đất suốt thời gian trận; thiếu thì `fx_runes_0` + hạt |
| Tà Ảnh | `TaAnh` | Bắn đạn kind `ma_shadow`; vẽ `skill_ta_anh_*` tại điểm phân thân; thiếu thì `fx_smoke` |
| Ma Huyết Phún | `MaHuyetPhun` | Vẽ `skill_ma_huyet_phun_*` xoay theo hướng phun; thiếu thì `fx_cslash` |
| Ma Hóa | `MaHoa` | Vẽ `skill_ma_hoa_*` phẳng dưới đất mỗi 0,5 giây; thiếu thì `fx_runeburst` + hạt |
| Hồn Đoạt | `HonDoat` | Vẽ `skill_hon_doat_*` tại mục tiêu; thiếu thì `fx_cslash`; có `skill_oan_hon` thì thêm hồn bay về |
| Tuyệt Kỹ | `MaTu.beginUlt` | Vẽ `skill_ma_ult_*` phẳng dưới đất suốt màn nhập ma |
| Hóa Ma | `MaTu.startForm` | Vẽ `skill_ma_hoa_*` lúc biến hình; thiếu thì `fx_runeburst` |
| Icon | `skillIcon` | Tự dùng `icon_<id>` nếu có, không thì glyph |

Helper nằm ở `assets/scripts/game/Skills.ts`:

```ts
maSkillFx(g, 'skill_huyet_trao', CSLASH, x, y, size, life, optsMoi, optsCu);
```

Nó tự tìm `skill_<tên>_0..n` trong atlas, nên dải 3, 4 hay 6 khung đều chạy. Nếu ảnh có ít khung hơn prompt, code vẫn dùng đúng số khung thực tế.

Đạn mới có fallback vẽ bằng `Art.projectile` trong `assets/scripts/game/Art.ts`, nên trước khi có ảnh vẫn thấy cầu lửa/móng bóng tối thay vì vô hình.

---

## 9. Sau khi có ảnh

1. Bỏ ảnh vào đúng thư mục trong bảng mục 4. Dải chiêu để ở `art/src/skill_<tên>.png`,
   icon và đạn để thẳng trong `art/single/`.
2. Với dải chiêu, cắt về `art/strips/` trước; script tự xoá nền giấy xám, bỏ đốm sáng
   trắng của model ở khung cuối và canh tâm các khung:

```bash
python3 -I tools/cut_matu_skills.py
```

3. Chạy:

```bash
python3 -I tools/build_art.py
python3 -I tools/build_art.py --check
python3 .claude/skills/tu-tien-dev/scripts/check_project.py
```

4. Mở Cocos Preview:
   - **Luyện Công Trường** để xem từng chiêu và icon.
   - Vào một ván Ma Tu để xem lửa, trận, ấn, hồn và Tuyệt Kỹ trong ngữ cảnh thật.

`--check` sẽ báo còn bao nhiêu khung dùng hình cũ. Ảnh mới của Ma Tu nằm trong danh sách "hình thêm mới" vì atlas cũ chưa từng có chúng.

### Nếu Gemini vẽ lưới giữa các khung

Dải ngang 4 khung hay bị vẽ vạch đen ở các mốc 1/4, 2/4, 3/4. Xoá dải vạch trước khi build:

```python
from PIL import Image

def clean_strip(src, dst, n):
    im = Image.open(src).convert('RGBA')
    px = im.load()
    w, h = im.size
    for c in range(1, n):
        x0 = round(w * c / n)
        for x in range(x0 - 4, x0 + 5):
            if 0 <= x < w:
                for y in range(h):
                    px[x, y] = (0, 0, 0, 0)
    im.save(dst)

clean_strip('art/src/skill_huyet_trao_src.png', 'art/src/skill_huyet_trao_clean.png', 4)
```

Sau đó cắt dải sạch thành từng khung, hoặc đưa thẳng ảnh sạch vào `art/strips/` nếu ảnh vẫn đúng 4 khung đều nhau.

---

## 10. Checklist nhận ảnh

- [ ] Đúng tên file, đúng thư mục.
- [ ] Dải ngang đúng số khung, khung vuông bằng nhau, không có vạch ngăn.
- [ ] Nền trắng đặc hoặc trong suốt, không ca-rô.
- [ ] Không chữ, số, mũi tên, lưới, logo.
- [ ] Hình nằm giữa khung, không bị cắt mép.
- [ ] Cùng tỉ lệ giữa các khung trong một dải.
- [ ] Dải lặp: khung đầu và khung cuối khớp nhau.
- [ ] Hình hướng phải: móng vuốt, nón máu, móng tà khí vẽ chĩa sang phải.
- [ ] Vùng dưới đất: nhìn từ trên xuống, tâm trong, không vẽ nhân vật.
- [ ] Icon đọc được ở 48 pixel, không quá nhiều chi tiết.
- [ ] Không dùng vàng kim hoặc xanh băng.

---

## 11. Ghi chú thiết kế

- **Tên chiêu chủ động `ma_hoa` là "Ma Hóa", Tuyệt Kỹ là "Hóa Ma".** Hai tên gần giống nhau nhưng là hai thứ khác nhau. Giữ nguyên đợt này để không đổi UI và bản lưu. Nếu muốn đổi, chỉ đổi `name` trong `SKILLS` và `MA_ULT_DEF`, tuyệt đối không đổi `id`.
- **Huyết Bạo dùng chung với nổ ấn và nổ tan Ma Hóa.** Một hình nổ máu tốt sẽ phục vụ ba chỗ, giảm số ảnh phải tạo.
- **Oán Hồn dùng chung với Hồn Đoạt.** Hồn bay về người chơi sau khi giật hồn là cùng một sprite, chỉ khác hướng và thời gian sống.
- **Ma Hóa và Tuyệt Kỹ đều là hiệu ứng dưới đất.** Vẽ phẳng, tâm trong, để nhân vật và quái vẫn đọc được khi đứng lên trên.
- **Không vẽ nhân vật vào hình chiêu.** Nhân vật đã có sprite riêng; hình chiêu chỉ là hiệu ứng.
- **Không đổi màu theo cảnh giới.** Ma Tu giữ bảng màu cố định; cảnh giới thể hiện bằng aura và viền linh quang, giống cách game đang làm.
- **Ưu tiên đọc được hơn đẹp.** Ở màn điện thoại, hình chiêu co xuống rất nhỏ; silhouette phải rõ trước khi thêm chi tiết.
