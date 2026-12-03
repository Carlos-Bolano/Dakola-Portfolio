import type { ReactNode } from "react";
import { fontVariables } from "@/shared/design-system/fonts";
import { WobbleFilter } from "@/shared/design-system/hats/WobbleFilter";
import "@/app/globals.css";

/** The `<html>`/`<body>` shell shared by every root layout (site, dev, studio). */
export function RootDocument({
  lang,
  children,
}: {
  lang: string;
  children: ReactNode;
}) {
  return (
    <html lang={lang} className={fontVariables}>
      <body>
        <WobbleFilter />
        {children}
      </body>
    </html>
  );
}
