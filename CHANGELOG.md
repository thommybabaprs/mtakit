# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-13

### Added

- `mtakit check` command with 14 rules for `meta.xml` and Lua scripts.
- Case-sensitive path checks that catch files that only work on Windows.
- Client/server function misuse checks from curated function lists.
- Wildcard support in `src` (`*`, `?`, `**`, `[abc]`, `[!abc]`).
- `pretty`, `json` and `github` output formats; `--max-warnings` and `--quiet`.
- `.mtakitrc.json` for rule severities and ignore globs.
- GitHub Action.

[Unreleased]: https://github.com/thommybabaprs/mtakit/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/thommybabaprs/mtakit/releases/tag/v0.1.0
