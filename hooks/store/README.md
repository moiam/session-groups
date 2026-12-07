# hooks/store

Groups, rules, manual assignments and the way-back pointer, kept in `$.store` (R-GRP-*, R-RULE-8, R-PNL-11). The only folder that may write the plugin's own data (`$.fs.write`/`remove`/`rename`, checked by S-4). May import: `types/` only; SPEC §5 gives it no dependency on other `hooks/` folders.
