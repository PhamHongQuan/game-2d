import type { SkillDef } from './SkillBase';
import { PhiKiem, KiemKhi, HoThe, VanKiem, LoiKiem, KiemVuc, KiemHa, HuyetKiem, DoanHon, ThoiKhong } from './SkillsKiem';
import { HoaPhu, HanBangPhu, BatQuaiPhuTran, ThoPhuTran, DocPhu, KimQuangBaoPhu, VanPhuTePhat, ThaiHuPhu, BaoPhu, DietVuongPhu } from './SkillsPhu';
import { HuyetTrao, MaViem, HuyetBao, OanHon, HuyetNoAn, HuyetTran, TaAnh, MaHuyetPhun, MaHoa, HonDoat } from './SkillsMa';
import { ThienTruong, SuTuHong, TrangHat, MoTung, PhatThuAn, KimCangXu, LienHoaToa, DuAm, CongMinhChung, DaiBiChu } from './SkillsPhat';
import { CauThiTuyen, KhoiThi, ThiBao, DanThiLinh, HoanThiThuat, MacDauTuyen, ThiDocVu, DuongThiQuan, DongGiapThi, AmKhiQuanThe, ThiTrieu } from './SkillsThi';

// logic chiêu: SkillBase.ts (lớp gốc, hàm dùng chung), SkillsKiem.ts, SkillsPhu.ts, SkillsMa.ts
export { Skill, skillGlyph, skillIcon, rollDamage } from './SkillBase';
export type { SkillDef } from './SkillBase';
export { maDeathQueue, maSkillFx } from './SkillsMa';
export { PHAT, phatDecoys, phatReset, phatWave, phatRing, isDinh, drawBell, DECOY_R2, PHAT_GOLD, PHAT_BRONZE, PHAT_LIGHT } from './SkillsPhat';
export type { PhatDecoy } from './SkillsPhat';
export { THI, thiBodies, thiLure, thiMark, thiReset, thiOnKill, thiRaise, thiBlast, thiSave, thiLoad, THI_GREEN, THI_DARK, COFFIN, THI_BINH, drawThiBinh, THI_BELL, drawHandBell, drawChime } from './SkillsThi';

const KT = ['kiem_tu'];
const PT = ['phu_tu'];
const MT = ['ma_tu'];
const BT = ['phat_tu'];
const TT = ['thi_tu'];

export const SKILLS: SkillDef[] = [
    // --- Chủ động: Kiếm Tu ---
    {
        id: 'phi_kiem', name: 'Phi Kiếm', short: 'PK', kind: 'active', maxLevel: 6, color: '#7fc8ff', chars: KT,
        desc: ['Đánh thường. Phóng phi kiếm vào kẻ địch gần nhất.', '+Sát thương, hồi chiêu nhanh hơn.', '+1 phi kiếm.', 'Phi kiếm xuyên thêm 1 mục tiêu.', '+1 phi kiếm.', 'Xuyên thêm 1 mục tiêu, sát thương tăng mạnh.'],
        make: (d) => new PhiKiem(d),
    },
    {
        id: 'kiem_khi', name: 'Kiếm Khí Trảm', short: 'KK', kind: 'active', maxLevel: 6, color: '#dff4ff', chars: KT,
        desc: ['Chém một đường kiếm khí hình bán nguyệt, đẩy lùi kẻ địch.', '+Sát thương, +phạm vi.', '+Sát thương, hồi chiêu nhanh hơn.', 'Chém đồng thời 2 hướng.', '+Sát thương, +phạm vi.', 'Chém đồng thời 3 hướng.'],
        make: (d) => new KiemKhi(d),
    },
    {
        id: 'ho_the', name: 'Hộ Thể Kiếm Trận', short: 'HT', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: KT,
        desc: ['2 thanh kiếm bay vòng quanh thân, lần lượt phóng vào kẻ địch rồi nổ. Kiếm đã phóng cần thời gian để mọc lại.', '+1 kiếm, +sát thương nổ, kiếm mọc lại nhanh hơn.', '+1 kiếm, kiếm mọc lại nhanh hơn.', '+1 kiếm, +phạm vi nổ, kiếm mọc lại nhanh hơn.', '+1 kiếm, +sát thương nổ, kiếm mọc lại nhanh hơn.', '+1 kiếm, phóng dồn dập hơn, kiếm mọc lại nhanh hơn.'],
        make: (d) => new HoThe(d),
    },
    {
        id: 'van_kiem', name: 'Thiên Kiếm Phá Không', short: 'TK', kind: 'active', maxLevel: 6, color: '#9fd8ff', chars: KT,
        desc: ['Triệu hồi 3 cự kiếm từ trời giáng xuống, nổ diện rộng.', '+1 cự kiếm, +sát thương.', '+1 cự kiếm, hồi chiêu nhanh hơn.', '+1 cự kiếm, +sát thương.', '+1 cự kiếm, +phạm vi nổ.', '+1 cự kiếm, sát thương tăng mạnh.'],
        make: (d) => new VanKiem(d),
    },
    {
        id: 'loi_kiem', name: 'Thiên Lôi Kiếm Quyết', short: 'LK', kind: 'active', maxLevel: 6, color: '#a8d8ff', chars: KT,
        desc: ['Dẫn thiên lôi vào kiếm, sét lan qua 3 kẻ địch.', '+1 lần lan, lan xa hơn, +sát thương.', '+1 lần lan, hồi chiêu nhanh hơn.', 'Thiên lôi giáng 2 đạo cùng lúc.', '+1 lần lan, +sát thương.', 'Thiên lôi giáng 3 đạo cùng lúc.'],
        make: (d) => new LoiKiem(d),
    },
    {
        id: 'kiem_vuc', name: 'Kiếm Vực', short: 'KV', kind: 'active', maxLevel: 6, color: '#7fc8ff', chars: KT,
        desc: ['Mở kiếm vực quanh thân, liên tục gây sát thương và làm chậm kẻ địch.', '+Phạm vi, +sát thương.', '+Phạm vi, làm chậm mạnh hơn.', '+Phạm vi, +sát thương.', '+Phạm vi, +sát thương.', 'Kiếm vực đại thành: sát thương tăng mạnh.'],
        make: (d) => new KiemVuc(d),
    },
    {
        id: 'kiem_ha', name: 'Kiếm Hà Liệt Diễm', short: 'KH', kind: 'active', maxLevel: 6, color: '#ff9a5a', chars: KT,
        desc: ['Phóng dải kiếm hoả về phía kẻ địch gần nhất, xuyên qua mọi thứ.', '+Sát thương, dải kiếm dài hơn.', '+1 dải kiếm, hồi chiêu nhanh hơn.', '+Sát thương, dải kiếm rộng hơn.', 'Hồi chiêu nhanh hơn, dải kiếm dài hơn.', '+1 dải kiếm, +sát thương, hồi chiêu nhanh hơn.'],
        make: (d) => new KiemHa(d),
    },
    {
        id: 'huyet_kiem', name: 'Huyết Kiếm Ấn', short: 'HK', kind: 'active', maxLevel: 6, color: '#e0506a', chars: KT,
        desc: ['Đánh dấu kẻ địch gần nhất, liên tục rút máu của nó về mình.', '+Sát thương, +hồi máu.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +hồi máu.', 'Thời gian hút máu dài hơn.', 'Huyết kiếm đại thành: hồi máu tăng mạnh.'],
        make: (d) => new HuyetKiem(d),
    },
    {
        id: 'doan_hon', name: 'Đoạn Hồn Kiếm', short: 'DH', kind: 'active', maxLevel: 6, color: '#c9a0ff', chars: KT,
        desc: ['Chờ 1,2 giây rồi chém kẻ địch nhiều máu nhất trong tầm. Sát thương tính theo % sinh lực tối đa của nó. Yêu Vương mất tối đa 18% sinh lực mỗi nhát.', '+% sát thương.', '+tầm định vị.', '+% sát thương.', 'Hồi chiêu nhanh hơn.', 'Đoạn hồn đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new DoanHon(d),
    },
    {
        id: 'thoi_khong', name: 'Thời Không Đình Trệ', short: 'TK', kind: 'active', maxLevel: 6, color: '#8fd3ff', chars: KT,
        desc: ['Khi bị 3 kẻ địch trở lên vây quanh, đóng băng chúng một lúc. Không tác dụng lên Yêu Vương.', '+Phạm vi, đóng băng lâu hơn.', 'Hồi chiêu nhanh hơn.', '+Phạm vi, +sát thương.', 'Đóng băng lâu hơn.', 'Thời không đại thành: hồi chiêu nhanh hơn nhiều.'],
        make: (d) => new ThoiKhong(d),
    },
    {
        id: 'phan_kiem', name: 'Phân Kiếm Thuật', short: 'PH', kind: 'passive', maxLevel: 2, color: '#b8e2ff', chars: KT,
        desc: ['+1 phi kiếm / cự kiếm / kiếm hộ thể.', '+1 nữa.'],
        apply: (s, lv) => { s.projBonus += lv; },
    },

    // --- Chủ động: Phù Tu ---
    {
        id: 'hoa_phu', name: 'Hoả Phù', short: 'HP', kind: 'active', maxLevel: 6, color: '#ff8a4a', chars: PT,
        desc: ['Đánh thường tầm xa. Ném phù hoả vào kẻ địch gần nhất, nổ nhỏ, gây cháy và gắn 1 Phù Ấn.', '+Sát thương, +bán kính nổ, hồi chiêu nhanh hơn.', 'Ném thêm 1 lá phù vào mục tiêu khác.', '+Sát thương cháy, hồi chiêu nhanh hơn.', 'Ném thêm 1 lá phù.', 'Hoả phù đại thành: nổ lớn hơn, cháy lâu hơn, hồi chiêu nhanh hơn.'],
        make: (d) => new HoaPhu(d),
    },
    {
        id: 'bang_phong_phu', name: 'Hàn Băng Phù', short: 'BP', kind: 'active', maxLevel: 6, color: '#8fd3ff', chars: PT,
        desc: ['Nổ hàn băng giữa đám đông, đóng băng quái thường. Mỗi Phù Ấn trên mục tiêu làm nổ mạnh hơn, nổ xong ấn mất.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn.', '+Sát thương theo mỗi Phù Ấn.', '+Bán kính, đóng băng lâu hơn.', 'Hàn băng đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new HanBangPhu(d),
    },
    {
        id: 'bat_quai_phu_tran', name: 'Bát Quái Phù Trận', short: 'BQ', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: PT,
        desc: ['Mở trận bát quái đi theo người. Mỗi nhịp gây sát thương, gắn Phù Ấn và hồi máu. Tan trận thì nổ.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn, trận kéo dài lâu hơn.', '+Sát thương, +hồi máu.', '+Bán kính, làm chậm kẻ địch trong trận.', 'Bát quái đại thành: trận kéo dài lâu hơn, nổ tan mạnh hơn.'],
        make: (d) => new BatQuaiPhuTran(d),
    },
    {
        id: 'tho_phu_tran', name: 'Thổ Phù Trấn', short: 'TH', kind: 'active', maxLevel: 6, color: '#d8a05a', chars: PT,
        desc: ['Đặt bẫy phù dưới đất. Quái giẫm vào hoặc sau 4 giây thì đất đá trồi lên, đánh mạnh và hất lùi.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +bán kính.', 'Bẫy gắn thêm Phù Ấn.', 'Thổ phù đại thành: đặt thêm 1 bẫy.'],
        make: (d) => new ThoPhuTran(d),
    },
    {
        id: 'moc_phu_hoi_xuan', name: 'Mộc Phù Hồi Xuân', short: 'DP', kind: 'active', maxLevel: 6, color: '#6fe39a', chars: PT,
        desc: ['Gieo độc lên mục tiêu. Mỗi nhịp độc gây sát thương và hồi máu cho mình. Nạn nhân chết thì độc lan sang con khác.', '+Sát thương, +hồi máu.', 'Hồi chiêu nhanh hơn.', 'Độc lan sang nhiều mục tiêu hơn.', '+Sát thương, +hồi máu.', 'Mộc phù đại thành: độc lan mạnh hơn, hút sinh lực mạnh hơn.'],
        make: (d) => new DocPhu(d),
    },
    {
        id: 'kim_quang_phu', name: 'Kim Quang Bạo Phù', short: 'KQ', kind: 'active', maxLevel: 6, color: '#ffe28a', chars: PT,
        desc: ['Nổ kim quang giữa cụm quái. Kích nổ Phù Ấn để đánh mạnh hơn.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn.', '+Sát thương theo mỗi Phù Ấn.', '+Bán kính, +sát thương.', 'Kim quang đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new KimQuangBaoPhu(d),
    },
    {
        id: 'van_phu_te_phat', name: 'Vạn Phù Tề Phát', short: 'VP', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: PT,
        desc: ['Phù bay lên xếp quạt trên đầu rồi lần lượt lao vào kẻ địch, mỗi lá nổ nhỏ và gắn Phù Ấn.', '+Sát thương, +phạm vi nổ.', 'Thêm 1 lá phù.', 'Hồi chiêu nhanh hơn, +sát thương.', 'Thêm 1 lá phù, +phạm vi nổ.', 'Vạn phù đại thành: thêm 2 lá, sát thương tăng mạnh.'],
        make: (d) => new VanPhuTePhat(d),
    },
    {
        id: 'thai_hu_phu', name: 'Thái Hư Phù', short: 'HH', kind: 'active', maxLevel: 6, color: '#c8a0f0', chars: PT,
        desc: ['Mở xoáy thái hư hút kẻ địch vào giữa, gây sát thương theo nhịp. Hết giờ thì nổ và gắn Phù Ấn.', '+Bán kính, +sát thương.', 'Hồi chiêu nhanh hơn, hút mạnh hơn.', 'Vòng xoáy kéo dài lâu hơn.', '+Bán kính, +sát thương.', 'Thái hư đại thành: nổ tan mạnh hơn nhiều khi kết thúc.'],
        make: (d) => new ThaiHuPhu(d),
    },
    {
        id: 'bao_phu', name: 'Bạo Phù', short: 'BA', kind: 'active', maxLevel: 6, color: '#ff6a5a', chars: PT,
        desc: ['Gắn 2 Phù Ấn lên kẻ địch, 1,2 giây sau thì nổ lan. Nhiều ấn thì nổ mạnh.', '+Sát thương, +bán kính nổ.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +bán kính nổ.', 'Nếu mục tiêu chết trước, phù nổ sớm và mạnh hơn.', 'Bạo phù đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new BaoPhu(d),
    },
    {
        id: 'diet_vuong_phu', name: 'Diệt Vương Phù', short: 'DV', kind: 'active', maxLevel: 6, color: '#ff7a3a', chars: PT,
        desc: ['Phóng một lá phù truy mệnh, nhắm Yêu Vương trước. Đánh một mục tiêu, sát thương tính theo sinh lực của nó.', 'Sát thương tăng, gắn thêm Phù Ấn.', 'Hồi chiêu nhanh hơn, sát thương tăng.', 'Sát thương theo sinh lực mục tiêu tăng.', 'Hồi chiêu nhanh hơn, sát thương tăng.', 'Diệt vương đại thành: một lá phù bóc tối đa 5% sinh lực Yêu Vương.'],
        make: (d) => new DietVuongPhu(d),
    },
    {
        id: 'ngu_hanh_tuong_sinh', name: 'Ngũ Hành Tương Sinh', short: 'NH', kind: 'passive', maxLevel: 5, color: '#8affc8', chars: PT,
        desc: ['+7% phạm vi chiêu, +5% sát thương, hồi 0,35 máu mỗi giây.', '+7% phạm vi, +5% sát thương, +0,35 hồi máu.', '+7% phạm vi, +5% sát thương, +0,35 hồi máu.', '+7% phạm vi, +5% sát thương, +0,35 hồi máu.', '+7% phạm vi, +5% sát thương, +0,35 hồi máu.'],
        apply: (s, lv) => { s.areaMult *= 1 + 0.07 * lv; s.dmgMult *= 1 + 0.05 * lv; s.regen += 0.35 * lv; },
    },

    // --- Chủ động: Ma Tu ---
    {
        id: 'huyet_trao', name: 'Huyết Trảo', short: 'HT', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Quạt móng vuốt cận chiến tầm rộng, mỗi lần trúng hồi máu.', '+Sát thương, hồi máu.', '+Sát thương, +tầm đánh.', '+Sát thương, hồi chiêu nhanh hơn.', 'Chém đồng thời 2 hướng.', '+Sát thương, hồi máu tăng mạnh.'],
        make: (d) => new HuyetTrao(d),
    },
    {
        id: 'ma_viem', name: 'Ma Viêm', short: 'MV', kind: 'active', maxLevel: 6, color: '#b050e0', chars: MT,
        desc: ['Phóng cầu lửa tà khí, tạo vùng lửa nguyền gây sát thương liên tục.', '+Sát thương, vùng lửa rộng hơn.', '+1 cầu lửa.', '+Sát thương, vùng lửa lâu hơn.', '+1 cầu lửa.', 'Sát thương tăng mạnh, vùng lửa rộng.'],
        make: (d) => new MaViem(d),
    },
    {
        id: 'huyet_bao', name: 'Huyết Bạo', short: 'HB', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Đốt 10% sinh lực, nổ quanh người. Chỉ dùng được khi còn trên 60% sinh lực.', '+Sát thương, +phạm vi.', '+Sát thương, hồi chiêu nhanh hơn.', '+Phạm vi lớn, sát thương mạnh.', '+Sát thương, hồi chiêu nhanh hơn.', '+Sát thương lớn, +phạm vi.'],
        make: (d) => new HuyetBao(d),
    },
    {
        id: 'oan_hon', name: 'Oán Hồn', short: 'OH', kind: 'active', maxLevel: 6, color: '#e0a0ff', chars: MT,
        desc: ['Quái chết sinh oán hồn tấn công kẻ địch khác.', '+Sát thương, +số oán hồn.', '+Sát thương, oán hồn nhanh hơn.', '+Số oán hồn tối đa.', '+Sát thương, oán hồn xa hơn.', '+Sát thương lớn, +số oán hồn.'],
        make: (d) => new OanHon(d),
    },
    {
        id: 'huyet_no_an', name: 'Huyết Nổ Ấn', short: 'HN', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Đánh dấu kẻ địch, chết thì nổ dây chuyền.', '+Sát thương nổ, +số dấu.', '+Phạm vi nổ, hồi chiêu nhanh hơn.', '+Sát thương, +số dấu.', '+Phạm vi nổ rộng.', '+Sát thương nổ lớn, +số dấu.'],
        make: (d) => new HuyetNoAn(d),
    },
    {
        id: 'huyet_tran', name: 'Huyết Trận', short: 'HX', kind: 'active', maxLevel: 6, color: '#aa2244', chars: MT,
        desc: ['Đặt vòng trận huyết, giữ chân quái và hồi máu cho Ma Tu bên trong.', '+Phạm vi, +sát thương.', '+Hồi máu, trận lâu hơn.', '+Phạm vi, sát thương mạnh hơn.', '+Hồi máu, hồi chiêu nhanh hơn.', '+Phạm vi, +sát thương, +hồi máu.'],
        make: (d) => new HuyetTran(d),
    },
    {
        id: 'ta_anh', name: 'Tà Ảnh', short: 'TA', kind: 'active', maxLevel: 6, color: '#3a1050', chars: MT,
        desc: ['Phân thân bóng tối đánh theo đòn thường, bằng 60% sát thương.', '+Sát thương, bắn nhanh hơn.', '+Sát thương phân thân.', '+1 đạn phân thân.', '+Sát thương, bắn nhanh hơn.', '+Sát thương, bắn nhanh hơn nhiều.'],
        make: (d) => new TaAnh(d),
    },
    {
        id: 'ma_huyet_phun', name: 'Ma Huyết Phún', short: 'MP', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Phun máu hình nón, nguyền rủa kẻ địch trúng chiêu.', '+Sát thương, +phạm vi.', '+Sát thương, nguyền lâu hơn.', '+Phạm vi, hồi chiêu nhanh hơn.', '+Sát thương, nguyền mạnh hơn.', '+Sát thương lớn, nguyền lây sang quái gần đó.'],
        make: (d) => new MaHuyetPhun(d),
    },
    {
        id: 'ma_hoa', name: 'Ma Hóa', short: 'MH', kind: 'active', maxLevel: 6, color: '#9a40c0', chars: MT,
        desc: ['Hoá ma, liên tục đánh quanh người và đốt sinh lực. Hết giờ thì nổ.', '+Sát thương, hoá ma lâu hơn.', '+Sát thương nổ, +phạm vi.', '+Sát thương, hoá ma lâu hơn.', '+Sát thương nổ, hồi chiêu nhanh hơn.', '+Sát thương lớn, nổ mạnh hơn nhiều.'],
        make: (d) => new MaHoa(d),
    },
    {
        id: 'hon_doat', name: 'Hồn Đoạt', short: 'HĐ', kind: 'active', maxLevel: 6, color: '#e0506a', chars: MT,
        desc: ['Giật hồn con mạnh nhất, sát thương tính theo sinh lực tối đa của nó. Giết được thì hồi máu.', '+Sát thương, hồi máu nhiều hơn.', 'Hồi chiêu nhanh hơn, +tầm.', '+Sát thương, ngưỡng hồn tàn tăng.', '+Sát thương, hồi chiêu nhanh hơn.', '+Sát thương lớn, +hồi máu, ngưỡng hồn tàn cao hơn.'],
        make: (d) => new HonDoat(d),
    },
    // --- Bị động: Ma Tu ---
    {
        id: 'ma_y', name: 'Ma Ý Thông Huyền', short: 'MY', kind: 'passive', maxLevel: 5, color: '#9a40c0', chars: MT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'no_ma', name: 'Nộ Ma', short: 'NM', kind: 'passive', maxLevel: 5, color: '#cc3355', chars: MT,
        desc: ['Hồi 0,5 máu mỗi giây, +3% bạo kích.', '+0,5 hồi máu, +3% bạo kích.', '+0,5 hồi máu, +3% bạo kích.', '+0,5 hồi máu, +3% bạo kích.', '+0,5 hồi máu, +3% bạo kích.'],
        apply: (s, lv) => { s.regen += 0.5 * lv; s.crit += 0.03 * lv; },
    },

    // --- Chủ động: Phật Tu ---
    {
        id: 'thien_truong', name: 'Thiền Trượng', short: 'TT', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: BT,
        desc: ['Đánh thường. Quét trượng trước mặt, mỗi quái trúng tích 1 Âm. Đủ Âm thì chuông ngân, đẩy ra vòng sóng. Quái dính 2 đợt sóng liền thì bị Định.', '+Sát thương, +sát thương sóng chuông.', 'Quét nhanh hơn, +tầm trượng.', '+Sát thương, +sát thương sóng chuông.', 'Quét nhanh hơn, +tầm trượng.', 'Cứ 4 nhát thì có 1 nhát xoay trượng quanh người.'],
        make: (d) => new ThienTruong(d),
    },
    {
        id: 'su_tu_hong', name: 'Sư Tử Hống', short: 'SH', kind: 'active', maxLevel: 6, color: '#ffb050', chars: BT,
        desc: ['Gầm về phía trước, hất lùi và làm choáng quái. Mỗi quái trúng tích 1 Âm.', '+Sát thương, tiếng gầm rộng hơn.', 'Hồi chiêu nhanh hơn, choáng lâu hơn.', '+Sát thương, gầm xa hơn.', '+Sát thương, tiếng gầm rộng hơn.', 'Tiếng gầm làm chuông ngân theo.'],
        make: (d) => new SuTuHong(d),
    },
    {
        id: 'trang_hat', name: 'Tràng Hạt', short: 'TH', kind: 'active', maxLevel: 6, color: '#b08860', chars: BT,
        desc: ['6 hạt tràng hạt bay quanh người, chạm quái gây sát thương. Chuông ngân thì hạt nổ, vài giây sau mọc lại.', '+1 hạt, +sát thương nổ.', '+1 hạt, hạt mọc lại nhanh hơn.', '+1 hạt, +sát thương.', '+1 hạt, +sát thương nổ.', '+2 hạt, nổ rộng hơn.'],
        make: (d) => new TrangHat(d),
    },
    {
        id: 'mo_tung', name: 'Mõ Tụng', short: 'MT', kind: 'active', maxLevel: 6, color: '#c8603a', chars: BT,
        desc: ['Mỗi giây gõ mõ một nhịp, gây sát thương nhẹ và làm chậm quái quanh người. Nhịp nào trúng quái thì tích 1 Âm.', '+Phạm vi, làm chậm mạnh hơn.', 'Gõ nhanh hơn.', '+Phạm vi, +sát thương.', 'Gõ nhanh hơn, làm chậm mạnh hơn.', '+Phạm vi, mỗi nhịp tích 2 Âm.'],
        make: (d) => new MoTung(d),
    },
    {
        id: 'phat_thu_an', name: 'Phật Thủ Ấn', short: 'PA', kind: 'active', maxLevel: 6, color: '#ffe28a', chars: BT,
        desc: ['Bàn tay vàng đè xuống chỗ quái đông nhất. Quái đang bị Định hoặc Yêu Vương đang bị Trấn nhận gấp đôi sát thương.', '+Sát thương.', 'Hồi chiêu nhanh hơn, tay to hơn.', '+Sát thương.', 'Hồi chiêu nhanh hơn, tay to hơn.', 'Đè 2 bàn tay mỗi lần.'],
        make: (d) => new PhatThuAn(d),
    },
    {
        id: 'kim_cang_xu', name: 'Kim Cang Xử', short: 'KX', kind: 'active', maxLevel: 6, color: '#e0b050', chars: BT,
        desc: ['Ném chày kim cang xuyên qua quái rồi bay về tay, trúng cả lượt đi lẫn lượt về. Chày về tới tay thì tích 2 Âm.', '+Sát thương, +tầm ném.', '+Sát thương, hồi chiêu nhanh hơn.', '+1 chày.', '+Sát thương, +tầm ném.', '+1 chày.'],
        make: (d) => new KimCangXu(d),
    },
    {
        id: 'lien_hoa_toa', name: 'Liên Hoa Tọa', short: 'LH', kind: 'active', maxLevel: 6, color: '#ffb0c8', chars: BT,
        desc: ['Mỗi lần chuông ngân, một đóa sen nở ở chỗ đang đứng, gây sát thương quái bên trong trong 4 giây.', '+Sát thương, sen to hơn.', 'Sen nở lâu hơn.', '+Sát thương, sen to hơn.', '+Sát thương.', 'Đứng trong sen thì sóng chuông +20% sát thương.'],
        make: (d) => new LienHoaToa(d),
    },
    {
        id: 'du_am', name: 'Dư Âm', short: 'DA', kind: 'active', maxLevel: 6, color: '#fff2b8', chars: BT,
        desc: ['Quái chết khi đang bị Định thì nổ ra một sóng nhỏ. Sóng này tính là một đợt sóng chuông.', '+Phạm vi nổ.', '+Sát thương.', '+Phạm vi nổ.', '+Sát thương.', '+Phạm vi nổ, +sát thương.'],
        make: (d) => new DuAm(d),
    },
    {
        id: 'cong_minh_chung', name: 'Cộng Minh Chung', short: 'CM', kind: 'active', maxLevel: 6, color: '#c08a28', chars: BT,
        desc: ['Đặt một chuông đồng xuống đất, tối đa 2 cái. Chuông chính ngân thì chuông đồng ngân theo.', '+Sát thương sóng chuông đồng.', 'Chuông đứng lâu hơn.', '+Sát thương sóng chuông đồng.', 'Đặt chuông nhanh hơn.', 'Tối đa 3 chuông.'],
        make: (d) => new CongMinhChung(d),
    },
    {
        id: 'dai_bi_chu', name: 'Đại Bi Chú', short: 'DB', kind: 'active', maxLevel: 6, color: '#e0c0ff', chars: BT,
        desc: ['Tụng chú 3 giây. Quái trong vùng bị chậm và nhận thêm 25% sát thương từ sóng chuông.', '+Vùng, +sát thương thêm.', 'Tụng lâu hơn.', '+Vùng, làm chậm mạnh hơn.', 'Tụng thường xuyên hơn.', '+Vùng, +sát thương thêm, tụng lâu hơn.'],
        make: (d) => new DaiBiChu(d),
    },
    // --- Bị động: Phật Tu ---
    {
        id: 'phat_y', name: 'Phật Ý Thông Huyền', short: 'PY', kind: 'passive', maxLevel: 5, color: '#ffd76a', chars: BT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'hong_chung_quyet', name: 'Hồng Chung Quyết', short: 'HC', kind: 'passive', maxLevel: 3, color: '#c08a28', chars: BT,
        desc: ['Chuông cần ít hơn 1 Âm, sóng rộng thêm 8%.', 'Bớt thêm 1 Âm, sóng rộng thêm 8%.', 'Bớt thêm 1 Âm, sóng rộng thêm 8%.'],
        apply: (s, lv) => { s.bellCut = (s.bellCut || 0) + lv; },
    },
    // --- Chủ động: Thi Tu ---
    {
        id: 'cau_thi_tuyen', name: 'Câu Thi Tuyến', short: 'CT', kind: 'active', maxLevel: 6, color: '#5a6a5a', chars: TT,
        desc: ['Đánh thường. Búng dây mực quất quái gần nhất. Quái chết khi còn vết mực thì đứng dậy làm thi binh.', '+Sát thương.', 'Quất nhanh hơn.', 'Dây nảy sang con thứ hai.', '+Sát thương, quất nhanh hơn.', 'Vết mực giữ lâu hơn, 8 giây.'],
        make: (d) => new CauThiTuyen(d),
    },
    {
        id: 'khoi_thi', name: 'Khởi Thi', short: 'KT', kind: 'active', maxLevel: 6, color: '#5ef0d0', chars: TT,
        desc: ['Đánh thức xác quái gần nhất thành thi binh, không cần vết mực.', '+Máu thi binh, hồi chiêu nhanh hơn.', 'Hồi chiêu nhanh hơn.', 'Mỗi lần dựng 2 xác.', '+Máu thi binh, hồi chiêu nhanh hơn.', 'Hồi chiêu nhanh hơn nhiều.'],
        make: (d) => new KhoiThi(d),
    },
    {
        id: 'thi_bao', name: 'Thi Bạo', short: 'TB', kind: 'active', maxLevel: 6, color: '#6f9a5a', chars: TT,
        desc: ['Thi binh yếu nhất đứng cạnh quái tự nổ, gây sát thương diện rộng.', '+Sát thương, +phạm vi.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +phạm vi.', 'Hồi chiêu nhanh hơn.', '+Sát thương lớn, +phạm vi.'],
        make: (d) => new ThiBao(d),
    },
    {
        id: 'dan_thi_linh', name: 'Dẫn Thi Linh', short: 'DL', kind: 'active', maxLevel: 6, color: '#c8b070', chars: TT,
        desc: ['Lắc chuông. Mọi thi binh dồn vào con quái nhiều máu nhất, cắn nhanh hơn 50% trong 3 giây.', 'Cắn nhanh hơn.', 'Hồi chiêu nhanh hơn.', 'Cắn nhanh hơn.', 'Hồi chiêu nhanh hơn.', 'Dồn lâu hơn, 4 giây.'],
        make: (d) => new DanThiLinh(d),
    },
    {
        id: 'hoan_thi', name: 'Hoán Thi Thuật', short: 'HT', kind: 'active', maxLevel: 6, color: '#7a9a8a', chars: TT,
        desc: ['Bị vây thì đổi chỗ với thi binh xa nhất, để lại xác giả hút quái.', '+Máu xác giả.', 'Hồi chiêu nhanh hơn.', 'Đổi xong 2 giây không nhận sát thương.', '+Máu xác giả, hồi chiêu nhanh hơn.', 'Xác giả nổ khi gục.'],
        make: (d) => new HoanThiThuat(d),
    },
    {
        id: 'muc_tuyen', name: 'Mặc Đẩu Tuyến', short: 'MĐ', kind: 'active', maxLevel: 6, color: '#5a5a66', chars: TT,
        desc: ['Dây mực nối các thi binh. Quái băng qua dây bị sát thương và chậm 30%.', '+Sát thương.', 'Chậm 40%.', '+Sát thương.', 'Dây cắt nhanh hơn.', '+Sát thương lớn.'],
        make: (d) => new MacDauTuyen(d),
    },
    {
        id: 'thi_doc_vu', name: 'Thi Độc Vụ', short: 'ĐV', kind: 'active', maxLevel: 6, color: '#7ab04a', chars: TT,
        desc: ['Thi binh tỏa khí độc, quái đứng sát bị trúng độc mỗi giây.', '+Sát thương, +vùng độc.', '+Sát thương, +vùng độc.', '+Sát thương, +vùng độc.', '+Sát thương, +vùng độc.', '+Sát thương, +vùng độc.'],
        make: (d) => new ThiDocVu(d),
    },
    {
        id: 'duong_thi_quan', name: 'Dưỡng Thi Quan', short: 'DQ', kind: 'active', maxLevel: 6, color: '#8a5a3a', chars: TT,
        desc: ['Đặt quan tài 6 giây. Thi binh đứng gần hồi 10% máu mỗi giây.', 'Hồi chiêu nhanh hơn.', 'Quan tài đứng 8 giây.', '+Vùng hồi máu.', 'Hồi chiêu nhanh hơn.', 'Thi binh trong vùng cắn mạnh hơn 30%.'],
        make: (d) => new DuongThiQuan(d),
    },
    {
        id: 'dong_giap', name: 'Đồng Giáp Thi', short: 'ĐG', kind: 'active', maxLevel: 6, color: '#c08a50', chars: TT,
        desc: ['Ghép 3 thi binh yếu nhất thành một Đồng Thi to, máu gộp lại tăng 50%. Đồng Thi kéo quái thường về phía nó.', '+Máu, +tầm kéo quái.', 'Hồi chiêu nhanh hơn.', '+Máu, +tầm kéo quái.', 'Hồi chiêu nhanh hơn.', '+Máu lớn, +tầm kéo quái.'],
        make: (d) => new DongGiapThi(d),
    },
    {
        id: 'am_khi', name: 'Âm Khí Quán Thể', short: 'ÂK', kind: 'active', maxLevel: 6, color: '#5aa08a', chars: TT,
        desc: ['Máu dưới 65% thì hút 20% máu mọi thi binh, mỗi thi binh hồi 2% sinh lực. Tối đa 30% mỗi lần.', '+Máu hồi.', 'Hồi chiêu nhanh hơn.', '+Máu hồi.', 'Hồi chiêu nhanh hơn.', '+Máu hồi, hồi chiêu nhanh hơn.'],
        make: (d) => new AmKhiQuanThe(d),
    },
    {
        id: 'thi_trieu', name: 'Thi Triều', short: 'TR', kind: 'active', maxLevel: 6, color: '#4a5a40', chars: TT,
        desc: ['Đất nứt, 4 thi binh tạm thời trồi lên cạnh quái gần nhất, đứng 5 giây.', '+1 thi binh.', 'Hồi chiêu nhanh hơn.', '+1 thi binh.', 'Hồi chiêu nhanh hơn.', '+1 thi binh, hồi chiêu nhanh hơn.'],
        make: (d) => new ThiTrieu(d),
    },
    // --- Bị động: Thi Tu ---
    {
        id: 'thi_y', name: 'Thi Ý Thông Huyền', short: 'TY', kind: 'passive', maxLevel: 5, color: '#5ef0d0', chars: TT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'thi_khi', name: 'Thi Khí Hộ Thân', short: 'TK', kind: 'passive', maxLevel: 5, color: '#6a8a6a', chars: TT,
        desc: ['Mỗi thi binh đang đứng giảm 1% sát thương nhận vào, tối đa 8%.', 'Tối đa 10%.', 'Tối đa 12%.', 'Tối đa 14%.', 'Tối đa 15%.'],
        apply: (s, lv) => { s.thiGuard = Math.min(0.15, 0.06 + 0.02 * lv); },
    },
    // --- Bị động: dùng chung ---
    {
        id: 'kim_cang', name: 'Kim Cang Bất Hoại Thể', short: 'KC', kind: 'passive', maxLevel: 5, color: '#e0b050',
        desc: ['+15% sinh lực tối đa, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.'],
        apply: (s, lv) => { s.maxHp *= 1 + 0.15 * lv; s.armor += lv; },
    },
    {
        id: 'truy_phong', name: 'Truy Phong Bộ', short: 'TP', kind: 'passive', maxLevel: 5, color: '#8affc8',
        desc: ['+8% tốc độ di chuyển.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.'],
        apply: (s, lv) => { s.speed *= 1 + 0.08 * lv; },
    },
    {
        id: 'kiem_y', name: 'Kiếm Ý Thông Huyền', short: 'KY', kind: 'passive', maxLevel: 5, color: '#ff8a6a', chars: KT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'phu_y', name: 'Phù Ý Thông Huyền', short: 'PY', kind: 'passive', maxLevel: 5, color: '#ffcf6a', chars: PT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'ngo_tinh', name: 'Ngộ Tính', short: 'NT', kind: 'passive', maxLevel: 5, color: '#c9a0ff',
        desc: ['+12% tu vi nhận được.', '+12% tu vi.', '+12% tu vi.', '+12% tu vi.', '+12% tu vi.'],
        apply: (s, lv) => { s.xpMult *= 1 + 0.12 * lv; },
    },
    {
        id: 'thanh_moc', name: 'Thanh Mộc Quyết', short: 'TM', kind: 'passive', maxLevel: 5, color: '#6fe39a',
        desc: ['Hồi 0,5 máu mỗi giây.', '+0,5 hồi máu/giây.', '+0,5 hồi máu/giây.', '+0,5 hồi máu/giây.', '+0,5 hồi máu/giây.'],
        apply: (s, lv) => { s.regen += 0.5 * lv; },
    },
    {
        id: 'than_thuc', name: 'Thần Thức', short: 'TT', kind: 'passive', maxLevel: 5, color: '#9fd8ff',
        desc: ['+25% bán kính thu linh thạch.', '+25% bán kính.', '+25% bán kính.', '+25% bán kính.', '+25% bán kính.'],
        apply: (s, lv) => { s.pickup *= 1 + 0.25 * lv; },
    },
    {
        id: 'tinh_tam', name: 'Tĩnh Tâm Quyết', short: 'TQ', kind: 'passive', maxLevel: 5, color: '#a0e8ff',
        desc: ['-7% thời gian hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.'],
        apply: (s, lv) => { s.cdMult *= 1 - 0.07 * lv; },
    },
    {
        id: 'phap_tuong', name: 'Pháp Tướng Thiên Địa', short: 'PT', kind: 'passive', maxLevel: 5, color: '#ffcf4a',
        // ponytail: passive nhân chung mọi chiêu, nên để nhỏ (4%/cấp) để nâng cấp phạm vi của từng chiêu vẫn đáng chọn
        desc: ['+4% phạm vi chiêu thức.', '+4% phạm vi.', '+4% phạm vi.', '+4% phạm vi.', '+4% phạm vi.'],
        apply: (s, lv) => { s.areaMult *= 1 + 0.04 * lv; },
    },
    {
        id: 'thien_nhan', name: 'Thiên Nhãn', short: 'TN', kind: 'passive', maxLevel: 5, color: '#ffe066',
        desc: ['+6% tỉ lệ bạo kích, bạo kích gây x2 sát thương.', '+6% bạo kích.', '+6% bạo kích.', '+6% bạo kích.', '+6% bạo kích.'],
        apply: (s, lv) => { s.crit += 0.06 * lv; },
    },
];

export function getSkillDef(id: string): SkillDef | null {
    for (const s of SKILLS) if (s.id === id) return s;
    return null;
}
