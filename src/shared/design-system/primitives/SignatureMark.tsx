import { cx } from "./cx";
import styles from "./SignatureMark.module.css";

/** "Dakola" in the handwriting face. A mark, not the artist's real signature. */
export function SignatureMark({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="Dakola" className={cx(styles.mark, className)}>
      <span aria-hidden="true">Dakola</span>
    </span>
  );
}
