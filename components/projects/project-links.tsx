"use client";

import { GithubIcon } from "@/components/ui/github-icon";
import { Button } from "@/components/ui/button";
import { ExternalLink, ChevronDown } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ProjectLinksProps {
    github: string[];
    website?: string;
    viewGithub: string;
    viewWebsite: string;
}

const LINK_CLASS = "w-full min-w-0 max-w-full sm:w-auto sm:max-w-[16rem] sm:flex-1 text-xs sm:text-sm";

export function ProjectLinks({
    github,
    website,
    viewGithub,
    viewWebsite,
}: ProjectLinksProps) {
    return (
        <div className="flex flex-col sm:flex-row gap-3 w-full">
            {github.length > 1 ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className={LINK_CLASS}>
                            <GithubIcon className="size-4" />
                            {viewGithub}
                            <ChevronDown className="size-3.5 opacity-60" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-[14rem]">
                        {github.map((link, i) => (
                            <DropdownMenuItem key={`${link}-${i}`} asChild>
                                <a
                                    href={link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full cursor-pointer"
                                >
                                    <GithubIcon className="mr-2 size-4" />
                                    {link.includes("priv")
                                        ? "Private repository"
                                        : `Repository ${i + 1}`}
                                </a>
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : github[0]?.includes("priv") ? (
                <Button variant="outline" disabled className={LINK_CLASS}>
                    <GithubIcon className="size-4" />
                    (Private)
                </Button>
            ) : (
                <Button variant="outline" asChild className={LINK_CLASS}>
                    <a href={github[0]} target="_blank" rel="noopener noreferrer">
                        <GithubIcon className="size-4" />
                        {viewGithub}
                    </a>
                </Button>
            )}
            {website && (
                <Button variant="outline" asChild className={LINK_CLASS}>
                    <a href={website} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-4" />
                        {viewWebsite}
                    </a>
                </Button>
            )}
        </div>
    );
}
