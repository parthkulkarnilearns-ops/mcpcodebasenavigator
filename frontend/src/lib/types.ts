export interface RateLimitInfo {
  limit: number;
  remaining: number;
  used: number;
  reset_at: string | null;
  authenticated: boolean;
}

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  phase: number;
  github_token_configured: boolean;
  mcp_server_name: string;
  mcp_tools_available: number;
  rate_limit: RateLimitInfo | null;
}

export interface RepoOwner {
  login: string;
  avatar_url: string | null;
  html_url: string | null;
  type: string | null;
}

export interface LanguageStat {
  name: string;
  bytes: number;
  percentage: number;
}

export interface RepoMetadata {
  id: number;
  name: string;
  full_name: string;
  owner: RepoOwner;
  description: string | null;
  html_url: string;
  homepage: string | null;
  default_branch: string;
  visibility: string;
  private: boolean;
  archived: boolean;
  fork: boolean;
  primary_language: string | null;
  license_name: string | null;
  topics: string[];
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  size_kb: number;
  created_at: string | null;
  updated_at: string | null;
  pushed_at: string | null;
}

export interface RepoConnectResponse {
  repository: RepoMetadata;
  languages: LanguageStat[];
  rate_limit: RateLimitInfo | null;
  cached: boolean;
}

export interface RepoLanguagesResponse {
  full_name: string;
  total_bytes: number;
  languages: LanguageStat[];
  rate_limit: RateLimitInfo | null;
  cached: boolean;
}

export interface TreeEntry {
  path: string;
  name: string;
  type: "file" | "dir" | "submodule" | "symlink";
  size: number | null;
  sha: string | null;
  html_url: string | null;
}

export interface RepoTreeResponse {
  full_name: string;
  ref: string;
  total_entries: number;
  returned_entries: number;
  truncated: boolean;
  entries: TreeEntry[];
  rate_limit: RateLimitInfo | null;
  cached: boolean;
}

export interface DirectoryContentsResponse {
  full_name: string;
  ref: string;
  path: string;
  entries: TreeEntry[];
  rate_limit: RateLimitInfo | null;
  cached: boolean;
}

export interface FileContentResponse {
  full_name: string;
  ref: string;
  path: string;
  name: string;
  sha: string | null;
  size: number;
  encoding: string;
  language: string | null;
  is_binary: boolean;
  truncated: boolean;
  content: string | null;
  line_count: number;
  html_url: string | null;
  rate_limit: RateLimitInfo | null;
  cached: boolean;
}

export interface MCPToolParameter {
  name: string;
  type: string;
  description: string;
  required: boolean;
  default: unknown;
}

export interface MCPToolInfo {
  name: string;
  description: string;
  status: "active" | "planned";
  phase: number;
  read_only: boolean;
  input_schema: Record<string, unknown>;
  parameters: MCPToolParameter[];
}

export interface MCPServerInfo {
  name: string;
  sdk: string;
  transport: string;
  read_only: boolean;
  active_tools_count: number;
  planned_tools_count: number;
  tools: MCPToolInfo[];
}

export interface MCPToolInvokeResponse {
  tool_name: string;
  duration_ms: number;
  is_error: boolean;
  result: unknown;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
