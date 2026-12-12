import Payment from '../models/Payment.js';
import Sale from '../models/Sale.js';
import StockEntry from '../models/StockEntry.js';
import { generatePaymentReference } from '../utils/generateReference.js';

export const getPayments = async (req, res) => {
  try {
    const { type, startDate, endDate } = req.query;
    const query = { user: req.user._id };
    
    if (type) query.type = type;
    if (startDate && endDate) {
      query.paymentDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    const payments = await Payment.find(query)
      .populate('customer', 'name')
      .populate('supplier', 'name')
      .sort({ paymentDate: -1 });
    
    res.status(200).json({ success: true, count: payments.length, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching payments', error: error.message });
  }
};

export const getPayment = async (req, res) => {
  try {
    const payment = await Payment.findOne({ _id: req.params.id, user: req.user._id })
      .populate('customer')
      .populate('supplier');
    
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    res.status(200).json({ success: true, payment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching payment', error: error.message });
  }
};

export const createPayment = async (req, res) => {
  try {
    const { type, relatedTransaction, customer, supplier, amount, paymentMethod, paymentDate, notes } = req.body;
    const paymentAmount = Number(amount);

    const normalizedRelated =
      relatedTransaction && relatedTransaction.model && relatedTransaction.id
        ? relatedTransaction
        : undefined;
    
    const referenceNumber = generatePaymentReference();
    
    const payment = await Payment.create({
      user: req.user._id,
      referenceNumber,
      type,
      relatedTransaction: normalizedRelated,
      customer: customer || undefined,
      supplier: supplier || undefined,
      amount: paymentAmount,
      paymentMethod,
      paymentDate: paymentDate || Date.now(),
      notes,
    });
    
    // Update related transaction if provided
    if (normalizedRelated) {
      if (normalizedRelated.model === 'Sale' && type === 'received') {
        const sale = await Sale.findOne({ _id: normalizedRelated.id, user: req.user._id });
        if (sale) {
          sale.amountReceived += paymentAmount;
          await sale.save();
        }
      } else if (normalizedRelated.model === 'StockEntry' && type === 'paid') {
        const stockEntry = await StockEntry.findOne({ _id: normalizedRelated.id, user: req.user._id });
        if (stockEntry) {
          stockEntry.amountPaid += paymentAmount;
          await stockEntry.save();
        }
      }
    }
    
    res.status(201).json({ success: true, message: 'Payment recorded successfully', payment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating payment', error: error.message });
  }
};

export const deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    
    // Reverse payment on related transaction
    if (payment.relatedTransaction && payment.relatedTransaction.model && payment.relatedTransaction.id) {
      if (payment.relatedTransaction.model === 'Sale' && payment.type === 'received') {
        const sale = await Sale.findOne({ _id: payment.relatedTransaction.id, user: req.user._id });
        if (sale) {
          sale.amountReceived -= payment.amount;
          if (sale.amountReceived < 0) sale.amountReceived = 0;
          await sale.save();
        }
      } else if (payment.relatedTransaction.model === 'StockEntry' && payment.type === 'paid') {
        const stockEntry = await StockEntry.findOne({ _id: payment.relatedTransaction.id, user: req.user._id });
        if (stockEntry) {
          stockEntry.amountPaid -= payment.amount;
          if (stockEntry.amountPaid < 0) stockEntry.amountPaid = 0;
          await stockEntry.save();
        }
      }
    }
    
    res.status(200).json({ success: true, message: 'Payment deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting payment', error: error.message });
  }
};
