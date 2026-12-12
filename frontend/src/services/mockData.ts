import { BookingItem, EventItem, User } from '@/types';

function offsetHoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export const DEMO_USERS: Array<User & { password: string }> = [
  {
    id: 'usr-member-1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'Password123!',
    role: 'user',
  },
  {
    id: 'usr-admin-1',
    name: 'Morgan Vance',
    email: 'admin@example.com',
    password: 'AdminPassword123!',
    role: 'admin',
  },
];

export const INITIAL_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Midnight Echoes World Tour',
    venue: 'Madison Square Garden, New York',
    category: 'concert',
    dateTime: offsetHoursFromNow(24 * 6),
    ticketPrice: 125,
    seatsAvailable: 48,
  },
  {
    id: 'evt-2',
    eventCode: 'CNF-2026-02',
    name: 'TypeScript & Cloud Summit',
    venue: 'Moscone West, San Francisco',
    category: 'conference',
    dateTime: offsetHoursFromNow(24 * 12),
    ticketPrice: 299,
    seatsAvailable: 5,
  },
  {
    id: 'evt-3',
    eventCode: 'SPT-2026-03',
    name: 'Metropolitan Championship Finals',
    venue: 'United Center, Chicago',
    category: 'sports',
    dateTime: offsetHoursFromNow(24 * 18),
    ticketPrice: 85,
    seatsAvailable: 140,
  },
  {
    id: 'evt-4',
    eventCode: 'THR-2026-04',
    name: 'The Phantom Symphony Revival',
    venue: 'Royal Lyceum Theatre, Boston',
    category: 'theatre',
    dateTime: offsetHoursFromNow(24 * 24),
    ticketPrice: 110,
    seatsAvailable: 0,
  },
  {
    id: 'evt-5',
    eventCode: 'CON-2026-05',
    name: 'Acoustic Sessions Under Glass',
    venue: 'Symphony Hall, Seattle',
    category: 'concert',
    dateTime: offsetHoursFromNow(24 * 31),
    ticketPrice: 65,
    seatsAvailable: 32,
  },
  {
    id: 'evt-6',
    eventCode: 'CNF-2026-06',
    name: 'AI Systems Engineering Forum',
    venue: 'Austin Convention Center, Austin',
    category: 'conference',
    dateTime: offsetHoursFromNow(24 * 40),
    ticketPrice: 195,
    seatsAvailable: 75,
  },
  {
    id: 'evt-past',
    eventCode: 'SPT-2026-00',
    name: 'Pre-Season Exhibition Match',
    venue: 'Barclays Center, Brooklyn',
    category: 'sports',
    dateTime: offsetHoursFromNow(-12),
    ticketPrice: 45,
    seatsAvailable: 18,
  },
];

export const INITIAL_BOOKINGS: BookingItem[] = [
  {
    id: 'bkg-1',
    userId: 'usr-member-1',
    event: INITIAL_EVENTS[0],
    tickets: 2,
    totalPrice: 250,
    bookedAt: offsetHoursFromNow(-36),
    status: 'confirmed',
  },
  {
    id: 'bkg-2',
    userId: 'usr-member-1',
    event: INITIAL_EVENTS[2],
    tickets: 1,
    totalPrice: 85,
    bookedAt: offsetHoursFromNow(-72),
    cancelledAt: offsetHoursFromNow(-48),
    status: 'cancelled',
  },
  {
    id: 'bkg-3',
    userId: 'usr-member-1',
    event: INITIAL_EVENTS[6],
    tickets: 2,
    totalPrice: 90,
    bookedAt: offsetHoursFromNow(-96),
    status: 'confirmed',
  },
];
