import { redirect } from "next/navigation";
import { getArtistSession, STUDIO_HOME_PATH } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { getStudioMessages } from "../messages";
import { LanguageToggle } from "./LanguageToggle";
import { LoginForm } from "./LoginForm";
import styles from "./Login.module.css";

/** The public sign-in screen. No registration, no password reset. */
export async function LoginView() {
  if (await getArtistSession()) redirect(STUDIO_HOME_PATH);
  const locale = await getStudioLocale();
  const t = getStudioMessages(locale);
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div>
          <p className={styles.brand}>{t.login.brand}</p>
          <h1 className={styles.title}>{t.login.title}</h1>
        </div>
        <LoginForm labels={t.login} />
        <LanguageToggle current={locale} label={t.shell.language} />
      </div>
    </main>
  );
}
