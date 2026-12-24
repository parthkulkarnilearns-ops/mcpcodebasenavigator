import { useState } from "react";
import { Gauge, RefreshCw, Server } from "lucide-react";
import { useRepository } from "@/context/RepositoryContext";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/layout/PageHeader";
import { McpToolRunner } from "@/components/mcp/McpToolRunner";
import { StatusDot } from "@/components/common/StatusDot";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SettingsPage() {
  const { health, healthError, rateLimit, refreshHealth, notify } = useRepository();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshHealth(true);
    setRefreshing(false);
    notify("Status refreshed");
  };

  return (
    <div className="space-y-6 animate-soft-enter">
      <PageHeader
        title="Settings"
        description="Manage backend connectivity, check your GitHub API rate limit, and test registered MCP tools."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void handleRefresh()} disabled={refreshing}>
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh status
          </Button>
        }
      />

      {healthError && <Alert variant="warning">{healthError}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Server className="h-4 w-4 text-primary" aria-hidden="true" />
                Backend API
              </CardTitle>
              <Badge variant={health ? "success" : "error"}>
                <StatusDot status={health ? "online" : "offline"} />
                {health ? "Connected" : "Offline"}
              </Badge>
            </div>
            <CardDescription>{api.baseUrl}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Application</dt>
                <dd className="font-medium text-ink">{health?.app_name ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Version</dt>
                <dd className="font-mono text-xs text-ink">
                  {health ? `v${health.version} (Phase ${health.phase})` : "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Environment</dt>
                <dd className="font-mono text-xs text-ink">{health?.environment ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Backend GITHUB_TOKEN</dt>
                <dd>
                  <Badge variant={health?.github_token_configured ? "success" : "muted"}>
                    {health?.github_token_configured ? "Configured (5,000/hr)" : "Unset (60/hr)"}
                  </Badge>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-secondary" aria-hidden="true" />
              GitHub API Rate Limit
            </CardTitle>
            <CardDescription>
              Click &ldquo;Refresh status&rdquo; to read GitHub&apos;s free quota endpoint.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {rateLimit ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-3xl font-bold text-ink">
                    {rateLimit.remaining}
                  </span>
                  <span className="text-xs text-ink-muted">
                    of {rateLimit.limit} requests remaining
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-hover">
                  <div
                    className="h-full rounded-full bg-secondary transition-all"
                    style={{
                      width: `${Math.max(2, Math.round((rateLimit.remaining / Math.max(1, rateLimit.limit)) * 100))}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-ink-muted">
                  {rateLimit.authenticated ? "Authenticated via backend token" : "Public unauthenticated mode"}
                  {rateLimit.reset_at ? ` · Resets ${formatDate(rateLimit.reset_at)}` : ""}
                </p>
              </>
            ) : (
              <p className="text-sm text-ink-muted">
                No rate-limit reading yet. Connect a repository or refresh status to populate it.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <McpToolRunner />
    </div>
  );
}
