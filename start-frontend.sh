#!/usr/bin/env bash
# Installs npm packages on first run, starts the Vite dev server on :5173
set -e
cd "$(dirname "$0")/frontend"
[ -d node_modules ] || npm ci
npm run dev -- --host 127.0.0.1
