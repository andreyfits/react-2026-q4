import { Link } from 'react-router';
import styles from './About.module.css';

/** Author info and the required link to the RS School React course. */
export function About() {
  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>About</h1>
      <p>
        A character catalog built with React, TypeScript and React Router — list state lives in the
        URL, so every view is shareable and survives a reload.
      </p>
      <p>
        Author: <strong>andreyfits</strong> — made as part of the{' '}
        <a
          href="https://rs.school/courses/reactjs"
          target="_blank"
          rel="noreferrer"
          className={styles.link}
        >
          RS School React course
        </a>
        .
      </p>
      <p>
        <Link to="/?page=1" className={styles.link}>
          ← Back to the catalog
        </Link>
      </p>
    </div>
  );
}
