import mongoose from 'mongoose';
import StockEntry from '../models/StockEntry.js';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import { generateLoadReference } from '../utils/generateReference.js';
import { calculateWeightedAverageCost } from '../utils/calculations.js';

/**
 * @desc    Get all stock entries
 * @route   GET /api/stock
 * @access  Private
 */
export const getStockEntries = async (req, res) => {
  try {
    const { search, supplier, product, paymentStatus, startDate, endDate } = req.query;
    
    const query = { user: req.user._id };
    
    // Search by reference number
    if (search) {
      query.referenceNumber = { $regex: search, $options: 'i' };
    }
    
    // Filter by supplier
    if (supplier) {
      query.supplier = supplier;
    }
    
    // Filter by product
    if (product) {
      query.product = product;
    }
    
    // Filter by payment status
    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }
    
    // Filter by date range
    if (startDate && endDate) {
      query.purchaseDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }
    
    const stockEntries = await StockEntry.find(query)
      .populate('product', 'name code unit')
      .populate('supplier', 'name phone')
      .sort({ purchaseDate: -1 });
    
    res.status(200).json({
      success: true,
      count: stockEntries.length,
      stockEntries,
    });
  } catch (error) {
    console.error('Get stock entries error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching stock entries',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single stock entry
 * @route   GET /api/stock/:id
 * @access  Private
 */
export const getStockEntry = async (req, res) => {
  try {
    const stockEntry = await StockEntry.findOne({
      _id: req.params.id,
      user: req.user._id,
    })
      .populate('product')
      .populate('supplier');
    
    if (!stockEntry) {
      return res.status(404).json({
        success: false,
        message: 'Stock entry not found',
      });
    }
    
    res.status(200).json({
      success: true,
      stockEntry,
    });
  } catch (error) {
    console.error('Get stock entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching stock entry',
      error: error.message,
    });
  }
};

/**
 * @desc    Create stock entry (incoming load)
 * @route   POST /api/stock
 * @access  Private
 */
export const createStockEntry = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const {
      product: productId,
      supplier,
      quantity,
      unitPrice,
      additionalCosts,
      amountPaid,
      purchaseDate,
      notes,
    } = req.body;

    const qty = Number(quantity);
    const price = Number(unitPrice);
    const extraCosts = Number(additionalCosts || 0);
    const paid = Number(amountPaid || 0);
    const supplierId = supplier || undefined;
    
    // Verify product exists and belongs to user
    const product = await Product.findOne({
      _id: productId,
      user: req.user._id,
    }).session(session);
    
    if (!product) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    
    // Generate reference number
    const referenceNumber = generateLoadReference();
    
    // Calculate total amount
    const totalAmount = (qty * price) + extraCosts;
    
    // Create stock entry
    const stockEntry = await StockEntry.create([{
      user: req.user._id,
      referenceNumber,
      product: productId,
      supplier: supplierId,
      quantity: qty,
      unitPrice: price,
      additionalCosts: extraCosts,
      totalAmount,
      amountPaid: paid,
      purchaseDate: purchaseDate || Date.now(),
      notes,
    }], { session });
    
    // Calculate effective unit cost including additional costs
    const effectiveUnitCost = totalAmount / qty;
    
    // Update product: quantity and weighted average cost
    const newAverageCost = calculateWeightedAverageCost(
      product.availableQuantity,
      product.averageCost,
      qty,
      effectiveUnitCost
    );
    
    product.availableQuantity += qty;
    product.averageCost = newAverageCost;
    await product.save({ session });
    
    // Record stock movement
    await StockMovement.create([{
      user: req.user._id,
      product: productId,
      type: 'purchase',
      quantity: qty,
      referenceType: 'StockEntry',
      referenceId: stockEntry[0]._id,
      date: purchaseDate || Date.now(),
      notes: `Purchase: ${referenceNumber}`,
    }], { session });
    
    await session.commitTransaction();
    
    res.status(201).json({
      success: true,
      message: 'Stock entry created successfully',
      stockEntry: stockEntry[0],
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Create stock entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating stock entry',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

/**
 * @desc    Update stock entry
 * @route   PUT /api/stock/:id
 * @access  Private
 */
export const updateStockEntry = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const stockEntry = await StockEntry.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).session(session);
    
    if (!stockEntry) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Stock entry not found',
      });
    }
    
    const product = await Product.findOne({
      _id: stockEntry.product,
      user: req.user._id,
    }).session(session);
    
    if (!product) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    
    // Store old values
    const oldQuantity = stockEntry.quantity;
    const oldEffectiveUnitCost = stockEntry.totalAmount / stockEntry.quantity;
    
    // Update fields
    const {
      supplier,
      quantity,
      unitPrice,
      additionalCosts,
      amountPaid,
      purchaseDate,
      notes,
    } = req.body;
    
    if (supplier !== undefined) stockEntry.supplier = supplier || undefined;
    if (quantity !== undefined) stockEntry.quantity = Number(quantity);
    if (unitPrice !== undefined) stockEntry.unitPrice = Number(unitPrice);
    if (additionalCosts !== undefined) stockEntry.additionalCosts = Number(additionalCosts);
    if (amountPaid !== undefined) stockEntry.amountPaid = Number(amountPaid);
    if (purchaseDate !== undefined) stockEntry.purchaseDate = purchaseDate;
    if (notes !== undefined) stockEntry.notes = notes;
    
    // Recalculate total
    stockEntry.totalAmount = (stockEntry.quantity * stockEntry.unitPrice) + stockEntry.additionalCosts;
    
    await stockEntry.save({ session });
    
    // Reverse old stock movement
    product.availableQuantity -= oldQuantity;
    
    // Apply new stock movement
    const newEffectiveUnitCost = stockEntry.totalAmount / stockEntry.quantity;
    product.availableQuantity += stockEntry.quantity;
    
    // Recalculate average cost (simplified - in production, consider more sophisticated methods)
    if (product.availableQuantity > 0) {
      product.averageCost = newEffectiveUnitCost;
    }
    
    await product.save({ session });
    
    await session.commitTransaction();
    
    res.status(200).json({
      success: true,
      message: 'Stock entry updated successfully',
      stockEntry,
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Update stock entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating stock entry',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

/**
 * @desc    Delete stock entry
 * @route   DELETE /api/stock/:id
 * @access  Private
 */
export const deleteStockEntry = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const stockEntry = await StockEntry.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).session(session);
    
    if (!stockEntry) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Stock entry not found',
      });
    }
    
    const product = await Product.findOne({
      _id: stockEntry.product,
      user: req.user._id,
    }).session(session);
    
    if (!product) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    
    // Check if there's enough stock to reverse
    if (product.availableQuantity < stockEntry.quantity) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Cannot delete: insufficient stock to reverse this entry',
      });
    }
    
    // Reverse stock quantity
    product.availableQuantity -= stockEntry.quantity;
    await product.save({ session });
    
    // Delete associated stock movement
    await StockMovement.deleteMany({
      user: req.user._id,
      referenceType: 'StockEntry',
      referenceId: stockEntry._id,
    }).session(session);
    
    // Delete stock entry
    await stockEntry.deleteOne({ session });
    
    await session.commitTransaction();
    
    res.status(200).json({
      success: true,
      message: 'Stock entry deleted successfully',
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Delete stock entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting stock entry',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};
