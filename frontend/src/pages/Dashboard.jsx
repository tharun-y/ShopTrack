import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency as formatCurrencyUtil } from '../utils/formatters';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  AlertTriangle,
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';
  const formatCurrency = (amount) => formatCurrencyUtil(amount, currency);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [recentData, setRecentData] = useState(null);
  const [dateFilter, setDateFilter] = useState('today');

  useEffect(() => {
    fetchDashboardData();
  }, [dateFilter]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const { startDate, endDate } = getDateRange(dateFilter);
      
      const [summaryRes, recentRes] = await Promise.all([
        api.get(`/dashboard/summary?startDate=${startDate}&endDate=${endDate}`),
        api.get('/dashboard/recent-transactions'),
      ]);

      if (summaryRes.data.success) {
        setSummary(summaryRes.data.summary);
      }

      if (recentRes.data.success) {
        setRecentData(recentRes.data);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = (filter) => {
    const now = new Date();
    let startDate, endDate;

    switch (filter) {
      case 'today':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        endDate = new Date();
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        endDate = new Date();
        break;
      default:
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
    }

    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-text-secondary">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Date Filter */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-text-primary">Dashboard</h1>
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary mb-1">Total Sales</p>
              <p className="text-2xl font-semibold text-text-primary">
                {formatCurrency(summary?.totalSales)}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-success" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary mb-1">Money Received</p>
              <p className="text-2xl font-semibold text-text-primary">
                {formatCurrency(summary?.totalReceived)}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary mb-1">Total Expenses</p>
              <p className="text-2xl font-semibold text-text-primary">
                {formatCurrency(summary?.totalExpenses)}
              </p>
            </div>
            <div className="p-3 bg-red-100 rounded-lg">
              <TrendingDown className="w-6 h-6 text-danger" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-secondary mb-1">Stock Value</p>
              <p className="text-2xl font-semibold text-text-primary">
                {formatCurrency(summary?.totalStockValue)}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <Package className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Profit & Pending Payments */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Gross Profit</p>
          <p className="text-xl font-semibold text-success">
            {formatCurrency(summary?.grossProfit)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Net Profit</p>
          <p className={`text-xl font-semibold ${(summary?.netProfit || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
            {formatCurrency(summary?.netProfit)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Pending Payments</p>
          <p className="text-sm text-success">From Customers: {formatCurrency(summary?.pendingCustomerPayments)}</p>
          <p className="text-sm text-danger">To Suppliers: {formatCurrency(summary?.pendingSupplierPayments)}</p>
        </div>
      </div>

      {/* Recent Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <div className="card">
          <h3 className="text-lg font-semibold text-text-primary mb-4">Recent Sales</h3>
          {recentData?.recentSales?.length > 0 ? (
            <div className="space-y-3">
              {recentData.recentSales.map((sale) => (
                <div key={sale._id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                  <div>
                    <p className="font-medium text-text-primary">{sale.product?.name}</p>
                    <p className="text-sm text-text-secondary">
                      {sale.customer?.name || 'Walk-in Customer'}
                    </p>
                  </div>
                  <p className="font-semibold text-success">{formatCurrency(sale.totalAmount)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-text-secondary text-center py-8">No recent sales</p>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="card">
          <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center">
            <AlertTriangle className="w-5 h-5 text-warning mr-2" />
            Low Stock Alerts
          </h3>
          {recentData?.lowStockProducts?.length > 0 ? (
            <div className="space-y-3">
              {recentData.lowStockProducts.map((product) => (
                <div key={product._id} className="flex items-center justify-between p-3 bg-orange-50 rounded">
                  <div>
                    <p className="font-medium text-text-primary">{product.name}</p>
                    <p className="text-sm text-text-secondary">Min: {product.minimumStockLevel} {product.unit}</p>
                  </div>
                  <p className="font-semibold text-warning">{product.availableQuantity} {product.unit}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-text-secondary text-center py-8">All products are well stocked</p>
          )}
        </div>
      </div>
    </div>
  );
}
