# MCP Codebase Navigator

> **Understand Any Codebase. Detect What Matters. Navigate Smarter.**

An open-source, AI-powered developer platform that connects to GitHub repositories through the official **Model Context Protocol (MCP)**.

---

## Current Status: Phase 1 Complete

Phase 1 delivers the working foundation — no fabricated metrics or fake buttons:

- **React + TypeScript + Vite + Tailwind CSS v4** dark-first developer SaaS UI
- **FastAPI** backend with structured JSON logging, security headers, centralized error handling, and TTL caching
- **Official MCP Python SDK (`FastMCP`)** server exposing validated read-only tools:
  - `get_repository_info`
  - `list_repository_files`
  - `read_file`
  - `get_repository_languages`
- **Public GitHub repository connector** powered by **PyGithub** with live metadata, language breakdown charts (`Recharts`), recursive Git tree explorer, escaped plain-text code previewer, and live rate-limit tracking
- **Interactive MCP Tool Inspector** inside `/settings` to run registered MCP tools live against any public repository
- **10 application routes** (Phase 1 active views + transparent Phase 3–7 roadmap views)
- **Automated test suites** for both backend (`pytest`) and frontend (`vitest` + React Testing Library)

---

## Project Structure

```text
.
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── pyproject.toml
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── router.py
│   │   │   └── routes/
│   │   │       ├── health.py
│   │   │       ├── repositories.py
│   │   │       └── mcp.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── exceptions.py
│   │   │   ├── logging.py
│   │   │   └── security.py
│   │   ├── mcp_server/
│   │   │   ├── __main__.py
│   │   │   ├── server.py
│   │   │   └── registry.py
│   │   ├── schemas/
│   │   │   ├── common.py
│   │   │   ├── mcp.py
│   │   │   └── repository.py
│   │   └── services/
│   │       ├── cache.py
│   │       └── github_service.py
│   └── tests/
│       ├── conftest.py
│       ├── test_api.py
│       ├── test_github_service.py
│       ├── test_mcp_server.py
│       └── test_security.py
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── vitest.config.ts
    └── src/
        ├── App.tsx
        ├── index.css
        ├── main.tsx
        ├── components/
        │   ├── common/
        │   ├── layout/
        │   ├── mcp/
        │   ├── repository/
        │   └── ui/
        ├── context/
        ├── lib/
        ├── pages/
        └── test/
```

---

## Quick Start

### 1. Backend (FastAPI + MCP Server)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # optional; public repos work with no token (60 req/hr)
uvicorn app.main:app --reload --port 8000
```

- API root: `http://localhost:8000`
- Swagger docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/api/v1/health`

To run the standalone **official MCP server over stdio** (for MCP clients like Claude Desktop / Cursor / Antigravity):

```bash
cd backend
python -m app.mcp_server
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Optional Configuration

- **`GITHUB_TOKEN`** (in `backend/.env` only — **never** in `frontend/.env`): increases GitHub API rate limits from **60 req/hr** to **5,000 req/hr** for public repositories.

---

## Running Tests

### Backend (`pytest`)
```bash
cd backend
.venv\Scripts\python.exe -m pytest
```

### Frontend (`vitest`)
```bash
cd frontend
npm test
npm run build
```

---

## Security Design

- Credentials live exclusively in backend environment variables and are never serialized to the frontend.
- Strict validation rejects invalid owner/repo names, non-HTTPS/non-GitHub URLs, null bytes, backslashes, absolute paths, and `..` traversal segments.
- Repository files are capped at `512 KB`, checked for binary bytes, rendered as escaped plain text, and never executed.
- All Phase 1 endpoints and MCP tools are strictly read-only.

---

## Roadmap

- **Phase 1 (Complete):** Project setup, FastAPI backend, official MCP SDK server, public GitHub connector, landing page & dashboard shell, tests.
- **Phase 2:** Repository scanning, Tree-sitter AST parsing, dependency analysis.
- **Phase 3:** Interactive Architecture Mapper (`React Flow`).
- **Phase 4:** AI Bug Hunter.
- **Phase 5:** Documentation Generator.
- **Phase 6:** Ask Your Codebase (hybrid RAG).
- **Phase 7:** Impact Simulator.
- **Phase 8:** Full integration, Docker Compose, CI/CD, deployment.
