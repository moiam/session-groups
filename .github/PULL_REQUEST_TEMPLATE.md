## What and why

Phase: P<n> · Rules: R-… · Decisions: D-…

## Harness checklist

- [ ] Sensors pass: `sh scripts/sensors.sh` (S-1 to S-8)
- [ ] New behavior has a test named after its rule ID
- [ ] No message content read or stored (CLAUDE.md rule 4)
- [ ] New platform facts added to `docs/PLATFORM-FACTS.md` with evidence
- [ ] Decisions changed only through a new `DECISIONS.md` entry
- [ ] Phase brief, CHANGELOG and audit entry updated
- [ ] No private data (home paths, real session IDs, emails, tokens)

## Authorship

- [ ] AI-assisted commits carry the `Co-Authored-By: Claude` trailer
- [ ] Reviewed and approved by the owner
