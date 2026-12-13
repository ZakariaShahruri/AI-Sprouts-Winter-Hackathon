import type { Metadata } from "next";
import type { ReactNode } from "react";

import { bodyFont, displayFont } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Objection, Santa!",
  description:
    "Three elves. One gift. Zero agreement. AI elves argue over gift ideas and Santa bangs the gavel.",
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
