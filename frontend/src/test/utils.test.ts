import { describe, expect, it } from "vitest";
import { formatBytes, formatNumber, parseGitHubRepoInput } from "@/lib/utils";

describe("parseGitHubRepoInput", () => {
  it("accepts owner/repo shorthand and HTTPS GitHub URLs", () => {
    expect(parseGitHubRepoInput("tiangolo/fastapi")).toEqual({
      valid: true,
      value: "tiangolo/fastapi",
    });
    expect(parseGitHubRepoInput("https://github.com/vitejs/vite.git")).toEqual({
      valid: true,
      value: "vitejs/vite",
    });
  });

  it("rejects empty, non-GitHub, and malformed inputs", () => {
    expect(parseGitHubRepoInput("").valid).toBe(false);
    expect(parseGitHubRepoInput("https://gitlab.com/a/b").valid).toBe(false);
    expect(parseGitHubRepoInput("http://github.com/a/b").valid).toBe(false);
    expect(parseGitHubRepoInput("only-one-part").valid).toBe(false);
  });
});

describe("formatting helpers", () => {
  it("formats numbers and bytes accurately", () => {
    expect(formatNumber(420)).toBe("420");
    expect(formatNumber(2400)).toBe("2.4k");
    expect(formatNumber(1500000)).toBe("1.5M");
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(null)).toBe("—");
  });
});
