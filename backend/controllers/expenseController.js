import Expense from '../models/Expense.js';

export const getExpenses = async (req, res) => {
  try {
    const { search, category, startDate, endDate } = req.query;
    const query = { user: req.user._id };
    
    if (search) query.title = { $regex: search, $options: 'i' };
    if (category) query.category = category;
    if (startDate && endDate) {
      query.expenseDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    const expenses = await Expense.find(query).sort({ expenseDate: -1 });
    
    res.status(200).json({ success: true, count: expenses.length, expenses });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching expenses', error: error.message });
  }
};

export const getExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.status(200).json({ success: true, expense });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching expense', error: error.message });
  }
};

export const createExpense = async (req, res) => {
  try {
    const expense = await Expense.create({ ...req.body, user: req.user._id });
    res.status(201).json({ success: true, message: 'Expense created successfully', expense });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating expense', error: error.message });
  }
};

export const updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.status(200).json({ success: true, message: 'Expense updated successfully', expense });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating expense', error: error.message });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.status(200).json({ success: true, message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting expense', error: error.message });
  }
};
