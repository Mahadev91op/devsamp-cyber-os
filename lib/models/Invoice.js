import mongoose from 'mongoose';

const InvoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    index: true,
  },
  customerName: {
    type: String,
    required: true,
  },
  customerMobile: {
    type: String,
    required: true,
  },
  items: [
    {
      serviceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
      },
      name: {
        type: String,
        required: true,
      },
      qty: {
        type: Number,
        default: 1,
      },
      charges: {
        type: Number,
        required: true,
      },
      tax: {
        type: Number,
        default: 0,
      },
    },
  ],
  subtotal: {
    type: Number,
    required: true,
  },
  tax: {
    type: Number,
    required: true,
    default: 0,
  },
  total: {
    type: Number,
    required: true,
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'upi', 'bank_transfer'],
    default: 'cash',
  },
  paymentStatus: {
    type: String,
    enum: ['paid', 'pending'],
    default: 'paid',
  },
  operatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

export default mongoose.models.Invoice || mongoose.model('Invoice', InvoiceSchema);
