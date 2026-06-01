import mongoose from 'mongoose';

const PCSessionSchema = new mongoose.Schema({
  pcNumber: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['idle', 'working'],
    default: 'idle',
  },
  activeWork: {
    type: String,
    default: '',
  },
  operatorName: {
    type: String,
    default: '',
  },
  lastActive: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.PCSession || mongoose.model('PCSession', PCSessionSchema);
