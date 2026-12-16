"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Code, Database, Globe } from "lucide-react";
import { technologies } from "@/lib/technologies";
import { TechBadge } from "@/components/TechBadge";
import { SectionHeading } from "@/components/ui/section-heading";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DUR, EASE, fadeUp, inViewTrigger, sectionReveal, staggerContainer } from "@/lib/motion";

interface AboutTranslation {
	title: string;
	content: string;
}

const CATEGORIES = [
	{ key: "frontend" as const, label: "Frontend", icon: Code },
	{ key: "backend" as const, label: "Backend", icon: Database },
	{ key: "others" as const, label: "Cloud, DevOps & Others", icon: Globe },
];

const About = ({ t }: { t: AboutTranslation }) => {
	const reduced = useReducedMotion();

	return (
		<section
			id="about"
			className="relative bg-surface-1 py-14 md:py-20 overflow-hidden"
		>
			<motion.div
				initial="hidden"
				whileInView="visible"
				viewport={inViewTrigger}
				variants={sectionReveal}
				className="relative z-10 mx-auto max-w-7xl px-6"
			>
				<SectionHeading title={t.title} />

				<motion.p
					initial="hidden"
					whileInView="visible"
					viewport={inViewTrigger}
					variants={fadeUp}
					transition={{ duration: reduced ? 0 : DUR.slow, ease: EASE.outExpo, delay: reduced ? 0 : 0.1 }}
					className="mx-auto mb-12 text-center text-base md:text-lg text-muted-foreground text-pretty whitespace-pre-line leading-relaxed"
				>
					{t.content}
				</motion.p>

				<TooltipProvider delayDuration={200}>
					<motion.div
						initial="hidden"
						whileInView="visible"
						viewport={inViewTrigger}
						variants={staggerContainer(0.12)}
						className="grid gap-8 md:grid-cols-3 md:gap-10 lg:gap-14"
					>
						{CATEGORIES.map(({ key, label, icon: Icon }) => (
							<motion.div
								key={key}
								variants={fadeUp}
								className="group"
							>
								<Card className="relative h-full p-7 md:p-8">
									<CardHeader className="p-0 pb-5">
										<CardTitle className="flex items-center gap-3 text-lg md:text-xl">
											<span className="inline-flex size-11 items-center justify-center rounded-full relief-flat text-foreground">
												<Icon className="size-5" />
											</span>
											{label}
										</CardTitle>
									</CardHeader>
									<CardContent className="p-0">
										<div className="flex flex-wrap gap-2.5">
											{technologies[key].map((tech) => (
												<TechBadge key={tech.name} tech={tech} />
											))}
										</div>
									</CardContent>
								</Card>
							</motion.div>
						))}
					</motion.div>
				</TooltipProvider>
			</motion.div>
		</section>
	);
};

export default About;
