import mongoose from 'mongoose';
import ProcessingBatch from '../models/ProcessingBatch.js';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import { generateProcessingReference } from '../utils/generateReference.js';
import { calculateWeightedAverageCost } from '../utils/calculations.js';

/**
 * @desc    Get all processing batches
 * @route   GET /api/processing
 * @access  Private
 */
export const getProcessingBatches = async (req, res) => {
  try {
    const { search, startDate, endDate } = req.query;
    const query = { user: req.user._id };

    if (search) {
      query.referenceNumber = { $regex: search, $options: 'i' };
    }

    if (startDate && endDate) {
      query.processingDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const batches = await ProcessingBatch.find(query)
      .populate('rawProduct', 'name code unit')
      .populate('outputProduct', 'name code unit')
      .sort({ processingDate: -1 });

    res.status(200).json({
      success: true,
      count: batches.length,
      batches,
    });
  } catch (error) {
    console.error('Get processing batches error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching processing batches',
      error: error.message,
    });
  }
};

/**
 * @desc    Create a processing batch (convert raw material to finished product & calculate final price)
 * @route   POST /api/processing
 * @access  Private
 */
export const createProcessingBatch = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      rawProduct: rawProductId,
      rawQuantity,
      rawUnitCost,
      outputProduct: outputProductId,
      outputQuantity,
      labourCharges,
      otherCharges,
      byProductValue,
      profitMarginPercent,
      finalSellingPrice: customSellingPrice,
      updateProductPrice,
      processingDate,
      notes,
    } = req.body;

    if (!rawProductId || !outputProductId) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Please select both a raw material and an outcome product',
      });
    }

    if (rawProductId === outputProductId) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Raw material and outcome product must be different',
      });
    }

    const rawQty = Number(rawQuantity);
    const outputQty = Number(outputQuantity);
    const labour = Number(labourCharges || 0);
    const other = Number(otherCharges || 0);
    const byProductCredit = Number(byProductValue || 0);
    const marginPercent = Number(profitMarginPercent || 0);

    if (!(rawQty > 0) || !(outputQty > 0)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Raw quantity and outcome quantity must be greater than 0',
      });
    }

    const [rawProduct, outputProduct] = await Promise.all([
      Product.findOne({ _id: rawProductId, user: req.user._id }).session(session),
      Product.findOne({ _id: outputProductId, user: req.user._id }).session(session),
    ]);

    if (!rawProduct || !outputProduct) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Selected product not found',
      });
    }

    if (rawProduct.availableQuantity < rawQty) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Insufficient raw material stock. Available: ${rawProduct.availableQuantity} ${rawProduct.unit}`,
      });
    }

    const effectiveRawUnitCost =
      rawUnitCost !== undefined && rawUnitCost !== ''
        ? Number(rawUnitCost)
        : rawProduct.averageCost || rawProduct.purchasePrice || 0;

    const totalRawCost = rawQty * effectiveRawUnitCost;
    const yieldPercentage = (outputQty / rawQty) * 100;
    const netRawCost = Math.max(0, totalRawCost - byProductCredit);
    const baseCostPerUnit = netRawCost / outputQty;
    const totalProductionCost = Math.max(0, netRawCost + labour + other);
    const finalCostPerUnit = totalProductionCost / outputQty;

    const computedSellingPrice =
      customSellingPrice !== undefined && customSellingPrice !== '' && Number(customSellingPrice) > 0
        ? Number(customSellingPrice)
        : finalCostPerUnit * (1 + marginPercent / 100);

    const referenceNumber = generateProcessingReference();
    const batchDate = processingDate || Date.now();

    const batch = await ProcessingBatch.create(
      [
        {
          user: req.user._id,
          referenceNumber,
          rawProduct: rawProduct._id,
          rawQuantity: rawQty,
          rawUnitCost: effectiveRawUnitCost,
          totalRawCost,
          outputProduct: outputProduct._id,
          outputQuantity: outputQty,
          yieldPercentage: Number(yieldPercentage.toFixed(2)),
          baseCostPerUnit: Number(baseCostPerUnit.toFixed(2)),
          labourCharges: labour,
          otherCharges: other,
          byProductValue: byProductCredit,
          totalProductionCost: Number(totalProductionCost.toFixed(2)),
          finalCostPerUnit: Number(finalCostPerUnit.toFixed(2)),
          profitMarginPercent: marginPercent,
          finalSellingPrice: Number(computedSellingPrice.toFixed(2)),
          processingDate: batchDate,
          notes,
        },
      ],
      { session }
    );

    // Deduct raw material stock
    rawProduct.availableQuantity -= rawQty;
    await rawProduct.save({ session });

    // Add finished product stock & update weighted average cost
    const newAverageCost = calculateWeightedAverageCost(
      outputProduct.availableQuantity,
      outputProduct.averageCost,
      outputQty,
      finalCostPerUnit
    );
    outputProduct.availableQuantity += outputQty;
    outputProduct.averageCost = Number(newAverageCost.toFixed(2));
    if (updateProductPrice) {
      outputProduct.sellingPrice = Number(computedSellingPrice.toFixed(2));
    }
    await outputProduct.save({ session });

    // Record stock movements
    await StockMovement.create(
      [
        {
          user: req.user._id,
          product: rawProduct._id,
          type: 'processing_out',
          quantity: -rawQty,
          referenceType: 'ProcessingBatch',
          referenceId: batch[0]._id,
          date: batchDate,
          notes: `Processed into ${outputProduct.name} (${referenceNumber})`,
        },
        {
          user: req.user._id,
          product: outputProduct._id,
          type: 'processing_in',
          quantity: outputQty,
          referenceType: 'ProcessingBatch',
          referenceId: batch[0]._id,
          date: batchDate,
          notes: `Produced from ${rawProduct.name} (${referenceNumber})`,
        },
      ],
      { session }
    );

    await session.commitTransaction();

    res.status(201).json({
      success: true,
      message: 'Processing batch recorded and inventory updated successfully',
      batch: batch[0],
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Create processing batch error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating processing batch',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

/**
 * @desc    Delete processing batch and reverse stock quantities
 * @route   DELETE /api/processing/:id
 * @access  Private
 */
export const deleteProcessingBatch = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const batch = await ProcessingBatch.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).session(session);

    if (!batch) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Processing batch not found',
      });
    }

    const [rawProduct, outputProduct] = await Promise.all([
      Product.findOne({ _id: batch.rawProduct, user: req.user._id }).session(session),
      Product.findOne({ _id: batch.outputProduct, user: req.user._id }).session(session),
    ]);

    if (outputProduct && outputProduct.availableQuantity < batch.outputQuantity) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Cannot reverse batch: insufficient finished product stock remaining',
      });
    }

    if (rawProduct) {
      rawProduct.availableQuantity += batch.rawQuantity;
      await rawProduct.save({ session });
    }

    if (outputProduct) {
      outputProduct.availableQuantity -= batch.outputQuantity;
      await outputProduct.save({ session });
    }

    await StockMovement.deleteMany({
      user: req.user._id,
      referenceType: 'ProcessingBatch',
      referenceId: batch._id,
    }).session(session);

    await batch.deleteOne({ session });

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: 'Processing batch deleted and stock reversed',
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Delete processing batch error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting processing batch',
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};
