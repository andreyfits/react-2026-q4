import { Component, type ErrorInfo, type ReactNode } from 'react';
import styles from './ErrorBoundary.module.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * The one class component in the app — React still requires a class for error boundaries
 * (getDerivedStateFromError / componentDidCatch have no hook equivalent).
 *
 * Recovery design: the error is logged once in componentDidCatch, the fallback offers a
 * "Try again" control that resets the boundary state — the subtree remounts fresh,
 * without a full page reload.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // The boundary is the one place where logging the technical details is appropriate.
    console.error('ErrorBoundary caught an error:', error, info.componentStack);
  }

  handleReset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    if (this.state.error !== null) {
      return (
        <main className={styles.fallback} role="alert">
          <h1>Something went wrong</h1>
          <p>The application crashed unexpectedly. You can try to continue where you left off.</p>
          <pre className={styles.details}>{this.state.error.message}</pre>
          <button type="button" className="button" onClick={this.handleReset}>
            Try again
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
