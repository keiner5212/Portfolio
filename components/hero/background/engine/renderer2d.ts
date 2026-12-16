import { FIELD } from "./constants";
import { HEAT_STRESS } from "./model";
import type { FieldNode, FieldRenderer, Frame } from "./model";
import type { Palette, RGB } from "./palette";
import { rgbString } from "./palette";

const TAU = Math.PI * 2;
const TRAIL_CHUNKS = 3;
const SHADOW_PX = 64;

function makeShadowBlob(color: RGB): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = SHADOW_PX;
    canvas.height = SHADOW_PX;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    const half = SHADOW_PX / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    gradient.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.9)`);
    gradient.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.25)`);
    gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SHADOW_PX, SHADOW_PX);
    return canvas;
}

export class Canvas2DRenderer implements FieldRenderer {
    private ctx: CanvasRenderingContext2D;
    private ink = "rgb(20, 20, 20)";
    private heat = "rgb(230, 60, 40)";
    private shadowBlob: HTMLCanvasElement | null = null;

    constructor(ctx: CanvasRenderingContext2D) {
        this.ctx = ctx;
    }

    static create(canvas: HTMLCanvasElement): Canvas2DRenderer | null {
        const ctx = canvas.getContext("2d", { alpha: true });
        return ctx ? new Canvas2DRenderer(ctx) : null;
    }

    setPalette(palette: Palette): void {
        this.ink = rgbString(palette.ink);
        this.heat = rgbString(palette.heat);
        this.shadowBlob = makeShadowBlob(palette.shadow);
    }

    resize(_width: number, _height: number, dpr: number): void {
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render({ state }: Frame): void {
        const ctx = this.ctx;
        const { nodes, particles, links, pulses } = state;

        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, state.width, state.height);

        // shadows first: they sit on the crystal floor, under everything else
        const blob = this.shadowBlob;
        if (blob) {
            ctx.globalAlpha = FIELD.shadowAlpha;
            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if (node.fade <= 0.02) continue;
                const half = node.r * node.scale * FIELD.shadowScale;
                ctx.globalAlpha = FIELD.shadowAlpha * node.fade;
                ctx.drawImage(
                    blob,
                    node.x + FIELD.shadowOffset - half,
                    node.y + FIELD.shadowOffset - half,
                    half * 2,
                    half * 2,
                );
            }
        }

        ctx.lineCap = "round";
        for (let i = 0; i < links.count; i++) {
            const a = nodes[links.a[i]];
            const b = nodes[links.b[i]];
            const alpha = Math.min(1, links.alpha[i]);
            const width = links.width[i];
            const heat = links.heat[i];
            this.strokeThread(a.x, a.y, b.x, b.y, alpha, width, this.ink);
            if (heat > 0.04) this.strokeThread(a.x, a.y, b.x, b.y, alpha * heat, width, this.heat);
        }

        for (let i = 0; i < nodes.length; i++) this.drawTrail(nodes[i]);
        for (let i = 0; i < nodes.length; i++) this.drawNode(nodes[i]);

        for (let i = 0; i < pulses.count; i++) {
            const heat = pulses.heat[i];
            const alpha = Math.min(1, pulses.alpha[i]);
            this.drawDisc(0, pulses.x[i], pulses.y[i], pulses.size[i], alpha * (1 - heat));
            if (heat > 0.04) this.drawDisc(1, pulses.x[i], pulses.y[i], pulses.size[i], alpha * heat);
        }

        for (let i = 0; i < particles.count; i++) {
            const life = particles.life[i] / particles.maxLife[i];
            this.drawDisc(
                particles.heat[i] === HEAT_STRESS ? 1 : 0,
                particles.x[i],
                particles.y[i],
                particles.size[i] * (0.45 + 0.55 * life),
                Math.pow(life, 1.3) * 0.9,
            );
        }

        ctx.globalAlpha = 1;
    }

    // A thread is thin in the middle and thick at the nodes it hangs from.
    private strokeThread(
        ax: number,
        ay: number,
        bx: number,
        by: number,
        alpha: number,
        width: number,
        color: string,
    ): void {
        if (alpha <= 0.003) return;
        const ctx = this.ctx;
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha * FIELD.linkMidAlpha;
        ctx.lineWidth = Math.max(0.5, width * 0.7);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(0.5, width);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + (bx - ax) * 0.3, ay + (by - ay) * 0.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax + (bx - ax) * 0.7, ay + (by - ay) * 0.7);
        ctx.lineTo(bx, by);
        ctx.stroke();
    }

    private drawDisc(index: number, x: number, y: number, radius: number, alpha: number): void {
        if (radius <= 0.05 || alpha <= 0.003) return;
        const ctx = this.ctx;
        ctx.fillStyle = index === 1 ? this.heat : this.ink;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.fill();
    }

    private drawTrail(node: FieldNode): void {
        const len = node.trailLen;
        if (len < 2) return;
        const ctx = this.ctx;
        const chunk = Math.ceil((len - 1) / TRAIL_CHUNKS);
        const heat = node.heat;
        ctx.strokeStyle = this.ink;

        for (let c = 0; c < TRAIL_CHUNKS; c++) {
            const start = c * chunk;
            const end = Math.min(start + chunk, len - 1);
            if (end <= start) continue;
            const t = 1 - (start + end) / (2 * (len - 1));
            const alpha = Math.min(1, node.alpha * FIELD.trailAlpha * Math.pow(t, 1.7));
            ctx.lineWidth = Math.max(0.5, node.r * node.scale * (0.1 + 0.5 * t));
            ctx.globalAlpha = alpha * (1 - heat * 0.7);
            ctx.beginPath();
            let index = node.trailIndex(end);
            ctx.moveTo(node.trailX[index], node.trailY[index]);
            for (let s = end - 1; s >= start; s--) {
                index = node.trailIndex(s);
                ctx.lineTo(node.trailX[index], node.trailY[index]);
            }
            ctx.stroke();
            if (heat > 0.04) {
                ctx.strokeStyle = this.heat;
                ctx.globalAlpha = alpha * heat * 0.7;
                ctx.stroke();
                ctx.strokeStyle = this.ink;
            }
        }
    }

    private drawNode(node: FieldNode): void {
        const radius = node.r * node.scale;
        const alpha = node.alpha * (0.75 + 0.25 * node.hover);
        const heat = node.heat;
        this.drawDisc(0, node.x, node.y, radius, alpha * (1 - heat * 0.8));
        if (heat > 0.02) this.drawDisc(1, node.x, node.y, radius * 1.05, alpha * heat);
    }

    destroy(): void {
        this.shadowBlob = null;
    }
}
