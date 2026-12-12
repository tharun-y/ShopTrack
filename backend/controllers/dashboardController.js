import Sale from '../models/Sale.js';
import Expense from '../models/Expense.js';
import Product from '../models/Product.js';
import StockEntry from '../models/StockEntry.js';
import Payment from '../models/Payment.js';

/**
 * @desc    Get dashboard summary
 * @route   GET /api/dashboard/summary
 * @access  Private
 */
export const getDashboardSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const userId = req.user._id;
    
    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.saleDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    // Sales summary
    const salesData = await Sale.aggregate([
      {
        $match: {
          user: userId,
          ...(dateFilter.saleDate && { saleDate: dateFilter.saleDate }),
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$totalAmount' },
          totalReceived: { $sum: '$amountReceived' },
          totalCOGS: { $sum: '$costOfGoodsSold' },
          totalGrossProfit: { $sum: '$grossProfit' },
        },
      },
    ]);
    
    const salesSummary = salesData[0] || {
      totalSales: 0,
      totalReceived: 0,
      totalCOGS: 0,
      totalGrossProfit: 0,
    };
    
    // Expenses summary
    const expensesData = await Expense.aggregate([
      {
        $match: {
          user: userId,
          ...(dateFilter.saleDate && { expenseDate: dateFilter.saleDate }),
        },
      },
      {
        $group: {
          _id: null,
          totalExpenses: { $sum: '$amount' },
        },
      },
    ]);
    
    const expensesSummary = expensesData[0] || { totalExpenses: 0 };
    
    // Net profit = Gross Profit - Operating Expenses
    const netProfit = salesSummary.totalGrossProfit - expensesSummary.totalExpenses;
    
    // Total stock value
    const products = await Product.find({ user: userId });
    const totalStockValue = products.reduce(
      (sum, product) => sum + product.availableQuantity * product.averageCost,
      0
    );
    
    // Pending customer payments
    const pendingCustomerPayments = await Sale.aggregate([
      {
        $match: {
          user: userId,
          paymentStatus: { $in: ['pending', 'partially_paid'] },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: { $subtract: ['$totalAmount', '$amountReceived'] } },
        },
      },
    ]);
    
    const customerPending = pendingCustomerPayments[0]?.total || 0;
    
    // Pending supplier payments
    const pendingSupplierPayments = await StockEntry.aggregate([
      {
        $match: {
          user: userId,
          paymentStatus: { $in: ['pending', 'partially_paid'] },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: { $subtract: ['$totalAmount', '$amountPaid'] } },
        },
      },
    ]);
    
    const supplierPending = pendingSupplierPayments[0]?.total || 0;
    
    res.status(200).json({
      success: true,
      summary: {
        totalSales: salesSummary.totalSales,
        totalReceived: salesSummary.totalReceived,
        totalExpenses: expensesSummary.totalExpenses,
        totalStockValue,
        pendingCustomerPayments: customerPending,
        pendingSupplierPayments: supplierPending,
        grossProfit: salesSummary.totalGrossProfit,
        netProfit,
      },
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard summary',
      error: error.message,
    });
  }
};

/**
 * @desc    Get recent transactions
 * @route   GET /api/dashboard/recent-transactions
 * @access  Private
 */
export const getRecentTransactions = async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Recent sales
    const recentSales = await Sale.find({ user: userId })
      .populate('product', 'name')
      .populate('customer', 'name')
      .sort({ saleDate: -1 })
      .limit(5);
    
    // Recent purchases
    const recentPurchases = await StockEntry.find({ user: userId })
      .populate('product', 'name')
      .populate('supplier', 'name')
      .sort({ purchaseDate: -1 })
      .limit(5);
    
    // Recent expenses
    const recentExpenses = await Expense.find({ user: userId })
      .sort({ expenseDate: -1 })
      .limit(5);
    
    // Low stock alerts
    const lowStockProducts = await Product.find({
      user: userId,
      $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] },
    }).limit(10);
    
    res.status(200).json({
      success: true,
      recentSales,
      recentPurchases,
      recentExpenses,
      lowStockProducts,
    });
  } catch (error) {
    console.error('Recent transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recent transactions',
      error: error.message,
    });
  }
};
