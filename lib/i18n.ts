import { translations } from "./translations";

export type Lang = "en" | "es";
export type Translations = (typeof translations)[Lang];

/** What the portfolio says about how the work was done. */
export type ProjectRole = "developer" | "lead";

export interface Project {
    title: string;
    description: string;
    technologies: string[];
    images: string[];
    github: string[];
    website?: string;
    role?: ProjectRole;
}

export interface FinalCard {
    title: string;
    description: string;
    buttonText: string;
}

export interface ProjectRoles {
    personal: string;
    developer: string;
    lead: string;
}

export interface ProjectsTranslation {
    title: string;
    roles: ProjectRoles;
    roleHints: ProjectRoles;
    viewMore: string;
    viewLess: string;
    viewGithub: string;
    viewWebsite: string;
    data: Project[];
    finalCard: FinalCard;
}

export interface ExperienceEntry {
    title: string;
    link: string;
    company: string;
    period: string;
    logo?: string;
    description: string;
}

export interface ContactTranslation {
    title: string;
    emailTitle: string;
    emailBody: string;
    emailCta: string;
    socialTitle: string;
    loading: string;
}
