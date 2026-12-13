export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  country?: string;
  role: UserRole;
}

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  city?: string;
  state?: string;
  country?: string;
  category?: EventCategory | 'all';
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingItem {
  id: string;
  user: string;
  event: EventItem | null;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  cancelledAt?: string;
  status: BookingStatus;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  country?: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface BookingSummary {
  total: number;
  confirmed: number;
  cancelled: number;
  totalConfirmedSpend: number;
}

export interface PaginatedBookingsResponse extends PaginatedResponse<BookingItem> {
  summary: BookingSummary;
}

export interface EventSalesStats {
  ticketsSold: number;
  bookingsCount: number;
  totalRevenue: number;
}

export interface AdminStatsResponse {
  totals: {
    totalEvents: number;
    upcomingEvents: number;
    openSeats: number;
    soldOutUpcoming: number;
    totalTicketsSold: number;
    totalRevenue: number;
  };
  perEvent: Record<string, EventSalesStats>;
}

export interface EventAttendeeBooking {
  id: string;
  user: {
    id?: string;
    name: string;
    email: string;
    phone?: string;
  } | null;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  cancelledAt?: string;
  status: BookingStatus;
}

export interface EventBookingsResponse {
  event: EventItem;
  summary: {
    ticketsSold: number;
    confirmedBookingsCount: number;
    cancelledBookingsCount: number;
    totalRevenue: number;
  };
  bookings: EventAttendeeBooking[];
}
