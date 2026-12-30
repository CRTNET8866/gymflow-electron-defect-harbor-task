# GymFlow desktop — five reported bugs

You maintain **GymFlow**, a small Electron desktop app for logging gym classes
(in `/app`). It runs and passes its 15 baseline test cases in four files (`node --test`), and the
renderer talks to the main process over four IPC channels. Five bugs were
reported by users. Fix them; do not change the behaviour the baseline tests
already describe.

## Environment

```
main.js            bootstrap: registers IPC handlers, opens the window
preload.js         contextBridge: window.gymflow = { list, add, undo, filter }
renderer/app.js    createAppModel(bridge) -> { refresh, add, undo, setFilter, view }
renderer/boot.js   paints the summary line and the list
utils/check-in.js  CheckIn, ISO date parsing/formatting (UTC)
utils/repository.js CheckInRepository: all, lastAdded, add, removeById, undo, count
utils/stats.js     weekStart, weeklyStreak, filterByTag, filterByDateRange, countByTag
utils/store.js     AppStore: repository + filterTag
utils/ipc.js       createApp({ ipcMain, store }) registers the four handlers
utils/seed.js      SEED: seven invented records (dates are literal)
test/              node:test baseline suite + test/helpers/electron-mock.js
```

Run:

```
cd /app
node --test
```

Node.js 22, no dependencies, no npm install, no network, no Electron binary:
`test/helpers/electron-mock.js` provides an in-process `ipcMain` / `ipcRenderer`
/ `contextBridge` double, and the suite drives everything through it. Do not
edit the files under `test/` — the verifier checks their SHA-256 first.

## Bug 1 — undo removes the wrong check-in

> "I logged a class for last week after I'd logged one for today. I pressed
> undo and today's was gone, the one I'd just added was still there."

`CheckInRepository.undo()` must remove **the record that was added last** (the
last element of the insertion order), whatever its date, and return it. On an
empty repository it returns `null`. Undo twice removes the two most recently
added records.

## Bug 2 — the tag filter matches too much

> "I pick `str` or `cardio` and I get rows whose tag only starts the same way."

`filterByTag(records, tag)` must keep only records whose `tag` is **exactly**
`tag`. An empty tag (or `undefined`/`null`-ish) keeps every record. The input
array must not be modified.

## Bug 3 — the weekly streak counts a day too far (or too short) around Sunday

> "I have a class on Sunday and one on the Monday after it. The streak shows 1
> week instead of 2."

Weeks run **Monday to Sunday**: a Sunday belongs to the week that began on the
Monday six days before it. `weekStart(iso)` returns the Monday of the week that
contains `iso` as `yyyy-MM-dd`; `weeklyStreak(records, referenceIso)` counts
consecutive weeks, ending with the week that contains `referenceIso`, that hold
at least one check-in, and returns `0` when the reference week itself is empty.
Weeks after the reference week are ignored.

## Bug 4 — the list goes stale after a write

> "After I add a class the list still shows the old ones until I restart."

`gymflow:list` must answer with the current list: a record added through
`gymflow:add`, an undo through `gymflow:undo`, and a filter set through
`gymflow:filter` must all show up in the next `gymflow:list` call (and in the
renderer `view()` after `refresh()`).

## Bug 5 — the date range drops the last day

> "A range from the 2nd to the 10th leaves out the 10th."

`filterByDateRange(records, fromIso, toIso)` includes both ends: a record dated
`fromIso` or `toIso` is in range.

## What must keep working

The 15 baseline cases cover: the seed (7 valid records, ascending dates), add
(id assignment and trim, input validation), `all()` returning a copy,
`lastAdded`, undo on a single-record repository, `countByTag`, the four IPC
channels, the bridge mapping, `window.gymflow`, `refresh`, the empty state and
`setFilter`.

## How you are graded

`tests/test.sh` (run by the verifier):

1. SHA-256 of `test/helpers/electron-mock.js`, `test/ipc.test.js`,
   `test/renderer.test.js`, `test/repository.test.js`, `test/stats.test.js`
   (any edit → `baseline_ok=0`, reward 0);
2. `node --test` over the 15 baseline cases (four files) plus 20 new
   black-box cases (`tests/cases/defects.test.js`). `node --test` reports 36
   entries: 35 cases plus the helper module it lists as an empty file.

The cases read only the public functions and the IPC bridge, never private
fields, so any correct implementation passes.

```
cd /app && node --test            # reports 36 passing entries after the fix
```
