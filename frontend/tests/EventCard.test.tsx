import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventCard } from '@/components/EventCard';
import { EventItem } from '@/types';

const baseEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-2026-01',
  name: 'Midnight Echoes Tour',
  venue: 'NSCI Dome',
  city: 'Mumbai',
  state: 'Maharashtra',
  country: 'India',
  category: 'concert',
  dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 75,
  seatsAvailable: 25,
};

describe('EventCard', () => {
  it('renders event metadata, location, and triggers onBook for available events', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(<EventCard event={baseEvent} onBook={onBook} />);

    expect(screen.getByText('Midnight Echoes Tour')).toBeInTheDocument();
    expect(screen.getByText('CON-2026-01')).toBeInTheDocument();
    expect(screen.getByText('NSCI Dome')).toBeInTheDocument();
    expect(screen.getByText('Mumbai, Maharashtra, India')).toBeInTheDocument();
    expect(screen.getByText('$75.00')).toBeInTheDocument();

    const bookButton = screen.getByRole('button', { name: /book tickets/i });
    expect(bookButton).toBeEnabled();

    await user.click(bookButton);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables booking button when event is sold out', () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        onBook={vi.fn()}
      />,
    );

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it('disables booking button when event has already started', () => {
    render(
      <EventCard
        event={{
          ...baseEvent,
          dateTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        }}
        onBook={vi.fn()}
      />,
    );

    const button = screen.getByRole('button', { name: /event started/i });
    expect(button).toBeDisabled();
  });
});
