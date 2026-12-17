import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatCurrency,
  formatDate,
  formatDateInput,
  PAYMENT_STATUS_STYLES,
  PAYMENT_STATUS_LABELS,
} from '../utils/formatters';
import { Plus, Search, Edit2, Trash2, Truck, X } from 'lucide-react';

const INITIAL_FORM = {
  product: '',
  supplier: '',
  quantity: '',
  unitPrice: '',
  additionalCosts: '0',
  amountPaid: '0',
  purchaseDate: formatDateInput(),
  notes: '',
};

export default function Stock() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const [entries, setEntries] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    fetchEntries();
  }, [search, statusFilter]);

  useEffect(() => {
    fetchDropdownData();
  }, []);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('paymentStatus', statusFilter);

      const res = await api.get(`/stock?${params.toString()}`);
      if (res.data.success) {
        setEntries(res.data.stockEntries);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load incoming stock');
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const [prodRes, supRes] = await Promise.all([api.get('/products'), api.get('/suppliers')]);
      if (prodRes.data.success) setProducts(prodRes.data.products);
      if (supRes.data.success) setSuppliers(supRes.data.suppliers);
    } catch {
      // Non-critical
    }
  };

  const openAddModal = () => {
    setEditingEntry(null);
    setFormData({ ...INITIAL_FORM, purchaseDate: formatDateInput() });
    setError('');
    setShowModal(true);
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setFormData({
      product: entry.product?._id || '',
      supplier: entry.supplier?._id || '',
      quantity: entry.quantity ?? '',
      unitPrice: entry.unitPrice ?? '',
      additionalCosts: entry.additionalCosts ?? '0',
      amountPaid: entry.amountPaid ?? '0',
      purchaseDate: formatDateInput(entry.purchaseDate),
      notes: entry.notes || '',
    });
    setError('');
    setShowModal(true);
  };

  const handleProductChange = (productId) => {
    const selected = products.find((p) => p._id === productId);
    setFormData((prev) => ({
      ...prev,
      product: productId,
      unitPrice: selected ? String(selected.purchasePrice || '') : prev.unitPrice,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      ...formData,
      supplier: formData.supplier || undefined,
      quantity: Number(formData.quantity),
      unitPrice: Number(formData.unitPrice),
      additionalCosts: Number(formData.additionalCosts || 0),
      amountPaid: Number(formData.amountPaid || 0),
    };

    try {
      if (editingEntry) {
        const res = await api.put(`/stock/${editingEntry._id}`, payload);
        if (res.data.success) {
          setFeedback('Incoming load updated successfully');
          setShowModal(false);
          fetchEntries();
          fetchDropdownData();
        }
      } else {
        const res = await api.post('/stock', payload);
        if (res.data.success) {
          setFeedback('Incoming load recorded and stock updated');
          setShowModal(false);
          fetchEntries();
          fetchDropdownData();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save stock entry');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (entry) => {
    if (!window.confirm(`Delete stock entry ${entry.referenceNumber}? This will reverse the stock quantity.`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.delete(`/stock/${entry._id}`);
      if (res.data.success) {
        setFeedback('Stock entry deleted successfully');
        fetchEntries();
        fetchDropdownData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete stock entry');
    }
  };

  const computedTotal =
    (Number(formData.quantity) || 0) * (Number(formData.unitPrice) || 0) +
    (Number(formData.additionalCosts) || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-text-primary">Buy Stock (New Load)</h1>
        <button onClick={openAddModal} className="btn-primary py-2.5 px-5 text-base inline-flex items-center gap-2 self-start">
          <Plus className="w-5 h-5" />
          Buy New Stock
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
          <div className="p-8 text-center text-text-secondary">Loading stock entries...</div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center text-text-secondary">
            <Truck className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            No incoming loads recorded yet.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date & Ref</th>
                <th>Product</th>
                <th>Supplier</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry._id}>
                  <td>
                    <div className="font-medium text-text-primary">{formatDate(entry.purchaseDate)}</div>
                    <div className="text-xs text-text-secondary">{entry.referenceNumber}</div>
                  </td>
                  <td>{entry.product?.name || '-'}</td>
                  <td>{entry.supplier?.name || 'Direct / Unspecified'}</td>
                  <td>{entry.quantity} {entry.product?.unit}</td>
                  <td className="font-medium">{formatCurrency(entry.totalAmount, currency)}</td>
                  <td>{formatCurrency(entry.amountPaid, currency)}</td>
                  <td>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${PAYMENT_STATUS_STYLES[entry.paymentStatus]}`}>
                      {PAYMENT_STATUS_LABELS[entry.paymentStatus]}
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(entry)}
                        className="p-1.5 text-primary hover:bg-gray-100 rounded"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(entry)}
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
                {editingEntry ? 'Edit Incoming Load' : 'Record Incoming Load'}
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
                    disabled={!!editingEntry}
                    value={formData.product}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="input-field disabled:bg-gray-100"
                  >
                    <option value="">Select Product</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>{p.name} ({p.unit})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Supplier</label>
                  <select
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Supplier (Optional)</option>
                    {suppliers.map((s) => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  <label className="block text-sm font-medium text-text-primary mb-1">Unit Price *</label>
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
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Extra Costs</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.additionalCosts}
                    onChange={(e) => setFormData({ ...formData, additionalCosts: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded flex justify-between items-center text-sm">
                <span className="text-text-secondary">Total Load Cost:</span>
                <span className="text-lg font-semibold text-text-primary">{formatCurrency(computedTotal, currency)}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Amount Paid</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amountPaid}
                    onChange={(e) => setFormData({ ...formData, amountPaid: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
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
                  {submitting ? 'Saving...' : editingEntry ? 'Update Load' : 'Save Load'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
