"use client";

import { useEffect, useRef } from "react";
import type { HeroField as HeroFieldHandle } from "./engine/createHeroField";

type Theme = "dark" | "light";

export function HeroField({ theme }: { theme: Theme }) {
    const hostRef = useRef<HTMLDivElement>(null);
    const fieldRef = useRef<HeroFieldHandle | null>(null);
    const themeRef = useRef<Theme>(theme);

    useEffect(() => {
        themeRef.current = theme;
    }, [theme]);

    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;

        let cancelled = false;
        let idleId = 0;
        const supportsIdle = typeof window.requestIdleCallback === "function";

        const start = () => {
            void import("./engine/createHeroField").then(({ createHeroField }) => {
                if (cancelled) return;
                const field = createHeroField(host);
                fieldRef.current = field;
                field.setTheme(themeRef.current);
            });
        };

        if (supportsIdle) idleId = window.requestIdleCallback(start, { timeout: 1500 });
        else idleId = window.setTimeout(start, 200);

        return () => {
            cancelled = true;
            if (supportsIdle) window.cancelIdleCallback(idleId);
            else window.clearTimeout(idleId);
            if (fieldRef.current) {
                fieldRef.current.destroy();
                fieldRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        fieldRef.current?.setTheme(theme);
    }, [theme]);

    return <div ref={hostRef} aria-hidden className="absolute inset-0" />;
}

export default HeroField;
