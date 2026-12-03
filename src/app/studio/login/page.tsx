import { LoginView } from "@/modules/studio/ui/LoginView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default function StudioLoginPage() {
  return <LoginView />;
}
