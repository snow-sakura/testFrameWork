# Common CI Fixes Cheat Sheet

Scan for your log signature, confirm the cause, apply the smallest correct fix.
Symptom patches (retry, bump timeout, `continue-on-error`) are noted as traps.

## Dependencies
| Signature | Cause | Fix |
| --- | --- | --- |
| `npm ERR! ERESOLVE could not resolve` | peer-dependency conflict | add `overrides` (npm) / `resolutions` (yarn), regenerate & commit lockfile |
| `npm ci` errors: `lockfile ... does not satisfy` | lockfile out of sync with `package.json` | `npm install` locally, commit the updated `package-lock.json` |
| `node-gyp` / `gyp ERR!` | native module needs a build toolchain | install build deps in a setup step (python, make, gcc); prefer prebuilt binaries |
| pip `ResolutionImpossible` | conflicting version constraints | pin compatible versions; use `pip install --require-hashes` for reproducibility |
| `401`/`403` from a private registry | missing registry auth | add the registry token secret; configure `.npmrc`/`pip.conf` from it |

## Cache
| Signature | Cause | Fix |
| --- | --- | --- |
| green on fresh runner, red after cache restore | stale/partial cache | key cache on `hashFiles('**/lockfile')` + OS + runtime; bump a `v2` suffix to bust |
| wrong binary / arch mismatch after restore | cache shared across OS/arch | include `${{ runner.os }}` and arch in the cache key |

## Environment / Config
| Signature | Cause | Fix |
| --- | --- | --- |
| `command not found` | tool not installed on runner | add a setup/install step; do not assume global tools |
| wrong language version behavior | runtime not pinned | `setup-node` `node-version-file: .nvmrc` (or equivalent) |
| `undefined`/empty secret | secret not set or fork PR | add repo/org secret; remember fork PRs run without secrets by design |
| works on push, fails on PR | secret-gated step on a fork | gate the step or run it only on same-repo events |

## Flaky Tests
| Signature | Cause | Fix |
| --- | --- | --- |
| same commit passes on rerun | nondeterminism | fix the race: await/poll instead of `sleep`, mock clock & network, seed RNG |
| fails only when run with others | test-order coupling / shared state | isolate fixtures; reset globals in teardown |
| TRAP | adding `retries` / rerun-until-green | hides the defect - quarantine one test + file follow-up instead |

## Memory / Resources
| Signature | Cause | Fix |
| --- | --- | --- |
| `JavaScript heap out of memory` / exit `137` / `OOMKilled` | too many workers or a leak | Jest `--maxWorkers=2`, pytest `-n 2`; raise heap only after ruling out a leak |

## Timeouts / Hangs
| Signature | Cause | Fix |
| --- | --- | --- |
| step runs to `timeout-minutes` then cancelled | watch mode / open handle / stdin prompt | run in CI mode (`CI=true`, `--ci`, `--watchAll=false`); `--detectOpenHandles` |
| exit `124` | command exceeded `timeout` wrapper | health-check services instead of sleeping; find the blocking call |

## Build / Compile
| Signature | Cause | Fix |
| --- | --- | --- |
| green locally, `tsc` errors on CI | editor suppressed it | reproduce with `tsc --noEmit` and fix the type |
| `Cannot find module './Foo'` only on Linux | filename casing | match casing exactly; Linux FS is case-sensitive |
| missing generated file | codegen not run in CI | add the codegen step before build |

## Matrix
| Signature | Cause | Fix |
| --- | --- | --- |
| green on Linux, red on Windows | path separators / EOL | normalize paths; set `.gitattributes` + `core.autocrlf` |
| one runtime version red | behavior change in that version | normalize code; `include`/`exclude` the cell with a documented reason |

## Permissions / Auth
| Signature | Cause | Fix |
| --- | --- | --- |
| `Resource not accessible by integration` | `GITHUB_TOKEN` scope too narrow | add the needed `permissions:` minimally |
| push/publish `403` | protected branch / expired credential | rotate credential; respect branch protection |

## Provider quick commands
- GitHub Actions: `gh run view <id> --log-failed`, `gh run download <id>`, `gh run watch`
- GitLab CI: `glab ci trace <job>`, `gitlab-runner exec docker <job>`
- CircleCI: `circleci config validate`, inspect orb expansion in the Steps tab
