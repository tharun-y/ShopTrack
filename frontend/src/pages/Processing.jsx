import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, formatDateInput } from '../utils/formatters';
import { Droplets, Calculator, Trash2, Search, CheckCircle, X, ArrowRight } from 'lucide-react';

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
      // Handled on submit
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
      setError(err.response?.data?.message || 'Could not load past batches');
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
          `Saved! New stock added and Final Price is ${formatCurrency(res.data.batch.finalSellingPrice, currency)} per ${selectedOutputProduct?.unit || 'unit'}.`
        );
        setFormData({ ...INITIAL_FORM, processingDate: formatDateInput() });
        fetchBatches();
        fetchProducts();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save this batch');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (batch) => {
    if (!window.confirm(`Delete batch ${batch.referenceNumber}? Stock will be restored.`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await api.delete(`/processing/${batch._id}`);
      if (res.data.success) {
        setFeedback('Batch deleted and stock restored');
        fetchBatches();
        fetchProducts();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete batch');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
          <Droplets className="w-7 h-7 text-amber-600" />
          Make Oil / Process Stock
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Simple 3-step calculator: Raw Stock Cost → Oil Litres Made → Add Labour &amp; Other Costs → Get Final Price
        </p>
      </div>

      {/* Simple Visual Guide */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-center gap-3 text-sm font-medium text-amber-900">
        <span className="bg-white px-3 py-1.5 rounded-lg border border-amber-200">1. Raw Stock (e.g. Groundnut kg)</span>
        <ArrowRight className="w-4 h-4" />
        <span className="bg-white px-3 py-1.5 rounded-lg border border-amber-200">2. Oil Made (Litres)</span>
        <ArrowRight className="w-4 h-4" />
        <span className="bg-white px-3 py-1.5 rounded-lg border border-amber-200">3. Labour + Extra Costs</span>
        <ArrowRight className="w-4 h-4" />
        <span className="bg-primary text-white px-3 py-1.5 rounded-lg font-bold">Final Price / Litre</span>
      </div>

      {feedback && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg flex justify-between items-center">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            {feedback}
          </span>
          <button onClick={() => setFeedback('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex justify-between items-center">
          <span>{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-2 card space-y-6">
          {/* Step 1 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm">
                1
              </span>
              <h2 className="text-base font-bold text-text-primary">Raw Stock &amp; Cost</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">Which Raw Item? *</label>
                <select
                  required
                  value={formData.rawProduct}
                  onChange={(e) => handleRawProductChange(e.target.value)}
                  className="input-field py-2.5"
                >
                  <option value="">Choose Item</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.availableQuantity} {p.unit})
                    </option>
                  ))}
                </select>
                {selectedRawProduct && (
                  <p className="text-xs text-primary font-medium mt-1">
                    In Stock: {selectedRawProduct.availableQuantity} {selectedRawProduct.unit} (Total:{' '}
                    {formatCurrency(
                      (selectedRawProduct.availableQuantity || 0) * (selectedRawProduct.averageCost || 0),
                      currency
                    )}
                    )
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">
                  How Much Used? {selectedRawProduct ? `(${selectedRawProduct.unit})` : ''} *
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={formData.rawQuantity}
                  onChange={(e) => setFormData({ ...formData, rawQuantity: e.target.value })}
                  className="input-field py-2.5 text-base"
                  placeholder="e.g. 100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">
                  Cost of 1 {selectedRawProduct?.unit || 'Unit'} *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formData.rawUnitCost}
                  onChange={(e) => setFormData({ ...formData, rawUnitCost: e.target.value })}
                  className="input-field py-2.5 text-base"
                  placeholder="e.g. 120"
                />
              </div>
            </div>
          </div>

          <hr className="border-border" />

          {/* Step 2 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm">
                2
              </span>
              <h2 className="text-base font-bold text-text-primary">Output Made (Oil / Final Item)</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">Final Item Made *</label>
                <select
                  required
                  value={formData.outputProduct}
                  onChange={(e) => setFormData({ ...formData, outputProduct: e.target.value })}
                  className="input-field py-2.5"
                >
                  <option value="">Choose Output Item</option>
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
                    In Stock: {selectedOutputProduct.availableQuantity} {selectedOutputProduct.unit}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">
                  How Much Made? {selectedOutputProduct ? `(${selectedOutputProduct.unit})` : ''} *
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={formData.outputQuantity}
                  onChange={(e) => setFormData({ ...formData, outputQuantity: e.target.value })}
                  className="input-field py-2.5 text-base"
                  placeholder="e.g. 42"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">
                  Oil Cake / Waste Sale (Optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.byProductValue}
                  onChange={(e) => setFormData({ ...formData, byProductValue: e.target.value })}
                  className="input-field py-2.5 text-base"
                  placeholder="e.g. 500"
                />
              </div>
            </div>
          </div>

          <hr className="border-border" />

          {/* Step 3 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm">
                3
              </span>
              <h2 className="text-base font-bold text-text-primary">Labour, Other Costs &amp; Profit</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">Labour Cost</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.labourCharges}
                  onChange={(e) => setFormData({ ...formData, labourCharges: e.target.value })}
                  className="input-field py-2.5 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">Other Costs</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.otherCharges}
                  onChange={(e) => setFormData({ ...formData, otherCharges: e.target.value })}
                  className="input-field py-2.5 text-base"
                  placeholder="Power, bottles..."
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">Your Profit (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.profitMarginPercent}
                  onChange={(e) => setFormData({ ...formData, profitMarginPercent: e.target.value })}
                  className="input-field py-2.5 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-1">Set Own Price</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.customSellingPrice}
                  onChange={(e) => setFormData({ ...formData, customSellingPrice: e.target.value })}
                  className="input-field py-2.5 text-base"
                  placeholder="Optional"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-1">Date</label>
              <input
                type="date"
                value={formData.processingDate}
                onChange={(e) => setFormData({ ...formData, processingDate: e.target.value })}
                className="input-field py-2.5"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-1">Note (Optional)</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input-field py-2.5"
                placeholder="e.g. Groundnut oil batch 1"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
            <label className="flex items-center gap-2 text-sm font-medium text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={formData.updateProductPrice}
                onChange={(e) => setFormData({ ...formData, updateProductPrice: e.target.checked })}
                className="rounded border-border w-4 h-4"
              />
              Save this Final Price as the item's selling price
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary py-3 px-6 text-base font-bold disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save & Update Stock'}
            </button>
          </div>
        </form>

        {/* Live Result Card */}
        <div className="card bg-gray-50 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-text-primary mb-4 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              Price Summary
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">Raw Stock Cost:</span>
                <span className="font-semibold">{formatCurrency(totalStockCost, currency)}</span>
              </div>
              {byProductCredit > 0 && (
                <div className="flex justify-between text-success">
                  <span>Minus Oil Cake / Waste:</span>
                  <span>-{formatCurrency(byProductCredit, currency)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-text-secondary">Oil Yield:</span>
                <span className="font-semibold">{yieldPercent.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  Raw Cost per {selectedOutputProduct?.unit || 'unit'}:
                </span>
                <span className="font-semibold">{formatCurrency(outcomeBaseCostPerUnit, currency)}</span>
              </div>

              <hr className="border-border" />

              <div className="flex justify-between">
                <span className="text-text-secondary">+ Labour Cost:</span>
                <span className="font-semibold">{formatCurrency(labour, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">+ Other Costs:</span>
                <span className="font-semibold">{formatCurrency(other, currency)}</span>
              </div>

              <hr className="border-border" />

              <div className="flex justify-between text-base font-bold text-text-primary">
                <span>Total Cost:</span>
                <span>{formatCurrency(totalProductionCost, currency)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-primary">
                <span>Cost per {selectedOutputProduct?.unit || 'unit'}:</span>
                <span>{formatCurrency(finalCostPerUnit, currency)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 p-5 bg-green-600 text-white rounded-xl text-center shadow-sm">
            <p className="text-xs uppercase tracking-wider font-semibold opacity-90">
              Final Selling Price (1 {selectedOutputProduct?.unit || 'unit'})
            </p>
            <p className="text-3xl font-bold mt-1">{formatCurrency(finalSellingPrice, currency)}</p>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold text-text-primary">Past Batches</h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search batch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
        </div>

        <div className="table-container">
          {loading ? (
            <div className="p-8 text-center text-text-secondary">Loading...</div>
          ) : batches.length === 0 ? (
            <div className="p-8 text-center text-text-secondary">
              No batches saved yet. Fill the 3 steps above and click "Save &amp; Update Stock".
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Raw Stock Used</th>
                  <th>Output Made</th>
                  <th>Labour + Other</th>
                  <th>Total Cost</th>
                  <th>Cost / Unit</th>
                  <th>Final Sell Price</th>
                  <th className="text-right">Delete</th>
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
                        {b.outputQuantity} {b.outputProduct?.unit} ({b.yieldPercentage}%)
                      </div>
                    </td>
                    <td>{formatCurrency((b.labourCharges || 0) + (b.otherCharges || 0), currency)}</td>
                    <td className="font-medium">{formatCurrency(b.totalProductionCost, currency)}</td>
                    <td>
                      {formatCurrency(b.finalCostPerUnit, currency)}/{b.outputProduct?.unit}
                    </td>
                    <td className="font-bold text-success">
                      {formatCurrency(b.finalSellingPrice, currency)}/{b.outputProduct?.unit}
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => handleDelete(b)}
                        className="p-1.5 text-danger hover:bg-red-50 rounded"
                        title="Delete & Restore Stock"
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
