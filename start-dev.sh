#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# start-dev.sh  —  Start all Campus Dashboard services in parallel
# Usage: bash start-dev.sh
# ─────────────────────────────────────────────────────────────────────────────

set -e

RESET='\033[0m'
BOLD='\033[1m'
BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
WHITE='\033[0;37m'
RED='\033[0;31m'

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo -e "${BOLD}🚀 Campus Intelligence Dashboard — Dev Startup${RESET}"
echo "────────────────────────────────────────────────"

# Check for .env
if [ ! -f "$ROOT/backend/gateway/.env" ]; then
  echo -e "${YELLOW}⚠  No .env found in backend/gateway/. Copying .env.example...${RESET}"
  cp "$ROOT/backend/gateway/.env.example" "$ROOT/backend/gateway/.env"
  echo -e "${RED}   ➜ Add your GEMINI_API_KEY to backend/gateway/.env before using AI chat!${RESET}"
fi

# Check for frontend .env.local
if [ ! -f "$ROOT/frontend/.env.local" ]; then
  cp "$ROOT/frontend/.env.local.example" "$ROOT/frontend/.env.local"
fi

echo -e "${GREEN}Starting MCP servers and gateway...${RESET}"

# Kill any existing processes on our ports (graceful)
for port in 4000 4001 4002 4003 4004; do
  lsof -ti:$port | xargs kill -9 2>/dev/null || true
done

# Start each service in the background
(cd "$ROOT/backend/mcp-library"  && node server.js) &
PIDS="$!"
echo -e "${BLUE}  📚 Library    → http://localhost:4001${RESET}"

(cd "$ROOT/backend/mcp-cafeteria" && node server.js) &
PIDS="$PIDS $!"
echo -e "${YELLOW}  🍽️  Cafeteria  → http://localhost:4002${RESET}"

(cd "$ROOT/backend/mcp-events"   && node server.js) &
PIDS="$PIDS $!"
echo -e "${MAGENTA}  🎉 Events     → http://localhost:4003${RESET}"

(cd "$ROOT/backend/mcp-academics" && node server.js) &
PIDS="$PIDS $!"
echo -e "${CYAN}  📖 Academics  → http://localhost:4004${RESET}"

sleep 1   # Give MCP servers a moment to bind

(cd "$ROOT/backend/gateway" && node server.js) &
PIDS="$PIDS $!"
echo -e "${GREEN}  🔀 Gateway    → http://localhost:4000${RESET}"

sleep 1

(cd "$ROOT/frontend" && npm run dev) &
PIDS="$PIDS $!"
echo -e "${WHITE}  🌐 Frontend   → http://localhost:3000${RESET}"

echo ""
echo -e "${BOLD}All services running. Press Ctrl+C to stop all.${RESET}"
echo "────────────────────────────────────────────────"

# Trap Ctrl+C and kill all child processes
trap "echo ''; echo 'Stopping all services...'; kill $PIDS 2>/dev/null; exit 0" SIGINT SIGTERM

wait
