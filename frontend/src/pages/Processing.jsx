import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, formatDateInput } from '../utils/formatters';
import { Droplets, Calculator, Trash2, Search, CheckCircle, X } from 'lucide-react';

const INITIAL_FORM = {
  rawProduct: '',
  rawQuantity: '',
  rawUnitCost: '',
  outputProduct: '',
  outputQuantity: '',
  labourCharges: '0',
  otherCharges: '0',
  byProductValue: '0',
  profitMarginPercent: '15',
  customSellingPrice: '',
  updateProductPrice: true,
  processingDate: formatDateInput(),
  notes: '',
};

export default function Processing() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [search]);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products');
      if (res.data.success) {
        setProducts(res.data.products);
      }
    } catch {
      // Handled when submitting
    }
  };

  const fetchBatches = async () => {
    setLoading(true);
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await api.get(`/processing${params}`);
      if (res.data.success) {
        setBatches(res.data.batches);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load processing history');
    } finally {
      setLoading(false);
    }
  };

  const selectedRawProduct = products.find((p) => p._id === formData.rawProduct);
  const selectedOutputProduct = products.find((p) => p._id === formData.outputProduct);

  const handleRawProductChange = (productId) => {
    const prod = products.find((p) => p._id === productId);
    const defaultCost = prod ? prod.averageCost || prod.purchasePrice || 0 : 0;
    setFormData((prev) => ({
      ...prev,
      rawProduct: productId,
      rawUnitCost: prod ? String(defaultCost) : '',
    }));
  };

  // Live calculations
  const rawQty = Number(formData.rawQuantity) || 0;
  const rawUnitCost = Number(formData.rawUnitCost) || 0;
  const totalStockCost = rawQty * rawUnitCost;

  const outputQty = Number(formData.outputQuantity) || 0;
  const byProductCredit = Number(formData.byProductValue) || 0;
  const netRawCost = Math.max(0, totalStockCost - byProductCredit);
  const yieldPercent = rawQty > 0 && outputQty > 0 ? (outputQty / rawQty) * 100 : 0;
  const outcomeBaseCostPerUnit = outputQty > 0 ? netRawCost / outputQty : 0;

  const labour = Number(formData.labourCharges) || 0;
  const other = Number(formData.otherCharges) || 0;
  const totalProductionCost = Math.max(0, netRawCost + labour + other);
  const finalCostPerUnit = outputQty > 0 ? totalProductionCost / outputQty : 0;

  const marginPercent = Number(formData.profitMarginPercent) || 0;
  const suggestedSellingPrice = finalCostPerUnit * (1 + marginPercent / 100);
  const finalSellingPrice =
    formData.customSellingPrice !== '' && Number(formData.customSellingPrice) > 0
      ? Number(formData.customSellingPrice)
      : suggestedSellingPrice;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFeedback('');

    try {
      const payload = {
        rawProduct: formData.rawProduct,
        rawQuantity: rawQty,
        rawUnitCost: rawUnitCost,
        outputProduct: formData.outputProduct,
        outputQuantity: outputQty,
        labourCharges: labour,
        otherCharges: other,
        byProductValue: byProductCredit,
        profitMarginPercent: marginPercent,
        finalSellingPrice:
          formData.customSellingPrice !== '' ? Number(formData.customSellingPrice) : undefined,
        updateProductPrice: formData.updateProductPrice,
        processingDate: formData.processingDate,
        notes: formData.notes,
      };

      const res = await api.post('/processing', payload);
      if (res.data.success) {
        setFeedback(
          `Batch ${res.data.batch.referenceNumber} saved! Inventory updated and final price calculated at ${formatCurrency(res.data.batch.finalSellingPrice, currency)}/${selectedOutputProduct?.unit || 'unit'}.`
        );
        setFormData({ ...INITIAL_FORM, processingDate: formatDateInput() });
        fetchBatches();
        fetchProducts();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record processing batch');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (batch) => {
    if (!window.confirm(`Delete batch ${batch.referenceNumber}? This will reverse the stock quantities.`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.delete(`/processing/${batch._id}`);
      if (res.data.success) {
        setFeedback('Processing batch deleted and stock reversed');
        fetchBatches();
        fetchProducts();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete batch');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary flex items-center gap-2">
            <Droplets className="w-6 h-6 text-primary" />
            Processing & Final Price Costing
          </h1>
          <p className="text-sm text-text-secondary">
            Convert raw stock (e.g. Groundnut in kg) into finished goods (e.g. Oil in litres) with labour, other charges, and final price calculation.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded flex justify-between items-center">
          <span className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            {feedback}
          </span>
          <button onClick={() => setFeedback('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex justify-between items-center">
          <span>{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Calculator & Batch Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-2 card space-y-5">
          {/* Step 1: Total Stock & Cost */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-primary mb-3">
              1. Raw Material Stock & Cost
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Raw Material *</label>
                <select
                  required
                  value={formData.rawProduct}
                  onChange={(e) => handleRawProductChange(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select Raw Stock</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.availableQuantity} {p.unit})
                    </option>
                  ))}
                </select>
                {selectedRawProduct && (
                  <p className="text-xs text-text-secondary mt-1">
                    Total Stock: {selectedRawProduct.availableQuantity} {selectedRawProduct.unit} (Value:{' '}
                    {formatCurrency(
                      (selectedRawProduct.availableQuantity || 0) * (selectedRawProduct.averageCost || 0),
                      currency
                    )}
                    )
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Quantity Used {selectedRawProduct ? `(${selectedRawProduct.unit})` : ''} *
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={formData.rawQuantity}
                  onChange={(e) => setFormData({ ...formData, rawQuantity: e.target.value })}
                  className="input-field"
                  placeholder="e.g. 100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Cost per {selectedRawProduct?.unit || 'Unit'} *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formData.rawUnitCost}
                  onChange={(e) => setFormData({ ...formData, rawUnitCost: e.target.value })}
                  className="input-field"
                  placeholder="e.g. 120"
                />
              </div>
            </div>
          </div>

          <hr className="border-border" />

          {/* Step 2: Outcome Quantity & Cost */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-primary mb-3">
              2. Outcome Product & Quantity
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Finished Product *</label>
                <select
                  required
                  value={formData.outputProduct}
                  onChange={(e) => setFormData({ ...formData, outputProduct: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select Outcome Product</option>
                  {products
                    .filter((p) => p._id !== formData.rawProduct)
                    .map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.unit})
                      </option>
                    ))}
                </select>
                {selectedOutputProduct && (
                  <p className="text-xs text-text-secondary mt-1">
                    Current Stock: {selectedOutputProduct.availableQuantity} {selectedOutputProduct.unit}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Outcome Qty {selectedOutputProduct ? `(${selectedOutputProduct.unit})` : ''} *
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={formData.outputQuantity}
                  onChange={(e) => setFormData({ ...formData, outputQuantity: e.target.value })}
                  className="input-field"
                  placeholder="e.g. 42"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  By-product Credit (Optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.byProductValue}
                  onChange={(e) => setFormData({ ...formData, byProductValue: e.target.value })}
                  className="input-field"
                  placeholder="e.g. Oil cake value"
                />
              </div>
            </div>
          </div>

          <hr className="border-border" />

          {/* Step 3: Labour, Other Charges & Final Price */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-primary mb-3">
              3. Labour, Other Charges & Final Price
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Labour Charges</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.labourCharges}
                  onChange={(e) => setFormData({ ...formData, labourCharges: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Other Charges</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.otherCharges}
                  onChange={(e) => setFormData({ ...formData, otherCharges: e.target.value })}
                  className="input-field"
                  placeholder="Power, bottles..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Profit Margin (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.profitMarginPercent}
                  onChange={(e) => setFormData({ ...formData, profitMarginPercent: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Override Final Price</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.customSellingPrice}
                  onChange={(e) => setFormData({ ...formData, customSellingPrice: e.target.value })}
                  className="input-field"
                  placeholder="Auto from margin"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">Processing Date</label>
              <input
                type="date"
                value={formData.processingDate}
                onChange={(e) => setFormData({ ...formData, processingDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">Notes</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input-field"
                placeholder="e.g. Batch #1 Groundnut cold-press"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
            <label className="flex items-center gap-2 text-sm text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={formData.updateProductPrice}
                onChange={(e) => setFormData({ ...formData, updateProductPrice: e.target.checked })}
                className="rounded border-border"
              />
              Update finished product's selling price to Final Price
            </label>

            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
              {submitting ? 'Processing...' : 'Record Batch & Update Stock'}
            </button>
          </div>
        </form>

        {/* Live Breakdown Card */}
        <div className="card bg-gray-50 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              Live Cost Breakdown
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">Total Stock Cost:</span>
                <span className="font-medium">{formatCurrency(totalStockCost, currency)}</span>
              </div>
              {byProductCredit > 0 && (
                <div className="flex justify-between text-success">
                  <span>Less By-product Credit:</span>
                  <span>-{formatCurrency(byProductCredit, currency)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-text-secondary">Outcome Yield:</span>
                <span className="font-medium">{yieldPercent.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  Raw Cost / {selectedOutputProduct?.unit || 'unit'}:
                </span>
                <span className="font-medium">{formatCurrency(outcomeBaseCostPerUnit, currency)}</span>
              </div>

              <hr className="border-border" />

              <div className="flex justify-between">
                <span className="text-text-secondary">+ Labour Charges:</span>
                <span className="font-medium">{formatCurrency(labour, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">+ Other Charges:</span>
                <span className="font-medium">{formatCurrency(other, currency)}</span>
              </div>

              <hr className="border-border" />

              <div className="flex justify-between text-base font-semibold text-text-primary">
                <span>Total Production Cost:</span>
                <span>{formatCurrency(totalProductionCost, currency)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-primary">
                <span>Final Cost / {selectedOutputProduct?.unit || 'unit'}:</span>
                <span>{formatCurrency(finalCostPerUnit, currency)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-primary text-white rounded-lg text-center">
            <p className="text-xs uppercase tracking-wider opacity-80">
              Final Selling Price / {selectedOutputProduct?.unit || 'unit'}
            </p>
            <p className="text-3xl font-bold mt-1">{formatCurrency(finalSellingPrice, currency)}</p>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold text-text-primary">Processing History</h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by ref..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
        </div>

        <div className="table-container">
          {loading ? (
            <div className="p-8 text-center text-text-secondary">Loading processing batches...</div>
          ) : batches.length === 0 ? (
            <div className="p-8 text-center text-text-secondary">
              No processing batches recorded yet. Use the calculator above to convert raw stock into finished products.
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Date & Ref</th>
                  <th>Raw Stock Used</th>
                  <th>Outcome</th>
                  <th>Labour + Other</th>
                  <th>Total Cost</th>
                  <th>Final Cost / Unit</th>
                  <th>Final Price / Unit</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <div className="font-medium text-text-primary">{formatDate(b.processingDate)}</div>
                      <div className="text-xs text-text-secondary">{b.referenceNumber}</div>
                    </td>
                    <td>
                      <div className="font-medium">{b.rawProduct?.name}</div>
                      <div className="text-xs text-text-secondary">
                        {b.rawQuantity} {b.rawProduct?.unit} ({formatCurrency(b.totalRawCost, currency)})
                      </div>
                    </td>
                    <td>
                      <div className="font-medium">{b.outputProduct?.name}</div>
                      <div className="text-xs text-text-secondary">
                        {b.outputQuantity} {b.outputProduct?.unit} ({b.yieldPercentage}% yield)
                      </div>
                    </td>
                    <td>{formatCurrency((b.labourCharges || 0) + (b.otherCharges || 0), currency)}</td>
                    <td className="font-medium">{formatCurrency(b.totalProductionCost, currency)}</td>
                    <td>
                      {formatCurrency(b.finalCostPerUnit, currency)}/{b.outputProduct?.unit}
                    </td>
                    <td className="font-semibold text-success">
                      {formatCurrency(b.finalSellingPrice, currency)}/{b.outputProduct?.unit}
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => handleDelete(b)}
                        className="p-1.5 text-danger hover:bg-red-50 rounded"
                        title="Delete & Reverse Stock"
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
      </div>
    </div>
  );
}
