import { _decorator, Component, UITransform, view, ResolutionPolicy, game } from 'cc';
import { Save, weekIndex } from './core/Save';
import { Net } from './core/Net';
import { Room } from './core/Room';
import { Game } from './game/Game';
import type { ExitAction } from './game/Game';
import { SelectScreen } from './ui/SelectScreen';
import { Sprites } from './game/Sprites';
import { measureHz } from './game/Fx';
import { Audio } from './core/Audio';
import { LoadingScreen } from './ui/LoadingScreen';
import { createCharacter } from './data/Characters';
import { loadTuning } from './data/Tuning';
import { setUiPortrait } from './core/UI';
import { showLoginGate } from './ui/OnlineScreen';
import { showInvite } from './ui/CoopScreen';

const { ccclass } = _decorator;

/**
 * Script gốc duy nhất cần gắn vào node Canvas.
 * Mọi màn hình (chọn nhân vật, trong trận) đều được dựng bằng code.
 */
@ccclass('GameRoot')
export class GameRoot extends Component {
    private game: Game | null = null;
    private select: SelectScreen | null = null;
    private loading: LoadingScreen | null = null;
    private w = 1280;
    private h = 720;

    start() {
        // mặc định engine chặn 60 FPS; đặt trần thật cao để requestAnimationFrame chạy theo tần số quét của màn hình
        game.frameRate = 1000;
        measureHz();
        const ui = this.node.getComponent(UITransform);
        // màn hình dọc: project thiết kế 1280 ngang nên engine thu cả khung xuống còn ~30% -> đặt kích thước logic bằng màn hình thật
        const portraitNow = typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
        if (portraitNow) {
            view.setDesignResolutionSize(window.innerWidth, window.innerHeight, ResolutionPolicy.EXACT_FIT);
            this.w = window.innerWidth;
            this.h = window.innerHeight;
        } else if (ui && ui.width > 10) {
            // project giữ ngang 1280: màn rộng hơn 16:9 thì chiều cao còn dưới 720, giao diện chồng lên nhau.
            // Khi đó giữ cao 720, phần dư dồn sang ngang; 16:9 trở xuống vẫn như cũ
            const f = view.getFrameSize();
            if (f.width * 720 > f.height * 1280) {
                view.setDesignResolutionSize(1280, 720, ResolutionPolicy.FIXED_HEIGHT);
                const s = view.getVisibleSize();
                this.w = s.width;
                this.h = s.height;
            } else {
                this.w = ui.width;
                this.h = ui.height;
            }
        } else {
            const s = view.getVisibleSize();
            this.w = s.width;
            this.h = s.height;
        }
        setUiPortrait(this.h > this.w);
        Save.load();
        Net.init();
        Room.init();
        // lời mời Đấu Đội chỉ hiện ở sảnh, trong trận thì bỏ qua
        Room.on('invite', () => {
            const inv = Room.invite, sel = this.select;
            if (!inv || !sel || this.game) return;
            showInvite(this.node, this.w, this.h, inv.from, () => { if (this.select === sel) sel.openCoop(inv.code, this.onSelect); });
        });
        loadTuning();
        Audio.init(this.node);
        // nạp font pixel TRƯỚC để màn loading cũng dùng đúng font, rồi mới nạp atlas + âm thanh có thanh tiến trình
        Sprites.loadFont().then(() => {
            const ld = new LoadingScreen(this.node, this.w, this.h);
            this.loading = ld;
            // nền nạp song song, xong thì thay nền code của màn loading bằng ảnh
            const bgReady = Sprites.loadHomeBg(this.h > this.w);
            bgReady.then(() => ld.useImageBg());
            let a = 0, b = 0;
            Promise.all([
                Sprites.loadAtlas((k) => { a = k; ld.setProgress(a * 0.6 + b * 0.4); }),
                Audio.load((k) => { b = k; ld.setProgress(a * 0.6 + b * 0.4); }),
                Sprites.loadMenuIcons(),
                bgReady,
            ]).then(() => {
                ld.finish(() => {
                    ld.destroy();
                    this.loading = null;
                    if (Net.user) this.showSelect();
                    else showLoginGate(this.node, this.w, this.h, () => this.scheduleOnce(() => this.showSelect(), 0));
                });
            });
        });
    }

    private clear() {
        if (this.game) { this.game.destroy(); this.game = null; }
        if (this.select) { this.select.destroy(); this.select = null; }
    }

    private showSelect() {
        this.clear();
        Audio.playMusic('menu');
        this.select = new SelectScreen(this.node, this.w, this.h, this.onSelect);
    }

    private onSelect = (id: string) => {
        this.scheduleOnce(() => {
            if (id === '__refresh__') this.showSelect();
            else if (id.indexOf('coop:') === 0) this.startGame(id.slice(5), undefined, true, 0, '', true);
            else if (id === '__continue__') this.continueGame();
            else if (id.indexOf('weekly:') === 0) this.startGame(id.slice(7), undefined, true);
            else if (id.indexOf('dev:') === 0) { const [, lv, cid, flag] = id.split(':'); this.startGame(cid, undefined, false, +lv, flag || ''); }
            else this.startGame(id);
        }, 0);
    };

    /** chơi tiếp ván đã lưu (đóng trình duyệt giữa chừng) */
    private continueGame() {
        const run = Save.loadRun();
        if (!run) { this.showSelect(); return; }
        this.startGame(run.char, run, !!run.weekly);
    }

    private startGame(id: string, resume?: any, weekly = false, devLevel = 0, devStory = '', coop = false) {
        this.clear();
        const char = createCharacter(id); // mỗi ván một instance mới
        // Đấu Đội ghi Thiên Bảng đội ở máy chủ, không tính ván đơn
        if (devLevel <= 0 && !coop) Net.startRun(id, weekly, weekIndex(), !!resume);
        Audio.playMusic('battle');
        this.game = new Game(this.node, this.w, this.h, char, (a: ExitAction) => {
            this.scheduleOnce(() => {
                if (coop) Room.leave();
                if (a === 'retry' && !coop) this.startGame(id, undefined, weekly, devLevel, devStory);
                else this.showSelect();
            }, 0);
        }, resume, weekly, devLevel, devStory, coop);
    }

    update(dt: number) {
        if (this.loading) this.loading.update(dt);
        if (this.game) this.game.update(dt);
        if (this.select) this.select.update(dt);
    }

    onDestroy() {
        if (this.loading) this.loading.destroy();
        this.loading = null;
        this.clear();
    }
}
