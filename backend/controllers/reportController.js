import Sale from '../models/Sale.js';
import Expense from '../models/Expense.js';
import Product from '../models/Product.js';
import StockEntry from '../models/StockEntry.js';

export const getProfitLossReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required',
      });
    }
    
    const dateFilter = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
    
    // Calculate sales and COGS
    const salesData = await Sale.aggregate([
      {
        $match: {
          user: req.user._id,
          saleDate: dateFilter,
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalCOGS: { $sum: '$costOfGoodsSold' },
          grossProfit: { $sum: '$grossProfit' },
        },
      },
    ]);
    
    const sales = salesData[0] || { totalRevenue: 0, totalCOGS: 0, grossProfit: 0 };
    
    // Calculate expenses
    const expensesData = await Expense.aggregate([
      {
        $match: {
          user: req.user._id,
          expenseDate: dateFilter,
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
        },
      },
    ]);
    
    const totalExpenses = expensesData.reduce((sum, exp) => sum + exp.total, 0);
    const netProfit = sales.grossProfit - totalExpenses;
    
    res.status(200).json({
      success: true,
      report: {
        period: { startDate, endDate },
        revenue: sales.totalRevenue,
        costOfGoodsSold: sales.totalCOGS,
        grossProfit: sales.grossProfit,
        expenses: expensesData,
        totalExpenses,
        netProfit,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error generating profit/loss report',
      error: error.message,
    });
  }
};

export const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate, groupBy } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required',
      });
    }
    
    const dateFilter = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
    
    let groupByField;
    if (groupBy === 'daily') {
      groupByField = { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } };
    } else if (groupBy === 'product') {
      groupByField = '$product';
    } else {
      groupByField = null;
    }
    
    const pipeline = [
      {
        $match: {
          user: req.user._id,
          saleDate: dateFilter,
        },
      },
    ];
    
    if (groupByField) {
      pipeline.push({
        $group: {
          _id: groupByField,
          totalSales: { $sum: '$totalAmount' },
          totalQuantity: { $sum: '$quantity' },
          count: { $sum: 1 },
        },
      });
      pipeline.push({ $sort: { _id: 1 } });
    }
    
    const salesData = await Sale.aggregate(pipeline);
    
    if (groupBy === 'product') {
      await Sale.populate(salesData, { path: '_id', select: 'name' });
    }
    
    res.status(200).json({
      success: true,
      report: salesData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error generating sales report',
      error: error.message,
    });
  }
};

export const getExpensesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required',
      });
    }
    
    const dateFilter = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
    
    const expensesData = await Expense.aggregate([
      {
        $match: {
          user: req.user._id,
          expenseDate: dateFilter,
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { total: -1 },
      },
    ]);
    
    const totalExpenses = expensesData.reduce((sum, exp) => sum + exp.total, 0);
    
    res.status(200).json({
      success: true,
      report: {
        period: { startDate, endDate },
        byCategory: expensesData,
        totalExpenses,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error generating expenses report',
      error: error.message,
    });
  }
};

export const getCashFlowReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required',
      });
    }
    
    const dateFilter = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
    
    // Cash inflows (money received from sales)
    const salesCashIn = await Sale.aggregate([
      {
        $match: {
          user: req.user._id,
          saleDate: dateFilter,
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amountReceived' },
        },
      },
    ]);
    
    const cashInflow = salesCashIn[0]?.total || 0;
    
    // Cash outflows (supplier payments + expenses)
    const supplierPayments = await StockEntry.aggregate([
      {
        $match: {
          user: req.user._id,
          purchaseDate: dateFilter,
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amountPaid' },
        },
      },
    ]);
    
    const expensesPayments = await Expense.aggregate([
      {
        $match: {
          user: req.user._id,
          expenseDate: dateFilter,
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
        },
      },
    ]);
    
    const supplierCashOut = supplierPayments[0]?.total || 0;
    const expensesCashOut = expensesPayments[0]?.total || 0;
    const cashOutflow = supplierCashOut + expensesCashOut;
    
    const netCashFlow = cashInflow - cashOutflow;
    
    res.status(200).json({
      success: true,
      report: {
        period: { startDate, endDate },
        cashInflow,
        cashOutflow: {
          suppliers: supplierCashOut,
          expenses: expensesCashOut,
          total: cashOutflow,
        },
        netCashFlow,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error generating cash flow report',
      error: error.message,
    });
  }
};
