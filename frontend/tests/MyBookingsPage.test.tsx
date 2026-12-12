import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { MyBookingsPage } from '@/pages/MyBookingsPage';
import { bookingService } from '@/services/bookingService';
import { BookingItem } from '@/types';

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,MOCK_QR'),
  },
}));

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

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const confirmedBooking: BookingItem = {
  id: 'bkg-101',
  user: 'usr-1',
  event: {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Symphony Live',
    venue: 'NSCI Dome',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 75,
    seatsAvailable: 20,
  },
  tickets: 2,
  totalPrice: 150,
  bookedAt: new Date().toISOString(),
  status: 'confirmed',
};

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 'usr-1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
      }),
    );
    localStorage.setItem('token', 'mock-token');
  });

  it('renders status filter tabs, opens QR pass modal, and cancels booking', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getMyBookingsPaginated).mockResolvedValue({
      items: [confirmedBooking],
      pagination: { page: 1, limit: 5, total: 1, totalPages: 1 },
      summary: {
        total: 2,
        confirmed: 1,
        cancelled: 1,
        totalConfirmedSpend: 150,
      },
    });
    vi.mocked(bookingService.cancelBooking).mockResolvedValue({
      ...confirmedBooking,
      status: 'cancelled',
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <MyBookingsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Symphony Live');

    // Switch status filter tab to Cancelled
    await user.click(screen.getByRole('tab', { name: /cancelled \(1\)/i }));
    await waitFor(() => {
      expect(bookingService.getMyBookingsPaginated).toHaveBeenCalledWith(
        1,
        5,
        'cancelled',
      );
    });

    // Switch back to All and open E-Ticket QR Pass modal
    await user.click(screen.getByRole('tab', { name: /all \(2\)/i }));
    await user.click(screen.getByRole('button', { name: /view pass/i }));
    expect(await screen.findByText('StagePass E-Ticket')).toBeInTheDocument();
    expect(
      await screen.findByAltText('QR code for booking bkg-101'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^done$/i }));

    // Cancel booking flow
    await user.click(screen.getByRole('button', { name: /cancel pass/i }));
    await user.click(
      screen.getByRole('button', { name: /confirm cancellation/i }),
    );

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('bkg-101');
    });
  });
});
