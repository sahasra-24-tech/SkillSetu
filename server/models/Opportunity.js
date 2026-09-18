import mongoose from 'mongoose';
export default mongoose.model('Opportunity', new mongoose.Schema({ recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, title: String, company: String, description: String, location: String, domain: String, type: { type: String, default: 'Internship' }, requiredSkills: [{ name: String, proficiency: Number }], deadline: Date }, { timestamps: true }));
