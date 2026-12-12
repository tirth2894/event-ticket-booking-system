import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { Event, EventCategory } from '../models/Event';

interface SampleEventSeed {
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  category: EventCategory;
  daysFromNow: number;
  ticketPrice: number;
  seatsAvailable: number;
}

const SAMPLE_EVENTS: SampleEventSeed[] = [
  {
    eventCode: 'CON-2026-101',
    name: 'Arijit Singh Symphony Live',
    venue: 'NSCI Dome, Worli',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    category: 'concert',
    daysFromNow: 6,
    ticketPrice: 75,
    seatsAvailable: 120,
  },
  {
    eventCode: 'CNF-2026-102',
    name: 'React & TypeScript India Summit',
    venue: 'Bangalore International Exhibition Centre',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    category: 'conference',
    daysFromNow: 11,
    ticketPrice: 149,
    seatsAvailable: 8,
  },
  {
    eventCode: 'SPT-2026-103',
    name: 'Premier Cricket Night Clash',
    venue: 'Narendra Modi Stadium',
    city: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    category: 'sports',
    daysFromNow: 15,
    ticketPrice: 45,
    seatsAvailable: 350,
  },
  {
    eventCode: 'THR-2026-104',
    name: 'The Mughal Stage Musical',
    venue: 'Kamani Auditorium',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    category: 'theatre',
    daysFromNow: 19,
    ticketPrice: 60,
    seatsAvailable: 0,
  },
  {
    eventCode: 'CON-2026-105',
    name: 'Midnight Echoes World Tour',
    venue: 'Madison Square Garden',
    city: 'New York',
    state: 'New York',
    country: 'United States',
    category: 'concert',
    daysFromNow: 22,
    ticketPrice: 125,
    seatsAvailable: 64,
  },
  {
    eventCode: 'CNF-2026-106',
    name: 'Cloud & Distributed Systems Conf',
    venue: 'Moscone West',
    city: 'San Francisco',
    state: 'California',
    country: 'United States',
    category: 'conference',
    daysFromNow: 26,
    ticketPrice: 299,
    seatsAvailable: 42,
  },
  {
    eventCode: 'SPT-2026-107',
    name: 'Metropolitan Championship Finals',
    venue: 'United Center',
    city: 'Chicago',
    state: 'Illinois',
    country: 'United States',
    category: 'sports',
    daysFromNow: 30,
    ticketPrice: 85,
    seatsAvailable: 140,
  },
  {
    eventCode: 'THR-2026-108',
    name: 'Hamlet at the West End',
    venue: 'Royal Lyceum Theatre',
    city: 'London',
    state: 'England',
    country: 'United Kingdom',
    category: 'theatre',
    daysFromNow: 34,
    ticketPrice: 110,
    seatsAvailable: 28,
  },
  {
    eventCode: 'CON-2026-109',
    name: 'Harbourfront Acoustic Nights',
    venue: 'Esplanade Concert Hall',
    city: 'Singapore',
    state: 'Central Region',
    country: 'Singapore',
    category: 'concert',
    daysFromNow: 38,
    ticketPrice: 90,
    seatsAvailable: 55,
  },
  {
    eventCode: 'CNF-2026-110',
    name: 'Global FinTech & AI Forum',
    venue: 'Dubai World Trade Centre',
    city: 'Dubai',
    state: 'Dubai',
    country: 'United Arab Emirates',
    category: 'conference',
    daysFromNow: 42,
    ticketPrice: 220,
    seatsAvailable: 90,
  },
];

/**
 * Idempotently seeds sample events into MongoDB without creating any user or admin accounts.
 * Usage: npm run seed:events
 */
async function seedEvents(): Promise<void> {
  await connectDatabase(env.mongodbUri);

  try {
    let inserted = 0;
    let skipped = 0;

    for (const item of SAMPLE_EVENTS) {
      const exists = await Event.exists({ eventCode: item.eventCode });
      if (exists) {
        skipped += 1;
        continue;
      }

      const dateTime = new Date(
        Date.now() + item.daysFromNow * 24 * 60 * 60 * 1000,
      );

      await Event.create({
        eventCode: item.eventCode,
        name: item.name,
        venue: item.venue,
        city: item.city,
        state: item.state,
        country: item.country,
        category: item.category,
        dateTime,
        ticketPrice: item.ticketPrice,
        seatsAvailable: item.seatsAvailable,
      });
      inserted += 1;
    }

    console.log(
      `Sample events seed complete: ${inserted} inserted, ${skipped} skipped (already present).`,
    );
  } finally {
    await disconnectDatabase();
  }
}

void seedEvents().catch((error) => {
  console.error('Failed to seed sample events:', error);
  process.exit(1);
});
