import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const description = "Mortar is a CRM for renovation contractors: leads, AI-assisted quotes with e-signature, crew schedule, invoices with online payment and a portal for every client.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Mortar — CRM for renovation contractors", template: "%s · Mortar" },
  description,
  openGraph: { title: "Mortar — CRM for renovation contractors", description, type: "website", siteName: "Mortar" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f4f2ec" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
