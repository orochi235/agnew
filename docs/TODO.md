# agnew TODO

Open work for agnew. Finished work is deleted, not ticked: `git log` is the archive.
When work merges, retire its entry here in the same change.

Priority tags:
- **(P1)** — a curve or a look agnew can't make today
- **(P2)** — broad reach, or likely to cause friction
- **(P3)** — specialized, or resting on a foundation not built yet

Owner tags, after the priority:
- **[agent]** — an agent can take it alone, making any engineering call inside it
- **[maintainer]** — needs the maintainer: a look, name or feel he reserved, hands-on tuning, a ruling
  to revisit, or hardware or an account only he has
- **[recheck]** — unsure which; the next pass settles it
- **[waiting]** — nothing to do until something outside happens

---

- **Not registered with alpo.** Closes when it is.

## Describe params as weasel's `ParamShape`

weasel has a plain-JSON param description since 2.1.0 (2026-12-13).
- `ParamShape` lives in `@weasel-js/prefs-schema`, which a runtime library can import without labkit.
- `f.params` in labkit compiles one to a config schema.

Moving over means these renames:

| Was | Now |
|---|---|
| `type` | `kind` |
| `hint` | `description` |
| `choice` | `enum` |
| `startAuto` | `auto: { on: true }` |
| keyed arrays | records |

Drop the converter in `apps/lab/src/schema.ts`. Closes when the hand-written converter is gone.
