<div align="center">

# 🧭 MCP Codebase Navigator

### Understand Any Codebase. Detect What Matters. Navigate Smarter.

An open-source developer platform that explores GitHub repositories,<br>
with tools exposed through the official **Model Context Protocol (MCP)**.

![Status](https://img.shields.io/badge/status-Phase%201%20complete-brightgreen)
![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS%20v4-06B6D4?logo=tailwindcss&logoColor=white)

[Demo](#-demo) · [Features](#-features) · [Quick start](#-quick-start) · [MCP setup](#-use-it-with-an-mcp-client) · [Roadmap](#-roadmap)

</div>

---

## 🎬 Demo

<div align="center">

[![Watch the MCP Codebase Navigator demo](https://img.youtube.com/vi/e3eKhZbyyf0/hqdefault.jpg)](https://youtu.be/e3eKhZbyyf0)

▶️ *Click the image to watch on YouTube*

</div>

## ✨ Features

| | Feature | What you get |
|---|---|---|
| 📦 | **Repository overview** | Live metadata for any public GitHub repository |
| 🌳 | **File explorer** | Recursive Git tree with a safe plain-text code previewer |
| 📊 | **Language breakdown** | Interactive charts built with Recharts |
| 🧪 | **MCP Tool Inspector** | Run the registered MCP tools live from `/settings` |
| ⏱️ | **Rate-limit tracking** | See your remaining GitHub API quota |
| 🛡️ | **Read-only by design** | Repository code is never executed or modified |

## 🔧 MCP tools

| Tool | Purpose |
|---|---|
| `get_repository_info` | Fetch details about a repository |
| `list_repository_files` | List the files in a repository |
| `read_file` | Read the contents of a file |
| `get_repository_languages` | Get the language breakdown |

## 🏗️ Architecture

```mermaid
flowchart LR
    UI["React + Vite UI"] -->|REST| API["FastAPI backend"]
    Client["MCP client"] -->|stdio| MCP["FastMCP server"]
    API --> Service["GitHub service<br/>(PyGithub + TTL cache)"]
    MCP --> Service
    Service --> GitHub["GitHub API"]
```

## 🚀 Quick start

You'll need Python, Node.js with npm, and Git.

```bash
git clone https://github.com/aaryapurohit22-bit/mcpcodebasenavigator.git
cd mcpcodebasenavigator
```

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # macOS/Linux
# .venv\Scripts\Activate.ps1     # Windows PowerShell

pip install -r requirements.txt
cp .env.example .env             # optional
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

In a second terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API root | http://localhost:8000 |
| Swagger docs | http://localhost:8000/docs |
| Health check | http://localhost:8000/api/v1/health |

## 🔌 Use it with an MCP client

To run the MCP server over stdio:

```bash
cd backend
python -m app.mcp_server
```

To add it to a client such as Claude Desktop or Cursor, use a configuration like this, with your own absolute paths:

```json
{
  "mcpServers": {
    "codebase-navigator": {
      "command": "/absolute/path/to/mcpcodebasenavigator/backend/.venv/bin/python",
      "args": ["-m", "app.mcp_server"],
      "env": {
        "PYTHONPATH": "/absolute/path/to/mcpcodebasenavigator/backend"
      }
    }
  }
}
```

On Windows, the Python path ends in `backend\\.venv\\Scripts\\python.exe`.

Then try asking:

- *"What languages does the `owner/repo` repository use?"*
- *"List the files in `owner/repo` and explain how it's organised."*
- *"Read the main entry point of `owner/repo` and summarise it."*

## ⚙️ Configuration

| Variable | Required | Description |
|---|---|---|
| `GITHUB_TOKEN` | No | Raises the GitHub API limit from 60 to 5,000 requests per hour |

> [!WARNING]
> Put `GITHUB_TOKEN` in `backend/.env` only. **Never** add it to `frontend/.env`, and never commit it.

## ✅ Running tests

```bash
# Backend (from backend/, with the virtual environment active)
python -m pytest

# Frontend (from frontend/)
npm test
npm run build
```

## 🔒 Security

- Credentials stay in backend environment variables and are never sent to the frontend.
- Invalid repository names, non-GitHub or non-HTTPS URLs, null bytes, backslashes, absolute paths and `..` traversal are rejected.
- Files are capped at 512 KB, checked for binary content and rendered as escaped plain text.
- All Phase 1 endpoints and MCP tools are read-only.

## 📁 Project structure

<details>
<summary>Click to expand</summary>

```text
.
├── backend/
│   ├── app/
│   │   ├── api/          # REST routes: health, repositories, mcp
│   │   ├── core/         # config, exceptions, logging, security
│   │   ├── mcp_server/   # MCP server and tool registry
│   │   ├── schemas/      # data models
│   │   ├── services/     # GitHub service and cache
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/   # common, layout, mcp, repository, ui
    │   ├── context/
    │   ├── lib/
    │   ├── pages/
    │   └── test/
    └── package.json
```

</details>

## 📍 Roadmap

| Phase | Focus | Status |
|---|---|---|
| 1 | Backend, MCP server, GitHub connector, dashboard, tests | ✅ Complete |
| 2 | Repository scanning, Tree-sitter AST parsing, dependency analysis | ⏳ Planned |
| 3 | Interactive Architecture Mapper (React Flow) | ⏳ Planned |
| 4 | AI Bug Hunter | ⏳ Planned |
| 5 | Documentation Generator | ⏳ Planned |
| 6 | Ask Your Codebase (hybrid RAG) | ⏳ Planned |
| 7 | Impact Simulator | ⏳ Planned |
| 8 | Integration, Docker Compose, CI/CD, deployment | ⏳ Planned |

## 🤝 Contributing

Ideas, bug reports and pull requests are welcome. Please [open an issue](https://github.com/aaryapurohit22-bit/mcpcodebasenavigator/issues) to discuss larger changes first.

---

<div align="center">

⭐ **If this project helps you, consider giving it a star!** ⭐

</div>
