# Prompt gửi Gemini — bản đồ

Mỗi mục là **một hình**, copy nguyên khối code vào Gemini.

Tải xong lưu vào `art/single/<tên file>.png` đúng tên ở dòng **File**, rồi chạy:

```bash
python3 -I tools/build_art.py
```

**Quy tắc chung:**

- Đừng tự thêm chữ *game, RPG, map, scene, tile*. Gemini sẽ vẽ nguyên cả một cảnh.
- Hình đầu tiên ưng ý của mỗi nhóm thì gửi kèm cho các hình sau và nói *same style and same pixel size as the reference*.
- Nếu ra cả cảnh mà vật đẹp: bấm **Chỉnh sửa** trên ảnh đó và gửi câu dưới.

```
Keep only the main object exactly as it is. Remove everything else around it. Put it alone on a pure white background, square 1:1 image, with white margin on every side including below its base.
```

---

## A. Nền đất — 20 hình

Ảnh phủ kín khung, không có nền trắng. Vẽ `ground_0` trước, lấy nó làm ảnh tham chiếu cho các biến thể `ground_*`. Mỗi vùng cũng vậy với `_0` của vùng đó.

### 1. `ground_0`

**File:** `art/single/ground_0.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Short pale jade green grass, almost one flat color with a barely visible second shade. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 2. `ground_f1`

**File:** `art/single/ground_f1.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale jade green grass with a few tiny darker green tufts spread far apart. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 3. `ground_f2`

**File:** `art/single/ground_f2.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale jade green grass with a few tiny lighter grass blades and one small grey pebble. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 4. `ground_f3`

**File:** `art/single/ground_f3.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale jade green grass with faint mottling and a few tiny yellow specks. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 5. `ground_2`

**File:** `art/single/ground_2.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale jade green grass in two very close shades with a faint diagonal variation. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 6. `sand_0`

**File:** `art/single/sand_0.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale golden desert sand, almost one flat color. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 7. `sand_1`

**File:** `art/single/sand_1.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale golden desert sand with three thin soft ripple lines. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 8. `sand_2`

**File:** `art/single/sand_2.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale golden desert sand with a few tiny darker grains spread far apart. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 9. `sand_3`

**File:** `art/single/sand_3.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale golden desert sand with one small pebble and faint ripples. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 10. `sand_4`

**File:** `art/single/sand_4.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale golden desert sand with a few faint wind streaks. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 11. `earth_0`

**File:** `art/single/earth_0.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Grey-brown rocky dirt, almost one flat color. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 12. `earth_1`

**File:** `art/single/earth_1.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Grey-brown rocky dirt with tiny grey gravel specks spread far apart. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 13. `earth_2`

**File:** `art/single/earth_2.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Grey-brown rocky dirt with one short thin crack in the middle. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 14. `earth_3`

**File:** `art/single/earth_3.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Grey-brown rocky dirt with a few pale dust patches. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 15. `earth_4`

**File:** `art/single/earth_4.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Grey-brown rocky dirt with two small stones lying on it. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 16. `snow_0`

**File:** `art/single/snow_0.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale blue-white snow, almost one flat color. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 17. `snow_1`

**File:** `art/single/snow_1.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale blue-white snow with a few faint blue shadow hollows. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 18. `snow_2`

**File:** `art/single/snow_2.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale blue-white snow with a few tiny white sparkle dots. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 19. `snow_3`

**File:** `art/single/snow_3.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale blue-white snow with one small grey pebble poking through. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

### 20. `snow_4`

**File:** `art/single/snow_4.png`

```
A square 1:1 image filled edge to edge with one flat surface texture, viewed straight down from directly above like looking at the floor. Pale blue-white snow with soft low wind drift ridges. The whole picture is only this surface. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, soft low contrast, flat even lighting. Small details stay away from the edges. The texture repeats seamlessly: the left edge matches the right edge and the top edge matches the bottom edge.
```

## B. Chi tiết rắc lên nền — 8 hình

Nền trắng trơn. Hình to, choán gần hết khung.

### 1. `detail_0`

**File:** `art/single/detail_0.png`

```
A square 1:1 image with a pure white background. In the middle is a tiny tuft of three pale green grass blades, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

### 2. `detail_1`

**File:** `art/single/detail_1.png`

```
A square 1:1 image with a pure white background. In the middle is a tiny green grass tuft with two small grey pebbles, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

### 3. `detail_2`

**File:** `art/single/detail_2.png`

```
A square 1:1 image with a pure white background. In the middle is a small low round clump of green moss, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

### 4. `detail_3`

**File:** `art/single/detail_3.png`

```
A square 1:1 image with a pure white background. In the middle is two tall thin green grass blades leaning to the right, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

### 5. `detail_4`

**File:** `art/single/detail_4.png`

```
A square 1:1 image with a pure white background. In the middle is three small grey pebbles lying close together, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

### 6. `detail_5`

**File:** `art/single/detail_5.png`

```
A square 1:1 image with a pure white background. In the middle is a small cluster of three pale pink wildflowers with tiny green leaves, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

### 7. `detail_6`

**File:** `art/single/detail_6.png`

```
A square 1:1 image with a pure white background. In the middle is a small irregular patch of dark green moss, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

### 8. `detail_7`

**File:** `art/single/detail_7.png`

```
A square 1:1 image with a pure white background. In the middle is two fallen dry autumn leaves in brown and orange, seen from above at a slight angle. It is large and fills most of the picture, with a thin white margin around it. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, few colors, light from the top-left. Only this one small thing on plain white.
```

## C. Nước — 39 hình

Vẽ `water_wg_c` trước để chốt tông mặt nước, rồi gửi kèm nó cho 38 hình còn lại.
Gemini khó vẽ đúng vị trí bờ. Hình nào bờ lệch cạnh thì tạo lại, đừng cố dùng.

### 1. `water_wg_c`

**File:** `art/single/water_wg_c.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Only water fills the entire picture, with no shore at all. Clear water in two shades of blue with one or two small light ripple marks. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 2. `water_wg_t`

**File:** `art/single/water_wg_t.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole top edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight horizontal line. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 3. `water_wg_b`

**File:** `art/single/water_wg_b.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole bottom edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight horizontal line. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 4. `water_wg_l`

**File:** `art/single/water_wg_l.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole left edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight vertical line. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 5. `water_wg_r`

**File:** `art/single/water_wg_r.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole right edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight vertical line. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 6. `water_wg_tl`

**File:** `art/single/water_wg_tl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole top edge and the whole left edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 7. `water_wg_tr`

**File:** `art/single/water_wg_tr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole top edge and the whole right edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 8. `water_wg_bl`

**File:** `art/single/water_wg_bl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole bottom edge and the whole left edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 9. `water_wg_br`

**File:** `art/single/water_wg_br.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole bottom edge and the whole right edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 10. `water_wg_itl`

**File:** `art/single/water_wg_itl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the top-left corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 11. `water_wg_itr`

**File:** `art/single/water_wg_itr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the top-right corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 12. `water_wg_ibl`

**File:** `art/single/water_wg_ibl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the bottom-left corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 13. `water_wg_ibr`

**File:** `art/single/water_wg_ibr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the bottom-right corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is green grass with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 14. `water_ws_c`

**File:** `art/single/water_ws_c.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Only water fills the entire picture, with no shore at all. Clear water in two shades of blue with one or two small light ripple marks. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 15. `water_ws_t`

**File:** `art/single/water_ws_t.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole top edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight horizontal line. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 16. `water_ws_b`

**File:** `art/single/water_ws_b.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole bottom edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight horizontal line. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 17. `water_ws_l`

**File:** `art/single/water_ws_l.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole left edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight vertical line. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 18. `water_ws_r`

**File:** `art/single/water_ws_r.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole right edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight vertical line. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 19. `water_ws_tl`

**File:** `art/single/water_ws_tl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole top edge and the whole left edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 20. `water_ws_tr`

**File:** `art/single/water_ws_tr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole top edge and the whole right edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 21. `water_ws_bl`

**File:** `art/single/water_ws_bl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole bottom edge and the whole left edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 22. `water_ws_br`

**File:** `art/single/water_ws_br.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole bottom edge and the whole right edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 23. `water_ws_itl`

**File:** `art/single/water_ws_itl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the top-left corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 24. `water_ws_itr`

**File:** `art/single/water_ws_itr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the top-right corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 25. `water_ws_ibl`

**File:** `art/single/water_ws_ibl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the bottom-left corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 26. `water_ws_ibr`

**File:** `art/single/water_ws_ibr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the bottom-right corner has a small quarter circle of land, about one fifth of the picture wide. Clear water in two shades of blue with one or two small light ripple marks. The land is pale golden sand with a thin darker line where it meets the water. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 27. `water_wi_c`

**File:** `art/single/water_wi_c.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Only water fills the entire picture, with no shore at all. The water is frozen into pale blue ice with two or three thin white cracks. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 28. `water_wi_t`

**File:** `art/single/water_wi_t.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole top edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight horizontal line. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 29. `water_wi_b`

**File:** `art/single/water_wi_b.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole bottom edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight horizontal line. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 30. `water_wi_l`

**File:** `art/single/water_wi_l.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole left edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight vertical line. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 31. `water_wi_r`

**File:** `art/single/water_wi_r.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. A straight strip of land runs along the whole right edge, about one fifth of the picture thick. Everything else is water. The shoreline is a straight vertical line. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 32. `water_wi_tl`

**File:** `art/single/water_wi_tl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole top edge and the whole left edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 33. `water_wi_tr`

**File:** `art/single/water_wi_tr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole top edge and the whole right edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 34. `water_wi_bl`

**File:** `art/single/water_wi_bl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole bottom edge and the whole left edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 35. `water_wi_br`

**File:** `art/single/water_wi_br.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Land runs along the whole bottom edge and the whole right edge, each strip about one fifth of the picture thick, forming an L shape. Everything else is water. Where the shoreline turns the corner it is rounded. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 36. `water_wi_itl`

**File:** `art/single/water_wi_itl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the top-left corner has a small quarter circle of land, about one fifth of the picture wide. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 37. `water_wi_itr`

**File:** `art/single/water_wi_itr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the top-right corner has a small quarter circle of land, about one fifth of the picture wide. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 38. `water_wi_ibl`

**File:** `art/single/water_wi_ibl.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the bottom-left corner has a small quarter circle of land, about one fifth of the picture wide. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

### 39. `water_wi_ibr`

**File:** `art/single/water_wi_ibr.png`

```
A square 1:1 image filled edge to edge, viewed straight down from directly above. It shows a piece of a pond. Water fills almost the whole picture. Only the bottom-right corner has a small quarter circle of land, about one fifth of the picture wide. The water is frozen into pale blue ice with two or three thin white cracks. The land is white snow with a thin blue-grey line where it meets the ice. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Very few colors, flat even lighting, straight clean shapes.
```

## D. Cây cối, đá — 32 hình

Nền trắng trơn. Script tự cắt sát và kéo chân vật xuống đáy khung.

### 1. `decor_tree1`

**File:** `art/single/decor_tree1.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a cherry blossom tree with a thick brown trunk and a full rounded pink canopy. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 96x96 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 2. `decor_tree2`

**File:** `art/single/decor_tree2.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a round leafy green tree with a brown trunk. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 96x96 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 3. `decor_autumn`

**File:** `art/single/decor_autumn.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a maple tree with a red and orange canopy and a brown trunk. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 96x96 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 4. `decor_bamboo`

**File:** `art/single/decor_bamboo.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a clump of tall green bamboo stalks with narrow leaves. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 96x96 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 5. `decor_stump`

**File:** `art/single/decor_stump.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a short cut tree stump with green moss on top. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 6. `decor_column`

**File:** `art/single/decor_column.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a short broken grey stone pillar with faint carved patterns. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 7. `decor_plant`

**File:** `art/single/decor_plant.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a small green shrub with a few red berries. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 8. `decor_bush1`

**File:** `art/single/decor_bush1.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a small round green bush. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 9. `decor_bush2`

**File:** `art/single/decor_bush2.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: a low flat leafy green shrub, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 10. `decor_flower`

**File:** `art/single/decor_flower.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: a small patch of white wildflowers with green leaves, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 11. `decor_lotus`

**File:** `art/single/decor_lotus.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: one round green lotus leaf with a small pink bud, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 12. `decor_palm`

**File:** `art/single/decor_palm.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a desert palm tree with a slightly curved trunk and green fronds. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 13. `decor_drybig`

**File:** `art/single/decor_drybig.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a large dry thorny bush with pale brown branches. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 14. `decor_drybush`

**File:** `art/single/decor_drybush.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a small tuft of dry pale brown grass. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 15. `decor_tumble`

**File:** `art/single/decor_tumble.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a round tumbleweed made of tangled pale brown twigs. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 16. `decor_bone1`

**File:** `art/single/decor_bone1.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: an animal ribcage half buried in a small mound of sand, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 28x28 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 17. `decor_bone2`

**File:** `art/single/decor_bone2.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: a bleached horned beast skull, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 28x28 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 18. `decor_bone3`

**File:** `art/single/decor_bone3.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: two long crossed animal bones, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 24x24 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 19. `decor_brock`

**File:** `art/single/decor_brock.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a large rounded brown desert boulder. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 76x76 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 20. `decor_brock_s`

**File:** `art/single/decor_brock_s.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a small brown rock. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 21. `decor_pebble_b`

**File:** `art/single/decor_pebble_b.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: a loose scatter of small brown pebbles, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 22. `decor_grock`

**File:** `art/single/decor_grock.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a large grey boulder with patches of green moss. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 76x76 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 23. `decor_grock_m`

**File:** `art/single/decor_grock_m.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a cluster of three medium grey rocks. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 60x60 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 24. `decor_grock_s`

**File:** `art/single/decor_grock_s.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a small grey stone. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 25. `decor_pines`

**File:** `art/single/decor_pines.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a pair of dark green pine trees side by side with brown trunks. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 96x96 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 26. `decor_pine`

**File:** `art/single/decor_pine.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a single dark green pine tree with a brown trunk. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 27. `decor_dead`

**File:** `art/single/decor_dead.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a dead bare tree with twisted grey branches. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 28. `decor_pebble_g`

**File:** `art/single/decor_pebble_g.png`

```
A square 1:1 image with a pure white background, showing one thing by itself: a loose scatter of grey gravel and pebbles, seen from above at a slight angle. Centered, filling most of the picture, with white margin on every side. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this on plain white.
```

### 29. `decor_snowpine`

**File:** `art/single/decor_snowpine.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a pine tree with white snow on its branches. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 30. `decor_snowpine2`

**File:** `art/single/decor_snowpine2.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a tall narrow fir tree covered in snow. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 31. `decor_snowtree`

**File:** `art/single/decor_snowtree.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a bare winter tree with snow along its branches. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 96x96 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

### 32. `decor_snowrock`

**File:** `art/single/decor_snowrock.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a grey rock with a thick cap of snow. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Only this one object on plain white.
```

## E. Di tích — 10 hình

Nền trắng trơn. Có một hình ưng ý rồi thì gửi kèm nó cho các hình sau để cùng tông.

### 1. `poi_torii`

**File:** `art/single/poi_torii.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a Chinese paifang gate with two thick red lacquered wooden pillars on small stone bases, one wooden crossbeam, a dark green tiled roof with gently upturned corners and a blank gold plaque under the roof, a wide open passage between the pillars, symmetrical and wider than tall. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 68x68 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 2. `poi_guard`

**File:** `art/single/poi_guard.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a Chinese stone guardian lion sitting upright on a square stone pedestal, one front paw resting on a carved ball, curly carved mane, grey stone with darker cracks. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 100x100 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 3. `poi_arch`

**File:** `art/single/poi_arch.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a ruined stone archway made of two weathered grey pillars and a cracked lintel with one top corner broken off, a few fallen stone chunks at its feet, patches of moss and one hanging vine, a wide open passage in the middle, wider than tall. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 92x92 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 4. `poi_pillar`

**File:** `art/single/poi_pillar.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a tall square grey stone stele with faint carved swirl patterns, a cracked top, moss at its foot and a small stone base block, narrow and tall. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 84x84 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 5. `poi_frog`

**File:** `art/single/poi_frog.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a squat three-legged toad statue carved from grey-green stone, holding a round coin in its mouth, sitting on a low round stone pedestal, patches of moss, wide and low. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 68x68 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 6. `poi_sbuddha`

**File:** `art/single/poi_sbuddha.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a small seated stone Buddha statue on a lotus pedestal, both hands holding a round jade green pearl in front of the chest, calm closed eyes, smooth grey stone. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 60x60 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 7. `poi_buddha`

**File:** `art/single/poi_buddha.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a seated stone Buddha statue in meditation on a square stone base, hands resting in the lap, closed eyes, simple robe folds, weathered grey stone with a little moss. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 60x60 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 8. `poi_banner_r`

**File:** `art/single/poi_banner_r.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a tall banner pole: a straight dark wooden pole in a small stone base, with a narrow vertical red silk flag with a gold border hanging from a short crossbar at the top, plain cloth without symbols, very tall and thin. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 9. `poi_banner_g`

**File:** `art/single/poi_banner_g.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a tall banner pole: a straight dark wooden pole in a small stone base, with a narrow vertical jade green silk flag with a gold border hanging from a short crossbar at the top, plain cloth without symbols, very tall and thin. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```

### 10. `poi_banner_p`

**File:** `art/single/poi_banner_p.png`

```
A square 1:1 image with a pure white background, showing one object by itself: a tall banner pole: a straight dark wooden pole in a small stone base, with a narrow vertical purple silk flag with a gold border hanging from a short crossbar at the top, plain cloth without symbols, very tall and thin. Seen from the front and a little above, so the top is slightly visible. The whole object is visible from top to base, centered, with white margin on every side including below the base. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left, ancient Chinese style. Only this one object on plain white.
```
