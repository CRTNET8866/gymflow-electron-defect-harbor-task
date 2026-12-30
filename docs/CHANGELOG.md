# Changelog

## 2026-12-30 — v1.0 Electron defect-fix task package

- Task package for ClawHunt problem 18787 (B5 缺陷修复·Electron 桌面端·专家).
- Starting workspace: a working GymFlow Electron desktop app (main, preload,
  renderer, utils, seven-record seed) with 15 passing baseline test cases under
  `node --test` and an in-process Electron double (`test/helpers/electron-mock.js`).
- Five seeded defects, described in `instruction.md` as user reports:
  1. `CheckInRepository.undo()` removes the latest-dated record instead of the
     last-added one (so an out-of-order add leaves the wrong record behind);
  2. `filterByTag` matches by substring (`record.tag.includes(tag)`) instead of
     the exact tag (`strength` matches `strength-endurance`);
  3. `weekStart` starts weeks on Sunday, so a Sunday and the Monday after it
     count as one week in `weeklyStreak`;
  4. the `gymflow:list` IPC handler caches its first answer, so a later
     `gymflow:add`, `gymflow:undo` or `gymflow:filter` is invisible to the renderer;
  5. `filterByDateRange` excludes the upper bound (`<` instead of `<=`).
- Reference: `solution/reference.patch` (3178 B, 3 files: `utils/repository.js`,
  `utils/stats.js`, `utils/ipc.js`), `solution/solve.sh`.
- Verifier: SHA-256 guard over the four baseline test files and the Electron
  double, then `node --test` over the 15 baseline cases in four files plus the 20 new
  cases (35 cases; `node --test` reports 36 entries including the helper
  module), one reward write.
- Mutation matrix: 10 mutants plus the untouched baseline, all as expected —
  the guard catches a deleted baseline test, and partial fixes fail with 1–7
  failing cases.
- Docs: provenance, licenses, run logs, mutation results, screenshots.
