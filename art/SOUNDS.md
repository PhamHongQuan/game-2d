# Âm thanh

Bỏ file vào `assets/resources/audio/sfx/<tên>.wav` hoặc `.ogg`, mở Cocos cho nó tự tạo `.meta`. Code đã gọi sẵn tên này.
Chưa có file thì game phát tiếng cũ ghi ở cột "Đang dùng tạm", nên thêm dần từng file cũng được.

Định dạng: wav 44,1 kHz 16-bit mono, hoặc ogg. Cắt sạch khoảng lặng ở đầu file, tiếng phải vang ngay khung đầu.
Nguồn gợi ý: Pixabay Sound Effects, Freesound lọc giấy phép CC0, Sonniss GDC Bundle. Ghi nguồn vào `assets/resources/audio/SOURCES.txt`.
Tạo bằng AI, ví dụ ElevenLabs Sound Effects: dán cột prompt, tạo vài bản, chọn bản có tiếng vang ngay đầu. Kiểm tra điều khoản dùng thương mại của gói đang dùng.
Âm lượng cân sau khi nghe trong game: số đầu tiên của dòng tương ứng trong bảng `SFX` ở `core/Audio.ts`.

## Đột phá cảnh giới

Dùng chung cho mọi nhân vật, phát cả ở Luyện Công Trường khi bấm đổi cảnh giới. Chất chung: linh khí, thiên địa, trang nghiêm. Không thuộc riêng Kiếm, Phù, Ma hay Phật.

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|
| `canh_gioi` | 1,5–2,5 s | mọi lần đột phá, từ Trúc Cơ tới Độ Kiếp | linh khí hút vào thật nhanh rồi bùng ra một hợp âm sáng, có tiếng ngân dài | `power up whoosh swell`, `magic level up shimmer`, `energy burst reverse` | breakthrough | `Spiritual energy rushing inward in a fast reverse swell, then bursting outward into a bright sustained shimmering chord, majestic eastern fantasy, airy reverb tail, 2 seconds` |
| `canh_gioi_loi` | 1–1,5 s | phát cùng `canh_gioi` khi đột phá Độ Kiếp | một nhát sét đánh thẳng xuống, rắc gọn rồi ầm ngắn | `lightning strike close`, `thunder crack short` | lightning | `Single heavenly lightning bolt striking the ground right next to the listener, sharp electric crack followed by a short deep thunder boom, no rain, instant attack, 1.2 seconds` |
| `canh_gioi_do_kiep` | 2,5–3,5 s | phát cùng `canh_gioi` ở mọi cảnh giới trừ Độ Kiếp | thiên quang giáng xuống: hợp xướng cao ngân lên, kèm tiếng gió xoáy | `heavenly choir swell`, `divine light ascend`, `celestial wind` | không có | `Divine light descending from the heavens, high ethereal choir swelling into a radiant sustained chord, with a soft swirling wind underneath, sacred and vast, slow rise then gentle fade, 3 seconds` |

Lưu ý:
- `canh_gioi` và `canh_gioi_loi` phát cùng một lúc: phần đầu của `canh_gioi` nên nhẹ để tiếng rắc của sét nổi lên.
- `canh_gioi` cần khác rõ `levelup`, vốn phát mỗi lần lên cấp. Đột phá chỉ có 8 lần mỗi trận nên được phép dài và to hơn.
- `canh_gioi_loi` chỉ phát ở Độ Kiếp, lần đột phá cuối, nên được phép dữ và dài nhất.
- Tên file giữ như cũ cho khỏi đổi tên: `canh_gioi_do_kiep` giờ là tiếng thiên quang của các cảnh giới thường.

## Phật Tu

Chất chung: đồng, gỗ, tiếng ngân dài. Tránh tiếng điện tử, tiếng phép thuật kiểu phương Tây, tiếng chuông gió nhỏ.

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|
| `phat_truong` | 0,2–0,35 s | Thiền Trượng quét, đòn thường, rất thường xuyên | tiếng vụt gậy nặng kèm leng keng khoen kim loại | `staff swing whoosh`, `khakkhara rings`, `metal rings jingle` | slash | `Short heavy wooden staff swinging through the air, quick whoosh, with a bright jingle of six loose metal rings on the staff head at the end, dry, close, no reverb, 0.3 seconds` |
| `phat_chuong` | 1–1,5 s | chuông ngân sau mỗi 12 Âm, đặt chuông Cộng Minh | một tiếng chuông đồng nhỏ, đánh rồi ngân tắt dần | `temple bell small`, `bronze bell hit`, `singing bowl strike` | magnet | `Single strike of a small bronze buddhist temple bell, clear bright tone that rings and decays smoothly, light temple reverb, instant attack, 1.2 seconds` |
| `phat_chan` | 0,6–1 s | Yêu Vương bị Chấn, Trấn | tiếng cồng trầm đánh một nhát, có lực | `gong hit low`, `tam tam hit` | thunder | `One powerful hit on a low bronze gong, deep heavy tone with a short shimmering decay, punchy instant attack, 0.8 seconds` |
| `phat_su_tu` | 0,8–1,2 s | Sư Tử Hống | tiếng sư tử gầm ngắn, có vang | `lion roar short`, `beast roar reverb` | thunder | `Short fierce lion roar with a booming echo, powerful and majestic, slight reverb tail, instant attack, 1 second` |
| `phat_mo` | dưới 0,15 s | Mõ Tụng gõ nhịp, phát mỗi nhịp | một tiếng gõ mõ gỗ khô, rỗng | `wooden fish mokugyo`, `wood block knock` | hit | `Single dry knock on a hollow wooden fish drum, buddhist mokugyo, warm hollow wood tone, very short, no reverb, 0.1 seconds` |
| `phat_hat` | 0,3–0,5 s | Tràng Hạt nổ vòng | chuỗi hạt gỗ va lách cách rồi tung ra | `wooden beads rattle`, `prayer beads` | impact | `A string of wooden prayer beads snapping and scattering, quick rattling clicks of wooden beads bursting outward, dry, 0.4 seconds` |
| `phat_thu` | 0,6–1 s | Phật Thủ Ấn đập xuống | cú đập trầm xuống đất, có tiếng ù của sức nặng | `heavy impact boom`, `ground slam deep` | impact | `Giant palm slamming down on stone ground, deep heavy boom with a low rumble and a short dust crumble, powerful impact, instant attack, 0.8 seconds` |
| `phat_xu` | 0,3–0,5 s | ném Kim Cang Xử | tiếng vật kim loại xoay vù vù | `spinning metal whoosh`, `boomerang` | shoot | `Small heavy metal ritual object spinning fast through the air, rhythmic whirring whoosh passing by, 0.4 seconds` |
| `phat_chu` | 2–3 s | Đại Bi Chú bắt đầu tụng | tiếng niệm trầm nhiều giọng, không có lời rõ | `monk chant om`, `throat singing drone`, `tibetan chant` | heal | `Deep male buddhist monks chanting together in a low drone, no clear words, calm and sacred, soft temple reverb, 2.5 seconds` |
| `phat_chuong_roi` | 1–1,5 s | Tuyệt Kỹ: chuông lớn rơi úp xuống | cú dộng đồng rất nặng, rồi ngân rung | `big bell impact`, `metal clang heavy reverb` | impact | `Huge bronze temple bell crashing down onto stone ground, massive heavy metallic clang with a deep thud, followed by a long vibrating ring, instant attack, 1.5 seconds` |
| `phat_dai_chuong` | 1,5–2,5 s | Tuyệt Kỹ: mỗi lần chuông lớn ngân, 9 lần liền | chuông chùa lớn, tiếng boong trầm và dày | `temple bell large`, `buddhist bell strike deep` | magnet | `Single strike of a giant buddhist temple bell with a wooden log, deep thick booming tone, rich low resonance, clean instant attack, natural decay, 2 seconds` |
| `phat_do_hoa` | 2–3 s | Tuyệt Kỹ: tiếng ngân cuối, quái hóa tượng | hợp xướng ngân "ôm" sáng dần, kèm tiếng chuông cao | `choir swell holy`, `om chant reverb` | bossdie | `Sacred choir swelling into a bright sustained om chord, shimmering high temple bells on top, warm and uplifting, rises then fades out gently, 2.5 seconds` |

Lưu ý:
- `phat_truong` và `phat_mo` phát rất dày: chọn tiếng ngắn, nhẹ, không chói, nghe 100 lần không mệt.
- `phat_dai_chuong` phát 9 lần cách nhau 0,33 giây: phần ngân dài sẽ chồng lên nhau, nên đầu tiếng phải gọn.
- `phat_chuong` và `phat_dai_chuong` cần khác nhau rõ: chuông nhỏ cao và trong, chuông lớn trầm và dày.
