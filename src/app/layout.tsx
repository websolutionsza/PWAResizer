import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import RegisterServiceWorker from "../components/RegisterServiceWorker";
import ThemeScript from "../components/ThemeScript";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PWA Resizer — Free PWA Icon & Image Resizer (100% in-browser)",
  description:
    "Precision PWA image resizing. Generate app icons, favicons, splash screens and manifest packages right in your browser. No uploads — 100% client-side, privacy-first.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "PWA Resizer — Precision PWA Image Resizing",
    description:
      "Generate PWA icons, favicons and manifest packages in one step. Free, private, 100% in your browser.",
    url: "/",
    siteName: "PWA Resizer",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PWA Resizer — Precision PWA Image Resizing",
    description:
      "Generate PWA icons, favicons and manifest packages in one step. Free, private, 100% in your browser.",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className={inter.variable}>
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
