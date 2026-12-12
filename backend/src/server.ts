import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';

async function startServer(): Promise<void> {
  try {
    await connectDatabase(env.mongodbUri);
    console.log('Connected to MongoDB');

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`Server listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

void startServer();
