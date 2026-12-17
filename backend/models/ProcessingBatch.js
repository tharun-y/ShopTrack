import mongoose from 'mongoose';

const processingBatchSchema = new mongoose.Schema(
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
    rawProduct: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Please select a raw material product'],
    },
    rawQuantity: {
      type: Number,
      required: [true, 'Please provide raw material quantity'],
      min: [0.001, 'Raw quantity must be greater than 0'],
    },
    rawUnitCost: {
      type: Number,
      required: [true, 'Please provide raw material unit cost'],
      min: [0, 'Raw unit cost cannot be negative'],
    },
    totalRawCost: {
      type: Number,
      required: true,
      min: 0,
    },
    outputProduct: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Please select an outcome product'],
    },
    outputQuantity: {
      type: Number,
      required: [true, 'Please provide outcome quantity'],
      min: [0.001, 'Outcome quantity must be greater than 0'],
    },
    yieldPercentage: {
      type: Number,
      default: 0,
      min: 0,
    },
    baseCostPerUnit: {
      type: Number,
      required: true,
      min: 0,
    },
    labourCharges: {
      type: Number,
      default: 0,
      min: [0, 'Labour charges cannot be negative'],
    },
    otherCharges: {
      type: Number,
      default: 0,
      min: [0, 'Other charges cannot be negative'],
    },
    byProductValue: {
      type: Number,
      default: 0,
      min: [0, 'By-product value cannot be negative'],
    },
    totalProductionCost: {
      type: Number,
      required: true,
      min: 0,
    },
    finalCostPerUnit: {
      type: Number,
      required: true,
      min: 0,
    },
    profitMarginPercent: {
      type: Number,
      default: 0,
      min: 0,
    },
    finalSellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    processingDate: {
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

processingBatchSchema.index({ user: 1, processingDate: -1 });
processingBatchSchema.index({ user: 1, rawProduct: 1 });
processingBatchSchema.index({ user: 1, outputProduct: 1 });

const ProcessingBatch = mongoose.model('ProcessingBatch', processingBatchSchema);

export default ProcessingBatch;
