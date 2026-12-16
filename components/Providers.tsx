"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DEFAULT_THEME } from "@/lib/constants";
import { SkipLink } from "@/components/ui/skip-link";
import { NoiseOverlay } from "@/components/ui/noise-overlay";
import { ServiceWorker } from "@/components/ServiceWorker";

export function Providers({ children }: { children: React.ReactNode }) {
	useEffect(() => {
		const blockDrag = (event: DragEvent) => event.preventDefault();
		document.addEventListener("dragstart", blockDrag);
		return () => document.removeEventListener("dragstart", blockDrag);
	}, []);

	return (
		<ThemeProvider
			attribute="class"
			defaultTheme={DEFAULT_THEME}
			enableSystem
			disableTransitionOnChange
		>
			<MotionConfig reducedMotion="user">
				<SkipLink />
				<NoiseOverlay />
				<ServiceWorker />
				<TooltipProvider delayDuration={150}>{children}</TooltipProvider>
				<Toaster />
			</MotionConfig>
		</ThemeProvider>
	);
}
