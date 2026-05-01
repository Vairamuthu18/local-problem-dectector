import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

export interface Issue {
  id: number;
  title: string;
  description?: string;
  category: string;
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "resolved";
  latitude: number;
  longitude: number;
  location_name?: string;
  image_url?: string;
  ai_detected?: string;
  ai_confidence?: number;
  ai_labels?: string;
  reporter_name?: string;
  upvotes: number;
  created_at: string;
  updated_at?: string;
  resolved_at?: string;
}

export interface IssueStats {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  by_category: Record<string, number>;
}

export const issuesApi = {
  getAll: async (params?: {
    status?: string;
    category?: string;
    severity?: string;
  }): Promise<Issue[]> => {
    const res = await api.get("/api/issues", { params });
    return res.data;
  },

  getOne: async (id: number): Promise<Issue> => {
    const res = await api.get(`/api/issues/${id}`);
    return res.data;
  },

  getStats: async (): Promise<IssueStats> => {
    const res = await api.get("/api/issues/stats");
    return res.data;
  },

  create: async (formData: FormData): Promise<Issue> => {
    const res = await api.post("/api/issues", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  updateStatus: async (id: number, status: string): Promise<Issue> => {
    const res = await api.patch(`/api/issues/${id}/status`, { status });
    return res.data;
  },

  upvote: async (id: number): Promise<Issue> => {
    const res = await api.post(`/api/issues/${id}/upvote`);
    return res.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/api/issues/${id}`);
  },
};

export const severityColors: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#3b82f6",
};

export const categoryIcons: Record<string, string> = {
  "Road Damage": "🛣️",
  "Waste Management": "🗑️",
  "Water Leakage": "💧",
  "Water Logging": "🌊",
  "Lighting Issue": "💡",
  "Sidewalk Damage": "🚶",
  "Vandalism": "🎭",
  "Infrastructure Damage": "🏗️",
  "Fallen Tree": "🌳",
  "Illegal Construction": "🏚️",
  "Green Overgrowth": "🌿",
  "General Issue": "⚠️",
};
