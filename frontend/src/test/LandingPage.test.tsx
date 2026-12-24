import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepositoryProvider } from "@/context/RepositoryContext";
import { LandingPage } from "@/pages/LandingPage";

describe("LandingPage", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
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
      })
    );
  });

  it("renders friendly hero copy, connect link, and live API status badge", async () => {
    render(
      <RepositoryProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </RepositoryProvider>
    );

    expect(screen.getByText(/Understand any codebase without the guesswork/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Connect a GitHub Repo/i })).toHaveAttribute(
      "href",
      "/connect"
    );
    expect(await screen.findByText(/API online · 4 MCP tools/i)).toBeInTheDocument();
  });
});
