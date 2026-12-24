import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`;
  }
  return value.toLocaleString();
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatRelativeTime(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${Math.floor(diffMonths / 12)}y ago`;
}

export function parseGitHubRepoInput(raw: string): { valid: boolean; value: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, value: "", error: "Enter a GitHub repository URL or owner/repo." };
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const url = new URL(trimmed);
      if (url.protocol !== "https:") {
        return { valid: false, value: trimmed, error: "Only HTTPS GitHub URLs are supported." };
      }
      if (url.hostname !== "github.com" && url.hostname !== "www.github.com") {
        return { valid: false, value: trimmed, error: "Only github.com URLs are supported." };
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length < 2) {
        return { valid: false, value: trimmed, error: "Include both owner and repository name." };
      }
      const owner = parts[0];
      const repo = parts[1].replace(/\.git$/, "");
      return { valid: true, value: `${owner}/${repo}` };
    } catch {
      return { valid: false, value: trimmed, error: "Please enter a valid GitHub URL." };
    }
  }

  const parts = trimmed.split("/").filter(Boolean);
  if (parts.length !== 2) {
    return {
      valid: false,
      value: trimmed,
      error: "Use 'owner/repo' or 'https://github.com/owner/repo'.",
    };
  }
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/, "");
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner)) {
    return { valid: false, value: trimmed, error: "Invalid GitHub owner name." };
  }
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo) || repo.includes("..")) {
    return { valid: false, value: trimmed, error: "Invalid GitHub repository name." };
  }
  return { valid: true, value: `${owner}/${repo}` };
}

export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#35A6C9",
  JavaScript: "#F2C66D",
  Python: "#6655D9",
  Rust: "#F28B72",
  Go: "#2D9BB8",
  Java: "#E07A5F",
  C: "#6D7B91",
  "C++": "#D46A92",
  "C#": "#7C6CE0",
  Ruby: "#D96666",
  PHP: "#6B7FD7",
  HTML: "#F28B72",
  CSS: "#35A6C9",
  SCSS: "#C56FA8",
  Shell: "#56A887",
  Dockerfile: "#35A6C9",
  Swift: "#E57A63",
  Kotlin: "#8873E3",
};

export function getLanguageColor(language: string, index: number): string {
  const palette = ["#6655D9", "#35A6C9", "#56A887", "#F28B72", "#F2C66D", "#8873E3", "#4AA896", "#6B7FD7"];
  return LANGUAGE_COLORS[language] ?? palette[index % palette.length];
}
