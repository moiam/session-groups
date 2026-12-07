# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org/).

## [Unreleased]

### Added
- P0: specification, build workflow, harness, decision log, platform facts, phase briefs, audit trail, authorship statement.
- P1: platform facts F-39 to F-68 from the throwaway spike (keyboard-driven list in the band above the prompt, search in the prompt box, resume and way back, `/color` palette, session-file title records); decisions D-20 to D-33; audit entry A-002.
- P2: empty but valid plugin (`plugin.json` 0.0.1 with the `marker_style` option, a hooks module that registers nothing, empty state contract), domain folders that each state what they may import, and sensors S-1 to S-4 running before every commit (`scripts/git-hooks/pre-commit`) and in CI (`.github/workflows/sensors.yml`) through one script, `scripts/sensors.sh`. S-4 (`scripts/check-boundaries.sh`) enforces the privacy and structure rules with agent-readable messages. Platform facts F-69 to F-78; decisions D-34 to D-36. Commits are signed (Q-4).

### Changed
- SPEC v0.3: the `/groups` list lives in the band above the prompt and works from the keyboard at once; the search is the prompt box's draft; chats can be assigned to a group by hand (`/groups add`); `/groups back` returns to the previous chat; colors are `/color`'s eight, ordered for contrast.

### Removed
- Group labels in session titles (`/resume`) and the `label_titles` setting: the plugin never changes session titles (D-33).
