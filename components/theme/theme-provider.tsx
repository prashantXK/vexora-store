"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Centralized theme provider: light / dark / system, class strategy,
 * persisted in localStorage, with a pre-paint script that prevents
 * theme flashing. Dark is the storefront default — the gaming aesthetic
 * (neon brand mark, white snowfall) reads best on dark, and first-time
 * visitors land in dark mode. Visitors can still flip to light — or
 * follow the system — from the header toggle. Every themed component
 * reads tokens — there is a single theme system, never duplicated logic.
 */
export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
      storageKey="gamevault-theme"
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
