import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import StatCard from "@/components/StatCard";
import CategoryChart from "@/components/CategoryChart";
import TrendChart from "@/components/TrendChart";
import { Wallet, TrendingDown, Receipt, ArrowUpRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentTransactions, setRecentTransactions] = useState([]);

  useEffect(() => {
    fetchAnalytics();
    fetchRecentTransactions();
  }, []);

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

  const fetchRecentTransactions = async () => {
    try {
      const response = await axios.get(`${API}/transactions?limit=5`);
      setRecentTransactions(response.data);
    } catch (error) {
      console.error("Error fetching transactions:", error);
    }
  };

  const handleCategorize = async () => {
    toast.promise(
      axios.post(`${API}/categorize`),
      {
        loading: "Categorizing transactions with AI...",
        success: (response) => {
          fetchAnalytics();
          fetchRecentTransactions();
          return `${response.data.categorized_count} transactions categorized successfully!`;
        },
        error: "Failed to categorize transactions",
      }
    );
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
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-20 h-20 rounded-2xl bg-[#F2F4F1] flex items-center justify-center mb-6">
          <Wallet className="w-10 h-10 text-[#1A3C34]" />
        </div>
        <h2 className="text-2xl font-bold text-[#1A3C34] mb-2">No Transactions Yet</h2>
        <p className="text-slate-600 mb-8 text-center max-w-md">
          Upload your ICICI bank statement to start analyzing your expenses
        </p>
        <Button
          data-testid="upload-first-statement-btn"
          onClick={() => navigate("/upload")}
          className="bg-[#1A3C34] hover:bg-[#1A3C34]/90 text-white px-6 py-3 rounded-md font-medium"
        >
          Upload Statement
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-[#1A3C34] mb-2">Dashboard</h1>
          <p className="text-slate-600">Overview of your financial health</p>
        </div>
        <Button
          data-testid="ai-categorize-btn"
          onClick={handleCategorize}
          className="bg-[#1A3C34] hover:bg-[#1A3C34]/90 text-white px-6 py-3 rounded-md font-medium flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          AI Categorize
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Total Expenses"
          value={`₹${analytics.total_expenses.toLocaleString()}`}
          subtitle="All time"
          icon={TrendingDown}
          color="#E07A5F"
        />
        <StatCard
          title="Total Transactions"
          value={analytics.total_transactions.toLocaleString()}
          subtitle="Recorded entries"
          icon={Receipt}
          color="#1A3C34"
        />
        <StatCard
          title="Categories"
          value={analytics.category_breakdown.length}
          subtitle="Expense categories"
          icon={Wallet}
          color="#D4A373"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <h3 className="text-xl font-semibold text-[#1A3C34] mb-4">Category Breakdown</h3>
          <CategoryChart data={analytics.category_breakdown} />
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <h3 className="text-xl font-semibold text-[#1A3C34] mb-4">Monthly Trends</h3>
          <TrendChart data={analytics.monthly_trends} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-[#1A3C34]">Recent Transactions</h3>
          <Button
            data-testid="view-all-transactions-btn"
            onClick={() => navigate("/transactions")}
            variant="ghost"
            className="text-sm text-[#1A3C34] hover:bg-[#F2F4F1] flex items-center gap-1"
          >
            View all
            <ArrowUpRight className="w-4 h-4" />
          </Button>
        </div>
        {recentTransactions.length > 0 ? (
          <div className="space-y-3">
            {recentTransactions.map((txn) => (
              <div
                key={txn.id}
                data-testid="transaction-item"
                className="flex items-center justify-between p-4 rounded-lg border border-slate-100 hover:border-[#1A3C34] hover:bg-[#F2F4F1]/30 transition-all"
              >
                <div className="flex-1">
                  <p className="font-medium text-[#1A3C34]">{txn.vendor}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-500">{txn.date}</span>
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-800">
                      {txn.category}
                    </span>
                  </div>
                </div>
                <p className="text-lg font-semibold text-[#E07A5F] data-text">
                  -₹{txn.amount.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400 text-center py-8">No transactions found</p>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <h3 className="text-xl font-semibold text-[#1A3C34] mb-4">Top Vendors</h3>
        <div className="space-y-3">
          {analytics.top_vendors.slice(0, 5).map((vendor, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-3 flex-1">
                <div className="w-8 h-8 rounded-full bg-[#F2F4F1] flex items-center justify-center">
                  <span className="text-sm font-semibold text-[#1A3C34]">{index + 1}</span>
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
