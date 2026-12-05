import type { Metadata } from "next";
import "@fontsource/noto-sans/400.css";
import "@fontsource/noto-sans/500.css";
import "@fontsource/noto-sans/600.css";
import "@fontsource/noto-sans/700.css";
import "@fontsource/noto-sans-ethiopic/400.css";
import "@fontsource/noto-sans-ethiopic/500.css";
import "@fontsource/noto-sans-ethiopic/600.css";
import "@fontsource/noto-sans-ethiopic/700.css";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { SkipLink } from "@/components/SkipLink";

export const metadata: Metadata = {
  title: "የኔ ደራሽ",
  description:
    "የኔ ደራሽ. Private GBV reporting and referral. Report safely and get support.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans min-h-screen">
        <LanguageProvider>
          <SkipLink />
          <AppHeader />
          <main id="main" className="mx-auto max-w-[960px] px-4 sm:px-6 py-6 sm:py-8">
            {children}
          </main>
          <AppFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
