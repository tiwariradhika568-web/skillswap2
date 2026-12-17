import mongoose from 'mongoose';
const schema = new mongoose.Schema({ name: { type: String, required: true, trim: true, unique: true, maxlength: 60 }, description: { type: String, trim: true, maxlength: 300, default: '' } }, { timestamps: true });
export default mongoose.model('Skill', schema);
