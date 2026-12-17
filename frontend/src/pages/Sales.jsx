import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatCurrency,
  formatDate,
  formatDateInput,
  PAYMENT_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
  PAYMENT_METHODS,
} from '../utils/formatters';
import { Plus, Search, Edit2, Trash2, ShoppingCart, X } from 'lucide-react';

const INITIAL_FORM = {
  product: '',
  customer: '',
  quantity: '',
  unitPrice: '',
  amountReceived: '0',
  paymentMethod: 'cash',
  saleDate: formatDateInput(),
  notes: '',
};

export default function Sales() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    fetchSales();
  }, [search, statusFilter]);

  useEffect(() => {
    fetchDropdownData();
  }, []);

  const fetchSales = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('paymentStatus', statusFilter);

      const res = await api.get(`/sales?${params.toString()}`);
      if (res.data.success) {
        setSales(res.data.sales);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load sales');
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const [prodRes, custRes] = await Promise.all([api.get('/products'), api.get('/customers')]);
      if (prodRes.data.success) setProducts(prodRes.data.products);
      if (custRes.data.success) setCustomers(custRes.data.customers);
    } catch {
      // Non-critical
    }
  };

  const openAddModal = () => {
    setEditingSale(null);
    setFormData({ ...INITIAL_FORM, saleDate: formatDateInput() });
    setError('');
    setShowModal(true);
  };

  const openEditModal = (sale) => {
    setEditingSale(sale);
    setFormData({
      product: sale.product?._id || '',
      customer: sale.customer?._id || '',
      quantity: sale.quantity ?? '',
      unitPrice: sale.unitPrice ?? '',
      amountReceived: sale.amountReceived ?? '0',
      paymentMethod: sale.paymentMethod || 'cash',
      saleDate: formatDateInput(sale.saleDate),
      notes: sale.notes || '',
    });
    setError('');
    setShowModal(true);
  };

  const handleProductChange = (productId) => {
    const selected = products.find((p) => p._id === productId);
    setFormData((prev) => ({
      ...prev,
      product: productId,
      unitPrice: selected ? String(selected.sellingPrice || '') : prev.unitPrice,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      ...formData,
      customer: formData.customer || undefined,
      quantity: Number(formData.quantity),
      unitPrice: Number(formData.unitPrice),
      amountReceived: Number(formData.amountReceived || 0),
    };

    try {
      if (editingSale) {
        const res = await api.put(`/sales/${editingSale._id}`, payload);
        if (res.data.success) {
          setFeedback('Sale updated successfully');
          setShowModal(false);
          fetchSales();
          fetchDropdownData();
        }
      } else {
        const res = await api.post('/sales', payload);
        if (res.data.success) {
          setFeedback('Sale recorded successfully');
          setShowModal(false);
          fetchSales();
          fetchDropdownData();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save sale');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (sale) => {
    if (!window.confirm(`Delete sale ${sale.referenceNumber}? This will restore the product stock.`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.delete(`/sales/${sale._id}`);
      if (res.data.success) {
        setFeedback('Sale deleted successfully');
        fetchSales();
        fetchDropdownData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete sale');
    }
  };

  const computedTotal = (Number(formData.quantity) || 0) * (Number(formData.unitPrice) || 0);
  const selectedProduct = products.find((p) => p._id === formData.product);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-text-primary">Sell Items</h1>
        <button onClick={openAddModal} className="btn-primary py-2.5 px-5 text-base inline-flex items-center gap-2 self-start">
          <Plus className="w-5 h-5" />
          Add New Sale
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

      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by reference number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field"
          >
            <option value="">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="p-8 text-center text-text-secondary">Loading sales...</div>
        ) : sales.length === 0 ? (
          <div className="p-8 text-center text-text-secondary">
            <ShoppingCart className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            No sales recorded yet.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date & Ref</th>
                <th>Product</th>
                <th>Customer</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Received</th>
                <th>Profit</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((sale) => (
                <tr key={sale._id}>
                  <td>
                    <div className="font-medium text-text-primary">{formatDate(sale.saleDate)}</div>
                    <div className="text-xs text-text-secondary">{sale.referenceNumber}</div>
                  </td>
                  <td>{sale.product?.name || '-'}</td>
                  <td>{sale.customer?.name || 'Walk-in Customer'}</td>
                  <td>{sale.quantity} {sale.product?.unit}</td>
                  <td className="font-medium">{formatCurrency(sale.totalAmount, currency)}</td>
                  <td>{formatCurrency(sale.amountReceived, currency)}</td>
                  <td className={`font-medium ${(sale.grossProfit || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatCurrency(sale.grossProfit, currency)}
                  </td>
                  <td>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${PAYMENT_STATUS_STYLES[sale.paymentStatus]}`}>
                      {PAYMENT_STATUS_LABELS[sale.paymentStatus]}
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(sale)}
                        className="p-1.5 text-primary hover:bg-gray-100 rounded"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(sale)}
                        className="p-1.5 text-danger hover:bg-red-50 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-lg border border-border w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-text-primary">
                {editingSale ? 'Edit Sale' : 'Record New Sale'}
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
                  <label className="block text-sm font-medium text-text-primary mb-1">Product *</label>
                  <select
                    required
                    disabled={!!editingSale}
                    value={formData.product}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="input-field disabled:bg-gray-100"
                  >
                    <option value="">Select Product</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.availableQuantity} {p.unit} avail)
                      </option>
                    ))}
                  </select>
                  {selectedProduct && !editingSale && (
                    <p className="text-xs text-text-secondary mt-1">
                      Available: {selectedProduct.availableQuantity} {selectedProduct.unit}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Customer</label>
                  <select
                    value={formData.customer}
                    onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Walk-in Customer</option>
                    {customers.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Quantity *</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Unit Selling Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.unitPrice}
                    onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded flex justify-between items-center text-sm">
                <span className="text-text-secondary">Total Sale Amount:</span>
                <span className="text-lg font-semibold text-text-primary">{formatCurrency(computedTotal, currency)}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Amount Received</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amountReceived}
                    onChange={(e) => setFormData({ ...formData, amountReceived: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Payment Method</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="input-field"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Sale Date</label>
                  <input
                    type="date"
                    value={formData.saleDate}
                    onChange={(e) => setFormData({ ...formData, saleDate: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Notes</label>
                <textarea
                  rows="2"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
                  {submitting ? 'Saving...' : editingSale ? 'Update Sale' : 'Complete Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
