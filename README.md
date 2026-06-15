# 🎓 Unified Campus Intelligence Dashboard

> MARS Open Projects 2026 — Web Development Problem Statement 1

A unified web dashboard with an embedded AI Assistant that aggregates real-time data from independent MCP (Model Context Protocol) servers for each campus data source.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  Next.js Frontend (Port 3000)           │
│         Dashboard UI  +  AI Chat Assistant              │
└────────────────────────┬────────────────────────────────┘
                         │ REST / SSE
┌────────────────────────▼────────────────────────────────┐
│              API Gateway (Port 4000)                    │
│    Routes AI queries → correct MCP server(s)           │
│    Integrates with LLM (Claude / OpenAI compatible)    │
└──────┬──────────┬──────────┬──────────┬────────────────┘
       │          │          │          │
┌──────▼──┐ ┌────▼───┐ ┌───▼────┐ ┌──▼──────────┐
│ MCP     │ │ MCP    │ │ MCP    │ │ MCP         │
│ Library │ │Cafeteria│ │Events  │ │ Academics   │
│ :4001   │ │ :4002  │ │ :4003  │ │ :4004       │
└─────────┘ └────────┘ └────────┘ └─────────────┘
```

No single giant database — each MCP server owns its data domain and serves live queries.

---

## 📦 Project Structure

```
campus-dashboard/
├── frontend/               # Next.js 14 app
│   ├── src/app/            # App router pages
│   ├── src/components/     # UI components
│   └── src/lib/            # API client, types
├── backend/
│   ├── gateway/            # API Gateway + LLM integration
│   ├── mcp-library/        # Library MCP server
│   ├── mcp-cafeteria/      # Cafeteria MCP server
│   ├── mcp-events/         # Events MCP server
│   └── mcp-academics/      # Academics MCP server
└── README.md
```

---

## 🚀 Setup & Running

### Prerequisites
- Node.js 18+
- npm or yarn

### 1. Install all dependencies

```bash
# From root
cd backend/mcp-library && npm install && cd ../..
cd backend/mcp-cafeteria && npm install && cd ../..
cd backend/mcp-events && npm install && cd ../..
cd backend/mcp-academics && npm install && cd ../..
cd backend/gateway && npm install && cd ../..
cd frontend && npm install && cd ..
```

### 2. Configure environment

```bash
cp backend/gateway/.env.example backend/gateway/.env
# Add your ANTHROPIC_API_KEY or OPENAI_API_KEY
```

### 3. Start all services

Open 6 terminal tabs:

```bash
# Terminal 1 — Library MCP
cd backend/mcp-library && node server.js

# Terminal 2 — Cafeteria MCP
cd backend/mcp-cafeteria && node server.js

# Terminal 3 — Events MCP
cd backend/mcp-events && node server.js

# Terminal 4 — Academics MCP
cd backend/mcp-academics && node server.js

# Terminal 5 — Gateway
cd backend/gateway && node server.js

# Terminal 6 — Frontend
cd frontend && npm run dev
```

Visit **http://localhost:3000**

---

## 🌐 Deployment

| Service   | Platform              |
|-----------|-----------------------|
| Frontend  | Vercel / Netlify      |
| Gateway   | Render / Railway      |
| MCP Servers | Render / Railway    |

Set environment variables on your hosting platform matching `.env.example`.

---

## 🤖 AI Features

- Natural language queries routed to the correct MCP server(s) in real-time
- Multi-source queries (e.g., "What's for lunch near the engineering library?")
- Streamed AI responses with source attribution
- Suggested quick queries for common tasks

---

## 🧩 MCP Servers

| Server     | Port | Data                                          |
|------------|------|-----------------------------------------------|
| Library    | 4001 | Book availability, study room bookings        |
| Cafeteria  | 4002 | Daily menus, dietary filters, hours           |
| Events     | 4003 | Club events, workshops, fest schedules        |
| Academics  | 4004 | Timetables, exam dates, handbook excerpts     |

---

## 📋 Tech Stack

- **Frontend**: Next.js 14, React, Tailwind CSS
- **Backend**: Node.js, Express, Server-Sent Events (SSE)
- **AI**: Anthropic Claude API (claude-sonnet-4-6) with tool/function calling
- **Protocol**: MCP (Model Context Protocol) over REST
- **Hosting**: Vercel + Render
