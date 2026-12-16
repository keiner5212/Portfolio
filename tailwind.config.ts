import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
    darkMode: ["class"],
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                card: {
                    DEFAULT: "hsl(var(--card))",
                    foreground: "hsl(var(--card-foreground))",
                },
                popover: {
                    DEFAULT: "hsl(var(--popover))",
                    foreground: "hsl(var(--popover-foreground))",
                },
                primary: {
                    DEFAULT: "hsl(var(--primary))",
                    foreground: "hsl(var(--primary-foreground))",
                },
                secondary: {
                    DEFAULT: "hsl(var(--secondary))",
                    foreground: "hsl(var(--secondary-foreground))",
                },
                muted: {
                    DEFAULT: "hsl(var(--muted))",
                    foreground: "hsl(var(--muted-foreground))",
                },
                accent: {
                    DEFAULT: "hsl(var(--accent))",
                    foreground: "hsl(var(--accent-foreground))",
                },
                destructive: {
                    DEFAULT: "hsl(var(--destructive))",
                    foreground: "hsl(var(--destructive-foreground))",
                },
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",
                ink: "hsl(var(--field-ink))",
                heat: "hsl(var(--field-heat))",
                "surface-1": "hsl(var(--surface-1))",
                "surface-2": "hsl(var(--surface-2))",
            },
            borderRadius: {
                lg: "var(--radius)",
                md: "calc(var(--radius) - 2px)",
                sm: "calc(var(--radius) - 4px)",
                xl: "calc(var(--radius) + 4px)",
                "2xl": "calc(var(--radius) + 8px)",
            },
            boxShadow: {
                "relief-raised": "var(--shadow-relief-raised)",
                "relief-inset": "var(--shadow-relief-inset)",
                "relief-flat": "var(--shadow-relief-flat)",
            },
            fontFamily: {
                heading: ["var(--font-heading)", "system-ui", "sans-serif"],
                body: ["var(--font-body)", "system-ui", "sans-serif"],
            },
            letterSpacing: {
                tight: "-0.025em",
            },
        },
    },
    // Tailwind 3.3 has no size-* utilities (3.4 added them), and every icon and
    // square control in the codebase is sized with them
    plugins: [
        require("tailwindcss-animate"),
        plugin(({ matchUtilities, theme }) => {
            matchUtilities({ size: (value) => ({ width: value, height: value }) }, { values: theme("spacing") });
        }),
    ],
};
export default config;
