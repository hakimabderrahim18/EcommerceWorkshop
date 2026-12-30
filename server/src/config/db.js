import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('La variable MONGODB_URI est manquante dans .env');
  }
  await mongoose.connect(uri);
  console.log('MongoDB Atlas connecté');
}
