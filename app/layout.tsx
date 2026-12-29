import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { RegisterServiceWorker } from "@/components/shell/register-sw";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Only for reference numbers, so it isn't loaded ahead.
  preload: false,
});

export const metadata: Metadata = {
  title: "ZvikoLabz AI Sales",
  description: "Internal growth, sales, marketing, and CRM platform for ZvikoLabz and the Dating App.",
  // Opened from an iPhone's Home Screen, run full screen like an app.
  appleWebApp: { capable: true, title: "ZvikoLabz", statusBarStyle: "default" },
  // Next only writes the newer "mobile-web-app-capable"; older iPhones read this.
  other: { "apple-mobile-web-app-capable": "yes" },
};

// "cover" is what makes env(safe-area-inset-*) report the notch and home bar.
export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // The theme script below sets data-theme before React loads.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <Toaster
          position="top-center"
          offset={{ top: "max(16px, env(safe-area-inset-top))" }}
          mobileOffset={{ top: "max(12px, env(safe-area-inset-top))" }}
        />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
