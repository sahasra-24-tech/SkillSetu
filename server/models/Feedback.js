import mongoose from 'mongoose';
export default mongoose.model('Feedback', new mongoose.Schema({ recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, opportunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity' }, ratings: [{ skill: String, score: Number }], comment: String }, { timestamps: true }));
