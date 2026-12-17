import mongoose from 'mongoose';
const schema = new mongoose.Schema({ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true }, description: { type: String, trim: true, maxlength: 300, default: '' }, experience: { type: String, enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'], default: 'INTERMEDIATE' } }, { timestamps: true });
schema.index({ user: 1, skill: 1 }, { unique: true });
export default mongoose.model('UserSkillOffered', schema);
