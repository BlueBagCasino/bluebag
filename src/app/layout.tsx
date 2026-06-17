import type { Metadata } from "next";
import { GlobalMarketFetcher } from "@/components/providers/global-market-fetcher";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blue Bag | Online Casino",
  description: "A premium online casino.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans">
        <GlobalMarketFetcher />
        {children}
      </body>
    </html>
  );
}
