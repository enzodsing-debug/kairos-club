import type { Metadata, Viewport } from "next";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource-variable/dm-sans";
import { Shell } from "@/components/shell";
import { RegisterWorker } from "@/components/register-worker";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kairos Club | Kairos Barbería", template: "%s | Kairos Club" },
  description: "El club de Kairos Barbería. Conocé nuestras sucursales, explorá los servicios y creá tu cuenta.",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Kairos Club", statusBarStyle: "black" }
};

export const viewport: Viewport = {
  themeColor: "#11110f",
  viewportFit: "cover",
  userScalable: false,
  minimumScale: 1,
  maximumScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-AR"><body><Shell>
    {process.env.NEXT_PUBLIC_KAIROS_DEMO === "1" && <p className="demo-banner">Demostración · Información de prueba</p>}
    {children}
  </Shell><RegisterWorker /></body></html>;
}
