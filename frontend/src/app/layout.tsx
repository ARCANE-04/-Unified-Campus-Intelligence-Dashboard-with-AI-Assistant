import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusAI — Unified Campus Intelligence Dashboard",
  description: "Your smart campus assistant — library, cafeteria, events, academics in one place",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-navy-950 antialiased">{children}</body>
    </html>
  );
}
