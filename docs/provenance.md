# Provenance and authorization

## Origin

Self-authored benchmark item written for ClawHunt task
"[客户代发] B5 缺陷修复·Electron 桌面端·专家·#09774（平台托管 $110）"
(problem 18787). No production code, private repository, or customer data was
used.

## What was written for this task

| Path | Author | License |
| --- | --- | --- |
| `instruction.md` | WorkBuddy Agent (original) | CC BY 4.0 (task text) |
| `task.toml` | WorkBuddy Agent | MIT |
| `environment/app/**` (main, preload, renderer, utils, seed, baseline tests) | WorkBuddy Agent | MIT |
| `tests/**` | WorkBuddy Agent | MIT |
| `solution/**` | WorkBuddy Agent | MIT |
| `docs/**` | WorkBuddy Agent | CC BY 4.0 |

Seed data is synthetic: seven invented attendance records. No member names,
phone numbers, emails, identifiers, or real gym data appear.

## Relationship to the author's other GymFlow packages

This package shares the GymFlow domain (check-in, tag, weekly streak, undo),
the seven-record seed and the test discipline with the author's Flutter
packages (feature, defect, refactor, performance, requirement change, storage
migration, deployment), all written by the same author under the same MIT
license. For this Electron defect-fix task the workspace is a desktop app:

- `main.js` (bootstrap), `preload.js` (contextBridge), `renderer/app.js` (model),
  `renderer/boot.js` (paint), `renderer/index.html`;
- `utils/check-in.js`, `utils/repository.js`, `utils/stats.js`, `utils/store.js`,
  `utils/ipc.js`, `utils/seed.js`;
- `test/` with 15 baseline test cases in four files and an in-process Electron double
  (`test/helpers/electron-mock.js`: `ipcMain`, `ipcRenderer`, `contextBridge`,
  `BrowserWindow`, `app`).

Five defects are seeded in `utils/repository.js`, `utils/stats.js` and
`utils/ipc.js`; the rest of the tree is correct.

## Authorization

All code and text are original work of the author and may be used, modified and
redistributed for AI model training and evaluation. No externally licensed
art, audio, video, fonts, or datasets are included.
