import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';
import { Plus, Search, Edit2, Trash2, AlertTriangle, Package, X } from 'lucide-react';

const UNITS = ['piece', 'kg', 'gram', 'litre', 'ml', 'box', 'bag', 'dozen', 'meter', 'other'];

const INITIAL_FORM = {
  name: '',
  code: '',
  category: '',
  unit: 'piece',
  purchasePrice: '',
  sellingPrice: '',
  minimumStockLevel: '0',
  description: '',
};

export default function Products() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [search, selectedCategory, lowStockOnly]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedCategory) params.append('category', selectedCategory);
      if (lowStockOnly) params.append('lowStock', 'true');

      const res = await api.get(`/products?${params.toString()}`);
      if (res.data.success) {
        setProducts(res.data.products);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/products/categories/list');
      if (res.data.success) {
        setCategories(res.data.categories);
      }
    } catch {
      // Non-critical
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData(INITIAL_FORM);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      code: product.code || '',
      category: product.category || '',
      unit: product.unit || 'piece',
      purchasePrice: product.purchasePrice ?? '',
      sellingPrice: product.sellingPrice ?? '',
      minimumStockLevel: product.minimumStockLevel ?? '0',
      description: product.description || '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      ...formData,
      purchasePrice: Number(formData.purchasePrice),
      sellingPrice: Number(formData.sellingPrice),
      minimumStockLevel: Number(formData.minimumStockLevel || 0),
    };

    try {
      if (editingProduct) {
        const res = await api.put(`/products/${editingProduct._id}`, payload);
        if (res.data.success) {
          setFeedback('Product updated successfully');
          setShowModal(false);
          fetchProducts();
          fetchCategories();
        }
      } else {
        const res = await api.post('/products', payload);
        if (res.data.success) {
          setFeedback('Product added successfully');
          setShowModal(false);
          fetchProducts();
          fetchCategories();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete product "${product.name}"?`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.delete(`/products/${product._id}`);
      if (res.data.success) {
        setFeedback('Product deleted successfully');
        fetchProducts();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product');
    }
  };

  const totalStockValue = products.reduce(
    (sum, p) => sum + (p.availableQuantity || 0) * (p.averageCost || 0),
    0
  );
  const lowStockCount = products.filter(
    (p) => (p.availableQuantity || 0) <= (p.minimumStockLevel || 0)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-text-primary">Items &amp; Stock</h1>
        <button onClick={openAddModal} className="btn-primary py-2.5 px-5 text-base inline-flex items-center gap-2 self-start">
          <Plus className="w-5 h-5" />
          Add New Item
        </button>
      </div>

      {feedback && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded flex justify-between items-center">
          <span>{feedback}</span>
          <button onClick={() => setFeedback('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {error && !showModal && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex justify-between items-center">
          <span>{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-text-secondary">Total Products</p>
            <p className="text-2xl font-semibold text-text-primary">{products.length}</p>
          </div>
          <div className="p-3 bg-blue-100 rounded-lg">
            <Package className="w-6 h-6 text-primary" />
          </div>
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-text-secondary">Low Stock Alerts</p>
            <p className="text-2xl font-semibold text-warning">{lowStockCount}</p>
          </div>
          <div className="p-3 bg-orange-100 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-warning" />
          </div>
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-text-secondary">Total Stock Value</p>
            <p className="text-2xl font-semibold text-text-primary">{formatCurrency(totalStockValue, currency)}</p>
          </div>
          <div className="p-3 bg-green-100 rounded-lg">
            <Package className="w-6 h-6 text-success" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="relative">
            <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input-field"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="rounded border-border"
            />
            Show Low Stock Only
          </label>
        </div>
      </div>

      {/* Products Table */}
      <div className="table-container">
        {loading ? (
          <div className="p-8 text-center text-text-secondary">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center text-text-secondary">
            No products found. Click "Add Product" to create your first inventory item.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Available Stock</th>
                <th>Purchase Price</th>
                <th>Selling Price</th>
                <th>Avg. Cost</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const isLow = (product.availableQuantity || 0) <= (product.minimumStockLevel || 0);
                return (
                  <tr key={product._id}>
                    <td>
                      <div className="font-medium text-text-primary">{product.name}</div>
                      {product.code && <div className="text-xs text-text-secondary">Code: {product.code}</div>}
                    </td>
                    <td>{product.category}</td>
                    <td>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          isLow ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {product.availableQuantity} {product.unit}
                      </span>
                      <div className="text-xs text-text-secondary mt-0.5">
                        Min: {product.minimumStockLevel} {product.unit}
                      </div>
                    </td>
                    <td>{formatCurrency(product.purchasePrice, currency)}</td>
                    <td>{formatCurrency(product.sellingPrice, currency)}</td>
                    <td>{formatCurrency(product.averageCost, currency)}</td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-1.5 text-primary hover:bg-gray-100 rounded"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product)}
                          className="p-1.5 text-danger hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-lg border border-border w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-text-primary">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-text-secondary hover:text-text-primary">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                    placeholder="e.g. Basmati Rice"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Product Code / SKU</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="input-field"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Category *</label>
                  <input
                    type="text"
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="input-field"
                    placeholder="e.g. Groceries"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Unit *</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="input-field"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Purchase Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Selling Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Min Stock Level</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.minimumStockLevel}
                    onChange={(e) => setFormData({ ...formData, minimumStockLevel: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Description</label>
                <textarea
                  rows="2"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field"
                  placeholder="Optional product notes"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
                  {submitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
