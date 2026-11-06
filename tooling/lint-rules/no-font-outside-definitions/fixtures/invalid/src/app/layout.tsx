import { Playfair_Display } from "next/font/google"; // expect
import "@/styles/globals.css";

const display = Playfair_Display({ subsets: ["latin"] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.className}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter&display=swap" // expect
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
