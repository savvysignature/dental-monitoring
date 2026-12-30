import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

const font = Manrope({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Savvy Dental Portal",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Savvy Dental", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#edf3fc", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={font.className}>
      <body>{children}</body>
    </html>
  );
}
