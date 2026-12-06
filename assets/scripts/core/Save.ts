import { sys } from 'cc';

export interface SaveData {
    gold: number;
    unlocked: string[];
    bestTime: number;
    bestLevel: number;
    bestRealm: number;
    totalKills: number;
    runs: number;
    musicVol: number; // âm lượng nhạc nền 0..1, 0 = tắt
    sfxVol: number;   // âm lượng hiệu ứng 0..1, 0 = tắt
    ascended: number; // số lần phi thăng (đánh bại Tâm Ma sau Độ Kiếp)
    weekly: { week: number; time: number }; // kỷ lục thử thách tuần (week: số tuần, time: giây sống)
    kiemDaoBest: number; // không còn dùng (bonus vĩnh viễn Kiếm Đạo đã bỏ); giữ để đọc save cũ
    dex: { [id: string]: { seen: boolean; kills: number } }; // Yêu Quái Đồ Giám: đã gặp chưa, số lần diệt
}

const KEY = 'tutien_vanyeu_save_v1';
/** ván đang chơi dở (lưu riêng để đóng trình duyệt mở lại vẫn chơi tiếp) */
const RUN_KEY = 'tutien_vanyeu_run_v1';

function defaults(): SaveData {
    return { gold: 0, unlocked: ['kiem_tu'], bestTime: 0, bestLevel: 1, bestRealm: 0, totalKills: 0, runs: 0, musicVol: 1, sfxVol: 1, ascended: 0, weekly: { week: -1, time: 0 }, kiemDaoBest: 0, dex: {} };
}

/** Luân hồi: mỗi lần phi thăng mở một bậc khó hơn (tối đa MAX_TIER) */
export const MAX_TIER = 5;
export const TIER_HP = 0.3;   // quái máu +30% mỗi bậc
export const TIER_GOLD = 0.2; // thưởng vàng +20% mỗi bậc
export const TIER_DMG = 0.04; // sát thương người chơi +4% mỗi bậc
export function tierOf(): number {
    return Math.min(MAX_TIER, Save.data.ascended || 0);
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
