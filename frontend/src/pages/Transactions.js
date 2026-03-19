import { useState, useEffect } from "react";
import axios from "axios";
import { Search, Filter, Trash2, Edit2, Check, X, Calendar } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categories, setCategories] = useState([]);
  const [categorySuggestions, setCategorySuggestions] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editCategory, setEditCategory] = useState("");
  const [learnMapping, setLearnMapping] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [hasLearnedMapping, setHasLearnedMapping] = useState(false);
  const [originalLearnedCategory, setOriginalLearnedCategory] = useState("");
  const [dateRange, setDateRange] = useState("all");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  useEffect(() => {
    fetchTransactions();
    fetchCategorySuggestions();
  }, [dateRange, customStartDate, customEndDate]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchQuery, selectedCategory]);

  const fetchTransactions = async () => {
    try {
      let url = `${API}/transactions?limit=1000`;
      
      // Calculate date range based on selection
      const today = new Date();
      let startDate = null;
      let endDate = today.toLocaleDateString('en-GB').replace(/\//g, '/');
      
      if (dateRange === "1month") {
        const oneMonthAgo = new Date(today.setMonth(today.getMonth() - 1));
        startDate = oneMonthAgo.toLocaleDateString('en-GB').replace(/\//g, '/');
      } else if (dateRange === "3months") {
        const threeMonthsAgo = new Date(today.setMonth(today.getMonth() - 3));
        startDate = threeMonthsAgo.toLocaleDateString('en-GB').replace(/\//g, '/');
      } else if (dateRange === "6months") {
        const sixMonthsAgo = new Date(today.setMonth(today.getMonth() - 6));
        startDate = sixMonthsAgo.toLocaleDateString('en-GB').replace(/\//g, '/');
      } else if (dateRange === "1year") {
        const oneYearAgo = new Date(today.setFullYear(today.getFullYear() - 1));
        startDate = oneYearAgo.toLocaleDateString('en-GB').replace(/\//g, '/');
      } else if (dateRange === "custom" && customStartDate && customEndDate) {
        startDate = customStartDate;
        endDate = customEndDate;
      }
      
      if (startDate) {
        url += `&start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`;
      }
      
      const response = await axios.get(url);
      setTransactions(response.data);
      
      const uniqueCategories = [...new Set(response.data.map(t => t.category))];
      setCategories(uniqueCategories);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      toast.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategorySuggestions = async () => {
    try {
      const response = await axios.get(`${API}/categories/suggestions`);
      setCategorySuggestions(response.data);
    } catch (error) {
      console.error("Error fetching category suggestions:", error);
    }
  };

  const filterTransactions = () => {
    let filtered = transactions;

    if (searchQuery) {
      filtered = filtered.filter(
        (t) =>
          t.vendor.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.remarks.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter((t) => t.category === selectedCategory);
    }

    setFilteredTransactions(filtered);
  };

  const handleStartEdit = (transaction) => {
    setEditingId(transaction.id);
    setEditCategory(transaction.category);
    setLearnMapping(false);
    setShowAddCategory(false);
    setNewCategoryName("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditCategory("");
    setLearnMapping(false);
    setShowAddCategory(false);
    setNewCategoryName("");
  };

  const handleAddCustomCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    try {
      await axios.post(`${API}/categories/custom?name=${encodeURIComponent(newCategoryName.trim())}`);
      toast.success("Custom category added successfully!");
      setEditCategory(newCategoryName.trim());
      setShowAddCategory(false);
      setNewCategoryName("");
      fetchCategorySuggestions();
    } catch (error) {
      console.error("Error adding custom category:", error);
      toast.error(error.response?.data?.detail || "Failed to add custom category");
    }
  };

  const handleSaveCategory = async (transactionId) => {
    try {
      await axios.put(`${API}/transactions/${transactionId}`, {
        category: editCategory,
        learn_mapping: learnMapping
      });
      
      const message = learnMapping 
        ? `Category updated and learned! Future transactions from this vendor will be auto-categorized.`
        : "Category updated successfully";
      
      toast.success(message);
      setEditingId(null);
      setEditCategory("");
      setLearnMapping(false);
      fetchTransactions();
    } catch (error) {
      console.error("Error updating transaction:", error);
      toast.error("Failed to update category");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this transaction?")) {
      return;
    }

    try {
      await axios.delete(`${API}/transactions/${id}`);
      toast.success("Transaction deleted successfully");
      fetchTransactions();
    } catch (error) {
      console.error("Error deleting transaction:", error);
      toast.error("Failed to delete transaction");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1A3C34]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-[#1A3C34] mb-2">Transactions</h1>
        <p className="text-slate-600">View and manage all your transactions</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                data-testid="search-transactions-input"
                type="text"
                placeholder="Search by vendor or remarks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 rounded-md border-slate-200 focus:border-[#1A3C34] focus:ring-1 focus:ring-[#1A3C34]"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              <select
                data-testid="category-filter-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-11 rounded-md border-slate-200 focus:border-[#1A3C34] focus:ring-1 focus:ring-[#1A3C34] px-4 bg-white"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="h-11 rounded-md border-slate-200 focus:border-[#1A3C34] focus:ring-1 focus:ring-[#1A3C34] px-4 bg-white"
                data-testid="date-range-select"
              >
                <option value="all">All Time</option>
                <option value="1month">Last 1 Month</option>
                <option value="3months">Last 3 Months</option>
                <option value="6months">Last 6 Months</option>
                <option value="1year">Last 1 Year</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {dateRange === "custom" && (
              <>
                <Input
                  type="text"
                  placeholder="Start (DD/MM/YYYY)"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="h-11 w-40"
                  data-testid="custom-start-date"
                />
                <Input
                  type="text"
                  placeholder="End (DD/MM/YYYY)"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="h-11 w-40"
                  data-testid="custom-end-date"
                />
              </>
            )}
          </div>
        </div>

        <div className="text-sm text-slate-600 mb-4">
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </div>

        {filteredTransactions.length > 0 ? (
          <div className="space-y-2">
            {filteredTransactions.map((txn) => (
              <div
                key={txn.id}
                data-testid="transaction-row"
                className="flex items-center justify-between p-4 rounded-lg border border-slate-100 hover:border-[#1A3C34] hover:bg-[#F2F4F1]/30 transition-all"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <p className="font-semibold text-[#1A3C34]">{txn.vendor}</p>
                    {editingId === txn.id ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        {!showAddCategory ? (
                          <>
                            <select
                              value={editCategory}
                              onChange={(e) => {
                                if (e.target.value === "__add_new__") {
                                  setShowAddCategory(true);
                                  setEditCategory("");
                                } else {
                                  setEditCategory(e.target.value);
                                }
                              }}
                              className="text-xs px-2 py-1 rounded-md border border-[#1A3C34] focus:ring-1 focus:ring-[#1A3C34]"
                              data-testid={`category-select-${txn.id}`}
                            >
                              <option value="">Select category...</option>
                              {categorySuggestions.map((cat) => (
                                <option key={cat.name} value={cat.name}>
                                  {cat.name}
                                </option>
                              ))}
                              <option value="__add_new__">+ Add New Category</option>
                            </select>
                            <label className="flex items-center gap-1 text-xs text-slate-600">
                              <input
                                type="checkbox"
                                checked={learnMapping}
                                onChange={(e) => setLearnMapping(e.target.checked)}
                                className="rounded"
                                data-testid={`learn-checkbox-${txn.id}`}
                              />
                              <span className="whitespace-nowrap">Learn this</span>
                            </label>
                            <Button
                              size="sm"
                              onClick={() => handleSaveCategory(txn.id)}
                              disabled={!editCategory}
                              className="bg-[#1A3C34] hover:bg-[#1A3C34]/90 h-7 px-2 disabled:opacity-50"
                              data-testid={`save-category-${txn.id}-btn`}
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={handleCancelEdit}
                              className="h-7 px-2"
                              data-testid={`cancel-edit-${txn.id}-btn`}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Input
                              type="text"
                              placeholder="New category name..."
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              className="h-7 text-xs px-2 w-40"
                              data-testid={`new-category-input-${txn.id}`}
                              autoFocus
                            />
                            <Button
                              size="sm"
                              onClick={handleAddCustomCategory}
                              className="bg-[#1A3C34] hover:bg-[#1A3C34]/90 h-7 px-2"
                              data-testid={`add-custom-category-btn-${txn.id}`}
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setShowAddCategory(false);
                                setNewCategoryName("");
                              }}
                              className="h-7 px-2"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    ) : (
                      <>
                        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-800">
                          {txn.category}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStartEdit(txn)}
                          className="h-7 px-2 text-slate-600 hover:text-[#1A3C34]"
                          data-testid={`edit-category-${txn.id}-btn`}
                        >
                          <Edit2 className="w-3 h-3" />
                        </Button>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 truncate max-w-2xl">{txn.remarks}</p>
                  <p className="text-xs text-slate-400 mt-1">{txn.date}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-semibold text-[#E07A5F] data-text">
                      -₹{txn.amount.toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-500 data-text">
                      Bal: ₹{txn.balance.toFixed(2)}
                    </p>
                  </div>
                  <Button
                    data-testid={`delete-transaction-${txn.id}-btn`}
                    onClick={() => handleDelete(txn.id)}
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-slate-400">No transactions found</p>
          </div>
        )}
      </div>

      {categorySuggestions.length > 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-6">
          <h4 className="font-semibold text-blue-900 mb-3">💡 How Manual Categorization Works</h4>
          <ul className="text-sm text-blue-800 space-y-2">
            <li>• Click the edit icon next to any transaction to change its category</li>
            <li>• Check "Learn this" to automatically categorize future transactions from the same vendor</li>
            <li>• Once learned, all past and future transactions from that vendor will be auto-categorized</li>
          </ul>
        </div>
      )}
    </div>
  );
}
