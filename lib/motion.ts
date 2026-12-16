import type { Variants } from "framer-motion";

export const EASE = {
    out: [0, 0, 0.2, 1] as [number, number, number, number],
    in: [0.4, 0, 1, 1] as [number, number, number, number],
    inOut: [0.4, 0, 0.2, 1] as [number, number, number, number],
    outExpo: [0.16, 1, 0.3, 1] as [number, number, number, number],
    outQuart: [0.25, 1, 0.5, 1] as [number, number, number, number],
};

export const DUR = {
    fast: 0.18,
    base: 0.4,
    slow: 0.7,
} as const;

export const fadeUp: Variants = {
    hidden: { opacity: 0, y: 28 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: DUR.slow, ease: EASE.outExpo },
    },
};

export const fadeLeft: Variants = {
    hidden: { opacity: 0, x: -40 },
    visible: {
        opacity: 1,
        x: 0,
        transition: { duration: DUR.slow, ease: EASE.outExpo },
    },
};

export const fadeRight: Variants = {
    hidden: { opacity: 0, x: 40 },
    visible: {
        opacity: 1,
        x: 0,
        transition: { duration: DUR.slow, ease: EASE.outExpo },
    },
};

export const staggerContainer = (delay = 0.1): Variants => ({
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: delay, delayChildren: 0.05 },
    },
});

export const sectionReveal: Variants = {
    hidden: { opacity: 0, y: 40 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.7, ease: EASE.outExpo },
    },
};

export const inViewTrigger = { once: true, margin: "-80px 0px" } as const;
