"use client";

import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { ProjectGallery } from "./project-gallery";
import { ProjectLinks } from "./project-links";
import { TechChips } from "./tech-chips";
import type { Project, ProjectRoles } from "@/lib/i18n";
import { DUR, EASE, fadeUp } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface ProjectCardProps {
	project: Project;
	index: number;
	viewGithub: string;
	viewWebsite: string;
	viewMore: string;
	roles: ProjectRoles;
	roleHints: ProjectRoles;
	onOpenModal: (project: Project) => void;
}

export function ProjectCard({
	project,
	index,
	viewGithub,
	viewWebsite,
	viewMore,
	roles,
	roleHints,
	onOpenModal,
}: ProjectCardProps) {
	const role = project.role ?? "personal";
	return (
		<motion.div
			variants={fadeUp}
			transition={{
				duration: DUR.slow,
				ease: EASE.outExpo,
				delay: index * 0.06,
			}}
			className="group h-full"
		>
			<Card className="relative flex h-full flex-col overflow-hidden">
				<div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20">
					<Tooltip>
						<TooltipTrigger asChild>
							<button
								type="button"
								className={cn(
									"rounded-full px-2.5 py-1 text-[10px] sm:text-xs font-medium uppercase tracking-wider relief-flat text-muted-foreground cursor-help",
								)}
							>
								{roles[role]}
							</button>
						</TooltipTrigger>
						<TooltipContent side="left" className="max-w-[16rem]">
							{roleHints[role]}
						</TooltipContent>
					</Tooltip>
				</div>

				<CardHeader className="px-5 sm:px-7 pt-5 sm:pt-6 pb-4">
					<CardTitle className="text-base sm:text-lg pr-16 sm:pr-20 font-semibold text-balance">
						{project.title}
					</CardTitle>
					<button
						type="button"
						onClick={() => onOpenModal(project)}
						className="text-left cursor-pointer rounded-md -mx-1 px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						aria-label={`View full details of ${project.title}`}
					>
						<p className="line-clamp-2 sm:line-clamp-1 text-xs sm:text-sm text-muted-foreground text-pretty">
							{project.description}
						</p>
						<span className="mt-1 inline-block text-sm font-medium text-foreground group-hover:underline">
							{viewMore} →
						</span>
					</button>
				</CardHeader>

				<CardContent className="mb-6 px-5 sm:px-7">
					<TechChips
						technologies={project.technologies}
						projectIndex={index}
					/>
					<div className="relative overflow-hidden rounded-2xl relief-inset after:pointer-events-none after:absolute after:inset-0 after:content-[''] after:rounded-2xl after:shadow-relief-inset">
						<ProjectGallery images={project.images} title={project.title} />
					</div>
				</CardContent>

				<div className="mt-auto px-5 sm:px-7 pb-6">
					<ProjectLinks
						github={project.github}
						website={project.website}
						viewGithub={viewGithub}
						viewWebsite={viewWebsite}
					/>
				</div>
			</Card>
		</motion.div>
	);
}
