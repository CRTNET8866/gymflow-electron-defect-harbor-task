# GymFlow desktop — Electron defect-fix Harbor task package

A complete, offline, deterministically verifiable benchmark task for the
ClawHunt brief **"B5 缺陷修复·Electron 桌面端·专家·#09774"** (problem 18787).

## What is in the box

| Requirement | Where it lives |
| --- | --- |
| 一道完整的题 | `instruction.md`, `task.toml` |
| 初始 workspace | `environment/app/` — working Electron app, 15 passing tests, 5 seeded defects |
| 参考解 | `solution/reference.patch` + `solution/solve.sh` |
| verifier | `tests/test.sh` + `tests/cases/defects.test.js` (20 new cases; 35 cases in total, `node --test` reports 36 with the helper module) |
| 独立复核 | `tests/test_review.md` |
| 来源与授权 | `docs/provenance.md`, `docs/licenses.md` |
| 实跑日志 / 变异 / 截图 | `docs/run_logs/`, `tests/run_mutations.py`, `docs/screenshots/` |

## The five defects

1. `CheckInRepository.undo()` removes the latest-**dated** record instead of
   the last-**added** one.
2. `filterByTag` matches a substring (`includes`) instead of the exact tag.
3. `weekStart` starts weeks on Sunday; a Sunday and the Monday after it count
   as one week in `weeklyStreak`.
4. `gymflow:list` caches its first answer, so `gymflow:add` / `undo` / `filter`
   are invisible to the renderer until restart.
5. `filterByDateRange` excludes the upper bound.

The app is otherwise healthy: main, preload, renderer, store, IPC and a 15-test
baseline suite, all driven through an in-process Electron double (no Electron
binary, no npm install).

## Verified locally (Windows, Node.js 22.18.0)

- Baseline: reward 0.0, 12 failing cases, `baseline_ok=1`.
- Reference: reward 1.0, `# tests 36 / # pass 36 / # fail 0` (15 baseline cases + 20 new cases + the helper module `node --test` lists as an empty file).
- Mutation matrix (`docs/run_logs/mutation_results.json`): 10 mutants plus the
  untouched baseline — all as expected; the SHA-256 guard catches a deleted
  baseline test even though `node --test` stays green.

## Verifier

```
bash tests/test.sh   # GYMFLOW_ROOT=/app GYMFLOW_CASES_DIR=/tests/cases GYMFLOW_OUT_DIR=/logs/verifier
```

1. SHA-256 of `test/helpers/electron-mock.js`, `test/ipc.test.js`,
   `test/renderer.test.js`, `test/repository.test.js`, `test/stats.test.js`.
2. `node --test` over the 15 baseline cases + 20 new cases (35 cases; `node --test`
   reports 36 entries including the helper module).
3. One `reward.txt` / `reward.json` write; `ENV_ERROR` and no score if the
   workspace is missing.

## Applying the reference solution

```
bash solution/solve.sh
# or, from a clone of this repository (run from the repository root):
git apply --directory=environment/app solution/reference.patch
```
