import type {
  AgentChatRequest,
  AgentChatResponse,
  ApiErrorPayload,
  BugScanRequest,
  BugScanResponse,
  DirectoryContentsResponse,
  FileContentResponse,
  HealthResponse,
  MCPServerInfo,
  MCPToolInvokeResponse,
  OllamaStatusResponse,
  RateLimitInfo,
  RepoConnectResponse,
  RepoLanguagesResponse,
  RepoMetadata,
  RepoTreeResponse,
} from "./types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

export class ApiClientError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(message: string, code: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      "Cannot reach the backend API. Confirm the FastAPI server is running on port 8000.",
      "network_error",
      0
    );
  }

  if (!response.ok) {
    let payload: ApiErrorPayload | null = null;
    try {
      payload = (await response.json()) as ApiErrorPayload;
    } catch {
      payload = null;
    }
    const message =
      payload?.error?.message || `Request failed with status ${response.status}.`;
    const code = payload?.error?.code || "http_error";
    throw new ApiClientError(message, code, response.status, payload?.error?.details);
  }

  return (await response.json()) as T;
}

export const api = {
  baseUrl: API_BASE_URL,

  health(includeRateLimit = false): Promise<HealthResponse> {
    const query = includeRateLimit ? "?include_rate_limit=true" : "";
    return request<HealthResponse>(`/health${query}`);
  },

  rateLimit(): Promise<RateLimitInfo | null> {
    return request<RateLimitInfo | null>("/repos/rate-limit");
  },

  connectRepository(repository: string): Promise<RepoConnectResponse> {
    return request<RepoConnectResponse>("/repos/connect", {
      method: "POST",
      body: JSON.stringify({ repository }),
    });
  },

  getRepository(owner: string, repo: string): Promise<RepoMetadata> {
    return request<RepoMetadata>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
    );
  },

  getLanguages(owner: string, repo: string): Promise<RepoLanguagesResponse> {
    return request<RepoLanguagesResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`
    );
  },

  getTree(owner: string, repo: string, ref?: string, recursive = true): Promise<RepoTreeResponse> {
    const params = new URLSearchParams();
    if (ref) params.set("ref", ref);
    params.set("recursive", String(recursive));
    return request<RepoTreeResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree?${params.toString()}`
    );
  },

  listContents(
    owner: string,
    repo: string,
    path = "",
    ref?: string
  ): Promise<DirectoryContentsResponse> {
    const params = new URLSearchParams();
    if (path) params.set("path", path);
    if (ref) params.set("ref", ref);
    return request<DirectoryContentsResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents?${params.toString()}`
    );
  },

  readFile(owner: string, repo: string, path: string, ref?: string): Promise<FileContentResponse> {
    const params = new URLSearchParams({ path });
    if (ref) params.set("ref", ref);
    return request<FileContentResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/file?${params.toString()}`
    );
  },

  getMcpTools(): Promise<MCPServerInfo> {
    return request<MCPServerInfo>("/mcp/tools");
  },

  invokeMcpTool(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<MCPToolInvokeResponse> {
    return request<MCPToolInvokeResponse>(
      `/mcp/tools/${encodeURIComponent(toolName)}/invoke`,
      {
        method: "POST",
        body: JSON.stringify({ arguments: args }),
      }
    );
  },

  getAgentStatus(): Promise<OllamaStatusResponse> {
    return request<OllamaStatusResponse>("/agent/status");
  },

  chatWithAgent(payload: AgentChatRequest): Promise<AgentChatResponse> {
    return request<AgentChatResponse>("/agent/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  scanRepositoryBugs(payload: BugScanRequest): Promise<BugScanResponse> {
    return request<BugScanResponse>("/bug-hunter/scan", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
