import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#102A43",
};

export const metadata: Metadata = {
  title: {
    default: "DEWEL | Digital Health Management",
    template: "%s | DEWEL",
  },
  description:
    "DEWEL Digital Health Management System — supporting participant registration, clinical care coordination, and programme administration.",
  icons: {
    icon: "/branding/dewel-logo-official.gif",
    apple: "/branding/dewel-logo-official.gif",
  },
  keywords: [
    "DEWEL",
    "digital health",
    "health management",
    "participant care",
    "EMBARK Consulting",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
