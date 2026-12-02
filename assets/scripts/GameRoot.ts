import { _decorator, Component, UITransform, view } from 'cc';
import { Save } from './core/Save';
import { Game } from './game/Game';
import type { ExitAction } from './game/Game';
import { SelectScreen } from './ui/SelectScreen';
import { Sprites } from './game/Sprites';
import { Audio } from './core/Audio';
import { mkLabel, WHITE } from './core/UI';
import { getCharacter } from './data/Characters';

const { ccclass } = _decorator;

/**
 * Script gốc duy nhất cần gắn vào node Canvas.
 * Mọi màn hình (chọn nhân vật, trong trận) đều được dựng bằng code.
 */
@ccclass('GameRoot')
export class GameRoot extends Component {
    private game: Game | null = null;
    private select: SelectScreen | null = null;
    private w = 1280;
    private h = 720;

    start() {
        const ui = this.node.getComponent(UITransform);
        if (ui && ui.width > 10) {
            this.w = ui.width;
            this.h = ui.height;
        } else {
            const s = view.getVisibleSize();
            this.w = s.width;
            this.h = s.height;
        }
        Save.load();
        Audio.init(this.node);
        const loading = mkLabel(this.node, 'Đang nạp linh khí...', 28, WHITE, 0, 0, { bold: true });
        Promise.all([Sprites.load(), Audio.load()]).then(() => {
            if (loading.node.isValid) loading.node.destroy();
            this.showSelect();
        });
    }

    private clear() {
        if (this.game) { this.game.destroy(); this.game = null; }
        if (this.select) { this.select.destroy(); this.select = null; }
    }

    private showSelect() {
        this.clear();
        Audio.playMusic('menu');
        this.select = new SelectScreen(this.node, this.w, this.h, (id) => {
            this.scheduleOnce(() => {
                if (id === '__refresh__') this.showSelect();
                else if (id === '__continue__') this.continueGame();
                else this.startGame(id);
            }, 0);
        });
    }

    /** chơi tiếp ván đã lưu (đóng trình duyệt giữa chừng) */
    private continueGame() {
        const run = Save.loadRun();
        if (!run) { this.showSelect(); return; }
        this.startGame(run.char, run);
    }

    private startGame(id: string, resume?: any) {
        this.clear();
        const char = getCharacter(id);
        Audio.playMusic('battle');
        this.game = new Game(this.node, this.w, this.h, char, (a: ExitAction) => {
            this.scheduleOnce(() => {
                if (a === 'retry') this.startGame(id);
                else this.showSelect();
            }, 0);
        }, resume);
    }

    update(dt: number) {
        if (this.game) this.game.update(dt);
        if (this.select) this.select.update(dt);
    }

    onDestroy() {
        this.clear();
    }
}
