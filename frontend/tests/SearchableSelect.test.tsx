import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SearchableSelect } from '@/components/SearchableSelect';

function Harness() {
  const [country, setCountry] = useState('');
  return (
    <SearchableSelect
      id="country-select"
      value={country}
      onChange={setCountry}
      options={['India', 'United States', 'United Kingdom', 'Singapore']}
      placeholder="Select country"
      searchPlaceholder="Search country..."
      clearable
    />
  );
}

describe('SearchableSelect', () => {
  it('filters options by search input, selects an option, and clears selection', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByRole('button', { name: /select country/i });
    await user.click(trigger);

    const searchInput = screen.getByPlaceholderText('Search country...');
    await user.type(searchInput, 'king');

    expect(screen.queryByRole('option', { name: 'India' })).not.toBeInTheDocument();
    const ukOption = screen.getByRole('option', { name: 'United Kingdom' });
    await user.click(ukOption);

    expect(screen.getByText('United Kingdom')).toBeInTheDocument();

    const clearBtn = screen.getByRole('button', { name: /clear select country/i });
    await user.click(clearBtn);
    expect(screen.getByText('Select country')).toBeInTheDocument();
  });
});
