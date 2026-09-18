import mongoose from 'mongoose';
export default mongoose.model('Skill', new mongoose.Schema({ name: { type: String, unique: true }, category: String, resources: [{ title: String, url: String }] }));
