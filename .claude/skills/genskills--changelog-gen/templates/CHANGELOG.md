# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!--
Categories (use only the ones you need, always in this order):
  Added       - new features
  Changed     - changes to existing functionality
  Deprecated  - soon-to-be-removed features
  Removed     - now-removed features
  Fixed       - bug fixes
  Security    - vulnerability fixes (note severity + CVE id)
Prefix breaking changes with **BREAKING:** and include the migration path.
-->

## [Unreleased]

### Added
-

### Changed
-

### Fixed
-

## [1.1.0] - 2026-01-15

### Added
- New `--export` flag to write results as JSON ([#142](https://github.com/owner/repo/pull/142))

### Changed
- **BREAKING:** `config.timeout` is now milliseconds, not seconds. Multiply existing values by 1000. ([#150](https://github.com/owner/repo/pull/150), closes [#147](https://github.com/owner/repo/issues/147))

### Deprecated
- `legacyParse()` is deprecated in favor of `parse()`; it will be removed in 2.0.0 ([#138](https://github.com/owner/repo/pull/138))

### Fixed
- Crash when input file was empty ([#155](https://github.com/owner/repo/pull/155))

### Security
- Patched ReDoS in the URL validator — CVE-2026-0001, high severity ([#160](https://github.com/owner/repo/pull/160))

## [1.0.0] - 2025-12-01

### Added
- Initial public release

<!-- Link references: keep newest first; Unreleased compares the latest tag to HEAD. -->
[Unreleased]: https://github.com/owner/repo/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/owner/repo/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/owner/repo/releases/tag/v1.0.0
