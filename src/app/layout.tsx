import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import { Bagel_Fat_One, Lalezar, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
});

// Chunky display font of the café home headlines (Latin) and its Arabic counterpart.
// Preloaded: Latin only (French accents included) to keep the first paint light.
const bagel = Bagel_Fat_One({
  variable: "--font-bagel",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});
// Not preloaded: only Arabic pages use it (the browser fetches it when Arabic text needs it).
const lalezar = Lalezar({
  variable: "--font-lalezar",
  subsets: ["arabic", "latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Serbi", template: "%s · Serbi" },
  description: "Serbi — QR menus and ordering for cafés.",
  // Icons come from src/app/icon.png + apple-icon.png (Next.js file conventions).
  openGraph: { images: ["/brand/serbi-logo.jpg"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${bagel.variable} ${lalezar.variable} h-full`}>
      <head>
        {/* Icon font (Material Symbols). next/font does not support icon fonts. */}
        {/* display=block avoids showing icon names as text while the font loads. */}
        {/* Only the variation we render (size 24, weight 400, grade 0, outlined or filled): about
            450 KB instead of 3.9 MB for every axis. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&display=block"
        />
      </head>
      <body className="flex min-h-full flex-col bg-background text-on-surface">
        {children}
        {/* Vercel Web Analytics (visits, no cookies) + Speed Insights (real loading speed). */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
