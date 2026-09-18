import mongoose from 'mongoose';

mongoose.set('bufferCommands', false);

export async function connectDB() {
	const uri = process.env.MONGO_URI?.trim();
	if (!uri) throw new Error('MONGO_URI is not set. Add it to server/.env.');
	await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
	console.log('✅ MongoDB connected');
}
