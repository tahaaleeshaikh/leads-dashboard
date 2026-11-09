import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Combobox } from './combobox';

function Harness({ allowCustom = true }: { allowCustom?: boolean }) {
  const [value, setValue] = useState('');
  return (
    <>
      <label htmlFor="c">City</label>
      <Combobox id="c" value={value} onChange={setValue} options={['Lahore', 'Karachi', 'Islamabad', 'Lahore Cantt']} allowCustom={allowCustom} />
      <output data-testid="value">{value}</output>
    </>
  );
}

describe('Combobox', () => {
  it('filters options as you type and selects with the mouse', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByRole('combobox', { name: 'City' }), 'lah');
    const options = screen.getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(['Lahore', 'Lahore Cantt']);
    await user.click(options[1]!);
    expect(screen.getByTestId('value')).toHaveTextContent('Lahore Cantt');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('supports the keyboard: arrows, Enter and Escape', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'City' });
    await user.click(input);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByTestId('value')).toHaveTextContent('Karachi');
    await user.click(input);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('accepts free text when custom values are allowed', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByRole('combobox', { name: 'City' }), 'Sialkot');
    expect(screen.getByTestId('value')).toHaveTextContent('Sialkot');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });
});
