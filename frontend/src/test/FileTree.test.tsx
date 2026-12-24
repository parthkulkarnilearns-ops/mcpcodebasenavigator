import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileTree } from "@/components/repository/FileTree";
import type { TreeEntry } from "@/lib/types";

const SAMPLE_ENTRIES: TreeEntry[] = [
  { path: "src", name: "src", type: "dir", size: null, sha: "1", html_url: null },
  { path: "src/app.py", name: "app.py", type: "file", size: 240, sha: "2", html_url: null },
  { path: "README.md", name: "README.md", type: "file", size: 120, sha: "3", html_url: null },
];

describe("FileTree", () => {
  it("expands src by default, filters entries, and fires selection callback", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<FileTree entries={SAMPLE_ENTRIES} selectedPath={null} onSelectFile={onSelect} />);

    expect(screen.getByText("app.py")).toBeInTheDocument();
    await user.click(screen.getByText("README.md"));
    expect(onSelect).toHaveBeenCalledWith(SAMPLE_ENTRIES[2]);

    const search = screen.getByLabelText(/Filter repository files/i);
    await user.type(search, "app.py");
    expect(screen.getByText("src/app.py")).toBeInTheDocument();
    expect(screen.queryByText("README.md")).not.toBeInTheDocument();
  });
});
