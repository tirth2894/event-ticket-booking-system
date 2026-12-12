import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BookTicketsDialog } from '@/components/BookTicketsDialog';
import { EventItem } from '@/types';

const sampleEvent: EventItem = {
  id: 'evt-book-1',
  eventCode: 'SPT-101',
  name: 'Championship Finals',
  venue: 'United Center',
  city: 'Chicago',
  state: 'Illinois',
  country: 'United States',
  category: 'sports',
  dateTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 60,
  seatsAvailable: 5,
};

describe('BookTicketsDialog', () => {
  it('updates total price as ticket quantity changes and submits booking', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();

    render(
      <BookTicketsDialog
        event={sampleEvent}
        open
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('Chicago, Illinois, United States')).toBeInTheDocument();
    expect(screen.getAllByText('$60.00')).toHaveLength(2);

    const increaseBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(increaseBtn);
    await user.click(increaseBtn);

    expect(screen.getByText('$180.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('evt-book-1', 3);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
