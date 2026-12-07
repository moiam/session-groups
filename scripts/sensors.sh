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
# Claude Code lays its API types only when an interactive session loads the
# plugin (F-69), which never happens in CI. There S-2 is skipped and S-1's
# type check stands in for it (D-36).
skip_tsc=no
if [ ! -f .claude-plugin/types/claude-code/index.d.ts ]; then
  if [ "${CI:-}" = "true" ]; then
    skip_tsc=yes
  else
    echo "✘ sensors: Claude Code's API types are missing from .claude-plugin/types/."
    echo "  Load the plugin once in an interactive session: claude --plugin-dir . (F-69), then /exit."
    exit 1
  fi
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

# validate type-checks the hooks module and the tests with its own copy of
# the API types, as strictly as tsc, but reports type errors as warnings and
# still passes (F-77). S-1 fails on them here. The report is parsed as JSON
# (Node is already needed for tsc), and an unreadable report fails too, so a
# change in its format can't turn this check off unnoticed.
validate_types() {
  claude plugin validate --json . 2>/dev/null | node -e '
    let text = ""
    process.stdin.on("data", d => { text += d }).on("end", () => {
      let report
      try { report = JSON.parse(text) } catch { report = undefined }
      if (!report || typeof report !== "object" || !("success" in report)) {
        console.log("✘ S-1: could not read the report of claude plugin validate --json (no JSON with a success field).")
        console.log("  Its format may have changed with a Claude Code update: update validate_types in scripts/sensors.sh.")
        process.exit(1)
      }
      const root = process.cwd() + "/"
      const found = []
      const walk = (node, file) => {
        if (Array.isArray(node)) { for (const v of node) walk(v, file); return }
        if (!node || typeof node !== "object") return
        if (typeof node.file === "string") file = node.file.startsWith(root) ? node.file.slice(root.length) : node.file
        if (typeof node.message === "string" && /^error TS[0-9]+/.test(node.message))
          found.push("  " + (file ?? "?") + " " + (node.path ?? "") + ": " + node.message)
        for (const v of Object.values(node)) walk(v, file)
      }
      walk(report, undefined)
      if (found.length > 0) {
        console.log("✘ S-1: claude plugin validate found type errors (it lists them as warnings, so its own verdict says passed):")
        console.log(found.join("\n"))
        console.log("  Fix each one. Locally, npx tsc -p . (sensor S-2) shows the same errors.")
        process.exit(1)
      }
    })'
}

run S-1 claude plugin validate .
run S-1 validate_types
if [ "$skip_tsc" = yes ]; then
  echo "── S-2: skipped in CI: no API types without an interactive session (F-69); S-1 checked the types instead (D-36)"
else
  run S-2 npx tsc -p .
fi
run S-3 claude plugin test .
run S-4 sh scripts/check-boundaries.sh
echo "✔ S-1 to S-4 pass"
