import { RootDocument } from "@/shared/shell/RootDocument";

/** Dev-only routes live outside the locale tree with their own root layout. */
export default function DevLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
