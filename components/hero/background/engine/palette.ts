export interface RGB {
    r: number;
    g: number;
    b: number;
}

// The field has no brand hue: its ink is each theme's foreground, so the threads
// read as dark ink on the aged paper and as light ink on the night surface.
// Heat is the only accent, mixed in by hover, click shockwaves and thread snaps.
// Shadow is the neumorphic dark shadow, cast by each node onto the crystal floor.
export interface Palette {
    ink: RGB;
    heat: RGB;
    shadow: RGB;
}

const FALLBACK: Palette = {
    ink: { r: 0.2, g: 0.18, b: 0.16 },
    heat: { r: 0.85, g: 0.25, b: 0.17 },
    shadow: { r: 0.45, g: 0.42, b: 0.38 },
};

const RGB_COLOR = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i;
const SRGB_COLOR = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i;

// A custom property comes back as written (hsl components, color-mix...), never
// as a colour, so the value goes through a probe element and is read computed
function resolveColor(css: string): RGB | null {
    const probe = document.createElement("span");
    probe.style.color = css;
    document.documentElement.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    const srgb = RGB_COLOR.exec(computed);
    const match = srgb ?? SRGB_COLOR.exec(computed);
    if (!match) return null;
    const scale = srgb ? 255 : 1;
    return {
        r: Number(match[1]) / scale,
        g: Number(match[2]) / scale,
        b: Number(match[3]) / scale,
    };
}

export function readPalette(): Palette {
    const ink = resolveColor("hsl(var(--field-ink))") ?? resolveColor("hsl(var(--foreground))");
    if (!ink) return FALLBACK;
    return {
        ink,
        heat: resolveColor("hsl(var(--field-heat))") ?? FALLBACK.heat,
        shadow: resolveColor("var(--relief-dark)") ?? FALLBACK.shadow,
    };
}

export function rgbString({ r, g, b }: RGB): string {
    return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
}
