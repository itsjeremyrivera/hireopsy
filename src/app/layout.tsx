import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "ApplyPulse — Job application outcome intelligence", template: "%s · ApplyPulse" },
  description: "Know what is actually getting you interviews. Track job outcomes, compare resume variants, and turn rejection evidence into signal.",
  applicationName: "ApplyPulse",
  openGraph: {
    title: "ApplyPulse — Know what is actually getting you interviews.",
    description: "Open-source job application outcome intelligence for resume experiments.",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ApplyPulse dashboard" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ApplyPulse — Know what is actually getting you interviews.",
    description: "Open-source job application outcome intelligence for resume experiments.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      data-fb-theme="dark"
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}

