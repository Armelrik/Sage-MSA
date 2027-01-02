import { VisitTracker } from "@/components/VisitTracker";
import { LiveBanner } from "@/components/LiveBanner";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { SITE_URL } from "@/lib/format";
import { PersonalSync } from "@/components/PersonalSync";
import { AudioProvider } from "@/components/AudioPlayer";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Sage MSA — Maison de Sagesse et d'Adoration", template: "%s · Sage MSA" },
  description: "La Parole, l'édification et les témoignages. Plateforme numérique officielle du réseau MSA.",
  openGraph: { siteName: "Sage MSA", locale: "fr_FR", type: "website" },
  appleWebApp: { capable: true, title: "Sage MSA", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#071D4D", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const syncUser = session && !session.demo && hasDatabase() ? session.userId : null;
  return (
    <html lang="fr">
      <body className="min-h-screen">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">Aller au contenu</a>
        <AudioProvider>
          <Header />
          <LiveBanner />
          <main id="contenu" className="pb-20 lg:pb-0">{children}</main>
          <Footer />
          <MobileTabBar />
        </AudioProvider>
        <PersonalSync userId={syncUser} />
        <VisitTracker />
      </body>
    </html>
  );
}
