import mongoose from 'mongoose';
import app from './app';
import { env } from './config/env';

const startServer = async (): Promise<void> => {
  try {
    await mongoose.connect(env.mongodbUri);
    console.log('Connected to MongoDB');

    app.listen(env.port, () => {
      console.log(`Server running on port ${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
