import type { Metadata } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "@/components/site/providers";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "SriVrinda Fashion — Premium Bridal Lehenga, Saree, Suit & Indo Western Wear",
    template: "%s · SriVrinda Fashion",
  },
  description:
    "SriVrinda Fashion — Premium Bridal Lehenga, Saree, Suit, Gown, Indowestern & Women's Wear. Serving Worldwide from Delhi & Noida, India.",
  keywords: ["bridal lehenga", "wedding saree", "suits", "indowestern", "gown", "womens wear", "SriVrinda Fashion", "Sri Vrinda"],
  icons: { icon: "/logo-icon.png", apple: "/logo-icon.png" },
  openGraph: {
    title: "Sri Vrinda — Premium Bridal Fashion",
    description: "Heirloom bridal couture, handcrafted for your once-upon-a-time.",
    type: "website",
    siteName: "Sri Vrinda",
    images: ["/logo-black.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className={`${playfair.variable} ${jost.variable} font-sans antialiased bg-background text-foreground`}>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
