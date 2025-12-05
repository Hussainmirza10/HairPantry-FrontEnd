import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Package,
  Trash2,
  Calendar,
  Clock,
} from 'lucide-react';
import { ProductAnalytics, ChartData } from '../types';
import { apiService } from '../services/api';

interface RecentActivity {
  id: number;
  action: string;
  productName: string;
  qrCode: string;
  notes?: string;
  createdAt: string;
  oldQuantity?: number;
  newQuantity?: number;
  oldPrice?: number;
  newPrice?: number;
}

const Analytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<ProductAnalytics>({
    totalProducts: 0,
    activeProducts: 0,
    removedProducts: 0,
    productsAddedToday: 0,
    productsRemovedToday: 0,
    productsAddedThisWeek: 0,
    productsRemovedThisWeek: 0,
    productsAddedThisMonth: 0,
    productsRemovedThisMonth: 0,
  });

  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  // Load analytics data from API
  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        const [statsData, activityData, chartDataResponse] = await Promise.all([
          apiService.getStatistics(),
          apiService.getRecentActivity(10),
          apiService.getChartData(timeRange),
        ]);

        // Map statistics - handle both camelCase and PascalCase
        const stats: any = statsData;
        console.log('Statistics data received:', stats);
        
        setAnalytics({
          totalProducts: stats.totalProducts ?? stats.TotalProducts ?? 0,
          activeProducts: stats.activeProducts ?? stats.ActiveProducts ?? 0,
          removedProducts: stats.removedProducts ?? stats.RemovedProducts ?? 0,
          productsAddedToday: stats.productsAddedToday ?? stats.ProductsAddedToday ?? 0,
          productsRemovedToday: stats.productsRemovedToday ?? stats.ProductsRemovedToday ?? 0,
          productsAddedThisWeek: stats.productsAddedThisWeek ?? stats.ProductsAddedThisWeek ?? 0,
          productsRemovedThisWeek: stats.productsRemovedThisWeek ?? stats.ProductsRemovedThisWeek ?? 0,
          productsAddedThisMonth: stats.productsAddedThisMonth ?? stats.ProductsAddedThisMonth ?? 0,
          productsRemovedThisMonth: stats.productsRemovedThisMonth ?? stats.ProductsRemovedThisMonth ?? 0,
        });

        // Map recent activity
        const activities: any[] = Array.isArray(activityData) ? activityData : [];
        console.log('Activity data received:', activities);
        
        setRecentActivity(activities.map((a: any) => ({
          id: a.id ?? a.Id ?? 0,
          action: a.action ?? a.Action ?? '',
          productName: a.productName ?? a.ProductName ?? '',
          qrCode: a.qrCode ?? a.QrCode ?? '',
          notes: a.notes ?? a.Notes,
          createdAt: a.createdAt ?? a.CreatedAt ?? new Date().toISOString(),
          oldQuantity: a.oldQuantity ?? a.OldQuantity,
          newQuantity: a.newQuantity ?? a.NewQuantity,
          oldPrice: a.oldPrice ?? a.OldPrice,
          newPrice: a.newPrice ?? a.NewPrice,
        })));

        // Map chart data
        const chart: any[] = Array.isArray(chartDataResponse) ? chartDataResponse : [];
        console.log('Chart data received:', chart);
        
        setChartData(chart.map((c: any) => ({
          name: c.name ?? c.Name ?? '',
          value: c.value ?? c.Value ?? 0,
          date: c.date ?? c.Date,
        })));
      } catch (error) {
        console.error('Error loading analytics:', error);
        // Keep default values on error
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, [timeRange]);

  const statusData = [
    { name: 'Active Products', value: analytics.activeProducts, color: '#10B981' },
    { name: 'Removed Products', value: analytics.removedProducts, color: '#EF4444' },
  ];

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return date.toLocaleDateString();
  };

  const getActivityIcon = (action: string) => {
    switch (action.toLowerCase()) {
      case 'created':
        return TrendingUp;
      case 'removed':
        return Trash2;
      case 'updated':
      case 'quantitychanged':
        return Calendar;
      default:
        return Package;
    }
  };

  const getActivityColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'created':
        return { bg: 'bg-green-50', iconBg: 'bg-green-100', iconColor: 'text-green-600', textColor: 'text-green-600' };
      case 'removed':
        return { bg: 'bg-red-50', iconBg: 'bg-red-100', iconColor: 'text-red-600', textColor: 'text-red-600' };
      case 'updated':
      case 'quantitychanged':
        return { bg: 'bg-blue-50', iconBg: 'bg-blue-100', iconColor: 'text-blue-600', textColor: 'text-blue-600' };
      default:
        return { bg: 'bg-gray-50', iconBg: 'bg-gray-100', iconColor: 'text-gray-600', textColor: 'text-gray-600' };
    }
  };

  const getTimeRangeLabel = () => {
    switch (timeRange) {
      case 'week':
        return 'This Week';
      case 'month':
        return 'This Month';
      case 'year':
        return 'This Year';
      default:
        return 'This Week';
    }
  };

  const statsCards = [
    {
      title: 'Total Products',
      value: analytics.totalProducts,
      icon: Package,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Active Products',
      value: analytics.activeProducts,
      icon: Package,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Removed Products',
      value: analytics.removedProducts,
      icon: Trash2,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
    },
    {
      title: `Added ${getTimeRangeLabel()}`,
      value: timeRange === 'week' ? analytics.productsAddedThisWeek : 
             timeRange === 'month' ? analytics.productsAddedThisMonth : 0,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics Dashboard</h1>
        <p className="text-gray-600">Track your product management performance</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statsCards.map((stat, index) => (
          <div key={index} className="card">
            <div className="flex items-center">
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                {loading ? (
                  <div className="animate-pulse bg-gray-200 h-8 w-16 rounded mt-1"></div>
                ) : (
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Time Range Selector */}
      <div className="mb-6">
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
          {(['week', 'month', 'year'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                timeRange === range
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {range.charAt(0).toUpperCase() + range.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Product Status Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {statusData.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center">
                  <div
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-gray-600">{item.name}</span>
                </div>
                <span className="text-sm font-medium text-gray-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Product Activity - {getTimeRangeLabel()}
          </h3>
          <div className="h-64">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                <p>No data available for this period</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mt-8">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentActivity.map((activity) => {
                const Icon = getActivityIcon(activity.action);
                const colors = getActivityColor(activity.action);
                const actionLabel = activity.action === 'Created' ? 'Product Added' :
                                  activity.action === 'Removed' ? 'Product Removed' :
                                  activity.action === 'QuantityChanged' ? 'Quantity Updated' :
                                  activity.action === 'Updated' ? 'Product Updated' :
                                  activity.action;

                return (
                  <div key={activity.id} className={`flex items-center space-x-4 p-4 ${colors.bg} rounded-lg`}>
                    <div className={`p-2 ${colors.iconBg} rounded-full`}>
                      <Icon className={`h-4 w-4 ${colors.iconColor}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{actionLabel}</p>
                      <p className="text-sm text-gray-600">
                        {activity.productName || activity.qrCode}
                        {activity.action === 'QuantityChanged' && activity.oldQuantity !== null && activity.newQuantity !== null && (
                          <span className="ml-2">
                            ({activity.oldQuantity} → {activity.newQuantity})
                          </span>
                        )}
                        {' - '}
                        {formatTimeAgo(activity.createdAt)}
                      </p>
                    </div>
                    <span className={`text-xs ${colors.textColor} font-medium`}>
                      {activity.action === 'Created' ? '+1' : activity.action === 'Removed' ? '-1' : '~'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
