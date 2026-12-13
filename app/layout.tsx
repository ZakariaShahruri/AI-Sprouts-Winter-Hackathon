import type { Metadata } from "next";
import type { ReactNode } from "react";

import { bodyFont, displayFont } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Santa's Workshop Gift Finder",
  description:
    "Three elves debate gift ideas and Santa picks the perfect present.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <body className="bg-surface-paper font-body text-body text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
