import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThrowButton } from './ThrowButton.tsx';

describe('ThrowButton', () => {
  it('renders without throwing initially', () => {
    render(<ThrowButton />);
    expect(screen.getByRole('button', { name: /throw test error/iu })).toBeInTheDocument();
  });

  it('throws during the render after a click — not inside the event handler', async () => {
    // Errors thrown in event handlers escape Error Boundaries; the component must
    // defer the throw to the next render. We assert exactly that contract.
    const user = userEvent.setup();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ThrowButton />);

    await expect(async () => {
      await user.click(screen.getByRole('button', { name: /throw test error/iu }));
    }).rejects.toThrow('Test error triggered by the Throw button');
    consoleSpy.mockRestore();
  });
});
