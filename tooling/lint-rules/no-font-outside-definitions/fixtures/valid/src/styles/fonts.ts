import { Inter } from "next/font/google";
import localFont from "next/font/local";

export const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const heading = localFont({
  src: "./fonts/heading.woff2",
  variable: "--font-heading",
  declarations: [{ prop: "font-family", value: "Heading" }],
});
