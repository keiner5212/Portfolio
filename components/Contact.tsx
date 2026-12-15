"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { Orb } from "@/components/ui/orb";
import SocialLinks from "@/components/SocialLinks";
import { Phrases } from "@/components/Phrases";
import { DUR, EASE, fadeLeft, fadeRight, sectionReveal } from "@/lib/motion";
import { links } from "@/lib/links";
import type { Lang } from "@/lib/i18n";

interface ContactTranslation {
    title: string;
    emailTitle: string;
    emailBody: string;
    emailCta: string;
    socialTitle: string;
    loading: string;
}

const Contact = ({
    t,
    lang,
}: {
    t: ContactTranslation;
    lang: Lang;
}) => {
    const contactRef = useRef<HTMLDivElement>(null);
    const phrasesRef = useRef<HTMLDivElement>(null);
    const isContactInView = useInView(contactRef, { once: true, margin: "-50px" });
    const isPhrasesInView = useInView(phrasesRef, { once: true, margin: "-50px" });
    const reduced = useReducedMotion();

    return (
        <section
            id="contact"
            className="relative bg-background py-10 md:py-14 lg:py-16 overflow-hidden"
        >
            <Orb
                tone="primary"
                className="w-[400px] h-[400px] -top-32 -left-32 animate-float-slow"
            />
            <Orb
                tone="cyan"
                className="w-[350px] h-[350px] -bottom-32 -right-20 animate-float-slower"
            />

            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-30 bg-dot-grid [mask-image:radial-gradient(60%_60%_at_50%_0%,black,transparent_70%)]"
            />

            <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-80px" }}
                variants={sectionReveal}
                className="relative z-10 mx-auto max-w-7xl px-6"
            >
                <SectionHeading title={t.title} />

                <div className="grid gap-8 lg:grid-cols-2 lg:gap-10 items-start">
                    <motion.div
                        ref={contactRef}
                        initial="hidden"
                        animate={isContactInView ? "visible" : "hidden"}
                        variants={fadeLeft}
                        transition={{
                            duration: reduced ? 0 : DUR.slow,
                            ease: EASE.outExpo,
                        }}
                        className="relative rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl p-6 md:p-8 space-y-6 hover:border-primary/40 transition-colors duration-300"
                    >
                        <span
                            aria-hidden
                            className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-primary/60 to-transparent"
                        />
                        <div className="space-y-2">
                            <h3 className="text-lg md:text-xl font-heading font-semibold">
                                {t.emailTitle}
                            </h3>
                            <p className="text-sm text-muted-foreground text-pretty">
                                {t.emailBody}
                            </p>
                        </div>

                        <Button
                            asChild
                            size="lg"
                            className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-medium shadow-glow-primary hover:shadow-[0_0_0_1px_hsl(var(--primary)/0.4),0_15px_50px_-10px_hsl(var(--primary)/0.6)] transition-all duration-300 active:scale-[0.98]"
                        >
                            <a href={`mailto:${links.email}`}>
                                <Mail className="mr-2 size-4" />
                                {t.emailCta}
                            </a>
                        </Button>

                        <div className="space-y-3 border-t border-border/50 pt-5">
                            <p className="text-xs uppercase tracking-wider text-muted-foreground">
                                {t.socialTitle}
                            </p>
                            <SocialLinks />
                        </div>
                    </motion.div>

                    <motion.div
                        ref={phrasesRef}
                        initial="hidden"
                        animate={isPhrasesInView ? "visible" : "hidden"}
                        variants={fadeRight}
                        transition={{
                            duration: reduced ? 0 : DUR.slow,
                            ease: EASE.outExpo,
                            delay: reduced ? 0 : 0.15,
                        }}
                    >
                        <Phrases lang={lang} loading={t.loading} />
                    </motion.div>
                </div>
            </motion.div>
        </section>
    );
};

export default Contact;
