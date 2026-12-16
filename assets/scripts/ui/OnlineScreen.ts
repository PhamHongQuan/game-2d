import { Node, Graphics, Label, EditBox, Color, UITransform, EventTouch } from 'cc';
import { mkNode, mkOverlay, mkGfx, mkLabel, mkButton, rgba, panel, fmtTime, setText, fontPx, uiFont, labelHeight, labelWidth, WHITE, PAL, BTN, FS, RAD } from '../core/UI';
import { Net } from '../core/Net';
import { Audio } from '../core/Audio';
import type { Board, AccountInfo } from '../core/Net';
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
    bad_email: 'Email không hợp lệ',
    email_taken: 'Email này đã dùng cho tài khoản khác',
    wrong_code: 'Mã không đúng',
    code_expired: 'Mã đã hết hạn, gửi mã mới',
    google_account: 'Tài khoản Google dùng email của Google',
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

const overlay = (parent: Node, name: string, w: number, h: number): Node => mkOverlay(name, parent, w, h, rgba(5, 8, 15, 210));

function mkInput(parent: Node, x: number, y: number, w: number, h: number, hint: string, password: boolean, size: number): EditBox {
    const holder = mkNode('Input', parent, x, y, w, h);
    panel(holder.addComponent(Graphics), -w / 2, -h / 2, w, h, RAD.small, rgba(10, 12, 22, 255), rgba(255, 255, 255, 90), 2);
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

const PAD = 24, GAP = 12;

/** dựng khung từ trên xuống: mỗi phần tử xin một khoảng cao, nhận lại tâm y; chiều cao khung tính sau cùng */
class Col {
    y = -PAD;
    first = true;
    constructor(readonly n: Node, readonly pw: number, readonly P: boolean) {}
    get iw(): number { return this.pw - 56; }
    take(h: number, gap = GAP): number {
        if (!this.first) this.y -= gap;
        this.first = false;
        const c = this.y - h / 2;
        this.y -= h;
        return c;
    }
}

function sheet(frame: Node, pw: number, P: boolean, build: (c: Col) => void): number {
    frame.destroyAllChildren();
    const g = mkGfx('Panel', frame);
    const c = new Col(mkNode('Col', frame), pw, P);
    build(c);
    const ph = -c.y + PAD;
    c.n.setPosition(0, ph / 2);
    panel(g, -pw / 2, -ph / 2, pw, ph, RAD.big, PAL.panel, PAL.gold, 2);
    return ph;
}

function head(c: Col, title: string, back?: () => void) {
    const y = c.take(44);
    mkLabel(c.n, title, FS.section, PAL.gold, 0, y, { bold: true, outline: true });
    if (back) mkButton(c.n, '←', -c.iw / 2 + 22, y, 44, 44, BTN.back, back, FS.button);
}

function tabs(c: Col, reg: boolean, pick: (r: boolean) => void) {
    const y = c.take(44), bw = (c.iw - 12) / 2;
    mkButton(c.n, 'Đăng nhập', -(bw / 2 + 6), y, bw, 44, reg ? BTN.tabOff : BTN.tab, () => pick(false), FS.button);
    mkButton(c.n, 'Đăng ký', bw / 2 + 6, y, bw, 44, reg ? BTN.tab : BTN.tabOff, () => pick(true), FS.button);
}

function note(c: Col, text: string): Label {
    const l = mkLabel(c.n, text, FS.note, PAL.textDim, 0, 0, { width: c.iw, align: 'center' });
    l.node.setPosition(0, c.take(labelHeight(l)));
    return l;
}

/** dòng báo lỗi hoặc đang chờ, chừa sẵn hai dòng để khung không nhảy */
function msgLine(c: Col, text = ''): Label {
    return mkLabel(c.n, text, FS.note, PAL.soft, 0, c.take(Math.round(fontPx(FS.note) * 2.4), 6), { width: c.iw, align: 'center' });
}

function input(c: Col, hint: string, password: boolean, max = 0): EditBox {
    const eb = mkInput(c.n, 0, c.take(44), c.iw, 44, hint, password, FS.button);
    if (max) eb.maxLength = max;
    return eb;
}

/** ô nhập kèm nút nhỏ bên phải, dùng cho gửi mã */
function inputBtn(c: Col, hint: string, label: string, fn: () => void, max: number): EditBox {
    const y = c.take(44), bw = c.P ? 96 : 120, w = c.iw - bw - 8;
    const eb = mkInput(c.n, -c.iw / 2 + w / 2, y, w, 44, hint, false, FS.button);
    eb.maxLength = max;
    mkButton(c.n, label, c.iw / 2 - bw / 2, y, bw, 44, BTN.normal, fn, FS.button);
    return eb;
}

function cta(c: Col, text: string, fn: () => void) {
    mkButton(c.n, text, 0, c.take(48, 8), c.iw, 48, BTN.ok, fn, FS.button);
}

function onEnter(eb: EditBox, fn: () => void) {
    eb.node.on(EditBox.EventType.EDITING_RETURN, fn);
}

/** chữ bấm được, mép phải đặt tại right */
function link(parent: Node, text: string, right: number, y: number, fn: () => void): Node {
    const n = mkNode('Link', parent, 0, y);
    const l = mkLabel(n, text, FS.body, PAL.sky, 0, 0);
    const w = labelWidth(l) + 16;
    n.getComponent(UITransform)!.setContentSize(w, 36);
    n.setPosition(right - w / 2, y);
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        e.propagationStopped = true;
        Audio.play('click');
        fn();
    }, n);
    return n;
}

function divider(c: Col, text: string) {
    const y = c.take(20, 16);
    const l = mkLabel(c.n, text, FS.note, PAL.textMute, 0, y);
    const half = labelWidth(l) / 2 + 12, edge = c.iw / 2;
    const g = mkGfx('Line', c.n);
    const col = PAL.textMute.clone();
    col.a = 80;
    g.strokeColor = col;
    g.lineWidth = 2;
    g.moveTo(-edge, y); g.lineTo(-half, y);
    g.moveTo(half, y); g.lineTo(edge, y);
    g.stroke();
}

/** bảng tài khoản: đăng nhập, đăng ký, xem trạng thái đồng bộ, đăng xuất */
export function showAccount(parent: Node, w: number, h: number) {
    const ov = overlay(parent, 'Account', w, h);
    const pw = Math.min(480, w - 24);
    const frame = mkNode('Frame', ov);
    const close = () => { off(); ov.destroy(); };
    const rebuild = () => {
        if (!Net.user) verifyView = false;
        sheet(frame, pw, h > w, (c) => {
            if (Net.user) (verifyView ? verifyForm : loggedIn)(c, rebuild);
            else (forgotStep ? forgotForm : loginForm)(c, rebuild);
            mkButton(c.n, 'Đóng', 0, c.take(44, 20), 160, 44, BTN.back, close, FS.button);
        });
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
    const pw = Math.min(480, w - 24);
    const box = mkNode('Box', root, 0, P ? -20 : -40);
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
        const ph = sheet(box, pw, P, (c) => {
            (forgotStep ? forgotForm : loginForm)(c, rebuild);
            if (!forgotStep) mkButton(c.n, 'Chơi không cần đăng nhập', 0, c.take(44, 20), c.iw, 44, BTN.back, done, FS.button);
        });
        mkLabel(box, 'TU TIÊN · VẠN YÊU SINH TỒN', FS.title, PAL.gold, 0, ph / 2 + (P ? 34 : 48), { bold: true, outline: true, width: w - 30, align: 'center' });
    };
    const off = Net.on('auth', rebuild);
    rebuild();
}

function say(l: Label, text: string, ok = false) {
    if (!l.isValid) return;
    l.color = ok ? PAL.textDim : PAL.soft;
    setText(l, text);
}

function loggedIn(c: Col, rebuild: () => void) {
    head(c, 'TÀI KHOẢN');
    const cw = c.iw, ch = 108, cy = c.take(ch), L = -cw / 2 + 16;
    const edge = PAL.gold.clone();
    edge.a = 70;
    panel(mkGfx('Card', c.n, 0, cy), -cw / 2, -ch / 2, cw, ch, RAD.small, PAL.panelDeep, edge, 2);
    mkLabel(c.n, Net.user ? Net.user.name : '', FS.section, WHITE, L, cy + 28, { anchorX: 0, bold: true });
    const em = mkLabel(c.n, 'Đang tải email...', FS.note, PAL.textDim, L, cy - 4, { anchorX: 0, width: cw - 32 });
    const tag = mkLabel(c.n, '', FS.note, PAL.textMute, L, cy - 32, { anchorX: 0 });
    Net.me().then((a) => {
        if (!a || !em.isValid) return;
        account = a;
        setText(em, a.email || 'Chưa có email');
        if (a.google) { tag.color = PAL.jade; setText(tag, 'Tài khoản Google'); return; }
        if (a.emailVerified) { tag.color = PAL.jade; setText(tag, 'Đã xác thực'); return; }
        tag.color = PAL.soft;
        setText(tag, a.email ? 'Chưa xác thực' : 'Không lấy lại được mật khẩu');
        link(c.n, a.email ? 'Xác thực' : 'Thêm email', cw / 2 - 8, cy - 32, () => { verifyView = true; rebuild(); });
    });
    const st = msgLine(c);
    const status = () => say(st, Net.conflict ? 'Dữ liệu trên máy và máy chủ khác nhau, cần chọn bản giữ lại'
        : Net.syncing ? 'Đang đồng bộ...' : 'Đã lưu lên máy chủ, đổi máy vẫn chơi tiếp được', true);
    status();
    cta(c, 'Đồng bộ ngay', () => {
        say(st, 'Đang đồng bộ...', true);
        Net.pull().then(() => { if (st.isValid) status(); });
    });
    const y = c.take(44, 20), bw = (cw - 12) / 2;
    mkButton(c.n, 'Đăng xuất', -(bw / 2 + 6), y, bw, 44, BTN.danger, () => { Net.logout(); rebuild(); }, FS.button);
    mkButton(c.n, 'Thoát mọi máy', bw / 2 + 6, y, bw, 44, BTN.danger, () => {
        say(st, 'Đang đăng xuất mọi máy...', true);
        Net.logoutAll().then((err) => { if (err) say(st, errText(err)); });
    }, FS.button);
}

/** nhập email, gửi mã, nhập mã để xác thực */
function verifyForm(c: Col, rebuild: () => void) {
    let busy = false;
    head(c, 'XÁC THỰC EMAIL', () => { if (!busy) { verifyView = false; rebuild(); } });
    note(c, 'Mã 6 số gửi tới email, có hạn 15 phút.');
    const run = (p: () => Promise<string>, wait: string, ok: string, done?: () => void) => {
        if (busy) return;
        busy = true;
        say(msg, wait, true);
        p().then((err) => {
            busy = false;
            if (err) { say(msg, errText(err)); return; }
            say(msg, ok, true);
            if (done) done();
        });
    };
    const email = inputBtn(c, 'Email', 'Gửi mã', () => run(() => Net.sendVerify(email.string.trim()), 'Đang gửi mã...', 'Đã gửi mã, xem hộp thư'), 254);
    email.string = account && account.email ? account.email : '';
    const code = input(c, 'Mã xác thực', false, 6);
    const msg = msgLine(c);
    const confirm = () => run(() => Net.verifyEmail(code.string.trim()), 'Đang kiểm tra...', 'Đã xác thực email', () => {
        verifyView = false;
        if (c.n.isValid) rebuild();
    });
    onEnter(code, confirm);
    cta(c, 'Xác nhận', confirm);
}

/** bước 1 nhập email nhận mã, bước 2 nhập mã và mật khẩu mới */
function forgotForm(c: Col, rebuild: () => void) {
    const s2 = forgotStep === 2;
    let busy = false;
    head(c, 'QUÊN MẬT KHẨU', () => { if (!busy) { forgotStep = s2 ? 1 : 0; rebuild(); } });
    const send = (e: string, msg: Label, done: () => void) => {
        if (busy) return;
        if (!EMAIL.test(e)) { say(msg, errText('bad_email')); return; }
        busy = true;
        say(msg, 'Đang gửi mã...', true);
        Net.forgot(e).then((err) => {
            busy = false;
            if (err) { say(msg, errText(err)); return; }
            keep.email = e;
            done();
        });
    };
    if (!s2) {
        note(c, 'Bước 1/2. Nhập email đã đăng ký để nhận mã.');
        const email = input(c, 'Email', false, 254);
        email.string = keep.email;
        const msg = msgLine(c);
        const go = () => send(email.string.trim(), msg, () => { forgotStep = 2; if (c.n.isValid) rebuild(); });
        onEnter(email, go);
        cta(c, 'Gửi mã', go);
        return;
    }
    note(c, 'Bước 2/2. Mã đã gửi tới ' + keep.email + ', có hạn 15 phút.');
    const code = inputBtn(c, 'Mã 6 số', 'Gửi lại', () => send(keep.email, msg, () => say(msg, 'Đã gửi mã mới, xem hộp thư', true)), 6);
    const pass = input(c, 'Mật khẩu mới', true);
    const pass2 = input(c, 'Nhập lại mật khẩu', true);
    const msg = msgLine(c);
    const change = () => {
        if (busy) return;
        if (pass2.string !== pass.string) { say(msg, errText('pass_mismatch')); return; }
        busy = true;
        say(msg, 'Đang đổi mật khẩu...', true);
        Net.resetPassword(keep.email, code.string.trim(), pass.string).then((err) => {
            busy = false;
            if (err) { say(msg, errText(err)); return; }
            forgotStep = 0;
            regMode = false;
        });
    };
    onEnter(pass2, change);
    cta(c, 'Đổi mật khẩu', change);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** form đang ở chế độ đăng ký; chữ đã gõ được giữ lại khi chuyển chế độ */
let regMode = false;
/** 0 tắt, 1 nhập email, 2 nhập mã và mật khẩu mới */
let forgotStep = 0;
/** bảng tài khoản đang ở phần xác thực email */
let verifyView = false;
let account: AccountInfo | null = null;
let keep = { user: '', pass: '', email: '' };

function loginForm(c: Col, rebuild: () => void) {
    const reg = regMode;
    let busy = false;
    const mode = (r: boolean) => {
        if (busy || r === reg) return;
        keep = { user: user.string, pass: pass.string, email: email ? email.string : keep.email };
        regMode = r;
        rebuild();
    };
    tabs(c, reg, mode);
    note(c, reg ? 'Email dùng để lấy lại mật khẩu khi quên.' : 'Lưu tiến trình lên máy chủ và ghi danh Thiên Bảng.');
    const user = input(c, 'Đạo hiệu', false);
    const email = reg ? input(c, 'Email', false, 254) : null;
    if (email) email.string = keep.email;
    const pass = input(c, 'Mật khẩu', true);
    const pass2 = reg ? input(c, 'Nhập lại mật khẩu', true) : null;
    user.string = keep.user;
    pass.string = keep.pass;
    keep = { user: '', pass: '', email: '' };
    if (!reg) link(c.n, 'Quên mật khẩu?', c.iw / 2, c.take(28, 4), () => {
        if (busy) return;
        forgotStep = 1;
        rebuild();
    });
    const msg = msgLine(c, Net.googleError ? errText(Net.googleError) : '');
    if (!Net.googleError && Net.googlePending) say(msg, 'Đang đăng nhập Google...', true);
    Net.googleError = '';
    const go = () => {
        if (busy) return;
        if (email && !EMAIL.test(email.string.trim())) { say(msg, errText('bad_email')); return; }
        if (pass2 && pass2.string !== pass.string) { say(msg, errText('pass_mismatch')); return; }
        busy = true;
        say(msg, 'Đang kết nối...', true);
        Net.login(user.string.trim(), pass.string, reg, email ? email.string.trim() : '').then((err) => {
            busy = false;
            if (!err) regMode = false;
            if (!msg.isValid) return;
            if (err) say(msg, errText(err)); else rebuild();
        });
    };
    onEnter(pass2 || pass, go);
    cta(c, reg ? 'Tạo tài khoản' : 'Đăng nhập', go);
    divider(c, 'hoặc');
    mkButton(c.n, 'Đăng nhập bằng Google', 0, c.take(46, 16), c.iw, 46, '#a8483a', () => { // màu riêng: nút Google
        say(msg, 'Đang chuyển sang Google...', true);
        Net.loginGoogle();
    }, FS.button);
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
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
    mkLabel(ov, 'CHỌN DỮ LIỆU', FS.section, PAL.gold, 0, ph / 2 - 38, { bold: true, outline: true });
    mkLabel(ov, 'Dữ liệu trên máy này khác bản trên máy chủ. Bản không chọn sẽ mất.', FS.note, PAL.textDim, 0, ph / 2 - 84, { width: pw - 40, align: 'center' });
    const bw = pw - 60;
    const pick = (server: boolean) => { ov.destroy(); Net.resolve(server).then(onDone); };
    mkLabel(ov, 'Máy chủ: ' + summary(c.server.data), FS.note, WHITE, 0, 22, { width: bw, align: 'center' });
    mkButton(ov, 'Dùng bản trên máy chủ', 0, -18, bw, 44, BTN.ok, () => pick(true), P ? 15 : 17);
    mkLabel(ov, 'Máy này: ' + summary(Save.data), FS.note, WHITE, 0, -66, { width: bw, align: 'center' });
    mkButton(ov, 'Dùng bản trên máy này', 0, -106, bw, 44, BTN.gold, () => pick(false), P ? 15 : 17);
}

/** Thiên Bảng: xếp hạng thời gian sống, mỗi người một dòng; hai bảng toàn bộ và thí luyện tuần */
export function showBoard(parent: Node, w: number, h: number) {
    const P = h > w;
    const ov = overlay(parent, 'Board', w, h);
    const pw = P ? w - 20 : Math.min(760, w - 40), ph = P ? h - 60 : Math.min(640, h - 30);
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
    mkLabel(ov, 'THIÊN BẢNG', FS.section, PAL.gold, 0, ph / 2 - 40, { bold: true, outline: true });
    const online = mkLabel(ov, '', FS.note, rgba(150, 220, 170), pw / 2 - 20, ph / 2 - 40, { anchorX: 1 });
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
        charBtn = mkButton(ov, text, 0, ph / 2 - 132, Math.min(300, pw - 40), 36, id ? BTN.gold : BTN.back, () => {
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
        const info = mkLabel(list, 'Đang tải...', FS.body, PAL.textDim, 0, 0);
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
        tabs[i] = mkButton(ov, text, (i === 0 ? -1 : 1) * (tw / 2 + 6), ph / 2 - 86, tw, 38, on ? BTN.normal : BTN.back, () => {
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
    mkButton(ov, 'Đóng', 0, -ph / 2 + 36, 160, 44, BTN.normal, () => { for (const o of offs) o(); ov.destroy(); }, FS.button);
}

function fill(list: Node, b: Board, pw: number, P: boolean, top: number, rowH: number, maxRows: number, ph: number) {
    const fs = P ? 13 : 16, x0 = -pw / 2 + 24, x1 = pw / 2 - 24;
    const cols = P ? [x0, x0 + 40, x1 - 150, x1] : [x0, x0 + 56, x0 + 330, x1 - 190, x1];
    const head = P ? ['#', 'Đạo hiệu', 'Cảnh giới', 'Thời gian'] : ['#', 'Đạo hiệu', 'Nhân vật', 'Cảnh giới', 'Thời gian'];
    head.forEach((t, i) => mkLabel(list, t, fs - 1, PAL.textMute, cols[i], top + rowH - 6, { anchorX: i === head.length - 1 ? 1 : 0 }));
    if (!b.rows.length) mkLabel(list, 'Chưa có ai ghi danh.', fs, PAL.textDim, 0, top - 40);
    const me = Net.user ? Net.user.name : '';
    b.rows.slice(0, maxRows).forEach((r, i) => {
        const y = top - i * rowH;
        const c = r.name === me ? PAL.sky : r.rank <= 3 ? PAL.gold : WHITE;
        const ch = getCharacter(r.charId);
        const vals = P
            ? ['' + r.rank, r.name, r.realmName, fmtTime(r.time)]
            : ['' + r.rank, r.name, ch ? ch.name : r.charId, r.realmName + ' · cấp ' + r.level, fmtTime(r.time)];
        vals.forEach((t, j) => mkLabel(list, t, fs, c, cols[j], y, { anchorX: j === vals.length - 1 ? 1 : 0 }));
    });
    const foot = b.mine ? 'Hạng của đạo hữu: ' + b.mine.rank + ' · ' + fmtTime(b.mine.time)
        : Net.user ? 'Đạo hữu chưa có ván nào trên bảng này' : 'Đăng nhập trong Cài đặt để ghi danh Thiên Bảng';
    mkLabel(list, foot, fs, PAL.sky, 0, -ph / 2 + 84, { bold: true, width: pw - 40, align: 'center' });
}

/** Đạo hữu: chat thế giới và danh sách người đang online */
export function showSocial(parent: Node, w: number, h: number) {
    const P = h > w;
    const ov = overlay(parent, 'Social', w, h);
    const pw = P ? w - 20 : Math.min(760, w - 40), ph = P ? h - 60 : Math.min(640, h - 30);
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
    mkLabel(ov, 'ĐẠO HỮU', FS.section, PAL.gold, 0, ph / 2 - 40, { bold: true, outline: true });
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
        tabs[i] = mkButton(ov, text, (i === 0 ? -1 : 1) * (tw / 2 + 6), ph / 2 - 86, tw, 38, cur === i ? BTN.normal : BTN.back, () => open(i), P ? 14 : 16);
    };
    open(0);
    mkButton(ov, 'Đóng', 0, -ph / 2 + 36, 160, 44, BTN.normal, () => { for (const o of offs) o(); ov.destroy(); }, FS.button);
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
            const c = l.sys ? PAL.textMute : l.name === me ? PAL.sky : WHITE;
            const lab = mkLabel(lines, l.sys ? l.text : l.name + ': ' + l.text, fs, c, x0, y, { anchorX: 0, anchorY: 0, width: lw });
            const lh = labelHeight(lab);
            if (y + lh > top) { lab.node.destroy(); break; }
            y += lh + 6;
        }
        if (!Net.chatLog.length) mkLabel(lines, 'Chưa có ai lên tiếng. Chào các đạo hữu một câu.', fs, PAL.textMute, 0, (top + bottom) / 2, { width: lw, align: 'center' });
    };
    offs.push(Net.on('chat', draw));
    draw();
    if (!Net.user) {
        mkLabel(body, 'Đăng nhập trong Cài đặt để trò chuyện', fs, PAL.sky, 0, inputY, { width: lw, align: 'center' });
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
    mkButton(body, 'Gửi', pw / 2 - 24 - bw / 2, inputY, bw, 44, BTN.ok, send, P ? 15 : 17);
}

function whoTab(body: Node, pw: number, ph: number, P: boolean, offs: (() => void)[]) {
    const fs = P ? 13 : 16, x0 = -pw / 2 + 24, x1 = pw / 2 - 24, rowH = P ? 32 : 36;
    const top = ph / 2 - 156, minY = -ph / 2 + 120;
    const maxRows = Math.max(3, Math.floor((top - minY) / rowH) + 1);
    const cols = P ? [x0, x0 + 180, x1] : [x0, x0 + 250, x0 + 430, x1];
    const head = P ? ['Đạo hiệu', 'Cảnh giới', 'Đang'] : ['Đạo hiệu', 'Nhân vật', 'Cảnh giới', 'Đang'];
    head.forEach((t, i) => mkLabel(body, t, fs - 1, PAL.textMute, cols[i], top + rowH - 6, { anchorX: i === head.length - 1 ? 1 : 0 }));
    const list = mkNode('List', body);
    const info = mkLabel(body, Net.online > 0 ? 'Đang tải...' : 'Chưa kết nối được máy chủ', fs, PAL.textDim, 0, 0);
    const draw = () => {
        if (!list.isValid) return;
        list.destroyAllChildren();
        info.node.active = false;
        const me = Net.user ? Net.user.name : '';
        Net.whoList.slice(0, maxRows).forEach((r, i) => {
            const y = top - i * rowH;
            const c = r.name === me ? PAL.sky : r.playing ? WHITE : PAL.textDim;
            const ch = getCharacter(r.char);
            const realm = r.char ? REALMS[Math.min(REALMS.length - 1, r.realm)].name : '';
            const doing = r.playing ? 'Đang luyện' : 'Ở sảnh';
            const vals = P ? [r.name, realm, doing] : [r.name, ch ? ch.name : '', realm, doing];
            vals.forEach((t, j) => mkLabel(list, t, fs, c, cols[j], y, { anchorX: j === vals.length - 1 ? 1 : 0 }));
        });
        const more = Net.whoList.length - maxRows;
        const foot = Net.whoList.length + ' đạo hữu' + (Net.whoGuests ? ' và ' + Net.whoGuests + ' khách' : '') + ' đang online'
            + (more > 0 ? ', ' + more + ' người không hiện hết' : '');
        mkLabel(list, foot, fs, PAL.sky, 0, -ph / 2 + 84, { bold: true, width: pw - 40, align: 'center' });
    };
    offs.push(Net.on('who', draw));
    Net.who();
    const timer = setInterval(() => { if (list.isValid) Net.who(); else clearInterval(timer); }, 10000);
    offs.push(() => clearInterval(timer));
}
