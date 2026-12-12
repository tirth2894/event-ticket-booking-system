import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';

/**
 * CLI script to securely bootstrap an administrator account without exposing public admin registration.
 * Usage: ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=StrongPassword123! npm run seed:admin
 */
async function seedAdmin(): Promise<void> {
  const name = process.env.ADMIN_NAME || 'System Admin';
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 8) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters) environment variables are required.',
    );
  }

  await connectDatabase(env.mongodbUri);

  try {
    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        await existing.save();
        console.log(`Promoted existing user '${email}' to admin.`);
      } else {
        console.log(`Admin user '${email}' already exists.`);
      }
      return;
    }

    await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'admin',
    });

    console.log(`Created admin user '${email}'.`);
  } finally {
    await disconnectDatabase();
  }
}

void seedAdmin().catch((error) => {
  console.error('Failed to seed admin:', error);
  process.exit(1);
});
