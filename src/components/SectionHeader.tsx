import styles from "./SectionHeader.module.css";

type Props = {
  title: string;
  /** big mark on the right, e.g. “’21”; most sections have none */
  code?: string;
  /** page title → h1 (one per page); section headings stay h2 */
  as?: "h1" | "h2";
};

export default function SectionHeader({ title, code, as: Tag = "h2" }: Props) {
  return (
    <div className={styles.header} data-reveal="header">
      <div className={styles.left}>
        <Tag className={styles.title}>
          <span className={styles.mask}>
            <span data-reveal-line>{title}</span>
          </span>
        </Tag>
      </div>
      {code && (
        <p className={styles.code} aria-hidden>
          <span className={styles.mask}>
            <span data-reveal-line>{code}</span>
          </span>
        </p>
      )}
    </div>
  );
}
