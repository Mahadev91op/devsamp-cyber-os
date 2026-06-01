import mongoose from 'mongoose';

const ServiceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  category: {
    type: String,
    enum: ['government', 'travel', 'education', 'utility', 'print_center', 'custom'],
    default: 'custom',
    index: true,
  },
  baseCharges: {
    type: Number,
    required: true,
    default: 0,
  },
  govtFees: {
    type: Number,
    required: true,
    default: 0,
  },
  requiredDocuments: {
    type: [String],
    default: [],
  },
  active: {
    type: Boolean,
    default: true,
  },
  isFavorite: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Service || mongoose.model('Service', ServiceSchema);
