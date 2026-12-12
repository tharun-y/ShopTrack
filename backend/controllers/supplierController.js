import Supplier from '../models/Supplier.js';
import StockEntry from '../models/StockEntry.js';

export const getSuppliers = async (req, res) => {
  try {
    const { search } = req.query;
    const query = { user: req.user._id };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    
    const suppliers = await Supplier.find(query).sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, count: suppliers.length, suppliers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching suppliers', error: error.message });
  }
};

export const getSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({ _id: req.params.id, user: req.user._id });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    
    // Get supplier's purchases
    const purchases = await StockEntry.find({ user: req.user._id, supplier: supplier._id })
      .populate('product', 'name')
      .sort({ purchaseDate: -1 })
      .limit(10);
    
    // Calculate totals
    const totalPurchases = await StockEntry.aggregate([
      { $match: { user: req.user._id, supplier: supplier._id } },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$totalAmount' },
          totalPaid: { $sum: '$amountPaid' },
        },
      },
    ]);
    
    const summary = totalPurchases[0] || { totalAmount: 0, totalPaid: 0 };
    const outstanding = summary.totalAmount - summary.totalPaid;
    
    res.status(200).json({
      success: true,
      supplier,
      purchases,
      summary: { ...summary, outstanding },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching supplier', error: error.message });
  }
};

export const createSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.create({ ...req.body, user: req.user._id });
    res.status(201).json({ success: true, message: 'Supplier created successfully', supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating supplier', error: error.message });
  }
};

export const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    res.status(200).json({ success: true, message: 'Supplier updated successfully', supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating supplier', error: error.message });
  }
};

export const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({ _id: req.params.id, user: req.user._id });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    
    // Check if supplier has purchases
    const purchasesCount = await StockEntry.countDocuments({ user: req.user._id, supplier: supplier._id });
    if (purchasesCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete supplier with existing purchase records',
      });
    }
    
    await supplier.deleteOne();
    res.status(200).json({ success: true, message: 'Supplier deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting supplier', error: error.message });
  }
};
