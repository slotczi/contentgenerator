import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Apricot Content Tool",
  description: "Internal tool for iterating on blog content with AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-zinc-950 text-zinc-100`}
      >
        <nav className="border-b border-zinc-800 px-6 py-3 flex items-center gap-4">
          <a href="/" className="text-lg font-semibold text-orange-400">
            Apricot Content Tool
          </a>
          <span className="text-xs text-zinc-500">internal</span>
        </nav>
        <main className="min-h-screen">{children}</main>
      </body>
    </html>
  );
}
