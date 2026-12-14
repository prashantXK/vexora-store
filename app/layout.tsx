import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";

import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { AccountArea } from "@/components/layout/account-area";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { NotificationBell } from "@/components/layout/notification-bell";
import { CompareTray } from "@/components/product/compare-tray";
import { HolidaySnow } from "@/components/holiday/holiday-snow";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getPreset } from "@/lib/config/appearance";
import { site } from "@/lib/config/site";
import { getActiveBanners, getAppearancePresetId } from "@/lib/services/config";

/**
 * Typography — three families, strict roles:
 *   Space Grotesk → display headings   · Inter → UI & body
 *   JetBrains Mono → prices, specs, technical labels
 */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: ["gaming store India", "PS5", "Xbox Series X", "Nintendo Switch", "physical game discs", "gaming accessories"],
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    locale: site.locale,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c10" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** Header-shaped placeholder for streamed shells (same heights, no flash). */
function HeaderFallback() {
  return (
    <div aria-hidden="true" className="border-b border-line bg-bg/85">
      <div className="container-v h-16" />
      <div className="hidden border-t border-line lg:block">
        <div className="container-v h-11" />
      </div>
    </div>
  );
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Admin-controlled storefront config: accent preset + announcement
  // banners (cached under the "config" tag, revalidated on admin writes).
  const [presetId, banners] = await Promise.all([getAppearancePresetId(), getActiveBanners()]);
  const presetVars = getPreset(presetId).vars;

  return (
    <html
      lang="en-IN"
      suppressHydrationWarning
      style={presetVars as React.CSSProperties}
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrains.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <TooltipProvider delayDuration={200}>
            {/* Skip link — first tab stop, never visually present until focused */}
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:border focus:border-line focus:bg-surface-1 focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-fg"
            >
              Skip to content
            </a>
            <AnnouncementBar banners={banners} />
            {/* Holiday layer — canvas snowfall above content, below header
                chrome; self-disables outside Nov 20 – Jan 7 and under
                reduced motion / the calm appearance setting. */}
            <HolidaySnow />
            {/* Header reads usePathname — under Cache Components it streams
                on dynamic-segment routes (shell shows the fallback) while
                static routes resolve it inline during prerender. */}
            <Suspense fallback={<HeaderFallback />}>
              <Header
                account={<AccountArea />}
                notifications={<NotificationBell />}
              />
            </Suspense>
            <main id="main" className="flex-1">
              {children}
            </main>
            <CompareTray />
            <Footer />
          </TooltipProvider>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
