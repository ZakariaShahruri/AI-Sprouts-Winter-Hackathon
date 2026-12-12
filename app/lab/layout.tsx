import { notFound } from "next/navigation";
import type { ReactNode } from "react";

// The lab is for local dev and Vercel previews only.
export default function LabLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <>{children}</>;
}
