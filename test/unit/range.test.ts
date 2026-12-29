// remove NODE_OPTIONS to not interfere with tests
delete process.env.NODE_OPTIONS;

import assert from 'assert';
import NodeVersions from 'node-semvers';
import useCache from '../lib/cache.ts';

const schedule = {
  'v0.8': { start: '2012-06-25', end: '2014-07-31' },
  v4: { start: '2015-09-08', lts: '2015-10-12', end: '2018-04-30', codename: 'Argon' },
  v5: { start: '2015-10-29', end: '2016-06-30' },
  v25: { start: '2025-10-15', end: '2026-06-01' },
  v26: { start: '2026-04-22', lts: '2026-10-28', end: '2029-04-30' },
  v27: { start: '2026-10-28', alpha: '2026-10-28', lts: '2027-10-20', end: '2030-04-30' },
  v28: { start: '2027-10-20', alpha: '2027-04-20', lts: '2028-10-20', end: '2031-04-30' },
};

const releases = ['v0.8.28', 'v4.9.1', 'v5.12.0', 'v25.0.0', 'v25.1.0', 'v26.0.0', 'v26.1.0', 'v27.0.0', 'v27.1.0', 'v28.0.0', 'v28.1.0'].map((version) => ({ version, date: '2026-01-01', lts: false as const }));
const fixture = new NodeVersions(releases, schedule);
const list = (range: string, expression = '>=0.8') => fixture.resolve(expression, { range }) as string[];

describe('range', () => {
  describe('lts filter on a fixture schedule', () => {
    it('major,lts includes v27 and v28 before and after their lts dates, and excludes v25', () => {
      for (const now of [undefined, new Date('2026-12-01'), new Date('2028-12-01')]) {
        const fixed = new NodeVersions(
          releases.map((r) => ({ ...r, date: '2020-01-01' })),
          schedule
        );
        assert.deepEqual(fixed.resolve('>=0.8', { now, range: 'major,lts' }), ['v0.8.28', 'v4.9.1', 'v26.1.0', 'v27.1.0', 'v28.1.0']);
      }
    });

    it('major,even still excludes v27', () => {
      assert.deepEqual(list('major,even'), ['v0.8.28', 'v4.9.1', 'v26.1.0', 'v28.1.0']);
    });

    it('lts without grouping returns every release of a long-term line', () => {
      const versions = list('lts');
      assert.ok(~versions.indexOf('v26.0.0'));
      assert.ok(~versions.indexOf('v0.8.28'));
      assert.ok(!~versions.indexOf('v5.12.0'));
      assert.ok(!~versions.indexOf('v25.1.0'));
      assert.equal(versions.length, 8);
      assert.deepEqual(list('patch,lts'), versions);
    });

    it('a line with no schedule entry is not long-term', () => {
      const partial = new NodeVersions([{ version: 'v3.3.1', date: '2015-09-15', lts: false }, ...releases], schedule);
      assert.ok(!~(partial.resolve('>=0.8', { range: 'lts' }) as string[]).indexOf('v3.3.1'));
    });

    it('lts combines with even and odd', () => {
      assert.deepEqual(list('major,lts,odd'), ['v27.1.0']);
    });
  });

  describe('live data', () => {
    const cachePath = useCache('range');
    const now = new Date(Date.parse('2020-05-10T03:23:29.347Z'));
    let semvers: NodeVersions;
    before((callback) => {
      NodeVersions.load({ cachePath }, (err, loaded) => {
        semvers = loaded as NodeVersions;
        callback(err);
      });
    });

    it('major,lts for >=0.8 equals major,even', () => {
      const lts = semvers.resolve('>=0.8', { now, range: 'major,lts' });
      assert.equal((lts as string[]).length, 9);
      assert.deepEqual(lts, semvers.resolve('>=0.8', { now, range: 'major,even' }));
    });

    it('empty and absent ranges list every release', () => {
      const all = semvers.resolve('>=0.8', { now }) as string[];
      assert.deepEqual(semvers.resolve('>=0.8', { now, range: '' }), all);
      assert.deepEqual(semvers.resolve('>=0.8', { now, range: 'patch' }), all);
    });
  });

  describe('parsing errors', () => {
    it('unknown token names it', () => {
      assert.throws(() => list('majorish'), /majorish/);
      assert.throws(() => list('major,bogus'), /bogus/);
      assert.throws(() => list('toString'), /toString/);
      assert.throws(() => list('constructor'), /constructor/);
    });

    it('even with odd', () => {
      assert.throws(() => list('even,odd'), /even/);
    });

    it('two groupings', () => {
      assert.throws(() => list('major,minor'), /major.*minor/);
      assert.throws(() => list('minor,patch'), /minor.*patch/);
    });

    it('trims tokens', () => {
      assert.deepEqual(list(' major , lts '), list('major,lts'));
    });
  });
});
