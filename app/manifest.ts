import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pagado — caja de voz con CoDi",
    short_name: "Pagado",
    description: "Cobra con CoDi y escucha cada pago confirmado.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#16a34a",
    lang: "es-MX",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      // TODO (Mar 8): agregar icon-192.png e icon-512.png para Android/iOS
    ],
  };
}
