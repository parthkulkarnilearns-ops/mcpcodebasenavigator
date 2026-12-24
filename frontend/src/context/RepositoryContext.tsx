import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiClientError } from "@/lib/api";
import type {
  HealthResponse,
  LanguageStat,
  RateLimitInfo,
  RepoMetadata,
  RepoTreeResponse,
} from "@/lib/types";

export interface RecentRepo {
  full_name: string;
  description: string | null;
  primary_language: string | null;
  stargazers_count: number;
  connected_at: string;
}

export interface ActivityEvent {
  id: string;
  label: string;
  detail: string;
  timestamp: string;
  tone: "primary" | "secondary" | "success" | "coral";
}

export interface ToastNotice {
  message: string;
  type: "success" | "info";
}

interface RepositoryContextValue {
  repository: RepoMetadata | null;
  languages: LanguageStat[];
  tree: RepoTreeResponse | null;
  rateLimit: RateLimitInfo | null;
  health: HealthResponse | null;
  healthError: string | null;
  recentRepos: RecentRepo[];
  activities: ActivityEvent[];
  toast: ToastNotice | null;
  connecting: boolean;
  loadingTree: boolean;
  error: string | null;
  connectRepo: (input: string) => Promise<RepoMetadata | null>;
  loadTree: (owner: string, repo: string, ref?: string) => Promise<RepoTreeResponse | null>;
  disconnectRepo: () => void;
  removeRecentRepo: (fullName: string) => void;
  refreshHealth: (includeRateLimit?: boolean) => Promise<void>;
  setRateLimit: (rl: RateLimitInfo | null) => void;
  recordActivity: (event: Omit<ActivityEvent, "id" | "timestamp">) => void;
  notify: (message: string, type?: "success" | "info") => void;
  dismissToast: () => void;
  clearError: () => void;
}

const ACTIVE_REPO_KEY = "mcp-navigator:active-repo";
const RECENT_REPOS_KEY = "mcp-navigator:recent-repos";
const ACTIVITIES_KEY = "mcp-navigator:activities";

const RepositoryContext = createContext<RepositoryContextValue | null>(null);

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function RepositoryProvider({ children }: { children: React.ReactNode }) {
  const [repository, setRepository] = useState<RepoMetadata | null>(() => {
    const stored = loadStoredJson<{ repository: RepoMetadata } | null>(ACTIVE_REPO_KEY, null);
    return stored?.repository ?? null;
  });
  const [languages, setLanguages] = useState<LanguageStat[]>(() => {
    const stored = loadStoredJson<{ languages: LanguageStat[] } | null>(ACTIVE_REPO_KEY, null);
    return stored?.languages ?? [];
  });
  const [tree, setTree] = useState<RepoTreeResponse | null>(null);
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [recentRepos, setRecentRepos] = useState<RecentRepo[]>(() =>
    loadStoredJson<RecentRepo[]>(RECENT_REPOS_KEY, [])
  );
  const [activities, setActivities] = useState<ActivityEvent[]>(() =>
    loadStoredJson<ActivityEvent[]>(ACTIVITIES_KEY, [])
  );
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [loadingTree, setLoadingTree] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

  const notify = useCallback((message: string, type: "success" | "info" = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const recordActivity = useCallback((event: Omit<ActivityEvent, "id" | "timestamp">) => {
    setActivities((prev) => {
      const next: ActivityEvent[] = [
        {
          ...event,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 8);
      try {
        window.localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const refreshHealth = useCallback(async (includeRateLimit = false) => {
    try {
      const data = await api.health(includeRateLimit);
      setHealth(data);
      setHealthError(null);
      if (data.rate_limit) {
        setRateLimit(data.rate_limit);
      }
    } catch (err) {
      setHealth(null);
      setHealthError(
        err instanceof ApiClientError ? err.message : "Backend API unreachable."
      );
    }
  }, []);

  useEffect(() => {
    void refreshHealth(false);
  }, [refreshHealth]);

  const persistActive = useCallback((repo: RepoMetadata, langs: LanguageStat[]) => {
    try {
      window.localStorage.setItem(
        ACTIVE_REPO_KEY,
        JSON.stringify({ repository: repo, languages: langs })
      );
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const pushRecent = useCallback((repo: RepoMetadata) => {
    setRecentRepos((prev) => {
      const entry: RecentRepo = {
        full_name: repo.full_name,
        description: repo.description,
        primary_language: repo.primary_language,
        stargazers_count: repo.stargazers_count,
        connected_at: new Date().toISOString(),
      };
      const next = [entry, ...prev.filter((item) => item.full_name !== repo.full_name)].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_REPOS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const removeRecentRepo = useCallback((fullName: string) => {
    setRecentRepos((prev) => {
      const next = prev.filter((item) => item.full_name !== fullName);
      try {
        window.localStorage.setItem(RECENT_REPOS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const connectRepo = useCallback(
    async (input: string): Promise<RepoMetadata | null> => {
      setConnecting(true);
      setError(null);
      try {
        const response = await api.connectRepository(input);
        setRepository(response.repository);
        setLanguages(response.languages);
        setTree(null);
        if (response.rate_limit) {
          setRateLimit(response.rate_limit);
        }
        persistActive(response.repository, response.languages);
        pushRecent(response.repository);
        recordActivity({
          label: `Connected ${response.repository.full_name}`,
          detail: response.repository.primary_language
            ? `Primary language: ${response.repository.primary_language}`
            : "Metadata and languages loaded",
          tone: "success",
        });
        notify(`Connected ${response.repository.full_name}`);
        return response.repository;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Could not connect to that repository right now.";
        setError(message);
        return null;
      } finally {
        setConnecting(false);
      }
    },
    [persistActive, pushRecent, recordActivity, notify]
  );

  const loadTree = useCallback(
    async (owner: string, repo: string, ref?: string): Promise<RepoTreeResponse | null> => {
      setLoadingTree(true);
      setError(null);
      try {
        const response = await api.getTree(owner, repo, ref, true);
        setTree(response);
        if (response.rate_limit) {
          setRateLimit(response.rate_limit);
        }
        recordActivity({
          label: `Indexed file tree for ${response.full_name}`,
          detail: `${response.returned_entries} files and folders loaded`,
          tone: "secondary",
        });
        return response;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Could not load the repository file tree.";
        setError(message);
        return null;
      } finally {
        setLoadingTree(false);
      }
    },
    [recordActivity]
  );

  const disconnectRepo = useCallback(() => {
    const prevName = repository?.full_name;
    setRepository(null);
    setLanguages([]);
    setTree(null);
    setError(null);
    try {
      window.localStorage.removeItem(ACTIVE_REPO_KEY);
    } catch {
      // ignore storage errors
    }
    if (prevName) {
      recordActivity({
        label: `Disconnected ${prevName}`,
        detail: "Cleared active workspace selection",
        tone: "coral",
      });
      notify(`Disconnected ${prevName}`, "info");
    }
  }, [repository, recordActivity, notify]);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<RepositoryContextValue>(
    () => ({
      repository,
      languages,
      tree,
      rateLimit,
      health,
      healthError,
      recentRepos,
      activities,
      toast,
      connecting,
      loadingTree,
      error,
      connectRepo,
      loadTree,
      disconnectRepo,
      removeRecentRepo,
      refreshHealth,
      setRateLimit,
      recordActivity,
      notify,
      dismissToast,
      clearError,
    }),
    [
      repository,
      languages,
      tree,
      rateLimit,
      health,
      healthError,
      recentRepos,
      activities,
      toast,
      connecting,
      loadingTree,
      error,
      connectRepo,
      loadTree,
      disconnectRepo,
      removeRecentRepo,
      refreshHealth,
      recordActivity,
      notify,
      dismissToast,
      clearError,
    ]
  );

  return <RepositoryContext.Provider value={value}>{children}</RepositoryContext.Provider>;
}

export function useRepository(): RepositoryContextValue {
  const context = useContext(RepositoryContext);
  if (!context) {
    throw new Error("useRepository must be used within a RepositoryProvider.");
  }
  return context;
}
