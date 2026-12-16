"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";

import { HeroField } from "./background/HeroField";
import SocialLinks from "@/components/SocialLinks";
import { Button } from "@/components/ui/button";
import { EASE } from "@/lib/motion";

interface HeroTranslation {
    title: string;
    subtitle: string;
    birth: string;
    country: string;
    cta: string;
    yo: string;
}

const calculateAge = (birthDate: string) => {
    const [day, month, year] = birthDate.split("/").map(Number);
    const birth = new Date(year, month - 1, day);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
};

const Hero = ({ t }: { t: HeroTranslation }) => {
    const [mounted, setMounted] = useState(false);
    const { resolvedTheme } = useTheme();
    const effectiveTheme = resolvedTheme === "dark" ? "dark" : "light";

    useEffect(() => {
        setMounted(true);
    }, []);

    return (
        <section className="bg-background pt-6 md:pt-8">
            {/* Crystal well flush with the wall: the opening runs edge to edge */}
            <div className="hero-crystal">
                {/* Glass at the back of the well, filled by the points field */}
                <div className="hero-crystal-glass">
                    <HeroField theme={mounted ? effectiveTheme : "light"} />
                </div>

                {/* Far walls in perspective, the glass edge, the lip shadow, the sheen */}
                <div aria-hidden className="hero-crystal-walls">
                    <span className="well-top" />
                    <span className="well-left" />
                    <span className="well-edge-top" />
                    <span className="well-edge-left" />
                    <span className="well-shade-top" />
                    <span className="well-shade-left" />
                </div>
                <div aria-hidden className="hero-crystal-sheen" />

                <div className="relative z-10 pb-12 pr-10 pl-[calc(var(--well-left)+2.5rem)] pt-[calc(var(--well-top)+var(--well-drop)+2.5rem)] md:pb-16 md:pr-16 md:pl-[calc(var(--well-left)+3.5rem)] md:pt-[calc(var(--well-top)+var(--well-drop)+3.5rem)]">
                    <div className="flex flex-col items-center text-center md:flex-row md:justify-center md:items-center md:gap-10 md:text-left">
                        {/* Profile picture — appears first */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.55, delay: 0, ease: EASE.outExpo }}
                            className="relative mb-6 md:mb-0 shrink-0"
                        >
                            <Image
                                src="/profile.webp"
                                alt="Keiner José Alvarado"
                                width={112}
                                height={112}
                                priority
                                className="size-[112px] rounded-full object-cover relief-raised"
                            />
                        </motion.div>

                        {/* Text block */}
                        <div className="flex flex-col items-center md:items-start max-w-2xl">
                            {/* Name — slightly after pic */}
                            <motion.h1
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6, delay: 0.18, ease: EASE.outExpo }}
                                className="font-heading font-bold text-balance text-4xl sm:text-5xl md:text-6xl tracking-tight"
                            >
                                {t.title}
                            </motion.h1>

                            {/* Subtitle row — noticeably after name */}
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.55, delay: 0.35, ease: EASE.outExpo }}
                                className="mt-4 flex flex-wrap items-center justify-center md:justify-start gap-3 text-base md:text-xl text-muted-foreground"
                            >
                                <span className="transition-all duration-300 hover:text-foreground">
                                    {t.subtitle}
                                </span>
                                <span className="text-muted-foreground/50">•</span>
                                <span className="transition-all duration-300 hover:text-foreground">
                                    {t.country}
                                </span>
                                <span className="text-muted-foreground/50">•</span>
                                <span className="transition-all duration-300 hover:text-foreground">
                                    {calculateAge(t.birth)} {t.yo}
                                </span>
                            </motion.div>

                            {/* CTA + socials — last to arrive */}
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.55, delay: 0.5, ease: EASE.outExpo }}
                                className="mt-8 flex flex-row flex-wrap items-center justify-center md:justify-start gap-3 sm:gap-5"
                            >
                                <Button
                                    asChild
                                    size="default"
                                    className="group h-11 rounded-full bg-background px-6 text-sm font-medium text-foreground relief-raised transition-all duration-200 hover:-translate-y-px active:translate-y-0 active:relief-inset"
                                >
                                    <a href="#contact" className="inline-flex items-center gap-2">
                                        {t.cta}
                                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                                    </a>
                                </Button>
                                <SocialLinks />
                            </motion.div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
