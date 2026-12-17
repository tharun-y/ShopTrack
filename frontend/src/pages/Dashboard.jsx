import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency as formatCurrencyUtil } from '../utils/formatters';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  AlertTriangle,
  ShoppingCart,
  TruckIcon,
  Droplets,
  Receipt,
  CreditCard,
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

  const quickActions = [
    {
      label: 'Sell Item',
      sub: 'Record a sale',
      to: '/sales',
      icon: ShoppingCart,
      bg: 'bg-green-50 hover:bg-green-100 border-green-200 text-green-800',
      iconBg: 'bg-green-600 text-white',
    },
    {
      label: 'Buy Stock',
      sub: 'Add new load',
      to: '/stock',
      icon: TruckIcon,
      bg: 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-800',
      iconBg: 'bg-blue-600 text-white',
    },
    {
      label: 'Make Oil',
      sub: 'Find final price',
      to: '/processing',
      icon: Droplets,
      bg: 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900',
      iconBg: 'bg-amber-600 text-white',
    },
    {
      label: 'Add Expense',
      sub: 'Labour, rent, bills',
      to: '/expenses',
      icon: Receipt,
      bg: 'bg-red-50 hover:bg-red-100 border-red-200 text-red-800',
      iconBg: 'bg-red-600 text-white',
    },
    {
      label: 'Money In / Out',
      sub: 'Give or take cash',
      to: '/payments',
      icon: CreditCard,
      bg: 'bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-800',
      iconBg: 'bg-purple-600 text-white',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-text-secondary text-lg">Loading your shop...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Shop Home</h1>
          <p className="text-sm text-text-secondary">Tap a big button below to do daily work</p>
        </div>
        <div className="flex gap-2">
          {[
            { value: 'today', label: 'Today' },
            { value: 'week', label: '7 Days' },
            { value: 'month', label: '30 Days' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDateFilter(opt.value)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                dateFilter === opt.value
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-text-primary border-border hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Big Quick Action Buttons for Easy Use */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.to}
              className={`flex flex-col items-center text-center p-4 rounded-xl border-2 transition-all shadow-sm ${action.bg}`}
            >
              <div className={`p-3 rounded-full mb-2 ${action.iconBg}`}>
                <Icon className="w-6 h-6" />
              </div>
              <span className="font-bold text-base">{action.label}</span>
              <span className="text-xs opacity-80 mt-0.5">{action.sub}</span>
            </Link>
          );
        })}
      </div>

      {/* Simple Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-text-secondary mb-1">Total Sales</p>
              <p className="text-2xl font-bold text-text-primary">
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
              <p className="text-sm font-medium text-text-secondary mb-1">Cash Received</p>
              <p className="text-2xl font-bold text-text-primary">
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
              <p className="text-sm font-medium text-text-secondary mb-1">Total Expenses</p>
              <p className="text-2xl font-bold text-danger">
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
              <p className="text-sm font-medium text-text-secondary mb-1">Stock Value</p>
              <p className="text-2xl font-bold text-text-primary">
                {formatCurrency(summary?.totalStockValue)}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <Package className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Profit & Pending Money */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <p className="text-sm font-medium text-text-secondary mb-1">Sales Profit</p>
          <p className="text-2xl font-bold text-success">
            {formatCurrency(summary?.grossProfit)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm font-medium text-text-secondary mb-1">Final Profit (After Expenses)</p>
          <p className={`text-2xl font-bold ${(summary?.netProfit || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
            {formatCurrency(summary?.netProfit)}
          </p>
        </div>

        <div className="card space-y-1">
          <p className="text-sm font-medium text-text-secondary">Pending Money</p>
          <p className="text-base font-semibold text-success">
            To Collect (Buyers): {formatCurrency(summary?.pendingCustomerPayments)}
          </p>
          <p className="text-base font-semibold text-danger">
            To Pay (Sellers): {formatCurrency(summary?.pendingSupplierPayments)}
          </p>
        </div>
      </div>

      {/* Recent Sales & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-text-primary mb-4">Last 5 Sales</h3>
          {recentData?.recentSales?.length > 0 ? (
            <div className="space-y-3">
              {recentData.recentSales.map((sale) => (
                <div key={sale._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-text-primary">{sale.product?.name}</p>
                    <p className="text-sm text-text-secondary">
                      {sale.customer?.name || 'Walk-in Buyer'}
                    </p>
                  </div>
                  <p className="font-bold text-success">{formatCurrency(sale.totalAmount)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-text-secondary text-center py-8">No sales yet</p>
          )}
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center">
            <AlertTriangle className="w-5 h-5 text-warning mr-2" />
            Low Stock Warning
          </h3>
          {recentData?.lowStockProducts?.length > 0 ? (
            <div className="space-y-3">
              {recentData.lowStockProducts.map((product) => (
                <div key={product._id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-text-primary">{product.name}</p>
                    <p className="text-sm text-text-secondary">Need at least: {product.minimumStockLevel} {product.unit}</p>
                  </div>
                  <p className="font-bold text-warning">{product.availableQuantity} {product.unit} left</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-text-secondary text-center py-8">All items have enough stock</p>
          )}
        </div>
      </div>
    </div>
  );
}
