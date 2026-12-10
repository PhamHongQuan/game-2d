import { Node, Graphics, Label, EditBox, Color, UITransform } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, fmtTime, setText, fontPx, uiFont, labelHeight, WHITE } from '../core/UI';
import { Net } from '../core/Net';
import type { Board } from '../core/Net';
import { Save, weekIndex } from '../core/Save';
import type { SaveData } from '../core/Save';
import { getCharacter, CHARACTERS } from '../data/Characters';
import { REALMS } from '../data/Realms';
import { Sprites } from '../game/Sprites';

const ERRORS: { [code: string]: string } = {
    offline: 'Không kết nối được máy chủ',
    username_taken: 'Đạo hiệu này đã có người dùng',
    bad_username: 'Đạo hiệu dài 3 đến 20 ký tự, chỉ gồm chữ, số và dấu gạch dưới',
    bad_password: 'Mật khẩu dài 6 đến 72 ký tự',
    bad_login: 'Sai đạo hiệu hoặc mật khẩu',
    pass_mismatch: 'Mật khẩu nhập lại không khớp',
    rate_limited: 'Thử quá nhiều lần, đợi một lát rồi thử lại',
    cancelled: 'Đã huỷ đăng nhập Google',
    google_failed: 'Đăng nhập Google không thành công, thử lại sau',
    google_disabled: 'Máy chủ chưa bật đăng nhập Google',
    bad_state: 'Phiên đăng nhập Google đã hết hạn, thử lại',
    bad_code: 'Phiên đăng nhập Google đã hết hạn, thử lại',
};
function errText(code: string): string {
    return ERRORS[code] || 'Máy chủ gặp lỗi, thử lại sau';
}

/** lớp phủ tối toàn màn hình, nuốt chạm để không bấm xuyên xuống dưới */
function overlay(parent: Node, name: string, w: number, h: number): Node {
    const ov = mkNode(name, parent, 0, 0, w, h);
    const dim = ov.addComponent(Graphics);
    dim.fillColor = rgba(5, 8, 15, 210);
    dim.rect(-w / 2, -h / 2, w, h);
    dim.fill();
    ov.on(Node.EventType.TOUCH_END, (e: { propagationStopped: boolean }) => { e.propagationStopped = true; }, ov);
    return ov;
}

function mkInput(parent: Node, x: number, y: number, w: number, h: number, hint: string, password: boolean, size: number): EditBox {
    const holder = mkNode('Input', parent, x, y, w, h);
    panel(holder.addComponent(Graphics), -w / 2, -h / 2, w, h, 8, rgba(10, 12, 22, 255), rgba(255, 255, 255, 90), 2);
    const n = mkNode('EditBox', holder, 0, 0, w - 20, h);
    // EditBox chọn thẻ input hay textarea lúc node bật: cấu hình khi node còn tắt để ra ô một dòng
    n.active = false;
    const eb = n.addComponent(EditBox);
    eb.inputMode = EditBox.InputMode.SINGLE_LINE;
    if (password) eb.inputFlag = EditBox.InputFlag.PASSWORD;
    eb.returnType = EditBox.KeyboardReturnType.DONE;
    eb.maxLength = password ? 72 : 20;
    eb.placeholder = hint;
    n.active = true;
    const style = (l: Label | null, c: Color) => {
        if (!l) return;
        const f = uiFont();
        if (f) { l.useSystemFont = false; l.font = f; }
        l.fontSize = fontPx(size);
        l.lineHeight = fontPx(size) + 4;
        l.color = c;
        l.horizontalAlign = Label.HorizontalAlign.LEFT;
        l.verticalAlign = Label.VerticalAlign.CENTER;
        // EditBox tự đặt chữ theo góc trên trái nên lệch khỏi khung: ép chữ nằm giữa ô theo chiều dọc
        l.overflow = Label.Overflow.CLAMP;
        const t = l.node.getComponent(UITransform);
        if (t) { t.setAnchorPoint(0, 0.5); t.setContentSize(w - 36, h); }
        l.node.setPosition(-(w - 20) / 2 + 8, 0);
    };
    style(eb.textLabel, WHITE);
    style(eb.placeholderLabel, rgba(130, 140, 165));
    return eb;
}

/** bảng tài khoản: đăng nhập, đăng ký, xem trạng thái đồng bộ, đăng xuất */
export function showAccount(parent: Node, w: number, h: number) {
    const P = h > w;
    const ov = overlay(parent, 'Account', w, h);
    const pw = Math.min(480, w - 24);
    const frame = mkNode('Frame', ov);
    // đăng nhập hay đăng xuất đổi chiều cao khung: dựng lại cả khung, không chỉ phần ruột
    const rebuild = () => {
        frame.destroyAllChildren();
        const ph = Net.user ? 380 : regMode ? 494 : 440;
        panel(mkGfx('Panel', frame), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(frame, 'TÀI KHOẢN', P ? 24 : 30, hex('#ffd76a'), 0, ph / 2 - 40, { bold: true, outline: true });
        const body = mkNode('Body', frame);
        if (Net.user) loggedIn(body, pw, P, rebuild);
        else loginForm(body, pw, P, rebuild);
        mkButton(frame, 'Đóng', 0, -ph / 2 + 36, 160, 44, '#3a4466', () => { off(); ov.destroy(); }, P ? 16 : 18);
    };
    const off = Net.on('auth', rebuild);
    rebuild();
}

/** màn đăng nhập sau màn loading khi chưa có tài khoản; đăng nhập xong hoặc chọn chơi khách thì gọi onDone */
export function showLoginGate(parent: Node, w: number, h: number, onDone: () => void) {
    const P = h > w;
    const root = mkNode('LoginGate', parent, 0, 0, w, h);
    const img = P ? 'bg_home_port' : 'bg_home_land';
    if (Sprites.frames[img]) Sprites.make(root, img, w, h, 0, 0);
    const dim = mkGfx('Dim', root);
    dim.fillColor = rgba(3, 5, 12, Sprites.frames[img] ? 150 : 255);
    dim.rect(-w / 2, -h / 2, w, h);
    dim.fill();
    const pw = Math.min(480, w - 24), cy = P ? -20 : -40;
    const box = mkNode('Box', root, 0, cy);
    let closed = false;
    const done = () => {
        if (closed) return;
        closed = true;
        off();
        root.destroy();
        onDone();
    };
    const rebuild = () => {
        if (Net.user) { done(); return; }
        box.destroyAllChildren();
        const ph = regMode ? 534 : 480;
        mkLabel(box, 'TU TIÊN · VẠN YÊU SINH TỒN', P ? 22 : 34, hex('#ffd76a'), 0, ph / 2 + (P ? 34 : 44), { bold: true, outline: true, width: w - 30 });
        panel(mkGfx('Panel', box), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 245), hex('#ffd76a'), 3);
        mkLabel(box, regMode ? 'ĐĂNG KÝ' : 'ĐĂNG NHẬP', P ? 24 : 30, hex('#ffd76a'), 0, ph / 2 - 40, { bold: true, outline: true });
        loginForm(mkNode('Body', box), pw, P, rebuild);
        mkButton(box, 'Chơi không cần đăng nhập', 0, -ph / 2 + 44, pw - 60, 44, '#3a4466', done, P ? 15 : 17);
    };
    const off = Net.on('auth', rebuild);
    rebuild();
}

function loggedIn(body: Node, pw: number, P: boolean, rebuild: () => void) {
    mkLabel(body, 'Đạo hiệu: ' + (Net.user ? Net.user.name : ''), P ? 18 : 22, WHITE, 0, 100, { bold: true });
    const st = mkLabel(body, '', P ? 13 : 16, rgba(180, 200, 230), 0, 62, { width: pw - 40, align: 'center' });
    const status = () => setText(st, Net.conflict ? 'Dữ liệu trên máy và máy chủ khác nhau, cần chọn bản giữ lại'
        : Net.syncing ? 'Đang đồng bộ...' : 'Tiến trình được lưu trên máy chủ, chơi máy khác vẫn còn');
    status();
    mkButton(body, 'Đồng bộ ngay', 0, 4, 220, 46, '#2f6b4a', () => {
        setText(st, 'Đang đồng bộ...');
        Net.pull().then(() => { if (st.isValid) status(); });
    }, P ? 15 : 17);
    mkButton(body, 'Đăng xuất', 0, -56, 220, 46, '#6a2f2f', () => { Net.logout(); rebuild(); }, P ? 15 : 17);
}

/** form đang ở chế độ đăng ký; chữ đã gõ được giữ lại khi chuyển chế độ */
let regMode = false;
let keep = { user: '', pass: '' };

function loginForm(body: Node, pw: number, P: boolean, rebuild: () => void) {
    const iw = pw - 60, sz = P ? 16 : 18, reg = regMode;
    // chế độ đăng ký có thêm ô nhập lại mật khẩu, khung cao thêm 54: phần trên dời lên 27, phần dưới dời xuống 27
    const up = reg ? 27 : 0, dn = reg ? -27 : 0;
    mkLabel(body, (reg ? 'Tạo tài khoản' : 'Đăng nhập') + ' để lưu tiến trình lên máy chủ và ghi danh Thiên Bảng', P ? 13 : 15, rgba(190, 200, 225), 0, 120 + up, { width: pw - 40, align: 'center' });
    const user = mkInput(body, 0, 70 + up, iw, 44, 'Đạo hiệu', false, sz);
    const pass = mkInput(body, 0, 16 + up, iw, 44, 'Mật khẩu', true, sz);
    user.string = keep.user;
    pass.string = keep.pass;
    keep = { user: '', pass: '' };
    const pass2 = reg ? mkInput(body, 0, -11, iw, 44, 'Nhập lại mật khẩu', true, sz) : null;
    const msg = mkLabel(body, Net.googleError ? errText(Net.googleError) : '', P ? 13 : 15, hex('#ff8a7a'), 0, -24 + dn, { width: pw - 40, align: 'center' });
    if (!Net.googleError && Net.googlePending) { msg.color = rgba(180, 200, 230); setText(msg, 'Đang đăng nhập Google...'); }
    Net.googleError = '';
    let busy = false;
    const go = () => {
        if (busy) return;
        if (pass2 && pass2.string !== pass.string) { msg.color = hex('#ff8a7a'); setText(msg, errText('pass_mismatch')); return; }
        busy = true;
        msg.color = rgba(180, 200, 230);
        setText(msg, 'Đang kết nối...');
        Net.login(user.string.trim(), pass.string, reg).then((err) => {
            busy = false;
            if (!err) regMode = false;
            if (!msg.isValid) return;
            if (err) { msg.color = hex('#ff8a7a'); setText(msg, errText(err)); } else rebuild();
        });
    };
    const mode = (r: boolean) => {
        if (busy) return;
        keep = { user: user.string, pass: pass.string };
        regMode = r;
        rebuild();
    };
    const bw = (iw - 16) / 2, by = -76 + dn;
    if (reg) mkButton(body, 'Quay lại', -(bw / 2 + 8), by, bw, 46, '#3a4466', () => mode(false), P ? 15 : 17);
    else mkButton(body, 'Đăng nhập', -(bw / 2 + 8), by, bw, 46, '#2f6b4a', go, P ? 15 : 17);
    mkButton(body, 'Đăng ký', bw / 2 + 8, by, bw, 46, '#3a4a78', () => (reg ? go() : mode(true)), P ? 15 : 17);
    mkButton(body, 'Đăng nhập bằng Google', 0, -132 + dn, iw, 46, '#a8483a', () => {
        msg.color = rgba(180, 200, 230);
        setText(msg, 'Đang chuyển sang Google...');
        Net.loginGoogle();
    }, P ? 15 : 17);
}

function summary(d: SaveData | null): string {
    if (!d) return 'Trống';
    return (d.runs || 0) + ' ván · ' + (d.gold || 0) + ' vàng · sống lâu nhất ' + fmtTime(d.bestTime || 0);
}

/** save trên máy chủ khác save trên máy: hỏi người chơi giữ bản nào */
export function showConflict(parent: Node, w: number, h: number, onDone: () => void) {
    const c = Net.conflict;
    if (!c) return;
    const P = h > w;
    const ov = overlay(parent, 'Conflict', w, h);
    const pw = Math.min(540, w - 24), ph = 360;
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
    mkLabel(ov, 'CHỌN DỮ LIỆU', P ? 22 : 28, hex('#ffd76a'), 0, ph / 2 - 38, { bold: true, outline: true });
    mkLabel(ov, 'Tiến trình trên máy này khác với tiến trình đã lưu trên máy chủ. Bản không chọn sẽ mất.', P ? 13 : 15, rgba(200, 210, 230), 0, ph / 2 - 84, { width: pw - 40, align: 'center' });
    const bw = pw - 60;
    const pick = (server: boolean) => { ov.destroy(); Net.resolve(server).then(onDone); };
    mkLabel(ov, 'Máy chủ: ' + summary(c.server.data), P ? 13 : 15, WHITE, 0, 22, { width: bw, align: 'center' });
    mkButton(ov, 'Dùng bản trên máy chủ', 0, -18, bw, 44, '#2f6b4a', () => pick(true), P ? 15 : 17);
    mkLabel(ov, 'Máy này: ' + summary(Save.data), P ? 13 : 15, WHITE, 0, -66, { width: bw, align: 'center' });
    mkButton(ov, 'Dùng bản trên máy này', 0, -106, bw, 44, '#6b4e22', () => pick(false), P ? 15 : 17);
}

/** Thiên Bảng: xếp hạng thời gian sống, mỗi người một dòng; hai bảng toàn bộ và thí luyện tuần */
export function showBoard(parent: Node, w: number, h: number) {
    const P = h > w;
    const ov = overlay(parent, 'Board', w, h);
    const pw = P ? w - 20 : Math.min(760, w - 40), ph = P ? h - 60 : Math.min(640, h - 30);
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
    mkLabel(ov, 'THIÊN BẢNG', P ? 24 : 32, hex('#ffd76a'), 0, ph / 2 - 40, { bold: true, outline: true });
    const online = mkLabel(ov, '', P ? 12 : 14, rgba(150, 220, 170), pw / 2 - 20, ph / 2 - 40, { anchorX: 1 });
    const showOnline = () => { if (online.isValid) setText(online, Net.online > 0 ? Net.online + ' người đang chơi' : ''); };
    showOnline();
    const offs = [Net.on('online', showOnline)];

    const list = mkNode('List', ov);
    // tiêu đề cột nằm ở top + rowH - 6, phải thấp hơn hàng chọn nhân vật ở dưới hai nút tab
    const rowH = P ? 34 : 36, top = ph / 2 - 200, maxRows = Math.max(3, Math.floor((top - (-ph / 2 + 120)) / rowH) + 1);
    let weekly = false;
    // lọc theo nhân vật: '' là mọi nhân vật, bấm để xoay vòng
    const chars = [''].concat(CHARACTERS.filter((c) => c.available).map((c) => c.id));
    let ci = 0;
    let charBtn: Node | null = null;
    const charButton = () => {
        if (charBtn) charBtn.destroy();
        const id = chars[ci], text = 'Nhân vật: ' + (id ? getCharacter(id).name : 'Tất cả');
        charBtn = mkButton(ov, text, 0, ph / 2 - 132, Math.min(300, pw - 40), 36, id ? '#5e4a1e' : '#232a3c', () => {
            ci = (ci + 1) % chars.length;
            charButton();
            load();
        }, P ? 14 : 15);
    };
    const tabs: Node[] = [];
    let seq = 0;
    const load = () => {
        const my = ++seq;
        list.destroyAllChildren();
        const info = mkLabel(list, 'Đang tải...', P ? 14 : 17, rgba(180, 190, 210), 0, 0);
        Net.board(weekly, weekIndex(), chars[ci]).then((r) => {
            if (!list.isValid || my !== seq) return;
            if (!r.ok || !r.data) { setText(info, errText(r.error)); return; }
            info.node.destroy();
            fill(list, r.data, pw, P, top, rowH, maxRows, ph);
        });
    };
    const tab = (i: number, text: string) => {
        const tw = Math.min(200, (pw - 60) / 2);
        const on = weekly === (i === 1);
        tabs[i] = mkButton(ov, text, (i === 0 ? -1 : 1) * (tw / 2 + 6), ph / 2 - 86, tw, 38, on ? '#3a4a78' : '#232a3c', () => {
            weekly = i === 1;
            for (const t of tabs) t.destroy();
            tab(0, 'TOÀN BỘ');
            tab(1, 'THÍ LUYỆN TUẦN');
            load();
        }, P ? 14 : 16);
    };
    tab(0, 'TOÀN BỘ');
    tab(1, 'THÍ LUYỆN TUẦN');
    charButton();
    load();
    const offRec = Net.on('record', () => load());
    offs.push(offRec);
    mkButton(ov, 'Đóng', 0, -ph / 2 + 36, 160, 44, '#3a4466', () => { for (const o of offs) o(); ov.destroy(); }, P ? 16 : 18);
}

function fill(list: Node, b: Board, pw: number, P: boolean, top: number, rowH: number, maxRows: number, ph: number) {
    const fs = P ? 13 : 16, x0 = -pw / 2 + 24, x1 = pw / 2 - 24;
    const cols = P ? [x0, x0 + 40, x1 - 150, x1] : [x0, x0 + 56, x0 + 330, x1 - 190, x1];
    const head = P ? ['#', 'Đạo hiệu', 'Cảnh giới', 'Thời gian'] : ['#', 'Đạo hiệu', 'Nhân vật', 'Cảnh giới', 'Thời gian'];
    head.forEach((t, i) => mkLabel(list, t, fs - 1, rgba(150, 160, 185), cols[i], top + rowH - 6, { anchorX: i === head.length - 1 ? 1 : 0 }));
    if (!b.rows.length) mkLabel(list, 'Chưa có ai ghi danh. Hãy là người đầu tiên.', fs, rgba(200, 210, 230), 0, top - 40);
    const me = Net.user ? Net.user.name : '';
    b.rows.slice(0, maxRows).forEach((r, i) => {
        const y = top - i * rowH;
        const c = r.name === me ? hex('#8fd0ff') : r.rank <= 3 ? hex('#ffd76a') : WHITE;
        const ch = getCharacter(r.charId);
        const vals = P
            ? ['' + r.rank, r.name, r.realmName, fmtTime(r.time)]
            : ['' + r.rank, r.name, ch ? ch.name : r.charId, r.realmName + ' · cấp ' + r.level, fmtTime(r.time)];
        vals.forEach((t, j) => mkLabel(list, t, fs, c, cols[j], y, { anchorX: j === vals.length - 1 ? 1 : 0 }));
    });
    const foot = b.mine ? 'Hạng của đạo hữu: ' + b.mine.rank + ' · ' + fmtTime(b.mine.time)
        : Net.user ? 'Đạo hữu chưa có ván nào trên bảng này' : 'Đăng nhập trong Cài đặt để ghi danh Thiên Bảng';
    mkLabel(list, foot, fs, hex('#8fd0ff'), 0, -ph / 2 + 84, { bold: true, width: pw - 40, align: 'center' });
}

/** Đạo hữu: chat thế giới và danh sách người đang online */
export function showSocial(parent: Node, w: number, h: number) {
    const P = h > w;
    const ov = overlay(parent, 'Social', w, h);
    const pw = P ? w - 20 : Math.min(760, w - 40), ph = P ? h - 60 : Math.min(640, h - 30);
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
    mkLabel(ov, 'ĐẠO HỮU', P ? 24 : 32, hex('#ffd76a'), 0, ph / 2 - 40, { bold: true, outline: true });
    const body = mkNode('Body', ov);
    const offs: (() => void)[] = [];
    const tabs: Node[] = [];
    let cur = 0;
    const open = (i: number) => {
        cur = i;
        for (const o of offs) o();
        offs.length = 0;
        body.destroyAllChildren();
        for (const t of tabs) t.destroy();
        tab(0, 'TRÒ CHUYỆN');
        tab(1, 'ĐANG ONLINE');
        if (i === 0) chatTab(body, pw, ph, P, offs);
        else whoTab(body, pw, ph, P, offs);
    };
    const tab = (i: number, text: string) => {
        const tw = Math.min(200, (pw - 60) / 2);
        tabs[i] = mkButton(ov, text, (i === 0 ? -1 : 1) * (tw / 2 + 6), ph / 2 - 86, tw, 38, cur === i ? '#3a4a78' : '#232a3c', () => open(i), P ? 14 : 16);
    };
    open(0);
    mkButton(ov, 'Đóng', 0, -ph / 2 + 36, 160, 44, '#3a4466', () => { for (const o of offs) o(); ov.destroy(); }, P ? 16 : 18);
}

function chatTab(body: Node, pw: number, ph: number, P: boolean, offs: (() => void)[]) {
    const fs = P ? 13 : 16, x0 = -pw / 2 + 24, lw = pw - 48;
    const inputY = -ph / 2 + 98, top = ph / 2 - 116, bottom = inputY + 34;
    const lines = mkNode('Lines', body);
    // vẽ từ tin mới nhất ở dưới lên, hết chỗ thì dừng
    const draw = () => {
        if (!lines.isValid) return;
        lines.destroyAllChildren();
        const me = Net.user ? Net.user.name : '';
        let y = bottom;
        for (let i = Net.chatLog.length - 1; i >= 0; i--) {
            const l = Net.chatLog[i];
            const c = l.sys ? rgba(150, 160, 185) : l.name === me ? hex('#8fd0ff') : WHITE;
            const lab = mkLabel(lines, l.sys ? l.text : l.name + ': ' + l.text, fs, c, x0, y, { anchorX: 0, anchorY: 0, width: lw });
            const lh = labelHeight(lab);
            if (y + lh > top) { lab.node.destroy(); break; }
            y += lh + 6;
        }
        if (!Net.chatLog.length) mkLabel(lines, 'Chưa có ai lên tiếng. Chào các đạo hữu một câu.', fs, rgba(150, 160, 185), 0, (top + bottom) / 2, { width: lw, align: 'center' });
    };
    offs.push(Net.on('chat', draw));
    draw();
    if (!Net.user) {
        mkLabel(body, 'Đăng nhập trong Cài đặt để trò chuyện', fs, hex('#8fd0ff'), 0, inputY, { width: lw, align: 'center' });
        return;
    }
    const bw = 100, iw = lw - bw - 10;
    const eb = mkInput(body, x0 + iw / 2, inputY, iw, 44, 'Nhắn với các đạo hữu', false, P ? 15 : 17);
    eb.maxLength = 120;
    const send = () => {
        const t = eb.string.trim();
        if (!t) return;
        Net.chat(t);
        eb.string = '';
    };
    eb.node.on(EditBox.EventType.EDITING_RETURN, send);
    mkButton(body, 'Gửi', pw / 2 - 24 - bw / 2, inputY, bw, 44, '#2f6b4a', send, P ? 15 : 17);
}

function whoTab(body: Node, pw: number, ph: number, P: boolean, offs: (() => void)[]) {
    const fs = P ? 13 : 16, x0 = -pw / 2 + 24, x1 = pw / 2 - 24, rowH = P ? 32 : 36;
    const top = ph / 2 - 156, minY = -ph / 2 + 120;
    const maxRows = Math.max(3, Math.floor((top - minY) / rowH) + 1);
    const cols = P ? [x0, x0 + 180, x1] : [x0, x0 + 250, x0 + 430, x1];
    const head = P ? ['Đạo hiệu', 'Cảnh giới', 'Đang'] : ['Đạo hiệu', 'Nhân vật', 'Cảnh giới', 'Đang'];
    head.forEach((t, i) => mkLabel(body, t, fs - 1, rgba(150, 160, 185), cols[i], top + rowH - 6, { anchorX: i === head.length - 1 ? 1 : 0 }));
    const list = mkNode('List', body);
    const info = mkLabel(body, Net.online > 0 ? 'Đang tải...' : 'Chưa kết nối được máy chủ', fs, rgba(180, 190, 210), 0, 0);
    const draw = () => {
        if (!list.isValid) return;
        list.destroyAllChildren();
        info.node.active = false;
        const me = Net.user ? Net.user.name : '';
        Net.whoList.slice(0, maxRows).forEach((r, i) => {
            const y = top - i * rowH;
            const c = r.name === me ? hex('#8fd0ff') : r.playing ? WHITE : rgba(190, 200, 220);
            const ch = getCharacter(r.char);
            const realm = r.char ? REALMS[Math.min(REALMS.length - 1, r.realm)].name : '';
            const doing = r.playing ? 'Đang luyện' : 'Ở sảnh';
            const vals = P ? [r.name, realm, doing] : [r.name, ch ? ch.name : '', realm, doing];
            vals.forEach((t, j) => mkLabel(list, t, fs, c, cols[j], y, { anchorX: j === vals.length - 1 ? 1 : 0 }));
        });
        const more = Net.whoList.length - maxRows;
        const foot = Net.whoList.length + ' đạo hữu' + (Net.whoGuests ? ' và ' + Net.whoGuests + ' khách' : '') + ' đang online'
            + (more > 0 ? ', ' + more + ' người không hiện hết' : '');
        mkLabel(list, foot, fs, hex('#8fd0ff'), 0, -ph / 2 + 84, { bold: true, width: pw - 40, align: 'center' });
    };
    offs.push(Net.on('who', draw));
    Net.who();
    const timer = setInterval(() => { if (list.isValid) Net.who(); else clearInterval(timer); }, 10000);
    offs.push(() => clearInterval(timer));
}
