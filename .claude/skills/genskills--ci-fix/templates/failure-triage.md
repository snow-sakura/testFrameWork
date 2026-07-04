## CI Failure Triage

Work top-to-bottom. The goal is to convert a wall of log into one root-cause hypothesis.

### 1. Locate the run
- [ ] Provider: <GitHub Actions | GitLab | CircleCI | Jenkins | other>
- [ ] Run ID / URL: <...>
- [ ] Branch / commit: <...>
- [ ] Trigger: <push | pull_request | schedule | manual>

### 2. Find the failure boundary
- [ ] Failed job name: <...>
- [ ] Failed step name: <...>
- [ ] Matrix cell (if any): <os / runtime / other axis>
- [ ] Exit code: <e.g. 1, 137, 124>
- [ ] Failed fast or ran to timeout? <fast | timeout>

### 3. Extract the real error (read bottom-up)
- [ ] The exact command the runner executed: <...>
- [ ] First *real* error line (not the trailing summary cascade): <...>
- [ ] File / test / package implicated: <...>

### 4. Flaky vs. real
- [ ] Does the SAME commit pass on rerun? <yes = flaky | no = real | unknown>
- [ ] Do other matrix cells pass? <yes = environment-specific | no = global>
- [ ] Recent passing run on a nearby commit? <run id / "none">

### 5. Classify
- [ ] Class: <dependency | cache | env/config | flaky | OOM | timeout | build | matrix | permissions>
- [ ] Why this class (one line of evidence): <...>

### 6. Hypothesis
- [ ] Root-cause hypothesis: <...>
- [ ] Cheapest local command to confirm it: <...>
