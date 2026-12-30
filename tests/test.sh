#!/usr/bin/env bash
# Verifier for the GymFlow Electron defect-fix task.
# 1) SHA-256 guard over the shipped baseline test files and their helper,
# 2) node --test over the baseline tests and the verifier cases,
# 3) one reward.txt / reward.json write.
set -uo pipefail

ROOT="${GYMFLOW_ROOT:-/app}"
CASES_DIR="${GYMFLOW_CASES_DIR:-/tests/cases}"
OUT_DIR="${GYMFLOW_OUT_DIR:-/logs/verifier}"

cd "$ROOT" || { echo "ENV_ERROR: workspace $ROOT missing"; exit 1; }

mkdir -p "$OUT_DIR"
LOG="$OUT_DIR/test.log"
: > "$LOG"

# Guard: the shipped baseline tests (and their mock) must be byte-identical.
declare -A EXPECTED=(
  [test/helpers/electron-mock.js]=c703e9a87cd79ec9cb225486e2e830bef92750c7af305f37c158d7b70738df9f
  [test/ipc.test.js]=f703a497eb2c7a03d155d385990cb1fa62d225500158a15b0b57553734dbe6ca
  [test/renderer.test.js]=4ea73f76da2958ffc10800811c34b9cd991f73d07dc62eec60d7f3f7c58e8c2e
  [test/repository.test.js]=80efa40ebf0c559e1c079920e33dc41d8229ee4af8e47ac0b38bbed5593d1730
  [test/stats.test.js]=86c2d8faaca06e6bf2820b4cd99ade6707765d462184c07a42f35c0026ec04e2
)

baseline_ok=1
for f in "${!EXPECTED[@]}"; do
  if [ ! -s "$f" ]; then
    echo "GUARD_FAIL: $f missing or empty" | tee -a "$LOG"
    baseline_ok=0
    continue
  fi
  got=$(sha256sum "$f" | cut -d' ' -f1)
  if [ "$got" != "${EXPECTED[$f]}" ]; then
    echo "GUARD_FAIL: $f was modified (sha256 $got)" | tee -a "$LOG"
    baseline_ok=0
  fi
done

# The case files are black-box: they only read the public API through
# require('../utils/*.js'), so they run from test/ next to the baseline tests.
for f in "$CASES_DIR"/*.js; do
  cp "$f" "test/verify_$(basename "$f")" 2>>"$LOG"
done

echo "== node --test ==" | tee -a "$LOG"
node --test >>"$LOG" 2>&1
test_rc=$?

fails=$(grep -c "^not ok" "$LOG" || true)

score=0.0
if [ "$baseline_ok" -eq 1 ] && [ "$test_rc" -eq 0 ] && [ "$fails" -eq 0 ]; then
  score=1.0
fi

echo "test_rc=$test_rc fails=$fails baseline_ok=$baseline_ok" >> "$LOG"
echo "$score" > "$OUT_DIR/reward.txt"
printf '{"reward": %s, "test_rc": %s, "failing_tests": %s, "baseline_ok": %s}\n' \
  "$score" "$test_rc" "$fails" "$baseline_ok" > "$OUT_DIR/reward.json"
echo "reward=$score (written once to $OUT_DIR/reward.txt and $OUT_DIR/reward.json)"
exit 0
