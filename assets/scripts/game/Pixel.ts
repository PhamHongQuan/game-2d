import { Node, Camera, Canvas, Graphics, RenderTexture, SpriteFrame, Sprite, Texture2D, Color, UITransform, Material, Vec3, Vec4, EffectAsset, director, gfx, builtinResMgr, resources } from 'cc';
import { mkNode, GFX_BAND, gfxLayer } from '../core/UI';

/** cạnh 1 pixel hiệu ứng, đơn vị thế giới. Sprite 32px vẽ ở cỡ 64 nên pixel sprite = 2 */
export const FX_PX = 4;
/** alpha dưới mức này bị cắt: viền cứng, không loang mờ. Lớp dưới thấp hơn vì vòng dưới chân vốn nhạt */
const ALPHA_CUT = 0.25, ALPHA_CUT_UNDER = 0.12;
/** lớp node cho Graphics: dưới nhân vật / trên nhân vật */
export const PX_UNDER = 1 << 5, PX_OVER = 1 << 6;
const UNDER = PX_UNDER, OVER = PX_OVER;
/** số nấc màu mỗi kênh và số nấc alpha sau khi ép, shader resources/effects/pixel-fx */
const COLOR_STEPS = 5, ALPHA_STEPS = 3;

let pxEffect: EffectAsset | null = null;

/** đổi sang shader ép nấc màu khi nạp xong; lỗi thì giữ material cắt alpha có sẵn */
function usePixelEffect(sp: Sprite, cut: number) {
    const apply = (ef: EffectAsset) => {
        if (!sp.isValid) return;
        const m = new Material();
        m.initialize({ effectAsset: ef });
        m.setProperty('pxParams', new Vec4(COLOR_STEPS, ALPHA_STEPS, cut, 0));
        sp.customMaterial = m;
    };
    if (pxEffect) { apply(pxEffect); return; }
    resources.load('effects/pixel-fx', EffectAsset, (err, ef) => {
        if (err || !ef) { console.warn('[Pixel] Không nạp được effects/pixel-fx', err); return; }
        pxEffect = ef;
        apply(ef);
    });
}

const tmp = new Vec3();

interface Band { cam: Camera; rt: RenderTexture; comp: Node; sp: Sprite; sf: SpriteFrame }

/** đặt lại lớp cho mọi Graphics trong nhánh, sau khi đổi cha hoặc đăng ký nhánh */
export function retagGfx(n: Node) {
    if (n.getComponent(Graphics)) n.layer = gfxLayer(n);
    for (const c of n.children) retagGfx(c);
}

/**
 * Graphics trong thế giới vẽ vào RenderTexture thô rồi phóng lên bằng NEAREST, sprite giữ nguyên.
 * Hai lớp: UNDER nằm ngay trước under[0], cho trận pháp, aura dưới chân. OVER nằm ngay trước `over`, cho chiêu, hiệu ứng.
 * Graphics tạo sau qua mkGfx / addGfx tự chọn lớp theo nhánh cha, xem GFX_BAND.
 */
export class PixelView {
    world: Node;
    ui: Camera;
    bands: Band[] = [];
    p: number;
    h = 0;

    /** keep: nhánh giữ nét mịn như quái, nền đất. clip: Mask bao ngoài world nếu có */
    constructor(world: Node, zoom: number, under: Node[], over: Node, keep: Node[], clip?: Node) {
        this.world = world;
        this.p = FX_PX * zoom;
        const scene = director.getScene()!;
        this.ui = scene.getComponentInChildren(Canvas)!.cameraComponent!;
        // camera 3D mặc định thấy mọi bit thấp: tắt để hiệu ứng không bị vẽ lần nữa ở độ nét gốc
        for (const c of scene.getComponentsInChildren(Camera)) c.visibility &= ~(UNDER | OVER);
        // Mask chỉ ghi stencil cho camera thấy lớp của nó
        if (clip) clip.layer |= UNDER | OVER;
        this.bands.push(this.band(UNDER, under[0]));
        this.bands.push(this.band(OVER, over));
        const roots = [world, ...under, ...keep];
        GFX_BAND.set(world, OVER);
        for (const n of under) GFX_BAND.set(n, UNDER);
        for (const n of keep) GFX_BAND.set(n, 0);
        retagGfx(world);
        this.bands[0].comp.once(Node.EventType.NODE_DESTROYED, () => {
            for (const n of roots) GFX_BAND.delete(n);
            for (const b of this.bands) b.rt.destroy();
        });
        this.sync();
    }

    private band(layer: number, before: Node): Band {
        const comp = mkNode(layer === UNDER ? 'PixelUnder' : 'PixelOver', this.world);
        comp.setSiblingIndex(before.getSiblingIndex());
        const rt = new RenderTexture();
        const sf = new SpriteFrame();
        sf.packable = false;
        const sp = comp.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        const mat = new Material();
        const B = gfx.BlendFactor;
        // Graphics ghi màu đã nhân alpha vào RT nên trộn kiểu ONE
        mat.initialize({
            effectAsset: builtinResMgr.get<Material>('ui-sprite-material').effectAsset,
            defines: { USE_TEXTURE: true, USE_ALPHA_TEST: true },
            states: { blendState: { targets: [{ blend: true, blendSrc: B.ONE, blendDst: B.ONE_MINUS_SRC_ALPHA, blendSrcAlpha: B.ONE, blendDstAlpha: B.ONE_MINUS_SRC_ALPHA }] } },
        });
        const cut = layer === UNDER ? ALPHA_CUT_UNDER : ALPHA_CUT;
        mat.setProperty('alphaThreshold', cut);
        sp.customMaterial = mat;
        usePixelEffect(sp, cut);
        // camera lấy cả tỉ lệ node vào ma trận nhìn: đặt ở cha của world, tỉ lệ 1
        const cam = mkNode('PixelCam', this.world.parent).addComponent(Camera);
        cam.projection = Camera.ProjectionType.ORTHO;
        cam.priority = this.ui.priority - 1;
        cam.visibility = layer;
        cam.clearFlags = Camera.ClearFlag.SOLID_COLOR;
        cam.clearColor = new Color(0, 0, 0, 0);
        cam.near = this.ui.near;
        cam.far = this.ui.far;
        return { cam, rt, comp, sp, sf };
    }

    /** gọi mỗi khung sau khi đặt camera: lưới pixel bám theo gốc world nên hiệu ứng không rung khi camera trôi */
    sync() {
        const oh = this.ui.orthoHeight, p = this.p;
        if (oh !== this.h) {
            this.h = oh;
            const rh = Math.ceil(oh * 2 / p) + 2, rw = Math.ceil(oh * 2 * this.ui.camera.width / this.ui.camera.height / p) + 2;
            for (const b of this.bands) {
                b.rt.reset({ width: rw, height: rh });
                b.rt.setFilters(Texture2D.Filter.NEAREST, Texture2D.Filter.NEAREST);
                // gắn texture sau khi RT có cỡ, lật UV cùng lúc: ảnh RT bị lộn ngược khi gắn vào Sprite
                b.sf.reset({ texture: b.rt, isFlipUv: true }, true);
                b.sp.spriteFrame = null;
                b.sp.spriteFrame = b.sf;
                b.cam.orthoHeight = rh * p / 2;
                b.cam.targetTexture = b.rt; // RT phải reset xong mới có window cho camera
                b.comp.getComponent(UITransform)!.setContentSize(rw * p, rh * p);
            }
        }
        const c = this.ui.node.worldPosition, o = this.world.worldPosition, s = this.world.worldScale.x;
        tmp.set(o.x + Math.round((c.x - o.x) / p) * p, o.y + Math.round((c.y - o.y) / p) * p, c.z);
        for (const b of this.bands) {
            b.cam.node.setWorldPosition(tmp);
            b.comp.setWorldPosition(tmp.x, tmp.y, o.z);
            b.comp.setScale(1 / s, 1 / s, 1);
        }
    }
}
