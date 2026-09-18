import mongoose from 'mongoose';
export default mongoose.model('Application', new mongoose.Schema({ student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, opportunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity' }, status: { type: String, enum: ['Applied','Shortlisted','Interview','Placed','Rejected'], default: 'Applied' }, note: String }, { timestamps: true }));
