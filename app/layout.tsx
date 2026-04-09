import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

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
const initTheme = `(()=>{const root=document.documentElement;let choice;try{choice=localStorage.getItem('asv-theme')}catch{} if(choice==='dark'||choice==='light')root.dataset.preference=choice;root.dataset.theme=root.dataset.preference||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');if(location.pathname==='/'){const link=document.createElement('link');link.rel='preload';link.as='image';link.fetchPriority='high';const small=matchMedia('(max-width:900px),(max-width:1149px) and (max-aspect-ratio:5/4)').matches;link.href='/world/'+(root.dataset.theme==='dark'?'night':'day')+(small?'-small':'')+'.webp';document.head.append(link)}})()`;
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.akashsvora.dev"),
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png" }],
    apple: [{ url: "/favicon.png", type: "image/png" }],
  },
  title: "Akash World · Akash S Vora — Software Engineer",
  description:
    "Akash S Vora builds AI and backend systems. Explore his work at Cisco, full-stack applications and engineering case studies. UMD M.S. candidate, May 2027.",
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
    title: "Akash S Vora — Software Engineer",
    description:
      "Akash S Vora builds AI and backend systems. Explore his work at Cisco, full-stack applications and engineering case studies. UMD M.S. candidate, May 2027.",
    type: "website",
    url: "https://www.akashsvora.dev",
    siteName: "Akash S Vora",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Akash S Vora — Software Engineer",
    description:
      "Akash S Vora builds AI and backend systems. Explore his work at Cisco, full-stack applications and engineering case studies. UMD M.S. candidate, May 2027.",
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
      <body>{children}</body>
    </html>
  );
}
