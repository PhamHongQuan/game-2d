import { sys } from 'cc';

export interface SaveData {
    gold: number;
    unlocked: string[];
    bestTime: number;
    bestLevel: number;
    bestRealm: number;
    totalKills: number;
    runs: number;
    musicOn: boolean;
    sfxOn: boolean;
    ascended: number; // số lần phi thăng (đánh bại Tâm Ma sau Độ Kiếp)
}

const KEY = 'tutien_vanyeu_save_v1';
/** ván đang chơi dở (lưu riêng để đóng trình duyệt mở lại vẫn chơi tiếp) */
const RUN_KEY = 'tutien_vanyeu_run_v1';

function defaults(): SaveData {
    return { gold: 0, unlocked: ['kiem_tu'], bestTime: 0, bestLevel: 1, bestRealm: 0, totalKills: 0, runs: 0, musicOn: true, sfxOn: true, ascended: 0 };
}

/** Lưu tiến trình giữa các ván (vàng, nhân vật đã mở, kỷ lục) */
export class Save {
    static data: SaveData = defaults();

    static load() {
        try {
            const raw = sys.localStorage.getItem(KEY);
            if (raw) Save.data = Object.assign(defaults(), JSON.parse(raw));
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
