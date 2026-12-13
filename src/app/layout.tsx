import type { Metadata } from "next";
import { Suspense } from "react";
import { Instrument_Sans, Instrument_Serif, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { RootIntlProvider } from "@/components/providers/RootIntlProvider";
import { ThemeShortcut } from "@/components/ThemeShortcut";
import { ClientShellAddons } from "@/components/common/client-shell-addons";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-geist-mono",
});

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
      className={`${instrumentSans.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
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
