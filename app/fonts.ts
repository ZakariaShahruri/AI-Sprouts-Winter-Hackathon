import { IM_Fell_English, Spectral } from "next/font/google";

// Display: IM Fell English, a revival of 1670s Oxford type. Titles, the
// judge's words and the decree. Exposed to Tailwind as font-display.
export const displayFont = IM_Fell_English({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-im-fell",
  display: "swap",
});

// Body: Spectral, a quiet text serif made for screens. Carries the record.
// Exposed to Tailwind as font-body.
export const bodyFont = Spectral({
  weight: ["400", "600"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-spectral",
  display: "swap",
});
