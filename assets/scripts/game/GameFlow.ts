import { Node, Graphics, Color, EventTouch, EventKeyboard, KeyCode, input, Input, game as ccGame, Game as CCGame } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, fmtTime, mkVolumeRow, WHITE, PAL, BTN } from '../core/UI';
import { Save, weekIndex, MAX_TIER } from '../core/Save';
import { Audio } from '../core/Audio';
import { Net } from '../core/Net';
import { onRun as dailyRun } from '../data/Daily';
import { STAGES, stageOfLevel, realmPower } from '../data/Realms';
import { REALM_BOSSES, realmBossIndex } from '../data/Enemies';
import { BALANCE, TU_TAI_PCT, TONG_MON } from '../data/Balance';
import { CodexScreen } from '../ui/CodexScreen';
import { getSkillDef } from './Skills';
import { RUNEBURST, ASCEND_GOLD, RESUME_DELAY } from './GameShared';
import type { Game, ExitAction } from './Game';

declare module './Game' {
    interface Game {
        openLifeOffer(): void;
        drawLifeIcon(g: Graphics): void;
        closeLifeOffer(buy: boolean): void;
        revive(): void;
        bindInput(): void;
        onKeyDown(e: EventKeyboard): void;
        onHide(): void;
        onKeyUp(e: EventKeyboard): void;
        exit(a: ExitAction): void;
        showPauseSettings(ov: Node): void;
        showQuitConfirm(ov: Node): void;
        togglePause(): void;
        openCodex(): void;
        closeCodex(): void;
        finish(kind: 'dead' | 'quit' | 'ascend'): void;
        showDmgStats(parent: Node): void;
        showStatsPanel(parent: Node): void;
        updateResume(dt: number): void;
    }
}

/** Game: hồi sinh, input, tạm dừng, Đồ Giám và kết thúc ván. Gắn vào Game.prototype trong Game.ts */
export const FlowMethods = {
    /** trước khi vào trận: hỏi có muốn dùng vàng mua 1 Hồi Sinh Đan (thêm 1 mạng) không — mỗi ván 1 lần */
    openLifeOffer(this: Game): void {
        this.state = 'offer';
        const w = this.w, h = this.h, P = this.portrait, price = BALANCE.lifePrice, gold = Save.data.gold;
        const ov = mkNode('LifeOffer', this.overlay, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = PAL.dim;
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const pw = Math.min(520, w - 40), ph = P ? 330 : 320, bw = Math.min(210, (pw - 60) / 2);
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.soft, 3);
        this.drawLifeIcon(mkGfx('LifeIcon', ov, 0, ph / 2 - 46));
        mkLabel(ov, 'HỒI SINH ĐAN', P ? 26 : 32, PAL.soft, 0, ph / 2 - 98, { bold: true, outline: true });
        mkLabel(ov, 'Thêm 1 mạng cho ván này. Hết máu thì sống lại tại chỗ, đầy máu. Chỉ mua được 1 lần trước khi vào trận.',
            P ? 15 : 17, PAL.text, 0, ph / 2 - 150, { width: pw - 48 });
        mkLabel(ov, 'Kho vàng: ' + gold, P ? 15 : 17, PAL.gold, 0, -ph / 2 + 104, { bold: true });
        const can = gold >= price;
        mkButton(ov, can ? 'Mua · ' + price + ' vàng' : 'Thiếu vàng · cần ' + price, -bw / 2 - 10, -ph / 2 + 50, bw, 50, can ? BTN.ok : '#444', () => this.closeLifeOffer(true), P ? 15 : 18, can);
        mkButton(ov, 'Vào trận luôn', bw / 2 + 10, -ph / 2 + 50, bw, 50, BTN.normal, () => this.closeLifeOffer(false), P ? 15 : 18);
        if (!P) mkLabel(ov, can ? 'Enter: mua.   Esc: vào trận luôn.' : 'Esc hoặc Enter: vào trận.', 13, PAL.textMute, 0, -ph / 2 - 18);
        this.panelNode = ov;
    },

    /** icon Hồi Sinh Đan: trái tim có dấu cộng, khác hẳn bình hồi huyết */
    drawLifeIcon(this: Game, g: Graphics): void {
        g.fillColor = rgba(70, 22, 34, 255);
        g.circle(0, 0, 31); g.fill();
        g.strokeColor = PAL.soft;
        g.lineWidth = 2;
        g.circle(0, 0, 31); g.stroke();
        // trái tim
        g.fillColor = hex('#ff5a6a');
        g.circle(-11, 7, 12); g.fill();
        g.circle(11, 7, 12); g.fill();
        g.moveTo(-22, 5); g.lineTo(0, -20); g.lineTo(22, 5); g.close(); g.fill();
        // dấu cộng vàng
        g.fillColor = PAL.goldLight;
        g.roundRect(-4, -8, 8, 24, 2); g.fill();
        g.roundRect(-12, 0, 24, 8, 2); g.fill();
    },

    closeLifeOffer(this: Game, buy: boolean): void {
        if (this.state !== 'offer') return;
        if (buy) {
            const price = BALANCE.lifePrice;
            if (Save.data.gold < price) return;
            Save.data.gold -= price;
            Save.save();
            this.extraLife = 1;
            Audio.play('heal');
            this.floatText(this.px, this.py + 60, '+1 MẠNG', PAL.soft, 24);
        } else Audio.play('click');
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        this.resumeT = RESUME_DELAY;
        this.saveRun();
    },

    /** dùng Hồi Sinh Đan: hồi đầy sinh lực, bất tử chốc lát, đẩy lùi / diệt quái quanh người */
    revive(this: Game): void {
        this.extraLife = 0;
        this.hp = this.stats.maxHp;
        this.iframe = 3;
        const c = PAL.soft;
        for (const e of this.enemiesInRadius(this.px, this.py, 280)) {
            if (e.boss) continue;
            e.noLoot = true;
            this.damageEnemy(e, 1e6);
        }
        for (const p of this.projectiles) if (p.alive && p.hostile) p.life = 0;
        this.fx.ring(this.px, this.py, 10, 300, c, 0.8, 8);
        this.fx.burst(this.px, this.py, c, 50, 320, 4, 0.9);
        this.fx.spr(RUNEBURST, this.px, this.py, 256, 0.9, { s1: 1.6, tint: c });
        this.flashT = 0.5;
        this.flashColor.set(255, 200, 210, 255);
        this.shake(10);
        Audio.play('breakthrough');
        this.showBanner('HỒI SINH', 'Hồi Sinh Đan có tác dụng, máu hồi đầy', c);
        if (this.avatar) this.avatar.lookFlash = 1;
        this.saveRun();
    },

    // =====================================================================
    // Input
    // =====================================================================
    bindInput(this: Game): void {
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
        // chuyển tab / thu nhỏ / đóng trình duyệt: tự tạm dừng và lưu ván
        ccGame.on(CCGame.EVENT_HIDE, this.onHide, this);
        if (typeof window !== 'undefined') {
            this.unloadFn = () => this.saveRun();
            window.addEventListener('beforeunload', this.unloadFn);
        }
        const tn = this.touchNode;
        tn.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.state !== 'play') return;
            const p = e.getUILocation();
            this.joyActive = true;
            this.joyOX = p.x; this.joyOY = p.y;
            this.joyX = 0; this.joyY = 0;
        }, this);
        tn.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (!this.joyActive) return;
            const p = e.getUILocation();
            const max = 60;
            let dx = p.x - this.joyOX, dy = p.y - this.joyOY;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > max) {
                // kéo tâm joystick theo ngón tay
                this.joyOX += dx / d * (d - max);
                this.joyOY += dy / d * (d - max);
                dx = p.x - this.joyOX; dy = p.y - this.joyOY;
            }
            this.joyX = dx / max;
            this.joyY = dy / max;
        }, this);
        const end = () => { this.joyActive = false; this.joyX = 0; this.joyY = 0; };
        tn.on(Node.EventType.TOUCH_END, end, this);
        tn.on(Node.EventType.TOUCH_CANCEL, end, this);
    },

    onKeyDown(this: Game, e: EventKeyboard): void {
        this.keys[e.keyCode] = true;
        const k = e.keyCode;
        if (this.state === 'offer') {
            if (k === KeyCode.ENTER || k === KeyCode.NUM_ENTER) this.closeLifeOffer(Save.data.gold >= BALANCE.lifePrice);
            else if (k === KeyCode.ESCAPE || k === KeyCode.SPACE) this.closeLifeOffer(false);
        } else if (this.codex) {
            if (k === KeyCode.ESCAPE || k === KeyCode.KEY_P) this.closeCodex();
        } else if (this.state === 'story') {
            if (k === KeyCode.ENTER || k === KeyCode.SPACE) this.closeStory();
        } else if (this.state === 'levelup') {
            if (k === KeyCode.DIGIT_1 || k === KeyCode.NUM_1) this.choose(0);
            else if (k === KeyCode.DIGIT_2 || k === KeyCode.NUM_2) this.choose(1);
            else if (k === KeyCode.DIGIT_3 || k === KeyCode.NUM_3) this.choose(2);
            else if (k === KeyCode.DIGIT_4 || k === KeyCode.NUM_4) this.choose(3);
            else if (k === KeyCode.ESCAPE) this.skipLevelUp();
        } else if (k === KeyCode.KEY_M) {
            const on = Audio.toggleMusic();
            this.floatText(this.px, this.py + 50, on ? 'Nhạc nền: ' + Math.round(Save.data.musicVol * 100) + '%' : 'Nhạc nền: TẮT', WHITE, 18);
        } else if (k === KeyCode.KEY_N) {
            const on = Audio.toggleSfx();
            this.floatText(this.px, this.py + 50, on ? 'Hiệu ứng: ' + Math.round(Save.data.sfxVol * 100) + '%' : 'Hiệu ứng: TẮT', WHITE, 18);
        } else if (k === KeyCode.ESCAPE || k === KeyCode.KEY_P) {
            this.togglePause();
        } else if (this.state === 'play' && k === KeyCode.SPACE) {
            this.char.castUlt();
        } else if (this.state === 'over' && (k === KeyCode.ENTER || k === KeyCode.SPACE)) {
            this.exit('retry');
        }
    },

    onHide(this: Game): void {
        if (this.state === 'play') this.togglePause(); // togglePause cũng lưu ván
        else this.saveRun();
        this.keys = {};
    },

    onKeyUp(this: Game, e: EventKeyboard): void {
        this.keys[e.keyCode] = false;
    },

    exit(this: Game, a: ExitAction): void {
        const cb = this.onExit;
        this.onExit = () => { };
        cb(a);
    },

    // =====================================================================
    // Tạm dừng & kết thúc
    // =====================================================================
    /** cài đặt trong lúc tạm dừng: thanh trượt âm lượng nhạc nền và hiệu ứng */
    showPauseSettings(this: Game, ov: Node): void {
        const w = this.w, h = this.h;
        const st = mkNode('PauseSettings', ov, 0, 0, w, h);
        const dim = st.addComponent(Graphics);
        dim.fillColor = PAL.dim;
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        st.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const pw = Math.min(460, w - 40), ph = 300;
        panel(mkGfx('Panel', st), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(st, 'CÀI ĐẶT', 30, PAL.gold, 0, ph / 2 - 44, { bold: true, outline: true });
        const ww = Math.min(340, pw - 60);
        mkVolumeRow(st, 54, ww, 'Nhạc nền', Save.data.musicVol, (v) => Audio.setMusicVol(v));
        mkVolumeRow(st, -22, ww, 'Hiệu ứng', Save.data.sfxVol, (v) => Audio.setSfxVol(v));
        mkButton(st, 'Đóng', 0, -ph / 2 + 40, 160, 46, BTN.normal, () => st.destroy(), 18);
    },

    /** hỏi lại trước khi kết thúc ván từ màn tạm nghỉ */
    showQuitConfirm(this: Game, ov: Node): void {
        const w = this.w, h = this.h, P = this.portrait;
        const st = mkNode('QuitConfirm', ov, 0, 0, w, h);
        const dim = st.addComponent(Graphics);
        dim.fillColor = PAL.dim;
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        st.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const pw = Math.min(480, w - 40), ph = 270, bw = Math.min(190, (pw - 60) / 2);
        panel(mkGfx('Panel', st), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.soft, 3);
        mkLabel(st, 'KẾT THÚC VÁN NÀY?', P ? 24 : 30, PAL.soft, 0, ph / 2 - 44, { bold: true, outline: true });
        mkLabel(st, 'Vẫn nhận vàng đã nhặt, nhưng ván này không chơi tiếp được nữa.', P ? 15 : 18, WHITE, 0, 10, { width: pw - 48 });
        mkButton(st, 'Ở lại', -bw / 2 - 10, -ph / 2 + 48, bw, 50, BTN.ok, () => st.destroy(), P ? 16 : 20);
        mkButton(st, 'Kết thúc', bw / 2 + 10, -ph / 2 + 48, bw, 50, BTN.danger, () => {
            if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
            this.state = 'play';
            this.finish('quit');
        }, P ? 16 : 20);
    },

    togglePause(this: Game): void {
        Audio.play('pause');
        if (this.state === 'play') {
            this.state = 'pause';
            this.codexBtn.active = false;
            this.joyActive = false;
            this.joyG.clear();
            const w = this.w, h = this.h;
            const ov = mkNode('Pause', this.overlay, 0, 0, w, h);
            const dim = ov.addComponent(Graphics);
            dim.fillColor = rgba(5, 8, 15, 190);
            dim.rect(-w / 2, -h / 2, w, h);
            dim.fill();
            ov.on(Node.EventType.TOUCH_END, () => { }, this);
            // màn hình dọc: chữ và nút co theo chiều rộng màn hình, không tràn ra ngoài
            const P = this.portrait, pw = P ? Math.min(300, w - 60) : 300, tw = P ? w - 40 : 0;
            mkLabel(ov, 'BẾ QUAN TẠM NGHỈ', P ? 30 : 42, PAL.gold, 0, 150, { bold: true, outline: true, width: tw });
            const info = this.realms[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)] + ', đã sống ' + fmtTime(this.time) + ', diệt ' + this.kills + ' yêu thú';
            mkLabel(ov, info, P ? 15 : 20, WHITE, 0, 95, { width: tw });
            mkButton(ov, 'Tiếp tục', 0, 30, pw, 54, BTN.ok, () => this.togglePause(), P ? 18 : 22);
            mkButton(ov, 'Kết thúc ván', 0, -110, pw, 54, BTN.danger, () => this.showQuitConfirm(ov), P ? 16 : 20);
            const hw = (pw - 12) / 2;
            mkButton(ov, 'Cài đặt', -hw / 2 - 6, -34, hw, 54, BTN.back, () => this.showPauseSettings(ov), P ? 16 : 20);
            mkButton(ov, 'Chỉ số', hw / 2 + 6, -34, hw, 54, BTN.back, () => this.showStatsPanel(ov), P ? 16 : 20);
            mkLabel(ov, P ? 'Chạm "Tiếp tục" để quay lại' : 'P hoặc ESC: tiếp tục.   M: bật/tắt nhạc.   N: bật/tắt âm thanh.', P ? 12 : 16, PAL.textMute, 0, -186, { width: tw });
            this.panelNode = ov;
            this.saveRun();
        } else if (this.state === 'pause') {
            if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
            this.codexBtn.active = true;
            this.state = 'play';
            this.resumeT = RESUME_DELAY;
        }
    },

    openCodex(this: Game): void {
        if (this.codex || this.state !== 'pause') return;
        const prev = this.realm > 0 ? REALM_BOSSES[realmBossIndex(this.realms.length, this.realm - 1)] : null;
        const prevAlive = !!prev && !(this.dexKills[prev.id] > 0);
        this.codex = new CodexScreen(this.overlay, this.w, this.h, this.realm, this.realms, prevAlive, () => this.closeCodex());
    },

    closeCodex(this: Game): void {
        if (this.codex) this.codex.destroy();
        this.codex = null;
        // mở từ gameplay thì đóng Đồ Giám là chơi tiếp luôn
        if (this.codexFromPlay && this.state === 'pause') this.togglePause();
        this.codexFromPlay = false;
    },

    finish(this: Game, kind: 'dead' | 'quit' | 'ascend'): void {
        if (this.state === 'over') return;
        const quit = kind === 'quit', ascend = kind === 'ascend';
        this.state = 'over';
        Net.idle();
        Save.clearRun(); // ván đã kết thúc -> không còn gì để chơi tiếp
        Audio.playMusic('');
        Audio.play(ascend ? 'breakthrough' : 'gameover');
        this.joyActive = false;
        this.joyG.clear();
        this.hurtNode.active = false;
        if (ascend) {
            this.fx.ring(this.px, this.py, 10, 500, PAL.goldLight, 1.4, 10);
            this.fx.burst(this.px, this.py, PAL.goldLight, 50, 300, 4, 1.4);
        } else {
            this.playerNode.active = false;
            this.aura.clear();
            this.fx.burst(this.px, this.py, PAL.hot, 30, 260, 4, 0.9);
            this.fx.burst(this.px, this.py, this.realmCols[this.realm], 30, 200, 3, 1.2);
        }

        const timeGold = Math.floor(this.time / 10);
        const killGold = Math.floor(Math.sqrt(this.kills) * 3);
        const realmGold = Math.round(realmPower(this.realm, this.realms)) * 25;
        const bossGold = this.bossKills * 40;
        const ascendGold = ascend ? ASCEND_GOLD : 0;
        const baseGold = this.goldRun + timeGold + killGold + realmGold + bossGold + ascendGold;
        const tuTaiGold = Math.round(baseGold * TU_TAI_PCT * (Save.data.tongMon.tu_tai || 0));
        const total = baseGold + tuTaiGold;
        // chế độ dev: ghi vào bản sao để không làm sai kỷ lục, vàng thật
        const sd = this.dev ? { ...Save.data, weekly: { ...Save.data.weekly }, ascendedBy: { ...Save.data.ascendedBy }, bestBy: { ...Save.data.bestBy } } : Save.data;
        sd.gold += total;
        if (ascend) {
            sd.ascended = (sd.ascended || 0) + 1;
            // cộng dồn riêng cho nhân vật vừa phi thăng, chặn trần
            sd.ascendedBy[this.char.id] = Math.min(MAX_TIER, (sd.ascendedBy[this.char.id] || 0) + 1);
        }
        sd.runs++;
        sd.totalKills += this.kills;
        let record = false;
        if (this.time > sd.bestTime) { sd.bestTime = this.time; record = true; }
        if (this.level > sd.bestLevel) { sd.bestLevel = this.level; sd.bestRealm = this.realm; sd.bestRealmName = this.realms[this.realm].name; }
        const cb = sd.bestBy[this.char.id] = { ...(sd.bestBy[this.char.id] || { time: 0, level: 0, realmName: '', runs: 0 }) };
        cb.runs++;
        if (this.time > cb.time) cb.time = this.time;
        if (this.level > cb.level) { cb.level = this.level; cb.realmName = this.realms[this.realm].name; }
        let weeklyRecord = false;
        if (this.weekly) {
            const wk = weekIndex();
            if (sd.weekly.week !== wk) sd.weekly = { week: wk, time: this.time };
            else if (this.time > sd.weekly.time) sd.weekly.time = this.time;
            weeklyRecord = sd.weekly.week === wk && sd.weekly.time === this.time;
        }
        if (!this.dev) {
            const dx = sd.dex;
            for (const id of this.dexSeen) (dx[id] || (dx[id] = { seen: false, kills: 0 })).seen = true;
            for (const id in this.dexKills) (dx[id] || (dx[id] = { seen: true, kills: 0 })).kills += this.dexKills[id];
            dailyRun({ char: this.char.id, time: this.time, kills: this.kills, realm: this.realm, bossKills: this.bossKills, weekly: this.weekly });
        }
        Save.save();
        const netRun = this.dev ? null : Net.finishRun({ time: this.time, level: this.level, kills: this.kills, realmName: this.realms[this.realm].name, ascended: ascend });

        const w = this.w, h = this.h;
        const ov = mkNode('GameOver', this.overlay, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(8, 4, 6, 205);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, () => { }, this);
        const extraRows = (this.weekly ? 1 : 0) + (tuTaiGold > 0 ? 1 : 0);
        const pw = Math.min(640, w - 40), ph = (ascend ? 572 : 540) + 32 * extraRows + 50; // +50: nút thống kê sát thương
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, ascend ? PAL.goldLight : hex('#a0453a'), 3);
        const title = ascend ? 'PHI THĂNG TIÊN GIỚI' : quit ? 'XUẤT QUAN' : 'THÂN TỬ ĐẠO TIÊU';
        const P = this.portrait; // màn hình dọc: chữ và nút co theo chiều rộng màn hình
        mkLabel(ov, title, P ? 26 : 40, ascend ? PAL.goldLight : quit ? PAL.gold : hex('#ff6a5a'), 0, ph / 2 - 45, { bold: true, outline: true, width: P ? pw - 30 : 0 });
        if (record) mkLabel(ov, '* KỶ LỤC MỚI *', 18, PAL.gold, 0, ph / 2 - 82, { bold: true });

        const rows: [string, string][] = [
            ['Thời gian sống sót', fmtTime(this.time)],
            ['Cảnh giới đạt được', this.realms[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)] + ' · cấp ' + this.level],
            ['Yêu thú đã diệt', '' + this.kills],
            ['Vàng nhặt được', '+' + this.goldRun],
            ['Thưởng thời gian', '+' + timeGold],
            ['Thưởng diệt yêu', '+' + killGold],
            ['Thưởng cảnh giới', '+' + realmGold],
            ['Thưởng trảm yêu vương', '+' + bossGold],
        ];
        if (ascend) rows.push(['Thưởng phi thăng', '+' + ascendGold]);
        if (tuTaiGold > 0) rows.push(['Tụ Tài', '+' + tuTaiGold]);
        if (this.weekly) rows.push(['Thí luyện tuần' + (weeklyRecord ? ' · kỷ lục mới' : ''), 'kỷ lục ' + fmtTime(sd.weekly.time)]);
        let y = ph / 2 - 120;
        const colW = (pw - 80) * (P ? 0.56 : 1);
        for (const r of rows) {
            mkLabel(ov, r[0], P ? 14 : 19, PAL.textDim, -pw / 2 + 40, y, { anchorX: 0, width: P ? colW : 0 });
            mkLabel(ov, r[1], P ? 14 : 19, WHITE, pw / 2 - 40, y, { anchorX: 1, bold: true, width: P ? (pw - 80) * 0.42 : 0, align: 'right' });
            y -= P ? 36 : 32;
        }
        mkLabel(ov, 'TỔNG VÀNG: +' + total, P ? 20 : 28, PAL.gold, 0, y - 12, { bold: true, outline: true });
        if (!P) mkLabel(ov, 'Kho vàng hiện có: ' + sd.gold, 17, rgba(220, 200, 150), 0, y - 46); // màn dọc: bỏ dòng kho vàng cho gọn
        const bw = P ? Math.floor((pw - 60) / 2) : 230, bx = bw / 2 + 10;
        mkButton(ov, 'Thống kê sát thương', 0, -ph / 2 + 110, P ? pw - 60 : 2 * bw + 20, 44, BTN.purple, () => this.showDmgStats(ov), P ? 15 : 18);
        mkButton(ov, 'Tu luyện lại', -bx, -ph / 2 + 50, bw, 56, BTN.ok, () => this.exit('retry'), P ? 16 : 21);
        mkButton(ov, 'Về sơn môn', bx, -ph / 2 + 50, bw, 56, BTN.normal, () => this.exit('menu'), P ? 16 : 21);
        this.panelNode = ov;
        if (netRun) netRun.then((r) => {
            if (!r || !ov.isValid) return;
            mkLabel(ov, 'Thiên Bảng hạng ' + r.rank + (r.best ? ' · kỷ lục mới của đạo hữu' : ''), P ? 13 : 15, PAL.sky, 0, -ph / 2 + 147, { bold: true });
        });
    },

    /** bảng sát thương theo từng nguồn trong ván, mở từ màn kết quả */
    showDmgStats(this: Game, parent: Node): void {
        const w = this.w, h = this.h, P = this.portrait;
        const ov = mkNode('DmgStats', parent, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 215);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        let total = 0;
        const rows: { name: string; col: Color; v: number }[] = [];
        for (const src in this.dmgBy) {
            const v = this.dmgBy[src];
            if (v <= 0) continue;
            total += v;
            const def = src && src !== 'ult' ? getSkillDef(src) : null;
            const name = src === 'ult' ? (this.char.ultPreview ? this.char.ultPreview.def.name : 'Tuyệt Kỹ') : def ? def.name : 'Hiệu ứng khác';
            rows.push({ name, col: src === 'ult' ? PAL.gold : def ? hex(def.color) : PAL.textMute, v });
        }
        rows.sort((a, b) => b.v - a.v);
        const MAX_ROWS = 8;
        if (rows.length > MAX_ROWS) {
            const rest = rows.splice(MAX_ROWS - 1);
            rows.push({ name: 'Nguồn khác', col: PAL.textMute, v: rest.reduce((a, r) => a + r.v, 0) });
        }
        const rowH = P ? 46 : 42;
        const pw = Math.min(600, w - 40), ph = 150 + Math.max(1, rows.length) * rowH + 70;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.violet, 3);
        mkLabel(ov, 'THỐNG KÊ SÁT THƯƠNG', P ? 22 : 28, hex('#d8c4ff'), 0, ph / 2 - 40, { bold: true, outline: true });
        const dps = this.time > 0 ? total / this.time : 0;
        mkLabel(ov, 'Tổng ' + fmtNum(total) + ' · trung bình ' + fmtNum(dps) + ' mỗi giây', P ? 14 : 17, PAL.text, 0, ph / 2 - 76, { width: pw - 40 });
        const x0 = -pw / 2 + 30, x1 = pw / 2 - 30, g = mkGfx('Bars', ov);
        let y = ph / 2 - 120;
        if (!rows.length) mkLabel(ov, 'Chưa gây sát thương nào', P ? 15 : 18, WHITE, 0, y - 10);
        for (const r of rows) {
            const frac = total > 0 ? r.v / total : 0;
            mkLabel(ov, r.name, P ? 14 : 17, WHITE, x0, y, { anchorX: 0, bold: true, width: (x1 - x0) * 0.6 });
            mkLabel(ov, fmtNum(r.v) + ' · ' + Math.round(frac * 100) + '%', P ? 13 : 16, PAL.text, x1, y, { anchorX: 1 });
            g.fillColor = rgba(255, 255, 255, 25);
            g.roundRect(x0, y - 18, x1 - x0, 6, 3); g.fill();
            if (frac > 0) {
                g.fillColor = r.col;
                g.roundRect(x0, y - 18, Math.max(6, (x1 - x0) * frac), 6, 3); g.fill();
            }
            y -= rowH;
        }
        mkButton(ov, 'Đóng', 0, -ph / 2 + 38, 160, 46, BTN.normal, () => ov.destroy(), P ? 16 : 18);
    },

    /** thế giới đứng yên một nhịp sau khi đóng bảng: chữ Chuẩn bị mờ dần, hết giờ thì chơi tiếp */
    updateResume(this: Game, dt: number): void {
        if (!this.resumeL || !this.resumeL.isValid) {
            this.resumeL = mkLabel(this.hud, 'Chuẩn bị', this.portrait ? 26 : 34, WHITE, 0, this.h * 0.1, { bold: true, outline: true });
        }
        this.resumeT = Math.max(0, this.resumeT - dt);
        const k = this.resumeT / RESUME_DELAY, l = this.resumeL;
        l.node.active = this.resumeT > 0;
        l.color = new Color(255, 255, 255, Math.round(255 * Math.min(1, k * 2)));
        const sc = 1 + 0.15 * (1 - k);
        l.node.setScale(sc, sc, 1);
    },

    /** bảng chỉ số trong lúc tạm nghỉ: giá trị hiện tại, chênh lệch so với chỉ số gốc của nhân vật, các nguồn đang tăng */
    showStatsPanel(this: Game, parent: Node): void {
        const w = this.w, h = this.h, P = this.portrait;
        const ov = mkNode('StatsPanel', parent, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = PAL.dim;
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const s = this.stats, b = this.char.base;
        const dmg = s.dmgMult * this.char.damageMult(), guard = 1 - this.char.hurtMult();
        const pct = (v: number) => Math.round(v * 100) + '%';
        // [tên, giá trị, chênh lệch so với gốc, chênh lệch đó tốt hay xấu]
        const rows: [string, string, string, number][] = [
            ['Sinh lực', Math.ceil(this.hp) + ' / ' + Math.round(s.maxHp), signed(s.maxHp - b.maxHp, '', 0), s.maxHp - b.maxHp],
            ['Sát thương', pct(dmg), signed((dmg / b.dmgMult - 1) * 100, '%'), dmg - b.dmgMult],
            ['Giáp', '' + s.armor, signed(s.armor - b.armor, ''), s.armor - b.armor],
            ['Giảm sát thương nhận', pct(guard), signed(guard * 100, '%'), guard],
            ['Bạo kích', pct(s.crit), signed((s.crit - b.crit) * 100, '%'), s.crit - b.crit],
            ['Thời gian hồi chiêu', pct(s.cdMult), signed((s.cdMult / b.cdMult - 1) * 100, '%'), b.cdMult - s.cdMult],
            ['Phạm vi chiêu', pct(s.areaMult), signed((s.areaMult / b.areaMult - 1) * 100, '%'), s.areaMult - b.areaMult],
            ['Số đạn thêm', '' + s.projBonus, signed(s.projBonus, ''), s.projBonus],
            ['Tốc độ', '' + Math.round(s.speed), signed(s.speed - b.speed, ''), s.speed - b.speed],
            ['Hồi máu mỗi giây', dec(s.regen), signed(s.regen - b.regen, '', 1), s.regen - b.regen],
            ['Hút vật phẩm', '' + Math.round(s.pickup), signed(s.pickup - b.pickup, ''), s.pickup - b.pickup],
            ['Tu vi nhận', pct(s.xpMult), signed((s.xpMult / b.xpMult - 1) * 100, '%'), s.xpMult - b.xpMult],
        ];
        const src: string[] = [this.realms[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)]];
        if (this.tier > 0) src.push('Luân hồi bậc ' + this.tier);
        const badge = this.char.tierBadge();
        if (badge) src.push(badge);
        if (guard > 0.001) src.push('Nội tại ' + this.char.name);
        for (const t of TONG_MON) { const lv = Save.data.tongMon[t.id] || 0; if (lv && t.apply) src.push(t.name + ' cấp ' + lv); }
        for (const p of this.passives) src.push(p.def.name + ' cấp ' + p.level);
        const cols = P ? 1 : 2, perCol = Math.ceil(rows.length / cols), rowH = P ? 30 : 38;
        const pw = Math.min(P ? 420 : 760, w - 30), colW = (pw - 40 - (cols - 1) * 30) / cols;
        const srcText = 'Đang được tăng nhờ: ' + src.join(', ') + '.';
        const srcH = (Math.ceil(srcText.length / Math.max(20, (pw - 48) / (P ? 7.5 : 9))) + 1) * (P ? 18 : 22);
        const ph = Math.min(h - 20, 100 + perCol * rowH + srcH + 80);
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(ov, 'CHỈ SỐ ' + this.char.name.toUpperCase(), P ? 22 : 28, PAL.gold, 0, ph / 2 - 40, { bold: true, outline: true });
        const g = mkGfx('Rows', ov), top = ph / 2 - 92, fs = P ? 14 : 17;
        rows.forEach((r, i) => {
            const c = Math.floor(i / perCol), x0 = -pw / 2 + 20 + c * (colW + 30), y = top - (i % perCol) * rowH;
            if (i % 2 === 0) { g.fillColor = rgba(255, 255, 255, 12); g.roundRect(x0 - 6, y - rowH / 2 + 2, colW + 12, rowH - 4, 6); g.fill(); }
            mkLabel(ov, r[0], fs, PAL.textDim, x0, y, { anchorX: 0 });
            const up = r[3] > 0.0005, down = r[3] < -0.0005;
            mkLabel(ov, up || down ? r[2] : '', fs - 2, up ? PAL.jade : PAL.soft, x0 + colW, y, { anchorX: 1 });
            mkLabel(ov, r[1], fs, up ? PAL.jade : down ? PAL.soft : WHITE, x0 + colW - (P ? 58 : 70), y, { anchorX: 1, bold: true });
        });
        const sy = top - perCol * rowH - 6;
        mkLabel(ov, srcText, P ? 13 : 16, PAL.textMute, 0, sy, { width: pw - 48, anchorY: 1 });
        mkButton(ov, 'Đóng', 0, -ph / 2 + 38, 160, 46, BTN.normal, () => ov.destroy(), P ? 16 : 18);
    },
};

/** số có dấu phẩy thập phân, bỏ phần lẻ bằng 0 */
function dec(v: number, d = 1): string {
    const k = Math.pow(10, d);
    return ('' + Math.round(v * k) / k).replace('.', ',');
}

/** chênh lệch có dấu: +12% / -5 */
function signed(v: number, unit: string, d = 0): string {
    return (v > 0 ? '+' : '') + dec(v, d) + unit;
}

/** số gọn cho bảng thống kê: 1234 -> 1234, 56789 -> 57k, 1234567 -> 1,2 triệu */
function fmtNum(v: number): string {
    if (v >= 1e6) return (Math.round(v / 1e5) / 10 + '').replace('.', ',') + ' triệu';
    if (v >= 1e4) return Math.round(v / 1e3) + 'k';
    return '' + Math.round(v);
}

