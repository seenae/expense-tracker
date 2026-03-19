import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function TrendChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <p>No data available</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E2E2" />
        <XAxis dataKey="month" stroke="#64748B" style={{ fontSize: '12px' }} />
        <YAxis stroke="#64748B" style={{ fontSize: '12px' }} />
        <Tooltip
          formatter={(value) => `₹${value.toFixed(2)}`}
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #E2E2E2',
            borderRadius: '8px',
          }}
        />
        <Bar dataKey="amount" fill="#1A3C34" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
