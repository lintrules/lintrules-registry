import type { Metadata } from "next";
import type * as React from "react";
import { env } from "~/env";
import { cascadia, nunito } from "~/styles/fonts";
import "~/styles/globals.css";
import { TRPCReactProvider } from "~/trpc/react";
import { SiteHeader } from "./_components/site-header";
import { ThemeProvider } from "./_components/theme-provider";

export const metadata: Metadata = {
  title: "lintrules.sh",
  description: "Shared lint rules that keep agent-written code tidy.",
  icons: { icon: "/logo.svg" },
  ...(env.NEXT_PUBLIC_SITE_URL ? { metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL) } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${nunito.variable} ${cascadia.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <ThemeProvider>
          <SiteHeader />
          <TRPCReactProvider>{children}</TRPCReactProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
