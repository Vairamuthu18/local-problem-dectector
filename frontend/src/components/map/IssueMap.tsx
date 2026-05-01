"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useIssueStore } from "@/store/useIssueStore";
import { Issue, severityColors, categoryIcons } from "@/lib/api";
import { StatusBadge, SeverityBadge } from "@/components/ui";

// Dynamically import leaflet to avoid SSR issues
let L: typeof import("leaflet") | null = null;

const MAP_TILES = {
  dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
};

function createCustomIcon(severity: string, leaflet: typeof import("leaflet")) {
  const color = severityColors[severity] || "#3b82f6";
  const svgIcon = `
    <div style="position:relative;width:40px;height:40px;">
      <div style="
        position:absolute;
        inset:0;
        border-radius:50%;
        background:${color}20;
        border:2px solid ${color}40;
        animation:markerPulse 2s ease-out infinite;
      "></div>
      <div style="
        position:absolute;
        inset:6px;
        border-radius:50%;
        background:${color};
        box-shadow:0 0 12px ${color}80;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:14px;
      ">
      </div>
    </div>
  `;

  return leaflet.divIcon({
    html: svgIcon,
    className: "custom-marker-wrapper",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -22],
  });
}

// Popup Card rendered inside Leaflet popup
function popupHTML(issue: Issue): string {
  const statusLabels: Record<string, string> = {
    open: "Open",
    in_progress: "In Progress",
    resolved: "Resolved",
  };
  const statusColors: Record<string, string> = {
    open: "#f87171",
    in_progress: "#fbbf24",
    resolved: "#34d399",
  };
  const color = statusColors[issue.status] || "#94a3b8";
  const icon = categoryIcons[issue.category] || "⚠️";
  const confidence = issue.ai_confidence
    ? `${Math.round(issue.ai_confidence * 100)}%`
    : null;

  return `
    <div style="padding:16px;min-width:240px;max-width:320px;font-family:Inter,sans-serif;">
      ${
        issue.image_url
          ? `<img src="http://localhost:8000${issue.image_url}" 
               style="width:100%;height:140px;object-fit:cover;border-radius:8px;margin-bottom:12px;" 
               alt="${issue.title}" />`
          : `<div style="width:100%;height:80px;background:rgba(255,255,255,0.05);
               border-radius:8px;display:flex;align-items:center;justify-content:center;
               font-size:32px;margin-bottom:12px;">${icon}</div>`
      }
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
        <span style="font-size:18px;">${icon}</span>
        <h3 style="font-size:14px;font-weight:700;color:#f1f5f9;margin:0;line-height:1.3;">${issue.title}</h3>
      </div>
      ${
        issue.ai_detected
          ? `<div style="background:rgba(59,130,246,0.1);border:1px solid rgba(59,130,246,0.2);
               border-radius:6px;padding:6px 10px;margin-bottom:10px;display:flex;align-items:center;gap:6px;">
              <span style="color:#60a5fa;font-size:11px;">🤖 AI:</span>
              <span style="color:#93c5fd;font-size:12px;font-weight:500;">${issue.ai_detected}</span>
              ${confidence ? `<span style="margin-left:auto;color:#6b7280;font-size:11px;">${confidence}</span>` : ""}
             </div>`
          : ""
      }
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <span style="
          padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;
          background:${color}20;color:${color};border:1px solid ${color}30;text-transform:uppercase;
        ">● ${statusLabels[issue.status] || issue.status}</span>
        <span style="
          padding:3px 10px;border-radius:999px;font-size:11px;
          background:rgba(255,255,255,0.05);color:#94a3b8;border:1px solid rgba(255,255,255,0.08);
        ">${issue.category}</span>
      </div>
      <button 
        onclick="window.__selectIssue(${issue.id})"
        style="
          width:100%;padding:8px;background:linear-gradient(135deg,#3b82f6,#8b5cf6);
          border:none;border-radius:8px;color:white;font-size:13px;font-weight:600;
          cursor:pointer;margin-top:4px;font-family:Inter,sans-serif;
        "
      >View Details →</button>
    </div>
  `;
}

interface MapProps {
  height?: string;
}

export default function IssueMap({ height = "100%" }: MapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const markersRef = useRef<Map<number, import("leaflet").Marker>>(new Map());
  const [isClient, setIsClient] = useState(false);

  const { issues, selectedIssue, selectIssue, setShowReportModal } = useIssueStore();

  // Initialize map on client only
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || !mapRef.current) return;

    const init = async () => {
      const leaflet = await import("leaflet");
      L = leaflet;

      if (mapInstanceRef.current) return;

      const map = leaflet.map(mapRef.current!, {
        center: [20.5937, 78.9629], // India center
        zoom: 5,
        zoomControl: true,
      });

      leaflet.tileLayer(MAP_TILES.dark, {
        attribution: MAP_TILES.attribution,
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;

      // Expose selectIssue to popup buttons
      (window as any).__selectIssue = (id: number) => {
        const issue = issues.find((i) => i.id === id);
        if (issue) selectIssue(issue);
      };
    };

    init();
  }, [isClient]);

  // Update markers when issues change
  useEffect(() => {
    if (!mapInstanceRef.current || !L) return;

    const map = mapInstanceRef.current;
    const leaflet = L;

    // Remove old markers not in current issues
    const currentIds = new Set(issues.map((i) => i.id));
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        map.removeLayer(marker);
        markersRef.current.delete(id);
      }
    });

    // Add or update markers
    issues.forEach((issue) => {
      if (markersRef.current.has(issue.id)) return;

      const icon = createCustomIcon(issue.severity, leaflet);
      const marker = leaflet
        .marker([issue.latitude, issue.longitude], { icon })
        .addTo(map);

      marker.bindPopup(popupHTML(issue), {
        maxWidth: 340,
        className: "civic-popup",
      });

      marker.on("click", () => {
        selectIssue(issue);
        (window as any).__selectIssue = (id: number) => {
          const found = issues.find((i) => i.id === id);
          if (found) selectIssue(found);
        };
      });

      markersRef.current.set(issue.id, marker);
    });

    // Update global handler reference
    (window as any).__selectIssue = (id: number) => {
      const found = issues.find((i) => i.id === id);
      if (found) selectIssue(found);
    };
  }, [issues, selectIssue]);

  // Pan to selected issue
  useEffect(() => {
    if (!selectedIssue || !mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo(
      [selectedIssue.latitude, selectedIssue.longitude],
      15,
      { animate: true, duration: 1 }
    );
    const marker = markersRef.current.get(selectedIssue.id);
    if (marker) {
      setTimeout(() => marker.openPopup(), 600);
    }
  }, [selectedIssue]);

  if (!isClient) {
    return (
      <div
        style={{ height, background: "#0d1117", borderRadius: "var(--radius-lg)" }}
        className="skeleton"
      />
    );
  }

  return (
    <div style={{ position: "relative", height }}>
      <div ref={mapRef} style={{ width: "100%", height: "100%", borderRadius: "var(--radius-lg)", overflow: "hidden" }} />
      
      {/* Map overlay controls */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowReportModal(true)}
        style={{
          position: "absolute",
          bottom: 24,
          right: 24,
          zIndex: 1000,
          background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
          border: "none",
          borderRadius: "var(--radius-md)",
          color: "white",
          padding: "12px 20px",
          fontFamily: "Inter, sans-serif",
          fontWeight: 700,
          fontSize: 14,
          cursor: "pointer",
          boxShadow: "0 4px 20px rgba(59,130,246,0.4)",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 18 }}>+</span>
        Report Issue
      </motion.button>

      {/* Issues count pill */}
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 1000,
          background: "rgba(13,17,23,0.85)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "var(--radius-md)",
          padding: "8px 14px",
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 13,
          color: "var(--text-secondary)",
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", animation: "pulse 2s infinite" }} />
        <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{issues.length}</span>
        <span>issues on map</span>
      </div>
    </div>
  );
}
