import { notFound } from "next/navigation";

// This route only ever renders the 404, so there is no navigation to keep
// instant; validating it just reports the intentional notFound() as an error.
export const instant = false;

/** Anything under a valid locale that no route matches renders the localized 404. */
export default function UnknownPage() {
  notFound();
}
