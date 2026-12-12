import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Santa's Workshop Gift Finder",
  description:
    "Three elves debate gift ideas and Santa picks the perfect present.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
