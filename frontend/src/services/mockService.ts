import {
  AuthResponse,
  BookingItem,
  CreateEventPayload,
  EventItem,
  EventSearchFilters,
  LoginPayload,
  RegisterPayload,
  UpdateEventPayload,
  User,
} from '@/types';
import { DEMO_USERS, INITIAL_BOOKINGS, INITIAL_EVENTS } from './mockData';

/**
 * Standalone frontend mock service simulating backend behavior and business rules.
 * Replace calls here with `apiClient` requests during backend integration.
 */
class MockBookingService {
  private users: Array<User & { password: string }> = structuredClone(DEMO_USERS);
  private events: EventItem[] = structuredClone(INITIAL_EVENTS);
  private bookings: BookingItem[] = structuredClone(INITIAL_BOOKINGS);

  private delay(ms = 180): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private toPublicUser(record: User & { password: string }): User {
    return {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
    };
  }

  async login(payload: LoginPayload): Promise<AuthResponse> {
    await this.delay();
    const email = payload.email.trim().toLowerCase();
    const found = this.users.find((u) => u.email.toLowerCase() === email);

    if (!found || found.password !== payload.password) {
      throw new Error('Invalid email or password.');
    }

    const user = this.toPublicUser(found);
    return {
      user,
      token: `mock-jwt-${user.id}`,
    };
  }

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    await this.delay();
    const email = payload.email.trim().toLowerCase();
    if (this.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists.');
    }

    const newUser: User & { password: string } = {
      id: `usr-${Date.now()}`,
      name: payload.name.trim(),
      email,
      password: payload.password,
      role: 'user',
    };

    this.users.push(newUser);
    const user = this.toPublicUser(newUser);

    return {
      user,
      token: `mock-jwt-${user.id}`,
    };
  }

  async getAllEvents(includePast = false): Promise<EventItem[]> {
    await this.delay(120);
    const now = Date.now();
    return this.events
      .filter((event) => includePast || new Date(event.dateTime).getTime() > now)
      .sort(
        (a, b) =>
          new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
      )
      .map((event) => ({ ...event }));
  }

  async searchEvents(filters: EventSearchFilters): Promise<EventItem[]> {
    await this.delay(120);
    const nameTerm = filters.name?.trim().toLowerCase();
    const venueTerm = filters.venue?.trim().toLowerCase();
    const startTs = filters.startDate ? Date.parse(filters.startDate) : null;
    const endTs = filters.endDate
      ? Date.parse(`${filters.endDate}T23:59:59.999`)
      : null;
    const minPrice =
      filters.minPrice !== undefined && filters.minPrice !== ''
        ? Number(filters.minPrice)
        : null;
    const maxPrice =
      filters.maxPrice !== undefined && filters.maxPrice !== ''
        ? Number(filters.maxPrice)
        : null;

    return this.events
      .filter((event) => {
        const eventTs = new Date(event.dateTime).getTime();
        if (eventTs <= Date.now()) {
          return false;
        }
        if (nameTerm && !event.name.toLowerCase().includes(nameTerm)) {
          return false;
        }
        if (venueTerm && !event.venue.toLowerCase().includes(venueTerm)) {
          return false;
        }
        if (
          filters.category &&
          filters.category !== 'all' &&
          event.category !== filters.category
        ) {
          return false;
        }
        if (startTs !== null && !Number.isNaN(startTs) && eventTs < startTs) {
          return false;
        }
        if (endTs !== null && !Number.isNaN(endTs) && eventTs > endTs) {
          return false;
        }
        if (minPrice !== null && !Number.isNaN(minPrice) && event.ticketPrice < minPrice) {
          return false;
        }
        if (maxPrice !== null && !Number.isNaN(maxPrice) && event.ticketPrice > maxPrice) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
      )
      .map((event) => ({ ...event }));
  }

  async createEvent(payload: CreateEventPayload): Promise<EventItem> {
    await this.delay();
    const normalizedCode = payload.eventCode.trim().toLowerCase();
    if (
      this.events.some(
        (evt) => evt.eventCode.trim().toLowerCase() === normalizedCode,
      )
    ) {
      throw new Error(`Event code '${payload.eventCode}' already exists.`);
    }

    const created: EventItem = {
      id: `evt-${Date.now()}`,
      eventCode: payload.eventCode.trim(),
      name: payload.name.trim(),
      venue: payload.venue.trim(),
      category: payload.category,
      dateTime: new Date(payload.dateTime).toISOString(),
      ticketPrice: Number(payload.ticketPrice),
      seatsAvailable: Number(payload.seatsAvailable),
    };

    this.events.push(created);
    return { ...created };
  }

  async updateEvent(
    eventId: string,
    payload: UpdateEventPayload,
  ): Promise<EventItem> {
    await this.delay();
    const index = this.events.findIndex((evt) => evt.id === eventId);
    if (index === -1) {
      throw new Error('Event not found.');
    }

    if (payload.eventCode !== undefined) {
      const normalized = payload.eventCode.trim().toLowerCase();
      const duplicate = this.events.some(
        (evt) =>
          evt.id !== eventId &&
          evt.eventCode.trim().toLowerCase() === normalized,
      );
      if (duplicate) {
        throw new Error(`Event code '${payload.eventCode}' already exists.`);
      }
    }

    const current = this.events[index];
    const updated: EventItem = {
      ...current,
      ...(payload.eventCode !== undefined
        ? { eventCode: payload.eventCode.trim() }
        : {}),
      ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      ...(payload.venue !== undefined ? { venue: payload.venue.trim() } : {}),
      ...(payload.category !== undefined ? { category: payload.category } : {}),
      ...(payload.dateTime !== undefined
        ? { dateTime: new Date(payload.dateTime).toISOString() }
        : {}),
      ...(payload.ticketPrice !== undefined
        ? { ticketPrice: Number(payload.ticketPrice) }
        : {}),
      ...(payload.seatsAvailable !== undefined
        ? { seatsAvailable: Number(payload.seatsAvailable) }
        : {}),
    };

    this.events[index] = updated;
    return { ...updated };
  }

  async deleteEvent(eventId: string): Promise<void> {
    await this.delay();
    const exists = this.events.some((evt) => evt.id === eventId);
    if (!exists) {
      throw new Error('Event not found.');
    }
    this.events = this.events.filter((evt) => evt.id !== eventId);
  }

  async addSeats(eventId: string, seats: number): Promise<EventItem> {
    await this.delay();
    if (!Number.isInteger(seats) || seats < 1) {
      throw new Error('Seats to add must be a whole number of at least 1.');
    }

    const index = this.events.findIndex((evt) => evt.id === eventId);
    if (index === -1) {
      throw new Error('Event not found.');
    }

    this.events[index] = {
      ...this.events[index],
      seatsAvailable: this.events[index].seatsAvailable + seats,
    };

    return { ...this.events[index] };
  }

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingItem> {
    await this.delay();
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new Error('Number of tickets must be a whole number of at least 1.');
    }

    const index = this.events.findIndex((evt) => evt.id === eventId);
    if (index === -1) {
      throw new Error('Event not found.');
    }

    const event = this.events[index];
    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new Error('Cannot book tickets for an event that has already started.');
    }
    if (tickets > event.seatsAvailable) {
      throw new Error(
        `Only ${event.seatsAvailable} seat(s) available for this event.`,
      );
    }

    const updatedEvent: EventItem = {
      ...event,
      seatsAvailable: event.seatsAvailable - tickets,
    };
    this.events[index] = updatedEvent;

    const booking: BookingItem = {
      id: `bkg-${Date.now()}`,
      userId,
      event: { ...updatedEvent },
      tickets,
      totalPrice: Number((event.ticketPrice * tickets).toFixed(2)),
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
    };

    this.bookings.unshift(booking);
    return { ...booking };
  }

  async getMyBookings(userId: string): Promise<BookingItem[]> {
    await this.delay(120);
    return this.bookings
      .filter((b) => b.userId === userId)
      .map((booking) => {
        const liveEvent =
          this.events.find((evt) => evt.id === booking.event.id) ?? booking.event;
        return { ...booking, event: { ...liveEvent } };
      });
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingItem> {
    await this.delay();
    const index = this.bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) {
      throw new Error('Booking not found.');
    }

    const booking = this.bookings[index];
    if (booking.userId !== userId) {
      throw new Error('You can only cancel your own bookings.');
    }
    if (booking.status === 'cancelled') {
      throw new Error('This booking has already been cancelled.');
    }

    const eventIndex = this.events.findIndex((evt) => evt.id === booking.event.id);
    const liveEvent = eventIndex !== -1 ? this.events[eventIndex] : booking.event;

    if (new Date(liveEvent.dateTime).getTime() <= Date.now()) {
      throw new Error('Cannot cancel a booking after the event has started.');
    }

    if (eventIndex !== -1) {
      this.events[eventIndex] = {
        ...this.events[eventIndex],
        seatsAvailable: this.events[eventIndex].seatsAvailable + booking.tickets,
      };
    }

    const updatedBooking: BookingItem = {
      ...booking,
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
      event:
        eventIndex !== -1
          ? { ...this.events[eventIndex] }
          : { ...booking.event },
    };

    this.bookings[index] = updatedBooking;
    return { ...updatedBooking };
  }
}

export const mockBookingService = new MockBookingService();
