import { Node, EditBox } from 'cc';
import { mkNode, mkClose, mkOverlay, mkGfx, mkLabel, mkButton, panel, WHITE, PAL, BTN, FS, RAD } from '../core/UI';
import { Net } from '../core/Net';
import { Room } from '../core/Room';
import { CHARACTERS } from '../data/Characters';
import { mkInput } from './OnlineScreen';

const MAX_TEAM = 5;

function school(id: string): string {
    const c = CHARACTERS.find((x) => x.id === id);
    return c ? c.title.split(' ').slice(0, 2).join(' ') : '';
}

/** bấm Thí Luyện Tuần: chọn đấu đơn hay đấu đội */
export function showWeeklyMode(parent: Node, w: number, h: number, solo: () => void, team: () => void) {
    const P = h > w;
    const ov = mkOverlay('WeeklyMode', parent, w, h);
    const pw = Math.min(P ? w - 32 : 520, w - 40), ph = P ? 260 : 280, bw = P ? pw - 56 : (pw - 68) / 2;
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, RAD.big, PAL.panel, PAL.violet, 2);
    mkLabel(ov, 'THÍ LUYỆN TUẦN', FS.section, PAL.gold, 0, ph / 2 - 44, { bold: true, outline: true });
    mkClose(ov, pw, ph, () => ov.destroy());
    const pick = (fn: () => void) => () => { ov.destroy(); fn(); };
    if (P) {
        mkButton(ov, 'Đấu Đơn', 0, 6, bw, 56, BTN.normal, pick(solo), FS.button);
        mkButton(ov, 'Đấu Đội · tối đa 5 người', 0, -66, bw, 56, BTN.purple, pick(team), FS.button);
    } else {
        mkButton(ov, 'Đấu Đơn', -bw / 2 - 6, -10, bw, 90, BTN.normal, pick(solo), FS.button);
        mkButton(ov, 'Đấu Đội', bw / 2 + 6, -10, bw, 90, BTN.purple, pick(team), FS.button);
        mkLabel(ov, 'Tối đa 5 người', FS.note, PAL.textMute, bw / 2 + 6, -80);
    }
}

/** có người mời vào phòng */
export function showInvite(parent: Node, w: number, h: number, from: string, accept: () => void) {
    const P = h > w;
    const ov = mkOverlay('Invite', parent, w, h);
    const pw = Math.min(460, w - 40), ph = 220, bw = (pw - 68) / 2;
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, RAD.big, PAL.panel, PAL.violet, 2);
    mkLabel(ov, 'LỜI MỜI ĐẤU ĐỘI', FS.section, PAL.gold, 0, ph / 2 - 44, { bold: true, outline: true });
    mkLabel(ov, from + ' mời vào đội thí luyện tuần', FS.body, WHITE, 0, 10, { width: pw - 48 });
    mkButton(ov, 'Bỏ qua', -bw / 2 - 6, -ph / 2 + 44, bw, P ? 44 : 50, BTN.back, () => ov.destroy(), FS.button);
    mkButton(ov, 'Vào đội', bw / 2 + 6, -ph / 2 + 44, bw, P ? 44 : 50, BTN.ok, () => { ov.destroy(); accept(); }, FS.button);
}

/** sảnh chờ Đấu Đội: tạo hoặc vào phòng bằng mã, mời đạo hữu online, sẵn sàng rồi chủ phòng bắt đầu */
export class CoopLobby {
    private ov: Node;
    private body: Node;
    private offs: (() => void)[] = [];
    private timer: ReturnType<typeof setInterval> | null = null;
    private ready = false;
    private P: boolean;
    private pw: number;
    private ph: number;

    constructor(parent: Node, w: number, h: number, private charId: string, code: string, private onGo: () => void, private onClose: () => void) {
        this.P = h > w;
        this.ov = mkOverlay('CoopLobby', parent, w, h);
        this.pw = this.P ? w - 20 : Math.min(820, w - 40);
        this.ph = this.P ? h - 60 : Math.min(560, h - 30);
        panel(mkGfx('Panel', this.ov), -this.pw / 2, -this.ph / 2, this.pw, this.ph, RAD.big, PAL.panel, PAL.violet, 2);
        mkLabel(this.ov, 'ĐẤU ĐỘI', FS.section, PAL.gold, 0, this.ph / 2 - (this.P ? 32 : 38), { bold: true, outline: true });
        mkClose(this.ov, this.pw, this.ph, () => this.close());
        this.body = mkNode('Body', this.ov);
        const redraw = () => { if (this.body.isValid) this.draw(); };
        this.offs.push(Room.on('room', redraw), Room.on('err', redraw), Room.on('left', redraw), Net.on('who', redraw));
        this.offs.push(Room.on('go', () => { this.destroy(); this.onGo(); }));
        Net.who();
        this.timer = setInterval(() => { if (Room.code) Net.who(); }, 5000);
        // vào phòng khác: rời phòng cũ trước khi máy chủ báo
        if (code && code !== Room.code) { Room.err = ''; Room.join(code, charId); }
        else if (Room.code) Room.set(charId, false);
        else Room.err = '';
        this.draw();
    }

    private close() {
        Room.leave();
        this.destroy();
        this.onClose();
    }

    destroy() {
        for (const o of this.offs) o();
        this.offs.length = 0;
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        if (this.ov.isValid) this.ov.destroy();
    }

    private draw() {
        this.body.destroyAllChildren();
        if (!Room.code) this.drawJoin();
        else this.drawRoom();
    }

    /** chưa vào phòng: tạo phòng mới hoặc nhập mã */
    private drawJoin() {
        const b = this.body, P = this.P, iw = Math.min(420, this.pw - 48);
        mkButton(b, 'Tạo phòng', 0, P ? 90 : 80, iw, 52, BTN.ok, () => Room.create(this.charId), FS.button);
        mkLabel(b, 'hoặc', FS.note, PAL.textMute, 0, P ? 40 : 30);
        const bw = P ? 96 : 120, fw = iw - bw - 8;
        const eb = mkInput(b, -iw / 2 + fw / 2, P ? -10 : -20, fw, 48, 'Mã phòng', false, FS.button);
        eb.maxLength = 5;
        const join = () => { const c = eb.string.trim().toUpperCase(); if (c) Room.join(c, this.charId); };
        eb.node.on(EditBox.EventType.EDITING_RETURN, join);
        mkButton(b, 'Vào', iw / 2 - bw / 2, P ? -10 : -20, bw, 48, BTN.normal, join, FS.button);
        if (Room.err) mkLabel(b, Room.err, FS.note, PAL.soft, 0, P ? -60 : -76, { width: iw });
    }

    private drawRoom() {
        const b = this.body, P = this.P, pw = this.pw, ph = this.ph;
        const me = Room.me, host = Room.isHost;
        const top = ph / 2 - (P ? 72 : 86);
        // cột trái: mã phòng và 5 ô thành viên. Màn dọc: danh sách mời nằm dưới
        const lw = P ? pw - 40 : pw * 0.56 - 36, lx = P ? 0 : -pw / 2 + 24 + lw / 2;
        mkLabel(b, 'Mã phòng', FS.note, PAL.textMute, lx - lw / 2, top, { anchorX: 0 });
        mkLabel(b, Room.code, FS.section, PAL.gold, lx - lw / 2 + (P ? 78 : 96), top, { anchorX: 0, bold: true });
        const rowH = P ? 40 : 52, y0 = top - (P ? 40 : 52);
        for (let i = 0; i < MAX_TEAM; i++) {
            const y = y0 - i * (rowH + 6), m = Room.members[i];
            panel(mkGfx('Slot', b), lx - lw / 2, y - rowH / 2, lw, rowH, RAD.small, PAL.panelDeep, m && m.id === me ? PAL.sky : undefined, 2);
            if (!m) { mkLabel(b, 'Trống', FS.body, PAL.textMute, lx, y); continue; }
            mkLabel(b, m.name, FS.body, m.id === me ? PAL.sky : WHITE, lx - lw / 2 + 14, y + (P ? 0 : 9), { anchorX: 0, bold: true });
            if (!P) mkLabel(b, school(m.char), FS.note, PAL.textMute, lx - lw / 2 + 14, y - 12, { anchorX: 0 });
            const isHost = i === 0;
            const st = isHost ? 'Chủ phòng' : m.ready ? 'Sẵn sàng' : 'Chưa sẵn sàng';
            mkLabel(b, st, FS.note, isHost ? PAL.gold : m.ready ? PAL.jade : PAL.textMute, lx + lw / 2 - 14, y, { anchorX: 1, bold: isHost || m.ready });
        }
        // nút dưới cùng của cột trái
        const by = -ph / 2 + (P ? 36 : 44), bw = P ? lw : Math.min(300, lw);
        if (host) {
            const can = Room.members.every((m, i) => i === 0 || m.ready);
            mkButton(b, can ? 'Bắt đầu' : 'Chờ mọi người sẵn sàng', lx, by, bw, P ? 46 : 52, BTN.ok, () => Room.start(), FS.button, can);
        } else {
            const mine = Room.members.find((m) => m.id === me);
            this.ready = !!mine && mine.ready;
            mkButton(b, this.ready ? 'Hủy sẵn sàng' : 'Sẵn sàng', lx, by, bw, P ? 46 : 52, this.ready ? BTN.back : BTN.ok, () => Room.set(this.charId, !this.ready), FS.button);
        }
        if (Room.err) mkLabel(b, Room.err, FS.note, PAL.soft, lx, by + (P ? 36 : 44), { width: lw });
        // mời: đạo hữu online, đang ở sảnh, chưa trong phòng
        const rx = P ? 0 : pw / 2 - 24 - (pw * 0.44 - 36) / 2, rw = P ? lw : pw * 0.44 - 36;
        const rTop = P ? y0 - MAX_TEAM * (rowH + 6) - 14 : top;
        const rBottom = P ? by + 64 : by - 26;
        mkLabel(b, 'Mời đạo hữu', FS.note, PAL.textMute, rx - rw / 2, rTop, { anchorX: 0 });
        const inRoom = new Set(Room.members.map((m) => m.name));
        const free = Room.members.length >= MAX_TEAM ? [] : Net.whoList.filter((r) => !r.playing && !inRoom.has(r.name));
        const ih = P ? 36 : 44, iy0 = rTop - (P ? 30 : 38);
        const fit = Math.max(0, Math.floor((iy0 - rBottom) / (ih + 6)) + 1);
        if (!free.length) mkLabel(b, Room.members.length >= MAX_TEAM ? 'Đội đã đủ người' : 'Chưa có đạo hữu nào rảnh', FS.note, PAL.textMute, rx, iy0);
        free.slice(0, fit).forEach((r, i) => {
            const y = iy0 - i * (ih + 6);
            panel(mkGfx('Row', b), rx - rw / 2, y - ih / 2, rw, ih, RAD.small, PAL.panelDeep);
            mkLabel(b, r.name, FS.body, WHITE, rx - rw / 2 + 12, y, { anchorX: 0 });
            mkButton(b, 'Mời', rx + rw / 2 - 44, y, 72, ih - 8, BTN.social, () => Room.inviteName(r.name), FS.note);
        });
    }
}
