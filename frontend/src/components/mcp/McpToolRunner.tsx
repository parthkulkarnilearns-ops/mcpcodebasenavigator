import { useEffect, useState } from "react";
import { Clock, Play, ShieldCheck, Terminal } from "lucide-react";
import { api, ApiClientError } from "@/lib/api";
import type { MCPServerInfo, MCPToolInfo, MCPToolInvokeResponse } from "@/lib/types";
import { useRepository } from "@/context/RepositoryContext";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function McpToolRunner() {
  const { repository, notify } = useRepository();
  const [serverInfo, setServerInfo] = useState<MCPServerInfo | null>(null);
  const [selectedToolName, setSelectedToolName] = useState<string>("get_repository_info");
  const [argValues, setArgValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<MCPToolInvokeResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getMcpTools()
      .then((info) => {
        if (cancelled) return;
        setServerInfo(info);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : "Could not load MCP tools.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeTools = serverInfo?.tools.filter((t) => t.status === "active") ?? [];
  const plannedTools = serverInfo?.tools.filter((t) => t.status === "planned") ?? [];
  const selectedTool: MCPToolInfo | undefined = activeTools.find(
    (t) => t.name === selectedToolName
  );

  useEffect(() => {
    if (!selectedTool) return;
    const owner = repository?.owner.login ?? "tiangolo";
    const repo = repository?.name ?? "fastapi";
    setArgValues((prev) => {
      const next: Record<string, string> = {};
      for (const param of selectedTool.parameters) {
        if (prev[param.name] !== undefined && prev[param.name] !== "") {
          next[param.name] = prev[param.name];
        } else if (param.name === "owner") {
          next[param.name] = owner;
        } else if (param.name === "repo") {
          next[param.name] = repo;
        } else if (param.name === "path" && selectedTool.name === "read_file") {
          next[param.name] = "README.md";
        } else if (param.default !== undefined && param.default !== null) {
          next[param.name] = String(param.default);
        } else {
          next[param.name] = "";
        }
      }
      return next;
    });
  }, [selectedTool, repository]);

  const handleInvoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTool) return;
    setRunning(true);
    setError(null);

    const args: Record<string, unknown> = {};
    for (const param of selectedTool.parameters) {
      const raw = (argValues[param.name] ?? "").trim();
      if (!raw) {
        if (param.required) {
          setError(`Please provide a value for "${param.name}".`);
          setRunning(false);
          return;
        }
        continue;
      }
      args[param.name] = param.type.includes("boolean")
        ? raw.toLowerCase() === "true"
        : raw;
    }

    try {
      const res = await api.invokeMcpTool(selectedTool.name, args);
      setOutput(res);
      if (!res.is_error) {
        notify(`Executed ${selectedTool.name} (${res.duration_ms} ms)`);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not run that tool.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-primary">
              <Terminal className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>MCP Tool Inspector</CardTitle>
              <CardDescription>
                {serverInfo
                  ? `${serverInfo.name} · ${serverInfo.sdk}`
                  : "Official Model Context Protocol Python SDK"}
              </CardDescription>
            </div>
          </div>

          {serverInfo && (
            <div className="flex items-center gap-2">
              <Badge variant="success">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {serverInfo.active_tools_count} ready
              </Badge>
              <Badge variant="muted">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {serverInfo.planned_tools_count} planned
              </Badge>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {loading && <p className="text-sm text-ink-muted">Loading registered MCP tools...</p>}
        {error && <Alert variant="error">{error}</Alert>}

        {!loading && activeTools.length > 0 && (
          <>
            <div className="flex flex-wrap gap-2">
              {activeTools.map((tool) => {
                const isActive = tool.name === selectedToolName;
                return (
                  <button
                    key={tool.name}
                    type="button"
                    onClick={() => {
                      setSelectedToolName(tool.name);
                      setOutput(null);
                      setError(null);
                    }}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "border-primary bg-lavender text-ink-primary"
                        : "border-border-subtle bg-surface-elevated text-ink-secondary hover:border-border-strong hover:text-ink"
                    }`}
                  >
                    {tool.name}
                  </button>
                );
              })}
            </div>

            {selectedTool && (
              <form
                onSubmit={handleInvoke}
                className="space-y-4 rounded-xl border border-border-subtle bg-surface-elevated p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-ink-primary">
                      {selectedTool.name}
                    </span>
                    <Badge variant="success">Read-only</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {selectedTool.description}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {selectedTool.parameters.map((param) => (
                    <label key={param.name} className="space-y-1.5 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-ink">
                        <span className="font-mono">{param.name}</span>
                        <span className="text-ink-muted">({param.type})</span>
                        {param.required && <span className="text-ink-coral">*</span>}
                      </span>
                      <Input
                        value={argValues[param.name] ?? ""}
                        onChange={(e) =>
                          setArgValues((prev) => ({ ...prev, [param.name]: e.target.value }))
                        }
                        placeholder={
                          param.default !== undefined && param.default !== null
                            ? String(param.default)
                            : `Enter ${param.name}`
                        }
                        className="h-9 font-mono text-xs"
                      />
                    </label>
                  ))}
                </div>

                <Button type="submit" size="sm" disabled={running}>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {running ? "Running tool..." : "Run tool"}
                </Button>
              </form>
            )}

            {output && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Badge variant={output.is_error ? "error" : "success"}>
                      {output.is_error ? "Returned error" : "Success"}
                    </Badge>
                    <span className="font-mono font-medium text-ink">{output.tool_name}</span>
                  </div>
                  <span className="font-mono text-ink-muted">{output.duration_ms} ms</span>
                </div>
                <pre className="max-h-96 overflow-auto rounded-xl border border-border-subtle bg-code-bg p-4 font-mono text-xs leading-5 text-ink">
                  {JSON.stringify(output.result, null, 2)}
                </pre>
              </div>
            )}

            {plannedTools.length > 0 && (
              <div className="space-y-2.5 border-t border-border-subtle pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Planned MCP tools (Phases 2–3)
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {plannedTools.map((tool) => (
                    <div
                      key={tool.name}
                      className="rounded-lg border border-border-subtle bg-surface-elevated p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium text-ink">
                          {tool.name}
                        </span>
                        <Badge variant="muted">Phase {tool.phase}</Badge>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                        {tool.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
