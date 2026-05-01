"use client";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  end: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
}

export function CountUp({ end, duration = 1.5, prefix = "", suffix = "" }: CountUpProps) {
  const [count, setCount] = useState(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (end === 0) { setCount(0); return; }
    startRef.current = null;

    const animate = (timestamp: number) => {
      if (!startRef.current) startRef.current = timestamp;
      const progress = Math.min((timestamp - startRef.current) / (duration * 1000), 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * end));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [end, duration]);

  return <span>{prefix}{count.toLocaleString()}{suffix}</span>;
}

// ================================
// SKELETON LOADER
// ================================
export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div className={`skeleton ${className}`} style={{ minHeight: 120 }} />
  );
}

export function SkeletonRow() {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 0" }}>
      <div className="skeleton" style={{ width: 48, height: 48, borderRadius: "50%" }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="skeleton" style={{ height: 14, width: "60%", borderRadius: 4 }} />
        <div className="skeleton" style={{ height: 12, width: "80%", borderRadius: 4 }} />
      </div>
    </div>
  );
}

// ================================
// STATUS BADGE
// ================================
export function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    open: "Open",
    in_progress: "In Progress",
    resolved: "Resolved",
  };
  const dotColors: Record<string, string> = {
    open: "#f87171",
    in_progress: "#fbbf24",
    resolved: "#34d399",
  };

  return (
    <span className={`badge badge-${status}`}>
      <span
        className="pulse-dot"
        style={{ background: dotColors[status] || "#94a3b8" }}
      />
      {labels[status] || status}
    </span>
  );
}

// ================================
// SEVERITY BADGE
// ================================
export function SeverityBadge({ severity }: { severity: string }) {
  const labels: Record<string, string> = {
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
  };
  return (
    <span className={`badge badge-${severity}`}>
      {labels[severity] || severity}
    </span>
  );
}

// ================================
// ANIMATED MODAL
// ================================
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  maxWidth?: string;
}

export function Modal({ isOpen, onClose, children, title, maxWidth = "600px" }: ModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.7)",
              backdropFilter: "blur(4px)",
              zIndex: 1000,
            }}
          />
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: "90vw",
              maxWidth,
              maxHeight: "90vh",
              overflowY: "auto",
              zIndex: 1001,
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-xl)",
              boxShadow: "var(--shadow-lg)",
            }}
          >
            {title && (
              <div
                style={{
                  padding: "20px 24px",
                  borderBottom: "1px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>
                  {title}
                </h2>
                <button
                  onClick={onClose}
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
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.1)";
                    e.currentTarget.style.color = "#f1f5f9";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                    e.currentTarget.style.color = "var(--text-secondary)";
                  }}
                >
                  ×
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ================================
// TOAST NOTIFICATION
// ================================
interface ToastProps {
  message: string;
  type?: "success" | "error" | "info";
  isVisible: boolean;
}

export function Toast({ message, type = "info", isVisible }: ToastProps) {
  const colors: Record<string, string> = {
    success: "#10b981",
    error: "#ef4444",
    info: "#3b82f6",
  };
  const icons: Record<string, string> = {
    success: "✓",
    error: "✕",
    info: "ℹ",
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: "spring", damping: 25 }}
          className="toast"
          style={{ display: "flex", alignItems: "center", gap: 12 }}
        >
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: colors[type] + "20",
              border: `1px solid ${colors[type]}40`,
              color: colors[type],
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {icons[type]}
          </span>
          <span style={{ fontSize: 14, color: "var(--text-primary)" }}>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
