import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateInput } from '../utils/formatters';
import { Download, FileText, TrendingUp, DollarSign } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function Reports() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [startDate, setStartDate] = useState(formatDateInput(thirtyDaysAgo));
  const [endDate, setEndDate] = useState(formatDateInput());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [profitLoss, setProfitLoss] = useState(null);
  const [salesDaily, setSalesDaily] = useState([]);
  const [expensesReport, setExpensesReport] = useState(null);
  const [cashFlow, setCashFlow] = useState(null);

  useEffect(() => {
    fetchReports();
  }, [startDate, endDate]);

  const fetchReports = async () => {
    setLoading(true);
    setError('');
    try {
      const startISO = new Date(`${startDate}T00:00:00.000Z`).toISOString();
      const endISO = new Date(`${endDate}T23:59:59.999Z`).toISOString();
      const qs = `startDate=${encodeURIComponent(startISO)}&endDate=${encodeURIComponent(endISO)}`;

      const [plRes, salesRes, expRes, cfRes] = await Promise.all([
        api.get(`/reports/profit-loss?${qs}`),
        api.get(`/reports/sales?${qs}&groupBy=daily`),
        api.get(`/reports/expenses?${qs}`),
        api.get(`/reports/cash-flow?${qs}`),
      ]);

      if (plRes.data.success) setProfitLoss(plRes.data.report);
      if (salesRes.data.success) setSalesDaily(salesRes.data.report || []);
      if (expRes.data.success) setExpensesReport(expRes.data.report);
      if (cfRes.data.success) setCashFlow(cfRes.data.report);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load financial reports');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!profitLoss || !cashFlow) return;
    const rows = [
      ['ShopTrack Financial Report', `${startDate} to ${endDate}`],
      [],
      ['Profit & Loss Summary', 'Amount'],
      ['Total Revenue', profitLoss.revenue],
      ['Cost of Goods Sold', profitLoss.costOfGoodsSold],
      ['Gross Profit', profitLoss.grossProfit],
      ['Total Expenses', profitLoss.totalExpenses],
      ['Net Profit', profitLoss.netProfit],
      [],
      ['Cash Flow Summary', 'Amount'],
      ['Cash Inflow (Sales)', cashFlow.cashInflow],
      ['Supplier Payments', cashFlow.cashOutflow?.suppliers || 0],
      ['Operating Expenses', cashFlow.cashOutflow?.expenses || 0],
      ['Net Cash Flow', cashFlow.netCashFlow],
      [],
      ['Daily Sales', 'Total Sales', 'Quantity', 'Count'],
      ...salesDaily.map((d) => [d._id, d.totalSales, d.totalQuantity, d.count]),
    ];

    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `shoptrack-report-${startDate}-to-${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold text-text-primary">Financial Reports</h1>
        <button
          onClick={handleExportCSV}
          disabled={loading || !profitLoss}
          className="btn-primary inline-flex items-center gap-2 self-start disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Date Range */}
      <div className="card flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-field w-auto"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-field w-auto"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card p-8 text-center text-text-secondary">Generating reports...</div>
      ) : (
        <>
          {/* Profit & Loss Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="card">
              <p className="text-xs text-text-secondary">Revenue</p>
              <p className="text-xl font-semibold text-text-primary mt-1">
                {formatCurrency(profitLoss?.revenue, currency)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs text-text-secondary">Cost of Goods Sold</p>
              <p className="text-xl font-semibold text-text-primary mt-1">
                {formatCurrency(profitLoss?.costOfGoodsSold, currency)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs text-text-secondary">Gross Profit</p>
              <p className="text-xl font-semibold text-success mt-1">
                {formatCurrency(profitLoss?.grossProfit, currency)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs text-text-secondary">Operating Expenses</p>
              <p className="text-xl font-semibold text-danger mt-1">
                {formatCurrency(profitLoss?.totalExpenses, currency)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs text-text-secondary">Net Profit</p>
              <p className={`text-xl font-semibold mt-1 ${(profitLoss?.netProfit || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                {formatCurrency(profitLoss?.netProfit, currency)}
              </p>
            </div>
          </div>

          {/* Charts & Cash Flow */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Daily Sales Trend
              </h2>
              {salesDaily.length === 0 ? (
                <p className="text-text-secondary text-center py-12">No sales data for selected period</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesDaily}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                      <Bar dataKey="totalSales" fill="#172B4D" radius={[4, 4, 0, 0]} name="Sales" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card">
              <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-success" />
                Cash Flow Summary
              </h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-green-50 rounded">
                  <span className="text-sm font-medium text-text-primary">Cash Inflow (Customer Payments)</span>
                  <span className="font-semibold text-success">{formatCurrency(cashFlow?.cashInflow, currency)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-red-50 rounded">
                  <span className="text-sm font-medium text-text-primary">Cash Outflow (Supplier Payments)</span>
                  <span className="font-semibold text-danger">
                    {formatCurrency(cashFlow?.cashOutflow?.suppliers, currency)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-red-50 rounded">
                  <span className="text-sm font-medium text-text-primary">Cash Outflow (Expenses)</span>
                  <span className="font-semibold text-danger">
                    {formatCurrency(cashFlow?.cashOutflow?.expenses, currency)}
                  </span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between items-center">
                  <span className="font-semibold text-text-primary">Net Cash Flow</span>
                  <span className={`text-xl font-bold ${(cashFlow?.netCashFlow || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatCurrency(cashFlow?.netCashFlow, currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Expense Breakdown */}
          <div className="card">
            <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Expense Breakdown by Category
            </h2>
            {!expensesReport?.byCategory?.length ? (
              <p className="text-text-secondary text-center py-6">No expenses recorded in this period</p>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Transactions</th>
                      <th>Total Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expensesReport.byCategory.map((cat) => (
                      <tr key={cat._id}>
                        <td className="capitalize font-medium">{cat._id?.replace('_', ' ')}</td>
                        <td>{cat.count}</td>
                        <td className="font-semibold text-danger">{formatCurrency(cat.total, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
