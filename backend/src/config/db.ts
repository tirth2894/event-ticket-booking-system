import mongoose from 'mongoose';

let listenersRegistered = false;

/**
 * Connects to the configured MongoDB database.
 */
export async function connectDatabase(uri: string): Promise<void> {
  if (!listenersRegistered) {
    listenersRegistered = true;
    mongoose.connection.on('error', (err) => {
      if (process.env.NODE_ENV !== 'test') {
        console.error('MongoDB connection error:', err);
      }
    });
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
}

/**
 * Gracefully disconnects from MongoDB.
 */
export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
