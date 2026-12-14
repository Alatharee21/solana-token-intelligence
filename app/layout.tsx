import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solana Token Intelligence",
  description:
    "A focused research dashboard for exploring the Solana token ecosystem.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
