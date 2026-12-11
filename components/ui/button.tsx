import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { isHolidayWindow } from "@/lib/holiday-window";
import { cn } from "@/lib/utils";

/** Festive flag: during Nov 20 – Jan 7 every real button wears a tiny
    santa hat (`.btn-hat` pseudo-element, CSS-side). The inline `link`
    variant is a text link, not a button, so it stays bare. */
const FESTIVE = isHolidayWindow(new Date());

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md",
    "font-display font-semibold tracking-tight",
    "transition-[background-color,color,box-shadow,transform] duration-200 ease-out",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:pointer-events-none disabled:opacity-45",
    "active:translate-y-px select-none",
  ].join(" "),
  {
    variants: {
      variant: {
        /** Primary commerce action — carries the restrained RGB glow. */
        primary: [
          "bg-accent text-accent-fg shadow-[var(--shadow-cta)]",
          "hover:bg-accent-strong",
          "hover:shadow-[0_0_0_1px_var(--rgb-2),var(--shadow-cta)]",
        ].join(" "),
        secondary:
          "bg-surface-2 text-fg border border-line hover:border-line-strong hover:bg-surface-3",
        outline: "border border-line-strong text-fg hover:bg-surface-2 hover:border-accent",
        ghost: "text-fg-muted hover:bg-surface-2 hover:text-fg",
        danger: "bg-danger text-white hover:opacity-90",
        link: "text-accent underline-offset-4 hover:underline rounded-none active:translate-y-0",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  // The cva default variant is "primary" — hero CTAs omit the prop, so
  // resolve the effective variant here: the festive classes key off it.
  const effectiveVariant = variant ?? "primary";
  return (
    <Comp
      className={cn(
        buttonVariants({ variant, size }),
        FESTIVE && effectiveVariant !== "link" && "btn-hat",
        // Main (primary) buttons at regular sizes get the snow trail;
        // icon-sized primaries keep just the hat to avoid clutter
        FESTIVE &&
          effectiveVariant === "primary" &&
          size !== "icon" &&
          size !== "icon-sm" &&
          "btn-snow",
        className,
      )}
      {...props}
    />
  );
}

export { buttonVariants };
