# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org/).

## [Unreleased]

### Added
- P0: specification, build workflow, harness, decision log, platform facts, phase briefs, audit trail, authorship statement.
- P1: platform facts F-39 to F-68 from the throwaway spike (keyboard-driven list in the band above the prompt, search in the prompt box, resume and way back, `/color` palette, session-file title records); decisions D-20 to D-33; audit entry A-002.

### Changed
- SPEC v0.3: the `/groups` list lives in the band above the prompt and works from the keyboard at once; the search is the prompt box's draft; chats can be assigned to a group by hand (`/groups add`); `/groups back` returns to the previous chat; colors are `/color`'s eight, ordered for contrast.

### Removed
- Group labels in session titles (`/resume`) and the `label_titles` setting: the plugin never changes session titles (D-33).
