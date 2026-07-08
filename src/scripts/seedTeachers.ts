import mongoose from 'mongoose';
import { env } from '../config/env';
import { Teacher } from '../models/Teacher';

const seedTeachers = async (): Promise<void> => {
  try {
    await mongoose.connect(env.mongodbUri);
    console.log('Connected to MongoDB');

    const existingCount = await Teacher.countDocuments();
    if (existingCount > 0) {
      console.log('Teachers already exist, skipping seed');
      await mongoose.disconnect();
      return;
    }

    const teachers = await Teacher.insertMany([
      {
        fullName: 'Dr. Jane Smith',
        email: 'jane.smith@example.com',
        specialization: 'Mathematics',
        experience: 10,
      },
      {
        fullName: 'Prof. John Doe',
        email: 'john.doe@example.com',
        specialization: 'Physics',
        experience: 15,
      },
    ]);

    console.log(`Seeded ${teachers.length} teachers`);
    teachers.forEach((t) => console.log(`  - ${t.fullName} (${t._id})`));

    await mongoose.disconnect();
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedTeachers();
