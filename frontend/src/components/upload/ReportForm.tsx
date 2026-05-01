"use client";
import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDropzone } from "react-dropzone";
import { useIssueStore } from "@/store/useIssueStore";
import { Toast } from "@/components/ui";

interface FormData_ {
  title: string;
  description: string;
  latitude: string;
  longitude: string;
  location_name: string;
  reporter_name: string;
  reporter_email: string;
}

const SEVERITY_EMOJI: Record<string, string> = {
  critical: "🔴",
  high: "🟠",
  medium: "🟡",
  low: "🔵",
};

type UploadStep = "idle" | "uploading" | "detecting" | "success" | "error";

export default function ReportForm({ onClose }: { onClose: () => void }) {
  const { createIssue } = useIssueStore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState<UploadStep>("idle");
  const [detectedLabel, setDetectedLabel] = useState<string | null>(null);
  const [detectedConfidence, setDetectedConfidence] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" | "info" } | null>(null);
  const [formData, setFormData] = useState<FormData_>({
    title: "",
    description: "",
    latitude: "20.5937",
    longitude: "78.9629",
    location_name: "",
    reporter_name: "",
    reporter_email: "",
  });

  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const showToast = (msg: string, type: "success" | "error" | "info" = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const onDrop = useCallback((accepted: File[]) => {
    if (!accepted.length) return;
    const f = accepted[0];
    setFile(f);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
    // Auto-fill title suggestion
    setFormData((prev) => ({
      ...prev,
      title: prev.title || `Issue reported on ${new Date().toLocaleDateString()}`,
    }));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast("Please enter a title for the issue.", "error");
      return;
    }
    if (!formData.latitude || !formData.longitude) {
      showToast("Please provide location coordinates.", "error");
      return;
    }

    setStep("uploading");
    setProgress(0);

    // Simulate upload progress
    progressInterval.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 80) {
          clearInterval(progressInterval.current!);
          return 80;
        }
        return p + Math.random() * 15;
      });
    }, 200);

    const fd = new FormData();
    fd.append("title", formData.title);
    fd.append("description", formData.description);
    fd.append("latitude", formData.latitude);
    fd.append("longitude", formData.longitude);
    fd.append("location_name", formData.location_name);
    fd.append("reporter_name", formData.reporter_name);
    fd.append("reporter_email", formData.reporter_email);
    if (file) fd.append("image", file);

    try {
      setStep("detecting");
      setProgress(85);
      const issue = await createIssue(fd);
      
      clearInterval(progressInterval.current!);
      setProgress(100);
      
      if (issue.ai_detected) {
        setDetectedLabel(issue.ai_detected);
        setDetectedConfidence(issue.ai_confidence || null);
      }
      
      setStep("success");
      showToast("Issue reported successfully! 🎉", "success");
      
      setTimeout(() => onClose(), 3000);
    } catch (err: any) {
      clearInterval(progressInterval.current!);
      setStep("error");
      const msg = err?.response?.data?.detail || "Failed to submit. Please try again.";
      showToast(msg, "error");
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div style={{ padding: 24, position: "relative" }}>
      {/* Toast */}
      {toast && (
        <div style={{ position: "absolute", top: -80, right: 0, zIndex: 9999, minWidth: 280 }}>
          <Toast message={toast.msg} type={toast.type} isVisible />
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Step: Success */}
        <AnimatePresence>
          {step === "success" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{
                position: "absolute",
                inset: 0,
                background: "var(--bg-card)",
                borderRadius: "var(--radius-xl)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 100,
                gap: 16,
                padding: 32,
              }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: [0, -10, 10, 0] }}
                transition={{ type: "spring", delay: 0.1 }}
                style={{ fontSize: 64 }}
              >
                ✅
              </motion.div>
              <motion.h3
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)" }}
              >
                Issue Reported!
              </motion.h3>
              {detectedLabel && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  style={{
                    background: "rgba(59,130,246,0.1)",
                    border: "1px solid rgba(59,130,246,0.2)",
                    borderRadius: "var(--radius-md)",
                    padding: "12px 20px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ color: "#60a5fa", fontSize: 12, marginBottom: 4 }}>🤖 AI Detected</div>
                  <div style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 16 }}>{detectedLabel}</div>
                  {detectedConfidence && (
                    <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 4 }}>
                      {Math.round(detectedConfidence * 100)}% confidence
                    </div>
                  )}
                </motion.div>
              )}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
                style={{ color: "var(--text-secondary)", fontSize: 14, textAlign: "center" }}
              >
                Closing in 3 seconds...
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Image Upload */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>
            📸 Upload Issue Photo
          </label>
          
          <AnimatePresence mode="wait">
            {preview ? (
              <motion.div
                key="preview"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                style={{ position: "relative", borderRadius: "var(--radius-md)", overflow: "hidden" }}
              >
                <img
                  src={preview}
                  alt="Preview"
                  style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: "var(--radius-md)" }}
                />
                <button
                  type="button"
                  onClick={() => { setFile(null); setPreview(null); }}
                  style={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                    background: "rgba(0,0,0,0.7)",
                    border: "none",
                    borderRadius: 6,
                    color: "white",
                    padding: "4px 10px",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  ✕ Remove
                </button>
                
                {/* Upload progress */}
                {(step === "uploading" || step === "detecting") && (
                  <div style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    background: "rgba(0,0,0,0.8)",
                    padding: "12px 16px",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ color: "#f1f5f9", fontSize: 12, fontWeight: 600 }}>
                        {step === "detecting" ? "🤖 AI Analyzing..." : "⬆️ Uploading..."}
                      </span>
                      <span style={{ color: "#94a3b8", fontSize: 12 }}>{Math.round(progress)}%</span>
                    </div>
                    <div className="progress-bar">
                      <motion.div
                        className="progress-fill"
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="dropzone"
                {...getRootProps()}
                className={`dropzone ${isDragActive ? "active" : ""}`}
                whileHover={{ scale: 1.01 }}
                style={{ padding: "32px 24px", textAlign: "center" }}
              >
                <input {...getInputProps()} />
                <motion.div
                  animate={isDragActive ? { scale: 1.1, rotate: [0, -5, 5, 0] } : {}}
                  style={{ fontSize: 40, marginBottom: 12 }}
                >
                  {isDragActive ? "📂" : "📷"}
                </motion.div>
                <p style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 4 }}>
                  {isDragActive
                    ? "Drop the image here..."
                    : "Drag & drop an image or click to browse"}
                </p>
                <p style={{ color: "var(--text-muted)", fontSize: 12 }}>
                  JPG, PNG, WebP · Max 10MB
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Title */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>
            Issue Title *
          </label>
          <input
            className="form-input"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Large pothole on MG Road..."
            required
          />
        </div>

        {/* Description */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>
            Description
          </label>
          <textarea
            className="form-input"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe the issue in detail..."
            rows={3}
            style={{ resize: "vertical" }}
          />
        </div>

        {/* Location */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>
            📍 Location
          </label>
          <input
            className="form-input"
            name="location_name"
            value={formData.location_name}
            onChange={handleChange}
            placeholder="e.g. MG Road, Bengaluru"
            style={{ marginBottom: 8 }}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <input
              className="form-input"
              name="latitude"
              type="number"
              step="any"
              value={formData.latitude}
              onChange={handleChange}
              placeholder="Latitude"
            />
            <input
              className="form-input"
              name="longitude"
              type="number"
              step="any"
              value={formData.longitude}
              onChange={handleChange}
              placeholder="Longitude"
            />
          </div>
        </div>

        {/* Reporter */}
        <div style={{ marginBottom: 24, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>
              Your Name
            </label>
            <input
              className="form-input"
              name="reporter_name"
              value={formData.reporter_name}
              onChange={handleChange}
              placeholder="Optional"
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>
              Email
            </label>
            <input
              className="form-input"
              type="email"
              name="reporter_email"
              value={formData.reporter_email}
              onChange={handleChange}
              placeholder="Optional"
            />
          </div>
        </div>

        {/* Submit */}
        <motion.button
          type="submit"
          className="btn-primary"
          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
          disabled={step === "uploading" || step === "detecting"}
          whileHover={step === "idle" || step === "error" ? { scale: 1.02 } : {}}
          whileTap={step === "idle" || step === "error" ? { scale: 0.98 } : {}}
        >
          {step === "uploading" ? (
            <>
              <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                ⟳
              </motion.span>
              Uploading...
            </>
          ) : step === "detecting" ? (
            <>
              <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}>
                🤖
              </motion.span>
              AI Detecting...
            </>
          ) : (
            <>🚀 Submit Issue Report</>
          )}
        </motion.button>
      </form>
    </div>
  );
}
