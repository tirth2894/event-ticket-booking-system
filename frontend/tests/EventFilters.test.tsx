import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EventFilters } from '@/components/EventFilters';
import { EventSearchFilters } from '@/types';

const INITIAL: EventSearchFilters = {
  name: '',
  venue: '',
  city: '',
  state: '',
  country: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function FilterHarness() {
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL);
  return (
    <div>
      <EventFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL)}
      />
      <pre data-testid="filter-state">{JSON.stringify(filters)}</pre>
    </div>
  );
}

describe('EventFilters', () => {
  it('switches category tabs, toggles advanced filters, and resets state', async () => {
    const user = userEvent.setup();
    render(<FilterHarness />);

    expect(screen.queryByLabelText('City')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Concert' }));
    expect(screen.getByTestId('filter-state')).toHaveTextContent(
      '"category":"concert"',
    );

    await user.click(screen.getByRole('button', { name: /filters/i }));
    const cityInput = screen.getByLabelText('City');
    await user.type(cityInput, 'Mumbai');

    expect(screen.getByTestId('filter-state')).toHaveTextContent(
      '"city":"Mumbai"',
    );

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(screen.getByTestId('filter-state')).toHaveTextContent(
      '"category":"all"',
    );
    expect(screen.getByTestId('filter-state')).toHaveTextContent('"city":""');
  });
});
