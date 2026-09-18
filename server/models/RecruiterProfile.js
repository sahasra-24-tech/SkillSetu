import mongoose from 'mongoose';
const schema = new mongoose.Schema({ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, required: true }, company: { type: String, required: true }, website: String, verified: { type: Boolean, default: false } }, { timestamps: true });
export default mongoose.model('RecruiterProfile', schema);
