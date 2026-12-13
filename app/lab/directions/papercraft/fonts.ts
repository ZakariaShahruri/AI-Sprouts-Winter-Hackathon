import { Alegreya, Caveat_Brush } from "next/font/google";

// Caveat Brush: hand-lettered display, like a title painted on a storybook.
export const paperDisplay = Caveat_Brush({
  weight: "400",
  subsets: ["latin"],
  variable: "--pc-display",
  display: "swap",
});

// Alegreya: a calligraphic book serif built for long reading.
export const paperBody = Alegreya({
  subsets: ["latin"],
  variable: "--pc-body",
  display: "swap",
});
