import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    referenceNumber: {
      type: String,
      required: true,
      unique: true,
    },
    type: {
      type: String,
      enum: ['received', 'paid'],
      required: [true, 'Please specify payment type'],
    },
    relatedTransaction: {
      model: {
        type: String,
        enum: ['Sale', 'StockEntry'],
      },
      id: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'relatedTransaction.model',
      },
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
    },
    amount: {
      type: Number,
      required: [true, 'Please provide amount'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'bank_transfer', 'card', 'other'],
      required: [true, 'Please provide payment method'],
      default: 'cash',
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
paymentSchema.index({ user: 1, paymentDate: -1 });
paymentSchema.index({ user: 1, type: 1 });
paymentSchema.index({ user: 1, customer: 1 });
paymentSchema.index({ user: 1, supplier: 1 });

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
