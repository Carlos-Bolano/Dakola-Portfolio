import type { Metadata } from "next";
import { fontVariables } from "@/shared/design-system/fonts";
import { WobbleFilter } from "@/shared/design-system/hats/WobbleFilter";
import "./globals.css";

export const metadata: Metadata = {
  title: "DAKOLA",
  description: "DAKOLA",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <WobbleFilter />
        {children}
      </body>
    </html>
  );
}
