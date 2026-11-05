import styles from "./DemoBadge.module.css";

export default function DemoBadge() {
  return (
    <span
      className={styles.badge}
      aria-label="Demo content"
      title="Sample data for preview"
    >
      DEMO
    </span>
  );
}
