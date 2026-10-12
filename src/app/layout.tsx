import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://spropio.com"),
  title: {
    default: "Spropio | Terrenos, casas y proyectos en Ecuador",
    template: "%s | Spropio",
  },
  description:
    "Tu terreno más cerca de ti. Encuentra terrenos, lotes, casas y proyectos inmobiliarios en todo el Ecuador, con financiamiento directo y asesoría.",
  keywords: [
    "terrenos en venta Ecuador",
    "lotes",
    "casas en venta",
    "proyectos inmobiliarios",
    "crédito directo",
    "Manabí",
    "Guayaquil",
    "Quito",
  ],
  openGraph: {
    type: "website",
    locale: "es_EC",
    siteName: "Spropio",
  },
};

export const viewport: Viewport = {
  themeColor: "#111111",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-EC">
      <body className={`${inter.variable} ${montserrat.variable} antialiased`}>{children}</body>
    </html>
  );
}
