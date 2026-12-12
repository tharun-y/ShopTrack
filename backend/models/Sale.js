import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema(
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
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    quantity: {
      type: Number,
      required: [true, 'Please provide quantity'],
      min: [0.001, 'Quantity must be greater than 0'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Please provide selling price'],
      min: [0, 'Selling price cannot be negative'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountReceived: {
      type: Number,
      default: 0,
      min: [0, 'Amount received cannot be negative'],
    },
    costOfGoodsSold: {
      type: Number,
      required: true,
      min: 0,
    },
    grossProfit: {
      type: Number,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'partially_paid', 'pending'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'bank_transfer', 'card', 'other'],
      default: 'cash',
    },
    saleDate: {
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

// Calculate amounts before saving
saleSchema.pre('save', function (next) {
  this.totalAmount = this.quantity * this.unitPrice;
  this.grossProfit = this.totalAmount - this.costOfGoodsSold;
  
  // Calculate payment status
  if (this.amountReceived >= this.totalAmount) {
    this.paymentStatus = 'paid';
  } else if (this.amountReceived > 0) {
    this.paymentStatus = 'partially_paid';
  } else {
    this.paymentStatus = 'pending';
  }
  
  next();
});

// Indexes for efficient queries
saleSchema.index({ user: 1, saleDate: -1 });
saleSchema.index({ user: 1, customer: 1 });
saleSchema.index({ user: 1, product: 1 });

const Sale = mongoose.model('Sale', saleSchema);

export default Sale;
