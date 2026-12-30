import type { Schedule, Version, VersionRaw } from '../types.ts';

export default function normalizeVersion(raw: VersionRaw, schedules: Schedule[], firstLts: number): Version {
  const dash = raw.version.indexOf('-');
  const core = dash < 0 ? raw.version.substr(1) : raw.version.substring(1, dash);
  const prerelease = dash < 0 ? '' : raw.version.substr(dash);
  const parts = core.split('.');

  const version = {
    version: raw.version,
    name: parts[0] !== '0' ? `v${+parts[0]}` : `v${+parts[0]}.${+parts[1]}`,
    semver: `${parts[0]}.${+parts[1]}.${+parts[2]}${prerelease}`,
    major: +parts[0],
    minor: +parts[1],
    patch: +parts[2],
    lts: raw.lts,
    longTerm: false,
    date: new Date(raw.date),
    raw: raw,
  } as Version;

  let schedule: Schedule | null = null;
  for (let index = 0; index < schedules.length; index++) {
    const test = schedules[index];
    if (test.name === version.name) {
      schedule = test;
      break;
    }
  }
  // firstLts: earliest lts date in the schedule, Infinity when none; long-term = has an lts date or began before it
  if (schedule) version.longTerm = !!schedule.lts || (firstLts !== Infinity && +schedule.start < firstLts);
  if (schedule && raw.lts) version.codename = schedule.codename || '';
  return version;
}
