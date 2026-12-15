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

## Tuyệt Kỹ, dùng chung

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|

Lưu ý: tiếng này phát liên tiếp 3 đến 5 lần nên đuôi phải tắt trong 0,15 giây, không thì các cú chồng nhau thành tiếng ù. Chữ cuối được phát to hơn trong code.

## Linh thú

Phát khi linh thú chồm lên gầm trong màn chen hình Tuyệt Kỹ, khoảng 0,2 giây sau khi bấm, và khi bấm Mang hoặc nhận linh thú ở Vạn Thú Các.
Chất chung: thần thú cổ, to, uy nghiêm, có vang rộng. Tiếng gầm phải bật ngay khung đầu vì màn chen hình chỉ dài 1,1 giây. Đuôi tắt trong khoảng 1,5 giây.
Tiếng chen hình của nhân vật phát cùng lúc, nên đầu tiếng linh thú nên trầm, tránh trùng dải cao của tiếng kiếm.

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|
| `beast_thanh_long` | 1,2–1,8 s | Thanh Long gầm | rồng gầm trầm vang như sấm, có tiếng sét rắc ở đầu | `dragon roar deep`, `thunder roar creature` | thunder | `Ancient eastern dragon roaring, deep rumbling roar that rolls like thunder, a sharp lightning crack at the very start, wide cavernous reverb, majestic, instant attack, 1.5 seconds` |
| `beast_bach_ho` | 1–1,5 s | Bạch Hổ gầm | hổ gầm to, khàn, dứt khoát, có hơi lạnh như gió tuyết | `tiger roar close`, `big cat roar` | phat_su_tu | `Huge white tiger roaring right at the listener, powerful raspy roar with a sharp attack, a cold icy wind swirl underneath, short reverb, fierce, 1.2 seconds` |
| `beast_chu_tuoc` | 1–1,5 s | Chu Tước kêu | tiếng phượng kêu cao, trong, kèm lửa bùng phừng | `phoenix cry`, `eagle screech fire whoosh` | tide | `Mythical phoenix crying out, a high piercing bird call that rings clear, layered with a big fire burst whoosh and crackling flames, bright reverb, instant attack, 1.3 seconds` |
| `beast_huyen_vu` | 1,5–2 s | Huyền Vũ gầm | rùa khổng lồ gầm rất trầm như đá chuyển, sóng nước cuộn, rắn rít ở cuối | `giant creature growl deep`, `water surge`, `snake hiss` | phat_chan | `Colossal ancient turtle letting out a very deep slow growl like grinding stone, a heavy wave of water surging around it, ending with a sharp snake hiss, huge reverb, 1.8 seconds` |
| `beast_ky_lan` | 1–1,5 s | Kỳ Lân hí | tiếng hí cao sáng như ngựa thần, kèm chuông gió và lấp lánh | `horse neigh magical`, `wind chimes shimmer` | breakthrough | `Divine qilin crying out with a bright noble neigh, layered with sparkling wind chimes and a soft golden shimmer, auspicious and heavenly, airy reverb, instant attack, 1.3 seconds` |

## Kiếm Tu

Chất chung: thép lạnh, tiếng kiếm ngân cao, gió rít sắc. Kiếm bay thì nhẹ và gọn, chiêu lớn mới được nặng. Tránh tiếng súng, tiếng laser, tiếng kim loại xỉn như nồi chảo.

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|
| `kiem_phi` | 0,1–0,2 s | Phi Kiếm, đòn thường, bắn liên tục | tiếng vút ngắn của thanh kiếm nhỏ lao đi, có chút ngân | `sword whoosh short`, `blade swish light` | shoot | `Very short light whoosh of a small flying sword darting forward, thin airy swish with a faint high metallic ring at the end, dry, close, 0.15 seconds` |
| `kiem_khi` | 0,25–0,4 s | Kiếm Khí Trảm chém hình quạt | một nhát chém xé gió, rộng và sắc | `sword slash wind`, `blade swing air cut` | slash | `Single wide sword slash cutting through the air, sharp tearing wind swoosh with a crisp steel edge, powerful but clean, no impact, 0.35 seconds` |
| `kiem_ho` | 0,2–0,3 s | Hộ Thể Kiếm Trận phóng một thanh kiếm | kiếm rời trận bay vút, kèm tiếng ngân nhỏ | `sword launch whoosh`, `blade draw ring` | shoot | `A sword launching from a floating formation, quick rising whoosh with a soft bright steel ring, light, 0.25 seconds` |
| `kiem_ho_no` | 0,3–0,5 s | kiếm Hộ Thể chạm địch và nổ | kiếm cắm vào rồi bùng linh khí nhỏ | `magic sword impact`, `energy burst small` | impact | `A spirit sword striking a target and bursting into a small flash of energy, short metallic stab followed by a soft airy pop, 0.4 seconds` |
| `kiem_thien` | 0,6–0,9 s | Thiên Kiếm Phá Không, kiếm lớn cắm xuống đất | tiếng rít từ trên cao rồi cắm phập xuống đất đá | `sword stab ground`, `blade impact earth heavy` | impact | `A giant sword falling from the sky and stabbing deep into rocky ground, short descending whistle then a heavy metallic thud with crumbling stones, 0.8 seconds` |
| `kiem_loi` | 0,8–1,2 s | Thiên Lôi Kiếm Quyết, sét nảy qua nhiều quái | tiếng sét rắc gọn, có chất kim loại, đuôi ầm ngắn | `electric zap chain`, `lightning crack sword` | thunder | `Lightning arcing through a steel sword and chaining between targets, sharp crackling electric zaps with a bright metallic ring, short rumble tail, 1 second` |
| `kiem_vuc` | 0,3–0,5 s | Kiếm Vực đập nhịp, mỗi 0,5 giây | gió kiếm cuộn quanh người, nhỏ và mềm | `wind swirl soft`, `blades whirling` | không có, đang im | `Soft swirling wind with many tiny blades whirling around, gentle airy whoosh with faint metallic shimmer, subtle, loopable feel, 0.4 seconds` |
| `kiem_ha` | 0,6–1 s | Kiếm Hà Liệt Diễm phóng dải kiếm lửa | tiếng lửa phụt dài quyện tiếng kiếm chém | `fire sword swing`, `flame whoosh blade` | shoot | `A blazing fire sword swept in a long arc, roaring flame whoosh mixed with a sharp steel slash, fiery crackle tail, 0.8 seconds` |
| `kiem_huyet_an` | 0,4–0,6 s | Huyết Kiếm Ấn, ấn máu hiện trên quái | tiếng ấn đóng xuống, trầm, hơi ướt | `dark magic seal`, `blood spell cast` | pick | `A dark blood seal stamping onto a target, low muffled thump with a wet crimson magical hum, ominous, 0.5 seconds` |
| `kiem_huyet_hut` | 0,2–0,3 s | Huyết Kiếm Ấn hút máu, mỗi 0,5 giây | tiếng hút nhẹ, như sợi chỉ máu kéo về | `life drain short`, `suck magic` | heal | `Short soft life drain, quick airy sucking sound with a faint liquid shimmer pulling toward the listener, subtle, 0.25 seconds` |
| `kiem_doan_tu` | 1–2 s | Đoạn Hồn Kiếm bắt đầu tụ lực | khí lạnh hút vào, tiếng ngân cao dần lên | `charge up rising`, `energy gather tension` | magnet | `Cold spiritual energy gathering around a blade, rising tense high-pitched ringing hum that builds steadily, eerie, 1.5 seconds` |
| `kiem_doan_tram` | 0,6–1 s | Đoạn Hồn Kiếm chém xuống | một nhát chém nặng nổ trầm, đuôi u ám. Phát chồng với `slash` nên chỉ cần phần nổ | `heavy impact dark`, `soul cut boom` | impact | `A devastating soul-severing strike, deep heavy boom with a dark ghostly whoosh fading out, powerful instant attack, no sword swish, 0.8 seconds` |
| `kiem_thoi_khong` | 1–1,5 s | Thời Không Đình Trệ, thời gian ngưng lại | tiếng hút ngược rồi mọi âm như bị kéo giãn | `time stop`, `reverse whoosh slow down` | magnet | `Time freezing effect, a reversed whoosh sucking inward then a stretched slowed-down shimmer with a deep pitch drop, surreal, 1.2 seconds` |
| `kiem_dao` | 1,5–2 s | Kiếm Đạo lên tầng | rút kiếm ngân dài, sáng, trang nghiêm | `sword unsheathe ring long`, `blade resonance` | breakthrough | `A legendary sword being drawn and resonating, long clear bright steel ring that swells with a subtle airy shimmer, majestic, 1.8 seconds` |
| `kiem_ult_cutin` | 1–1,3 s | Tuyệt Kỹ: bấm Space, dải chéo và tranh Kiếm Tu lao vào màn hình | vút gió sắc lướt ngang, chốt bằng một tiếng kiếm ngân cao trong vắt và một cú chém gọn | `anime cut in whoosh`, `sword ring shing`, `blade swoosh impact` | slash | `A fast sharp wind whoosh sweeping across from right to left, ending in a crisp sword slash and a bright high ringing steel tone, heroic eastern fantasy, instant attack, short airy reverb tail, 1.2 seconds` |
| `kiem_ult_rut` | 0,5–0,8 s | Tuyệt Kỹ: sau màn chen hình, cự kiếm giơ lên | rút kiếm mạnh, tiếng ngân dài | `sword draw`, `unsheathe metal` | slash | `Powerful sword unsheathing, quick metallic scrape into a bright ringing steel tone, 0.7 seconds` |
| `kiem_ult_phong` | 0,8–1,2 s | Tuyệt Kỹ: cự kiếm phóng thẳng lên trời | tiếng vút lên rất nhanh, nhỏ dần về xa | `whoosh up fast`, `rocket swish rising` | lightning | `A huge sword launched straight up into the sky, fast rising whoosh with a ringing tail that fades into the distance, 1 second` |
| `kiem_ult_mua` | 0,15–0,3 s | Tuyệt Kỹ: từng thanh kiếm rơi cắm đất, phát dày | tiếng phập gọn của kiếm cắm đất | `sword stab ground short`, `blade thunk` | impact | `Short sharp thunk of a sword stabbing into the ground, metallic stab with a tiny dirt crunch, dry, 0.2 seconds` |
| `kiem_ult_giang` | 0,4–0,6 s | Tuyệt Kỹ: cự kiếm lao xuống mục tiêu | tiếng rít rơi từ cao xuống, nhanh và nặng | `falling whistle`, `incoming whoosh heavy` | slash | `A massive sword diving down from the sky, fast heavy descending whistle and wind roar, ends right before impact, 0.5 seconds` |
| `kiem_ult_cham` | 1,5–2,5 s | Tuyệt Kỹ: cự kiếm chạm đất | cú nổ cực lớn, đất rung, kiếm ngân vang. Phát chồng với `thunder` | `huge impact explosion`, `massive sword slam` | bossdie | `Colossal sword slamming into the earth, massive explosive boom with ground shaking rumble and a long resonating steel ring, epic, 2 seconds` |

Lưu ý:
- `kiem_phi`, `kiem_ult_mua` và `kiem_huyet_hut` phát rất dày: chọn tiếng ngắn, nhẹ, không chói.
- `kiem_vuc` chưa có tiếng tạm nên hiện đang im. Thêm file vào là có tiếng.
- `kiem_khi` và `kiem_ha` cần khác nhau rõ: một bên chỉ gió và thép, một bên có lửa.
- `kiem_dao` khác `canh_gioi`: tiếng kiếm ngân, không có hợp xướng.

## Phù Tu

Chất chung: giấy bùa phần phật, chu sa, tiếng niệm chú ngắn, rồi mới tới tiếng của từng hệ. Lửa, băng, đất, mộc, sét phải nghe ra hệ nào ngay. Tránh tiếng súng, tiếng laser, tiếng phép kiểu phương Tây lấp lánh.

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|
| `phu_hoa` | 0,15–0,25 s | Hoả Phù, đòn thường, bắn liên tục | lá bùa phóng đi rồi bén lửa phụt nhỏ | `paper flick`, `small fire whoosh` | shoot | `A paper talisman flicked through the air that ignites with a tiny quick fire puff, light, dry, close, 0.2 seconds` |
| `phu_bang` | 0,4–0,6 s | Hàn Băng Phù nổ băng | băng kết lại rắc rắc rồi vỡ nhẹ | `ice freeze crack`, `frost burst` | magnet | `Ice spell bursting, quick crackling freeze with small ice shards shattering, crisp and cold, 0.5 seconds` |
| `phu_bat_quai` | 0,8–1,2 s | Bát Quái Phù Trận mở trận quanh người | tiếng trận văn xoay, ngân trầm, có tiếng giấy bùa xoay quanh | `magic circle activate`, `rune spin hum` | magnet | `A circle of paper talismans spinning around and locking into a glowing formation, soft fluttering paper with a low resonant hum, 1 second` |
| `phu_bat_quai_no` | 0,4–0,6 s | Bát Quái Phù Trận bùng ra | trận nổ sáng, tiếng phập đều tỏa ra | `magic shockwave`, `energy pulse burst` | impact | `A talisman formation releasing a bright shockwave, soft punchy whump spreading outward with paper flutter, 0.5 seconds` |
| `phu_tho` | 0,4–0,6 s | Thổ Phù Trấn đặt bùa xuống đất | bùa dán xuống, đất ù nhẹ | `stone rumble small`, `earth magic` | magnet | `A talisman slapped onto the ground and the earth answering with a low short rumble, 0.5 seconds` |
| `phu_tho_no` | 0,5–0,8 s | Thổ Phù Trấn kích hoạt, đá trồi lên | đá nứt rồi trồi lên, vụn rơi lách cách | `rock burst`, `earth spike` | impact | `Rock spikes bursting up from the ground, heavy stone crack and crunch with small debris falling, 0.7 seconds` |
| `phu_moc` | 0,5–0,8 s | Mộc Phù Hồi Xuân, dây leo mọc trói quái | dây leo mọc nhanh, cọt kẹt, lá xào xạc | `vines growing`, `plant creak rustle` | magnet | `Magical vines growing fast and wrapping around, creaking wood and rustling leaves, organic, 0.6 seconds` |
| `phu_kim_quang` | 0,4–0,6 s | Kim Quang Bạo Phù nổ | tiếng nổ kim loại sáng, có ngân cao | `metallic explosion bright`, `holy burst` | impact | `A golden light talisman exploding, bright metallic burst with a short high ringing shimmer, punchy, 0.5 seconds` |
| `phu_van_tu` | 0,5–0,8 s | Vạn Phù Tề Phát tụ bùa quanh người | xấp bùa bung ra, giấy rào rào | `paper flurry`, `cards shuffle whoosh` | magnet | `A stack of paper talismans bursting out and fluttering around, rapid rustling paper flurry, 0.6 seconds` |
| `phu_van_bay` | 0,1–0,15 s | Vạn Phù Tề Phát, từng lá bùa phóng đi, phát dày | tiếng phựt giấy rất ngắn | `paper swish short`, `card throw` | shoot | `Very short sharp swish of a single paper card thrown, tiny and dry, 0.12 seconds` |
| `phu_van_no` | 0,15–0,3 s | lá bùa Vạn Phù chạm địch | tiếng bụp nhỏ | `small pop magic`, `soft impact` | impact | `Small soft magical pop on impact, short and light, 0.2 seconds` |
| `phu_thai_hu` | 1–1,5 s | Thái Hư Phù mở hố hút | không gian vặn xoắn, hút vào trầm | `void suck`, `black hole whoosh` | magnet | `A void rift opening and pulling everything in, deep warped swirling suction with a low hum, eerie, 1.2 seconds` |
| `phu_bao_dan` | 0,3–0,5 s | Bạo Phù dán bùa lên quái | bùa dán bộp, tiếng xèo xèo như ngòi cháy | `fuse hiss`, `sticker slap` | magnet | `A talisman slapped onto a target followed by a short sizzling fuse hiss, 0.4 seconds` |
| `phu_bao_no` | 0,6–0,9 s | Bạo Phù nổ | tiếng nổ lửa gọn, chắc | `explosion short fire`, `firecracker big` | impact | `A talisman explosion, punchy fiery blast with a short crackle tail, 0.8 seconds` |
| `phu_diet_nem` | 0,3–0,5 s | Diệt Vương Phù ném bùa lớn | bùa lớn bay vù, phần phật | `paper flap whoosh heavy` | shoot | `A large heavy paper seal thrown through the air, strong flapping whoosh, 0.4 seconds` |
| `phu_diet_tran` | 0,5–0,8 s | Diệt Vương Phù trấn quái | ấn trấn đóng xuống, chuông nhỏ ngân | `seal stamp`, `magic lock` | pick | `A sealing spell locking onto a monster, firm stamp thud with a small bright bell ring, 0.6 seconds` |
| `phu_diet_no` | 0,8–1,2 s | Diệt Vương Phù đốt cháy và nổ | lửa bùng lớn, nổ trầm | `fire explosion big`, `flame burst heavy` | impact | `A great seal bursting into flames, heavy fiery explosion with a deep boom and roaring fire tail, 1 second` |
| `phu_an` | 1,5–2 s | Ngũ Hành Ấn lên tầng | năm tiếng ngân ngắn nối nhau rồi hòa thành một hợp âm | `five tone chime`, `magic level up` | breakthrough | `Five short distinct tones ringing in quick succession then merging into one warm chord, mystical eastern feel, 1.8 seconds` |
| `phu_ult_cutin` | 1–1,3 s | Tuyệt Kỹ: bấm Space, dải chéo và tranh Phù Tu lao vào màn hình | xấp giấy bùa vút qua phần phật, chốt bằng một tiếng ấn triện dập mạnh và tiếng ngân sáng ngắn | `paper whoosh flutter`, `stamp impact`, `anime cut in whoosh` | slash | `A fast whoosh of many paper talismans fluttering past from right to left, ending in one heavy wooden seal stamp slamming down with a short bright mystical ring, eastern fantasy, instant attack, short reverb tail, 1.2 seconds` |
| `phu_ult_kim` | 0,5–0,8 s | Tuyệt Kỹ: nhịp hệ Kim | tiếng kim loại ngân sắc | `metal ring burst` | slash | `Sharp ringing metal burst, bright and clean, 0.6 seconds` |
| `phu_ult_moc` | 0,5–0,8 s | Tuyệt Kỹ: nhịp hệ Mộc | gỗ gõ trầm, lá rào rào | `wood knock leaves` | heal | `Deep wooden knock with a rush of rustling leaves, 0.6 seconds` |
| `phu_ult_thuy` | 0,5–0,8 s | Tuyệt Kỹ: nhịp hệ Thủy | sóng nước vỗ, có tiếng bọt | `water splash wave` | magnet | `A wave of water surging and splashing, 0.6 seconds` |
| `phu_ult_hoa` | 0,5–0,8 s | Tuyệt Kỹ: nhịp hệ Hỏa | lửa bùng phụt | `fire burst whoosh` | shoot | `A burst of flame roaring up, 0.6 seconds` |
| `phu_ult_tho` | 0,5–0,8 s | Tuyệt Kỹ: nhịp hệ Thổ | đất rung ầm ngắn | `earth rumble thump` | impact | `A heavy earth thump with a short rumble, 0.6 seconds` |
| `phu_ult_no` | 1,5–2,5 s | Tuyệt Kỹ: năm hệ hợp lại nổ cuối. Phát chồng với `thunder` | nổ cực lớn, có tiếng ngân của cả năm hệ | `huge magic explosion`, `epic blast` | bossdie | `Five elemental energies merging into one massive explosion, deep boom with fire roar, stone crack and a bright ringing tail, epic, 2 seconds` |

Lưu ý:
- `phu_hoa` và `phu_van_bay` phát rất dày: chọn tiếng ngắn, nhẹ, không chói.
- Năm tiếng `phu_ult_*` phát cách nhau 0,5 giây theo thứ tự Kim, Mộc, Thủy, Hỏa, Thổ. Nên cùng độ dài và cùng độ to, đầu tiếng gọn.
- `phu_bao_no` và `phu_diet_no` đều là nổ lửa: `phu_diet_no` phải nặng và dài hơn rõ.

## Ma Tu

Chất chung: máu, ma khí, tiếng trầm ướt, tiếng thì thầm và gió âm. Nặng và tối hơn Kiếm Tu. Tránh tiếng quái vật kiểu phim kinh dị la hét, tránh tiếng điện tử.

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|
| `ma_trao` | 0,2–0,3 s | Huyết Trảo, đòn thường, rất thường xuyên | móng vuốt cào xé, hơi ướt | `claw swipe`, `flesh slash short` | slash | `Short vicious claw swipe tearing through the air, sharp scratch with a slightly wet edge, dry, close, 0.25 seconds` |
| `ma_viem` | 0,2–0,35 s | Ma Viêm phóng lửa tím | lửa ma phụt ra, tiếng gió âm u | `dark fire whoosh`, `cursed flame` | shoot | `Dark purple cursed flame shooting out, short hollow fire whoosh with an eerie low undertone, 0.3 seconds` |
| `ma_huyet_bao` | 0,5–0,8 s | Huyết Bạo nổ quanh người | máu nổ tung, trầm và ướt | `blood explosion`, `gore burst` | impact | `A burst of blood magic exploding outward, deep wet splattering boom, 0.6 seconds` |
| `ma_no_an` | 0,3–0,5 s | Huyết Nổ Ấn khắc ấn lên quái | tiếng ấn máu in xuống, có tiếng thì thầm ngắn | `dark rune mark`, `curse whisper` | không có, đang im | `A blood curse mark stamped on a target, soft low thump with a brief ghostly whisper, 0.4 seconds` |
| `ma_no_an_no` | 0,3–0,5 s | ấn Huyết Nổ Ấn kích nổ | tiếng nổ máu nhỏ, gọn | `small blood pop`, `wet burst` | impact | `Small wet blood burst popping, short and punchy, 0.4 seconds` |
| `ma_huyet_tran` | 1–1,5 s | Huyết Trận mở trận máu dưới đất | trận máu lan ra, ù ù và sôi lục bục | `blood pool bubbling`, `dark ritual hum` | không có, đang im | `A blood ritual circle spreading on the ground, low ominous hum with thick bubbling liquid, 1.2 seconds` |
| `ma_huyet_phun` | 0,4–0,6 s | Ma Huyết Phún phun máu | tiếng phun mạnh, xối xả | `liquid spray burst`, `blood spray` | slash | `A powerful spray of blood bursting forward, forceful wet gushing whoosh, 0.5 seconds` |
| `ma_hoa` | 0,8–1,2 s | Ma Hóa bắt đầu biến thân | ma khí cuộn quanh, gầm trầm nhỏ | `demon transform`, `dark energy swirl growl` | magnet | `Dark energy swirling around a body as it transforms, low rumbling growl rising, menacing, 1 second` |
| `ma_hoa_no` | 0,6–0,9 s | Ma Hóa nổ ma khí | nổ ma khí trầm, có tiếng vọng | `dark explosion`, `demonic blast` | impact | `A blast of demonic energy, deep dark boom with a hollow echo, 0.8 seconds` |
| `ma_hon_doat` | 0,3–0,5 s | Hồn Đoạt chém quái | nhát chém kèm tiếng hồn bị giật ra | `soul rip`, `ghost slash` | slash | `A slash that rips the soul out, sharp cut followed by a short ghostly wail being torn away, 0.4 seconds` |
| `ma_hon_doat_no` | 0,4–0,6 s | phát cùng `ma_hon_doat` | phần nổ trầm của cú chém | `dark impact low` | impact | `Low dark impact thud with a short eerie reverb, no slash, 0.5 seconds` |
| `ma_oan_hon` | 0,4–0,6 s | Oán Hồn, oan hồn bốc lên từ xác quái | tiếng rên ma ngắn, gió âm thổi lên | `ghost whoosh`, `spirit moan short` | magnet, nhỏ | `A vengeful ghost rising from a corpse, short hollow moaning whoosh drifting upward, eerie but soft, 0.5 seconds` |
| `ma_ta_anh` | 0,2–0,3 s | Tà Ảnh, bóng phân thân phóng bóng đen | tiếng vút tối, như vải đen quất qua | `shadow whoosh`, `dark swish` | shoot, nhỏ | `A quick dark shadow bolt whooshing out, soft muffled swish like black cloth snapping, 0.25 seconds` |
| `ma_dao` | 1,5–2 s | Ma Đạo lên tầng | tiếng tim đập mạnh hai nhịp rồi ma khí bùng lên | `heartbeat heavy`, `dark power up` | breakthrough | `Two heavy heartbeats followed by a surge of dark energy rising, ominous power up, 1.8 seconds` |
| `ma_ult_cutin` | 1–1,3 s | Tuyệt Kỹ: bấm Space, dải chéo và tranh Ma Tu lao vào màn hình | luồng ma khí rít qua trầm và dày, chốt bằng một nhịp tim đập mạnh và tiếng vang tối | `dark whoosh`, `heartbeat impact`, `demonic cut in hit` | slash | `A fast dark rushing whoosh of demonic energy sweeping from right to left, ending in one heavy deep heartbeat thump layered with a short ominous low reverberating boom, dark eastern fantasy, no screams, instant attack, short reverb tail, 1.2 seconds` |
| `ma_ult_hoa` | 1–1,5 s | Tuyệt Kỹ: ngay lúc bấm | tiếng gầm của ma, vang trong hang | `demon roar`, `monster growl reverb` | breakthrough | `A demonic roar echoing in a cavern, deep guttural and powerful, 1.2 seconds` |
| `ma_ult_no` | 1,5–2,5 s | Tuyệt Kỹ: sóng ma khí bùng ra. Phát chồng với `thunder` | nổ trầm rất lớn, hút ngược rồi bung ra | `massive dark explosion`, `shockwave boom` | bossdie | `A massive shockwave of dark energy, reverse suck then a huge deep boom with rumbling tail, 2 seconds` |
| `ma_ult_than` | 1–1,5 s | Tuyệt Kỹ: hiện chân thân ma | lửa ma bùng quanh thân, tiếng thở nặng | `dark aura ignite`, `demon breath` | bossdie | `Dark flames igniting around a demon body, heavy roaring aura with a deep breath, 1.2 seconds` |

Lưu ý:
- `ma_trao` phát rất dày: chọn tiếng ngắn, không chói.
- `ma_oan_hon` có thể phát liên tục khi quái chết hàng loạt, game tự giãn cách 0,25 giây. Tiếng phải nhẹ.
- `ma_ult_no` và `ma_ult_than` phát gần như cùng lúc: `ma_ult_than` nên nhẹ hơn và không có tiếng nổ.
- `ma_no_an` và `ma_huyet_tran` chưa có tiếng tạm nên hiện đang im. Thêm file vào là có tiếng.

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
| `phat_ult_cutin` | 1–1,3 s | Tuyệt Kỹ: bấm Space, dải chéo và tranh Phật Tu lao vào màn hình | gió lướt qua mềm, chốt bằng một tiếng mõ gỗ gõ gọn và tiếng chuông chùa ngân ấm ngắn | `temple bell hit`, `wooden fish knock`, `anime cut in whoosh` | slash | `A fast soft whoosh sweeping from right to left, ending in one crisp wooden temple block knock layered with a short warm bronze temple bell ring, calm sacred eastern fantasy, instant attack, short reverb tail, 1.2 seconds` |
| `phat_dai_chuong` | 1,5–2,5 s | Tuyệt Kỹ: mỗi lần chuông lớn ngân, 9 lần liền | chuông chùa lớn, tiếng boong trầm và dày | `temple bell large`, `buddhist bell strike deep` | magnet | `Single strike of a giant buddhist temple bell with a wooden log, deep thick booming tone, rich low resonance, clean instant attack, natural decay, 2 seconds` |
| `phat_do_hoa` | 2–3 s | Tuyệt Kỹ: tiếng ngân cuối, quái hóa tượng | hợp xướng ngân "ôm" sáng dần, kèm tiếng chuông cao | `choir swell holy`, `om chant reverb` | bossdie | `Sacred choir swelling into a bright sustained om chord, shimmering high temple bells on top, warm and uplifting, rises then fades out gently, 2.5 seconds` |

Lưu ý:
- `phat_truong` và `phat_mo` phát rất dày: chọn tiếng ngắn, nhẹ, không chói, nghe 100 lần không mệt.
- `phat_dai_chuong` phát 9 lần cách nhau 0,33 giây: phần ngân dài sẽ chồng lên nhau, nên đầu tiếng phải gọn.
- `phat_chuong` và `phat_dai_chuong` cần khác nhau rõ: chuông nhỏ cao và trong, chuông lớn trầm và dày.

## Thi Tu

Chất chung: gỗ mục, chuông đồng nhỏ khô, đất đá, tiếng khò khè trầm. Rùng rợn nhưng không máu me. Tránh tiếng zombie phim Mỹ, tiếng hét, tiếng xé thịt.

| File | Dài | Phát khi | Nghe như | Từ khóa tìm | Đang dùng tạm | Prompt tạo bằng AI |
|---|---|---|---|---|---|---|
| `thi_tuyen` | 0,1–0,2 s | Câu Thi Tuyến, đòn thường, rất thường xuyên | tiếng dây quất vút rồi tách gọn | `whip crack light`, `string snap`, `rope lash` | slash | `Very short light lash of a thin taut string snapping through the air, quick whip swish ending in a soft dry snap, close, no reverb, 0.15 seconds` |
| `thi_day` | 0,4–0,6 s | thi binh đứng dậy | đất nứt lách tách rồi một luồng lửa ma phụt lên | `ground crack magic rise`, `ghost fire whoosh short` | magnet | `Dry earth cracking softly followed by a short rising whoosh of ghostly fire, eerie but gentle, no voices, 0.5 seconds` |
| `thi_can` | dưới 0,15 s | thi binh cắn, phát rất dày | tiếng ngoạm khô, gọn | `bite snap short`, `jaw snap` | hit | `Single quick dry jaw snap, short muted bite, no gore, no squish, very short, 0.1 seconds` |
| `thi_bao` | 0,4–0,6 s | Thi Bạo, thi binh nổ, Tuyệt Kỹ hết giờ | tiếng nổ bụp trầm kèm khí phụt | `muffled explosion gas`, `magic smoke burst` | impact | `Muffled low magical burst releasing a puff of hissing smoke, soft boom, no gore, 0.5 seconds` |
| `thi_linh` | 0,8–1,2 s | Dẫn Thi Linh lắc chuông | chuông đồng nhỏ lắc leng keng vài nhịp | `hand bell shake`, `small bell ring rhythmic` | phat_chuong | `A small bronze taoist hand bell shaken three times in a quick rhythm, dry metallic ringing, slightly eerie, short decay, 1 second` |
| `thi_hoan` | 0,3–0,5 s | Hoán Thi Thuật đổi chỗ | tiếng hút gió ngược rồi bụp nhẹ | `teleport swap whoosh`, `reverse whoosh pop` | magnet | `Quick reverse whoosh sucking inward followed by a soft hollow pop, dark magical swap, 0.4 seconds` |
| `thi_quan` | 0,6–0,9 s | đặt Dưỡng Thi Quan | quan tài gỗ nặng dộng xuống đất | `wooden coffin thud`, `heavy wood drop` | impact | `Heavy wooden coffin dropped upright onto dirt ground, deep hollow wooden thud with a short creak, 0.8 seconds` |
| `thi_dong` | 0,5–0,8 s | ghép Đồng Giáp Thi | tiếng kim loại đồng đập vào nhau, nặng | `metal armor clank heavy`, `bronze plates` | impact | `Several heavy bronze plates slamming together into armor, dull metallic clank with a short low ring, 0.6 seconds` |
| `thi_am_khi` | 0,8–1,2 s | Âm Khí Quán Thể hút máu | luồng khí lạnh hút vào, có tiếng thở dài | `dark energy absorb`, `cold wind inhale` | heal | `Cold ghostly wind being drawn inward in a smooth swell, with a faint low sigh at the end, dark and calm, 1 second` |
| `thi_trieu` | 0,8–1,2 s | Thi Triều, đất nứt | đất nứt răng rắc, đá vụn lăn | `ground crack rumble`, `earth break` | impact | `Ground cracking open with a deep rumble and crumbling dirt and pebbles, short and heavy, 1 second` |
| `thi_ult_cutin` | 1–1,3 s | Tuyệt Kỹ: bấm Space, dải chéo và tranh Thi Tu lao vào màn hình | vút gió mạnh lướt ngang, chốt bằng một tiếng chuông đồng ngân trong và tiếng chiêng trầm | `anime cut in whoosh`, `swoosh impact gong`, `dramatic transition hit` | slash | `A fast sharp whoosh sweeping across from right to left, ending in a single bright bronze hand bell ring layered over a deep low gong hit, dark eastern fantasy, instant attack, short reverb tail, 1.2 seconds` |
| `thi_ult_roi` | 1–1,5 s | Tuyệt Kỹ: quan tài rơi cắm xuống | nhiều quan tài gỗ dộng xuống gần như cùng lúc | `many wooden impacts`, `heavy wood crash` | impact | `A rapid volley of a dozen heavy wooden coffins slamming into the ground almost at once, deep hollow thuds with dust and a short rumble, 1.2 seconds` |
| `thi_ult_mo` | 1,5–2,5 s | Tuyệt Kỹ: nắp bật ra, thi binh đứng dậy | nắp gỗ bật kẽo kẹt, rồi tiếng khò trầm nhiều giọng dâng lên | `coffin lid creak open`, `undead chorus groan` | breakthrough | `Many coffin lids creaking and bursting open together, followed by a low chorus of raspy undead breaths rising in a dark swell, eerie, no screams, 2 seconds` |

Lưu ý:
- `thi_tuyen` và `thi_can` phát rất dày: chọn tiếng ngắn, khô, nhỏ. Code đã giãn cách 0,08 giây.
- `thi_day` phát mỗi lần dựng thi binh, có thể vài lần mỗi giây khi đông quái: tiếng phải nhẹ.
- `thi_ult_cutin` phát ngay khi bấm, khoảng 1,1 giây sau tới `thi_linh` lắc chuông: đuôi tiếng nên tắt trong 1,3 giây.
- `thi_ult_roi` và `thi_ult_mo` cách nhau 0,5 giây: đuôi tiếng rơi nên tắt nhanh.
