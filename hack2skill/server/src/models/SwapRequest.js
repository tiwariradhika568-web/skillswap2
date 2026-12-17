import mongoose from 'mongoose';
const schema=new mongoose.Schema({
  fromUser:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
  toUser:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
  offeredSkill:{type:mongoose.Schema.Types.ObjectId,ref:'Skill',required:true},
  requestedSkill:{type:mongoose.Schema.Types.ObjectId,ref:'Skill',required:true},
  message:{type:String,trim:true,maxlength:1000,default:''},
  status:{type:String,enum:['PENDING','ACCEPTED','REJECTED','CANCELLED','COMPLETED'],default:'PENDING',index:true},
  meeting:{
    roomName: { type: String, trim: true, unique: true, sparse: true },
    videoCreatedAt: { type: Date },
    scheduledFor: { type: Date },
    mode: { type: String, enum: ['ONLINE','OFFLINE'] },
    platform: { type: String, trim: true, maxlength: 100, default: '' },
    location: { type: String, trim: true, maxlength: 250, default: '' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date }
  },
  acceptedAt:Date,
  completedAt:Date
},{timestamps:true});
schema.index({fromUser:1,toUser:1,status:1});
schema.index({ 'meeting.roomName': 1 }, { unique: true, sparse: true });
export default mongoose.model('SwapRequest',schema);
