import type { Metadata } from "next";
import type * as React from "react";
import { cascadia, nunito } from "~/styles/fonts";
import "~/styles/globals.css";
import { SiteHeader } from "./_components/site-header";
import { ThemeProvider } from "./_components/theme-provider";

export const metadata: Metadata = {
  title: "lintrules.sh",
  description: "Shared lint rules that keep agent-written code tidy.",
  icons: { icon: "/logo.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${nunito.variable} ${cascadia.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <ThemeProvider>
          <SiteHeader />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
