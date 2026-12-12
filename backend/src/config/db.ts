import mongoose from 'mongoose';

/**
 * Connects to the configured MongoDB database.
 */
export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri);
}

/**
 * Gracefully disconnects from MongoDB.
 */
export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
