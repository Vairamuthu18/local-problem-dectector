import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CivicAI — Smart Local Problem Detector",
  description:
    "AI-powered civic issue reporting system. Upload images, detect problems automatically, track resolutions on an interactive map.",
  keywords: "civic issues, AI detection, pothole, garbage, water leakage, smart city",
  openGraph: {
    title: "CivicAI — Smart Local Problem Detector",
    description: "Report and track local civic issues with AI-powered detection.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
