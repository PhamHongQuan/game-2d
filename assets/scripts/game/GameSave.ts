import { Save } from '../core/Save';
import { LEVELS_PER_REALM, realmOfLevel, xpForLevel } from '../data/Realms';
import { findEnemyDef } from '../data/Enemies';
import { BALANCE } from '../data/Balance';
import { Audio } from '../core/Audio';
import { StoryId, RUN_SAVE_EVERY } from './GameShared';
import type { Game } from './Game';

declare module './Game' {
    interface Game {
        saveRun(): void;
        restore(d: any): void;
    }
}

/** Game: lưu và tải ván đang chơi. Gắn vào Game.prototype trong Game.ts */
export const SaveMethods = {
    // =====================================================================
    // Lưu / tải ván đang chơi dở (cả quái, đạn Yêu Vương, vật phẩm rơi, lựa chọn công pháp đang mở)
    // =====================================================================
    saveRun(this: Game): void {
        this.saveT = RUN_SAVE_EVERY;
        // đang diễn cảnh Tâm Ma chết thì không lưu: tắt game giữa chừng sẽ quay về trước đòn kết liễu
        if (this.state === 'over' || this.dev || this.dying || this.coop) return; // Đấu Đội không lưu dở được
        const r = (v: number) => Math.round(v * 10) / 10;
        const enemies: any[] = [];
        for (const e of this.enemies) {
            if (!e.alive) continue;
            enemies.push({ d: e.def.id, x: r(e.x), y: r(e.y), hp: r(e.hp), mh: r(e.maxHp), dm: r(e.dmg), sp: r(e.speed), el: e.elite ? 1 : 0, bo: e.boss ? 1 : 0, sh: r(e.shootT), dc: r(e.dashCd), xp: e.xp });
        }
        const pickups: any[] = [];
        for (const p of this.pickups) if (p.alive) pickups.push({ k: p.kind, x: r(p.x), y: r(p.y), v: p.value });
        const shots: any[] = [];
        for (const p of this.projectiles) {
            if (!p.alive || !p.hostile) continue;
            shots.push({ k: p.kind, x: r(p.x), y: r(p.y), a: Math.atan2(p.vy, p.vx), s: r(Math.sqrt(p.vx * p.vx + p.vy * p.vy)), d: r(p.dmg), l: r(p.life), rd: p.radius });
        }
        const skills = this.actives.concat(this.passives).map(sk => ({ id: sk.def.id, lv: sk.level, t: r(sk.timer), cd: r(sk.cd) }));
        Save.saveRun({
            v: 1, char: this.char.id, seed: this.seed, weekly: this.weekly, ...this.char.saveState(), life: this.extraLife,
            time: this.time, px: r(this.px), py: r(this.py), hp: r(this.hp),
            level: this.level, xp: this.xp, xpNeed: this.xpNeed, realm: this.realm,
            kills: this.kills, bossKills: this.bossKills, bossSpawns: this.bossSpawns, goldRun: this.goldRun, dmg: this.dmgBy,
            pendingLevels: this.pendingLevels, bonusHp: this.bonusHp, dexKills: this.dexKills,
            spawnT: this.spawnT, nextElite: this.nextElite, nextTide: this.nextTide, nextBoss: this.nextBoss, bossQueue: this.bossQueue.slice(), bossRealmDone: this.bossRealmDone, tribulation: this.tribulation,
            arc: this.arc, kiepWave: this.kiepWave, kiepT: this.kiepT, kiepPending: this.kiepPending,
            story: this.storyId || this.storyPending,
            choices: this.state === 'levelup' ? this.listKeys() : null, pick: this.startPick ? 'start' : null,
            skills, enemies, pickups, shots,
        });
    },

    restore(this: Game, d: any): void {
        const num = (v: any, def: number) => (typeof v === 'number' && isFinite(v) ? v : def);
        this.time = num(d.time, 0);
        this.px = num(d.px, 0);
        this.py = num(d.py, 0);
        this.level = num(d.level, 1);
        this.xp = num(d.xp, 0);
        this.xpNeed = num(d.xpNeed, xpForLevel(this.level));
        this.realm = Math.max(0, Math.min(this.realms.length - 1, num(d.realm, realmOfLevel(this.level, this.realms))));
        this.char.restoreState(d);
        this.extraLife = num(d.life, 0) > 0 ? 1 : 0;
        this.kills = num(d.kills, 0);
        this.bossKills = num(d.bossKills, 0);
        this.bossSpawns = num(d.bossSpawns, this.bossKills);
        this.goldRun = num(d.goldRun, 0);
        this.dmgBy = d.dmg && typeof d.dmg === 'object' ? d.dmg : {};
        this.pendingLevels = num(d.pendingLevels, 0);
        this.bonusHp = num(d.bonusHp, 0);
        this.dexKills = {};
        if (d.dexKills && typeof d.dexKills === 'object') {
            for (const k in d.dexKills) if (typeof d.dexKills[k] === 'number' && d.dexKills[k] > 0) this.dexKills[k] = d.dexKills[k];
        }
        this.spawnT = num(d.spawnT, 0.5);
        this.nextElite = num(d.nextElite, BALANCE.eliteEvery);
        this.nextTide = num(d.nextTide, BALANCE.tideEvery);
        this.nextBoss = num(d.nextBoss, 0);
        this.bossRealmDone = Math.max(-1, Math.min(this.realms.length - 1, num(d.bossRealmDone, Math.floor(this.level / LEVELS_PER_REALM) - 1)));
        if (Array.isArray(d.bossQueue)) {
            this.bossQueue = d.bossQueue.filter((v: any) => typeof v === 'number' && v >= 0 && v < this.realms.length).map((v: number) => Math.floor(v));
        } else {
            // save cũ chưa có hàng đợi: dựng lại các mốc Đại Viên Mãn đã qua mà chưa ra Yêu Vương
            const done = Math.min(this.realms.length - 1, Math.floor(this.level / LEVELS_PER_REALM) - 1);
            this.bossRealmDone = done;
            this.bossQueue = [];
            for (let r = Math.min(this.bossSpawns, done + 1); r <= done; r++) this.bossQueue.push(r);
            if (this.bossQueue.length) this.nextBoss = Math.min(this.nextBoss, this.time + 8);
        }
        this.tribulation = !!d.tribulation;
        this.arc = num(d.arc, 0);
        this.kiepWave = num(d.kiepWave, 0);
        this.kiepT = num(d.kiepT, 3);
        this.kiepPending = !!d.kiepPending;
        // save cũ: đã tới Độ Kiếp Đại Viên Mãn mà chưa có cờ chờ hạ Lôi Hống thì bật lại
        if (!Array.isArray(d.bossQueue) && this.level >= this.realms.length * LEVELS_PER_REALM && this.arc === 0) this.kiepPending = true;

        // công pháp: bỏ bộ khởi đầu, dựng lại đúng thứ tự + cấp + thời gian hồi chiêu
        if (Array.isArray(d.skills) && d.skills.length > 0) {
            for (const sk of this.actives) sk.destroy();
            this.actives.length = 0;
            this.passives.length = 0;
            for (const it of d.skills) {
                // save cũ: Hộ Mệnh Phù đã được thay bằng Diệt Vương Phù
                const id = it.id === 'ho_menh_phu' ? 'diet_vuong_phu' : it.id;
                this.addSkill(id);
                const sk = this.findSkill(id);
                if (!sk) continue;
                sk.level = Math.max(1, Math.min(sk.def.maxLevel, num(it.lv, 1)));
                sk.timer = num(it.t, 0);
                sk.cd = num(it.cd, 0);
            }
        }
        if (this.avatar) this.avatar.setRealm(this.realm);
        this.recalcStats();
        this.hp = Math.max(1, Math.min(this.stats.maxHp, num(d.hp, this.stats.maxHp)));

        // quái (kể cả tinh anh / Yêu Vương) đứng đúng chỗ cũ với lượng máu cũ
        let bossAlive = false;
        if (Array.isArray(d.enemies)) {
            for (const it of d.enemies) {
                const def = findEnemyDef(it.d);
                if (!def) continue;
                const e = this.spawnEnemy(def, !!it.el, !!it.bo, num(it.x, this.px), num(it.y, this.py));
                if (!e) continue;
                e.maxHp = num(it.mh, e.maxHp);
                e.hp = Math.min(e.maxHp, num(it.hp, e.hp));
                e.dmg = num(it.dm, e.dmg);
                e.speed = num(it.sp, e.speed);
                e.xp = num(it.xp, e.xp);
                e.shootT = num(it.sh, e.shootT);
                e.dashCd = num(it.dc, e.dashCd);
                if (e.elite || e.boss) this.drawBar(e);
                if (e.boss) bossAlive = true;
            }
        }
        if (Array.isArray(d.pickups)) for (const it of d.pickups) this.spawnPickup(it.k, num(it.v, 0), num(it.x, 0), num(it.y, 0));
        if (Array.isArray(d.shots)) {
            for (const it of d.shots) {
                this.spawnProjectile({ kind: it.k, x: num(it.x, 0), y: num(it.y, 0), angle: num(it.a, 0), speed: num(it.s, 150), dmg: num(it.d, 1), pierce: 0, life: num(it.l, 1), radius: num(it.rd, 8), hostile: true });
            }
        }

        if (this.arc === 2) this.enterArena(); // tải lại giữa trận Tâm Ma: dựng lại đấu trường
        // nhạc nền đúng hoàn cảnh
        if (this.arc === 1 || this.arc === 2 || this.tribulation) Audio.playMusic('tribulation');
        else if (bossAlive) Audio.playMusic('boss');

        // vẽ lại thế giới quanh chỗ đứng cũ trước khi hiện bảng
        this.playerNode.setPosition(this.px, this.py);
        this.aura.setPosition(this.px, this.py);
        this.aura.update(0, this.realm, this.time);
        if (this.avatar) this.avatar.update(0, this.time, false, this.playerDir, 0);
        this.updateCamera(0);
        this.updateGround();
        this.refreshSkillBar();
        this.updateHud(0);

        // mở lại đúng bảng đang dở: cốt truyện / chọn công pháp / tạm dừng
        const story = d.story === 'kiemdao' ? 'hero' : d.story as StoryId | null; // 'kiemdao' = tên cũ của 'hero'
        if (story === 'dokiep' || story === 'tamma' || story === 'phithang' || story === 'hero') this.openStory(story);
        else if (d.pick === 'start') this.openStartPick(Array.isArray(d.choices) ? d.choices : undefined);
        else if (this.pendingLevels > 0) this.openLevelUp(Array.isArray(d.choices) ? d.choices : undefined);
        else this.togglePause();
    },
};
