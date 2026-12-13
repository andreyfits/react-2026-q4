import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from './ErrorBoundary.tsx';
import { ThrowButton } from '../ThrowButton/ThrowButton.tsx';

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('boom');
  }
  return <p>all good</p>;
}

let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  // React logs boundary errors to console.error; silence it but keep it observable.
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  consoleErrorSpy.mockRestore();
});

describe('ErrorBoundary', () => {
  it('renders children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>safe content</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('safe content')).toBeInTheDocument();
  });

  it('renders the fallback UI and logs the error when a child throws', () => {
    render(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByText('boom')).toBeInTheDocument();
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('recovers when Try again is clicked and children no longer throw', async () => {
    const user = userEvent.setup();

    // Same element types across rerenders, so the boundary instance is preserved:
    // first the child throws, then the child is fixed and the boundary is reset.
    const { rerender } = render(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    rerender(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={false} />
      </ErrorBoundary>,
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('all good')).toBeInTheDocument();
  });

  it('the ThrowButton triggers the boundary when clicked', async () => {
    const user = userEvent.setup();
    render(
      <ErrorBoundary>
        <p>before</p>
        <ThrowButton />
      </ErrorBoundary>,
    );

    expect(screen.getByText('before')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Throw test error' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByText(/test error triggered/iu)).toBeInTheDocument();
  });
});
