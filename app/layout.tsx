import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GPT Chat",
  description: "A secure server-side GPT chat integration",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
