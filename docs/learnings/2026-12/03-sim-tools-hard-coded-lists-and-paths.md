## 2026-12-03: Sim tools that drifted from the code they drive

Three tool bugs failed silently, each because a tool held its own copy of something the code already knows:

- **The weekly nightly ablation never covered Egypt or Rome.** `nightly.sh` looped over a hand-typed list of nine factions after the game grew to eleven. It now loops over `python3 -I tools/sim/ablate_report.py factions`, which reads the `faction_rules!` table, and stops if that list is empty: in bash, a failing `$(...)` in a `for` word list runs the loop zero times, even under `set -e`, so assign it to a variable first.
- **A tool that builds with cargo must run the binary from `${CARGO_TARGET_DIR:-target}`.** Each worktree has its own target dir (`docs/ops/multi-agent.md`), so a hard-coded `target/release/...` runs a stale binary or none. In Python, `ROOT / (os.environ.get("CARGO_TARGET_DIR") or "target")` (a relative value is relative to where cargo ran, the repo root for these scripts). `card_loop_nightly.py` and `decision-audit/run.sh` were fixed; `tools/gates/scenario.py` still has the bug.
- **Repo scripts anchor paths to the repo root** (`Path(__file__).resolve().parents[2]`), not the working directory. `refresh-save-version-fixtures.py` run from elsewhere found no fixtures and reported "refreshed 0" with exit 0.
