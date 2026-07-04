#!/usr/bin/env bash
#
# Trellis Banking — one-shot local setup for new coworkers.
# Idempotent: safe to re-run. See CLAUDE.md for the full explanation of each step.
#
# Usage:
#   ./scripts/setup.sh
#
set -euo pipefail

# Resolve repo root regardless of where the script is called from.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

bold() { printf "\033[1m%s\033[0m\n" "$1"; }
ok()   { printf "\033[32m✓\033[0m %s\n" "$1"; }
warn() { printf "\033[33m!\033[0m %s\n" "$1"; }
err()  { printf "\033[31m✗\033[0m %s\n" "$1" >&2; }
step() { printf "\n\033[1m==> %s\033[0m\n" "$1"; }

# ---------------------------------------------------------------------------
step "Checking prerequisites"

missing=0

if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node -v | sed 's/^v//' | cut -d. -f1)"
  if [ "$NODE_MAJOR" -ge 22 ]; then
    ok "Node $(node -v)"
  else
    err "Node 22+ required (found $(node -v)). Install with: brew install node"
    missing=1
  fi
else
  err "Node not found. Install with: brew install node   (or from nodejs.org)"
  missing=1
fi

if command -v docker >/dev/null 2>&1; then
  ok "Docker CLI present"
  if docker info >/dev/null 2>&1; then
    ok "Docker engine is running"
  else
    err "Docker is installed but the engine isn't running. Start Docker Desktop (open -a Docker) and re-run."
    missing=1
  fi
else
  err "Docker not found. Install with: brew install --cask docker"
  warn "First launch may show 'Rosetta installation failed' — click Disable Rosetta; it isn't needed here."
  missing=1
fi

if [ "$missing" -ne 0 ]; then
  err "Resolve the items above, then re-run ./scripts/setup.sh"
  exit 1
fi

# ---------------------------------------------------------------------------
step "Preparing .env"

if [ ! -f .env ]; then
  cp .env.example .env
  ok "Created .env from .env.example"

  # Generate secrets if openssl is available.
  if command -v openssl >/dev/null 2>&1; then
    AUTH_SECRET="$(openssl rand -base64 32)"
    WEBHOOK_SECRET="$(openssl rand -hex 32)"
    # Portable in-place edit (macOS/BSD sed needs the '' argument).
    sed -i '' "s|^AUTH_SECRET=.*|AUTH_SECRET=\"${AUTH_SECRET}\"|" .env
    sed -i '' "s|^COLUMN_WEBHOOK_SECRET=.*|COLUMN_WEBHOOK_SECRET=\"${WEBHOOK_SECRET}\"|" .env
    ok "Generated AUTH_SECRET and COLUMN_WEBHOOK_SECRET"
  else
    warn "openssl not found — set AUTH_SECRET and COLUMN_WEBHOOK_SECRET in .env manually."
  fi
else
  ok ".env already exists — leaving it untouched"
fi

# Warn (don't fail) if the Column key is still the placeholder.
if grep -q '^COLUMN_API_KEY="test_replace_me"' .env 2>/dev/null; then
  warn "COLUMN_API_KEY is still the placeholder. Edit .env and set your own sandbox key (starts with test_)."
  warn "Column API calls (and db:seed) will fail until you do."
fi

# ---------------------------------------------------------------------------
step "Starting PostgreSQL + Mailpit"
docker compose up postgres mailpit -d
ok "Containers started (Mailpit UI: http://localhost:8025)"

# ---------------------------------------------------------------------------
step "Installing dependencies"
npm install
ok "Dependencies installed"

# ---------------------------------------------------------------------------
step "Applying database migrations"
# Give Postgres a moment to accept connections.
sleep 2
npm run db:deploy
ok "Migrations applied"

# ---------------------------------------------------------------------------
step "Optional: seed the Column operating account"
if grep -q '^COLUMN_API_KEY="test_replace_me"' .env 2>/dev/null; then
  warn "Skipping seed — set a real COLUMN_API_KEY first, then run: npm run db:seed"
else
  read -r -p "Run db:seed now to create the Column operating account? [y/N] " reply
  if [[ "$reply" =~ ^[Yy]$ ]]; then
    npm run db:seed
    warn "Copy the printed 'Set TRELLIS_OPERATING_ACCOUNT_ID=...' value into .env, then restart the dev server."
  else
    ok "Skipped. You can run 'npm run db:seed' anytime."
  fi
fi

# ---------------------------------------------------------------------------
step "Done"
bold "Start the app with:  npm run dev"
echo "App:            http://localhost:3000"
echo "Magic-link inbox: http://localhost:8025"
echo "See CLAUDE.md for details and troubleshooting."
