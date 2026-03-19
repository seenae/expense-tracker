import { useState, useEffect } from "react";
import axios from "axios";
import CategoryChart from "@/components/CategoryChart";
import TrendChart from "@/components/TrendChart";
import StatCard from "@/components/StatCard";
import ComparisonCard from "@/components/ComparisonCard";
import { TrendingDown, TrendingUp, Wallet, PieChart, Calendar } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparisonPeriod, setComparisonPeriod] = useState("month");

  useEffect(() => {
    fetchAnalytics();
    fetchComparison();
  }, [comparisonPeriod]);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API}/analytics`);
      setAnalytics(response.data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  const fetchComparison = async () => {
    try {
      const response = await axios.get(`${API}/analytics/comparison?period=${comparisonPeriod}`);
      setComparison(response.data);
    } catch (error) {
      console.error("Error fetching comparison:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1A3C34]"></div>
      </div>
    );
  }

  if (!analytics || analytics.total_transactions === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400">No data available. Please upload transactions first.</p>
      </div>
    );
  }

  const averagePerTransaction = analytics.total_expenses / analytics.total_transactions;
  const topCategory = analytics.category_breakdown[0];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-[#1A3C34] mb-2">Analytics</h1>
          <p className="text-slate-600">Detailed insights into your spending patterns</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-500" />
          <select
            value={comparisonPeriod}
            onChange={(e) => setComparisonPeriod(e.target.value)}
            className="h-10 rounded-md border-slate-200 focus:border-[#1A3C34] focus:ring-1 focus:ring-[#1A3C34] px-4 bg-white text-sm"
            data-testid="comparison-period-select"
          >
            <option value="week">Weekly Comparison</option>
            <option value="month">Monthly Comparison</option>
          </select>
        </div>
      </div>

      {comparison && (
        <ComparisonCard data={comparison} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Total Expenses"
          value={`₹${analytics.total_expenses.toLocaleString()}`}
          subtitle="All time spending"
          icon={TrendingDown}
          color="#E07A5F"
        />
        <StatCard
          title="Avg Per Transaction"
          value={`₹${averagePerTransaction.toFixed(0)}`}
          subtitle="Average amount"
          icon={Wallet}
          color="#D4A373"
        />
        <StatCard
          title="Top Category"
          value={topCategory?.name || "N/A"}
          subtitle={topCategory ? `₹${topCategory.value.toFixed(0)}` : ""}
          icon={PieChart}
          color="#1A3C34"
        />
        <StatCard
          title="Total Transactions"
          value={analytics.total_transactions.toLocaleString()}
          subtitle="Recorded entries"
          icon={TrendingUp}
          color="#9CAF88"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-slate-100 p-8 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <h3 className="text-2xl font-semibold text-[#1A3C34] mb-6">Spending by Category</h3>
          <CategoryChart data={analytics.category_breakdown} />
          <div className="mt-6 space-y-2">
            {analytics.category_breakdown.map((cat, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-sm font-medium text-slate-700">{cat.name}</span>
                <span className="text-sm font-semibold text-[#1A3C34] data-text">
                  ₹{cat.value.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-8 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <h3 className="text-2xl font-semibold text-[#1A3C34] mb-6">Monthly Spending Trends</h3>
          <TrendChart data={analytics.monthly_trends} />
          <div className="mt-6 space-y-2">
            {analytics.monthly_trends.map((trend, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-sm font-medium text-slate-700">{trend.month}</span>
                <span className="text-sm font-semibold text-[#1A3C34] data-text">
                  ₹{trend.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 p-8 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <h3 className="text-2xl font-semibold text-[#1A3C34] mb-6">Top 10 Vendors</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analytics.top_vendors.map((vendor, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 rounded-lg border border-slate-100 hover:border-[#1A3C34] hover:bg-[#F2F4F1]/30 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F2F4F1] flex items-center justify-center">
                  <span className="text-sm font-bold text-[#1A3C34]">{index + 1}</span>
                </div>
                <p className="font-medium text-slate-700">{vendor.name}</p>
              </div>
              <p className="font-semibold text-[#E07A5F] data-text">
                ₹{vendor.amount.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
