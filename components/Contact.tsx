"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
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
                        className="relative rounded-2xl relief-inset p-6 md:p-8 space-y-6"
                    >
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
                            className="w-full h-11"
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
