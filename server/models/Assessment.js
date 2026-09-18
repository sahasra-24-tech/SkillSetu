import mongoose from 'mongoose';
export default mongoose.model('Assessment', new mongoose.Schema({ student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, skill: String, score: Number, questions: [{ prompt: String, answer: String, correct: Boolean }] }, { timestamps: true }));
