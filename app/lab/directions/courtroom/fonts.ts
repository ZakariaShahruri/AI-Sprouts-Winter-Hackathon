import { IM_Fell_English, Spectral } from "next/font/google";

// IM Fell English: a revival of 1670s Oxford type, inked and slightly rough,
// like a proclamation pinned to the courthouse door.
export const courtDisplay = IM_Fell_English({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--ct-display",
  display: "swap",
});

// Spectral: a sharp, quiet text serif made for screens. Carries the record.
export const courtBody = Spectral({
  weight: ["400", "600"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--ct-body",
  display: "swap",
});
