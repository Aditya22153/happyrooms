import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "HAPPYROOMS by Team OG APEX — Find a roommate who won't ruin your semester",
  description:
    "Lifestyle-first roommate compatibility for Indian freshers & aspirants. DU, Kota, Pune, Bengaluru, South Delhi. Verified students, honest match %, official agreement + 4-month switch.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
