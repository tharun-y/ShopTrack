import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, formatDateInput, PAYMENT_METHODS } from '../utils/formatters';
import { Plus, Trash2, CreditCard, ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';

const INITIAL_FORM = {
  type: 'received',
  customer: '',
  supplier: '',
  relatedId: '',
  amount: '',
  paymentMethod: 'cash',
  paymentDate: formatDateInput(),
  notes: '',
};

export default function Payments() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [pendingSales, setPendingSales] = useState([]);
  const [pendingPurchases, setPendingPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    fetchPayments();
  }, [typeFilter]);

  useEffect(() => {
    fetchReferenceData();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params = typeFilter ? `?type=${typeFilter}` : '';
      const res = await api.get(`/payments${params}`);
      if (res.data.success) {
        setPayments(res.data.payments);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const fetchReferenceData = async () => {
    try {
      const [custRes, supRes, salesRes, stockRes] = await Promise.all([
        api.get('/customers'),
        api.get('/suppliers'),
        api.get('/sales'),
        api.get('/stock'),
      ]);
      if (custRes.data.success) setCustomers(custRes.data.customers);
      if (supRes.data.success) setSuppliers(supRes.data.suppliers);
      if (salesRes.data.success) {
        setPendingSales(salesRes.data.sales.filter((s) => s.paymentStatus !== 'paid'));
      }
      if (stockRes.data.success) {
        setPendingPurchases(stockRes.data.stockEntries.filter((e) => e.paymentStatus !== 'paid'));
      }
    } catch {
      // Non-critical
    }
  };

  const openAddModal = () => {
    setFormData({ ...INITIAL_FORM, paymentDate: formatDateInput() });
    setError('');
    setShowModal(true);
  };

  const handleRelatedChange = (id) => {
    if (!id) {
      setFormData((prev) => ({ ...prev, relatedId: '' }));
      return;
    }

    if (formData.type === 'received') {
      const sale = pendingSales.find((s) => s._id === id);
      if (sale) {
        const balance = Math.max(0, (sale.totalAmount || 0) - (sale.amountReceived || 0));
        setFormData((prev) => ({
          ...prev,
          relatedId: id,
          customer: sale.customer?._id || prev.customer,
          amount: String(balance),
        }));
      }
    } else {
      const entry = pendingPurchases.find((e) => e._id === id);
      if (entry) {
        const balance = Math.max(0, (entry.totalAmount || 0) - (entry.amountPaid || 0));
        setFormData((prev) => ({
          ...prev,
          relatedId: id,
          supplier: entry.supplier?._id || prev.supplier,
          amount: String(balance),
        }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      type: formData.type,
      amount: Number(formData.amount),
      paymentMethod: formData.paymentMethod,
      paymentDate: formData.paymentDate,
      notes: formData.notes,
      customer: formData.type === 'received' && formData.customer ? formData.customer : undefined,
      supplier: formData.type === 'paid' && formData.supplier ? formData.supplier : undefined,
      relatedTransaction: formData.relatedId
        ? {
            model: formData.type === 'received' ? 'Sale' : 'StockEntry',
            id: formData.relatedId,
          }
        : undefined,
    };

    try {
      const res = await api.post('/payments', payload);
      if (res.data.success) {
        setFeedback('Payment recorded successfully');
        setShowModal(false);
        fetchPayments();
        fetchReferenceData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (payment) => {
    if (!window.confirm(`Delete payment ${payment.referenceNumber}?`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.delete(`/payments/${payment._id}`);
      if (res.data.success) {
        setFeedback('Payment deleted and transaction balance updated');
        fetchPayments();
        fetchReferenceData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete payment');
    }
  };

  const totalReceived = payments
    .filter((p) => p.type === 'received')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalPaid = payments
    .filter((p) => p.type === 'paid')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-text-primary">Money In / Out</h1>
        <button onClick={openAddModal} className="btn-primary py-2.5 px-5 text-base inline-flex items-center gap-2 self-start">
          <Plus className="w-5 h-5" />
          Add Money In / Out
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-text-secondary">Total Received</p>
            <p className="text-2xl font-semibold text-success">{formatCurrency(totalReceived, currency)}</p>
          </div>
          <div className="p-3 bg-green-100 rounded-lg">
            <ArrowDownLeft className="w-6 h-6 text-success" />
          </div>
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <p className="text-sm text-text-secondary">Total Paid</p>
            <p className="text-2xl font-semibold text-danger">{formatCurrency(totalPaid, currency)}</p>
          </div>
          <div className="p-3 bg-red-100 rounded-lg">
            <ArrowUpRight className="w-6 h-6 text-danger" />
          </div>
        </div>
        <div className="card flex items-center">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input-field"
          >
            <option value="">All Payment Types</option>
            <option value="received">Money Received (Customers)</option>
            <option value="paid">Money Paid (Suppliers)</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="p-8 text-center text-text-secondary">Loading payments...</div>
        ) : payments.length === 0 ? (
          <div className="p-8 text-center text-text-secondary">
            <CreditCard className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            No payments recorded yet.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date & Ref</th>
                <th>Type</th>
                <th>Party</th>
                <th>Method</th>
                <th>Amount</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="font-medium text-text-primary">{formatDate(p.paymentDate)}</div>
                    <div className="text-xs text-text-secondary">{p.referenceNumber}</div>
                  </td>
                  <td>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        p.type === 'received' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {p.type === 'received' ? 'Received' : 'Paid'}
                    </span>
                  </td>
                  <td>
                    {p.type === 'received'
                      ? p.customer?.name || 'Customer'
                      : p.supplier?.name || 'Supplier'}
                  </td>
                  <td className="uppercase text-xs">{p.paymentMethod?.replace('_', ' ')}</td>
                  <td className={`font-semibold ${p.type === 'received' ? 'text-success' : 'text-danger'}`}>
                    {p.type === 'received' ? '+' : '-'}{formatCurrency(p.amount, currency)}
                  </td>
                  <td className="text-right">
                    <button
                      onClick={() => handleDelete(p)}
                      className="p-1.5 text-danger hover:bg-red-50 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-lg border border-border w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-text-primary">Record Payment</h2>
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
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Payment Type *</label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      type: e.target.value,
                      relatedId: '',
                      customer: '',
                      supplier: '',
                    })
                  }
                  className="input-field"
                >
                  <option value="received">Money Received (from Customer)</option>
                  <option value="paid">Money Paid (to Supplier)</option>
                </select>
              </div>

              {formData.type === 'received' ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-1">Link to Pending Sale (Optional)</label>
                    <select
                      value={formData.relatedId}
                      onChange={(e) => handleRelatedChange(e.target.value)}
                      className="input-field"
                    >
                      <option value="">None (General Payment)</option>
                      {pendingSales.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.referenceNumber} - {s.product?.name} (Due: {formatCurrency((s.totalAmount || 0) - (s.amountReceived || 0), currency)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-1">Customer</label>
                    <select
                      value={formData.customer}
                      onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                      className="input-field"
                    >
                      <option value="">Select Customer (Optional)</option>
                      {customers.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-1">Link to Pending Load (Optional)</label>
                    <select
                      value={formData.relatedId}
                      onChange={(e) => handleRelatedChange(e.target.value)}
                      className="input-field"
                    >
                      <option value="">None (General Payment)</option>
                      {pendingPurchases.map((e) => (
                        <option key={e._id} value={e._id}>
                          {e.referenceNumber} - {e.product?.name} (Due: {formatCurrency((e.totalAmount || 0) - (e.amountPaid || 0), currency)})
                        </option>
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
                </>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Method</label>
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
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Date</label>
                <input
                  type="date"
                  value={formData.paymentDate}
                  onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="input-field"
                />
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
                  {submitting ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
