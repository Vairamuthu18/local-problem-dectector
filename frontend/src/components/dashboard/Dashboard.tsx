"use client";
import { motion } from "framer-motion";
import { CountUp, StatusBadge, SeverityBadge, SkeletonCard } from "@/components/ui";
import { useIssueStore } from "@/store/useIssueStore";
import { categoryIcons } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 260, damping: 20 } },
};

interface StatCardProps {
  label: string;
  value: number;
  icon: string;
  color: string;
  gradient: string;
  subtitle?: string;
}

function StatCard({ label, value, icon, color, gradient, subtitle }: StatCardProps) {
  return (
    <motion.div
      variants={itemVariants}
      className="glass-card stat-card"
      style={{ padding: 20, position: "relative", overflow: "hidden" }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      {/* Top gradient bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: gradient, borderRadius: "3px 3px 0 0" }} />
      
      {/* Background icon */}
      <div style={{
        position: "absolute",
        right: -8,
        bottom: -8,
        fontSize: 64,
        opacity: 0.07,
        filter: "grayscale(100%)",
        userSelect: "none",
        lineHeight: 1,
      }}>
        {icon}
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 8 }}>
            {label}
          </p>
          <p style={{ fontSize: 36, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1 }}>
            <CountUp end={value} duration={1.2} />
          </p>
          {subtitle && (
            <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>{subtitle}</p>
          )}
        </div>
        <div style={{
          width: 44,
          height: 44,
          borderRadius: "var(--radius-md)",
          background: `${color}15`,
          border: `1px solid ${color}25`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 20,
          flexShrink: 0,
        }}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
}

const PIE_COLORS = ["#ef4444", "#f97316", "#f59e0b", "#3b82f6"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 13,
        color: "var(--text-primary)",
      }}>
        <p style={{ fontWeight: 600 }}>{label || payload[0].name}</p>
        <p style={{ color: "#60a5fa" }}>Count: {payload[0].value}</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { stats, issues, isLoading, selectIssue, updateStatus } = useIssueStore();

  if (isLoading && !stats) {
    return (
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        {[...Array(4)].map((_, i) => (
          <SkeletonCard key={i} className="" style={{ height: 100 }} />
        ))}
      </div>
    );
  }

  const statCards: StatCardProps[] = [
    {
      label: "Total Issues",
      value: stats?.total || 0,
      icon: "📊",
      color: "#3b82f6",
      gradient: "linear-gradient(90deg, #3b82f6, #06b6d4)",
      subtitle: "All time reports",
    },
    {
      label: "Open Issues",
      value: stats?.open || 0,
      icon: "🔴",
      color: "#ef4444",
      gradient: "linear-gradient(90deg, #ef4444, #f97316)",
      subtitle: "Needs attention",
    },
    {
      label: "In Progress",
      value: stats?.in_progress || 0,
      icon: "🟡",
      color: "#f59e0b",
      gradient: "linear-gradient(90deg, #f59e0b, #f97316)",
      subtitle: "Being resolved",
    },
    {
      label: "Resolved",
      value: stats?.resolved || 0,
      icon: "✅",
      color: "#10b981",
      gradient: "linear-gradient(90deg, #10b981, #06b6d4)",
      subtitle: "Issues fixed",
    },
  ];

  // Chart data
  const severityData = [
    { name: "Critical", value: stats?.critical || 0, color: "#ef4444" },
    { name: "High", value: stats?.high || 0, color: "#f97316" },
    { name: "Medium", value: stats?.medium || 0, color: "#f59e0b" },
    { name: "Low", value: stats?.low || 0, color: "#3b82f6" },
  ];

  const categoryData = Object.entries(stats?.by_category || {})
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6)
    .map(([name, count]) => ({ name: name.replace(" ", "\n"), count }));

  return (
    <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 20, height: "100%", overflowY: "auto" }}>
      
      {/* Stat Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
      >
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </motion.div>

      {/* Severity Distribution */}
      {stats && stats.total > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card"
          style={{ padding: 20 }}
        >
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", marginBottom: 16 }}>
            Severity Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie
                data={severityData.filter(d => d.value > 0)}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={60}
                paddingAngle={4}
                dataKey="value"
              >
                {severityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
            {severityData.map((d) => (
              <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: d.color, flexShrink: 0 }} />
                {d.name}: <strong style={{ color: "var(--text-primary)" }}>{d.value}</strong>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Category Chart */}
      {categoryData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card"
          style={{ padding: 20 }}
        >
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", marginBottom: 16 }}>
            Issues by Category
          </h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={categoryData} layout="vertical" margin={{ left: 0, right: 10 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={100}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="url(#barGrad)" radius={[0, 4, 4, 0]} maxBarSize={16} />
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      {/* Recent Issues List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="glass-card"
        style={{ padding: 20 }}
      >
        <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", marginBottom: 16 }}>
          Recent Issues
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {issues.slice(0, 8).map((issue, index) => (
            <motion.div
              key={issue.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 + index * 0.05 }}
              onClick={() => selectIssue(issue)}
              style={{
                padding: "12px 0",
                borderBottom: index < Math.min(issues.length, 8) - 1 ? "1px solid var(--border)" : "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 12,
                transition: "all 0.2s ease",
              }}
              whileHover={{ x: 4 }}
            >
              <div style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: "rgba(255,255,255,0.04)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
                flexShrink: 0,
              }}>
                {categoryIcons[issue.category] || "⚠️"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  marginBottom: 2,
                }}>
                  {issue.title}
                </p>
                <p style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {issue.location_name || `${issue.latitude.toFixed(4)}, ${issue.longitude.toFixed(4)}`}
                </p>
              </div>
              <StatusBadge status={issue.status} />
            </motion.div>
          ))}
          {issues.length === 0 && (
            <p style={{ color: "var(--text-muted)", fontSize: 13, textAlign: "center", padding: "20px 0" }}>
              No issues reported yet. Be the first! 🚀
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
