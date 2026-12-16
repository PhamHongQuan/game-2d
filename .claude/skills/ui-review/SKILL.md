---
name: ui-review
description: UI reviewer for "Tu Tiên: Vạn Yêu Sinh Tồn". Use after a UI change, or when the dev asks to review or audit a screen - "review UI", "xem lại giao diện", "màn này có ổn không", "chữ có tự nhiên không", "có mùi AI không", "soát UI". Screenshots the real preview on PC and phone, then judges layout, consistency with other screens, and whether the copy reads like a person wrote it.
---

# UI review

Judge what the player sees, not the code. Reply in Vietnamese.
Rules come from AGENTS.md "UI text" and the `ui-director` skill. This skill finds where they are broken.

## 1. Look at the real screen

Cocos preview must be running at `http://localhost:7456`. If the editor has not recompiled the latest TS,
ask the dev to click into the Cocos window once. Never steal focus yourself.

```
python3 .claude/skills/ui-review/shot.py <scratchpad>/pc.png --click "THIÊN BẢNG" --click "Thí luyện tuần"
python3 .claude/skills/ui-review/shot.py <scratchpad>/phone.png --size 450x900 --click "THIÊN BẢNG"
```

- `--click` takes the exact text on a button, applied in order from the home screen. The login gate is skipped as guest.
- The script prints every visible label: use that list for the copy check.
- Always shoot both PC 1280x720 and phone 450x900, then Read the images.
- A state needs login or data that guest mode can't show: say so and review that part from code only.

No preview running: review from code only, and say clearly that nothing was seen.

## 2. Layout: 3-second test

For each screenshot answer:
- Can a new player tell what this screen is for in 3 seconds, from title, tabs, column headers and buttons alone?
- Is there one clear focus? Does anything compete with it?
- Same patterns as other screens: `← Quay lại` top-left on PC, `←` on phone, `BTN.tab` vs `BTN.tabOff` clearly different, panel with `RAD.big` and a 2 px gold edge, lists inside a dark box with column headers.
- Text overflow, labels touching, columns colliding, elements off the panel, big empty areas with no purpose.
- Phone: touch targets at least 36 px high, nothing cut off, rows still readable.
- Colors: one accent per screen, red or orange only for real danger or errors.

## 3. Copy: does it read like a person

Flag each line that breaks one of these. Quote it and give the fix, usually deleting it.

| Smell | Example | Fix |
|---|---|---|
| Line that explains the screen or tab | "Ai sống lâu nhất đứng đầu", "Người chơi đang mở game lúc này" | delete, let structure explain |
| Status nobody acts on | "Đang đồng bộ...", "Đã lưu lên máy chủ" | delete |
| Step counters, tutorial voice | "Bước 1/2. Nhập email để nhận mã." | delete, placeholder says it |
| Addressing the player | "bạn", "Hãy..." | neutral or in-world voice |
| Slogan or hype | "Càng X, càng Y", "cực mạnh", "vạn giới run sợ" | concrete words or nothing |
| Echoing the name | "Phù Quân: phù quân xuất thế" | say what it does |
| Stacked similes, 3+ adjectives | "nhanh như gió, mạnh như sấm, sáng như trăng" | one plain phrase |
| English jargon | AoE, build, buff, online list | diện rộng, lối chơi, tăng |
| Punctuation | `(...)`, `;`, `—`, decimal point | plain sentence, `,`, `.`, `0,5` |
| Long hint | tooltip over one line | cut to one idea |
| Same info twice | title "THIÊN BẢNG" and a line "Bảng xếp hạng Thiên Bảng" | keep one |

Keep text only when the player must act on it or learns a fact they can't see: errors, conflicts, empty lists, prices, counts.
Also check words fit the world: Đạo hữu, đạo hiệu, linh thạch, cảnh giới, not generic app words like "người dùng", "tài khoản người dùng".

## 4. Report

List findings worst first. Each one: what is wrong, where (`file:line`, find it with `grep -n "the text"`), and the fix.
Group as **Bố cục**, **Nhất quán**, **Lời văn**. Say which screens and states were seen in screenshots and which were judged from code only.
Do not edit unless the dev asks. When fixing, follow `ui-director`, keep the PC branch pixel-identical for phone-only fixes,
run `sh tools/check.sh`, then shoot again to confirm.
