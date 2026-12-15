import { sys } from 'cc';

export interface SaveData {
    gold: number;
    unlocked: string[];
    bestTime: number;
    bestLevel: number;
    bestRealm: number;
    /** tên cảnh giới cao nhất từng đạt, vì mỗi hệ nhân vật có bộ cảnh giới khác nhau */
    bestRealmName: string;
    totalKills: number;
    runs: number;
    musicVol: number; // âm lượng nhạc nền 0..1, 0 = tắt
    sfxVol: number;   // âm lượng hiệu ứng 0..1, 0 = tắt
    ascended: number; // tổng số lần phi thăng (thống kê; save cũ dùng chung)
    /** số lần phi thăng riêng từng nhân vật: chỉ nhân vật đó được cộng chỉ số */
    ascendedBy: { [id: string]: number };
    weekly: { week: number; time: number }; // kỷ lục thử thách tuần (week: số tuần, time: giây sống)
    kiemDaoBest: number; // không còn dùng (bonus vĩnh viễn Kiếm Đạo đã bỏ); giữ để đọc save cũ
    dex: { [id: string]: { seen: boolean; kills: number } }; // Yêu Quái Đồ Giám: đã gặp chưa, số lần diệt
    /** kỷ lục riêng từng nhân vật */
    bestBy: { [id: string]: CharBest };
    /** Tông Môn: cấp từng môn tu luyện vĩnh viễn */
    tongMon: { [id: string]: number };
    /** nhiệm vụ hằng ngày: day là số ngày theo giờ máy, prog và claimed theo thứ tự 3 nhiệm vụ của ngày đó */
    daily: { day: number; prog: number[]; claimed: boolean[] };
    /** id các gợi ý hướng dẫn đã hiện, mỗi gợi ý chỉ hiện một lần */
    tips: string[];
    /** Vạn Thú Các: id linh thú đã mua, dùng chung mọi nhân vật */
    beasts: string[];
    /** linh thú từng nhân vật đang mang */
    beastBy: { [charId: string]: string };
}

interface CharBest { time: number; level: number; realmName: string; runs: number }

const KEY = 'tutien_vanyeu_save_v1';
/** ván đang chơi dở (lưu riêng để đóng trình duyệt mở lại vẫn chơi tiếp) */
const RUN_KEY = 'tutien_vanyeu_run_v1';

function defaults(): SaveData {
    return { gold: 0, unlocked: ['kiem_tu'], bestTime: 0, bestLevel: 1, bestRealm: 0, bestRealmName: '', totalKills: 0, runs: 0, musicVol: 1, sfxVol: 1, ascended: 0, ascendedBy: {}, weekly: { week: -1, time: 0 }, kiemDaoBest: 0, dex: {}, bestBy: {}, tongMon: {}, daily: { day: -1, prog: [0, 0, 0], claimed: [false, false, false] }, tips: [], beasts: [], beastBy: {} };
}

/**
 * Luân hồi: mỗi lần phi thăng cộng 5% máu và sát thương cho chính nhân vật đó (tối đa 10 lần),
 * còn quái chỉ dai thêm 10% máu mỗi bậc.
 */
export const MAX_TIER = 10;
export const ASCEND_BONUS = 0.05;
export const TIER_HP = 0.1; // quái máu +10% mỗi bậc
/** bậc luân hồi của một nhân vật, đã chặn trần */
export function tierOf(charId: string): number {
    const n = (Save.data.ascendedBy && Save.data.ascendedBy[charId]) || 0;
    return Math.min(MAX_TIER, n);
}

/** chuỗi % cộng dồn theo bậc, dùng dấu phẩy thập phân */
export function ascendPct(tier: number): string {
    const v = Math.round(ASCEND_BONUS * tier * 1000) / 10;
    return ('' + v).replace('.', ',');
}

/** Thử thách tuần: số tuần (tuần bắt đầu thứ Hai) và seed bản đồ cố định cho tuần đó */
export function weekIndex(d: Date = new Date()): number {
    const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return Math.floor((days + 3) / 7); // 1970-01-01 là thứ Năm
}
export function weekSeed(week: number): number {
    return (week * 2654435761 + 12345) % 2147483647;
}

/** Lưu tiến trình giữa các ván (vàng, nhân vật đã mở, kỷ lục) */
export class Save {
    static data: SaveData = defaults();
    /** Net gắn vào để đẩy save lên máy chủ sau mỗi lần lưu */
    static onSaved: (() => void) | null = null;

    static load() {
        try {
            const raw = sys.localStorage.getItem(KEY);
            if (raw) {
                const old = JSON.parse(raw) as any;
                Save.data = Object.assign(defaults(), old);
                // save cũ chỉ có bật / tắt: đổi sang âm lượng đầy hoặc 0
                if (typeof old.musicVol !== 'number') Save.data.musicVol = old.musicOn === false ? 0 : 1;
                if (typeof old.sfxVol !== 'number') Save.data.sfxVol = old.sfxOn === false ? 0 : 1;
            }
        } catch (e) {
            Save.data = defaults();
        }
    }

    static save() {
        try {
            sys.localStorage.setItem(KEY, JSON.stringify(Save.data));
        } catch (e) { /* bỏ qua */ }
        if (Save.onSaved) Save.onSaved();
    }

    /** thay dữ liệu bằng bản tải từ máy chủ, không báo ngược lại cho Net */
    static applyCloud(d: SaveData) {
        Save.data = Object.assign(defaults(), d);
        try {
            sys.localStorage.setItem(KEY, JSON.stringify(Save.data));
        } catch (e) { /* bỏ qua */ }
    }

    /** true đúng một lần cho mỗi id gợi ý, rồi ghi nhớ đã xem */
    static firstTip(id: string): boolean {
        if (Save.data.tips.indexOf(id) >= 0) return false;
        Save.data.tips.push(id);
        Save.save();
        return true;
    }

    static isUnlocked(id: string): boolean {
        return Save.data.unlocked.indexOf(id) >= 0;
    }

    // ---------------- ván đang chơi dở ----------------
    static saveRun(run: any) {
        try {
            sys.localStorage.setItem(RUN_KEY, JSON.stringify(run));
        } catch (e) { /* bỏ qua */ }
    }

    static loadRun(): any | null {
        try {
            const raw = sys.localStorage.getItem(RUN_KEY);
            if (!raw) return null;
            const r = JSON.parse(raw);
            return r && r.v === 1 ? r : null;
        } catch (e) {
            return null;
        }
    }

    static clearRun() {
        try {
            sys.localStorage.removeItem(RUN_KEY);
        } catch (e) { /* bỏ qua */ }
    }
}
