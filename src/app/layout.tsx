import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { RootIntlProvider } from "@/components/providers/RootIntlProvider";
import { ThemeShortcut } from "@/components/ThemeShortcut";
import { ClientShellAddons } from "@/components/common/client-shell-addons";

const geistSans = { variable: "--font-geist-sans" };
const geistMono = { variable: "--font-geist-mono" };

export const metadata: Metadata = {
  title: "Quantix CD",
  description: "Modern multi-tenant ERP SaaS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {/* Global D-key shortcut — active on every route */}
          <ThemeShortcut />
          <ClientShellAddons />

          {/* Ambient background */}
          <div className="ambient-bg" aria-hidden="true" />
          <div className="vignette" aria-hidden="true" />
          <Suspense
            fallback={
              <div
                data-testid="root-shell-fallback"
                className="min-h-screen bg-background"
              />
            }
          >
            <RootIntlProvider>{children}</RootIntlProvider>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
