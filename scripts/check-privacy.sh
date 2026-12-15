#!/bin/sh
# Sensor S-5, static part: the privacy rules a test can't check (HARNESS.md
# §2; SPEC R-SES-3; CLAUDE.md rule 4). Run from anywhere:
#   sh scripts/check-privacy.sh
# The runtime part is tests/privacy.test.ts (tests named "S-5: …"), which
# scripts/sensors.sh requires to have run and passed.
#
# Every failure says which rule broke, why the rule exists and how to fix it.
# The messages are written for the agent that will read them (HARNESS.md §2).

set -u
# The plugin is the plugin/ folder (D-46); paths below are relative to it.
cd "$(dirname "$0")/../plugin" || exit 2

failures=0

fail() {
  failures=$((failures + 1))
  printf '\n✘ S-5 %s: %s\n' "$1" "$2"
  printf '%s\n' "$5" | sed 's/^/    /'
  printf '  Why: %s\n' "$3"
  printf '  Fix: %s\n' "$4"
}

# Code under hooks/ that git would commit, one per line.
hooks_code() {
  git ls-files --cached --others --exclude-standard -- hooks | while IFS= read -r f; do
    [ -f "$f" ] || continue
    case "$f" in *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs | *.mts | *.cts) printf '%s\n' "$f" ;; esac
  done
}

grep_files() {
  while IFS= read -r f; do
    grep -nIE -e "$1" -- "$f" 2>/dev/null | sed "s|^|$f:|"
  done
}

CODE=$(hooks_code)
SESSIONS=$(printf '%s\n' "$CODE" | grep -E '^hooks/sessions/' || true)

# --- S5-1: hooks/sessions/ uses only host.fs.list/read and host.env -------
# The reader touches Claude Code's files, so it may only read: no drawing,
# logging, storing, model calls, processes or session changes. It gets a
# SessionHost from register.tsx (S4-9), whose type offers only those
# calls. Bracket access (`host['ui']`) and taking a noun out of it
# (`const { ui } = host`, `= host.fs`) hide what is called, so they fail too,
# and so does the engine object itself, under its usual name or by its type.
m=$(printf '%s\n' "$SESSIONS" | while IFS= read -r f; do
  [ -n "$f" ] || continue
  grep -noE '(^|[^A-Za-z0-9_])host\.[A-Za-z_]+(\.[A-Za-z_]+)?' -- "$f" | grep -vE '[^A-Za-z0-9_]host\.(fs\.(list|read)|env\.(configDir|home))$' | sed "s|^|$f:|"
  grep -nE 'host[[:space:]]*\[|=[[:space:]]*host[[:space:]]*(;|$)|=[[:space:]]*host\.[A-Za-z_]+[[:space:]]*(;|$)|EngineInterface|\$[[:space:]]*\[|\$\.[A-Za-z_]|[(,:][[:space:]]*Host([^A-Za-z0-9_]|$)' -- "$f" | sed "s|^|$f:|"
done)
[ -n "$m" ] && fail "S5-1" "hooks/sessions/ asks for more than reading files" \
  "hooks/sessions/ is the only code that reads Claude Code's session files (CLAUDE.md rule 4). It may list and read them (host.fs.list, host.fs.read) and read the config-folder variables (host.env.configDir, host.env.home), and nothing else, so no part of a session file can be drawn, logged, stored or sent from there (R-SES-3)." \
  "Return plain metadata (the Session type) and do the drawing, logging or storing in the caller (hooks/ui/, hooks/commands/, hooks/store/). Take a \`host: SessionHost\` and call it by full names (host.fs.read(...)), never through brackets or a variable." \
  "$m"

# --- S5-2: hooks/sessions/ imports nothing but its own files and types -----
m=$(printf '%s\n' "$SESSIONS" | grep_files "(from|import|require)[[:space:]]*\\(?[[:space:]]*['\"\`]" |
  grep -vE "['\"\`](\\./[^'\"\`]+|\\.\\./\\.\\./types(/[^'\"\`]*)?|claude-code)['\"\`]")
[ -n "$m" ] && fail "S5-2" "hooks/sessions/ imports code from elsewhere" \
  "What hooks/sessions/ calls is the privacy review's whole scope (R-SES-3). An import from another folder could log or keep what the reader sees, and S5-1 would not see it. SPEC §5 gives hooks/sessions/ no dependency on other hooks/ folders." \
  "Import only files of hooks/sessions/ (./…), ../../types and types from 'claude-code'. Move the shared code into hooks/sessions/ if the reader needs it, or let the caller combine the results." \
  "$m"

# --- S5-3: only the scanner parses JSON, once -------------------------------
# A test can't spy on JSON.parse (F-85), so this is checked here. The one call
# in scan.ts decodes an asked key's plain value; a JSON.parse of a whole line
# would put message text in memory as strings (R-SES-3).
# Comment lines (// … or * …) don't count.
JSON_PARSE='JSON[[:space:]]*(\.[[:space:]]*parse|\[)'
COMMENT=':[0-9]+:[[:space:]]*(//|\*|/\*)'
m=$(printf '%s\n' "$CODE" | grep -vE '^hooks/sessions/scan\.ts$' | grep_files "$JSON_PARSE" | grep -vE "$COMMENT")
n=$(printf '%s\n' hooks/sessions/scan.ts | grep_files "$JSON_PARSE" | grep -vE "$COMMENT" | grep -c . || true)
[ "$n" -gt 1 ] && m="${m}${m:+
}hooks/sessions/scan.ts: $n JSON.parse calls (only 1 allowed, in decodePrimitive)"
[ -n "$m" ] && fail "S5-3" "JSON parsed outside the scanner" \
  "Session lines hold message text, tool input and output. Only hooks/sessions/scan.ts may parse JSON, and only the value of one of the six metadata keys (R-SES-3: lines are filtered before parsing). Elsewhere in hooks/ nothing should need to parse JSON: \$.store answers values, not text." \
  "Use pickTopLevel(line) from hooks/sessions/scan.ts to get metadata from a session line. If another part of the plugin truly needs to parse JSON, stop and ask the owner: this rule would need a decision." \
  "$m"

# --- S5-4: no console anywhere in hooks/ -----------------------------------
m=$(printf '%s\n' "$CODE" | grep_files '(^|[^A-Za-z0-9_.])console([^A-Za-z0-9_]|$)')
[ -n "$m" ] && fail "S5-4" "console used in plugin code" \
  "A log line is where content leaks unnoticed (S-5: nothing read from a session may reach a log). The plugin has no logging; what a person must see goes through the list or a command's text." \
  "Remove the console call. To debug, use a test under tests/, where console output stays on your machine." \
  "$m"

if [ "$failures" -gt 0 ]; then
  printf '\nS-5 failed: %s rule(s) broken. See each message above.\n' "$failures"
  exit 1
fi
printf '✔ S-5 (static): 4 privacy rules pass (%s files in hooks/sessions/)\n' "$(printf '%s\n' "$SESSIONS" | grep -c . || true)"
