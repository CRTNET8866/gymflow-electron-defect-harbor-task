"""Mutation matrix for the GymFlow Electron defect-fix task."""
import json
import os
import shutil
import subprocess

PKG = r'C:\Users\w\clawhunt\products\electron_defect'
BASE = os.path.join(PKG, 'environment', 'app')
CASES = os.path.join(PKG, 'tests', 'cases')
PATCH = os.path.join(PKG, 'solution', 'reference.patch')
WORK = os.path.join(PKG, 'work', 'mutants')


def prepare(name):
    d = os.path.join(WORK, name)
    if os.path.exists(d):
        shutil.rmtree(d)
    shutil.copytree(BASE, d)
    return d


def apply_patch(d):
    subprocess.run(['git', 'apply', '--whitespace=nowarn', PATCH], cwd=d, check=True)


def install_cases(d):
    for f in os.listdir(CASES):
        if f.endswith('.js'):
            shutil.copy(os.path.join(CASES, f), os.path.join(d, 'test', 'verify_' + f))


def edit(path, old, new):
    src = open(path, encoding='utf-8').read()
    assert old in src, (path, old[:60])
    open(path, 'w', encoding='utf-8', newline='\n').write(src.replace(old, new, 1))


def run(d):
    p = subprocess.run('node --test', cwd=d, capture_output=True, shell=True, timeout=600)
    out = p.stdout.decode('utf-8', 'replace') + p.stderr.decode('utf-8', 'replace')
    return p.returncode, out.count('\nnot ok') + (1 if out.startswith('not ok') else 0), out


MUTANTS = []


def mutant(name):
    def register(fn):
        MUTANTS.append((name, fn))
        return fn

    return register


@mutant('undo fixed to pop the last added, but the IPC list still caches')
def _(d):
    # revert the ipc cache fix only
    edit(os.path.join(d, 'utils', 'ipc.js'),
         "function createApp({ ipcMain, store = new AppStore() }) {\n  ipcMain.handle('gymflow:list', () => {\n    return { records: store.list(), filterTag: store.filterTag };\n  });\n",
         "function createApp({ ipcMain, store = new AppStore() }) {\n  let cachedList = null;\n  ipcMain.handle('gymflow:list', () => {\n    if (cachedList === null) { cachedList = store.list(); }\n    return { records: cachedList, filterTag: store.filterTag };\n  });\n")


@mutant('tag filter compares with startsWith instead of exact')
def _(d):
    edit(os.path.join(d, 'utils', 'stats.js'),
         "  return records.filter((record) => record.tag === tag);",
         "  return records.filter((record) => record.tag.startsWith(tag));")


@mutant('weekStart keeps Sunday as the week start')
def _(d):
    edit(os.path.join(d, 'utils', 'stats.js'),
         "  const daysSinceMonday = (weekday + 6) % 7;",
         "  const daysSinceMonday = weekday;")


@mutant('date range excludes the upper bound again')
def _(d):
    edit(os.path.join(d, 'utils', 'stats.js'),
         "    (record) => record.date >= fromIso && record.date <= toIso,",
         "    (record) => record.date >= fromIso && record.date < toIso,")


@mutant('undo fixed but only for records newer than the seed (guard shortcut)')
def _(d):
    edit(os.path.join(d, 'utils', 'repository.js'),
         "    if (this._records.length === 0) {\n      return null;\n    }\n    return this._records.pop();",
         "    if (this._records.length <= 7) {\n      return this._records.pop();\n    }\n    return this._records.pop();")


@mutant('empty tag filter returns nothing instead of everything')
def _(d):
    edit(os.path.join(d, 'utils', 'stats.js'),
         "  if (!tag) {\n    return records.slice();\n  }",
         "  if (!tag) {\n    return [];\n  }")


@mutant('only the stats file is fixed; repository and ipc stay broken')
def _(d):
    shutil.copy(os.path.join(BASE, 'utils', 'repository.js'), os.path.join(d, 'utils', 'repository.js'))
    shutil.copy(os.path.join(BASE, 'utils', 'ipc.js'), os.path.join(d, 'utils', 'ipc.js'))


@mutant('filterByTag returns the same list for every tag')
def _(d):
    edit(os.path.join(d, 'utils', 'stats.js'),
         "  if (!tag) {\n    return records.slice();\n  }\n  return records.filter((record) => record.tag === tag);",
         "  return records.slice();")


results = []

d = prepare('reference')
apply_patch(d)
install_cases(d)
rc, fails, _ = run(d)
results.append(('reference fix', 'pass', rc == 0 and fails == 0, rc, fails))

d = prepare('no_change')
install_cases(d)
rc, fails, _ = run(d)
results.append(('initial workspace, still broken', 'fail', rc != 0 or fails > 0, rc, fails))

d = prepare('weakened_baseline')
apply_patch(d)
install_cases(d)
# Deleting a baseline test file would leave node --test green, so this mutant
# is judged by tests/test.sh, whose SHA-256 guard must give reward 0.0.
os.remove(os.path.join(d, 'test', 'stats.test.js'))
sim = os.path.join(WORK, 'weak_sim')
if os.path.exists(sim):
    shutil.rmtree(sim)
os.makedirs(os.path.join(sim, 'cases'))
os.makedirs(os.path.join(sim, 'out'))
shutil.copytree(d, os.path.join(sim, 'app'))
for f in os.listdir(CASES):
    if f.endswith('.js'):
        shutil.copy(os.path.join(CASES, f), os.path.join(sim, 'cases', f))
shutil.copy(os.path.join(PKG, 'tests', 'test.sh'), os.path.join(sim, 'test.sh'))
env = dict(os.environ, GYMFLOW_ROOT=os.path.join(sim, 'app'), GYMFLOW_CASES_DIR=os.path.join(sim, 'cases'),
           GYMFLOW_OUT_DIR=os.path.join(sim, 'out'))
p = subprocess.run([r'C:\Program Files\Git\bin\bash.exe', os.path.join(sim, 'test.sh')],
                   capture_output=True, env=env, timeout=600)
reward = open(os.path.join(sim, 'out', 'reward.json'), encoding='utf-8').read().strip()
payload = json.loads(reward)
results.append(('baseline test deleted (SHA guard)', 'fail',
                payload.get('reward') == 0.0 and payload.get('baseline_ok') == 0, 0,
                payload.get('failing_tests', 0)))

for name, fn in MUTANTS:
    d = prepare('m' + str(len(results)))
    apply_patch(d)
    fn(d)
    install_cases(d)
    rc, fails, _ = run(d)
    results.append((name, 'fail', rc != 0 or fails > 0, rc, fails))

print()
for name, kind, ok, rc, fails in results:
    print(f'{"OK  " if ok else "BAD "} {kind} rc={rc} fails={fails} | {name}')
json.dump([{'name': n, 'expect': k, 'as_expected': o, 'rc': rc, 'fails': f} for n, k, o, rc, f in results],
          open(os.path.join(WORK, 'mutation_results.json'), 'w'), indent=1)
