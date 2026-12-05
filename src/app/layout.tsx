import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_Ethiopic } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/AppHeader";

const notoSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans",
  display: "swap",
});

const notoEthiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-ethiopic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SafeHer Ethiopia (Prototype)",
  description:
    "SafeHer Ethiopia prototype. Private GBV reporting and referral demo. Uses invented data only.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${notoSans.variable} ${notoEthiopic.variable}`}>
      <body className="font-sans min-h-screen">
        <LanguageProvider>
          <a className="skip-link" href="#main">Skip to main content</a>
          <AppHeader />
          <main id="main" className="mx-auto max-w-[1120px] px-4 sm:px-6 py-6 sm:py-8">
            {children}
          </main>
          <footer className="mx-auto max-w-[1120px] px-4 sm:px-6 pb-10 text-sm text-[#5F5968]">
            <p><span className="font-semibold text-ink">SafeHer Ethiopia</span> — Prototype for demonstration only. Invented data. No real services are contacted.</p>
            <p className="mt-1">If you are in danger, contact a trusted person or local emergency services if it is safe to do so.</p>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
