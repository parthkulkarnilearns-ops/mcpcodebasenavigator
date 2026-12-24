import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepositoryProvider } from "@/context/RepositoryContext";
import { ChatPage } from "@/pages/ChatPage";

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

describe("ChatPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("prompts user to connect a repository when none is active", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          available: true,
          base_url: "http://localhost:11434",
          default_model: "qwen3:4b",
          models: ["qwen3:4b"],
          error: null,
        }),
      })
    );

    render(
      <RepositoryProvider>
        <MemoryRouter>
          <ChatPage />
        </MemoryRouter>
      </RepositoryProvider>
    );

    expect(await screen.findByText(/Connect a repository first/i)).toBeInTheDocument();
  });

  it("sends a question to the Ollama MCP agent and renders answer + citations", async () => {
    seedConnectedRepo();
    const user = userEvent.setup();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes("/agent/status")) {
          return {
            ok: true,
            json: async () => ({
              available: true,
              base_url: "http://localhost:11434",
              default_model: "qwen3:4b",
              models: ["qwen3:4b"],
              error: null,
            }),
          };
        }
        if (url.includes("/agent/chat")) {
          return {
            ok: true,
            json: async () => ({
              answer: "The entry point is `README.md`.",
              model: "qwen3:4b",
              repository: "octocat/hello-world",
              tool_calls: [
                {
                  tool_name: "read_file",
                  arguments: { owner: "octocat", repo: "hello-world", path: "README.md" },
                  duration_ms: 42.5,
                  is_error: false,
                  summary: "README.md (10 lines)",
                },
              ],
              citations: ["README.md"],
              iterations: 2,
              duration_ms: 350.0,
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
          <ChatPage />
        </MemoryRouter>
      </RepositoryProvider>
    );

    const input = await screen.findByPlaceholderText(/Ask about octocat\/hello-world/i);
    await user.type(input, "What is the entry point?");
    await user.click(screen.getByRole("button", { name: /Ask/i }));

    expect(await screen.findByText(/The entry point is `README\.md`\./i)).toBeInTheDocument();
    expect(screen.getByText(/1 MCP tool call/i)).toBeInTheDocument();
    expect(screen.getByText("README.md")).toBeInTheDocument();
  });
});
