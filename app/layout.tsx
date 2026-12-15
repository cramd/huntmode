import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {
  defaultOgImageUrl,
  SITE_OG_DESCRIPTION,
  SITE_URL,
} from "@/lib/site";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import { GoogleAnalytics } from "@next/third-parties/google";
import { PostHogProvider } from "@/components/PostHogProvider";
import { PostHogPageView } from "@/components/PostHogPageView";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "HuntMode | AI Job Hunt Assistant",
    template: "%s | HuntMode",
  },
  description: SITE_OG_DESCRIPTION,
  icons: {
    icon: "/huntmode-logo.png",
    apple: "/huntmode-logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_CA",
    url: SITE_URL,
    siteName: "HuntMode",
    title: "HuntMode",
    description: SITE_OG_DESCRIPTION,
    images: [{ url: defaultOgImageUrl(), alt: "HuntMode" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "HuntMode",
    description: SITE_OG_DESCRIPTION,
    images: [defaultOgImageUrl()],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full">
        <GoogleAnalytics gaId="G-M7B7K5L6WF" />
        <PostHogProvider>
          <AuthProvider>
            <PostHogPageView />
            {children}
            <Toaster richColors position="top-right" />
          </AuthProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}

