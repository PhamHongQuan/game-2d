import { Node, Graphics, Label, EditBox, Color, UITransform, EventTouch, tween, Tween } from 'cc';
import { mkNode, mkClose, mkOverlay, mkGfx, mkLabel, mkButton, rgba, panel, fmtTime, setText, fontPx, uiFont, labelHeight, labelWidth, WHITE, PAL, BTN, FS, RAD } from '../core/UI';
import { Net } from '../core/Net';
import { Audio } from '../core/Audio';
import type { Board, AccountInfo, TeamBoard } from '../core/Net';
import { Save, weekIndex } from '../core/Save';
import type { SaveData } from '../core/Save';
import { getCharacter, CHARACTERS } from '../data/Characters';
import { REALMS } from '../data/Realms';
import { Sprites } from '../game/Sprites';

const ERRORS: { [code: string]: string } = {
    offline: 'Không kết nối được máy chủ',
    username_taken: 'Đạo hiệu này đã có người lấy',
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

/** ô nhiều dòng là thẻ textarea HTML đè lên canvas: thanh cuộn mặc định trắng toát, đổi sang màu game */
let scrollCss = false;
function styleScrollbar() {
    if (scrollCss || typeof document === 'undefined') return;
    scrollCss = true;
    const thumb = PAL.bronze.toCSS('#rrggbb'), hover = PAL.gold.toCSS('#rrggbb');
    const st = document.createElement('style');
    st.textContent = `textarea{scrollbar-width:thin;scrollbar-color:${thumb} transparent}`
        + `textarea::-webkit-scrollbar{width:8px}textarea::-webkit-scrollbar-track{background:transparent}`
        + `textarea::-webkit-scrollbar-thumb{background:${thumb}}textarea::-webkit-scrollbar-thumb:hover{background:${hover}}`;
    document.head.appendChild(st);
}

export function mkInput(parent: Node, x: number, y: number, w: number, h: number, hint: string, password: boolean, size: number, multi = false): EditBox {
    const holder = mkNode('Input', parent, x, y, w, h);
    panel(holder.addComponent(Graphics), -w / 2, -h / 2, w, h, RAD.small, rgba(10, 12, 22, 255), rgba(255, 255, 255, 90), 2);
    const n = mkNode('EditBox', holder, 0, 0, w - 20, h);
    // EditBox chọn thẻ input hay textarea lúc node bật: cấu hình khi node còn tắt để ra ô một dòng
    n.active = false;
    if (multi) styleScrollbar();
    const eb = n.addComponent(EditBox);
    eb.inputMode = multi ? EditBox.InputMode.ANY : EditBox.InputMode.SINGLE_LINE;
    if (password) eb.inputFlag = EditBox.InputFlag.PASSWORD;
    eb.returnType = multi ? EditBox.KeyboardReturnType.DEFAULT : EditBox.KeyboardReturnType.DONE;
    eb.maxLength = password ? 72 : 20;
    n.active = true;
    // Cocos đọc placeholder từ nhãn, nhãn chỉ có sau khi node bật: gán trước đó thì mất, hiện chữ mặc định "label"
    eb.placeholder = hint;
    const style = (l: Label | null, c: Color) => {
        if (!l) return;
        const f = uiFont();
        if (f) { l.useSystemFont = false; l.font = f; }
        l.fontSize = fontPx(size);
        l.lineHeight = fontPx(size) + 4;
        l.color = c;
        l.horizontalAlign = Label.HorizontalAlign.LEFT;
        l.verticalAlign = multi ? Label.VerticalAlign.TOP : Label.VerticalAlign.CENTER;
        // EditBox tự đặt chữ theo góc trên trái nên lệch khỏi khung: ép chữ nằm giữa ô theo chiều dọc
        l.overflow = Label.Overflow.CLAMP;
        const t = l.node.getComponent(UITransform);
        if (t) { t.setAnchorPoint(0, 0.5); t.setContentSize(w - 36, multi ? h - 20 : h); }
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
            else (forgotStep ? forgotForm : pendingReg ? regVerifyForm : loginForm)(c, rebuild);
            mkButton(c.n, 'Đóng', 0, c.take(44, 20), 160, 44, BTN.back, close, FS.button);
        });
    };
    const off = Net.on('auth', rebuild);
    rebuild();
}

/** góp ý gửi qua email cho dev, chỉ mở khi đã đăng nhập. Nút hiện đếm ngược khi chưa tới lượt gửi */
export function showFeedback(parent: Node, w: number, h: number) {
    const ov = overlay(parent, 'Feedback', w, h);
    const P = h > w, MAX = 1000;
    sheet(mkNode('Frame', ov), Math.min(P ? 480 : 560, w - 24), P, (c) => {
        let busy = false, until = 0, btn: Node | null = null, waiting = false;
        head(c, 'GÓP Ý', () => { if (!busy) ov.destroy(); });
        const boxH = P ? 160 : 200;
        const text = mkInput(c.n, 0, c.take(boxH), c.iw, boxH, 'Lỗi gặp phải, điều muốn thêm...', false, FS.button, true);
        text.maxLength = MAX;
        const count = mkLabel(c.n, '0/' + MAX, FS.note, PAL.textMute, c.iw / 2, c.take(20, 6), { anchorX: 1 });
        text.node.on(EditBox.EventType.TEXT_CHANGED, () => setText(count, text.string.length + '/' + MAX));
        const msg = msgLine(c);
        const by = c.take(48, 8);
        const left = () => Math.ceil((until - Date.now()) / 1000);
        const setWait = (sec: number) => { until = Date.now() + sec * 1000; draw(); };
        const send = () => {
            const t = text.string.trim();
            if (busy || left() > 0) return;
            if (t.length < 5) { say(msg, 'Viết thêm chút nữa'); return; }
            busy = true;
            say(msg, 'Đang gửi...', true);
            Net.feedback(t).then((r) => {
                busy = false;
                if (r.wait) setWait(r.wait);
                if (r.error === 'rate_limited') { say(msg, ''); return; }
                if (r.error) { say(msg, errText(r.error)); return; }
                if (text.isValid) { text.string = ''; setText(count, '0/' + MAX); }
                say(msg, 'Đã gửi, cảm ơn đạo hữu', true);
            });
        };
        // hai trạng thái: chờ thì nút tắt kèm đồng hồ, hết chờ thì dựng lại nút bấm được
        const draw = () => {
            if (!c.n.isValid) { Tween.stopAllByTarget(c.n); return; }
            const s = left();
            if (btn && s <= 0 && !waiting) return;
            if (s > 0 && waiting && btn) { const l = btn.getComponentInChildren(Label); if (l) setText(l, 'Gửi lại sau ' + fmtTime(s)); return; }
            waiting = s > 0;
            if (btn) btn.destroy();
            btn = mkButton(c.n, waiting ? 'Gửi lại sau ' + fmtTime(s) : 'Gửi góp ý', 0, by, c.iw, 48, BTN.ok, send, FS.button, !waiting);
        };
        draw();
        tween(c.n).repeatForever(tween().delay(1).call(draw)).start();
        Net.feedback().then((r) => { if (r.wait) setWait(r.wait); });
    });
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
            (forgotStep ? forgotForm : pendingReg ? regVerifyForm : loginForm)(c, rebuild);
            if (!forgotStep && !pendingReg) mkButton(c.n, 'Chơi không cần đăng nhập', 0, c.take(44, 20), c.iw, 44, BTN.back, done, FS.button);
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
    if (Net.conflict) say(st, 'Dữ liệu trên máy và máy chủ khác nhau, cần chọn bản giữ lại', true);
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
        const email = input(c, 'Email', false, 254);
        email.string = keep.email;
        const msg = msgLine(c);
        const go = () => send(email.string.trim(), msg, () => { forgotStep = 2; if (c.n.isValid) rebuild(); });
        onEnter(email, go);
        cta(c, 'Gửi mã', go);
        return;
    }
    note(c, 'Mã đã gửi tới ' + keep.email + ', có hạn 15 phút.');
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
/** đã gửi đăng ký, đang chờ nhập mã email */
let pendingReg: { user: string; pass: string; email: string } | null = null;
let keep = { user: '', pass: '', email: '' };

/** đăng ký xong phải nhập mã email mới có tài khoản */
function regVerifyForm(c: Col, rebuild: () => void) {
    const r = pendingReg;
    if (!r) return;
    let busy = false;
    head(c, 'XÁC THỰC EMAIL', () => {
        if (busy) return;
        keep = { user: r.user, pass: r.pass, email: r.email };
        pendingReg = null;
        regMode = true;
        rebuild();
    });
    note(c, 'Mã đã gửi tới ' + r.email + ', có hạn 15 phút.');
    const run = (p: Promise<string>, wait: string, ok: string) => {
        busy = true;
        say(msg, wait, true);
        p.then((err) => {
            busy = false;
            if (err) say(msg, errText(err)); else if (ok) say(msg, ok, true);
        });
    };
    const code = inputBtn(c, 'Mã 6 số', 'Gửi lại', () => { if (!busy) run(Net.register(r.user, r.pass, r.email), 'Đang gửi mã...', 'Đã gửi mã mới, xem hộp thư'); }, 6);
    const msg = msgLine(c);
    const confirm = () => {
        if (busy) return;
        run(Net.registerVerify(r.user, code.string.trim()).then((err) => { if (!err) pendingReg = null; return err; }), 'Đang kiểm tra...', '');
    };
    onEnter(code, confirm);
    cta(c, 'Tạo tài khoản', confirm);
}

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
    if (reg) note(c, 'Email dùng để lấy lại mật khẩu khi quên.');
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
        const u = user.string.trim(), e = email ? email.string.trim() : '';
        (reg ? Net.register(u, pass.string, e) : Net.login(u, pass.string)).then((err) => {
            busy = false;
            if (!err && reg) pendingReg = { user: u, pass: pass.string, email: e };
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

/** khung chung của Thiên Bảng và Đạo Hữu: nền, tiêu đề, nút quay lại, hai tab; below là mép trên phần nội dung dưới tab */
interface Big {
    ov: Node; pw: number; ph: number; P: boolean;
    x0: number; x1: number; fs: number;
    offs: (() => void)[];
    close: () => void;
    tabY: number; below: number;
}

function bigFrame(parent: Node, w: number, h: number, name: string, title: string): Big {
    const P = h > w;
    const ov = overlay(parent, name, w, h);
    const pw = P ? w - 20 : Math.min(760, w - 40), ph = P ? h - 60 : Math.min(640, h - 30);
    panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, RAD.big, PAL.panel, PAL.gold, 2);
    const ty = ph / 2 - (P ? 32 : 38);
    mkLabel(ov, title, FS.section, PAL.gold, 0, ty, { bold: true, outline: true });
    const offs: (() => void)[] = [];
    const close = () => { for (const o of offs) o(); ov.destroy(); };
    mkClose(ov, pw, ph, close);
    const tabY = ty - (P ? 52 : 62);
    const below = tabY - (P ? 18 : 20) - 12;
    return { ov, pw, ph, P, x0: -pw / 2 + 24, x1: pw / 2 - 24, fs: FS.body, offs, close, tabY, below };
}

/** các tab chia đều bề ngang, tab đang chọn sáng hơn */
function bigTabs(B: Big, names: string[], cur: number, pick: (i: number) => void): Node[] {
    const n = names.length, iw = B.x1 - B.x0, tw = (iw - 12 * (n - 1)) / n, th = B.P ? 36 : 40;
    return names.map((t, i) => mkButton(B.ov, t, -iw / 2 + tw / 2 + i * (tw + 12), B.tabY, tw, th, i === cur ? BTN.tab : BTN.tabOff, () => pick(i), FS.button));
}

/** khung tối chứa danh sách, mép trên top, mép dưới bottom */
function listBox(parent: Node, B: Big, top: number, bottom: number) {
    const edge = PAL.textMute.clone();
    edge.a = 60;
    panel(mkGfx('Box', parent), B.x0, bottom, B.x1 - B.x0, top - bottom, RAD.small, PAL.panelDeep, edge, 2);
}

/** dòng tiêu đề cột trong khung và vạch kẻ dưới nó; trả về tâm y của hàng đầu tiên */
function colHead(parent: Node, B: Big, top: number, cols: number[], names: string[], rowH: number): number {
    const y = top - 20;
    names.forEach((t, i) => mkLabel(parent, t, FS.note, PAL.textMute, cols[i], y, { anchorX: i === names.length - 1 ? 1 : 0 }));
    const g = mkGfx('Line', parent);
    const c = PAL.textMute.clone();
    c.a = 60;
    g.strokeColor = c;
    g.lineWidth = 2;
    g.moveTo(B.x0 + 8, top - 40);
    g.lineTo(B.x1 - 8, top - 40);
    g.stroke();
    return top - 44 - rowH / 2;
}

/** nền một hàng: hàng chẵn hơi sáng, hàng của mình viền xanh */
function rowBg(parent: Node, B: Big, y: number, rowH: number, i: number, mine: boolean) {
    if (i % 2 === 1 && !mine) return;
    const g = mkGfx('Row', parent);
    const fill = mine ? PAL.sky.clone() : WHITE.clone();
    fill.a = mine ? 28 : 8;
    panel(g, B.x0 + 6, y - rowH / 2 + 2, B.x1 - B.x0 - 12, rowH - 4, 6, fill, mine ? PAL.sky : undefined, 2);
}

/** thẻ dưới cùng của khung: chữ bên trái, nút hoặc chữ nổi bật bên phải */
function footCard(parent: Node, B: Big, y: number, h: number, text: string, right: string, btn?: () => void) {
    const edge = PAL.gold.clone();
    edge.a = 70;
    panel(mkGfx('Card', parent), B.x0, y - h / 2, B.x1 - B.x0, h, RAD.small, PAL.panelDeep, edge, 2);
    mkLabel(parent, text, FS.body, PAL.textDim, B.x0 + 16, y, { anchorX: 0 });
    if (btn) {
        const bw = B.P ? 110 : 140;
        mkButton(parent, right, B.x1 - 8 - bw / 2, y, bw, h - 14, BTN.ok, btn, FS.button);
    } else if (right) mkLabel(parent, right, FS.section, PAL.gold, B.x1 - 16, y, { anchorX: 1, bold: true });
}

/** tên trường phái ngắn: Kiếm tu, Phù tu... */
function school(id: string): string {
    const c = CHARACTERS.find((x) => x.id === id);
    return c ? c.title.split(' ').slice(0, 2).join(' ') : '';
}

/** Thiên Bảng: xếp hạng thời gian sống, mỗi người một dòng; hai bảng toàn bộ và thí luyện tuần */
export function showBoard(parent: Node, w: number, h: number) {
    const B = bigFrame(parent, w, h, 'Board', 'THIÊN BẢNG');
    const { ov, P, ph } = B;
    const chars = [''].concat(CHARACTERS.filter((c) => c.available).map((c) => c.id));
    let weekly = 0, ci = 0, seq = 0;
    let tabs: Node[] = [], chips: Node[] = [];
    const chipH = P ? 32 : 34, chipY = B.below - chipH / 2;
    // chật thì chia hai hàng
    const perRow = (B.x1 - B.x0) / chars.length >= 96 ? chars.length : Math.ceil(chars.length / 2);
    const chipRows = Math.ceil(chars.length / perRow);
    const boxTop = chipY - chipH / 2 - (chipRows - 1) * (chipH + 8) - 12;
    const footH = P ? 50 : 56, footY = -ph / 2 + 16 + footH / 2, boxBottom = footY + footH / 2 + 12;
    const list = mkNode('List', ov);
    const build = () => {
        for (const t of tabs) t.destroy();
        for (const c of chips) c.destroy();
        tabs = bigTabs(B, ['Toàn bộ', 'Thí luyện tuần', 'Đấu đội'], weekly, (i) => { weekly = i; build(); load(); });
        if (weekly === 2) { chips = []; return; } // bảng đội không lọc theo trường phái
        const cw = ((B.x1 - B.x0) - (perRow - 1) * 8) / perRow;
        chips = chars.map((id, i) => {
            const r = Math.floor(i / perRow), k = i % perRow;
            const inRow = Math.min(perRow, chars.length - r * perRow);
            const x = -((inRow - 1) * (cw + 8)) / 2 + k * (cw + 8);
            return mkButton(ov, id ? school(id) : 'Tất cả', x, chipY - r * (chipH + 8), cw, chipH, i === ci ? BTN.gold : BTN.tabOff, () => { ci = i; build(); load(); }, FS.note);
        });
    };
    const load = () => {
        const my = ++seq;
        list.destroyAllChildren();
        listBox(list, B, boxTop, boxBottom);
        const info = mkLabel(list, 'Đang tải...', FS.body, PAL.textDim, 0, (boxTop + boxBottom) / 2);
        if (weekly === 2) {
            // không có hàng chip trường phái: danh sách kéo lên sát dưới tab
            Net.teamBoard(weekIndex()).then((r) => {
                if (!list.isValid || my !== seq) return;
                if (!r.ok || !r.data) { setText(info, errText(r.error)); return; }
                info.node.destroy();
                teamFill(list, B, r.data, B.below + 8, boxBottom, footY, footH);
            });
            return;
        }
        Net.board(weekly === 1, weekIndex(), chars[ci]).then((r) => {
            if (!list.isValid || my !== seq) return;
            if (!r.ok || !r.data) { setText(info, errText(r.error)); return; }
            info.node.destroy();
            fill(list, B, r.data, boxTop, boxBottom, footY, footH, () => showAccount(parent, w, h));
        });
    };
    build();
    load();
    B.offs.push(Net.on('record', load), Net.on('auth', load));
}

function fill(list: Node, B: Big, b: Board, top: number, bottom: number, footY: number, footH: number, login: () => void) {
    const { P, x0, x1, fs } = B;
    const rowH = P ? 34 : 38, rx = x0 + (P ? 26 : 32);
    const cols = P ? [x0 + 10, x0 + 58, x1 - 150, x1 - 12] : [x0 + 12, x0 + 72, x0 + 300, x1 - 220, x1 - 16];
    const names = P ? ['Hạng', 'Đạo hiệu', 'Cảnh giới', 'Sống'] : ['Hạng', 'Đạo hiệu', 'Trường phái', 'Cảnh giới', 'Sống được'];
    const y0 = colHead(list, B, top, cols, names, rowH);
    const maxRows = Math.max(3, Math.floor((y0 + rowH / 2 - bottom - 6) / rowH));
    const me = Net.user ? Net.user.name : '';
    if (!b.rows.length) {
        const cy = (y0 + bottom) / 2;
        mkLabel(list, 'Chưa có ai ghi danh.', fs, PAL.textDim, 0, cy);
    }
    const medal = [PAL.gold, PAL.textDim, PAL.bronze];
    b.rows.slice(0, maxRows).forEach((r, i) => {
        const y = y0 - i * rowH, mine = r.name === me;
        rowBg(list, B, y, rowH, i, mine);
        if (r.rank <= 3) {
            const g = mkGfx('Medal', list);
            g.fillColor = medal[r.rank - 1];
            g.circle(rx, y, P ? 11 : 13);
            g.fill();
            mkLabel(list, '' + r.rank, FS.note, PAL.panel, rx, y + 1, { bold: true });
        } else mkLabel(list, '' + r.rank, fs, PAL.textMute, rx, y);
        const c = mine ? PAL.sky : WHITE;
        const vals = P ? [r.name, r.realmName, fmtTime(r.time)]
            : [r.name, school(r.charId), r.realmName + ' · cấp ' + r.level, fmtTime(r.time)];
        vals.forEach((t, j) => {
            const last = j === vals.length - 1;
            mkLabel(list, t, fs, last ? PAL.gold : j === 0 ? c : PAL.textDim, cols[j + 1], y, { anchorX: last ? 1 : 0, bold: j === 0 || last });
        });
    });
    if (b.mine) footCard(list, B, footY, footH, 'Hạng của đạo hữu', '#' + b.mine.rank + ' · ' + fmtTime(b.mine.time));
    else if (Net.user) footCard(list, B, footY, footH, 'Đạo hữu chưa có ván nào trên bảng này', '');
    else footCard(list, B, footY, footH, P ? 'Đăng nhập để ghi danh' : 'Đăng nhập để ghi danh Thiên Bảng', 'Đăng nhập', login);
}

/** Thiên Bảng đội: mỗi dòng một đội, tên các thành viên */
function teamFill(list: Node, B: Big, b: TeamBoard, top: number, bottom: number, footY: number, footH: number) {
    const { P, x0, x1 } = B;
    list.destroyAllChildren();
    listBox(list, B, top, bottom);
    const rowH = P ? 34 : 38, rx = x0 + (P ? 26 : 32);
    const cols = P ? [x0 + 10, x0 + 58, x1 - 12] : [x0 + 12, x0 + 72, x1 - 200, x1 - 16];
    const names = P ? ['Hạng', 'Đội', 'Sống'] : ['Hạng', 'Đội', 'Cấp', 'Sống được'];
    const y0 = colHead(list, B, top, cols, names, rowH);
    const maxRows = Math.max(3, Math.floor((y0 + rowH / 2 - bottom - 6) / rowH));
    const me = Net.user ? Net.user.name : '';
    if (!b.rows.length) mkLabel(list, 'Chưa có đội nào ghi danh.', FS.body, PAL.textDim, 0, (y0 + bottom) / 2);
    const medal = [PAL.gold, PAL.textDim, PAL.bronze];
    const teamW = (P ? x1 - 90 : x1 - 230) - cols[1];
    b.rows.slice(0, maxRows).forEach((r, i) => {
        const y = y0 - i * rowH, mine = r.names.indexOf(me) >= 0;
        rowBg(list, B, y, rowH, i, mine);
        if (r.rank <= 3) {
            const g = mkGfx('Medal', list);
            g.fillColor = medal[r.rank - 1];
            g.circle(rx, y, P ? 11 : 13);
            g.fill();
            mkLabel(list, '' + r.rank, FS.note, PAL.panel, rx, y + 1, { bold: true });
        } else mkLabel(list, '' + r.rank, FS.body, PAL.textMute, rx, y);
        const team = mkLabel(list, r.names.join(', '), P ? FS.note : FS.body, mine ? PAL.sky : WHITE, cols[1], y, { anchorX: 0, bold: true });
        // đội đông tên dài: thu chữ cho vừa cột thay vì tràn sang cột bên
        const tw = labelWidth(team);
        if (tw > teamW) team.node.setScale(teamW / tw, teamW / tw, 1);
        if (!P) mkLabel(list, 'cấp ' + r.level, FS.body, PAL.textDim, cols[2], y, { anchorX: 0 });
        mkLabel(list, fmtTime(r.time), FS.body, PAL.gold, cols[cols.length - 1], y, { anchorX: 1, bold: true });
    });
    if (b.mine) footCard(list, B, footY, footH, 'Đội tốt nhất của đạo hữu', '#' + b.mine.rank + ' · ' + fmtTime(b.mine.time));
    else if (Net.user) footCard(list, B, footY, footH, 'Đạo hữu chưa có ván đội nào tuần này', '');
}

/** Đạo hữu: chat thế giới và danh sách người đang online */
export function showSocial(parent: Node, w: number, h: number) {
    const B = bigFrame(parent, w, h, 'Social', 'ĐẠO HỮU');
    const body = mkNode('Body', B.ov);
    const own: (() => void)[] = [];
    let tabs: Node[] = [];
    let cur = 0;
    const open = (i: number) => {
        cur = i;
        for (const o of own) o();
        own.length = 0;
        body.destroyAllChildren();
        for (const t of tabs) t.destroy();
        const n = Net.online > 0 ? ' · ' + Net.online : '';
        tabs = bigTabs(B, ['Trò chuyện', 'Đang online' + n], cur, open);
        const top = B.below;
        if (i === 0) chatTab(body, B, top, own, () => showAccount(parent, w, h));
        else whoTab(body, B, top, own);
    };
    B.offs.push(() => { for (const o of own) o(); });
    B.offs.push(Net.on('auth', () => { if (body.isValid) open(cur); }));
    open(0);
}

function chatTab(body: Node, B: Big, top: number, offs: (() => void)[], login: () => void) {
    const { P, x0, x1, ph } = B;
    const barH = P ? 44 : 48, barY = -ph / 2 + 16 + barH / 2, bottom = barY + barH / 2 + 12;
    listBox(body, B, top, bottom);
    const lines = mkNode('Lines', body);
    const lw = x1 - x0 - 32, lx = x0 + 16;
    // vẽ từ tin mới nhất ở dưới lên, hết chỗ thì dừng
    const draw = () => {
        if (!lines.isValid) return;
        lines.destroyAllChildren();
        const me = Net.user ? Net.user.name : '';
        let y = bottom + 12;
        for (let i = Net.chatLog.length - 1; i >= 0; i--) {
            const l = Net.chatLog[i];
            if (l.sys) {
                const s = mkLabel(lines, l.text, FS.note, PAL.textMute, 0, y, { anchorY: 0, width: lw, align: 'center' });
                const sh = labelHeight(s);
                if (y + sh > top - 12) { s.node.destroy(); break; }
                y += sh + 10;
                continue;
            }
            const t = mkLabel(lines, l.text, FS.body, PAL.text, lx, y, { anchorX: 0, anchorY: 0, width: lw });
            const th = labelHeight(t);
            const n = mkLabel(lines, l.name, FS.note, l.name === me ? PAL.sky : PAL.gold, lx, y + th + 2, { anchorX: 0, anchorY: 0, bold: true });
            const total = th + 2 + labelHeight(n);
            if (y + total > top - 12) { t.node.destroy(); n.node.destroy(); break; }
            y += total + 12;
        }
        if (!Net.chatLog.length) mkLabel(lines, 'Chưa có ai lên tiếng.', FS.body, PAL.textMute, 0, (top + bottom) / 2);
    };
    offs.push(Net.on('chat', draw));
    draw();
    if (!Net.user) {
        footCard(body, B, barY, barH, 'Đăng nhập để trò chuyện', 'Đăng nhập', login);
        return;
    }
    const bw = P ? 80 : 110, iw = x1 - x0 - bw - 10;
    const eb = mkInput(body, x0 + iw / 2, barY, iw, barH, 'Nhắn với các đạo hữu', false, P ? 15 : 17);
    eb.maxLength = 120;
    const send = () => {
        const t = eb.string.trim();
        if (!t) return;
        Net.chat(t);
        eb.string = '';
    };
    eb.node.on(EditBox.EventType.EDITING_RETURN, send);
    mkButton(body, 'Gửi', x1 - bw / 2, barY, bw, barH, BTN.ok, send, FS.button);
}

function whoTab(body: Node, B: Big, top: number, offs: (() => void)[]) {
    const { P, x0, x1, ph, fs } = B;
    const rowH = P ? 34 : 38, footY = -ph / 2 + 30, bottom = footY + 26;
    listBox(body, B, top, bottom);
    const dotX = x0 + 20;
    const cols = P ? [x0 + 36, x1 - 210, x1 - 12] : [x0 + 40, x0 + 290, x1 - 300, x1 - 16];
    const names = P ? ['Đạo hiệu', 'Cảnh giới', 'Đang ở'] : ['Đạo hiệu', 'Trường phái', 'Cảnh giới', 'Đang ở'];
    const y0 = colHead(body, B, top, cols, names, rowH);
    const maxRows = Math.max(3, Math.floor((y0 + rowH / 2 - bottom - 6) / rowH));
    const list = mkNode('List', body);
    const info = mkLabel(body, Net.online > 0 ? 'Đang tải...' : 'Chưa kết nối được máy chủ', fs, PAL.textDim, 0, (y0 + bottom) / 2);
    const draw = () => {
        if (!list.isValid) return;
        list.destroyAllChildren();
        info.node.active = !Net.whoList.length;
        if (!Net.whoList.length) setText(info, 'Chưa có đạo hữu nào online.');
        const me = Net.user ? Net.user.name : '';
        Net.whoList.slice(0, maxRows).forEach((r, i) => {
            const y = y0 - i * rowH, mine = r.name === me;
            rowBg(list, B, y, rowH, i, mine);
            const g = mkGfx('Dot', list);
            g.fillColor = r.playing ? PAL.jade : PAL.textMute;
            g.circle(dotX, y, 5);
            g.fill();
            const realm = r.char ? REALMS[Math.min(REALMS.length - 1, r.realm)].name : '';
            const doing = r.playing ? 'Trong trận' : 'Sảnh chờ';
            const vals = P ? [r.name, realm, doing] : [r.name, school(r.char), realm, doing];
            vals.forEach((t, j) => {
                const last = j === vals.length - 1;
                const c = j === 0 ? (mine ? PAL.sky : WHITE) : last ? (r.playing ? PAL.jade : PAL.textMute) : PAL.textDim;
                mkLabel(list, t, fs, c, cols[j], y, { anchorX: last ? 1 : 0, bold: j === 0 });
            });
        });
        const more = Net.whoList.length - maxRows;
        const foot = Net.whoList.length + ' đạo hữu' + (Net.whoGuests ? ' và ' + Net.whoGuests + ' khách' : '') + ' đang online'
            + (more > 0 ? ', còn ' + more + ' người không hiện hết' : '');
        mkLabel(list, foot, FS.note, PAL.textMute, 0, footY, { width: x1 - x0, align: 'center' });
    };
    offs.push(Net.on('who', draw));
    Net.who();
    const timer = setInterval(() => { if (list.isValid) Net.who(); else clearInterval(timer); }, 10000);
    offs.push(() => clearInterval(timer));
}
