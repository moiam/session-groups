#!/bin/sh
# Runs sensors S-1 to S-8 in order and stops at the first that fails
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
if [ ! -f plugin/.claude-plugin/types/claude-code/index.d.ts ]; then
  if [ "${CI:-}" = "true" ]; then
    skip_tsc=yes
  else
    echo "✘ sensors: Claude Code's API types are missing from plugin/.claude-plugin/types/."
    echo "  Load the plugin once in an interactive session: claude --plugin-dir plugin (F-69), then /exit."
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
  claude plugin validate --json plugin 2>/dev/null | node -e '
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

run S-1 claude plugin validate plugin
run S-1 validate_types
if [ "$skip_tsc" = yes ]; then
  echo "── S-2: skipped in CI: no API types without an interactive session (F-69); S-1 checked the types instead (D-36)"
else
  run S-2 npx tsc -p .
fi
# S-3 runs every test. Its output is kept: S-5 and S-6 are tests too, and
# they must be shown to have run, not only to have passed.
echo "── S-3: claude plugin test plugin"
if ! S3_OUT=$(claude plugin test plugin 2>&1); then
  printf '%s\n' "$S3_OUT"
  echo "✘ S-3 failed. Fix it before committing; don't skip the check (CLAUDE.md rule 6)."
  exit 1
fi
printf '%s\n' "$S3_OUT"

# require_tests SENSOR MIN: at least MIN tests named "SENSOR: …" passed in S-3.
# A deleted or renamed test would otherwise turn the sensor off unnoticed
# (HARNESS.md §4, "silent sensors"). Raise MIN when you add such a test.
require_tests() {
  n=$(printf '%s\n' "$S3_OUT" | grep -cE "^\(pass\) $1: " || true)
  if [ "$n" -lt "$2" ]; then
    echo "✘ $1: S-3 shows $n passing tests named \"$1: …\"; at least $2 are required."
    echo "  Why: $1 is made of those tests (HARNESS.md §2). Fewer means a test was deleted or renamed, or the"
    echo "  output of claude plugin test changed so its \"(pass) <name>\" lines can't be counted."
    echo "  Fix: restore the test (its name must start with \"$1: \"), or, if the output format changed, update"
    echo "  require_tests in scripts/sensors.sh. Lower $2 only if the owner agrees a test should go."
    exit 1
  fi
  echo "✔ $1: $n tests named \"$1: …\" passed in S-3"
}

run S-4 sh scripts/check-boundaries.sh
echo "── S-5: privacy (static rules + tests/privacy.test.ts)"
run S-5 sh scripts/check-privacy.sh
require_tests S-5 7
echo "── S-6: format drift (tests/format-drift.test.ts)"
require_tests S-6 6
echo "── S-7: approved output (tests/snapshots.test.tsx)"
require_tests S-7 2
echo "── S-8: performance (tests/performance.test.ts)"
require_tests S-8 2
echo "✔ S-1 to S-8 pass"
