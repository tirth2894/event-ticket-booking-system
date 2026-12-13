import {
  AdminStatsResponse,
  AuthResponse,
  BookingItem,
  BookingStatus,
  BookingSummary,
  CreateEventPayload,
  EventBookingsResponse,
  EventItem,
  EventSearchFilters,
  LoginPayload,
  PaginatedBookingsResponse,
  PaginatedResponse,
  PaginationMeta,
  RegisterPayload,
  UpdateEventPayload,
} from '@/types';
import { apiClient } from './api';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  pagination?: PaginationMeta;
  summary?: BookingSummary;
  message?: string;
}

function buildSearchParams(
  filters: EventSearchFilters,
  page?: number,
  limit?: number,
): Record<string, string | number> {
  const params: Record<string, string | number> = {};

  if (filters.name?.trim()) {
    params.name = filters.name.trim();
  }
  if (filters.venue?.trim()) {
    params.venue = filters.venue.trim();
  }
  if (filters.city?.trim()) {
    params.city = filters.city.trim();
  }
  if (filters.state?.trim()) {
    params.state = filters.state.trim();
  }
  if (filters.country?.trim()) {
    params.country = filters.country.trim();
  }
  if (filters.category && filters.category !== 'all') {
    params.category = filters.category;
  }
  if (filters.startDate) {
    const startValue = filters.startDate.includes('T')
      ? filters.startDate
      : `${filters.startDate}T00:00:00.000`;
    params.startDate = new Date(startValue).toISOString();
  }
  if (filters.endDate) {
    const endValue = filters.endDate.includes('T')
      ? filters.endDate
      : `${filters.endDate}T23:59:59.999`;
    params.endDate = new Date(endValue).toISOString();
  }
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    params.minPrice = String(filters.minPrice);
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    params.maxPrice = String(filters.maxPrice);
  }
  if (page !== undefined) {
    params.page = page;
  }
  if (limit !== undefined) {
    params.limit = limit;
  }

  return params;
}

function normalizePagination<T>(
  items: T[],
  pagination?: PaginationMeta,
  fallbackPage = 1,
  fallbackLimit = 10,
): PaginatedResponse<T> {
  return {
    items,
    pagination: pagination ?? {
      page: fallbackPage,
      limit: fallbackLimit,
      total: items.length,
      totalPages: 1,
    },
  };
}

export const bookingService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient.post<ApiEnvelope<AuthResponse>>(
      '/auth/login',
      payload,
    );
    return res.data.data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiClient.post<ApiEnvelope<AuthResponse>>(
      '/auth/register',
      payload,
    );
    return res.data.data;
  },

  async getEventsPaginated(
    options: { includePast?: boolean; page?: number; limit?: number } = {},
  ): Promise<PaginatedResponse<EventItem>> {
    const { includePast = false, page = 1, limit = 6 } = options;
    const res = await apiClient.get<ApiEnvelope<EventItem[]>>('/events', {
      params: {
        ...(includePast ? { includePast: 'true' } : {}),
        page,
        limit,
      },
    });
    return normalizePagination(res.data.data, res.data.pagination, page, limit);
  },

  async searchEventsPaginated(
    filters: EventSearchFilters,
    page = 1,
    limit = 6,
  ): Promise<PaginatedResponse<EventItem>> {
    const res = await apiClient.get<ApiEnvelope<EventItem[]>>(
      '/events/search',
      {
        params: buildSearchParams(filters, page, limit),
      },
    );
    return normalizePagination(res.data.data, res.data.pagination, page, limit);
  },

  async createEvent(payload: CreateEventPayload): Promise<EventItem> {
    const res = await apiClient.post<ApiEnvelope<EventItem>>('/events', payload);
    return res.data.data;
  },

  async updateEvent(
    eventId: string,
    payload: UpdateEventPayload,
  ): Promise<EventItem> {
    const res = await apiClient.put<ApiEnvelope<EventItem>>(
      `/events/${eventId}`,
      payload,
    );
    return res.data.data;
  },

  async deleteEvent(eventId: string): Promise<void> {
    await apiClient.delete(`/events/${eventId}`);
  },

  async addSeats(eventId: string, seats: number): Promise<EventItem> {
    const res = await apiClient.post<ApiEnvelope<EventItem>>(
      `/events/${eventId}/add-seats`,
      { seats },
    );
    return res.data.data;
  },

  async bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
    const res = await apiClient.post<ApiEnvelope<BookingItem>>(
      `/events/${eventId}/book`,
      { tickets },
    );
    return res.data.data;
  },

  async getMyBookingsPaginated(
    page = 1,
    limit = 5,
    status?: BookingStatus,
  ): Promise<PaginatedBookingsResponse> {
    const res = await apiClient.get<ApiEnvelope<BookingItem[]>>(
      '/bookings/me',
      {
        params: {
          page,
          limit,
          ...(status ? { status } : {}),
        },
      },
    );
    const paginated = normalizePagination(
      res.data.data,
      res.data.pagination,
      page,
      limit,
    );
    return {
      ...paginated,
      summary: res.data.summary ?? {
        total: paginated.pagination.total,
        confirmed: res.data.data.filter((b) => b.status === 'confirmed').length,
        cancelled: res.data.data.filter((b) => b.status === 'cancelled').length,
        totalConfirmedSpend: res.data.data
          .filter((b) => b.status === 'confirmed')
          .reduce((sum, b) => sum + b.totalPrice, 0),
      },
    };
  },

  async getAdminStats(): Promise<AdminStatsResponse> {
    const res = await apiClient.get<ApiEnvelope<AdminStatsResponse>>(
      '/events/stats',
    );
    return res.data.data;
  },

  async getEventBookings(eventId: string): Promise<EventBookingsResponse> {
    const res = await apiClient.get<ApiEnvelope<EventBookingsResponse>>(
      `/events/${eventId}/bookings`,
    );
    return res.data.data;
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const res = await apiClient.post<ApiEnvelope<BookingItem>>(
      `/bookings/${bookingId}/cancel`,
    );
    return res.data.data;
  },
};
