import { Cascadia_Code, Nunito } from "next/font/google";

// The one place fonts are defined. next/font self-hosts both at build time, so browsers never call Google.
export const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });

export const cascadia = Cascadia_Code({
  weight: ["400", "600"],
  subsets: ["latin"],
  variable: "--font-cascadia",
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
});
