/// <reference types="@webgpu/types" />
import { FIELD } from "./constants";
import { HEAT_STRESS } from "./model";
import type { FieldNode, FieldRenderer, Frame } from "./model";
import type { Palette } from "./palette";

const VERTS_PER_QUAD = 6;
const FLOATS_PER_SPRITE = 8;
const FLOATS_PER_TRAIL_VERT = 6;
const FLOATS_PER_LINK_VERT = 8;

const QUAD = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];

const SPRITE_ATTRIBUTES: GPUVertexAttribute[] = [
    { shaderLocation: 0, offset: 0, format: "float32x2" },
    { shaderLocation: 1, offset: 8, format: "float32x2" },
    { shaderLocation: 2, offset: 16, format: "float32x4" },
];

const TRAIL_ATTRIBUTES: GPUVertexAttribute[] = [
    { shaderLocation: 0, offset: 0, format: "float32x2" },
    { shaderLocation: 1, offset: 8, format: "float32x4" },
];

const LINK_ATTRIBUTES: GPUVertexAttribute[] = [
    { shaderLocation: 0, offset: 0, format: "float32x2" },
    { shaderLocation: 1, offset: 8, format: "float32x2" },
    { shaderLocation: 2, offset: 16, format: "float32x4" },
];

const SPRITE_VERTEX_BUFFERS: GPUVertexBufferLayout[] = [
    { arrayStride: 32, attributes: SPRITE_ATTRIBUTES },
];

const TRAIL_VERTEX_BUFFERS: GPUVertexBufferLayout[] = [
    { arrayStride: 24, attributes: TRAIL_ATTRIBUTES },
];

const LINK_VERTEX_BUFFERS: GPUVertexBufferLayout[] = [
    { arrayStride: 32, attributes: LINK_ATTRIBUTES },
];

const SHARED_WGSL = `
struct Uniforms {
	resolution: vec2f,
	dpr: f32,
	time: f32
}
@group(0) @binding(0) var<uniform> u: Uniforms;

fn toNdc(p: vec2f) -> vec4f {
	let px = p * u.dpr;
	return vec4f(px.x / u.resolution.x * 2.0 - 1.0, 1.0 - px.y / u.resolution.y * 2.0, 0.0, 1.0);
}
`;

const SPRITE_WGSL = `${SHARED_WGSL}
struct VIn {
	@location(0) pos: vec2f,
	@location(1) uv: vec2f,
	@location(2) col: vec4f
}
struct VOut {
	@builtin(position) pos: vec4f,
	@location(0) uv: vec2f,
	@location(1) col: vec4f
}
@vertex fn vs(i: VIn) -> VOut {
	var o: VOut;
	o.pos = toNdc(i.pos);
	o.uv = i.uv;
	o.col = i.col;
	return o;
}
@fragment fn fs(i: VOut) -> @location(0) vec4f {
	let d = length(i.uv);
	if (d > 1.0) { discard; }
	let a = 1.0 - smoothstep(0.78, 1.0, d);
	return vec4f(i.col.rgb * a, i.col.a * a);
}
`;

const SHADOW_WGSL = `${SHARED_WGSL}
struct VIn {
	@location(0) pos: vec2f,
	@location(1) uv: vec2f,
	@location(2) col: vec4f
}
struct VOut {
	@builtin(position) pos: vec4f,
	@location(0) uv: vec2f,
	@location(1) col: vec4f
}
@vertex fn vs(i: VIn) -> VOut {
	var o: VOut;
	o.pos = toNdc(i.pos);
	o.uv = i.uv;
	o.col = i.col;
	return o;
}
@fragment fn fs(i: VOut) -> @location(0) vec4f {
	let d = length(i.uv);
	if (d > 1.0) { discard; }
	let a = 1.0 - smoothstep(0.25, 1.0, d);
	return vec4f(i.col.rgb * a, i.col.a * a);
}
`;

const TRAIL_WGSL = `${SHARED_WGSL}
struct VIn {
	@location(0) pos: vec2f,
	@location(1) col: vec4f
}
struct VOut {
	@builtin(position) pos: vec4f,
	@location(0) col: vec4f
}
@vertex fn vs(i: VIn) -> VOut {
	var o: VOut;
	o.pos = toNdc(i.pos);
	o.col = i.col;
	return o;
}
@fragment fn fs(i: VOut) -> @location(0) vec4f {
	return i.col;
}
`;

const LINK_WGSL = `${SHARED_WGSL}
struct VIn {
	@location(0) pos: vec2f,
	@location(1) uv: vec2f,
	@location(2) col: vec4f
}
struct VOut {
	@builtin(position) pos: vec4f,
	@location(0) uv: vec2f,
	@location(1) col: vec4f
}
@vertex fn vs(i: VIn) -> VOut {
	var o: VOut;
	o.pos = toNdc(i.pos);
	o.uv = i.uv;
	o.col = i.col;
	return o;
}
@fragment fn fs(i: VOut) -> @location(0) vec4f {
	let edge = 1.0 - smoothstep(0.3, 1.0, abs(i.uv.x));
	let taper = 0.3 + 0.7 * abs(i.uv.y * 2.0 - 1.0);
	let a = edge * taper;
	return vec4f(i.col.rgb * a, i.col.a * a);
}
`;

function putSprite(
    data: Float32Array,
    offset: number,
    x: number,
    y: number,
    half: number,
    r: number,
    g: number,
    b: number,
    a: number,
): number {
    const pr = r * a;
    const pg = g * a;
    const pb = b * a;
    let i = offset;
    for (let v = 0; v < VERTS_PER_QUAD; v++) {
        const ux = QUAD[v * 2];
        const uy = QUAD[v * 2 + 1];
        data[i++] = x + ux * half;
        data[i++] = y + uy * half;
        data[i++] = ux;
        data[i++] = uy;
        data[i++] = pr;
        data[i++] = pg;
        data[i++] = pb;
        data[i++] = a;
    }
    return i;
}

function putTrailVert(
    data: Float32Array,
    offset: number,
    x: number,
    y: number,
    r: number,
    g: number,
    b: number,
    a: number,
): number {
    let i = offset;
    data[i++] = x;
    data[i++] = y;
    data[i++] = r * a;
    data[i++] = g * a;
    data[i++] = b * a;
    data[i++] = a;
    return i;
}

export interface RendererCapacities {
    nodes: number;
    particles: number;
    pulses: number;
}

export class WebGpuRenderer implements FieldRenderer {
    private device: GPUDevice;
    private context: GPUCanvasContext;
    private spritePipeline: GPURenderPipeline;
    private shadowPipeline: GPURenderPipeline;
    private trailPipeline: GPURenderPipeline;
    private linkPipeline: GPURenderPipeline;
    private bindGroup: GPUBindGroup;
    private uniformBuf: GPUBuffer;
    private uniformData = new Float32Array([1, 1, 1, 0]);
    private spriteBuf: GPUBuffer;
    private shadowBuf: GPUBuffer;
    private trailBuf: GPUBuffer;
    private linkBuf: GPUBuffer;
    private spriteData: Float32Array;
    private shadowData: Float32Array;
    private trailData: Float32Array;
    private linkData: Float32Array;
    private destroyed = false;
    private lostFlag = false;

    get lost(): boolean {
        return this.lostFlag;
    }

    static async create(
        canvas: HTMLCanvasElement,
        capacities: RendererCapacities,
        onLost: () => void,
    ): Promise<WebGpuRenderer | null> {
        if (typeof navigator === "undefined" || !navigator.gpu) return null;

        let device: GPUDevice | null = null;
        try {
            const adapter = await navigator.gpu.requestAdapter({ powerPreference: "low-power" });
            if (!adapter) return null;
            device = await adapter.requestDevice();
            const context = canvas.getContext("webgpu");
            if (!context) {
                device.destroy();
                return null;
            }
            const format = navigator.gpu.getPreferredCanvasFormat();
            context.configure({ device, format, alphaMode: "premultiplied" });

            const renderer = new WebGpuRenderer(device, context, format, capacities);
            device.lost.then(() => {
                if (renderer.destroyed) return;
                renderer.lostFlag = true;
                onLost();
            });
            return renderer;
        } catch {
            device?.destroy();
            return null;
        }
    }

    constructor(
        device: GPUDevice,
        context: GPUCanvasContext,
        format: GPUTextureFormat,
        capacities: RendererCapacities,
    ) {
        this.device = device;
        this.context = context;

        const bindGroupLayout = device.createBindGroupLayout({
            entries: [
                {
                    binding: 0,
                    visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
                    buffer: { type: "uniform" as const },
                },
            ],
        });
        const layout = device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] });

        const blend: GPUBlendState = {
            color: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
            alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
        };
        const target: GPUColorTargetState = { format, blend };

        const spriteModule = device.createShaderModule({ code: SPRITE_WGSL });
        const shadowModule = device.createShaderModule({ code: SHADOW_WGSL });
        const trailModule = device.createShaderModule({ code: TRAIL_WGSL });
        const linkModule = device.createShaderModule({ code: LINK_WGSL });

        this.spritePipeline = device.createRenderPipeline({
            layout,
            vertex: {
                module: spriteModule,
                entryPoint: "vs",
                buffers: SPRITE_VERTEX_BUFFERS,
            },
            fragment: { module: spriteModule, entryPoint: "fs", targets: [target] },
            primitive: { topology: "triangle-list" },
        });

        this.shadowPipeline = device.createRenderPipeline({
            layout,
            vertex: {
                module: shadowModule,
                entryPoint: "vs",
                buffers: SPRITE_VERTEX_BUFFERS,
            },
            fragment: { module: shadowModule, entryPoint: "fs", targets: [target] },
            primitive: { topology: "triangle-list" },
        });

        this.trailPipeline = device.createRenderPipeline({
            layout,
            vertex: {
                module: trailModule,
                entryPoint: "vs",
                buffers: TRAIL_VERTEX_BUFFERS,
            },
            fragment: { module: trailModule, entryPoint: "fs", targets: [target] },
            primitive: { topology: "triangle-list" },
        });

        this.linkPipeline = device.createRenderPipeline({
            layout,
            vertex: {
                module: linkModule,
                entryPoint: "vs",
                buffers: LINK_VERTEX_BUFFERS,
            },
            fragment: { module: linkModule, entryPoint: "fs", targets: [target] },
            primitive: { topology: "triangle-list" },
        });

        this.uniformBuf = device.createBuffer({
            size: 16,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });        this.bindGroup = device.createBindGroup({
            layout: bindGroupLayout,
            entries: [{ binding: 0, resource: { buffer: this.uniformBuf } }],
        });

        const spriteQuads = capacities.nodes + capacities.particles + capacities.pulses;
        const trailQuads = capacities.nodes * (FIELD.trailSamples - 1);
        const linkQuads = FIELD.maxLinks;

        this.spriteData = new Float32Array(spriteQuads * VERTS_PER_QUAD * FLOATS_PER_SPRITE);
        this.shadowData = new Float32Array(capacities.nodes * VERTS_PER_QUAD * FLOATS_PER_SPRITE);
        this.trailData = new Float32Array(trailQuads * VERTS_PER_QUAD * FLOATS_PER_TRAIL_VERT);
        this.linkData = new Float32Array(linkQuads * VERTS_PER_QUAD * FLOATS_PER_LINK_VERT);

        this.spriteBuf = device.createBuffer({
            size: this.spriteData.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        this.shadowBuf = device.createBuffer({
            size: this.shadowData.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        this.trailBuf = device.createBuffer({
            size: this.trailData.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        this.linkBuf = device.createBuffer({
            size: this.linkData.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
    }

    setPalette(_palette: Palette): void {
        // colors are read per frame from the palette in the frame payload
    }

    resize(width: number, height: number, dpr: number): void {
        this.uniformData[0] = width * dpr;
        this.uniformData[1] = height * dpr;
        this.uniformData[2] = dpr;
        this.device.queue.writeBuffer(this.uniformBuf, 0, this.uniformData);
    }

    render({ state, palette }: Frame): void {
        if (this.destroyed || this.lostFlag) return;
        const { nodes, particles, pulses, links } = state;
        const spriteData = this.spriteData;
        const linkData = this.linkData;

        let spriteOffset = 0;
        let spriteCount = 0;

        let shadowOffset = 0;
        let shadowCount = 0;
        const shadowData = this.shadowData;
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            if (node.fade <= 0.02) continue;
            shadowOffset = putSprite(
                shadowData,
                shadowOffset,
                node.x + FIELD.shadowOffset,
                node.y + FIELD.shadowOffset,
                node.r * node.scale * FIELD.shadowScale,
                palette.shadow.r,
                palette.shadow.g,
                palette.shadow.b,
                FIELD.shadowAlpha * node.fade,
            );
            shadowCount++;
        }

        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            const scale = node.scale;
            if (scale <= 0.01) continue;
            const alpha = node.alpha * (0.75 + 0.25 * node.hover);
            const heat = node.heat;
            spriteOffset = putSprite(
                spriteData,
                spriteOffset,
                node.x,
                node.y,
                node.r * scale * FIELD.spriteScale,
                palette.ink.r + (palette.heat.r - palette.ink.r) * heat,
                palette.ink.g + (palette.heat.g - palette.ink.g) * heat,
                palette.ink.b + (palette.heat.b - palette.ink.b) * heat,
                alpha,
            );
            spriteCount++;
        }

        for (let i = 0; i < pulses.count; i++) {
            const heat = pulses.heat[i];
            spriteOffset = putSprite(
                spriteData,
                spriteOffset,
                pulses.x[i],
                pulses.y[i],
                pulses.size[i] * FIELD.spriteScale,
                palette.ink.r + (palette.heat.r - palette.ink.r) * heat,
                palette.ink.g + (palette.heat.g - palette.ink.g) * heat,
                palette.ink.b + (palette.heat.b - palette.ink.b) * heat,
                Math.min(1, pulses.alpha[i]),
            );
            spriteCount++;
        }

        for (let i = 0; i < particles.count; i++) {
            const life = particles.life[i] / particles.maxLife[i];
            const color = particles.heat[i] === HEAT_STRESS ? palette.heat : palette.ink;
            spriteOffset = putSprite(
                spriteData,
                spriteOffset,
                particles.x[i],
                particles.y[i],
                particles.size[i] * (0.45 + 0.55 * life) * FIELD.spriteScale,
                color.r,
                color.g,
                color.b,
                Math.pow(life, 1.3) * 0.9,
            );
            spriteCount++;
        }

        let trailOffset = 0;
        let trailCount = 0;
        for (let i = 0; i < nodes.length; i++) {
            const before = trailOffset;
            trailOffset = this.writeTrail(nodes[i], palette, trailOffset);
            trailCount += (trailOffset - before) / (VERTS_PER_QUAD * FLOATS_PER_TRAIL_VERT);
        }

        let linkOffset = 0;
        let linkCount = 0;
        for (let i = 0; i < links.count; i++) {
            const a = nodes[links.a[i]];
            const b = nodes[links.b[i]];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const length = Math.sqrt(dx * dx + dy * dy) || 1;
            const halfWidth = links.width[i] * 0.5;
            const nx = (-dy / length) * halfWidth;
            const ny = (dx / length) * halfWidth;
            const alpha = Math.min(1, links.alpha[i]);
            const heat = links.heat[i];
            const cr = palette.ink.r + (palette.heat.r - palette.ink.r) * heat;
            const cg = palette.ink.g + (palette.heat.g - palette.ink.g) * heat;
            const cb = palette.ink.b + (palette.heat.b - palette.ink.b) * heat;
            const pr = cr * alpha;
            const pg = cg * alpha;
            const pb = cb * alpha;

            linkOffset = putLinkVert(linkData, linkOffset, a.x + nx, a.y + ny, -1, 0, pr, pg, pb, alpha);
            linkOffset = putLinkVert(linkData, linkOffset, a.x - nx, a.y - ny, 1, 0, pr, pg, pb, alpha);
            linkOffset = putLinkVert(linkData, linkOffset, b.x + nx, b.y + ny, -1, 1, pr, pg, pb, alpha);
            linkOffset = putLinkVert(linkData, linkOffset, a.x - nx, a.y - ny, 1, 0, pr, pg, pb, alpha);
            linkOffset = putLinkVert(linkData, linkOffset, b.x - nx, b.y - ny, 1, 1, pr, pg, pb, alpha);
            linkOffset = putLinkVert(linkData, linkOffset, b.x + nx, b.y + ny, -1, 1, pr, pg, pb, alpha);
            linkCount++;
        }

        const queue = this.device.queue;
        if (spriteOffset > 0) queue.writeBuffer(this.spriteBuf, 0, spriteData, 0, spriteOffset);
        if (shadowOffset > 0) queue.writeBuffer(this.shadowBuf, 0, shadowData, 0, shadowOffset);
        if (trailOffset > 0) queue.writeBuffer(this.trailBuf, 0, this.trailData, 0, trailOffset);
        if (linkOffset > 0) queue.writeBuffer(this.linkBuf, 0, linkData, 0, linkOffset);

        const encoder = this.device.createCommandEncoder();
        const colorAttachment: GPURenderPassColorAttachment = {
            view: this.context.getCurrentTexture().createView(),
            clearValue: { r: 0, g: 0, b: 0, a: 0 },
            loadOp: "clear",
            storeOp: "store",
        };
        const pass = encoder.beginRenderPass({ colorAttachments: [colorAttachment] });

        pass.setBindGroup(0, this.bindGroup);
        if (shadowCount > 0) {
            pass.setPipeline(this.shadowPipeline);
            pass.setVertexBuffer(0, this.shadowBuf);
            pass.draw(shadowCount * VERTS_PER_QUAD);
        }
        if (linkCount > 0) {
            pass.setPipeline(this.linkPipeline);
            pass.setVertexBuffer(0, this.linkBuf);
            pass.draw(linkCount * VERTS_PER_QUAD);
        }
        if (trailCount > 0) {
            pass.setPipeline(this.trailPipeline);
            pass.setVertexBuffer(0, this.trailBuf);
            pass.draw(trailCount * VERTS_PER_QUAD);
        }
        if (spriteCount > 0) {
            pass.setPipeline(this.spritePipeline);
            pass.setVertexBuffer(0, this.spriteBuf);
            pass.draw(spriteCount * VERTS_PER_QUAD);
        }
        pass.end();

        queue.submit([encoder.finish()]);
    }

    private writeTrail(node: FieldNode, palette: Palette, offset: number): number {
        const len = node.trailLen;
        if (len < 2) return offset;
        const data = this.trailData;
        const mix = node.heat * 0.6;
        const cr = palette.ink.r + (palette.heat.r - palette.ink.r) * mix;
        const cg = palette.ink.g + (palette.heat.g - palette.ink.g) * mix;
        const cb = palette.ink.b + (palette.heat.b - palette.ink.b) * mix;
        let i = offset;

        for (let s = 0; s < len - 1; s++) {
            const newer = node.trailIndex(s);
            const older = node.trailIndex(s + 1);
            const x1 = node.trailX[older];
            const y1 = node.trailY[older];
            const x2 = node.trailX[newer];
            const y2 = node.trailY[newer];
            let dx = x2 - x1;
            let dy = y2 - y1;
            const segment = Math.sqrt(dx * dx + dy * dy);
            if (segment < 0.001) continue;
            dx /= segment;
            dy /= segment;
            const nx = -dy;
            const ny = dx;
            const t1 = 1 - (s + 1) / (len - 1);
            const t2 = 1 - s / (len - 1);
            const w1 = Math.max(0.2, node.r * node.scale * (0.12 + 0.88 * t1));
            const w2 = Math.max(0.2, node.r * node.scale * (0.12 + 0.88 * t2));
            const a1 = node.alpha * FIELD.trailAlpha * Math.pow(t1, 1.7);
            const a2 = node.alpha * FIELD.trailAlpha * Math.pow(t2, 1.7);

            i = putTrailVert(data, i, x1 + nx * w1, y1 + ny * w1, cr, cg, cb, a1);
            i = putTrailVert(data, i, x1 - nx * w1, y1 - ny * w1, cr, cg, cb, a1);
            i = putTrailVert(data, i, x2 + nx * w2, y2 + ny * w2, cr, cg, cb, a2);
            i = putTrailVert(data, i, x1 - nx * w1, y1 - ny * w1, cr, cg, cb, a1);
            i = putTrailVert(data, i, x2 - nx * w2, y2 - ny * w2, cr, cg, cb, a2);
            i = putTrailVert(data, i, x2 + nx * w2, y2 + ny * w2, cr, cg, cb, a2);
        }

        return i;
    }

    destroy(): void {
        if (this.destroyed) return;
        this.destroyed = true;
        this.spriteBuf.destroy();
        this.shadowBuf.destroy();
        this.trailBuf.destroy();
        this.linkBuf.destroy();
        this.uniformBuf.destroy();
        this.device.destroy();
    }
}

function putLinkVert(
    data: Float32Array,
    offset: number,
    x: number,
    y: number,
    ux: number,
    uy: number,
    r: number,
    g: number,
    b: number,
    a: number,
): number {
    let i = offset;
    data[i++] = x;
    data[i++] = y;
    data[i++] = ux;
    data[i++] = uy;
    data[i++] = r;
    data[i++] = g;
    data[i++] = b;
    data[i++] = a;
    return i;
}
