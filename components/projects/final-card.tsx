"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GithubIcon } from "@/components/ui/github-icon";
import { ArrowUpRight } from "lucide-react";
import { fadeUp } from "@/lib/motion";

interface FinalCardProps {
	title: string;
	description: string;
	buttonText: string;
	href: string;
}

export function FinalCard({ title, description, buttonText, href }: FinalCardProps) {
	return (
		<motion.div variants={fadeUp} className="h-full">
			<Card className="relative flex h-full flex-col overflow-hidden p-0">
				<CardHeader className="relative z-10 p-7 md:p-8 pb-4">
					<CardTitle className="text-lg md:text-xl font-semibold text-balance">
						{title}
					</CardTitle>
				</CardHeader>
				<CardContent className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8 p-7 md:p-8 pt-3 text-center">
					<p className="text-sm text-muted-foreground text-pretty max-w-xs">
						{description}
					</p>
					<a
						href={href}
						target="_blank"
						rel="noopener noreferrer"
						className="group relative inline-flex items-center gap-2 rounded-full relief-raised px-5 py-3 text-sm font-medium text-foreground transition-[box-shadow,transform] duration-200 hover:-translate-y-px active:translate-y-0 active:relief-inset"
					>
						<GithubIcon className="size-5" aria-hidden />
						<span>{buttonText}</span>
						<ArrowUpRight
							className="size-4 text-muted-foreground transition-all group-hover:text-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
							aria-hidden
						/>
					</a>
				</CardContent>
			</Card>
		</motion.div>
	);
}
