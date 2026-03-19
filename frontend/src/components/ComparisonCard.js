import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function ComparisonCard({ data }) {
  if (!data) return null;

  const { current_period, previous_period, comparison } = data;
  const isPositive = comparison.trend === "down"; // For expenses, down is good
  const isNegative = comparison.trend === "up"; // For expenses, up is bad
  const isNeutral = comparison.trend === "neutral";

  return (
    <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <h3 className="text-lg font-semibold text-[#1A3C34] mb-4">Period Comparison</h3>
      
      <div className="grid grid-cols-2 gap-6 mb-4">
        <div>
          <p className="text-xs text-slate-500 mb-1">{current_period.period_name}</p>
          <p className="text-2xl font-bold text-[#1A3C34] data-text">
            ₹{current_period.total.toLocaleString()}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {current_period.transactions} transactions
          </p>
        </div>
        
        <div>
          <p className="text-xs text-slate-500 mb-1">{previous_period.period_name}</p>
          <p className="text-2xl font-bold text-slate-600 data-text">
            ₹{previous_period.total.toLocaleString()}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {previous_period.transactions} transactions
          </p>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600">Change</span>
          <div className="flex items-center gap-2">
            {isNeutral ? (
              <Minus className="w-4 h-4 text-slate-400" />
            ) : isPositive ? (
              <TrendingDown className="w-4 h-4 text-green-600" />
            ) : (
              <TrendingUp className="w-4 h-4 text-red-600" />
            )}
            <span
              className={`font-semibold ${
                isNeutral
                  ? "text-slate-600"
                  : isPositive
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {comparison.change_percentage > 0 ? "+" : ""}
              {comparison.change_percentage}%
            </span>
            <span className="text-sm text-slate-600 data-text">
              ({comparison.change_amount > 0 ? "+" : ""}₹
              {Math.abs(comparison.change_amount).toLocaleString()})
            </span>
          </div>
        </div>
        {!isNeutral && (
          <p className="text-xs text-slate-500 mt-2">
            {isPositive
              ? "🎉 You spent less this period!"
              : "⚠️ Your spending increased this period"}
          </p>
        )}
      </div>
    </div>
  );
}
