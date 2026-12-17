import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { pageItems, Pagination } from './Pagination.tsx';

describe('pageItems', () => {
  it('lists every page when the range is small', () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
  });

  it('windows around the current page with ellipses for large ranges', () => {
    expect(pageItems(20, 42)).toEqual([1, 'ellipsis', 19, 20, 21, 'ellipsis', 42]);
  });

  it('drops the leading ellipsis near the start', () => {
    expect(pageItems(2, 42)).toEqual([1, 2, 3, 'ellipsis', 42]);
  });

  it('drops the trailing ellipsis near the end', () => {
    expect(pageItems(41, 42)).toEqual([1, 'ellipsis', 40, 41, 42]);
  });
});

describe('Pagination', () => {
  it('marks the current page and reports it to assistive tech', () => {
    render(<Pagination page={2} totalPages={5} onNavigate={() => {}} />);

    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });

  it('disables Prev on the first page and Next on the last', () => {
    const { rerender } = render(<Pagination page={1} totalPages={5} onNavigate={() => {}} />);
    expect(screen.getByRole('button', { name: /prev/iu })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/iu })).toBeEnabled();

    rerender(<Pagination page={5} totalPages={5} onNavigate={() => {}} />);
    expect(screen.getByRole('button', { name: /next/iu })).toBeDisabled();
  });

  it('calls onNavigate with the clicked page number', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Pagination page={3} totalPages={9} onNavigate={onNavigate} />);

    await user.click(screen.getByRole('button', { name: '4' }));
    expect(onNavigate).toHaveBeenCalledWith(4);

    await user.click(screen.getByRole('button', { name: /prev/iu }));
    expect(onNavigate).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole('button', { name: /next/iu }));
    expect(onNavigate).toHaveBeenCalledWith(4);
  });
});
