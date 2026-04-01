#!/usr/bin/env bash
# Run locally (Terminal or Cursor integrated terminal).
# Resolves repo root from this script’s location so your current directory does not matter.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT"

REPO_URL="${1:-https://github.com/Schless09/SignedSeal.git}"

ensure_git_repo() {
  if git rev-parse --is-inside-work-tree &>/dev/null; then
    return 0
  fi
  # Fresh repo: prefer main as default branch (Git 2.28+)
  if ! git init -b main 2>/dev/null; then
    git init
    git branch -M main 2>/dev/null || true
  fi
}

ensure_git_repo

git add -A
if git diff --cached --quiet; then
  echo "Nothing new to commit."
else
  git commit -m "Initial commit: SignedSeal Next.js + Supabase scaffold"
fi

if git remote get-url origin &>/dev/null; then
  git remote set-url origin "$REPO_URL"
else
  git remote add origin "$REPO_URL"
fi

git push -u origin main

echo "Pushed to: $REPO_URL"
