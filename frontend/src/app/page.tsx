"use client";
import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { useIssueStore } from "@/store/useIssueStore";
import { Modal } from "@/components/ui";
import IssueDetail from "@/components/dashboard/IssueDetail";
import Dashboard from "@/components/dashboard/Dashboard";
import ReportForm from "@/components/upload/ReportForm";

// Leaflet map must be client-only
const IssueMap = dynamic(() => import("@/components/map/IssueMap"), { ssr: false });

type Tab = "map" | "dashboard";

export default function Home() {
  const { fetchIssues, fetchStats, showReportModal, setShowReportModal, issues, isLoading } = useIssueStore();
  const [activeTab, setActiveTab] = useState<Tab>("map");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchIssues();
    fetchStats();
    // Refresh every 30s
    const interval = setInterval(() => { fetchIssues(); fetchStats(); }, 30000);
    return () => clearInterval(interval);
  }, []);

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "map", label: "Live Map", icon: "🗺️" },
    { id: "dashboard", label: "Dashboard", icon: "📊" },
  ];

  if (!mounted) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "var(--bg-primary)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 24,
      }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
          style={{ fontSize: 48 }}
        >
          🌐
        </motion.div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          style={{ color: "var(--text-secondary)", fontSize: 16 }}
        >
          Loading CivicAI...
        </motion.p>
      </div>
    );
  }

  return (
    <>
      {/* Animated Background */}
      <div className="bg-mesh" />

      <div style={{ display: "flex", flexDirection: "column", height: "100vh", position: "relative", zIndex: 1 }}>

        {/* ─── TOP NAVBAR ─── */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            padding: "0 20px",
            borderBottom: "1px solid var(--border)",
            background: "rgba(8,11,20,0.8)",
            backdropFilter: "blur(20px)",
            flexShrink: 0,
            zIndex: 100,
            gap: 0,
          }}
        >
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginRight: 32 }}>
            <motion.div
              whileHover={{ rotate: 15 }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
                flexShrink: 0,
              }}
            >
              🌍
            </motion.div>
            <div>
              <h1 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1.1 }}>
                CivicAI
              </h1>
              <p style={{ fontSize: 10, color: "var(--text-muted)", letterSpacing: "0.5px", textTransform: "uppercase" }}>
                Smart Problem Detector
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, flex: 1 }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "var(--radius-md)",
                  border: "none",
                  background: activeTab === tab.id
                    ? "rgba(59,130,246,0.15)"
                    : "transparent",
                  color: activeTab === tab.id ? "#60a5fa" : "var(--text-secondary)",
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  fontSize: 14,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  transition: "all 0.2s ease",
                  position: "relative",
                }}
              >
                {tab.icon} {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="tab-indicator"
                    style={{
                      position: "absolute",
                      bottom: -1,
                      left: 0,
                      right: 0,
                      height: 2,
                      background: "linear-gradient(90deg, #3b82f6, #8b5cf6)",
                      borderRadius: 2,
                    }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Right side actions */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginLeft: "auto" }}>
            {/* Live indicator */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", animation: "pulse 2s infinite" }} />
              <span className="hide-mobile">Live</span>
            </div>

            {/* Issues count */}
            <div style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "6px 12px",
              fontSize: 13,
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}>
              <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>{issues.length}</span>
              <span className="hide-mobile">Issues</span>
            </div>

            {/* Report Button */}
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowReportModal(true)}
              className="btn-primary"
              style={{ padding: "8px 20px", display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}
            >
              <span style={{ fontSize: 16 }}>+</span>
              <span className="hide-mobile">Report Issue</span>
            </motion.button>

            {/* Sidebar toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                color: "var(--text-secondary)",
                width: 36,
                height: 36,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                transition: "all 0.2s ease",
              }}
              title="Toggle sidebar"
            >
              {sidebarOpen ? "◀" : "▶"}
            </button>
          </div>
        </motion.header>

        {/* ─── MAIN CONTENT ─── */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden", position: "relative" }}>

          {/* Left Sidebar */}
          <AnimatePresence initial={false}>
            {sidebarOpen && (
              <motion.aside
                key="sidebar"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 340, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 35 }}
                style={{
                  borderRight: "1px solid var(--border)",
                  background: "var(--bg-secondary)",
                  overflow: "hidden",
                  flexShrink: 0,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div style={{ width: 340, height: "100%", overflowY: "auto" }}>
                  {/* Filter Bar */}
                  <div style={{
                    padding: "16px",
                    borderBottom: "1px solid var(--border)",
                    position: "sticky",
                    top: 0,
                    background: "var(--bg-secondary)",
                    zIndex: 10,
                  }}>
                    <FilterBar />
                  </div>
                  <Dashboard />
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Main Map / Dashboard area */}
          <main style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <AnimatePresence mode="wait">
              {activeTab === "map" ? (
                <motion.div
                  key="map"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  style={{ height: "100%", position: "relative" }}
                >
                  <IssueMap height="100%" />
                </motion.div>
              ) : (
                <motion.div
                  key="dash"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  style={{ height: "100%", overflowY: "auto" }}
                >
                  <FullDashboard />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Issue Detail Panel (right slide-in) */}
      <IssueDetail />

      {/* Report Modal */}
      <Modal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        title="🚨 Report a Civic Issue"
        maxWidth="580px"
      >
        <ReportForm onClose={() => setShowReportModal(false)} />
      </Modal>
    </>
  );
}

// ────────────────────────────────────────────────────────
// FILTER BAR
// ────────────────────────────────────────────────────────
function FilterBar() {
  const { filter, setFilter, fetchIssues } = useIssueStore();

  const handleChange = (key: string, value: string) => {
    setFilter({ [key]: value || undefined });
    setTimeout(fetchIssues, 0);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.8px" }}>
        Filters
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <select
          value={filter.status || ""}
          onChange={(e) => handleChange("status", e.target.value)}
          className="form-input"
          style={{ fontSize: 12, padding: "8px 10px" }}
        >
          <option value="">All Status</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
        <select
          value={filter.severity || ""}
          onChange={(e) => handleChange("severity", e.target.value)}
          className="form-input"
          style={{ fontSize: 12, padding: "8px 10px" }}
        >
          <option value="">All Severity</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────
// FULL DASHBOARD VIEW (for dashboard tab)
// ────────────────────────────────────────────────────────
function FullDashboard() {
  const { issues, stats, isLoading, selectIssue, updateStatus } = useIssueStore();

  return (
    <div style={{ padding: 32, maxWidth: 1200, margin: "0 auto" }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: 32 }}
      >
        <h2 style={{ fontSize: 28, fontWeight: 800, color: "var(--text-primary)", marginBottom: 6 }}>
          Analytics <span className="gradient-text">Dashboard</span>
        </h2>
        <p style={{ color: "var(--text-secondary)", fontSize: 15 }}>
          Real-time overview of civic issues across your city
        </p>
      </motion.div>

      {/* Issue Cards Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {isLoading
          ? [...Array(6)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 160, borderRadius: "var(--radius-lg)" }} />
            ))
          : issues.map((issue, index) => (
              <motion.div
                key={issue.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, type: "spring", stiffness: 200 }}
                className="glass-card"
                style={{ padding: 20, cursor: "pointer" }}
                onClick={() => selectIssue(issue)}
                whileHover={{ y: -4 }}
              >
                <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  {issue.image_url ? (
                    <img
                      src={`http://localhost:8000${issue.image_url}`}
                      alt=""
                      style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 10, flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{
                      width: 72, height: 72, borderRadius: 10, flexShrink: 0,
                      background: "rgba(255,255,255,0.04)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 28,
                      border: "1px solid var(--border)",
                    }}>
                      {issue.category === "Road Damage" ? "🛣️"
                        : issue.category === "Waste Management" ? "🗑️"
                        : issue.category === "Water Leakage" ? "💧"
                        : "⚠️"}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: 14, fontWeight: 700, color: "var(--text-primary)",
                      marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {issue.title}
                    </p>
                    <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10 }}>
                      {issue.location_name || `${issue.latitude.toFixed(3)}, ${issue.longitude.toFixed(3)}`}
                    </p>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <span className={`badge badge-${issue.status}`} style={{ fontSize: 10 }}>
                        {issue.status.replace("_", " ")}
                      </span>
                      <span className={`badge badge-${issue.severity}`} style={{ fontSize: 10 }}>
                        {issue.severity}
                      </span>
                      {issue.ai_detected && (
                        <span style={{
                          fontSize: 10, color: "#60a5fa",
                          background: "rgba(59,130,246,0.1)",
                          padding: "2px 8px", borderRadius: 999,
                        }}>
                          🤖 {issue.ai_detected}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
      </div>

      {!isLoading && issues.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{
            textAlign: "center",
            padding: "80px 32px",
            color: "var(--text-muted)",
          }}
        >
          <div style={{ fontSize: 64, marginBottom: 16 }}>🌆</div>
          <h3 style={{ fontSize: 20, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 8 }}>
            No Issues Reported Yet
          </h3>
          <p>Be the first to report a civic issue in your area!</p>
        </motion.div>
      )}
    </div>
  );
}
