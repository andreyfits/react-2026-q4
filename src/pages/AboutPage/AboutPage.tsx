import styles from './AboutPage.module.css';

export function AboutPage() {
  return (
    <section className={styles.page}>
      <h1>About</h1>
      <p>
        Mini-shop — a learning project for global state management. The cart lives in a Redux store
        with selective selectors; the theme lives in React Context because it changes rarely and
        needs no fine-grained subscriptions.
      </p>
      <p>
        <a
          href="https://rs.school/courses/reactjs"
          target="_blank"
          rel="noreferrer"
          className={styles.link}
        >
          RS School React course
        </a>
      </p>
    </section>
  );
}
