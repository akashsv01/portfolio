import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ChatLauncher from "@/components/chat/ChatLauncher";
import { brand, site } from "@/lib/brand";

const jersey = localFont({
  src: "./fonts/jersey.woff2",
  variable: "--font-jersey",
  display: "swap",
  weight: "400",
});
const sans = localFont({
  src: "./fonts/dm-sans.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
  display: "swap",
});
const mono = localFont({
  src: "./fonts/dm-mono.woff2",
  variable: "--font-dm-mono",
  weight: "400",
  preload: false,
  display: "swap",
});
const initTheme = `(()=>{const root=document.documentElement;let choice;try{choice=localStorage.getItem('asv-theme')}catch{} if(choice==='dark'||choice==='light')root.dataset.preference=choice;root.dataset.theme=root.dataset.preference||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');})()`;
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const headline = "Akash S Vora · Software Engineer";
const summary =
  "Akash S Vora is a software engineer and University of Maryland graduate student who builds AI, backend and full-stack software. Explore his projects and experience at Cisco and S&P Global.";
export const metadata: Metadata = {
  metadataBase: new URL(site),
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
  title: `${headline} | ${brand}`,
  applicationName: brand,
  description: summary,
  keywords: [
    "Akash S Vora",
    "Software Engineer",
    "AI/ML",
    "React",
    "Next.js",
    "Python",
    "UMD",
    "Cisco",
  ],
  authors: [{ name: "Akash S Vora" }],
  openGraph: {
    title: headline,
    description: summary,
    type: "website",
    url: site,
    siteName: brand,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: headline,
    description: summary,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={sans.variable + " " + mono.variable + " " + jersey.variable}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: initTheme }} />
      </head>
      <body><ChatLauncher>{children}</ChatLauncher></body>
    </html>
  );
}
