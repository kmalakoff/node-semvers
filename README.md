# node-semvers

Resolves individual and ranges for versions of Node.js by version numbers, version names, codenames, and expressions.

```bash
npm install node-semvers
```

Follows a similar convention to [nave](https://github.com/isaacs/nave) with the addition of semver expressions:

```
- x.y.z         A specific SemVer tuple
- x.y           Major and minor version number
- x             Just a major version number
- lts           The newest line that has reached LTS (long-term support) and is still supported
- lts/<name>    The latest in a named LTS set. (argon, boron, etc.)
- lts/*         Same as just "lts"
- latest        The newest line that has reached Current (stable) and is still supported, whether or not it is LTS too
- stable        Backwards-compatible alias for "lts".
- [expression]  Engine and semver module expression like "10.1.x || >=12.0.0"
```

## Usage

```js
import NodeVersions from 'node-semvers';

const semvers = await NodeVersions.load();
console.log(semvers.resolve('lts'));
console.log(semvers.resolve('10.0.0 || ~12.0.0'));
```

The callback form:

```js
NodeVersions.load((err, semvers) => {
  if (err) throw err;
  console.log(semvers.resolve('lts'));
});
```

The resolved version names and LTS schedule change as Node.js publishes releases. The `nsv` executable accepts the same expressions, for example `nsv 'lts/*'` or `nsv '>=18'`.

## Ranges

An expression that matches many releases (`>=0.8`, `10.x || 12.x`) returns all of them, oldest first. The `range` option (`--range` for `nsv`) narrows or thins that list with comma-separated tokens:

| Token | Returns |
| --- | --- |
| `patch` | Every release. The same as no range. |
| `minor` | The newest release of each minor |
| `major` | The newest release of each major (each `0.x` minor counts as a major) |
| `lts` | Only releases of long-term lines |
| `even` | Only majors that are even (`0.x` by its minor) |
| `odd` | Only majors that are odd (`0.x` by its minor) |

Pick at most one of `patch`, `minor`, `major` to group, and add `lts` and/or one of `even` or `odd` to filter. The filters apply first, then the grouping keeps the newest release of each group. An unknown token, two groupings, or `even,odd` together throws an error naming the problem.

A long-term line is one whose entry in Node's release schedule has an `lts` date, or that began before the first line that has one: `0.8`, `0.10`, `0.12`, `4`, `6`, each later even line, and every line from 27. A line missing from the schedule is not long-term.

```js
semvers.resolve('>=0.8', { range: 'major,lts' }); // newest release of each long-term line
semvers.resolve('>=0.8', { range: 'lts' }); // every release of those lines
semvers.resolve('>=0.8', { range: 'minor,even' }); // newest of each minor, even majors only
```

`nsv '>=0.8' --range major,lts` prints the first list. The `lts` and `lts/<name>` expressions above name one version and are not affected by `range`.

## Release schedule

From Node 27 on, Node publishes one major a year ([nodejs/Release](https://github.com/nodejs/Release/blob/main/README.md)). Each line is Alpha for six months, Current from April, and LTS from October, odd or even.

- Alpha releases (for example `v27.0.0-alpha.0.1.0`) are never chosen by `lts`, `latest`, a major such as `27`, or a range such as `>=20`. Only the exact version string selects one.
- The `even` and `odd` range filters stay literal major parity. They do not mean LTS: odd lines are LTS from 27. Use the `lts` range token for long-term lines.
- `latest` and `lts` follow the dates in the release schedule at the time given by `now`, so `lts` is `v24.x` until `v26` becomes LTS.

## Cache

Refreshed copies of the Node.js release lists are kept in `~/.node-semvers/cache/<format>/` (for example `v1`). The home folder must be writable; to use another folder, pass the `cachePath` option. Nothing here is ever deleted automatically: an older format folder stays after an upgrade until you delete it. Deleting `~/.node-semvers`, or any folder in it, is always safe: the next run uses the copy shipped with the package and fetches a fresh one.

`load` and `loadSync` read whichever is newer, the home copy or the shipped one. With `cachePath`, only that folder is read and written, so `loadSync` returns `null` until `load` has saved there. If there is no usable home folder, `loadSync` reads the shipped copy and `load` fails asking for `cachePath`.

```js
const semvers = await NodeVersions.load({ cachePath: '/path/to/folder' });
console.log(semvers.resolve('lts')); // the newest LTS version
```
