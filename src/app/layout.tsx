import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ServiceWorker } from "@/components/ui/ServiceWorker";
import "./globals.css";

const name = process.env.NEXT_PUBLIC_APP_NAME || "Preuves Glovo";

export const metadata: Metadata = {
  title: name,
  description: "Preuves photographiques de préparation des commandes",
  appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffc244" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
