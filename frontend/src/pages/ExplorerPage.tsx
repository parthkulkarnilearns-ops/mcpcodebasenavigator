import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Code2,
  FolderGit2,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { api, ApiClientError } from "@/lib/api";
import type { FileContentResponse, MCPToolInvokeResponse, TreeEntry } from "@/lib/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { CodeViewer } from "@/components/repository/CodeViewer";
import { FileTree } from "@/components/repository/FileTree";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ExplorerPage() {
  const {
    repository,
    tree,
    loadingTree,
    loadTree,
    setRateLimit,
    recordActivity,
    error: contextError,
  } = useRepository();
  const [selectedFile, setSelectedFile] = useState<FileContentResponse | null>(null);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [mcpResult, setMcpResult] = useState<MCPToolInvokeResponse | null>(null);
  const [mcpRunning, setMcpRunning] = useState(false);

  useEffect(() => {
    if (!repository) return;
    if (tree && tree.full_name === repository.full_name) return;
    void loadTree(repository.owner.login, repository.name, repository.default_branch);
  }, [repository, tree, loadTree]);

  const handleSelectFile = async (entry: TreeEntry) => {
    if (!repository || entry.type !== "file") return;
    setSelectedPath(entry.path);
    setLoadingFile(true);
    setFileError(null);
    setMcpResult(null);
    try {
      const data = await api.readFile(
        repository.owner.login,
        repository.name,
        entry.path,
        tree?.ref ?? repository.default_branch
      );
      setSelectedFile(data);
      if (data.rate_limit) {
        setRateLimit(data.rate_limit);
      }
      recordActivity({
        label: `Opened ${entry.path}`,
        detail: `${repository.full_name} (${data.line_count} lines)`,
        tone: "primary",
      });
    } catch (err) {
      setSelectedFile(null);
      setFileError(
        err instanceof ApiClientError ? err.message : "Could not read that file right now."
      );
    } finally {
      setLoadingFile(false);
    }
  };

  const handleInspectViaMcp = async (path: string) => {
    if (!repository) return;
    setMcpRunning(true);
    setFileError(null);
    try {
      const result = await api.invokeMcpTool("read_file", {
        owner: repository.owner.login,
        repo: repository.name,
        path,
        ref: tree?.ref ?? repository.default_branch,
      });
      setMcpResult(result);
    } catch (err) {
      setFileError(err instanceof ApiClientError ? err.message : "MCP tool call failed.");
    } finally {
      setMcpRunning(false);
    }
  };

  if (!repository) {
    return (
      <div className="mx-auto max-w-2xl py-8 animate-soft-enter">
        <Card className="border-border-subtle bg-sky-soft/50 text-center">
          <CardHeader className="items-center space-y-3 pt-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-secondary shadow-xs">
              <Code2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl">Pick a repository to start reading code</CardTitle>
            <CardDescription className="max-w-md">
              Connect any public GitHub project and you&apos;ll get a searchable file tree, readable
              syntax highlighting, and direct MCP tool inspection.
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-10">
            <Button asChild>
              <Link to="/connect">
                <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                Connect a Repository
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-soft-enter">
      <PageHeader
        title="Code Intelligence"
        description={`Exploring ${repository.full_name} on branch ${tree?.ref ?? repository.default_branch}`}
        badge={
          tree && (
            <div className="flex items-center gap-2">
              <Badge variant="default">{tree.returned_entries} items</Badge>
              {tree.truncated && <Badge variant="warning">Truncated</Badge>}
              {tree.cached && <Badge variant="muted">Cached</Badge>}
            </div>
          )
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            disabled={loadingTree}
            onClick={() =>
              void loadTree(repository.owner.login, repository.name, repository.default_branch)
            }
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingTree ? "animate-spin" : ""}`} />
            Refresh tree
          </Button>
        }
      />

      {contextError && (
        <Alert variant="error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{contextError}</span>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        {/* File Tree */}
        <Card className="flex h-[480px] flex-col overflow-hidden lg:col-span-4 lg:h-[680px]">
          {loadingTree && !tree ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-sm text-ink-muted">
              <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
              Loading file tree...
            </div>
          ) : tree && tree.entries.length > 0 ? (
            <FileTree
              entries={tree.entries}
              selectedPath={selectedPath}
              onSelectFile={(entry) => void handleSelectFile(entry)}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-ink-muted">
              No files were returned for this repository.
            </div>
          )}
        </Card>

        {/* Code Viewer */}
        <Card className="flex h-[480px] flex-col overflow-hidden lg:col-span-8 lg:h-[680px]">
          {loadingFile ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-sm text-ink-muted">
              <Loader2 className="h-5 w-5 animate-spin text-secondary" aria-hidden="true" />
              Opening file safely...
            </div>
          ) : fileError ? (
            <div className="p-6">
              <Alert variant="error">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{fileError}</span>
              </Alert>
            </div>
          ) : selectedFile ? (
            <div className="flex h-full flex-col overflow-hidden">
              <div className="min-h-0 flex-1 overflow-hidden">
                <CodeViewer
                  file={selectedFile}
                  onInspectViaMcp={(path) => void handleInspectViaMcp(path)}
                />
              </div>
              {(mcpRunning || mcpResult) && (
                <div className="max-h-56 overflow-auto border-t border-border-subtle bg-lavender-soft p-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-primary">
                      {mcpRunning
                        ? "Running MCP tool read_file..."
                        : `MCP read_file response (${mcpResult?.duration_ms} ms)`}
                    </span>
                    {mcpResult && (
                      <Button variant="ghost" size="sm" onClick={() => setMcpResult(null)}>
                        Close
                      </Button>
                    )}
                  </div>
                  {mcpResult && (
                    <pre className="rounded-lg border border-border-subtle bg-surface p-3 font-mono text-[11px] leading-5 text-ink">
                      {JSON.stringify(mcpResult.result, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-lavender text-primary">
                <Code2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-ink">Choose a file from the left</p>
              <p className="max-w-sm text-xs leading-relaxed text-ink-secondary">
                Select any source file to read it with syntax highlighting or run the{" "}
                <code className="rounded bg-lavender-soft px-1 py-0.5 font-mono text-ink-primary">
                  read_file
                </code>{" "}
                MCP tool on it.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
