import mongoose from 'mongoose';
const schema = new mongoose.Schema({ name: { type: String, required: true }, email: { type: String, unique: true, required: true }, password: { type: String, required: true }, role: { type: String, enum: ['student','college','recruiter'], required: true }, college: { type: mongoose.Schema.Types.ObjectId, ref: 'College' }, preferences: { location: String, domain: String } }, { timestamps: true });
export default mongoose.model('User', schema);
