"use client";

import { useEffect, useState } from "react";
import { QuoteCard } from "@/components/ui/quote-component";
import type { Lang } from "@/lib/i18n";

export interface Phrase {
    author: string;
    en: string;
    es: string;
}

export function Phrases({ lang, loading }: { lang: Lang; loading: string }) {
    const [phrase, setPhrase] = useState<Phrase | null>(null);

    // The phrase book is loaded after the first paint so it stays out of the
    // bundle the page ships on the first request.
    useEffect(() => {
        let active = true;
        import("@/data/phrases.json").then((module) => {
            if (!active) return;
            const list = (module.default ?? module) as Phrase[];
            setPhrase(list[Math.floor(Math.random() * list.length)]);
        });
        return () => {
            active = false;
        };
    }, []);

    if (!phrase) {
        return (
            <div className="rounded-2xl relief-raised p-7 md:p-9 min-h-[280px] flex items-center justify-center text-sm text-muted-foreground">
                {loading}
            </div>
        );
    }

    return (
        <div className="pt-4">
            <QuoteCard text={phrase[lang]} author={phrase.author} />
        </div>
    );
}
