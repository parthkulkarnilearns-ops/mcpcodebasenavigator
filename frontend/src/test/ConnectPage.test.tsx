import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepositoryProvider } from "@/context/RepositoryContext";
import { ConnectPage } from "@/pages/ConnectPage";

describe("ConnectPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes("/health")) {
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
        }
        return {
          ok: true,
          json: async () => ({
            repository: {
              id: 1,
              name: "fastapi",
              full_name: "tiangolo/fastapi",
              owner: { login: "tiangolo", avatar_url: null, html_url: null, type: "User" },
              description: "FastAPI framework",
              html_url: "https://github.com/tiangolo/fastapi",
              homepage: null,
              default_branch: "master",
              visibility: "public",
              private: false,
              archived: false,
              fork: false,
              primary_language: "Python",
              license_name: "MIT",
              topics: ["python"],
              stargazers_count: 80000,
              forks_count: 7000,
              watchers_count: 80000,
              open_issues_count: 50,
              size_kb: 5000,
              created_at: null,
              updated_at: null,
              pushed_at: null,
            },
            languages: [{ name: "Python", bytes: 1000, percentage: 100 }],
            rate_limit: { limit: 60, remaining: 58, used: 2, reset_at: null, authenticated: false },
            cached: false,
          }),
        };
      })
    );
  });

  it("validates malformed input before making a network call", async () => {
    const user = userEvent.setup();
    render(
      <RepositoryProvider>
        <MemoryRouter initialEntries={["/connect"]}>
          <ConnectPage />
        </MemoryRouter>
      </RepositoryProvider>
    );

    const input = screen.getByLabelText(/GitHub repository URL or owner\/repo/i);
    await user.type(input, "invalid-value");
    await user.click(screen.getByRole("button", { name: /Connect Repo/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/owner\/repo/i);
  });

  it("connects a valid repository and navigates to dashboard", async () => {
    const user = userEvent.setup();
    render(
      <RepositoryProvider>
        <MemoryRouter initialEntries={["/connect"]}>
          <Routes>
            <Route path="/connect" element={<ConnectPage />} />
            <Route path="/dashboard" element={<div>Dashboard Loaded</div>} />
          </Routes>
        </MemoryRouter>
      </RepositoryProvider>
    );

    const input = screen.getByLabelText(/GitHub repository URL or owner\/repo/i);
    await user.type(input, "tiangolo/fastapi");
    await user.click(screen.getByRole("button", { name: /Connect Repo/i }));

    expect(await screen.findByText("Dashboard Loaded")).toBeInTheDocument();
  });
});
