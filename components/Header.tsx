"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ModeToggle } from "@/components/mode-toggle";
import LanguageToggle from "@/components/LanguageToggle";
import { Button } from "@/components/ui/button";
import { EASE, DUR } from "@/lib/motion";

interface NavLink {
	id: string;
	href: string;
	label: string;
}

const SECTION_IDS = ["about", "experience", "projects", "contact"];

interface HeaderProps {
	lang: string;
	t: {
		about: string;
		experience: string;
		projects: string;
		contact: string;
	};
}

const Header = ({ lang, t }: HeaderProps) => {
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const [active, setActive] = useState<string | null>(null);
	const reduced = useReducedMotion();

	const toggleMenu = () => setIsMenuOpen((v) => !v);

	// The section button whose section sits in the middle band of the viewport
	// stays pressed, like a radio preset
	useEffect(() => {
		const sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(
			(section): section is HTMLElement => section !== null,
		);
		if (sections.length === 0) return;
		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries.filter((entry) => entry.isIntersecting);
				if (visible.length === 0) return;
				const anchor = window.innerHeight * 0.4;
				const nearest = visible.reduce((best, entry) =>
					Math.abs(entry.boundingClientRect.top - anchor) < Math.abs(best.boundingClientRect.top - anchor)
						? entry
						: best,
				);
				setActive(nearest.target.id);
			},
			{ rootMargin: "-35% 0px -55% 0px" },
		);
		sections.forEach((section) => observer.observe(section));
		return () => observer.disconnect();
	}, []);

	const links: NavLink[] = [
		{ id: "about", href: `/${lang}#about`, label: t.about },
		{ id: "experience", href: `/${lang}#experience`, label: t.experience },
		{ id: "projects", href: `/${lang}#projects`, label: t.projects },
		{ id: "contact", href: `/${lang}#contact`, label: t.contact },
	];

	return (
		<motion.header
			initial={reduced ? false : { y: -40, opacity: 0 }}
			animate={{ y: 0, opacity: 1 }}
			transition={{ duration: DUR.slow, ease: EASE.outExpo }}
			className="sticky top-0 z-50 w-full bg-background"
		>
			<div className="absolute inset-x-0 bottom-0 h-px section-divider" aria-hidden />
			<div className="mx-auto flex h-16 max-w-7xl items-center px-6">
				<div className="mr-6 hidden md:flex">
					<Link
						href={`/${lang}`}
						className="mr-6 flex items-center space-x-2 font-heading font-bold tracking-tight"
					>
						<span className="inline-block rounded-full relief-flat px-2.5 py-0.5 text-sm text-foreground">
							K
						</span>
						<span className="hidden sm:inline-block text-foreground">
							Keiner José Alvarado
						</span>
					</Link>
					<nav className="flex items-center gap-3 text-sm font-medium">
						{links.map((link) => (
							<Button
								key={link.href}
								variant="outline"
								size="sm"
								asChild
								data-pressed={active === link.id || undefined}
								aria-current={active === link.id ? "location" : undefined}
								className="text-muted-foreground hover:text-foreground data-[pressed=true]:text-foreground"
							>
								<Link href={link.href}>{link.label}</Link>
							</Button>
						))}
					</nav>
				</div>

				<div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
					<Link
						href={`/${lang}`}
						className="md:hidden flex items-center space-x-2 font-heading font-bold"
					>
						<span className="inline-block rounded-full relief-flat px-2.5 py-0.5 text-sm text-foreground">
							K
						</span>
					</Link>
					<div className="flex items-center gap-2.5">
						<ModeToggle />
						<LanguageToggle />
						<Button
							variant="outline"
							size="icon"
							onClick={toggleMenu}
							className="md:hidden text-muted-foreground hover:text-foreground"
							aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
							aria-expanded={isMenuOpen}
							aria-controls="mobile-menu"
						>
							{isMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
						</Button>
					</div>
				</div>
			</div>

			<AnimatePresence>
				{isMenuOpen && (
					<motion.nav
						id="mobile-menu"
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: "auto", opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.3, ease: EASE.out }}
						className="md:hidden overflow-hidden bg-background"
					>
						<motion.ul
							initial="hidden"
							animate="show"
							variants={{
								hidden: {},
								show: { transition: { staggerChildren: 0.06 } },
							}}
							className="mx-auto flex max-w-7xl flex-col px-6 py-2"
						>
							{links.map((link) => (
								<motion.li
									key={link.href}
									variants={{
										hidden: { opacity: 0, x: -8 },
										show: { opacity: 1, x: 0 },
									}}
								>
									<Link
										href={link.href}
										onClick={toggleMenu}
										className="flex items-center py-3 text-base text-muted-foreground transition-colors hover:text-foreground border-b border-border/40 last:border-b-0"
									>
										{link.label}
									</Link>
								</motion.li>
							))}
						</motion.ul>
					</motion.nav>
				)}
			</AnimatePresence>
		</motion.header>
	);
};

export default Header;
