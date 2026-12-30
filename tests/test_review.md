# Test review (engineer checklist) — Electron defect-fix task

Reviewer: WorkBuddy Agent (task author), checked against the customer brief's
acceptance criteria. Date: 2026-12-30.

| # | Question | Verdict | Evidence / fix |
| --- | --- | --- | --- |
| 1 | Do the five user reports each point at exactly one seeded defect? | PASS | instruction.md describes undo, tag filter, Sunday/Monday week, stale IPC list and the date range; each maps to one expression in `utils/repository.js`, `utils/stats.js` or `utils/ipc.js`. |
| 2 | Does the baseline pass before any fix? | PASS | `node --test` on the untouched tree: 15 cases in four files + the helper module listed as an empty file = 16 entries, all passing (`# pass 16`, `# fail 0`). |
| 3 | Does the untouched tree fail the verifier? | PASS | reward 0.0, 12 failing cases, `baseline_ok=1`. |
| 4 | Does the reference pass everything? | PASS | reward 1.0, 36/36 entries, `failing_tests=0`. |
| 5 | Do partial fixes fail? | PASS | 10 mutants, all as expected: IPC-only 4 fails, startsWith 2, Sunday week 2, exclusive range 2, shortcut undo 1, empty-filter 7, stats-only 6, constant filter 6. |
| 6 | Does the guard catch a deleted baseline test? | PASS | Removing `test/stats.test.js` leaves `node --test` green but `tests/test.sh` reports `baseline_ok=0`, reward 0.0 (mutation matrix). |
| 7 | Are the assertions black-box? | PASS | The cases call `CheckInRepository`, `AppStore`, `createApp`, `filterByTag`, `weekStart`, `weeklyStreak`, `filterByDateRange`, `createBridge`, `createAppModel` and read returned values or `view()` only; no private field is touched. |
| 8 | Is the time logic deterministic? | PASS | Dates are literal `yyyy-MM-dd` strings parsed with `Date.UTC`; nothing calls `Date.now()`. |
| 9 | Is there interaction coverage? | PASS | Three cases drive the real router through `ipcMain.invoke` after a write; one drives `createAppModel` over the bridge through add, filter and refresh. |
| 10 | No dependency, network, GPU or Electron binary needed? | PASS | Node.js 22 stdlib only; `test/helpers/electron-mock.js` is pure JS; no `npm install`. |
| 11 | Does the reference stay small and idiomatic? | PASS | 3 files, 3178-byte patch; the fixes are a `pop()`, `===`, `(weekday + 6) % 7`, removing a cache field and `<=`. |
| 12 | Are instructions free of root-cause hints? | PASS | instruction.md quotes the user report and states the required behaviour; it does not name the broken line. |

## Fixes this review caused

- The first draft of the case file expected `weeklyStreak` to look forward as
  well as back (two assertions wrong); corrected to the documented rule — the
  streak only runs back from the reference week.
- The first case file was copied to `test/_verify/`, which `node --test` treats
  as a single file and fails to load; the verifier now copies cases to
  `test/verify_<name>.js` next to the baseline tests.
- A baseline assertion for `setFilter('cardio')` expected 7 rows; the store now
  filters, so it is 2 — the baseline was updated before the hashes were frozen.
