import mongoose from 'mongoose';
import Sale from '../models/Sale.js';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import { generateSaleReference } from '../utils/generateReference.js';
import { calculateCOGS } from '../utils/calculations.js';

/**
 * @desc    Get all sales
 * @route   GET /api/sales
 * @access  Private
 */
export const getSales = async (req, res) => {
  try {
    const { search, customer, product, paymentStatus, startDate, endDate } = req.query;
    
    const query = { user: req.user._id };
    
    // Search by reference number
    if (search) {
      query.referenceNumber = { $regex: search, $options: 'i' };
    }
    
    // Filter by customer
    if (customer) {
      query.customer = customer;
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
      query.saleDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }
    
    const sales = await Sale.find(query)
      .populate('product', 'name code unit')
      .populate('customer', 'name phone')
      .sort({ saleDate: -1 });
    
    res.status(200).json({
      success: true,
      count: sales.length,
      sales,
    });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sales',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single sale
 * @route   GET /api/sales/:id
 * @access  Private
 */
export const getSale = async (req, res) => {
  try {
    const sale = await Sale.findOne({
      _id: req.params.id,
      user: req.user._id,
    })
      .populate('product')
      .populate('customer');
    
    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }
    
    res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    console.error('Get sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sale',
      error: error.message,
    });
  }
};

/**
 * @desc    Create sale
 * @route   POST /api/sales
 * @access  Private
 */
export const createSale = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const {
      product: productId,
      customer,
      quantity,
      unitPrice,
      amountReceived,
      paymentMethod,
      saleDate,
      notes,
    } = req.body;

    const qty = Number(quantity);
    const price = Number(unitPrice);
    const received = Number(amountReceived || 0);
    const customerId = customer || undefined;
    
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
    
    // Check available stock
    if (product.availableQuantity < qty) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${product.availableQuantity} ${product.unit}`,
      });
    }
    
    // Generate reference number
    const referenceNumber = generateSaleReference();
    
    // Calculate COGS using current average cost
    const costOfGoodsSold = calculateCOGS(qty, product.averageCost);
    
    // Calculate total amount
    const totalAmount = qty * price;
    
    // Create sale
    const sale = await Sale.create([{
      user: req.user._id,
      referenceNumber,
      product: productId,
      customer: customerId,
      quantity: qty,
      unitPrice: price,
      totalAmount,
      amountReceived: received,
      costOfGoodsSold,
      grossProfit: totalAmount - costOfGoodsSold,
      paymentMethod: paymentMethod || 'cash',
      saleDate: saleDate || Date.now(),
      notes,
    }], { session });
    
    // Update product quantity
    product.availableQuantity -= qty;
    await product.save({ session });
    
    // Record stock movement
    await StockMovement.create([{
      user: req.user._id,
      product: productId,
      type: 'sale',
      quantity: -qty, // Negative for reduction
      referenceType: 'Sale',
      referenceId: sale[0]._id,
      date: saleDate || Date.now(),
      notes: `Sale: ${referenceNumber}`,
    }], { session });
    
    await session.commitTransaction();
    
    res.status(201).json({
      success: true,
      message: 'Sale created successfully',
      sale: sale[0],
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Create sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating sale',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

/**
 * @desc    Update sale
 * @route   PUT /api/sales/:id
 * @access  Private
 */
export const updateSale = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const sale = await Sale.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).session(session);
    
    if (!sale) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }
    
    const product = await Product.findOne({
      _id: sale.product,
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
    const oldQuantity = sale.quantity;
    
    // Update fields
    const {
      customer,
      quantity,
      unitPrice,
      amountReceived,
      paymentMethod,
      saleDate,
      notes,
    } = req.body;
    
    // Reverse old quantity
    product.availableQuantity += oldQuantity;
    
    // Apply new quantity if changed
    const newQuantity = quantity !== undefined ? Number(quantity) : sale.quantity;
    
    // Check if new quantity is available
    if (product.availableQuantity < newQuantity) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${product.availableQuantity} ${product.unit}`,
      });
    }
    
    if (customer !== undefined) sale.customer = customer || undefined;
    if (quantity !== undefined) sale.quantity = Number(quantity);
    if (unitPrice !== undefined) sale.unitPrice = Number(unitPrice);
    if (amountReceived !== undefined) sale.amountReceived = Number(amountReceived);
    if (paymentMethod !== undefined) sale.paymentMethod = paymentMethod;
    if (saleDate !== undefined) sale.saleDate = saleDate;
    if (notes !== undefined) sale.notes = notes;
    
    // Recalculate COGS and amounts
    sale.costOfGoodsSold = calculateCOGS(sale.quantity, product.averageCost);
    
    await sale.save({ session });
    
    // Apply new stock reduction
    product.availableQuantity -= sale.quantity;
    await product.save({ session });
    
    await session.commitTransaction();
    
    res.status(200).json({
      success: true,
      message: 'Sale updated successfully',
      sale,
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Update sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating sale',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

/**
 * @desc    Delete sale
 * @route   DELETE /api/sales/:id
 * @access  Private
 */
export const deleteSale = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const sale = await Sale.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).session(session);
    
    if (!sale) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }
    
    const product = await Product.findOne({
      _id: sale.product,
      user: req.user._id,
    }).session(session);
    
    if (!product) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    
    // Restore stock quantity
    product.availableQuantity += sale.quantity;
    await product.save({ session });
    
    // Delete associated stock movement
    await StockMovement.deleteMany({
      user: req.user._id,
      referenceType: 'Sale',
      referenceId: sale._id,
    }).session(session);
    
    // Delete sale
    await sale.deleteOne({ session });
    
    await session.commitTransaction();
    
    res.status(200).json({
      success: true,
      message: 'Sale deleted successfully',
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Delete sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting sale',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};
