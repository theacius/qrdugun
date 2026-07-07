import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Düğün Anıları",
  description: "Düğünde çektiğiniz fotoğraf ve videoları paylaşın",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
