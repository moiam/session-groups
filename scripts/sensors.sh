#!/bin/sh
# Runs sensors S-1 to S-4 in order and stops at the first that fails
# (HARNESS.md §2). Used by the pre-commit hook and by CI, so both check the
# same thing. Run it yourself with: sh scripts/sensors.sh
set -u
cd "$(dirname "$0")/.." || exit 2

if ! command -v claude >/dev/null 2>&1; then
  echo "✘ sensors: the claude command is not on PATH. S-1 and S-3 need Claude Code installed."
  exit 1
fi
if [ ! -x node_modules/.bin/tsc ]; then
  echo "✘ sensors: TypeScript is not installed. Run: npm install (one-time setup, CLAUDE.md \"Checks\")."
  exit 1
fi
if [ ! -f .claude-plugin/types/claude-code/index.d.ts ]; then
  echo "✘ sensors: Claude Code's API types are missing from .claude-plugin/types/."
  echo "  Load the plugin once in an interactive session: claude --plugin-dir . (F-69), then /exit."
  exit 1
fi

run() {
  name=$1
  shift
  echo "── $name: $*"
  if ! "$@"; then
    echo "✘ $name failed. Fix it before committing; don't skip the check (CLAUDE.md rule 6)."
    exit 1
  fi
}

run S-1 claude plugin validate .
run S-2 npx tsc -p .
run S-3 claude plugin test .
run S-4 sh scripts/check-boundaries.sh
echo "✔ S-1 to S-4 pass"
