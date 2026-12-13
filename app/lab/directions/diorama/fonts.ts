import { Fredoka, Lilita_One } from "next/font/google";

// Lilita One: chunky, friendly capitals, like letters painted on toy blocks.
export const toyDisplay = Lilita_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--dio-display",
  display: "swap",
});

// Fredoka: a rounded sans with soft terminals, like a sanded wooden toy.
export const toyBody = Fredoka({
  subsets: ["latin"],
  variable: "--dio-body",
  display: "swap",
});
