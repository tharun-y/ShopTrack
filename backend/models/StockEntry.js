import mongoose from 'mongoose';

const stockEntrySchema = new mongoose.Schema(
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
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Please provide product'],
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
    },
    quantity: {
      type: Number,
      required: [true, 'Please provide quantity'],
      min: [0.001, 'Quantity must be greater than 0'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Please provide unit price'],
      min: [0, 'Unit price cannot be negative'],
    },
    additionalCosts: {
      type: Number,
      default: 0,
      min: [0, 'Additional costs cannot be negative'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: [0, 'Amount paid cannot be negative'],
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'partially_paid', 'pending'],
      default: 'pending',
    },
    purchaseDate: {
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

// Calculate total amount before saving
stockEntrySchema.pre('save', function (next) {
  this.totalAmount = (this.quantity * this.unitPrice) + this.additionalCosts;
  
  // Calculate payment status
  if (this.amountPaid >= this.totalAmount) {
    this.paymentStatus = 'paid';
  } else if (this.amountPaid > 0) {
    this.paymentStatus = 'partially_paid';
  } else {
    this.paymentStatus = 'pending';
  }
  
  next();
});

// Indexes for efficient queries
stockEntrySchema.index({ user: 1, purchaseDate: -1 });
stockEntrySchema.index({ user: 1, supplier: 1 });
stockEntrySchema.index({ user: 1, product: 1 });

const StockEntry = mongoose.model('StockEntry', stockEntrySchema);

export default StockEntry;
