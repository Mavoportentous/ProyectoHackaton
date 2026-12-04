import type { Metadata, Viewport } from "next";
// Fuentes locales (paquete `geist`): el build no depende de Google Fonts.
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

const geistSans = GeistSans;
const geistMono = GeistMono;

export const metadata: Metadata = {
  title: "Pagado — cobra con CoDi y escucha cada pago",
  description: "Caja de voz para tienditas: cobra con CoDi y el teléfono anuncia en voz alta cada pago confirmado.",
  applicationName: "Pagado",
  appleWebApp: { capable: true, title: "Pagado", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#16a34a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
