import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Please provide product name'],
      trim: true,
    },
    code: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Please provide product category'],
      trim: true,
    },
    unit: {
      type: String,
      required: [true, 'Please provide unit of measurement'],
      enum: ['piece', 'kg', 'gram', 'litre', 'ml', 'box', 'bag', 'dozen', 'meter', 'other'],
      default: 'piece',
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Please provide purchase price'],
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Please provide selling price'],
      min: 0,
    },
    availableQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    minimumStockLevel: {
      type: Number,
      default: 0,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user-specific queries
productSchema.index({ user: 1, name: 1 });
productSchema.index({ user: 1, category: 1 });

const Product = mongoose.model('Product', productSchema);

export default Product;
