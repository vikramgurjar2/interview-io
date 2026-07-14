import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// 1. Configure the Next.js optimized font
const inter = Inter({ 
  subsets: ["latin"], 
  variable: "--font-sans" // This links perfectly with your globals.css!
});

export const metadata: Metadata = {
  title: "Context Chat",
  description: "A premium Next.js, PostgreSQL, and AI chat application.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* 2. Apply the font class directly to the body tag */}
      <body className={inter.variable}>
        {children}
      </body>
    </html>
  );
}