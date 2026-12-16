import { FIELD } from "./constants";
import { HEAT_STRESS } from "./model";
import type { FieldRenderer, Frame } from "./model";
import { readPalette } from "./palette";
import { Canvas2DRenderer } from "./renderer2d";
import { WebGpuRenderer } from "./rendererWebGpu";
import { createField, stepField } from "./simulation";
import type { PointerState } from "./simulation";

export interface HeroField {
    setTheme(theme: "dark" | "light"): void;
    destroy(): void;
}

const INTERACTIVE_SELECTOR = "a, button, input, textarea, select, [role='button']";

function createCanvas(): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.className = "hero-field";
    canvas.setAttribute("aria-hidden", "true");
    return canvas;
}

export function createHeroField(host: HTMLElement): HeroField {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let destroyed = false;
    let started = false;
    let ready = false;
    let reducedMotion = motionQuery.matches;
    let renderer: FieldRenderer | null = null;
    let gpuMounted = false;
    let canvas = createCanvas();
    let rect = canvas.getBoundingClientRect();
    let cssWidth = 1;
    let cssHeight = 1;
    let dpr = 1;
    let rafId = 0;
    let scrollRaf = 0;
    let lastTime = 0;
    let lastMove = 0;
    let inView = true;
    let visible = document.visibilityState === "visible";
    let currentTheme: string | null = null;

    host.appendChild(canvas);

    const initialBounds = host.getBoundingClientRect();
    const state = createField(
        Math.max(1, initialBounds.width),
        Math.max(1, initialBounds.height),
        window.innerWidth < 720,
    );
    const pointer: PointerState = { x: 0, y: 0, vx: 0, vy: 0, active: false };
    const frame: Frame = { state, palette: readPalette() };

    function measure(): void {
        const bounds = host.getBoundingClientRect();
        cssWidth = Math.max(1, bounds.width);
        cssHeight = Math.max(1, bounds.height);
        dpr = Math.min(window.devicePixelRatio || 1, FIELD.maxDpr);
        canvas.width = Math.max(1, Math.round(cssWidth * dpr));
        canvas.height = Math.max(1, Math.round(cssHeight * dpr));
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;
        state.width = cssWidth;
        state.height = cssHeight;
    }

    function resize(): void {
        const previousWidth = state.width;
        const previousHeight = state.height;
        measure();
        const scaleX = state.width / previousWidth;
        const scaleY = state.height / previousHeight;
        if (scaleX !== 1 || scaleY !== 1) {
            for (let i = 0; i < state.nodes.length; i++) {
                const node = state.nodes[i];
                node.x *= scaleX;
                node.y *= scaleY;
                for (let s = 0; s < node.trailLen; s++) {
                    const index = node.trailIndex(s);
                    node.trailX[index] *= scaleX;
                    node.trailY[index] *= scaleY;
                }
            }
        }
        rect = canvas.getBoundingClientRect();
        if (renderer) renderer.resize(cssWidth, cssHeight, dpr);
    }

    function renderFrame(): void {
        if (!renderer) return;
        renderer.render(frame);
        if (!ready) {
            ready = true;
            canvas.dataset.ready = "true";
        }
    }

    function renderStaticFrame(): void {
        stepField(state, 0, pointer);
        renderFrame();
    }

    function mountCanvas2d(): void {
        const next = createCanvas();
        canvas.replaceWith(next);
        canvas = next;
        measure();
        rect = canvas.getBoundingClientRect();
        const nextRenderer = Canvas2DRenderer.create(canvas);
        if (!nextRenderer) {
            canvas.remove();
            return;
        }
        if (renderer) renderer.destroy();
        renderer = nextRenderer;
        renderer.setPalette(frame.palette);
        renderer.resize(cssWidth, cssHeight, dpr);
        if (ready) canvas.dataset.ready = "true";
    }

    function tick(now: number): void {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        if (!inView || !visible) {
            lastTime = now;
            return;
        }
        const dt = lastTime ? Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000)) : 0.016;
        lastTime = now;
        stepField(state, dt, pointer);
        const pointerDecay = Math.exp(-dt * 10);
        pointer.vx *= pointerDecay;
        pointer.vy *= pointerDecay;
        renderFrame();
    }

    async function start(): Promise<void> {
        if (started || destroyed) return;
        started = true;
        resize();

        const capacities = {
            nodes: state.nodes.length,
            particles: state.particles.capacity,
            pulses: FIELD.maxPulses,
        };

        const gpu = await WebGpuRenderer.create(canvas, capacities, () => {
            if (destroyed || !gpuMounted) return;
            gpuMounted = false;
            mountCanvas2d();
        });

        if (destroyed) {
            if (gpu) gpu.destroy();
            return;
        }

        if (gpu && !gpu.lost) {
            renderer = gpu;
            gpuMounted = true;
        } else {
            if (gpu) gpu.destroy();
            mountCanvas2d();
        }

        if (renderer) {
            renderer.setPalette(frame.palette);
            renderer.resize(cssWidth, cssHeight, dpr);
        }

        if (reducedMotion) {
            renderStaticFrame();
            return;
        }

        lastTime = 0;
        rafId = requestAnimationFrame(tick);
    }

    function onPointerMove(event: PointerEvent): void {
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const now = performance.now();
        if (lastMove > 0) {
            const dt = Math.min(0.05, Math.max(0.001, (now - lastMove) / 1000));
            pointer.vx = (x - pointer.x) / dt;
            pointer.vy = (y - pointer.y) / dt;
        }
        lastMove = now;
        pointer.x = x;
        pointer.y = y;
        pointer.active = x >= 0 && x <= cssWidth && y >= 0 && y <= cssHeight;
    }

    function onPointerLeave(): void {
        pointer.active = false;
        pointer.vx = 0;
        pointer.vy = 0;
    }

    function onPointerDown(event: PointerEvent): void {
        if (event.button !== 0) return;
        const target = event.target as Element | null;
        if (target && target.closest(INTERACTIVE_SELECTOR)) return;
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        if (x < 0 || x > cssWidth || y < 0 || y > cssHeight) return;
        state.shockwaves.push(x, y);
        const burst = state.mobile ? 10 : 18;
        for (let i = 0; i < burst; i++) {
            const angle = (i / burst) * Math.PI * 2;
            const speed = 55 + Math.random() * 70;
            state.particles.spawn(
                x,
                y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                0.6 + Math.random() * 0.5,
                0.6 + Math.random() * 0.8,
                HEAT_STRESS,
            );
        }
    }

    function onScroll(): void {
        if (scrollRaf) return;
        scrollRaf = requestAnimationFrame(() => {
            scrollRaf = 0;
            rect = canvas.getBoundingClientRect();
        });
    }

    function onVisibility(): void {
        visible = document.visibilityState === "visible";
        lastTime = 0;
    }

    function onMotionChange(): void {
        reducedMotion = motionQuery.matches;
        if (reducedMotion) {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = 0;
            if (renderer) renderStaticFrame();
            return;
        }
        if (!rafId && started && !destroyed) {
            lastTime = 0;
            rafId = requestAnimationFrame(tick);
        }
    }

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(host);

    const intersectionObserver = new IntersectionObserver(
        (entries) => {
            for (let i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
        },
        { threshold: 0 },
    );
    intersectionObserver.observe(host);

    // next-themes applies the theme class in its own effect, which runs after
    // this component's, so the palette is read again when the class changes
    const classObserver = new MutationObserver(() => {
        frame.palette = readPalette();
        if (renderer) renderer.setPalette(frame.palette);
    });
    classObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
    });

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    document.addEventListener("visibilitychange", onVisibility);
    document.documentElement.addEventListener("mouseleave", onPointerLeave);
    motionQuery.addEventListener("change", onMotionChange);

    void start();

    return {
        setTheme(theme) {
            if (theme === currentTheme) return;
            currentTheme = theme;
            frame.palette = readPalette();
            if (renderer) renderer.setPalette(frame.palette);
        },

        destroy() {
            if (destroyed) return;
            destroyed = true;
            if (rafId) cancelAnimationFrame(rafId);
            if (scrollRaf) cancelAnimationFrame(scrollRaf);
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            classObserver.disconnect();
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerdown", onPointerDown);
            window.removeEventListener("scroll", onScroll, true);
            document.removeEventListener("visibilitychange", onVisibility);
            document.documentElement.removeEventListener("mouseleave", onPointerLeave);
            motionQuery.removeEventListener("change", onMotionChange);
            if (renderer) renderer.destroy();
            renderer = null;
            canvas.remove();
        },
    };
}
