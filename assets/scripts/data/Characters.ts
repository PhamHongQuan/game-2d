import type { Character } from '../game/characters/Character';
import { KiemTu } from '../game/characters/KiemTu';
import { PhuTu } from '../game/characters/PhuTu';
import { MaTu } from '../game/characters/MaTu';
import { PhatTu } from '../game/characters/PhatTu';
import { ThiTu } from '../game/characters/ThiTu';
import { Save } from '../core/Save';

export type { Character } from '../game/characters/Character';

/**
 * Danh sách nhân vật theo thứ tự trên màn chọn.
 * Thêm nhân vật: tạo lớp con của Character trong game/characters/ rồi thêm lớp đó vào đây.
 */
const CLASSES: (new () => Character)[] = [KiemTu, PhuTu, MaTu, PhatTu, ThiTu];

/** bản mẫu chỉ để đọc dữ liệu: màn chọn, xem trước, ván đang lưu */
export const CHARACTERS: Character[] = CLASSES.map(C => new C());

export function getCharacter(id: string): Character {
    for (const c of CHARACTERS) if (c.id === id) return c;
    return CHARACTERS[0];
}

/** nhân vật giá 0 luôn mở sẵn, không cần mua và không cần lưu vào danh sách đã mở */
export function isCharacterUnlocked(c: Character): boolean {
    return c.available && (c.price <= 0 || Save.isUnlocked(c.id));
}

/** instance mới cho một ván chơi, trạng thái riêng của nhân vật bắt đầu từ đầu */
export function createCharacter(id: string): Character {
    const i = CHARACTERS.indexOf(getCharacter(id));
    const c = new CLASSES[i]();
    // chỉ số gốc có thể đã được chỉnh từ admin trên bản mẫu
    Object.assign(c.base, CHARACTERS[i].base);
    return c;
}
