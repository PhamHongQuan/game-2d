import { Save } from '../core/Save';
import { REALMS } from './Realms';
import { CHARACTERS, isCharacterUnlocked } from './Characters';

/**
 * Nhiệm vụ hằng ngày: mỗi ngày 3 nhiệm vụ chọn theo số ngày nên mọi máy ra cùng bộ,
 * tiến độ cộng lúc kết thúc ván, đủ thì bấm nhận vàng. Đổi ngày theo nửa đêm giờ máy.
 */
export type QuestKind = 'kills' | 'survive' | 'realm' | 'boss' | 'runs' | 'char' | 'weekly';
export interface Quest { kind: QuestKind; target: number; reward: number; char?: string }
export interface RunResult { char: string; time: number; kills: number; realm: number; bossKills: number; weekly: boolean }

/** mỗi loại 3 mức khó, mức chọn theo ngày; char và weekly chỉ có 1 mức */
const POOL: { kind: QuestKind; targets: number[]; rewards: number[] }[] = [
    { kind: 'kills', targets: [300, 600, 1000], rewards: [40, 70, 100] },
    { kind: 'survive', targets: [300, 480, 720], rewards: [50, 80, 120] },
    { kind: 'realm', targets: [1, 2, 3], rewards: [40, 70, 110] },
    { kind: 'boss', targets: [1, 2, 3], rewards: [60, 90, 120] },
    { kind: 'runs', targets: [2, 3, 4], rewards: [40, 60, 80] },
    { kind: 'char', targets: [180], rewards: [70] },
    { kind: 'weekly', targets: [1], rewards: [60] },
];

export function dayIndex(d: Date = new Date()): number {
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

/** giây còn lại tới nửa đêm, để hiện giờ làm mới */
export function secsToReset(d: Date = new Date()): number {
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    return Math.max(0, Math.floor((next.getTime() - d.getTime()) / 1000));
}

function rng(seed: number): () => number {
    let s = (seed * 2654435761) >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function questsOf(day: number): Quest[] {
    const r = rng(day + 7);
    const kinds = POOL.slice();
    const out: Quest[] = [];
    while (out.length < 3) {
        const p = kinds.splice(Math.floor(r() * kinds.length), 1)[0];
        const lv = Math.floor(r() * p.targets.length);
        const q: Quest = { kind: p.kind, target: p.targets[lv], reward: p.rewards[lv] };
        if (p.kind === 'char') {
            const open = CHARACTERS.filter(isCharacterUnlocked);
            q.char = open[Math.floor(r() * open.length)].id;
        }
        out.push(q);
    }
    return out;
}

/** bộ nhiệm vụ hôm nay; sang ngày mới thì xoá tiến độ cũ */
export function today(): Quest[] {
    const day = dayIndex(), d = Save.data.daily;
    if (d.day !== day) Save.data.daily = { day, prog: [0, 0, 0], claimed: [false, false, false] };
    return questsOf(day);
}

export function questDesc(q: Quest): string {
    switch (q.kind) {
        case 'kills': return 'Diệt ' + q.target + ' yêu thú';
        case 'survive': return 'Sống sót ' + Math.round(q.target / 60) + ' phút trong một ván';
        case 'realm': return 'Đạt cảnh giới ' + REALMS[q.target].name + ' trong một ván';
        case 'boss': return 'Hạ ' + q.target + ' Yêu Vương';
        case 'runs': return 'Hoàn thành ' + q.target + ' ván';
        case 'char': {
            const c = CHARACTERS.filter((x) => x.id === q.char)[0];
            return 'Chơi ' + (c ? c.name : 'nhân vật bất kỳ') + ' sống sót ít nhất 3 phút';
        }
        case 'weekly': return 'Chơi một ván Thí Luyện Tuần';
    }
}

/** cộng tiến độ sau một ván. Trả số nhiệm vụ vừa hoàn thành để báo người chơi */
export function onRun(r: RunResult): number {
    const qs = today(), d = Save.data.daily;
    let done = 0;
    qs.forEach((q, i) => {
        const before = d.prog[i] >= q.target;
        let v = d.prog[i];
        switch (q.kind) {
            case 'kills': v += r.kills; break;
            case 'survive': v = Math.max(v, r.time); break;
            case 'realm': v = Math.max(v, r.realm); break;
            case 'boss': v += r.bossKills; break;
            case 'runs': v += 1; break;
            case 'char': if (r.char === q.char && r.time >= q.target) v = q.target; break;
            case 'weekly': if (r.weekly) v = 1; break;
        }
        d.prog[i] = Math.min(q.target, v);
        if (!before && d.prog[i] >= q.target) done++;
    });
    return done;
}

/** số nhiệm vụ đã xong mà chưa nhận thưởng */
export function claimable(): number {
    const qs = today(), d = Save.data.daily;
    return qs.filter((q, i) => d.prog[i] >= q.target && !d.claimed[i]).length;
}

/** nhận thưởng nhiệm vụ thứ i; trả số vàng nhận được, 0 nếu chưa đủ hoặc đã nhận */
export function claim(i: number): number {
    const q = today()[i], d = Save.data.daily;
    if (!q || d.prog[i] < q.target || d.claimed[i]) return 0;
    d.claimed[i] = true;
    Save.data.gold += q.reward;
    Save.save();
    return q.reward;
}
