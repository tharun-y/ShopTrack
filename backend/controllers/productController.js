import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';

/**
 * @desc    Get all products for the authenticated user
 * @route   GET /api/products
 * @access  Private
 */
export const getProducts = async (req, res) => {
  try {
    const { search, category, lowStock } = req.query;
    
    const query = { user: req.user._id };
    
    // Search by name or code
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
      ];
    }
    
    // Filter by category
    if (category) {
      query.category = category;
    }
    
    // Filter low stock items
    if (lowStock === 'true') {
      query.$expr = { $lte: ['$availableQuantity', '$minimumStockLevel'] };
    }
    
    const products = await Product.find(query).sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching products',
      error: error.message,
    });
  }
};

/**
 * @desc    Get single product
 * @route   GET /api/products/:id
 * @access  Private
 */
export const getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    
    // Get stock movements for this product
    const stockMovements = await StockMovement.find({
      user: req.user._id,
      product: product._id,
    })
      .sort({ date: -1 })
      .limit(50);
    
    res.status(200).json({
      success: true,
      product,
      stockMovements,
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching product',
      error: error.message,
    });
  }
};

/**
 * @desc    Create new product
 * @route   POST /api/products
 * @access  Private
 */
export const createProduct = async (req, res) => {
  try {
    const {
      name,
      code,
      category,
      unit,
      purchasePrice,
      sellingPrice,
      minimumStockLevel,
      description,
    } = req.body;
    
    const product = await Product.create({
      user: req.user._id,
      name,
      code,
      category,
      unit,
      purchasePrice,
      sellingPrice,
      minimumStockLevel: minimumStockLevel || 0,
      description,
      averageCost: purchasePrice, // Initial average cost
    });
    
    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating product',
      error: error.message,
    });
  }
};

/**
 * @desc    Update product
 * @route   PUT /api/products/:id
 * @access  Private
 */
export const updateProduct = async (req, res) => {
  try {
    const {
      name,
      code,
      category,
      unit,
      purchasePrice,
      sellingPrice,
      minimumStockLevel,
      description,
    } = req.body;
    
    let product = await Product.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    
    // Update fields
    if (name) product.name = name;
    if (code !== undefined) product.code = code;
    if (category) product.category = category;
    if (unit) product.unit = unit;
    if (purchasePrice !== undefined) product.purchasePrice = purchasePrice;
    if (sellingPrice !== undefined) product.sellingPrice = sellingPrice;
    if (minimumStockLevel !== undefined) product.minimumStockLevel = minimumStockLevel;
    if (description !== undefined) product.description = description;
    
    await product.save();
    
    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating product',
      error: error.message,
    });
  }
};

/**
 * @desc    Delete product
 * @route   DELETE /api/products/:id
 * @access  Private
 */
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    
    // Check if product has stock movements or transactions
    const stockMovements = await StockMovement.countDocuments({
      user: req.user._id,
      product: product._id,
    });
    
    if (stockMovements > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete product with existing stock movements. Please remove all associated transactions first.',
      });
    }
    
    await product.deleteOne();
    
    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting product',
      error: error.message,
    });
  }
};

/**
 * @desc    Get product categories
 * @route   GET /api/products/categories/list
 * @access  Private
 */
export const getCategories = async (req, res) => {
  try {
    const categories = await Product.distinct('category', { user: req.user._id });
    
    res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message,
    });
  }
};
