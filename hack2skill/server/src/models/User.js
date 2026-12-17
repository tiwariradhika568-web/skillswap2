import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password: { type: String, required: true, minlength: 6, select: false },
  location: { type: String, trim: true, maxlength: 120, default: '' },
  profilePhoto: { type: String, trim: true, default: '' },
  isPublic: { type: Boolean, default: true, index: true },
  userType: { type: String, enum: ['STUDENT', 'FACULTY', 'OTHER'], default: 'STUDENT', index: true },
  occupation: { type: String, trim: true, maxlength: 120, default: '' },
  role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' },
  isBanned: { type: Boolean, default: false }
}, { timestamps: true, toJSON: { transform: (_, ret) => { delete ret.password; return ret; } } });
userSchema.pre('save', async function(next) { if (!this.isModified('password')) return next(); this.password = await bcrypt.hash(this.password, 12); next(); });
userSchema.methods.comparePassword = function(value) { return bcrypt.compare(value, this.password); };
export default mongoose.model('User', userSchema);
