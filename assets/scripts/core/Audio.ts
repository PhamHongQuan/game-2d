import { Node, AudioSource, AudioClip, resources, input, Input } from 'cc';
import { Save } from './Save';

/**
 * Âm thanh: assets/resources/audio/{sfx,music}. Tiếng tự tổng hợp: tools/make_sfx.py (còn lại: Ninja Adventure, CC0).
 * [âm lượng gốc, khoảng cách tối thiểu giữa 2 lần phát (giây), tiếng thay thế khi chưa có file] — âm lượng đã được cân theo độ to thực của từng file.
 */
const SFX: { [name: string]: [number, number, string?] } = {
    shoot: [0.11, 0.09], // Sword2 — phi kiếm (rất thường xuyên nên nhỏ)
    slash: [0.90, 0.05], // Sword — kiếm khí
    thunder: [0.85, 0.45], // tiếng sấm tự tổng hợp (rắc + ầm ầm 1.7s) — Thiên Lôi Kiếm Quyết; giãn cách dài để khỏi chồng tiếng
    impact: [0.29, 0.06], // Explosion3 — vạn kiếm cắm xuống
    hit: [0.12, 0.05], // Hit — trúng quái
    kill: [0.27, 0.04], // Kill — quái chết
    gem: [0.07, 0.05], // Coin — nhặt linh thạch
    gold: [1.00, 0.05], // Gold1
    heal: [0.53, 0.10], // Bonus
    magnet: [0.32, 0.20], // Spirit
    hurt: [0.63, 0.20], // Hit4 — bị đánh
    levelup: [0.55, 0.20], // PowerUp1
    pick: [0.72, 0.10], // Accept — chọn công pháp
    click: [0.76, 0.05], // Menu9
    locked: [0.67, 0.10], // Cancel
    pause: [1.00, 0.10], // Menu7
    breakthrough: [1.00, 0.50], // Success3 — đột phá
    lightning: [0.39, 0.30], // Explosion2 — thiên lôi giáng khi đột phá
    boss: [0.83, 1.00], // Alert2
    tide: [0.53, 1.00], // Fire2
    tribulation: [0.83, 1.00], // Strange
    elitedie: [0.50, 0.10], // Explosion
    bossdie: [0.54, 0.50], // Explosion4
    orb: [0.15, 0.15], // Fireball — âm hồn bắn
    gameover: [1.00, 1.00], // GameOver
    // Phật Tu (art/SOUNDS.md): chưa có file thì phát tiếng cũ ở cột 3
    phat_truong: [0.90, 0.06, 'slash'],
    phat_chuong: [1.00, 0.15, 'magnet'],
    phat_chan: [1.00, 0.30, 'thunder'],
    phat_su_tu: [1.00, 0.50, 'thunder'],
    phat_mo: [0.60, 0.10, 'hit'],
    phat_hat: [1.00, 0.15, 'impact'],
    phat_thu: [1.00, 0.20, 'impact'],
    phat_xu: [0.50, 0.10, 'shoot'],
    phat_chu: [0.70, 1.00, 'heal'],
    phat_chuong_roi: [1.00, 0.50, 'impact'],
    phat_dai_chuong: [0.80, 0.90, 'magnet'],
    phat_do_hoa: [1.00, 1.00, 'bossdie'],
    thi_tuyen: [0.60, 0.08, 'slash'],
    thi_day: [0.70, 0.12, 'magnet'],
    thi_can: [0.40, 0.08, 'hit'],
    thi_bao: [1.00, 0.15, 'impact'],
    thi_linh: [0.60, 0.30, 'phat_chuong'],
    thi_hoan: [0.80, 0.30, 'magnet'],
    thi_quan: [0.90, 0.30, 'impact'],
    thi_dong: [1.00, 0.30, 'impact'],
    thi_am_khi: [0.80, 0.50, 'heal'],
    thi_trieu: [1.00, 0.30, 'impact'],
    thi_ult_roi: [1.00, 0.50, 'impact'],
    thi_ult_mo: [1.00, 1.00, 'breakthrough'],
    thi_ult_cutin: [0.90, 1.00, 'slash'],
    // Kiếm Tu (art/SOUNDS.md): âm lượng cân theo độ to file để ngang tiếng cũ ở cột 3
    kiem_phi: [0.45, 0.09, 'shoot'],
    kiem_khi: [0.35, 0.05, 'slash'],
    kiem_ho: [0.21, 0.10, 'shoot'],
    kiem_ho_no: [0.50, 0.08, 'impact'],
    kiem_thien: [0.20, 0.10, 'impact'],
    kiem_loi: [0.21, 0.45, 'thunder'],
    kiem_vuc: [0.20, 0.40],
    kiem_ha: [0.30, 0.15, 'shoot'],
    kiem_huyet_an: [0.70, 0.20, 'pick'],
    kiem_huyet_hut: [1.00, 0.12, 'heal'],
    kiem_doan_tu: [0.51, 0.30, 'magnet'],
    kiem_doan_tram: [0.50, 0.10, 'impact'],
    kiem_thoi_khong: [1.00, 0.50, 'magnet'],
    kiem_dao: [1.00, 0.50, 'breakthrough'],
    kiem_ult_cutin: [1.00, 1.00, 'slash'],
    phu_ult_cutin: [0.90, 1.00, 'slash'],
    ma_ult_cutin: [0.90, 1.00, 'slash'],
    phat_ult_cutin: [0.90, 1.00, 'slash'],
    // Tuyệt Kỹ Kiếm Tu: nâng tới mức to nhất chưa vỡ tiếng của từng file
    kiem_ult_rut: [1.00, 0.50, 'slash'],
    kiem_ult_phong: [2.00, 0.50, 'lightning'],
    kiem_ult_mua: [1.00, 0.07, 'impact'],
    kiem_ult_giang: [0.85, 0.50, 'slash'],
    kiem_ult_cham: [1.00, 1.00, 'bossdie'],
    // Phù Tu (art/SOUNDS.md): chưa có file thì phát tiếng cũ ở cột 3
    phu_hoa: [0.11, 0.09, 'shoot'],
    phu_bang: [0.32, 0.15, 'magnet'],
    phu_bat_quai: [0.32, 0.30, 'magnet'],
    phu_bat_quai_no: [0.29, 0.10, 'impact'],
    phu_tho: [0.32, 0.20, 'magnet'],
    phu_tho_no: [0.29, 0.10, 'impact'],
    phu_moc: [0.32, 0.20, 'magnet'],
    phu_kim_quang: [0.29, 0.10, 'impact'],
    phu_van_tu: [0.32, 0.30, 'magnet'],
    phu_van_bay: [0.11, 0.08, 'shoot'],
    phu_van_no: [0.29, 0.06, 'impact'],
    phu_thai_hu: [0.32, 0.30, 'magnet'],
    phu_bao_dan: [0.32, 0.15, 'magnet'],
    phu_bao_no: [0.29, 0.10, 'impact'],
    phu_diet_nem: [0.11, 0.20, 'shoot'],
    phu_diet_tran: [0.72, 0.20, 'pick'],
    phu_diet_no: [0.29, 0.20, 'impact'],
    phu_an: [1.00, 0.50, 'breakthrough'],
    // ngũ hành Tuyệt Kỹ Phù Tu: cân theo độ to thật của file. Trên 1 vẫn được vì Web Audio không chặn gain tiếng ngắn
    phu_ult_kim: [1.50, 0.20, 'slash'],
    phu_ult_moc: [1.00, 0.20, 'heal'],
    phu_ult_thuy: [2.80, 0.20, 'magnet'],
    phu_ult_hoa: [1.20, 0.20, 'shoot'],
    phu_ult_tho: [0.50, 0.20, 'impact'],
    phu_ult_no: [1.15, 1.00, 'bossdie'],
    // Ma Tu (art/SOUNDS.md): chưa có file thì phát tiếng cũ ở cột 3
    ma_trao: [0.90, 0.05, 'slash'],
    ma_viem: [0.11, 0.09, 'shoot'],
    ma_huyet_bao: [0.29, 0.10, 'impact'],
    ma_no_an: [0.50, 0.15],
    ma_no_an_no: [0.29, 0.08, 'impact'],
    ma_huyet_tran: [0.50, 0.50],
    ma_huyet_phun: [0.90, 0.10, 'slash'],
    ma_hoa: [0.32, 0.30, 'magnet'],
    ma_hoa_no: [0.29, 0.20, 'impact'],
    ma_hon_doat: [0.90, 0.10, 'slash'],
    ma_hon_doat_no: [0.29, 0.10, 'impact'],
    ma_oan_hon: [0.32, 0.25, 'magnet'],
    ma_ta_anh: [0.11, 0.30, 'shoot'],
    ma_dao: [1.00, 0.50, 'breakthrough'],
    ma_ult_hoa: [1.00, 0.50, 'breakthrough'],
    ma_ult_no: [0.54, 1.00, 'bossdie'],
    ma_ult_than: [0.54, 1.00, 'bossdie'],
    // linh thú (art/SOUNDS.md): tiếng gầm trong màn chen hình Tuyệt Kỹ và lúc mang ở Vạn Thú Các
    beast_thanh_long: [1.00, 1.00, 'thunder'],
    beast_bach_ho: [1.00, 1.00, 'phat_su_tu'],
    beast_chu_tuoc: [0.80, 1.00, 'tide'],
    beast_huyen_vu: [1.00, 1.00, 'phat_chan'],
    beast_ky_lan: [1.00, 1.00, 'breakthrough'],
    // đột phá cảnh giới, chung mọi nhân vật
    canh_gioi: [1.00, 0.50, 'breakthrough'],
    canh_gioi_loi: [1.00, 0.50, 'lightning'],
    canh_gioi_do_kiep: [1.00, 1.00],
};

const MUSIC_VOL = 0.45;

export class Audio {
    private static sfxSrc: AudioSource | null = null;
    private static musicSrc: AudioSource | null = null;
    private static clips: { [name: string]: AudioClip } = {};
    private static music: { [name: string]: AudioClip } = {};
    private static last: { [name: string]: number } = {};
    private static curMusic = '';
    private static wantMusic = '';
    private static musicPrev = 0.8; // âm lượng nhạc trước khi tắt bằng phím tắt
    private static sfxPrev = 1;

    /** gắn 1 lần vào node gốc (Canvas) — node này sống suốt game */
    static init(root: Node) {
        const n = new Node('Audio');
        n.parent = root;
        Audio.sfxSrc = n.addComponent(AudioSource);
        Audio.musicSrc = n.addComponent(AudioSource);
        Audio.musicSrc.loop = true;
        Audio.musicSrc.playOnAwake = false;
        Audio.sfxSrc.playOnAwake = false;
        // trình duyệt chỉ cho phát nhạc sau thao tác đầu tiên của người chơi
        const unlock = () => {
            input.off(Input.EventType.TOUCH_START, unlock);
            input.off(Input.EventType.KEY_DOWN, unlock);
            if (Audio.wantMusic) { const m = Audio.wantMusic; Audio.curMusic = ''; Audio.playMusic(m); }
        };
        input.on(Input.EventType.TOUCH_START, unlock);
        input.on(Input.EventType.KEY_DOWN, unlock);
    }

    /** nạp toàn bộ hiệu ứng âm thanh (nhạc nạp lười khi cần) */
    static load(onProgress?: (k: number) => void): Promise<void> {
        return new Promise((resolve) => {
            resources.loadDir('audio/sfx', AudioClip, (finished: number, total: number) => {
                if (onProgress && total > 0) onProgress(finished / total);
            }, (err, clips) => {
                if (err || !clips) console.warn('[Audio] Không nạp được âm thanh.', err);
                else for (const c of clips) Audio.clips[c.name] = c;
                resolve();
            });
        });
    }

    static play(name: string, volMul = 1) {
        const sfxVol = Save.data.sfxVol;
        if (sfxVol <= 0 || !Audio.sfxSrc) return;
        const c = Audio.clips[name];
        const def = SFX[name];
        if (!def) return;
        if (!c) { if (def[2]) Audio.play(def[2], volMul); return; }
        const now = Date.now() / 1000;
        if (now - (Audio.last[name] || 0) < def[1]) return; // chống dồn tiếng khi hàng trăm quái
        Audio.last[name] = now;
        Audio.sfxSrc.playOneShot(c, def[0] * volMul * sfxVol);
    }

    /** đổi nhạc nền: 'menu' | 'battle' | 'boss' | 'tribulation' | '' (tắt) */
    static playMusic(name: string) {
        Audio.wantMusic = name;
        const src = Audio.musicSrc;
        if (!src || name === Audio.curMusic) return;
        Audio.curMusic = name;
        if (!name) { src.stop(); return; }
        const start = (clip: AudioClip) => {
            if (Audio.curMusic !== name) return; // đã đổi bài khác trong lúc nạp
            src.stop();
            src.clip = clip;
            src.volume = MUSIC_VOL * Save.data.musicVol;
            src.play();
        };
        const cached = Audio.music[name];
        if (cached) { start(cached); return; }
        resources.load('audio/music/' + name, AudioClip, (err, clip) => {
            if (err || !clip) {
                console.warn('[Audio] Không nạp được nhạc', name, err);
                if (Audio.curMusic === name) Audio.curMusic = ''; // lần gọi sau được nạp lại, không bị chặn vì trùng tên
                return;
            }
            Audio.music[name] = clip;
            start(clip);
        });
    }

    /** đổi âm lượng nhạc nền (0..1), áp dụng ngay cho bài đang phát */
    static setMusicVol(v: number) {
        Save.data.musicVol = Math.max(0, Math.min(1, v));
        Save.save();
        if (Audio.musicSrc) Audio.musicSrc.volume = MUSIC_VOL * Save.data.musicVol;
    }

    /** đổi âm lượng hiệu ứng (0..1) */
    static setSfxVol(v: number) {
        Save.data.sfxVol = Math.max(0, Math.min(1, v));
        Save.save();
    }

    /** phím tắt: tắt hẳn / trả lại âm lượng trước đó */
    static toggleMusic(): boolean {
        if (Save.data.musicVol > 0) {
            Audio.musicPrev = Save.data.musicVol;
            Audio.setMusicVol(0);
            return false;
        }
        Audio.setMusicVol(Audio.musicPrev || 0.8);
        return true;
    }

    static toggleSfx(): boolean {
        if (Save.data.sfxVol > 0) {
            Audio.sfxPrev = Save.data.sfxVol;
            Audio.setSfxVol(0);
            return false;
        }
        Audio.setSfxVol(Audio.sfxPrev || 1);
        return true;
    }
}
