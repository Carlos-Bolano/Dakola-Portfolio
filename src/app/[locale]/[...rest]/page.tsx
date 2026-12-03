import { notFound } from "next/navigation";

/** Anything under a valid locale that no route matches renders the localized 404. */
export default function UnknownPage() {
  notFound();
}
