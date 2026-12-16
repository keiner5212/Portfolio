import type { Palette } from "./palette";

export type NodeKind = 0 | 1;

export const BOUNCE: NodeKind = 0;
export const TELEPORT: NodeKind = 1;

export const HEAT_BASE = 0;
export const HEAT_STRESS = 1;

export class FieldNode {
    x = 0;
    y = 0;
    ix = 0;
    iy = 0;
    r = 2;
    theta = 0;
    speed = 12;
    twinkleRate = 1;
    twinklePhase = 0;
    baseAlpha = 0.6;
    alpha = 0.6;
    scale = 1;
    scaleV = 0;
    // 1 = fully present; teleports fade out and back in instead of popping
    fade = 1;
    fading = false;
    hover = 0;
    stress = 0;
    kind: NodeKind = BOUNCE;
    teleportAt = 0;
    trailX: Float32Array;
    trailY: Float32Array;
    trailHead = 0;
    trailLen = 0;
    trailTimer = 0;

    constructor(trailSamples: number) {
        this.trailX = new Float32Array(trailSamples);
        this.trailY = new Float32Array(trailSamples);
    }

    get heat(): number {
        return this.hover > this.stress ? this.hover : this.stress;
    }

    pushTrail(x: number, y: number): void {
        const n = this.trailX.length;
        this.trailHead = (this.trailHead + 1) % n;
        this.trailX[this.trailHead] = x;
        this.trailY[this.trailHead] = y;
        if (this.trailLen < n) this.trailLen++;
    }

    // index 0 is the newest sample, trailLen - 1 the oldest
    trailIndex(newestOffset: number): number {
        const n = this.trailX.length;
        return (this.trailHead - newestOffset + n) % n;
    }
}

export class ParticlePool {
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly vx: Float32Array;
    readonly vy: Float32Array;
    readonly life: Float32Array;
    readonly maxLife: Float32Array;
    readonly size: Float32Array;
    readonly heat: Uint8Array;
    count = 0;

    constructor(capacity: number) {
        this.x = new Float32Array(capacity);
        this.y = new Float32Array(capacity);
        this.vx = new Float32Array(capacity);
        this.vy = new Float32Array(capacity);
        this.life = new Float32Array(capacity);
        this.maxLife = new Float32Array(capacity);
        this.size = new Float32Array(capacity);
        this.heat = new Uint8Array(capacity);
    }

    get capacity(): number {
        return this.x.length;
    }

    spawn(
        x: number,
        y: number,
        vx: number,
        vy: number,
        life: number,
        size: number,
        heat: number,
    ): boolean {
        if (this.count >= this.x.length) return false;
        const i = this.count++;
        this.x[i] = x;
        this.y[i] = y;
        this.vx[i] = vx;
        this.vy[i] = vy;
        this.life[i] = life;
        this.maxLife[i] = life;
        this.size[i] = size;
        this.heat[i] = heat;
        return true;
    }

    update(dt: number, drag: number): void {
        let i = 0;
        while (i < this.count) {
            this.life[i] -= dt;
            if (this.life[i] <= 0) {
                const last = --this.count;
                if (i !== last) {
                    this.x[i] = this.x[last];
                    this.y[i] = this.y[last];
                    this.vx[i] = this.vx[last];
                    this.vy[i] = this.vy[last];
                    this.life[i] = this.life[last];
                    this.maxLife[i] = this.maxLife[last];
                    this.size[i] = this.size[last];
                    this.heat[i] = this.heat[last];
                }
                continue;
            }
            this.x[i] += this.vx[i] * dt;
            this.y[i] += this.vy[i] * dt;
            this.vx[i] *= drag;
            this.vy[i] *= drag;
            i++;
        }
    }
}

export class LinkList {
    readonly a: Int32Array;
    readonly b: Int32Array;
    readonly alpha: Float32Array;
    readonly width: Float32Array;
    readonly heat: Float32Array;
    count = 0;

    constructor(capacity: number) {
        this.a = new Int32Array(capacity);
        this.b = new Int32Array(capacity);
        this.alpha = new Float32Array(capacity);
        this.width = new Float32Array(capacity);
        this.heat = new Float32Array(capacity);
    }

    push(a: number, b: number, alpha: number, width: number, heat: number): void {
        if (this.count >= this.a.length) return;
        const i = this.count++;
        this.a[i] = a;
        this.b[i] = b;
        this.alpha[i] = alpha;
        this.width[i] = width;
        this.heat[i] = heat;
    }
}

export class PulseList {
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly alpha: Float32Array;
    readonly size: Float32Array;
    readonly heat: Float32Array;
    count = 0;

    constructor(capacity: number) {
        this.x = new Float32Array(capacity);
        this.y = new Float32Array(capacity);
        this.alpha = new Float32Array(capacity);
        this.size = new Float32Array(capacity);
        this.heat = new Float32Array(capacity);
    }

    push(x: number, y: number, alpha: number, size: number, heat: number): void {
        if (this.count >= this.x.length) return;
        const i = this.count++;
        this.x[i] = x;
        this.y[i] = y;
        this.alpha[i] = alpha;
        this.size[i] = size;
        this.heat[i] = heat;
    }
}

export class ShockwaveList {
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly age: Float32Array;
    count = 0;

    constructor(capacity: number) {
        this.x = new Float32Array(capacity);
        this.y = new Float32Array(capacity);
        this.age = new Float32Array(capacity);
    }

    push(x: number, y: number): void {
        if (this.count >= this.x.length) return;
        const i = this.count++;
        this.x[i] = x;
        this.y[i] = y;
        this.age[i] = 0;
    }

    update(dt: number, life: number): void {
        let kept = 0;
        for (let i = 0; i < this.count; i++) {
            const age = this.age[i] + dt;
            if (age >= life) continue;
            this.x[kept] = this.x[i];
            this.y[kept] = this.y[i];
            this.age[kept] = age;
            kept++;
        }
        this.count = kept;
    }
}

export interface FieldState {
    nodes: FieldNode[];
    particles: ParticlePool;
    links: LinkList;
    pulses: PulseList;
    shockwaves: ShockwaveList;
    // bond strength per node pair (i * n + j, i < j); 1 = a fresh thick thread
    bonds: Float32Array;
    // marks a pair whose thread already snapped, so the recoil fires once
    snapped: Uint8Array;
    width: number;
    height: number;
    time: number;
    ambientTimer: number;
    emitAccumulator: number;
    mobile: boolean;
}

export interface Frame {
    state: FieldState;
    palette: Palette;
}

export interface FieldRenderer {
    render(frame: Frame): void;
    resize(width: number, height: number, dpr: number): void;
    setPalette(palette: Palette): void;
    destroy(): void;
}
