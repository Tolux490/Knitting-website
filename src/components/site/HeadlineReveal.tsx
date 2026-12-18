import type { CSSProperties } from "react";
import styles from "./HeadlineReveal.module.css";

/**
 * Splits a headline into phrases that rise + fade in once, one after another.
 * The real text stays in the DOM (each phrase keeps its trailing space, so
 * textContent and screen readers get one normal sentence). CSS-only on
 * purpose: works before hydration and with JavaScript off.
 */
export function HeadlineReveal({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((line, i) => (
        <span key={i} className={styles.line} style={{ "--i": i } as CSSProperties}>
          {line}
          {i < lines.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}
