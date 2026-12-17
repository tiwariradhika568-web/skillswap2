import mongoose from 'mongoose';
const schema = new mongoose.Schema({
	user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
	day: { type: String, required: true, enum: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'] },
	allDay: { type: Boolean, default: false },
	startTime: { type: String, required: function() { return !this.allDay; }, default: '' },
	endTime: { type: String, required: function() { return !this.allDay; }, default: '' },
	mode: { type: String, required: true, enum: ['ONLINE','OFFLINE'] },
	platform: { type: String, trim: true, maxlength: 100, default: '' },
	address: { type: String, trim: true, maxlength: 180, default: '' }
}, { timestamps: true });
export default mongoose.model('Availability', schema);
