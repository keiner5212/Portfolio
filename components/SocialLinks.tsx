"use client";

import {
    Tooltip,
    TooltipTrigger,
    TooltipContent,
} from "@/components/ui/tooltip";
import { GithubIcon } from "./ui/github-icon";
import { Linkedin, Mail, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { links } from "@/lib/links";

const buttonClass = "text-muted-foreground hover:text-foreground";

function SocialAnchor({
    href,
    icon: Icon,
    label,
}: {
    href: string;
    icon: LucideIcon | typeof GithubIcon;
    label: string;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button variant="outline" size="icon" asChild className={buttonClass}>
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Visit my ${label} profile`}
                    >
                        <Icon className="size-5" aria-hidden />
                    </a>
                </Button>
            </TooltipTrigger>
            <TooltipContent side="top">{label}</TooltipContent>
        </Tooltip>
    );
}

function SocialCopyButton({
    icon: Icon,
    onCopy,
}: {
    icon: LucideIcon;
    onCopy: () => void;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className={buttonClass}
                    aria-label="Copy email address to clipboard"
                    onClick={onCopy}
                >
                    <Icon className="size-5" />
                </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Copy email</TooltipContent>
        </Tooltip>
    );
}

const SocialLinks = () => {
    const { toast } = useToast();

    const copyEmail = () => {
        navigator.clipboard.writeText(links.email);
        toast({
            title: "Email copied",
            description: "Email address copied to clipboard",
        });
    };

    return (
        <div className="flex items-center gap-2.5">
            <SocialAnchor href={links.github} icon={GithubIcon} label="GitHub" />
            <SocialAnchor href={links.linkedin} icon={Linkedin} label="LinkedIn" />
            <SocialCopyButton icon={Mail} onCopy={copyEmail} />
        </div>
    );
};

export default SocialLinks;
