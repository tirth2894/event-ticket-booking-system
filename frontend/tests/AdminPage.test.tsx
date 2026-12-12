import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { AdminPage } from '@/pages/AdminPage';
import { bookingService } from '@/services/bookingService';
import { EventItem } from '@/types';

vi.mock('@/services/bookingService', () => ({
  bookingService: {
    login: vi.fn(),
    register: vi.fn(),
    getEventsPaginated: vi.fn(),
    searchEventsPaginated: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
    bookTickets: vi.fn(),
    getMyBookingsPaginated: vi.fn(),
    cancelBooking: vi.fn(),
    getAdminStats: vi.fn(),
    getEventBookings: vi.fn(),
  },
}));

const sampleEvent: EventItem = {
  id: 'evt-adm-1',
  eventCode: 'CNF-2026',
  name: 'Cloud Summit',
  venue: 'Moscone West',
  city: 'San Francisco',
  state: 'California',
  country: 'United States',
  category: 'conference',
  dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 200,
  seatsAvailable: 40,
};

describe('AdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 'adm-1',
        name: 'Admin',
        email: 'admin@example.com',
        role: 'admin',
      }),
    );
    localStorage.setItem('token', 'mock-admin-token');

    vi.mocked(bookingService.getEventsPaginated).mockResolvedValue({
      items: [sampleEvent],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });
    vi.mocked(bookingService.getAdminStats).mockResolvedValue({
      totals: {
        totalEvents: 1,
        upcomingEvents: 1,
        openSeats: 40,
        soldOutUpcoming: 0,
        totalTicketsSold: 5,
        totalRevenue: 1000,
      },
      perEvent: {
        'evt-adm-1': {
          ticketsSold: 5,
          bookingsCount: 2,
          totalRevenue: 1000,
        },
      },
    });
  });

  it('displays revenue KPIs, opens sales dialog, and surfaces delete guard errors', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getEventBookings).mockResolvedValue({
      event: sampleEvent,
      summary: {
        ticketsSold: 5,
        confirmedBookingsCount: 2,
        cancelledBookingsCount: 0,
        totalRevenue: 1000,
      },
      bookings: [
        {
          id: 'b-1',
          user: { name: 'Bob', email: 'bob@example.com' },
          tickets: 5,
          totalPrice: 1000,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
        },
      ],
    });
    vi.mocked(bookingService.deleteEvent).mockRejectedValue(
      new Error('Cannot delete an event with active confirmed bookings'),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Total Revenue')).toBeInTheDocument();
    expect(screen.getAllByText('$1,000.00').length).toBeGreaterThan(0);

    // Open Sales dialog
    const salesButtons = screen.getAllByRole('button', { name: /sales/i });
    await user.click(salesButtons[0]);

    expect(await screen.findByText('Bob')).toBeInTheDocument();
    expect(screen.getByText(/2 active/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /^close$/i })[0]);

    // Trigger safe deletion error display
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);
    await user.click(screen.getByRole('button', { name: /delete event/i }));

    await waitFor(() => {
      expect(
        screen.getByText(
          'Cannot delete an event with active confirmed bookings',
        ),
      ).toBeInTheDocument();
    });
  });
});
