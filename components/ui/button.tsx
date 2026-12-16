import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

// Capped variants carry the .btn recipe (see globals.css): the seat is the
// root, the cap is .btn-inner and its padding comes from --btn-px
const buttonVariants = cva(
    'inline-flex min-w-0 items-center justify-center whitespace-nowrap rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
    {
        variants: {
            variant: {
                default: 'btn text-foreground',
                destructive: 'btn text-destructive',
                outline: 'btn text-foreground',
                secondary: 'btn text-secondary-foreground',
                ghost: 'text-muted-foreground hover:bg-background/60 hover:text-foreground',
                link: 'text-foreground underline-offset-4 hover:underline',
            },
            size: {
                default: 'h-11 [--btn-px:1.25rem]',
                sm: 'h-10 [--btn-px:1rem]',
                lg: 'h-12 [--btn-px:2rem]',
                icon: 'size-11',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    }
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, children, ...props }, ref) => {
        const Comp = asChild ? Slot : 'button';
        const capped = variant !== 'ghost' && variant !== 'link';
        const cap = (content: React.ReactNode) => (
            <span className="btn-outer">
                <span className="btn-inner">{label(content)}</span>
            </span>
        );
        // Text nodes become labels so they can ellipsize inside a narrow cap
        const label = (nodes: React.ReactNode) =>
            React.Children.map(nodes, (node) =>
                typeof node === 'string' || typeof node === 'number' ? (
                    <span className="btn-label">{node}</span>
                ) : (
                    node
                )
            );

        let inner = children;
        if (capped) {
            // With asChild the cap has to sit inside the child element so the
            // whole control stays the click target
            if (asChild && React.isValidElement(children)) {
                const child = children as React.ReactElement<React.HTMLAttributes<HTMLElement>>;
                inner = React.cloneElement(child, {}, cap(child.props.children));
            } else {
                inner = cap(children);
            }
        }

        return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>{inner}</Comp>;
    }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
