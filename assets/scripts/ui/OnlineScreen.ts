import { Node, Graphics, Label, EditBox, Color, UITransform } from 'cc';
import { mkNode, mkOverlay, mkGfx, mkLabel, mkButton, rgba, panel, fmtTime, setText, fontPx, uiFont, labelHeight, WHITE, PAL, BTN, FS, RAD } from '../core/UI';
import { Net } from '../core/Net';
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

/** bảng tài khoản: đăng nhập, đăng ký, xem trạng thái đồng bộ, đăng xuất */
export function showAccount(parent: Node, w: number, h: number) {
    const P = h > w;
    const ov = overlay(parent, 'Account', w, h);
    const pw = Math.min(480, w - 24);
    const frame = mkNode('Frame', ov);
    // đăng nhập hay đăng xuất đổi chiều cao khung: dựng lại cả khung, không chỉ phần ruột
    const rebuild = () => {
        frame.destroyAllChildren();
        if (!Net.user) verifyView = false;
        const ph = Net.user ? 460 : forgotStep ? 360 + 40 * forgotStep : regMode ? 548 : 526;
        panel(mkGfx('Panel', frame), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(frame, 'TÀI KHOẢN', FS.section, PAL.gold, 0, ph / 2 - 40, { bold: true, outline: true });
        const body = mkNode('Body', frame);
        if (Net.user) (verifyView ? verifyForm : loggedIn)(body, pw, P, rebuild);
        else (forgotStep ? forgotForm : loginForm)(body, pw, P, rebuild);
        mkButton(frame, 'Đóng', 0, -ph / 2 + 36, 160, 44, BTN.normal, () => { off(); ov.destroy(); }, FS.button);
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
        const ph = forgotStep ? 400 + 40 * forgotStep : regMode ? 588 : 544;
        mkLabel(box, 'TU TIÊN · VẠN YÊU SINH TỒN', P ? 22 : 34, PAL.gold, 0, ph / 2 + (P ? 34 : 44), { bold: true, outline: true, width: w - 30 });
        panel(mkGfx('Panel', box), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 245), PAL.gold, 3);
        mkLabel(box, forgotStep ? 'QUÊN MẬT KHẨU' : regMode ? 'ĐĂNG KÝ' : 'ĐĂNG NHẬP', FS.section, PAL.gold, 0, ph / 2 - 40, { bold: true, outline: true });
        (forgotStep ? forgotForm : loginForm)(mkNode('Body', box), pw, P, rebuild);
        mkButton(box, 'Chơi không cần đăng nhập', 0, -ph / 2 + 44, pw - 60, 44, BTN.normal, done, P ? 15 : 17);
    };
    const off = Net.on('auth', rebuild);
    rebuild();
}

function say(l: Label, text: string, ok = false) {
    if (!l.isValid) return;
    l.color = ok ? PAL.textDim : PAL.soft;
    setText(l, text);
}

function loggedIn(body: Node, pw: number, P: boolean, rebuild: () => void) {
    mkLabel(body, 'Đạo hiệu: ' + (Net.user ? Net.user.name : ''), P ? 18 : 22, WHITE, 0, 130, { bold: true });
    const em = mkLabel(body, 'Đang tải email...', FS.note, PAL.textDim, 0, 94, { width: pw - 40, align: 'center' });
    Net.me().then((a) => {
        if (!a || !em.isValid) return;
        account = a;
        setText(em, !a.email ? 'Chưa có email, thêm email để lấy lại mật khẩu khi quên'
            : 'Email: ' + a.email + (a.emailVerified ? ', đã xác thực' : ', chưa xác thực'));
        if (!a.emailVerified && !a.google) {
            mkButton(body, a.email ? 'Xác thực email' : 'Thêm email', 0, 50, 220, 40, BTN.gold, () => { verifyView = true; rebuild(); }, P ? 15 : 17);
        }
    });
    const st = mkLabel(body, '', FS.note, PAL.textDim, 0, 4, { width: pw - 40, align: 'center' });
    const status = () => setText(st, Net.conflict ? 'Dữ liệu trên máy và máy chủ khác nhau, cần chọn bản giữ lại'
        : Net.syncing ? 'Đang đồng bộ...' : 'Đã lưu lên máy chủ, đổi máy vẫn chơi tiếp được');
    status();
    mkButton(body, 'Đồng bộ ngay', 0, -48, 220, 46, BTN.ok, () => {
        setText(st, 'Đang đồng bộ...');
        Net.pull().then(() => { if (st.isValid) status(); });
    }, P ? 15 : 17);
    const bw = (pw - 76) / 2;
    mkButton(body, 'Đăng xuất', -(bw / 2 + 8), -106, bw, 46, BTN.danger, () => { Net.logout(); rebuild(); }, P ? 15 : 17);
    mkButton(body, 'Thoát mọi máy', bw / 2 + 8, -106, bw, 46, BTN.danger, () => {
        setText(st, 'Đang đăng xuất mọi máy...');
        Net.logoutAll().then((err) => { if (err) say(st, errText(err)); });
    }, P ? 15 : 17);
}

/** nhập email, gửi mã, nhập mã để xác thực */
function verifyForm(body: Node, pw: number, P: boolean, rebuild: () => void) {
    const iw = pw - 60, sz = P ? 16 : 18, bs = P ? 15 : 17;
    mkLabel(body, 'Mã 6 số gửi tới email, có hạn 15 phút', FS.note, PAL.textDim, 0, 130, { width: pw - 40, align: 'center' });
    const email = mkInput(body, 0, 78, iw, 44, 'Email', false, sz);
    email.maxLength = 254;
    email.string = account && account.email ? account.email : '';
    const code = mkInput(body, 0, -24, iw, 44, 'Mã xác thực', false, sz);
    code.maxLength = 6;
    const msg = mkLabel(body, '', FS.note, PAL.soft, 0, -62, { width: pw - 40, align: 'center' });
    let busy = false;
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
    mkButton(body, 'Gửi mã', 0, 28, 160, 40, BTN.normal, () => run(() => Net.sendVerify(email.string.trim()), 'Đang gửi mã...', 'Đã gửi mã, xem hộp thư'), bs);
    const bw = (iw - 16) / 2;
    mkButton(body, 'Quay lại', -(bw / 2 + 8), -110, bw, 46, BTN.normal, () => { if (!busy) { verifyView = false; rebuild(); } }, bs);
    mkButton(body, 'Xác nhận', bw / 2 + 8, -110, bw, 46, BTN.ok, () => run(() => Net.verifyEmail(code.string.trim()), 'Đang kiểm tra...', 'Đã xác thực email', () => {
        verifyView = false;
        if (body.isValid) rebuild();
    }), bs);
}

/** bước 1 nhập email nhận mã, bước 2 nhập mã và mật khẩu mới */
function forgotForm(body: Node, pw: number, P: boolean, rebuild: () => void) {
    const iw = pw - 60, sz = P ? 16 : 18, bs = P ? 15 : 17, bw = (iw - 16) / 2;
    const s2 = forgotStep === 2;
    let busy = false;
    const back = () => { if (!busy) { forgotStep = s2 ? 1 : 0; rebuild(); } };
    if (!s2) {
        mkLabel(body, 'Nhập email đã đăng ký, mã khôi phục sẽ gửi về đó', FS.note, PAL.textDim, 0, 100, { width: pw - 40, align: 'center' });
        const email = mkInput(body, 0, 46, iw, 44, 'Email', false, sz);
        email.maxLength = 254;
        email.string = keep.email;
        const msg = mkLabel(body, '', FS.note, PAL.soft, 0, -4, { width: pw - 40, align: 'center' });
        mkButton(body, 'Quay lại', -(bw / 2 + 8), -56, bw, 46, BTN.normal, back, bs);
        mkButton(body, 'Gửi mã', bw / 2 + 8, -56, bw, 46, BTN.ok, () => {
            if (busy) return;
            const e = email.string.trim();
            if (!EMAIL.test(e)) { say(msg, errText('bad_email')); return; }
            busy = true;
            say(msg, 'Đang gửi mã...', true);
            Net.forgot(e).then((err) => {
                busy = false;
                if (err) { say(msg, errText(err)); return; }
                keep.email = e;
                forgotStep = 2;
                if (body.isValid) rebuild();
            });
        }, bs);
        return;
    }
    mkLabel(body, 'Mã đã gửi tới ' + keep.email + ', có hạn 15 phút', FS.note, PAL.textDim, 0, 140, { width: pw - 40, align: 'center' });
    const code = mkInput(body, 0, 86, iw, 44, 'Mã 6 số', false, sz);
    code.maxLength = 6;
    const pass = mkInput(body, 0, 32, iw, 44, 'Mật khẩu mới', true, sz);
    const pass2 = mkInput(body, 0, -22, iw, 44, 'Nhập lại mật khẩu', true, sz);
    const msg = mkLabel(body, '', FS.note, PAL.soft, 0, -64, { width: pw - 40, align: 'center' });
    mkButton(body, 'Quay lại', -(bw / 2 + 8), -116, bw, 46, BTN.normal, back, bs);
    mkButton(body, 'Đổi mật khẩu', bw / 2 + 8, -116, bw, 46, BTN.ok, () => {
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
    }, bs);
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

function loginForm(body: Node, pw: number, P: boolean, rebuild: () => void) {
    const iw = pw - 60, sz = P ? 16 : 18, reg = regMode;
    // chế độ đăng ký có thêm ô email và nhập lại mật khẩu, khung cao thêm 108: phần trên dời lên 54, phần dưới dời xuống 54
    const up = reg ? 54 : 0, dn = reg ? -54 : 0;
    mkLabel(body, (reg ? 'Tạo tài khoản' : 'Đăng nhập') + ' để lưu tiến trình lên máy chủ và ghi danh Thiên Bảng', FS.note, PAL.textDim, 0, 120 + up, { width: pw - 40, align: 'center' });
    const user = mkInput(body, 0, 70 + up, iw, 44, 'Đạo hiệu', false, sz);
    const email = reg ? mkInput(body, 0, 16 + up, iw, 44, 'Email', false, sz) : null;
    if (email) { email.maxLength = 254; email.string = keep.email; }
    const pass = mkInput(body, 0, 16, iw, 44, 'Mật khẩu', true, sz);
    user.string = keep.user;
    pass.string = keep.pass;
    keep = { user: '', pass: '', email: '' };
    const pass2 = reg ? mkInput(body, 0, -38, iw, 44, 'Nhập lại mật khẩu', true, sz) : null;
    const msg = mkLabel(body, Net.googleError ? errText(Net.googleError) : '', FS.note, PAL.soft, 0, -24 + dn, { width: pw - 40, align: 'center' });
    if (!Net.googleError && Net.googlePending) { msg.color = PAL.textDim; setText(msg, 'Đang đăng nhập Google...'); }
    Net.googleError = '';
    let busy = false;
    const go = () => {
        if (busy) return;
        if (email && !EMAIL.test(email.string.trim())) { msg.color = PAL.soft; setText(msg, errText('bad_email')); return; }
        if (pass2 && pass2.string !== pass.string) { msg.color = PAL.soft; setText(msg, errText('pass_mismatch')); return; }
        busy = true;
        msg.color = PAL.textDim;
        setText(msg, 'Đang kết nối...');
        Net.login(user.string.trim(), pass.string, reg, email ? email.string.trim() : '').then((err) => {
            busy = false;
            if (!err) regMode = false;
            if (!msg.isValid) return;
            if (err) { msg.color = PAL.soft; setText(msg, errText(err)); } else rebuild();
        });
    };
    const mode = (r: boolean) => {
        if (busy) return;
        keep = { user: user.string, pass: pass.string, email: email ? email.string : keep.email };
        regMode = r;
        rebuild();
    };
    const bw = (iw - 16) / 2, by = -76 + dn;
    if (reg) mkButton(body, 'Quay lại', -(bw / 2 + 8), by, bw, 46, BTN.normal, () => mode(false), P ? 15 : 17);
    else mkButton(body, 'Đăng nhập', -(bw / 2 + 8), by, bw, 46, BTN.ok, go, P ? 15 : 17);
    mkButton(body, 'Đăng ký', bw / 2 + 8, by, bw, 46, BTN.normal, () => (reg ? go() : mode(true)), P ? 15 : 17);
    mkButton(body, 'Đăng nhập bằng Google', 0, -132 + dn, iw, 46, '#a8483a', () => { // màu riêng: nút Google
        msg.color = PAL.textDim;
        setText(msg, 'Đang chuyển sang Google...');
        Net.loginGoogle();
    }, P ? 15 : 17);
    if (!reg) mkButton(body, 'Quên mật khẩu', 0, -180, 200, 36, BTN.normal, () => {
        if (busy) return;
        forgotStep = 1;
        rebuild();
    }, P ? 14 : 16);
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
