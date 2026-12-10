import type { Metadata } from "next";
import { Antonio, JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";

const display = Antonio({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

const ui = Manrope({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Celestial Harmonics · Orbital–Musical Laboratory",
  description:
    "An interactive 3D orbital-to-music simulator: tune the frequencies of moons, detect exact reference crossings and compose celestial rhythms.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${ui.variable} ${mono.variable}`}>
        {children}
      </body>
    </html>
  );
}
