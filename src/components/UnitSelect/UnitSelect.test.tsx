import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UnitSelect } from './UnitSelect.tsx';

describe('UnitSelect', () => {
  it('marks the current units as checked', () => {
    render(<UnitSelect value="metric" onChange={() => {}} />);
    expect(screen.getByRole('radio', { name: '°C' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '°F' })).not.toBeChecked();
  });

  it('reports imperial when the user picks °F', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<UnitSelect value="metric" onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: '°F' }));
    expect(onChange).toHaveBeenCalledWith('imperial');
  });

  it('reports metric when the user picks °C', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<UnitSelect value="imperial" onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: '°C' }));
    expect(onChange).toHaveBeenCalledWith('metric');
  });
});
