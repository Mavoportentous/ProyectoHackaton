import type { Metadata, Viewport } from "next";
// Fuentes locales (paquetes @fontsource): el build no depende de Google Fonts.
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-700.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
import { ListenProvider } from "@/components/ListenProvider";
import { UpdateChecker } from "@/components/UpdateChecker";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pagado — cobra con CoDi y escucha cada pago",
  description: "Caja de voz para tienditas: cobra con CoDi y el teléfono anuncia en voz alta cada pago confirmado.",
  applicationName: "Pagado",
  appleWebApp: { capable: true, title: "Pagado", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  width: "device-width",
  initialScale: 1,
};

// Se ejecuta antes de pintar: aplica el tema guardado (o el del sistema) para que no haya parpadeo.
const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme lo pone el script antes de hidratar: se suprime el aviso de diferencia.
    <html lang="es-MX" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {/* La escucha de pagos vive aquí: sigue encendida al cambiar de pantalla. */}
        <ListenProvider>{children}</ListenProvider>
        {/* Recarga la PWA abierta cuando se publica una versión nueva. */}
        <UpdateChecker />
      </body>
    </html>
  );
}
