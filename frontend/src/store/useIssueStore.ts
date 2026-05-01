import { create } from "zustand";
import { Issue, IssueStats, issuesApi } from "@/lib/api";

interface IssueStore {
  issues: Issue[];
  stats: IssueStats | null;
  selectedIssue: Issue | null;
  isLoading: boolean;
  isSubmitting: boolean;
  filter: { status?: string; category?: string; severity?: string };
  showReportModal: boolean;

  fetchIssues: () => Promise<void>;
  fetchStats: () => Promise<void>;
  createIssue: (formData: FormData) => Promise<Issue>;
  updateStatus: (id: number, status: string) => Promise<void>;
  upvoteIssue: (id: number) => Promise<void>;
  deleteIssue: (id: number) => Promise<void>;
  selectIssue: (issue: Issue | null) => void;
  setFilter: (filter: Partial<IssueStore["filter"]>) => void;
  setShowReportModal: (show: boolean) => void;
}

export const useIssueStore = create<IssueStore>((set, get) => ({
  issues: [],
  stats: null,
  selectedIssue: null,
  isLoading: false,
  isSubmitting: false,
  filter: {},
  showReportModal: false,

  fetchIssues: async () => {
    set({ isLoading: true });
    try {
      const issues = await issuesApi.getAll(get().filter);
      set({ issues, isLoading: false });
    } catch (err) {
      console.error("Failed to fetch issues:", err);
      set({ isLoading: false });
    }
  },

  fetchStats: async () => {
    try {
      const stats = await issuesApi.getStats();
      set({ stats });
    } catch (err) {
      console.error("Failed to fetch stats:", err);
    }
  },

  createIssue: async (formData: FormData) => {
    set({ isSubmitting: true });
    try {
      const issue = await issuesApi.create(formData);
      set((state) => ({
        issues: [issue, ...state.issues],
        isSubmitting: false,
      }));
      get().fetchStats();
      return issue;
    } catch (err) {
      set({ isSubmitting: false });
      throw err;
    }
  },

  updateStatus: async (id: number, status: string) => {
    const updated = await issuesApi.updateStatus(id, status);
    set((state) => ({
      issues: state.issues.map((i) => (i.id === id ? updated : i)),
      selectedIssue: state.selectedIssue?.id === id ? updated : state.selectedIssue,
    }));
    get().fetchStats();
  },

  upvoteIssue: async (id: number) => {
    const updated = await issuesApi.upvote(id);
    set((state) => ({
      issues: state.issues.map((i) => (i.id === id ? updated : i)),
      selectedIssue: state.selectedIssue?.id === id ? updated : state.selectedIssue,
    }));
  },

  deleteIssue: async (id: number) => {
    await issuesApi.delete(id);
    set((state) => ({
      issues: state.issues.filter((i) => i.id !== id),
      selectedIssue: state.selectedIssue?.id === id ? null : state.selectedIssue,
    }));
    get().fetchStats();
  },

  selectIssue: (issue) => set({ selectedIssue: issue }),
  setFilter: (filter) => set((state) => ({ filter: { ...state.filter, ...filter } })),
  setShowReportModal: (show) => set({ showReportModal: show }),
}));
