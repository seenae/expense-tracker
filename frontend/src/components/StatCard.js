import { LucideIcon } from "lucide-react";

export default function StatCard({ title, value, subtitle, icon: Icon, trend, color = "#1A3C34" }) {
  return (
    <div
      data-testid="stat-card"
      className="stat-card bg-white rounded-xl border border-slate-100 p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)]"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-600 mb-2">{title}</p>
          <p className="text-3xl font-bold text-[#1A3C34] mb-1 data-text">{value}</p>
          {subtitle && (
            <p className="text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${color}15` }}
          >
            <Icon className="w-6 h-6" style={{ color }} />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-600">{trend}</p>
        </div>
      )}
    </div>
  );
}
