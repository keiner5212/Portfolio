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

function hslToRgb(h: number, s: number, l: number): RGB {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const hp = ((((h % 360) + 360) % 360) / 60);
    const x = c * (1 - Math.abs((hp % 2) - 1));
    let r = 0;
    let g = 0;
    let b = 0;
    if (hp < 1) {
        r = c;
        g = x;
    } else if (hp < 2) {
        r = x;
        g = c;
    } else if (hp < 3) {
        g = c;
        b = x;
    } else if (hp < 4) {
        g = x;
        b = c;
    } else if (hp < 5) {
        r = x;
        b = c;
    } else {
        r = c;
        b = x;
    }
    const m = l - c / 2;
    return { r: r + m, g: g + m, b: b + m };
}

function readHsl(name: string): RGB | null {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (!raw) return null;
    const parts = raw.split(/\s+/);
    if (parts.length < 3) return null;
    const h = parseFloat(parts[0]);
    const s = parseFloat(parts[1]) / 100;
    const l = parseFloat(parts[2]) / 100;
    if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return null;
    return hslToRgb(h, s, l);
}

export function readPalette(): Palette {
    const ink = readHsl("--field-ink") ?? readHsl("--foreground");
    if (!ink) return FALLBACK;
    return {
        ink,
        heat: readHsl("--field-heat") ?? FALLBACK.heat,
        shadow: readHsl("--relief-dark") ?? FALLBACK.shadow,
    };
}

export function rgbString({ r, g, b }: RGB): string {
    return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
}
