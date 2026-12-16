"use client";

import { useEffect } from "react";

// Production only: a worker in development would pin image responses between
// edits. Registration waits for an idle slot so it never competes with the
// first paint.
export function ServiceWorker() {
    useEffect(() => {
        if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
        const register = () => navigator.serviceWorker.register("/sw.js").catch(() => undefined);
        if (typeof window.requestIdleCallback === "function") {
            const id = window.requestIdleCallback(register);
            return () => window.cancelIdleCallback(id);
        }
        const id = window.setTimeout(register, 2000);
        return () => window.clearTimeout(id);
    }, []);

    return null;
}
