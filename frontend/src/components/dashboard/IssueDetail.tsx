"use client";
import { motion, AnimatePresence } from "framer-motion";
import { useIssueStore } from "@/store/useIssueStore";
import { categoryIcons, severityColors } from "@/lib/api";
import { StatusBadge, SeverityBadge } from "@/components/ui";
import { useState } from "react";

export default function IssueDetailPanel() {
  const { selectedIssue, selectIssue, updateStatus, upvoteIssue, deleteIssue } = useIssueStore();
  const [isUpdating, setIsUpdating] = useState(false);
  const [hasUpvoted, setHasUpvoted] = useState(false);

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedIssue || isUpdating) return;
    setIsUpdating(true);
    try {
      await updateStatus(selectedIssue.id, newStatus);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpvote = async () => {
    if (!selectedIssue || hasUpvoted) return;
    setHasUpvoted(true);
    await upvoteIssue(selectedIssue.id);
  };

  const handleDelete = async () => {
    if (!selectedIssue) return;
    if (confirm("Delete this issue? This cannot be undone.")) {
      await deleteIssue(selectedIssue.id);
    }
  };

  return (
    <AnimatePresence>
      {selectedIssue && (
        <motion.div
          key={selectedIssue.id}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          style={{
            position: "fixed",
            right: 0,
            top: 0,
            bottom: 0,
            width: 380,
            background: "var(--bg-card)",
            borderLeft: "1px solid var(--border)",
            zIndex: 500,
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
          }}
        >
          {/* Header */}
          <div style={{
            padding: "20px 24px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            background: "var(--bg-card)",
            zIndex: 10,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 24 }}>{categoryIcons[selectedIssue.category] || "⚠️"}</span>
              <div>
                <p style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Issue #{selectedIssue.id}
                </p>
                <p style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>
                  {selectedIssue.category}
                </p>
              </div>
            </div>
            <button
              onClick={() => selectIssue(null)}
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "none",
                borderRadius: 8,
                color: "var(--text-secondary)",
                width: 32,
                height: 32,
                cursor: "pointer",
                fontSize: 18,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ×
            </button>
          </div>

          <div style={{ padding: 24, flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
            
            {/* Image */}
            {selectedIssue.image_url && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ borderRadius: "var(--radius-md)", overflow: "hidden", position: "relative" }}
              >
                <img
                  src={`http://localhost:8000${selectedIssue.image_url}`}
                  alt={selectedIssue.title}
                  style={{ width: "100%", height: 200, objectFit: "cover" }}
                />
                {selectedIssue.ai_detected && (
                  <div style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    background: "linear-gradient(transparent, rgba(0,0,0,0.85))",
                    padding: "16px 14px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}>
                    <span style={{ fontSize: 16 }}>🤖</span>
                    <div>
                      <p style={{ fontSize: 11, color: "#94a3b8", marginBottom: 2 }}>AI Detected</p>
                      <p style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>
                        {selectedIssue.ai_detected}
                        {selectedIssue.ai_confidence && (
                          <span style={{ fontSize: 12, color: "#60a5fa", fontWeight: 400, marginLeft: 6 }}>
                            ({Math.round(selectedIssue.ai_confidence * 100)}%)
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Title & Badges */}
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-primary)", marginBottom: 12, lineHeight: 1.3 }}>
                {selectedIssue.title}
              </h2>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <StatusBadge status={selectedIssue.status} />
                <SeverityBadge severity={selectedIssue.severity} />
              </div>
            </div>

            {/* Description */}
            {selectedIssue.description && (
              <div style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                padding: 14,
              }}>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  {selectedIssue.description}
                </p>
              </div>
            )}

            {/* Meta Info */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                { label: "📍 Location", value: selectedIssue.location_name || `${selectedIssue.latitude.toFixed(4)}, ${selectedIssue.longitude.toFixed(4)}` },
                { label: "👤 Reporter", value: selectedIssue.reporter_name || "Anonymous" },
                { label: "📅 Reported", value: new Date(selectedIssue.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) },
                { label: "👍 Upvotes", value: String(selectedIssue.upvotes || 0) },
              ].map((item) => (
                <div key={item.label} style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                  padding: "10px 12px",
                }}>
                  <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>{item.label}</p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{item.value}</p>
                </div>
              ))}
            </div>

            {/* Status Change */}
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Update Status
              </p>
              <div style={{ display: "flex", gap: 8 }}>
                {[
                  { value: "open", label: "Open", color: "#ef4444" },
                  { value: "in_progress", label: "In Progress", color: "#f59e0b" },
                  { value: "resolved", label: "Resolved", color: "#10b981" },
                ].map((s) => (
                  <motion.button
                    key={s.value}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleStatusChange(s.value)}
                    disabled={isUpdating || selectedIssue.status === s.value}
                    style={{
                      flex: 1,
                      padding: "8px 4px",
                      borderRadius: "var(--radius-sm)",
                      border: `1px solid ${selectedIssue.status === s.value ? s.color : "transparent"}`,
                      background: selectedIssue.status === s.value
                        ? `${s.color}20`
                        : "rgba(255,255,255,0.04)",
                      color: selectedIssue.status === s.value ? s.color : "var(--text-secondary)",
                      fontSize: 12,
                      fontWeight: selectedIssue.status === s.value ? 700 : 500,
                      cursor: isUpdating || selectedIssue.status === s.value ? "default" : "pointer",
                      fontFamily: "Inter, sans-serif",
                      transition: "all 0.2s ease",
                    }}
                  >
                    {isUpdating && selectedIssue.status !== s.value ? "..." : s.label}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: 10, marginTop: "auto" }}>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleUpvote}
                disabled={hasUpvoted}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid rgba(59,130,246,0.3)",
                  background: hasUpvoted ? "rgba(59,130,246,0.15)" : "rgba(59,130,246,0.06)",
                  color: hasUpvoted ? "#60a5fa" : "var(--text-secondary)",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: hasUpvoted ? "default" : "pointer",
                  fontFamily: "Inter, sans-serif",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  transition: "all 0.2s ease",
                }}
              >
                👍 {hasUpvoted ? "Upvoted!" : "Upvote"}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleDelete}
                style={{
                  padding: "10px 16px",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid rgba(239,68,68,0.2)",
                  background: "rgba(239,68,68,0.06)",
                  color: "#f87171",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                  transition: "all 0.2s ease",
                }}
              >
                🗑️
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
