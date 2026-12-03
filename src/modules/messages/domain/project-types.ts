/** Language-neutral codes stored in `messages.project_type`; labels live in messages/*.json. */
export const PROJECT_TYPES = [
  "editorial",
  "character",
  "commission",
  "collaboration",
  "unsure",
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export function isProjectType(value: string): value is ProjectType {
  return (PROJECT_TYPES as readonly string[]).includes(value);
}
