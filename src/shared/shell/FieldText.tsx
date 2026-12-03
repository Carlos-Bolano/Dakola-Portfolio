import type { ResolvedFields } from "@/shared/i18n/fallback";

export interface FieldTextProps<K extends string> {
  resolved: ResolvedFields<K>;
  field: K;
  as?: "p" | "span" | "h1" | "h2" | "div";
  className?: string;
}

/**
 * Renders a resolved field. Text borrowed from the other language carries its
 * real `lang` attribute so screen readers pronounce it correctly.
 */
export function FieldText<K extends string>({
  resolved,
  field,
  as: Tag = "p",
  className,
}: FieldTextProps<K>) {
  const text = resolved.values[field];
  if (!text) return null;
  return (
    <Tag lang={resolved.borrowed[field]} className={className}>
      {text}
    </Tag>
  );
}
