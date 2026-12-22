import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Open UI", template: "%s · Open UI" },
  description: "Search recorded UI interactions and their design guides, for people and agents.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      <body className="flex min-h-svh flex-col">
        <Suspense fallback={<div className="h-(--header-h) border-b border-line" />}>
          <SiteHeader />
        </Suspense>
        <main className="w-full flex-1 px-(--gutter) pb-[max(5rem,env(safe-area-inset-bottom))]">{children}</main>
      </body>
    </html>
  );
}
