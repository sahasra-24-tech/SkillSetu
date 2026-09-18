import mongoose from 'mongoose';
export default mongoose.model('College', new mongoose.Schema({ name: String, city: String, admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }] }));
