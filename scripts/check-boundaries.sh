#!/bin/sh
# Sensor S-4: privacy and structure rules (CLAUDE.md rules 4, 5, 7; SPEC §5;
# HARNESS.md §2). Run from anywhere: sh scripts/check-boundaries.sh
#
# Every failure says which rule broke, why the rule exists and how to fix it.
# The messages are written for the agent that will read them (HARNESS.md §2).
#
# Scans the files git would commit: tracked ones and new ones not ignored.
# S4-5 scans the whole repo; the other rules apply to the plugin, which is the
# plugin/ folder (D-46). Folder names in the messages are relative to it.

set -u
cd "$(dirname "$0")/.." || exit 2

failures=0
checked=0

# fail RULE TITLE WHY FIX MATCHES
fail() {
  failures=$((failures + 1))
  printf '\n✘ S-4 %s: %s\n' "$1" "$2"
  printf '%s\n' "$5" | sed 's/^/    /'
  printf '  Why: %s\n' "$3"
  printf '  Fix: %s\n' "$4"
}

# Files git would commit, one per line.
all_files() {
  git ls-files --cached --others --exclude-standard | while IFS= read -r f; do
    [ -f "$f" ] && printf '%s\n' "$f"
  done
}

# Code the engine may load or type-check (a hooks module and what it imports).
is_code() {
  case "$1" in
    *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs | *.mts | *.cts) return 0 ;;
  esac
  return 1
}

code_files() {
  all_files | while IFS= read -r f; do
    is_code "$f" && printf '%s\n' "$f"
  done
}

# grep_files PATTERN < file-list: print file:line:text for each match.
grep_files() {
  while IFS= read -r f; do
    grep -nIE -e "$1" -- "$f" 2>/dev/null | sed "s|^|$f:|"
  done
}

CODE=$(code_files)
checked=$(printf '%s\n' "$CODE" | grep -c . || true)

# --- S4-1: only hooks/sessions/ knows Claude Code's file format -------------
m=$(printf '%s\n' "$CODE" | grep -vE '^plugin/(hooks/sessions|tests)/' |
  grep_files '(^|[^A-Za-z0-9_])projects/|\.jsonl([^A-Za-z0-9_]|$)')
[ -n "$m" ] && fail "S4-1" "Claude Code's session files named outside hooks/sessions/" \
  "Only hooks/sessions/ may know where and how Claude Code stores sessions (CLAUDE.md rule 4, D-06). Keeping that knowledge in one folder keeps the privacy review small and means a format change touches one place." \
  "Move the code that names 'projects/' or '.jsonl' into hooks/sessions/ and import what it returns (plain metadata) from there." \
  "$m"

# --- S4-2: no network ------------------------------------------------------
m=$(printf '%s\n' "$CODE" |
  grep_files "(^|[^A-Za-z0-9_])fetch[[:space:]]*\\(|(^|[^A-Za-z0-9_])http\\.[a-z]|\\[[[:space:]]*['\"\\\`]http['\"\\\`][[:space:]]*\\]|XMLHttpRequest|WebSocket|EventSource|sendBeacon|https?://")
[ -n "$m" ] && fail "S4-2" "network API or URL in plugin code" \
  "The plugin never uses the network: no telemetry, no downloads, nothing sent anywhere (CLAUDE.md rule 5). The directory's security scan looks for undisclosed sending of data (F-31), and the README promises it runs entirely on the machine." \
  "Remove the call (\$.http.fetch, fetch, WebSocket, XMLHttpRequest, EventSource, sendBeacon) or the URL. If a feature seems to need the network, stop and propose a decision in docs/DECISIONS.md instead." \
  "$m"

# --- S4-3: writes only in hooks/store/ -------------------------------------
# Also caught: the method taken out first (`const { write } = $.fs`) and
# bracket access (`$.fs['write']`, `$['fs']`). A destructuring split over
# several lines can still slip past; S-9 review covers that.
m=$(printf '%s\n' "$CODE" | grep -vE '^plugin/(hooks/store|tests)/' |
  grep_files "(^|[^A-Za-z0-9_])fs\\.(write|remove|rename|copy)([^A-Za-z0-9_]|\$)|fs[[:space:]]*\\[|\\[[[:space:]]*['\"\\\`]fs['\"\\\`][[:space:]]*\\]|\\{[^}]*(^|[^A-Za-z0-9_])(write|remove|rename|copy)([^A-Za-z0-9_][^}]*)?\\}[[:space:]]*=[[:space:]]*(\\\$\\.)?fs([^A-Za-z0-9_]|\$)")
[ -n "$m" ] && fail "S4-3" "file write outside hooks/store/" \
  "The plugin never writes Claude Code's files (CLAUDE.md rule 5), and it writes its own data only through hooks/store/, so every write is in one folder that can be reviewed. \$.fs.copy counts as a write." \
  "Move the \$.fs.write / remove / rename / copy call into hooks/store/ and call a store function from here. Settings and groups belong in \$.store (SPEC §5)." \
  "$m"

# --- S4-4: hooks/rules/ imports no other hooks/ folder ---------------------
# Resolve each relative import of a file in hooks/rules/ and flag any that
# lands in hooks/ but outside hooks/rules/.

# normalize PATH: fold "." and ".." segments (a/b/../c -> a/c).
normalize() {
  printf '%s\n' "$1" | awk -F/ '{
    n = 0
    for (i = 1; i <= NF; i++) {
      if ($i == "" || $i == ".") continue
      if ($i == "..") { if (n > 0) n--; continue }
      p[++n] = $i
    }
    out = ""
    for (i = 1; i <= n; i++) out = out (i > 1 ? "/" : "") p[i]
    print out
  }'
}

# rules_imports FILE: print FILE:line for each import that leaves hooks/rules/.
rules_imports() {
  grep -nE "(from|import|import[[:space:]]*\\(|require[[:space:]]*\\()[[:space:]]*['\"\\\`][^'\"\\\`]+['\"\\\`]" -- "$1" | while IFS= read -r line; do
    spec=$(printf '%s\n' "$line" | sed -E "s/.*(from|import|import[[:space:]]*\\(|require[[:space:]]*\\()[[:space:]]*['\"\\\`]([^'\"\\\`]+)['\"\\\`].*/\\2/")
    if [ "${spec#.}" = "$spec" ]; then continue; fi
    target=$(normalize "$(dirname "$1")/$spec")
    if [ "$target" = plugin/hooks/rules ] || [ "${target#plugin/hooks/rules/}" != "$target" ]; then continue; fi
    if [ "$target" = plugin/hooks ] || [ "${target#plugin/hooks/}" != "$target" ]; then
      printf '%s:%s\n' "$1" "$line"
    fi
  done
}

m=$(printf '%s\n' "$CODE" | grep -E '^plugin/hooks/rules/' | while IFS= read -r f; do rules_imports "$f"; done)
[ -n "$m" ] && fail "S4-4" "hooks/rules/ imports another hooks/ folder" \
  "Rules are pure functions that depend on nothing (SPEC §5), so they can be tested with plain values and no engine, and changes elsewhere can't break them." \
  "Pass what the rule needs as plain arguments (types from types/ are fine), and do the reading or storing in the caller (hooks/ui/ or hooks/commands/)." \
  "$m"

# --- S4-5: no private data in the repo -------------------------------------
EMAIL='[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}'
ALLOWED_EMAIL='noreply@anthropic\.com'
TOKEN='sk-ant-[A-Za-z0-9_-]{8,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|xox[abprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
# Paths and tokens: the whole line is shown. Emails: only the address, so an
# allowed one on the same line as another is told apart.
m=$(all_files | grep -vE '^scripts/check-boundaries\.sh$' | while IFS= read -r f; do
  grep -nIE -e "/Users/[A-Za-z0-9._-]+|/home/[A-Za-z0-9._-]+|$TOKEN" -- "$f" 2>/dev/null | sed "s|^|$f:|"
  grep -nIoE -e "$EMAIL" -- "$f" 2>/dev/null | grep -vE ":$ALLOWED_EMAIL\$" | sed "s|^|$f:|"
done)
[ -n "$m" ] && fail "S4-5" "private data in a file that would be committed" \
  "The repo is public. It must not hold home-folder paths, email addresses, tokens or keys (CLAUDE.md rule 7). Commits link to the owner through git's author field, not through files." \
  "Write home paths as ~ (~/.claude/...), drop the email (only noreply@anthropic.com, in Co-Authored-By lines, is allowed), and remove any token: if a real one was ever committed, tell the owner so it can be revoked." \
  "$m"

# --- S4-6: no `any` outside tests/ -----------------------------------------
m=$(printf '%s\n' "$CODE" | grep -vE '^plugin/tests/' |
  grep_files '(^|[^A-Za-z0-9_])as[[:space:]]+any([^A-Za-z0-9_]|$)|:[[:space:]]*any([^A-Za-z0-9_]|$)|<any>|(^|[^A-Za-z0-9_])any\[\]|[<,|&][[:space:]]*any[[:space:]]*([,>|&;)=]|$)')
[ -n "$m" ] && fail "S4-6" "\`any\` outside tests/" \
  "\`any\` turns off type checking (sensor S-2)." \
  "Use the type exported by \`claude-code\`: \`EngineInterface\` for \`\$\`, the event's input type for \`e\` (e.g. \`CommandRunInput\`), the call's result type (e.g. \`UiOpenResult\`). Look it up in \`plugin/.claude-plugin/types/claude-code/index.d.ts\`. If no type fits, use \`unknown\` and narrow it." \
  "$m"

# --- S4-7: the plugin folder holds only what ships (D-46) ------------------
# The directory publishes plugin/ and nothing else. Dev tooling stays outside:
# package files and registry configs are held for a reviewer (F-28, F-102), a
# CLAUDE.md there is not loaded (F-70), and these system files block (F-99).
m=$(all_files | grep -E '^plugin/' | grep -E '(^|/)(CLAUDE\.md|AGENTS\.md|package\.json|package-lock\.json|npm-shrinkwrap\.json|bun\.lockb?|yarn\.lock|pnpm-lock\.yaml|\.npmrc|bunfig\.toml|uv\.toml|tsconfig\.json|node_modules/.*)$')
m2=$(all_files | grep -E '(^|/)(\.DS_Store|Thumbs\.db|desktop\.ini|__MACOSX(/.*)?)$')
m="${m}${m:+${m2:+
}}${m2}"
[ -n "$m" ] && fail "S4-7" "a development or system file inside the published plugin" \
  "Only plugin/ is submitted to the directory (D-46). Package files and registry configs there are held for a reviewer (F-28, F-102), a CLAUDE.md is not loaded as context (F-70), and .DS_Store, Thumbs.db, desktop.ini or __MACOSX block the submission (F-99)." \
  "Keep development files at the repo root (package.json, .npmrc, tsconfig.json, CLAUDE.md, AGENTS.md, docs/, scripts/) and delete system files (they are in .gitignore)." \
  "$m"

# --- S4-8: the plugin's LICENSE is the repo's LICENSE ----------------------
# GitHub reads the root LICENSE; the directory needs one inside plugin/ (F-27).
if ! cmp -s LICENSE plugin/LICENSE; then
  fail "S4-8" "plugin/LICENSE differs from LICENSE, or one is missing" \
    "The repo and the published plugin must carry the same license (C-1, F-27): GitHub shows the root one, the directory the one in plugin/." \
    "Copy the root file over: cp LICENSE plugin/LICENSE." \
    "LICENSE vs plugin/LICENSE"
fi

# --- S4-9: only register.tsx touches the engine object, and plainly ---------
# The directory refuses a mod whose hooks file hands `$` to another file, or
# uses it any other way than `$.noun.method(...)` or as the one argument of a
# function of that file (its finding MOD_CAPABILITY_USE_NOT_PLAIN; neither
# `claude plugin validate` nor its directory profile reports it). So
# register.tsx makes a Host (hooks/host.ts) and the rest works with that.
# Comment lines don't count. A function of register.tsx that takes `$` is
# added to OWN_FUNCTIONS here.
OWN_FUNCTIONS='hostOf|registerCommand'
NOT_COMMENT=':[0-9]+:[[:space:]]*(//|\*|/\*)'
m=$(printf '%s\n' "$CODE" | grep -E '^plugin/hooks/' | grep -vE '^plugin/hooks/register\.tsx$' |
  grep_files '\$[[:space:]]*[].,):[]|EngineInterface' | grep -vE "$NOT_COMMENT")
# What is left of each line of register.tsx once the allowed forms are taken out.
m2=$(printf '%s\n' plugin/hooks/register.tsx | grep_files '\$' | grep -vE "$NOT_COMMENT" |
  sed -E -e 's/\$\.[A-Za-z]+\.[A-Za-z]+\(//g' -e 's/\(\$, e(, next)?\) =>//g' -e 's/\(\$: EngineInterface\)//g' \
    -e 's/(^|[^A-Za-z0-9_.])('"$OWN_FUNCTIONS"')\(\$\)//g' | grep '\$')
# Reading files is for hooks/sessions/ alone (CLAUDE.md rule 4); register.tsx only passes the calls on.
m3=$(printf '%s\n' "$CODE" | grep -E '^plugin/hooks/' | grep -vE '^plugin/hooks/(sessions/|register\.tsx$)' |
  grep_files '\.[[:space:]]*fs([^A-Za-z0-9_]|$)|\{[^}]*(^|[^A-Za-z0-9_])fs([^A-Za-z0-9_][^}]*)?\}[[:space:]]*=' | grep -vE "$NOT_COMMENT")
m=$(printf '%s\n%s\n%s\n' "$m" "$m2" "$m3" | grep . || true)
[ -n "$m" ] && fail "S4-9" "the engine object used outside register.tsx, or not plainly, or files read outside hooks/sessions/" \
  "The directory lists a mod's calls from the source of the file that declares its hooks, and refuses the mod when \$ leaves that file or is used any other way than \$.noun.method(...). And only hooks/sessions/ may read files (CLAUDE.md rule 4)." \
  "Take a \`host: Host\` (hooks/host.ts) instead of \$. For a new call, add it to the Host type and to hostOf in register.tsx, written plainly: \$.noun.method(...), no brackets, casts, '!' or '?.'. Read files only through hooks/sessions/." \
  "$m"

if [ "$failures" -gt 0 ]; then
  printf '\nS-4 failed: %s rule(s) broken. See each message above.\n' "$failures"
  exit 1
fi
printf '✔ S-4: 9 boundary rules pass (%s code files, all committable files scanned)\n' "$checked"
