# hooks/store

Groups, rules, manual assignments and the way-back pointer, kept in `$.store` (R-GRP-*, R-RULE-8, R-PNL-11). The only folder that may write the plugin's own data (through `StoreHost`; S-4 checks that nothing writes files elsewhere). May import: `types/` only; SPEC §5 gives it no dependency on other `hooks/` folders.

- `config.ts`: the stored shape (`StoredConfig` in `types/`), `parseConfig` (checks a stored value and leaves out damaged entries one by one; a store from a newer plugin is never overwritten) and every change as a pure function answering a new config or an error code (R-GRP-1 to R-GRP-4, R-CLR-1, R-RULE-8, R-PNL-11).
- `store.ts`: `loadConfig` and `updateConfig`, a read-modify-write of the one key `config` with `ifVersion`, tried again when another session wrote meanwhile (F-79, F-86). Collapse state is never stored (D-37).
