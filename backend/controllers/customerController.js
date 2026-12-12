import Customer from '../models/Customer.js';
import Sale from '../models/Sale.js';

export const getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    const query = { user: req.user._id };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    
    const customers = await Customer.find(query).sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, count: customers.length, customers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching customers', error: error.message });
  }
};

export const getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, user: req.user._id });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    
    // Get customer's sales
    const sales = await Sale.find({ user: req.user._id, customer: customer._id })
      .populate('product', 'name')
      .sort({ saleDate: -1 })
      .limit(10);
    
    // Calculate totals
    const totalSales = await Sale.aggregate([
      { $match: { user: req.user._id, customer: customer._id } },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$totalAmount' },
          totalReceived: { $sum: '$amountReceived' },
        },
      },
    ]);
    
    const summary = totalSales[0] || { totalAmount: 0, totalReceived: 0 };
    const outstanding = summary.totalAmount - summary.totalReceived;
    
    res.status(200).json({
      success: true,
      customer,
      sales,
      summary: { ...summary, outstanding },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching customer', error: error.message });
  }
};

export const createCustomer = async (req, res) => {
  try {
    const customer = await Customer.create({ ...req.body, user: req.user._id });
    res.status(201).json({ success: true, message: 'Customer created successfully', customer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating customer', error: error.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.status(200).json({ success: true, message: 'Customer updated successfully', customer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating customer', error: error.message });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, user: req.user._id });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    
    // Check if customer has sales
    const salesCount = await Sale.countDocuments({ user: req.user._id, customer: customer._id });
    if (salesCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete customer with existing sales records',
      });
    }
    
    await customer.deleteOne();
    res.status(200).json({ success: true, message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting customer', error: error.message });
  }
};
