# Changelog

All notable changes to node-semvers are documented here.

## [1.10.1] - 2026-12-29

### Fixed

- Importing the ES module build from node -e, node -p or a script piped to Node no longer resolves files and dependencies from the current directory (or crashes); it now behaves as it does from a script file.

## [1.10.0] - 2026-12-29

### Changed

- The `lts` range now selects every release of a long-term line in Node's release schedule: lines with an `lts` date, plus the lines before the first one (`0.8`, `0.10`, `0.12`). Before, it selected only releases that `index.json` marks as LTS. For `>=0.8`, `major,lts` now returns the same list as `major,even`, and `lts` alone returns every release of those lines. Lines missing from the schedule are not long-term.
- Range strings are checked. An unknown token, two of `major`/`minor`/`patch`, or `even` with `odd` now throws an error naming the problem instead of being ignored. An empty range behaves as before.

### Added

- `Version.longTerm`, true for releases of a long-term line.
- The README documents every range token and how they combine, and `nsv --help` lists them.

## [1.9.3] - 2026-12-28

### Fixed

- Depends on semver 5.7.3, which fixes a ReDoS in range parsing (GHSA-rfgr-cjwv-66j6).

## [1.9.0] - 2026-11-18

### Changed

- Refreshed release lists are saved to `~/.node-semvers/cache/v1/`, one copy shared by every project on the machine, instead of inside the installed package. `load` and `loadSync` read whichever is newer, that copy or the one shipped with the package. This fixes `load` failing with `EACCES` or `EROFS` when the package is installed where you cannot write (a root-owned global install, Yarn PnP).
- The home folder must be writable. If it is read-only or missing, `load` fails whenever a refresh is needed, with an error naming the folder and the `cachePath` option; `loadSync` still reads the shipped copy. Nothing in the home folder is deleted automatically.
- A response that is not the Node.js release list (a sign-in page, an error body) is now an error and is not saved.

## [1.8.3] - 2026-11-16

### Added

- Node alpha releases are supported: the pre-release suffix is kept in `semver`. An alpha is selected only by its exact version string, never by `lts`, `latest`, a major or a range.

### Changed

- `lts` now means the newest line that has reached its LTS date and is still supported. Before, a line that was due to become LTS counted from its release.
- `latest` now means the newest line that has reached Current and is still supported, whether or not it is also LTS. Before, LTS lines were excluded.
