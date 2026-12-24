import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepositoryProvider } from "@/context/RepositoryContext";
import { BugHunterPage } from "@/pages/BugHunterPage";

const ACTIVE_REPO_KEY = "mcp-navigator:active-repo";

function seedConnectedRepo() {
  window.localStorage.setItem(
    ACTIVE_REPO_KEY,
    JSON.stringify({
      repository: {
        id: 1,
        name: "hello-world",
        full_name: "octocat/hello-world",
        owner: { login: "octocat", avatar_url: null, html_url: null, type: "User" },
        description: "Sample repo",
        html_url: "https://github.com/octocat/hello-world",
        homepage: null,
        default_branch: "main",
        visibility: "public",
        private: false,
        archived: false,
        fork: false,
        primary_language: "Python",
        license_name: "MIT",
        topics: [],
        stargazers_count: 10,
        forks_count: 2,
        watchers_count: 10,
        open_issues_count: 0,
        size_kb: 100,
        created_at: null,
        updated_at: null,
        pushed_at: null,
      },
      languages: [{ name: "Python", bytes: 1000, percentage: 100 }],
    })
  );
}

describe("BugHunterPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("prompts user to connect a repository when none is active", () => {
    vi.stubGlobal("fetch", vi.fn());
    render(
      <RepositoryProvider>
        <MemoryRouter>
          <BugHunterPage />
        </MemoryRouter>
      </RepositoryProvider>
    );

    expect(screen.getByText(/Connect a repository to scan/i)).toBeInTheDocument();
  });

  it("automatically scans connected repository and renders findings", async () => {
    seedConnectedRepo();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes("/bug-hunter/scan")) {
          return {
            ok: true,
            json: async () => ({
              repository: "octocat/hello-world",
              ref: "main",
              files_scanned: 5,
              total_files_in_repo: 10,
              duration_ms: 210.5,
              ai_used: false,
              ai_model: null,
              summary: { critical: 1, warning: 0, suggestion: 0, total: 1 },
              findings: [
                {
                  id: "SEC-002:app/main.py:12",
                  severity: "critical",
                  category: "security",
                  source: "static",
                  rule_id: "SEC-002",
                  title: "Dynamic code execution (eval / exec / new Function)",
                  description: "Executing dynamic strings as code can lead to RCE.",
                  recommendation: "Replace eval/exec with safe parsing.",
                  file_path: "app/main.py",
                  line_number: 12,
                  snippet: "return eval(payload)",
                },
              ],
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            status: "ok",
            app_name: "MCP Codebase Navigator",
            version: "0.1.0",
            environment: "test",
            phase: 1,
            github_token_configured: false,
            mcp_server_name: "mcp-codebase-navigator",
            mcp_tools_available: 4,
            rate_limit: null,
          }),
        };
      })
    );

    render(
      <RepositoryProvider>
        <MemoryRouter>
          <BugHunterPage />
        </MemoryRouter>
      </RepositoryProvider>
    );

    expect(
      await screen.findByText(/Dynamic code execution \(eval \/ exec \/ new Function\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText("app/main.py:12")).toBeInTheDocument();
    expect(screen.getByText("return eval(payload)")).toBeInTheDocument();
  });
});
