import type { Character } from '../game/characters/Character';
import { KiemTu } from '../game/characters/KiemTu';
import { PhuTu } from '../game/characters/PhuTu';

export type { Character } from '../game/characters/Character';

/**
 * Danh sách nhân vật theo thứ tự trên màn chọn.
 * Thêm nhân vật: tạo lớp con của Character trong game/characters/ rồi thêm lớp đó vào đây.
 */
const CLASSES: (new () => Character)[] = [KiemTu, PhuTu];

/** bản mẫu chỉ để đọc dữ liệu: màn chọn, xem trước, ván đang lưu */
export const CHARACTERS: Character[] = CLASSES.map(C => new C());

export function getCharacter(id: string): Character {
    for (const c of CHARACTERS) if (c.id === id) return c;
    return CHARACTERS[0];
}

/** instance mới cho một ván chơi, trạng thái riêng của nhân vật bắt đầu từ đầu */
export function createCharacter(id: string): Character {
    const i = CHARACTERS.indexOf(getCharacter(id));
    return new CLASSES[i]();
}
